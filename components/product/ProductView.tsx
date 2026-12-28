"use client";

import { useState } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { Icon } from "@/components/Icon";
import { PageLink } from "@/components/PageLink";
import { CutDrawing } from "@/components/product/CutDrawing";
import { DesignHero } from "@/components/product/DesignHero";
import { MoreProducts } from "@/components/product/MoreProducts";
import { ProductPicture } from "@/components/product/ProductPicture";
import { NamedPicture } from "@/components/product/ShopPicture";
import { Stepper } from "@/components/product/Stepper";
import { Missing } from "@/components/site/Missing";
import { buttonVariants } from "@/components/ui/button";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useLang, useWords } from "@/components/WordsProvider";
import { PRODUCTS, type Product } from "@/constants/products";
import { useQuery } from "@/hooks/useQuery";
import type { Design, Flat } from "@/lib/designs";
import { fill } from "@/lib/fill";
import { cents, millimetres, num, packLine, pieces, priceLine, rm, workDays } from "@/lib/measure";
import { designSize, fullPhoto, printRules, stepOf } from "@/lib/print";
import { ratioOf, sizeText, TONE_CLASS } from "@/lib/product";
import { useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";

function Order({ product, template }: { product: Product; template?: string })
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
                <PageLink href={template ? `${editor}&template=${template}` : editor} className={cn(buttonVariants(), "px-3")}>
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
    designs?: Design[]; // 卖家自己加的产品没有
    flat?: Flat;
}

// 卖家改了尺寸，长宽比不一样了，印好的那几张图就不能用
function stillFits(product: Product)
{
    const preset = PRODUCTS.find(({ id }) => id === product.id);
    if (!preset) return false;
    const [now, then] = [designSize(product), designSize(preset)];
    return Math.abs(now.width / now.height / (then.width / then.height) - 1) < 0.03;
}

export function ProductView({ id, about, ask, answer, designs = [], flat }: ProductViewProps)
{
    const t = useWords("product");
    const { size, paper, least, ready } = useWords("common");
    const lang = useLang();
    const product = useShop((shop) => shop.products.find((item) => item.id === id));
    const loaded = useShop((shop) => shop.ready);
    const goat = useQuery("goat");
    const [picked, setPicked] = useState<string | null>(null);

    // 卖家加的产品要等浏览器里的资料读完才知道有没有
    if (!product) return loaded ? <Missing title={t.deleted} text={t.deletedText} /> : <div className="min-h-[70vh]" />;

    const name = product.name[lang];
    const usable = stillFits(product) ? designs : [];
    // 卖家换了产品图，就先看到他的图，挑了设计才换过来
    const own = PRODUCTS.find((item) => item.id === product.id)?.picture !== product.picture;
    const found = usable.findIndex((item) => item.id === (picked ?? `goat-${goat}`)), at = found < 0 && !own ? 0 : found;
    const design: Design | undefined = usable[at];
    const pickName = product.id === "angpao" ? t.pickGoat : t.pick;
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
                    <div className={cn("ink relative", TONE_CLASS[product.tone], !design && "product-hero")}>
                        {design
                            ? <DesignHero designs={usable} at={at} piece={product.piece} alt={`${name}: ${design.name}`} />
                            : <div style={{ "--ratio": ratioOf(product.picture) } as React.CSSProperties}><ProductPicture picture={product.picture} alt={name} eager sizes="(max-width: 1060px) 94vw, 54vw" /></div>}
                    </div>
                    {design && (
                        <p role="status" className="mt-5 text-center font-medium">
                            <b className="block">{design.name}</b>
                            <span className="block text-balance">{design.note}</span>
                        </p>
                    )}
                </div>
                <div>
                    <h1 className="text-title">{name}</h1>
                    <AgentInfo label={`${name}, ${t.total}`} value={priceLine(lang, product, product.least)}>
                        <p className="figures mt-3.5 text-[24px] leading-8 font-bold">{priceLine(lang, product, product.least)}</p>
                    </AgentInfo>
                    <p className="mt-3 font-medium text-pretty">{about}</p>
                    {usable.length > 0 && (
                        <>
                            <p aria-hidden="true" className="mt-6.5 mb-2 text-[16px] leading-[22px] font-bold">{pickName}</p>
                            <OneOf value={design?.id ?? ""} onValueChange={setPicked} aria-label={pickName} className={cn("-mx-1.5 grid grid-cols-6 items-end gap-0.5", product.piece === "card" && "max-xs:grid-cols-3")}>
                                {usable.map((item) => (
                                    <Toggle key={item.id} value={item.id} aria-label={item.name} className="pb-px transition-transform duration-250 hover:-translate-y-1.5 aria-pressed:shadow-[inset_0_-3px_0_var(--color-red)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                                        <NamedPicture src={item.src} names={item.names} sizes="(max-width: 480px) 32vw, (max-width: 1060px) 16vw, 7vw" />
                                    </Toggle>
                                ))}
                            </OneOf>
                        </>
                    )}
                    <Order product={product} template={design?.id} />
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
                    <div className="max-md:order-first"><CutDrawing product={product} flat={stillFits(product) ? flat : undefined} /></div>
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
