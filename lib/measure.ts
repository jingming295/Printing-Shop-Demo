import type { Lang } from "@/lib/lang";

// 一件叫什么：贴纸论张，名片论张，红包论个……
export type Piece = "sheet" | "card" | "packet" | "flyer" | "poster" | "standee" | "piece";
// 怎么卖：单卖、一盒、一包
export type Pack = "single" | "box" | "pack";

export interface Sold
{
    price: number; // 一份（一张、一盒、一包）多少钱
    per: number; // 一份里有几件
    pack: Pack;
    piece: Piece;
}

const EN: Record<Piece, string> = { sheet: "sheet", card: "card", packet: "packet", flyer: "flyer", poster: "poster", standee: "standee", piece: "piece" };
const MS: Record<Piece, string> = { sheet: "helai", card: "keping", packet: "keping", flyer: "helai", poster: "keping", standee: "unit", piece: "unit" };
const ZH: Record<Piece, string> = { sheet: "张", card: "张", packet: "个", flyer: "张", poster: "张", standee: "个", piece: "个" };

export const num = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");

// RM 1,234.50；整数不带角分，除非 cents
export function rm(value: number, cents = false)
{
    const [whole, rest] = value.toFixed(2).split(".");
    return `RM\u00a0${num(Number(whole))}${cents || rest !== "00" ? `.${rest}` : ""}`;
}

// 钱一律四舍五入到分，避免 0.1 + 0.2
export const cents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

// 一件叫什么：sheets / helai / 张
export const pieceName = (lang: Lang, piece: Piece, n: number) => (lang === "zh" ? ZH[piece] : lang === "ms" ? MS[piece] : `${EN[piece]}${n === 1 ? "" : "s"}`);

// 10 sheets / 10 helai / 10 张
export const pieces = (lang: Lang, piece: Piece, n: number) => `${num(n)}${lang === "zh" ? "\u00a0" : " "}${pieceName(lang, piece, n)}`;

// 产品色块上的一行：RM 45 for 10 sheets / RM 35 for 200 / RM 85 each
export function priceLine(lang: Lang, sold: Sold, packs: number)
{
    const total = rm(cents(sold.price * packs));
    const n = packs * sold.per;
    if (n === 1) return { en: `${total} each`, ms: `${total} se${MS[sold.piece]}`, zh: `${total} / ${ZH[sold.piece]}` }[lang];
    if (lang === "zh") return `${total} / ${pieces(lang, sold.piece, n)}`;
    const amount = sold.piece === "sheet" ? pieces(lang, sold.piece, n) : num(n);
    return lang === "ms" ? `${total} untuk ${amount}` : `${total} for ${amount}`;
}

// 价目表里的单位：a sheet / a box of 100 / each
export function perWhat(lang: Lang, { pack, per, piece }: Omit<Sold, "price">)
{
    if (pack === "single")
    {
        return { en: piece === "sheet" ? "a sheet" : "each", ms: `se${MS[piece]}`, zh: `每${ZH[piece]}` }[lang];
    }
    return {
        en: `a ${pack} of ${num(per)}`,
        ms: `${pack === "box" ? "sekotak" : "sepek"} ${num(per)} ${MS[piece]}`,
        zh: `每${pack === "box" ? "盒" : "包"} ${num(per)} ${ZH[piece]}`,
    }[lang];
}

// 数量：10 / 50 packs of 10
export function packCount(lang: Lang, { pack, per, piece }: Omit<Sold, "price">, packs: number)
{
    if (pack === "single") return lang === "zh" || piece === "sheet" ? pieces(lang, piece, packs) : num(packs);
    const n = num(packs), size = num(per);
    if (lang === "zh") return pack === "box" ? `${n} 盒，每盒 ${size} ${ZH[piece]}` : `${n} 包，每包 ${size} ${ZH[piece]}`;
    if (lang === "ms") return pack === "box" ? `${n} kotak, sekotak ${size}` : `${n} pek, sepek ${size}`;
    return `${n} ${pack === "box" ? (packs === 1 ? "box" : "boxes") : (packs === 1 ? "pack" : "packs")} of ${size}`;
}

// 单独出现、前面没有产品名时的数量：10 posters / 50 packs of 10
export const amount = (lang: Lang, sold: Omit<Sold, "price">, packs: number) => (sold.pack === "single" ? pieces(lang, sold.piece, packs) : packCount(lang, sold, packs));

// 数量和单价：10 at RM 5.50 / 50 packs of 10 at RM 1.20
export function packLine(lang: Lang, sold: Sold, packs: number)
{
    const price = rm(sold.price, true), size = num(sold.per), n = num(packs);
    if (lang === "en") return `${packCount(lang, sold, packs)} at ${price}`;
    if (lang === "ms")
    {
        if (sold.pack === "single") return `${packCount(lang, sold, packs)}, ${price} se${MS[sold.piece]}`;
        return sold.pack === "box" ? `${n} kotak, ${price} sekotak ${size}` : `${n} pek, ${price} sepek ${size}`;
    }
    if (sold.pack === "single") return `${n} ${ZH[sold.piece]}，每${ZH[sold.piece]} ${price}`;
    return `${packCount(lang, sold, packs)} ${price}`;
}

export function workDays(lang: Lang, [from, to]: readonly [number, number])
{
    if (from === to) return { en: `${from} working day${from === 1 ? "" : "s"}`, ms: `${from} hari bekerja`, zh: `${from} 个工作日` }[lang];
    return { en: `${from} to ${to} working days`, ms: `${from} hingga ${to} hari bekerja`, zh: `${from} 到 ${to} 个工作日` }[lang];
}

export const millimetres = (lang: Lang, width: number, height: number) =>
    `${num(width)} × ${num(height)}\u00a0${lang === "zh" ? "毫米" : "mm"}`;
