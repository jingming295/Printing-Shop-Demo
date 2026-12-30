"use client";

import { AgentInfo } from "@/components/AgentInfo";
import { Icon } from "@/components/Icon";
import { PageLink } from "@/components/PageLink";
import { NamedPicture } from "@/components/product/ShopPicture";
import { ShopNameInput } from "@/components/site/ShopNameInput";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useLang, useWords } from "@/components/WordsProvider";
import { useQuery } from "@/hooks/useQuery";
import type { Design } from "@/lib/designs";
import { fill } from "@/lib/fill";
import { fitsTemplate } from "@/lib/print";
import { isPreset, TONE_CLASS } from "@/lib/product";
import { useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";

const ALL = "all";

function filter(id: string)
{
    const url = new URL(window.location.href);
    if (id === ALL) url.searchParams.delete("product");
    else url.searchParams.set("product", id);
    window.history.pushState(null, "", url);
}

export function TemplateGallery({ designs }: { designs: Record<string, Design[]> })
{
    const lang = useLang();
    const { gallery: t, all } = useWords("products");
    const { templates, templatePicture, products: label } = useWords("common");
    const wanted = useQuery("product");
    const products = useShop((shop) => shop.products).filter((p) => p.shown && isPreset(p) && designs[p.id]?.some(({ base }) => fitsTemplate(p, base)));
    const selected = products.find((p) => p.id === wanted);
    const options = [{ id: ALL, label: all }, ...products.map((p) => ({ id: p.id, label: p.name[lang] }))];
    // 全部展示时让不同产品交错出现，同一款海报和传单各自保留入口。
    const cards = (selected ? [selected] : products)
        .flatMap((product) => designs[product.id].filter(({ base }) => fitsTemplate(product, base)).map((design, index) => ({ product, design, index })))
        .sort((a, b) => a.index - b.index);
    const count = fill(t.count, cards.length);

    return (
        <div className="mx-auto max-w-[1500px] px-8 pt-12.5 pb-37.5 max-md:px-5 max-md:pt-7.5 max-md:pb-35">
            <div className="mx-auto max-w-[740px] text-center">
                <h1 className="text-title">{t.heading}</h1>
                <p className="mx-auto mt-4 max-w-[540px] text-balance">{t.lead}</p>
                <ShopNameInput className="mt-3 max-w-full text-[30px]" />
            </div>
            {products.length > 0 && (
                <OneOf value={selected?.id ?? ALL} onValueChange={filter} aria-label={t.filter} className="mt-8 flex flex-wrap justify-center gap-x-2 gap-y-1">
                    {options.map(({ id, label }) => (
                        <Toggle key={id} value={id} className="min-h-11 rounded-full px-4 text-[16px] font-semibold hover:bg-sand aria-pressed:bg-ink aria-pressed:text-paper max-md:px-3 max-md:text-[15px]">
                            {label}
                        </Toggle>
                    ))}
                </OneOf>
            )}
            <AgentInfo label={templates} value={count} className="mt-7 flex items-center gap-4 text-[15px] font-semibold before:h-px before:flex-1 before:bg-hair after:h-px after:flex-1 after:bg-hair">
                <span role="status">{cards.length ? count : t.empty}</span>
            </AgentInfo>
            <section aria-label={templates} className="mt-12 grid grid-cols-4 gap-x-6 gap-y-14 max-lg:grid-cols-3 max-md:grid-cols-2 max-md:gap-x-4 max-md:gap-y-10">
                {cards.map(({ product, design }, i) => (
                    <PageLink
                        key={product.id + "/" + design.id}
                        href={`/editor?product=${product.id}&packs=${product.least}&template=${design.id}`}
                        prefetch={false}
                        aria-label={fill(t.edit, design.name, product.name[lang])}
                        className="group min-w-0 text-ink no-underline"
                    >
                        <span className={cn("ink relative flex aspect-[5/4] items-center justify-center rounded-paper", TONE_CLASS[product.tone])}>
                            <NamedPicture
                                src={design.src}
                                names={design.names}
                                alt={fill(templatePicture, design.name, product.name[lang])}
                                quiet
                                eager={i < 4}
                                sizes="(max-width: 820px) 44vw, (max-width: 1060px) 30vw, 320px"
                                className="resting absolute shrink-0 motion-safe:transition-transform motion-safe:group-hover:-translate-y-1.5 motion-safe:group-focus-visible:-translate-y-1.5"
                                style={{ width: Math.min(92, 91 * design.src.width / design.src.height) + "%", rotate: i % 2 ? "3deg" : "-3deg" }}
                            />
                        </span>
                        <span className="mt-7 flex items-center justify-between gap-2 max-md:mt-5">
                            <span className="min-w-0 wrap-anywhere">
                                <b className="block text-[19px] leading-tight group-hover:underline max-md:text-[16px]">{design.name}</b>
                                <span className="small-type">{product.name[lang]}</span>
                            </span>
                            <Icon name="pencil" size={19} weight={2} className="shrink-0 text-red" />
                        </span>
                    </PageLink>
                ))}
            </section>
            {!cards.length && <div className="mt-12 text-center"><PageLink href="/products" className="under">{label}</PageLink></div>}
        </div>
    );
}
