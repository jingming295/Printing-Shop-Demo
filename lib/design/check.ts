import type { Product } from "@/constants/products";
import { FOOT, printRules } from "@/lib/print";
import type { StoredFile } from "@/lib/store/types";
import { boxOf, inkBox, type Box } from "./geometry";
import { printedPages } from "./marks";
import type { Doc, Item, Page, PictureItem } from "./types";

export type CheckId = "empty" | "bleed" | "edge" | "safe" | "near" | "sharp" | "blurry" | "phone" | "small" | "foot" | "code";

export interface Check
{
    id: CheckId;
    ok: boolean;
    page?: number; // 在哪一面
    ids?: string[]; // 是哪几个
    value?: number; // 说明里的数字，毫米
}

type Size = Pick<StoredFile, "type" | "width">;
export type Sizes = Map<string, Size>;

const PHONE = /(?:\+?6)?0\d[\d\s().-]{6,}\d/;
const NEEDS_PHONE = ["card", "flyer", "poster", "standee"];
const POINT = 25.4 / 72;

// 照片印这么宽还清楚，毫米
export const goodWidth = (pixels: number, dpi: number) => Math.floor(pixels / (dpi * 0.85) * 25.4);

// 这一张裁过以后，最宽能印多少。SVG 放多大都清楚
export const sharpWidth = ({ crop }: PictureItem, { type, width }: Size, dpi: number) => (width && !type.includes("svg") ? goodWidth(width * crop[2], dpi) : Infinity);

// 有东西刚好停在裁切线上：刀稍微偏一点，就会露出一条白边
function stopsAtCut(item: Item, { width, height, bleed, cut }: Doc)
{
    if (item.kind === "text" || item.kind === "code" || cut === "round") return false;
    if (item.kind === "shape" && (item.shape === "line" ? item.width < width / 2 : item.shape !== "square")) return false;
    if (item.kind === "sticker" || item.turn % 90 !== 0) return false;
    const { left, top, right, bottom } = boxOf(item);
    const stops = (out: number, across: number, size: number) => out > -0.8 && out < bleed - 0.05 && across > size * 0.12;
    const [wide, high] = [Math.min(right, width) - Math.max(left, 0), Math.min(bottom, height) - Math.max(top, 0)];
    if (wide <= 0 || high <= 0) return false;
    return stops(-left, high, height) || stops(right - width, high, height) || stops(-top, wide, width) || stops(bottom - height, wide, width);
}

function tooNear({ left, top, right, bottom }: Box, { width, height, safe, cut }: Doc)
{
    // 完全在纸外面的，印不出来，不用管
    if (right < 0 || bottom < 0 || left > width || top > height) return false;
    const slack = 0.3;
    if (cut === "round")
    {
        const [a, b] = [width / 2 - safe + slack, height / 2 - safe + slack];
        return [[left, top], [right, top], [right, bottom], [left, bottom]].some(([x, y]) => ((x - width / 2) / a) ** 2 + ((y - height / 2) / b) ** 2 > 1.06);
    }
    return left < safe - slack || top < safe - slack || right > width - safe + slack || bottom > height - safe + slack;
}

// 印之前看一遍。只提醒，不拦
export function checkDoc(doc: Doc, product: Pick<Product, "piece">, sizes: Sizes): Check[]
{
    const { width, height, bleed, safe } = doc, { dpi, code } = printRules(width, height);
    const [front] = doc.pages, seen = (page: Page) => page.items.filter(({ hidden }) => !hidden);
    if (!seen(front).length && !front.pattern && front.ground.toUpperCase() === "#FFFFFF") return [{ id: "empty", ok: false }];

    // 一样的毛病只说一次，指出第一处
    const find = (id: CheckId, wrong: (item: Item) => boolean, value?: number | ((item: Item) => number)): Check | null =>
    {
        for (const page of printedPages(doc))
        {
            const items = seen(page).filter(wrong);
            if (items.length) return { id, ok: false, page: doc.pages.indexOf(page), ids: items.map((item) => item.id), value: typeof value === "function" ? value(items[0]) : value };
        }
        return null;
    };
    const most = (item: Item) =>
    {
        const size = item.kind === "picture" ? sizes.get(item.file) : undefined;
        return item.kind === "picture" && size ? sharpWidth(item, size, dpi) : Infinity;
    };
    const all = printedPages(doc).flatMap(seen), words = all.flatMap((item) => (item.kind === "text" || item.kind === "code" ? [item.text] : []));
    const called = words.some((text) => PHONE.test(text) || text.includes("wa.me/") || text.startsWith("tel:"));
    // 放上来的是整张做好的图，字都在图里，看不出有没有电话
    const finished = !words.length && all.some((item) => item.kind === "picture" && item.width * item.height > width * height * 0.6);

    return [
        find("edge", (item) => stopsAtCut(item, doc), bleed) ?? { id: "bleed", ok: true },
        find("near", (item) => { const box = item.kind === "text" ? inkBox(item) : null; return !!box && tooNear(box, doc); }, safe) ?? { id: "safe", ok: true },
        find("blurry", (item) => item.width > most(item), most) ?? { id: "sharp", ok: true },
        find("small", (item) => item.kind === "text" && !!item.text.trim() && !item.fit && item.size < 5 * POINT - 0.01),
        product.piece === "standee" ? find("foot", (item) => { const box = item.kind === "text" ? inkBox(item) : null; return !!box && box.bottom > height - FOOT + 1 && box.top < height; }, FOOT) : null,
        find("code", (item) => item.kind === "code" && item.width < code - 0.5, code),
        NEEDS_PHONE.includes(product.piece) && !called && !finished ? { id: "phone", ok: false } satisfies Check : null,
    ].filter((check): check is Check => !!check);
}
