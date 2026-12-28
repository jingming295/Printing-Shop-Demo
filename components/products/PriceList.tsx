"use client";

import { AgentInfo } from "@/components/AgentInfo";
import { PageLink } from "@/components/PageLink";
import { useLang, useWords } from "@/components/WordsProvider";
import { perWhat, pieces, rm, workDays } from "@/lib/measure";
import { productPath, sizeText } from "@/lib/product";
import { useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";

// 价目表。手机上只留产品和价钱两栏，其余写在产品名下面。卖家全都收起来时，整段不出现
export function PriceList()
{
    const t = useWords("products");
    const { size, paper, least, ready, price } = useWords("common");
    const lang = useLang();
    const products = useShop((shop) => shop.products).filter(({ shown }) => shown);
    const cell = "border-t border-hair py-[17px] pr-5 align-baseline text-[17px] leading-[25px] font-medium max-[760px]:py-3";
    const head = "pr-5 pb-3 align-bottom text-[15px] leading-[22px] font-semibold";
    const wide = "max-[760px]:hidden";

    if (!products.length) return null;
    return (
        <section className="px-8 pt-32 max-md:px-5 max-md:pt-19">
            <div className="mx-auto mb-11 flex max-w-[760px] flex-col items-center gap-3.5 text-center">
                <h2 className="text-section">{t.prices}</h2>
                <p className="font-medium text-balance">{t.pricesLead}</p>
            </div>
            <table className="mx-auto w-full max-w-[1180px] border-collapse text-left">
                <thead>
                    <tr>
                        <th scope="col" className={head}>{t.product}</th>
                        {[size, paper, least, ready].map((name) => <th key={name} scope="col" className={cn(head, wide)}>{name}</th>)}
                        <th scope="col" className={cn(head, "pr-0 text-right")}>{price}</th>
                    </tr>
                </thead>
                <tbody>
                    {products.map((product) =>
                    {
                        const name = product.name[lang];
                        const amount = pieces(lang, product.piece, product.least * product.per);
                        const each = perWhat(lang, product);
                        return (
                            <tr key={product.id}>
                                <td className={cell}>
                                    <PageLink href={productPath(product)} className="under -my-[7px] inline-flex py-[7px] font-head text-[24px] leading-[31px] tracking-[-0.01em] text-ink no-underline">
                                        {name}
                                    </PageLink>
                                    <span className="mt-1 hidden text-[15px] leading-[21px] max-[760px]:block">
                                        {sizeText(lang, product)}<br />{product.paper[lang]}<br />{t.from} {amount}
                                    </span>
                                </td>
                                <td className={cn(cell, wide, "figures")}>{sizeText(lang, product)}</td>
                                <td className={cn(cell, wide)}>{product.paper[lang]}</td>
                                <td className={cn(cell, wide, "figures")}>{amount}</td>
                                <td className={cn(cell, wide, "figures")}>{workDays(lang, product.days)}</td>
                                <td className={cn(cell, "figures pr-0 text-right whitespace-nowrap")}>
                                    <AgentInfo label={`${name}, ${price}`} value={`${rm(product.price)} ${each}`}>
                                        {rm(product.price)}
                                        <span className="block text-[15px]">{each}</span>
                                    </AgentInfo>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </section>
    );
}
