"use client";

import { isHan, letteringOf, nearWeight, PLAIN } from "@/constants/lettering";
import { HAN, loadLetters } from "@/lib/letters";
import type { TextItem } from "./types";

const PEN = 100; // 量字时的字号，量完按比例缩放
const LINE = 0.93; // 自动放大的字，两行之间隔多远

export interface Letter
{
    char: string;
    at: number; // 在原文里是第几个字
    x: number; // 起笔的位置，原点在文字框正中间
    y: number;
    width: number;
    turn: number;
}

export interface TextLine
{
    from: number; // 原文里从哪里到哪里
    to: number;
    width: number;
    y: number; // 基线
    letters: Letter[];
}

export interface TextLayout
{
    size: number; // 实际字高：自动放大的字会变
    width: number;
    height: number; // 整个框的高度
    step: number; // 两行的距离
    lines: TextLine[];
}

// ---- 字体

export const hanName = (han: string) => `Design ${han}`;

export function fontStack(family: string)
{
    const { han } = letteringOf(family), end = han === "Noto Serif SC" ? "serif" : "sans-serif";
    return isHan(family) ? `"${hanName(han)}", "${PLAIN}", ${end}` : `"${family}", "${hanName(han)}", ${end}`;
}

// 这套字的字母从哪个字体、哪种粗细来
export function latinOf(family: string, weight: number)
{
    const from = isHan(family) ? PLAIN : family;
    return { family: from, weight: nearWeight(letteringOf(from).weights, weight) };
}

export function hanWeight(family: string, weight: number)
{
    const { weights, hanWeights } = letteringOf(family);
    return hanWeights[Math.max(0, weights.indexOf(weight))];
}

const listeners = new Set<() => void>();
const ready = new Set<string>();
const loading = new Map<string, Promise<void>>();
const widths = new Map<string, number>();
let version = 0;

// 有新的字体可以用了，所有文字要重新量一次
export const lettersVersion = () => version;
export function watchLetters(listener: () => void)
{
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

// 这段字要用的字体都拿到手
export async function readyLetters({ font, weight, text }: Pick<TextItem, "font" | "weight" | "text">)
{
    const { han } = letteringOf(font), latin = latinOf(font, weight);
    const chinese = [...new Set(text)].filter((letter) => HAN.test(letter)).sort().join("");
    const wanted: [string, () => Promise<unknown>][] = [];
    if (!isHan(font) || [...text].some((letter) => !HAN.test(letter)))
    {
        wanted.push([`${latin.family} ${latin.weight}`, () => document.fonts.load(`${latin.weight} 20px "${latin.family}"`)]);
    }
    if (chinese) wanted.push([`${han} ${weight} ${chinese}`, () => loadLetters(han, hanWeight(font, weight), chinese, hanName(han))]);
    await Promise.all(wanted.filter(([key]) => !ready.has(key)).map(([key, load]) =>
    {
        if (!loading.has(key))
        {
            loading.set(key, load().catch(() => {}).then(() =>
            {
                ready.add(key);
                loading.delete(key);
                widths.clear();
                version++;
                listeners.forEach((listener) => listener());
            }));
        }
        return loading.get(key);
    }));
}

// ---- 量字

let pen: CanvasRenderingContext2D | null = null;

function measure(font: string, text: string)
{
    pen ??= document.createElement("canvas").getContext("2d")!;
    pen.font = font;
    return pen.measureText(text);
}

function widthOf(font: string, text: string)
{
    const key = `${font}|${text}`;
    let width = widths.get(key);
    if (width === undefined)
    {
        if (widths.size > 20000) widths.clear();
        width = measure(font, text).width / PEN;
        widths.set(key, width);
    }
    return width;
}

const splitter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const letterByLetter = (text: string) => (splitter ? Array.from(splitter.segment(text), ({ segment }) => segment) : [...text]);

// 爪夷文、淡米尔文这些，字母拆开就不成字了：连着的一整段当成一个字来放
const JOINED = /([\u0590-\u08ff\u0900-\u0dff\u0e00-\u0eff\ufb1d-\ufdff\ufe70-\ufefc]+(?:\s+[\u0590-\u08ff\u0900-\u0dff\u0e00-\u0eff\ufb1d-\ufdff\ufe70-\ufefc]+)*)/;
export const splitLetters = (text: string) => (JOINED.test(text) ? text.split(JOINED).flatMap((part, i) => (i % 2 ? [part] : letterByLetter(part))) : letterByLetter(text));

// 中文每个字后面都可以换行，但标点不能跑到行首
const WORDS = /\s+|[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef][，。、；：？！）》」』】〉”’…,.;:?!)]*|[^\s\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]+/gu;

type Row = [from: number, to: number];

const trimEnd = (text: string, from: number, to: number) => from + text.slice(from, to).trimEnd().length;

const paragraphs = (text: string) => [...text.matchAll(/[^\n]*(?:\n|$)/g)].filter(({ 0: part, index }) => part || !index || text[index - 1] === "\n")
    .map(({ 0: part, index }): Row => [index, index + part.replace("\n", "").length]);

function wrap(text: string, room: number, width: (text: string) => number)
{
    const rows: Row[] = [];
    for (const [start, end] of paragraphs(text))
    {
        let from = start, to = start;
        for (const { 0: word, index } of text.slice(start, end).matchAll(WORDS))
        {
            const next = start + index + word.length;
            if (text.slice(from, next).trim() && text.slice(from, to).trim() && width(text.slice(from, next).trimEnd()) > room)
            {
                rows.push([from, trimEnd(text, from, to)]);
                from = next - word.trimStart().length;
            }
            to = next;
            // 一个字比整行还长，只好从中间断开
            while (width(text.slice(from, trimEnd(text, from, to))) > room)
            {
                const letters = splitLetters(text.slice(from, to));
                if (letters.length < 2) break;
                let fits = 1;
                while (fits < letters.length - 1 && width(letters.slice(0, fits + 1).join("")) <= room) fits++;
                const cut = from + letters.slice(0, fits).join("").length;
                rows.push([from, cut]);
                from = cut;
            }
        }
        rows.push([from, trimEnd(text, from, to)]);
    }
    return rows;
}

// 放得进框里的最大字号；拆成两行能大一截就拆（和产品图上的店名同一个算法）
function fitRows(text: string, room: number, height: number, width: (text: string) => number)
{
    const sizeOf = (rows: Row[]) => Math.min(room / Math.max(0.4, ...rows.map(([from, to]) => width(text.slice(from, to)))), height / (rows.length === 1 ? 1 : 0.97 + LINE * (rows.length - 1)));
    const given = paragraphs(text).map(([from, to]): Row => [from, trimEnd(text, from, to)]);
    let best = { rows: given, size: sizeOf(given) };
    if (given.length > 1) return best;
    const [from, to] = given[0], half = splitLetters(text.slice(from, to));
    const gaps = [...text.slice(from, to).matchAll(/\s+/g)].filter(({ index }) => index > 0).map(({ 0: gap, index }): Row => [from + index, from + index + gap.length]);
    const middle = from + half.slice(0, Math.ceil(half.length / 2)).join("").length;
    const cuts = gaps.length ? gaps : HAN.test(text) && half.length > 3 ? [[middle, middle] as Row] : [];
    for (const [end, start] of cuts)
    {
        const rows: Row[] = [[from, end], [start, to]], size = sizeOf(rows);
        if (size > best.size * 1.06) best = { rows, size };
    }
    return best;
}

type Styled = Omit<TextItem, "id" | "kind" | "x" | "y" | "turn">;

const laid = new WeakMap<Styled, { version: number; layout: TextLayout }>();

// 同一个对象只排一次。改动时一定换新的对象，所以可以放心记着
export function layoutText(item: Styled): TextLayout
{
    const known = laid.get(item);
    if (known?.version === version) return known.layout;
    const layout = makeLayout(item);
    laid.set(item, { version, layout });
    return layout;
}

function makeLayout(item: Styled): TextLayout
{
    const font = `${item.weight} ${PEN}px ${fontStack(item.font)}`, { text } = item;
    const show = (part: string) => (item.upper ? part.toLocaleUpperCase() : part);
    const gap = item.spacing / 1000;
    const width = (part: string) => widthOf(font, show(part)) + gap * Math.max(0, splitLetters(part).length - 1);
    const { up, down } = letteringOf(item.font);

    const fitted = item.fit ? fitRows(text, item.width, item.fit, width) : null;
    const size = fitted?.size ?? item.size;
    const rows = fitted?.rows ?? (item.curve ? paragraphs(text) : wrap(text, item.width / size, width));
    const step = size * (fitted ? LINE : item.leading);
    const flat = rows.length * step;
    // 自动放大的字对准正中间，其余和网页一样排
    const first = fitted ? size * (0.335 - LINE * (rows.length - 1) / 2) : -flat / 2 + (step - (up + down) * size) / 2 + up * size;

    const lines = rows.map(([from, to], i): TextLine =>
    {
        const total = width(text.slice(from, to)) * size;
        const left = item.align === "left" ? -item.width / 2 : item.align === "right" ? item.width / 2 - total : -total / 2;
        const y = first + i * step;
        let before = "", at = from;
        const letters = splitLetters(text.slice(from, to)).map((part, k): Letter =>
        {
            const char = show(part), wide = widthOf(font, char);
            before += char;
            at += part.length;
            // 减去自己的宽度，字和字之间的微调就留下来了
            return { char, at: at - part.length, x: left + (widthOf(font, before) - wide + gap * k) * size, y, width: wide * size, turn: 0 };
        });
        return { from, to, width: total, y, letters };
    });

    let height = item.fit ?? flat;
    if (item.curve)
    {
        const longest = Math.max(size, ...lines.map((line) => line.width));
        const bend = Math.abs(item.curve) / 100 * (Math.PI * 5 / 3), side = Math.sign(item.curve);
        const radius = longest / bend, rise = radius * (1 - Math.cos(Math.min(bend / 2, Math.PI)));
        for (const line of lines)
        {
            const around = Math.max(size / 2, radius - side * line.y);
            for (const letter of line.letters)
            {
                const angle = (letter.x + letter.width / 2) / radius, [sin, cos] = [Math.sin(angle), Math.cos(angle)];
                letter.x = around * sin - letter.width / 2 * cos;
                letter.y = side * (radius - around * cos - rise / 2 - letter.width / 2 * sin);
                letter.turn = side * angle * 180 / Math.PI;
            }
        }
        height = flat + rise;
    }

    return { size, width: item.width, height, step, lines };
}

// 改字号。自动撑满的字，换行照现在看到的样子定下来，再当普通的字改
export function withSize(item: TextItem, size: number): TextItem
{
    if (!item.fit) return { ...item, size };
    const { lines, size: now } = layoutText(item);
    const widest = Math.max(...lines.map(({ width }) => width)) * size / now;
    return {
        ...item, fit: undefined, size, leading: LINE, width: Math.max(item.width, widest * 1.02),
        text: lines.map(({ from, to }) => item.text.slice(from, to)).join("\n"),
    };
}
