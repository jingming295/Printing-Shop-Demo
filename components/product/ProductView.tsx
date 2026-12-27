"use client";

import { useState } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { Icon } from "@/components/Icon";
import { PageLink } from "@/components/PageLink";
import { CutDrawing } from "@/components/product/CutDrawing";
import { MoreProducts } from "@/components/product/MoreProducts";
import { ProductPicture } from "@/components/product/ProductPicture";
import { ShopPicture } from "@/components/product/ShopPicture";
import { Stepper } from "@/components/product/Stepper";
import { Missing } from "@/components/site/Missing";
import { buttonVariants } from "@/components/ui/button";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useLang, useWords } from "@/components/WordsProvider";
import { GOATS, type Goat } from "@/constants/goats";
import type { Product } from "@/constants/products";
import { useQuery } from "@/hooks/useQuery";
import { fill } from "@/lib/fill";
import { cents, millimetres, num, packLine, pieces, priceLine, rm, workDays } from "@/lib/measure";
import { designSize, fullPhoto, printRules, stepOf } from "@/lib/print";
import { ratioOf, sizeText, TONE_CLASS } from "@/lib/product";
import { useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";

const GOAT_SIZES = "(max-width: 480px) 48vw, (max-width: 1060px) 44vw, 24vw";

// 中间是挑中的，左右露出前后两只
function GoatHero({ goat }: { goat: Goat })
{
    const at = GOATS.indexOf(goat);
    const near = (step: number) => `goat-${GOATS[(at + step + GOATS.length) % GOATS.length]}`;
    const side = "absolute top-12 w-[38%] max-xs:top-6.5 max-xs:w-[41%]";
    return (
        <>
            <ShopPicture id={near(-1)} sizes={GOAT_SIZES} eager className={cn(side, "left-[2.5%] -rotate-8 max-xs:-left-[1%]")} />
            <ShopPicture id={near(1)} sizes={GOAT_SIZES} eager className={cn(side, "right-[2.5%] rotate-8 max-xs:-right-[1%]")} />
            <ShopPicture id={`goat-${goat}`} sizes={GOAT_SIZES} eager className="absolute -top-11.5 left-[27.3%] w-[45.4%] max-xs:-top-8.5 max-xs:left-1/4 max-xs:w-1/2" />
        </>
    );
}

function Order({ product, goat }: { product: Product; goat?: Goat })
{
    const t = useWords("product");
    const { products: all } = useWords("common");
    const lang = useLang();
    const [asked, setAsked] = useState(0);
    const name = product.name[lang];

    if (!product.shown)
    {
        return (
            <>
                <p className="mt-6.5 font-bold">{t.notForSale}</p>
                <PageLink href="/products" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>{all}</PageLink>
            </>
        );
    }

    const least = product.least * product.per;
    const count = Math.max(asked, least);
    const packs = count / product.per;
    const step = stepOf(product);
    const total = rm(cents(product.price * packs));
    const note = packLine(lang, product, packs);
    const editor = `/editor?product=${product.id}&packs=${packs}`;

    return (
        <>
            <div className="mt-6.5 grid grid-cols-2 items-end gap-5 max-xs:grid-cols-1">
                <div>
                    <p aria-hidden="true" className="mb-1.5 text-[16px] leading-[22px] font-bold">{t.manyShort}</p>
                    <Stepper
                        label={fill(t.many, name)}
                        fewer={fill(t.fewer, num(step))}
                        more={fill(t.more, num(step))}
                        value={count}
                        least={least}
                        per={product.per}
                        step={step}
                        onChange={setAsked}
                    />
                </div>
                <AgentInfo label={t.total} value={`${total}, ${note}`}>
                    <p role="status" className="figures font-head text-[40px] leading-[50px] tracking-[-0.02em]">
                        {total}
                        <span className="block font-sans text-[15px] leading-5 font-medium tracking-normal">{note}</span>
                    </p>
                </AgentInfo>
            </div>
            <div className="mt-5.5 grid grid-cols-2 gap-3 max-xs:grid-cols-1">
                <PageLink href={goat ? `${editor}&template=goat-${goat}` : editor} className={cn(buttonVariants(), "px-3")}>
                    <Icon name="pencil" weight={2} />
                    {t.design}
                </PageLink>
                <PageLink href={`${editor}&upload=1`} className={cn(buttonVariants({ variant: "outline" }), "px-3")}>
                    <Icon name="upload" weight={2} />
                    {t.file}
                </PageLink>
            </div>
            <p className="small-type mt-3.5">{t.demo}</p>
        </>
    );
}

interface ProductViewProps
{
    id: string | null;
    about: string;
    ask: string;
    answer: string;
}

export function ProductView({ id, about, ask, answer }: ProductViewProps)
{
    const t = useWords("product");
    const { goats, size, paper, least, ready } = useWords("common");
    const lang = useLang();
    const product = useShop((shop) => shop.products.find((item) => item.id === id));
    const loaded = useShop((shop) => shop.ready);
    const asked = useQuery("goat") as Goat | null;
    const [picked, setPicked] = useState<Goat | null>(null);

    // 卖家加的产品要等浏览器里的资料读完才知道有没有
    if (!product) return loaded ? <Missing title={t.deleted} text={t.deletedText} /> : <div className="min-h-[70vh]" />;

    const name = product.name[lang];
    const goat = product.picture === "red-packets" ? picked ?? (asked && GOATS.includes(asked) ? asked : GOATS[0]) : undefined;
    const paperSize = designSize(product);
    const rules = printRules(paperSize.width, paperSize.height);
    const amount = product.least * product.per;
    const facts = [
        [size, sizeText(lang, product)],
        [paper, product.paper[lang]],
        [least, product.pack === "single" ? pieces(lang, product.piece, amount) : fill(product.pack === "box" ? t.inBoxes : t.inPacks, num(amount), num(product.per))],
        [ready, workDays(lang, product.days)],
    ];
    const guides = [millimetres(lang, paperSize.width, paperSize.height), rules.bleed, rules.safe, fullPhoto(paperSize.width, paperSize.height)];
    const asks = [t.asks.real, t.asks.get, { ask, answer }, t.asks.change];

    const guide = (i: number) => (
        <div className="max-md:grid max-md:grid-cols-[30px_minmax(0,1fr)] max-md:gap-x-3.5">
            <span className="figures inline-grid size-7.5 place-items-center rounded-full bg-ink text-[16px] font-bold text-white max-md:row-span-2 max-md:mt-px">{i + 1}</span>
            <h3 className="mt-2.5 mb-1 text-[24px] leading-[31px] tracking-[-0.01em] max-md:mt-0">{t.guides[i].name}</h3>
            <p className="small-type font-medium text-balance">{fill(t.guides[i].text, guides[i])}</p>
        </div>
    );
    const far = "px-8 pt-34 max-md:px-5 max-md:pt-23";

    return (
        <>
            <section className="grid grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)] items-start gap-14 px-8 pt-15.5 max-lg:grid-cols-1 max-lg:gap-9 max-md:px-5 max-md:pt-13">
                <div>
                    <div className={cn("ink relative", TONE_CLASS[product.tone], goat ? "h-151 max-md:h-105 max-xs:h-81.5" : "product-hero")}>
                        {goat
                            ? <GoatHero goat={goat} />
                            : <div style={{ "--ratio": ratioOf(product.picture) } as React.CSSProperties}><ProductPicture picture={product.picture} alt={name} eager sizes="(max-width: 1060px) 94vw, 54vw" /></div>}
                    </div>
                    {goat && (
                        <p role="status" className="mt-5 text-center font-medium">
                            <b>{goats[goat]}</b><br />{t.inks[goat]}
                        </p>
                    )}
                </div>
                <div>
                    <h1 className="text-title">{name}</h1>
                    <AgentInfo label={`${name}, ${t.total}`} value={priceLine(lang, product, product.least)}>
                        <p className="figures mt-3.5 text-[24px] leading-8 font-bold">{priceLine(lang, product, product.least)}</p>
                    </AgentInfo>
                    <p className="mt-3 font-medium text-pretty">{about}</p>
                    {goat && (
                        <>
                            <p aria-hidden="true" className="mt-6.5 mb-2 text-[16px] leading-[22px] font-bold">{t.pickGoat}</p>
                            <OneOf value={goat} onValueChange={(value) => setPicked(value as Goat)} aria-label={t.pickGoat} className="-mx-1.5 grid grid-cols-6 gap-0.5">
                                {GOATS.map((item) => (
                                    <Toggle key={item} value={item} aria-label={goats[item]} className="pb-px transition-transform duration-250 hover:-translate-y-1.5 aria-pressed:shadow-[inset_0_-3px_0_var(--color-red)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                                        <ShopPicture id={`goat-${item}`} sizes="(max-width: 1060px) 16vw, 7vw" />
                                    </Toggle>
                                ))}
                            </OneOf>
                        </>
                    )}
                    <Order product={product} goat={goat} />
                </div>
            </section>

            <section aria-label={t.facts} className="px-8 pt-13 max-md:px-5 max-md:pt-11">
                <dl className="figures grid grid-cols-4 border-y border-hair max-md:grid-cols-2">
                    {facts.map(([label, value]) => (
                        <div key={label} className="px-3 pt-5 pb-5.5 text-center text-[17px] leading-[25px] font-medium text-balance max-md:px-2 max-md:py-3.5">
                            <dt className="text-[15px] leading-[22px] font-semibold">{label}</dt>
                            <dd className="mt-0.5">{value}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            <section className={far}>
                <div className="mx-auto mb-13 flex max-w-[760px] flex-col items-center gap-3.5 text-center">
                    <h2 className="text-section">{t.guide}</h2>
                    <p className="font-medium text-balance">{t.guideLead}</p>
                </div>
                <div className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)_340px_minmax(0,1fr)] items-center gap-14 max-md:grid-cols-1 max-md:gap-7.5">
                    <div className="flex flex-col gap-11 text-right max-md:gap-5.5 max-md:text-left">{guide(0)}{guide(1)}</div>
                    <div className="max-md:order-first"><CutDrawing product={product} /></div>
                    <div className="flex flex-col gap-11 max-md:gap-5.5">{guide(2)}{guide(3)}</div>
                </div>
            </section>

            <section className={far}>
                <h2 className="text-section mb-11.5 text-center">{t.questions}</h2>
                <div className="mx-auto grid max-w-[1040px] grid-cols-2 gap-x-18 gap-y-11 max-md:grid-cols-1 max-md:gap-7.5">
                    {asks.map((item) => (
                        <div key={item.ask}>
                            <h3 className="text-[24px] leading-[31px] tracking-[-0.01em]">{item.ask}</h3>
                            <p className="mt-2 text-[17px] leading-[26px] font-medium text-pretty">{item.answer}</p>
                        </div>
                    ))}
                </div>
            </section>

            <MoreProducts without={product.id} title={t.others} />
        </>
    );
}
