"use client";

import { useState } from "react";
import { ProductBlock } from "@/components/product/ProductBlock";
import { ShopNameInput } from "@/components/site/ShopNameInput";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useLang, useWords } from "@/components/WordsProvider";
import { byRow } from "@/lib/product";
import { useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";

const ALL = "all";

// 产品页上半：打店名、按品类挑、一排排产品
export function Shelf()
{
    const t = useWords("products");
    const { products: label } = useWords("common");
    const lang = useLang();
    const { categories, products } = useShop((shop) => shop);
    const [wanted, setWanted] = useState(ALL);
    // 卖家可能在另一个标签页删掉了这个品类
    const kind = categories.some(({ id }) => id === wanted) ? wanted : ALL;
    const shown = products.filter((product) => product.shown && (kind === ALL || product.category === kind)).sort(byRow);

    return (
        <>
            <section className="px-8 pt-12.5 text-center max-md:px-5 max-md:pt-7.5">
                <div className="mx-auto flex max-w-[760px] flex-col items-center gap-3.5">
                    <h1 className="text-title">{t.heading}</h1>
                    <div className="flex min-h-11 flex-wrap items-center justify-center gap-x-3 font-medium">
                        <span>{t.try}</span>
                        <ShopNameInput className="mb-1.5 max-w-full text-[30px]" />
                    </div>
                </div>
                <OneOf
                    value={kind}
                    onValueChange={setWanted}
                    aria-label={t.kinds}
                    className="mt-6.5 flex flex-wrap justify-center gap-x-7.5 max-md:-mx-5 max-md:flex-nowrap max-md:justify-start max-md:overflow-x-auto max-md:px-5 max-md:[scrollbar-width:none]"
                >
                    {[{ id: ALL, name: { [lang]: t.all } as Record<typeof lang, string> }, ...categories].map(({ id, name }) => (
                        <Toggle
                            key={id}
                            value={id}
                            className="min-w-11 flex-none px-0.5 text-[17px] leading-11 font-semibold whitespace-nowrap underline-offset-8 hover:underline hover:decoration-2 focus-visible:-outline-offset-3 aria-pressed:shadow-[inset_0_-3px_0_var(--color-red)] aria-pressed:no-underline"
                        >
                            {name[lang]}
                        </Toggle>
                    ))}
                </OneOf>
            </section>
            <section aria-label={label} className={cn("shelf mx-auto max-w-[1640px] px-8 pt-18 max-md:px-5 max-md:pt-11.5", kind === ALL && "pairs")}>
                {shown.map((product, i) => (
                    <ProductBlock key={product.id} product={product} withSize eager={i < 3} sizes="(max-width: 820px) 46vw, (max-width: 1640px) 34vw, 540px" />
                ))}
                {!shown.length && <p className="py-10 font-medium">{kind === ALL ? t.none : t.empty}</p>}
            </section>
        </>
    );
}
