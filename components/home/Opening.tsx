"use client";

import { ProductBlock } from "@/components/product/ProductBlock";
import { PageLink } from "@/components/PageLink";
import { ShopNameInput } from "@/components/site/ShopNameInput";
import { buttonVariants } from "@/components/ui/button";
import { useWords } from "@/components/WordsProvider";
import { byHeight } from "@/lib/product";
import { useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";

// 第一屏：标题里打店名，下面的产品马上跟着变
export function Opening()
{
    const t = useWords("home");
    const { products: label } = useWords("common");
    // 再多就太挤了，其余的在产品页
    const products = useShop((shop) => shop.products).filter(({ shown }) => shown).slice(0, 9).sort(byHeight);

    return (
        <section className="opening">
            <div className="opening-words">
                <h1>
                    {t.before}&#8203; <ShopNameInput longest={6.2} inHeading />&#8203; {t.after}
                </h1>
                <p className="lines-pre">{t.lead}</p>
                <PageLink
                    href="/editor"
                    className={cn(
                        buttonVariants(),
                        "pointer-events-auto min-h-[max(52px,calc(52*var(--u)))] px-[max(26px,calc(26*var(--u)))] text-[length:max(17px,calc(17*var(--u)))]"
                    )}
                >
                    {t.open}
                </PageLink>
            </div>
            <section aria-label={label} className="opening-row">
                {products.map((product) => (
                    <ProductBlock key={product.id} product={product} eager sizes="(max-width: 640px) 46vw, (max-width: 1180px) 34vw, 18vw" />
                ))}
            </section>
        </section>
    );
}
