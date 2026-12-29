import type { Product } from "@/constants/products";
import { num } from "@/lib/measure";

// 贴纸设计的是一枚，不是一整张 A3
const STICKER = { width: 60, height: 60 };

// 设计时那张纸有多大，毫米
export const designSize = ({ piece, width, height }: Pick<Product, "piece" | "width" | "height">) =>
    piece === "sheet" ? STICKER : { width, height };

// 产品页、模板中心和编辑器使用同一个比例容差。
export function fitsTemplate(product: Pick<Product, "piece" | "width" | "height">, base: [number, number] | undefined)
{
    const { width, height } = designSize(product);
    return !!base && Math.abs(base[0] / base[1] / (width / height) - 1) < 0.03;
}

// 易拉架最下面这一截卷在底座里
export const FOOT = 100;

// 贴纸、海报和易拉架只印一面
export const hasBack = ({ piece }: Pick<Product, "piece">) => !["sheet", "poster", "standee"].includes(piece);

// 印刷要留的余地：越大的东西站得越远看，照片不必那么细，二维码却要更大（code，毫米）
export function printRules(width: number, height: number)
{
    const long = Math.max(width, height);
    if (long > 1000) return { bleed: 5, safe: 30, dpi: 100, code: 80 };
    if (long > 450) return { bleed: 3, safe: 10, dpi: 150, code: 40 };
    return { bleed: 3, safe: 4, dpi: 300, code: 20 };
}

// 照片铺满一整面要多少像素，取整到十位
export function fullPhoto(width: number, height: number)
{
    const { bleed, dpi } = printRules(width, height);
    const [w, h] = [width, height].map((side) => Math.round((side + bleed * 2) / 25.4 * dpi / 10) * 10);
    return `${num(w)} × ${num(h)}`;
}

// 加减按钮一次走多少件：多的一百，少的一件，总是整盒整包
export function stepOf({ least, per }: Pick<Product, "least" | "per">)
{
    return Math.max(per, least * per >= 100 ? Math.ceil(100 / per) * per : 1);
}
