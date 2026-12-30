"use client";

import { PageLink } from "@/components/PageLink";
import { ProductPicture } from "@/components/product/ProductPicture";
import { useLang } from "@/components/WordsProvider";
import type { Product } from "@/constants/products";
import { priceLine } from "@/lib/measure";
import { blockStyle, isTall, productPath, sizeText, TONE_CLASS } from "@/lib/product";
import { cn } from "@/lib/utils";

interface ProductBlockProps
{
    product: Product;
    sizes: string;
    withSize?: boolean;
    eager?: boolean;
    style?: React.CSSProperties;
}

// 一个产品，一块墨色。整块都是链接，图的说明只给搜索用，不然产品名会念两遍
export function ProductBlock({ product, sizes, withSize, eager, style }: ProductBlockProps)
{
    const lang = useLang();
    return (
        <PageLink
            href={productPath(product)}
            className={cn("block-link ink", TONE_CLASS[product.tone], isTall(product.picture) && "block-tall")}
            style={{ ...blockStyle(product.picture), ...style }}
        >
            <span aria-hidden="true" className="block-picture">
                <ProductPicture picture={product.picture} alt={product.name[lang]} sizes={sizes} eager={eager} />
            </span>
            <span className="block-label figures">
                <b>{product.name[lang]}</b>
                {priceLine(lang, product, product.least)}
                {withSize && <span className="block-fact">{sizeText(lang, product)}</span>}
            </span>
        </PageLink>
    );
}
