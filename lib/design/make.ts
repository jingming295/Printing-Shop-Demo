import { artInfo } from "@/constants/art";
import { nearWeight, letteringOf } from "@/constants/lettering";
import type { CodeItem, Item, Page, PictureItem, ShapeItem, StickerItem, TextItem } from "./types";
import { SHAPE_RATIO, type ShapeName } from "./shapes";

// 新的对象。位置都是中心，单位毫米；id 由放上去的人给
type Extra<T extends Item> = Partial<Omit<T, "id" | "kind">>;
type Made<T extends Item> = Omit<T, "id">;
export type NewItem = Made<TextItem> | Made<ShapeItem> | Made<StickerItem> | Made<PictureItem> | Made<CodeItem>;

export function words(text: string, x: number, y: number, width: number, size: number, extra: Extra<TextItem> = {}): Made<TextItem>
{
    const font = extra.font ?? "Albert Sans";
    return {
        kind: "text", text, x, y, width, size, turn: 0, font, color: "#1E1C1A", align: "center", leading: 1.2, spacing: 0,
        ...extra,
        weight: nearWeight(letteringOf(font).weights, extra.weight ?? 700),
    };
}

// 店名：自动放大到 width × height 里
export const shopName = (name: string, x: number, y: number, width: number, height: number, color: string, extra: Extra<TextItem> = {}) =>
    words(name, x, y, width, height, { font: "Caprasimo", weight: 400, fit: height, role: "name", color, ...extra });

export function sticker(art: string, x: number, y: number, width: number, extra: Extra<StickerItem> = {}): Made<StickerItem>
{
    return { kind: "sticker", art, x, y, width, height: width / (artInfo(art)?.ratio ?? 1), turn: 0, ...extra };
}

export function shape(name: ShapeName, x: number, y: number, width: number, height: number, color: string, extra: Extra<ShapeItem> = {}): Made<ShapeItem>
{
    return { kind: "shape", shape: name, x, y, width, height, color, turn: 0, ...extra };
}

export const shapeHeight = (name: ShapeName, width: number) => width / (SHAPE_RATIO[name] ?? 1);

export const code = (text: string, x: number, y: number, width: number, extra: Extra<CodeItem> = {}): Made<CodeItem> =>
    ({ kind: "code", text, x, y, width, turn: 0, color: "#1E1C1A", ground: "#FFFFFF", ...extra });

type Ground = string | { ground: string; pattern: NonNullable<Page["pattern"]>["name"]; color: string };

// 模板里的一面
export function side(paper: Ground, ...items: NewItem[]): Page
{
    const made = items.map((item, i) => ({ ...item, id: `t${i + 1}`, set: true }) as Item);
    return typeof paper === "string" ? { ground: paper, items: made } : { ground: paper.ground, pattern: { name: paper.pattern, color: paper.color }, items: made };
}

// 整个对象放大 k 倍，再挪一挪
export function scaleItem<T extends Item>(item: T, k: number, right = 0, down = 0): T
{
    const next = { ...item, x: item.x * k + right, y: item.y * k + down, width: item.width * k };
    if ("height" in next) next.height *= k;
    if (next.kind === "text")
    {
        next.size *= k;
        if (next.fit) next.fit *= k;
    }
    if (next.kind === "shape")
    {
        if (next.line) next.line *= k;
        if (next.round) next.round *= k;
    }
    return next;
}
