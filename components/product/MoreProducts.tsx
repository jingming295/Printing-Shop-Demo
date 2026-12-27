"use client";

import { ProductBlock } from "@/components/product/ProductBlock";
import type { Product } from "@/constants/products";
import { isTall, look } from "@/lib/product";
import { useShop } from "@/lib/store/shop";

// 大屏一行：两边矮中间高。手机上两个一行，海报和易拉架放最后
const WIDE = ["stickers", "red-packets", "raya-packets", "posters", "standee", "flyers", "cards"];
const NARROW = ["stickers", "cards", "red-packets", "raya-packets", "flyers", "posters", "standee"];

const place = (list: string[]) => (a: Product, b: Product) => (list.indexOf(a.picture) + 1 || 9) - (list.indexOf(b.picture) + 1 || 9);

// 每一行按图片要的宽窄来分，合起来刚好占满。不到一行的，按满一行的宽度算
function widths(products: Product[], perRow: number)
{
    const out = new Map<string, number>();
    for (let i = 0; i < products.length; i += perRow)
    {
        const row = products.slice(i, i + perRow);
        const sum = row.reduce((total, { picture }) => total + look(picture).more, 0) * (perRow / row.length);
        const pair = perRow === 2 && row.length === 2;
        const tall = row.some(({ picture }) => isTall(picture));
        for (const { id, picture } of row)
        {
            out.set(id, pair ? (tall ? (isTall(picture) ? 0.38 : 0.62) : 0.5) : look(picture).more / sum);
        }
    }
    return out;
}

export function MoreProducts({ without, title }: { without: string; title: string })
{
    const products = useShop((shop) => shop.products).filter(({ id, shown }) => shown && id !== without).slice(0, 6);
    if (!products.length) return <div className="pb-37.5" />;

    const wide = [...products].sort(place(WIDE));
    const narrow = [...products].sort(place(NARROW));
    const [six, three, two] = [widths(wide, 6), widths(narrow, 3), widths(narrow, 2)];

    return (
        <section aria-label={title} className="px-8 pt-34 pb-37.5 max-md:px-5 max-md:pt-25 max-md:pb-35">
            <h2 className="text-section mb-21 text-center">{title}</h2>
            <div className="shelf more mx-auto max-w-[1640px]">
                {wide.map((product) => (
                    <ProductBlock
                        key={product.id}
                        product={product}
                        sizes="(max-width: 820px) 50vw, (max-width: 1060px) 34vw, 18vw"
                        style={{
                            "--six": six.get(product.id)?.toFixed(4),
                            "--three": three.get(product.id)?.toFixed(4),
                            "--two": two.get(product.id)?.toFixed(4),
                            "--order": narrow.indexOf(product),
                        } as React.CSSProperties}
                    />
                ))}
            </div>
        </section>
    );
}
