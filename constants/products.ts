import type { Words } from "@/lib/lang";
import type { Sold } from "@/lib/measure";

// 图片后面的七种墨色
export const TONES = ["celadon", "sand", "blush", "clay", "red", "pine", "ink"] as const;
export type Tone = (typeof TONES)[number];

export interface Category
{
    id: string;
    name: Words;
}

export interface Product extends Sold
{
    id: string;
    slug: string; // 网址 /products/<slug>，上线后不要改
    name: Words;
    category: string;
    tone: Tone;
    picture: string; // constants/pictures.ts 里的图，或卖家上传的 file:<id>
    least: number; // 最少几份
    width: number; // 毫米
    height: number;
    size?: Words; // 尺寸的特别写法，没有就写 80 × 155 mm
    paper: Words;
    days: [number, number]; // 几个工作日做好
    shown: boolean; // 上架
    made?: number; // 卖家加的才有，照先后排
}

export const CATEGORIES: Category[] = [
    { id: "stickers", name: { en: "Stickers", ms: "Sticker", zh: "贴纸" } },
    { id: "cards", name: { en: "Cards", ms: "Kad", zh: "名片" } },
    { id: "posters", name: { en: "Posters and flyers", ms: "Poster dan risalah", zh: "海报和传单" } },
    { id: "events", name: { en: "Events", ms: "Acara", zh: "活动" } },
    { id: "festive", name: { en: "Festive", ms: "Perayaan", zh: "节日" } },
];

export const PRODUCTS: Product[] = [
    {
        id: "stickers",
        slug: "stickers",
        name: { en: "Stickers", ms: "Sticker", zh: "贴纸" },
        category: "stickers",
        tone: "celadon",
        picture: "stickers",
        price: 4.5,
        per: 1,
        pack: "single",
        least: 10,
        piece: "sheet",
        width: 297,
        height: 420,
        size: { en: "A3 sheets, 297 × 420 mm", ms: "Helaian A3, 297 × 420 mm", zh: "A3 大张，297 × 420 毫米" },
        paper: { en: "Waterproof vinyl", ms: "Vinil kalis air", zh: "防水 PVC" },
        days: [2, 3],
        shown: true,
    },
    {
        id: "cards",
        slug: "business-cards",
        name: { en: "Business cards", ms: "Kad nama", zh: "名片" },
        category: "cards",
        tone: "sand",
        picture: "cards",
        price: 17.5,
        per: 100,
        pack: "box",
        least: 2,
        piece: "card",
        width: 90,
        height: 54,
        paper: { en: "260 gsm art card", ms: "Kad art 260 gsm", zh: "260 克铜版卡" },
        days: [2, 3],
        shown: true,
    },
    {
        id: "angpao",
        slug: "red-packets",
        name: { en: "Red packets", ms: "Sampul angpau", zh: "红包封" },
        category: "festive",
        tone: "blush",
        picture: "red-packets",
        price: 1.2,
        per: 10,
        pack: "pack",
        least: 50,
        piece: "packet",
        width: 80,
        height: 155,
        paper: { en: "128 gsm matt art paper", ms: "Kertas art matt 128 gsm", zh: "128 克哑粉纸" },
        days: [5, 7],
        shown: true,
    },
    {
        id: "sampul-raya",
        slug: "raya-packets",
        name: { en: "Raya packets", ms: "Sampul raya", zh: "青包" },
        category: "festive",
        tone: "clay",
        picture: "raya-packets",
        price: 0.85,
        per: 5,
        pack: "pack",
        least: 100,
        piece: "packet",
        width: 79,
        height: 154,
        paper: { en: "140 gsm linen paper", ms: "Kertas linen 140 gsm", zh: "140 克麻纹纸" },
        days: [5, 7],
        shown: true,
    },
    {
        id: "a4",
        slug: "a4-flyers",
        name: { en: "A4 flyers", ms: "Risalah A4", zh: "A4 传单" },
        category: "posters",
        tone: "red",
        picture: "flyers",
        price: 0.12,
        per: 1,
        pack: "single",
        least: 500,
        piece: "flyer",
        width: 210,
        height: 297,
        paper: { en: "128 gsm art paper", ms: "Kertas art 128 gsm", zh: "128 克铜版纸" },
        days: [3, 5],
        shown: true,
    },
    {
        id: "posters",
        slug: "a2-posters",
        name: { en: "A2 posters", ms: "Poster A2", zh: "A2 海报" },
        category: "posters",
        tone: "pine",
        picture: "posters",
        price: 5.5,
        per: 1,
        pack: "single",
        least: 10,
        piece: "poster",
        width: 420,
        height: 594,
        paper: { en: "180 gsm photo paper", ms: "Kertas foto 180 gsm", zh: "180 克相纸" },
        days: [1, 2],
        shown: true,
    },
    {
        id: "rollup",
        slug: "roll-up-standees",
        name: { en: "Roll-up standees", ms: "Bunting roll-up", zh: "易拉架" },
        category: "events",
        tone: "ink",
        picture: "standee",
        price: 85,
        per: 1,
        pack: "single",
        least: 1,
        piece: "standee",
        width: 762,
        height: 1981,
        size: { en: "2.5 × 6.5 ft", ms: "2.5 × 6.5 kaki", zh: "2.5 × 6.5 英尺" },
        paper: { en: "Synthetic paper", ms: "Kertas sintetik", zh: "合成纸" },
        days: [1, 2],
        shown: true,
    },
];
