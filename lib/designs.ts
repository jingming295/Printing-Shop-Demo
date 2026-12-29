import type { StaticImageData } from "next/image";
import { SHOTS } from "@/constants/designs";
import type { Goat } from "@/constants/goats";
import { PICTURES, type NameSpot } from "@/constants/pictures";
import type { Product } from "@/constants/products";
import { makeDoc, templatesFor } from "@/constants/templates";
import type { Texts } from "@/i18n";
import type { Cut, Doc, TextItem } from "@/lib/design/types";
import type { Lang } from "@/lib/lang";

// 产品页上可以挑的一个设计
export interface Design
{
    id: string; // 模板 id，带去编辑器
    name: string;
    note: string;
    base?: [number, number];
    src: StaticImageData;
    names: NameSpot[];
}

// 第一个模板的平面图，给画裁切线的那张纸
export interface Flat
{
    src: StaticImageData;
    width: number; // 毫米
    height: number;
    cut?: Cut;
    dark?: boolean;
    drawing: [number, number];
    names: NameSpot[]; // 单位 0.1 毫米
}

const tidy = (value: number) => Math.round(value * 10) / 10;

// 模板里写店名的框，换算到图上
function namesIn({ pages: [front] }: Doc, scale: number, left = 0, top = 0)
{
    return front.items.filter((item): item is TextItem => item.kind === "text" && item.role === "name").map(({ x, y, width, fit, size, color, align }): NameSpot => ({
        at: `translate(${tidy(left + (align === "left" ? x - width / 2 : x) * scale)} ${tidy(top + y * scale)})`,
        width: tidy(width * scale),
        height: tidy((fit ?? size) * scale),
        lines: 2,
        fill: color,
        start: align === "left" || undefined,
    }));
}

// 只在服务端用：模板很大，浏览器拿算好的这几行就够了
export function designsOf(product: Product, lang: Lang, { common, product: t }: Texts): { designs: Design[]; flat?: Flat }
{
    const shot = SHOTS[product.id], templates = templatesFor(product);
    if (!shot)
    {
        const designs = templates.map(({ id, base }) =>
        {
            const { src, names } = PICTURES[id], goat = id.replace("goat-", "") as Goat;
            return { id, base, name: common.goats[goat], note: t.inks[goat], src, names };
        });
        return { designs };
    }

    const docs = templates.map(({ id }) => makeDoc(product, id, "")), [first] = docs;
    const designs = templates.map(({ id, name, base }, i) => ({ id, base, name: name[lang], note: t.change, src: shot.pictures[id], names: namesIn(docs[i], shot.width / docs[i].width, shot.left, shot.top) }));
    return { designs, flat: { src: shot.flat, width: first.width, height: first.height, cut: first.cut, dark: shot.dark, drawing: shot.drawing, names: namesIn(first, 10) } };
}
