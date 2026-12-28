import type { Product } from "@/constants/products";
import type { Words } from "@/lib/lang";
import { designSize, hasBack, printRules } from "@/lib/print";
import { scaleItem } from "@/lib/design/make";
import type { Doc } from "@/lib/design/types";
import { ANY } from "./any";
import { CARDS } from "./cards";
import { PACKETS, RAYA_PACKETS } from "./packets";
import { POSTERS } from "./posters";
import { STANDEES } from "./standees";
import { STICKERS } from "./stickers";

export interface Paper
{
    width: number;
    height: number;
    over: number; // 出血，底色和横条要铺到这里
    name: string; // 店名
}

export interface Template
{
    id: string; // 链接里用 ?template=<id>，不要改
    for?: string[]; // 哪几种产品。没有就什么尺寸都行
    base?: [number, number]; // 照多大的格子排，用的时候缩放到纸上；没有就是纸本身的毫米
    name: Words;
    make: (paper: Paper) => Pick<Doc, "pages" | "cut">;
}

type Sized = Pick<Product, "id" | "piece" | "width" | "height">;

// 传单和海报用同一批模板，传单从首页图上那一张开始
const FIRST: Record<string, string> = { a4: "morning" };

const ALL: Template[] = [...POSTERS, ...CARDS, ...STICKERS, ...PACKETS, ...RAYA_PACKETS, ...STANDEES];

// 卖家改过尺寸的产品，长宽比差太多就改用万能的那几个
export function templatesFor(product: Sized)
{
    const { width, height } = designSize(product);
    const own = ALL.filter(({ for: ids, base }) => ids?.includes(product.id) && base && Math.abs(base[0] / base[1] / (width / height) - 1) < 0.03);
    if (!own.length) return ANY;
    const first = Math.max(0, own.findIndex(({ id }) => id === FIRST[product.id]));
    return [...own.slice(first), ...own.slice(0, first)];
}

export const templateOf = (product: Sized, id: string | null | undefined) => templatesFor(product).find((template) => template.id === id);

// 一份新的设计。没有模板就是白纸
export function makeDoc(product: Sized, id: string | null | undefined, name: string): Doc
{
    const { width, height } = designSize(product);
    const { bleed, safe } = printRules(width, height);
    const template = templateOf(product, id);
    const doc: Doc = { width, height, bleed, safe, pages: [{ ground: "#FFFFFF", items: [] }] };
    if (template)
    {
        const [w, h] = template.base ?? [width, height], k = width / w;
        const { pages, cut } = template.make({ width: w, height: h, over: bleed / k, name });
        const down = (height - h * k) / 2;
        doc.template = template.id;
        doc.cut = cut;
        doc.pages = pages.map((page) => ({ ...page, items: page.items.map((item) => scaleItem(item, k, 0, down)) }));
    }
    if (hasBack(product) && doc.pages.length === 1) doc.pages.push({ ground: "#FFFFFF", items: [] });
    return doc;
}
