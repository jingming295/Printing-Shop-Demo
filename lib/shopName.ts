import { SHOP_WIDTHS } from "@/lib/fonts.generated";

const HAN = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u{20000}-\u{3ffff}]/u;

// 店名有多宽，以字高为 1。用查表而不是画布，服务端和浏览器算出来才一样
export function widthOf(text: string)
{
    let width = 0;
    for (const letter of text) width += SHOP_WIDTHS[letter] ?? (HAN.test(letter) ? 1000 : 640);
    return Math.max(width / 1000, 0.4);
}

export interface NameFit
{
    size: number;
    lines: { text: string; y: number }[]; // y 是基线，0 在正中间
}

// 店名放得进 width × height 的最大字号。拆成两行能大一截就拆
export function fitName(name: string, width: number, height: number, lines: 1 | 2): NameFit
{
    let size = Math.min(width / widthOf(name), height);
    let parts = [name];
    if (lines === 2)
    {
        const words = name.split(" ").filter(Boolean);
        const letters = [...name];
        const cuts = words.length > 1
            ? words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")])
            : HAN.test(name) && letters.length > 3
                ? [[letters.slice(0, Math.ceil(letters.length / 2)).join(""), letters.slice(Math.ceil(letters.length / 2)).join("")]]
                : [];
        for (const cut of cuts)
        {
            const fit = Math.min(width / Math.max(...cut.map(widthOf)), height / 1.9);
            if (fit > size * 1.06)
            {
                size = fit;
                parts = cut;
            }
        }
    }
    const round = (value: number) => Math.round(value * 10) / 10;
    const at = parts.length === 2 ? [-0.13, 0.8] : [0.33];
    return { size: round(size), lines: parts.map((text, i) => ({ text, y: round(size * at[i]) })) };
}
