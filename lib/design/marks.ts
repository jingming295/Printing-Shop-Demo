import { FOIL } from "@/constants/inks";
import type { Art } from "./art";
import type { Matrix } from "./path";
import { drawPattern } from "./patterns";
import { codePath } from "./qr";
import { cutPath, roundedBox, shapePath } from "./shapes";
import { layoutText, type Letter } from "./text";
import type { CodeItem, Doc, Item, Look, Page, ShapeItem, StickerItem, TextItem } from "./types";

// 一个对象拆成几笔最简单的东西。屏幕、PNG 和 PDF 都照这一份画，才会一模一样
export interface PathMark
{
    kind: "path";
    d: string;
    at?: Matrix; // 先放到这里再画，线宽也跟着变
    fill?: string;
    even?: boolean;
    stroke?: string;
    width?: number;
    round?: boolean;
    dash?: number[];
}

export interface LettersMark
{
    kind: "letters";
    letters: Letter[];
    y: number; // 基线，斜体绕着它歪
    font: string;
    weight: number;
    size: number;
    color: string;
    slant: boolean;
}

export interface PictureMark
{
    kind: "picture";
    file: string;
    width: number;
    height: number;
    crop: [number, number, number, number];
    look?: Look;
}

export type Mark = PathMark | LettersMark | PictureMark;

export const SLANT = 0.2126; // 斜体歪 12 度

const round = (value: number) => Math.round(value * 1000) / 1000;

export const itemMatrix = ({ x, y, turn, flip }: Pick<Item, "x" | "y" | "turn" | "flip">): Matrix =>
{
    const angle = turn * Math.PI / 180, [cos, sin] = [Math.cos(angle), Math.sin(angle)], side = flip ? -1 : 1;
    return [cos * side, sin * side, -sin, cos, x, y];
};

export const heightOf = (item: Item) =>
    item.kind === "text" ? layoutText(item).height : item.kind === "code" ? item.width : item.height;

function textMarks(item: TextItem): Mark[]
{
    const { lines, size } = layoutText(item);
    const marks: Mark[] = lines.filter(({ letters }) => letters.length).map(({ letters, y }) => ({
        kind: "letters", letters, y, font: item.font, weight: item.weight, size, color: item.color, slant: !!item.italic && !item.curve,
    }));
    if (item.underline && !item.curve)
    {
        const d = lines.filter(({ width }) => width > 0).map(({ letters, width, y }) => `M${round(letters[0].x)} ${round(y + size * 0.1)}h${round(width)}v${round(size * 0.07)}h${round(-width)}Z`).join("");
        if (d) marks.push({ kind: "path", d, fill: item.color });
    }
    return marks;
}

function shapeMarks({ shape, width, height, color, line, round: corner = 0, dash }: ShapeItem): Mark[]
{
    if (shape === "line")
    {
        const dots = dash === "dot";
        return [{
            kind: "path",
            d: `M${-width / 2 + (dots ? height / 2 : 0)} 0H${width / 2 - (dots ? height / 2 : 0)}`,
            stroke: color,
            width: height,
            round: dots,
            dash: dots ? [0, height * 2] : dash ? [height * 3, height * 2] : undefined,
        }];
    }
    // 边框往里画，外面的大小才不会变
    const edge = line ? Math.min(line, width / 2, height / 2) : 0;
    const [w, h] = [Math.max(0.01, width - edge), Math.max(0.01, height - edge)];
    const paint = edge ? { stroke: color, width: edge, dash: dash === "dot" ? [0, edge * 2] : dash ? [edge * 3, edge * 2] : undefined, round: dash === "dot" } : { fill: color };
    if (shape === "square") return [{ kind: "path", d: roundedBox(w, h, Math.max(0, corner - edge / 2), -w / 2, -h / 2), ...paint }];
    // 有边框时先把路径拉好，不然线会一边粗一边细
    return edge
        ? [{ kind: "path", d: scalePath(shapePath(shape), w, h), ...paint, round: true }]
        : [{ kind: "path", d: shapePath(shape), at: [w, 0, 0, h, -w / 2, -h / 2], even: shape === "ring", ...paint }];
}

// 0 到 1 的路径拉到 width × height，正中间在原点。这些路径里只有绝对坐标，H 和 V 要分开算
function scalePath(d: string, width: number, height: number)
{
    return d.replace(/([MLCQ])([^A-Z]*)|H([\d.-]+)|V([\d.-]+)/g, (all, letter: string, numbers: string, across: string, down: string) =>
    {
        if (across !== undefined) return `H${round(Number(across) * width - width / 2)}`;
        if (down !== undefined) return `V${round(Number(down) * height - height / 2)}`;
        const values = numbers.match(/-?[\d.]+/g) ?? [];
        return letter + values.map((value, i) => round(i % 2 ? Number(value) * height - height / 2 : Number(value) * width - width / 2)).join(" ");
    });
}

function stickerMarks({ width, height, colors }: StickerItem, art: Art | undefined): Mark[]
{
    if (!art) return [];
    const at: Matrix = [width / art.width, 0, 0, height / art.height, -width / 2, -height / 2];
    return art.paths.flatMap(({ slot, d, fill, stroke, width: line, round: ends, even }): Mark[] =>
    {
        const color = colors?.[slot];
        if (color === "none") return [];
        return [{ kind: "path", d, at, fill: fill && (color ?? fill), stroke: stroke && (color ?? stroke), width: line, round: ends, even }];
    });
}

function codeMarks({ text, width, color, ground }: CodeItem): Mark[]
{
    const code = codePath(text);
    const back: Mark[] = ground ? [{ kind: "path", d: roundedBox(width, width, 0, -width / 2, -width / 2), fill: ground }] : [];
    if (!code) return back;
    // 四周留两格白边，相机才认得出来
    const cell = width / (code.size + 4);
    return [...back, { kind: "path", d: code.d, at: [cell, 0, 0, cell, cell * 2 - width / 2, cell * 2 - width / 2], fill: color }];
}

export function marksOf(item: Item, art?: Art): Mark[]
{
    switch (item.kind)
    {
        case "text": return textMarks(item);
        case "shape": return shapeMarks(item);
        case "sticker": return stickerMarks(item, art);
        case "code": return codeMarks(item);
        case "picture": return [{ kind: "picture", file: item.file, width: item.width, height: item.height, crop: item.crop, look: item.look }];
    }
}

// 底色和花纹，铺到出血
export function groundMarks(doc: Doc, { ground, pattern }: Page): PathMark[]
{
    const { width, height, bleed, cut } = doc;
    const marks: PathMark[] = [{ kind: "path", d: cutPath(width, height, cut, bleed), fill: ground }];
    if (pattern)
    {
        const { d, line } = drawPattern(pattern, doc);
        marks.push(line ? { kind: "path", d, stroke: pattern.color, width: line, round: true } : { kind: "path", d, fill: pattern.color });
    }
    return marks;
}

// 背面什么都没放就不印
export const printedPages = ({ pages }: Pick<Doc, "pages">) =>
    pages.filter(({ ground, pattern, items }, i) => !i || pattern || ground.toUpperCase() !== "#FFFFFF" || items.some(({ hidden }) => !hidden));

// 这一页有没有烫金
export const hasFoil = ({ ground, pattern, items }: Page) => ground === FOIL || pattern?.color === FOIL || items.some((item) =>
    !item.hidden && ("color" in item && item.color === FOIL || (item.kind === "sticker" && Object.values(item.colors ?? {}).includes(FOIL))));
