"use client";

import { useState } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { DesignThumb } from "@/components/order/DesignThumb";
import { PageLink } from "@/components/PageLink";
import { Stepper } from "@/components/product/Stepper";
import { trackDemoOrder } from "@/components/site/Analytics";
import { Sign } from "@/components/site/Brand";
import { StateSelect } from "@/components/site/StateSelect";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLang, useWords } from "@/components/WordsProvider";
import { isEast, POST_DAYS, postage } from "@/constants/states";
import { useNavigate } from "@/hooks/useNavigate";
import { fill } from "@/lib/fill";
import { link } from "@/lib/lang";
import { num, packLine, rm, workDays } from "@/lib/measure";
import { stepOf } from "@/lib/print";
import { getShop, placeOrder, putBack, reckon, removeLine, setPacks, setPerson, useShop, type Shop } from "@/lib/store/shop";
import type { BasketLine } from "@/lib/store/types";

type Item = ReturnType<typeof reckon>["lines"][number];
type Removed = { line: BasketLine; name: string };

const TEXT_LINK = buttonVariants({ variant: "text", size: "text" });

function Line({ item: { line, product, design, packs, counts, amount }, name, back, onRemove }: { item: Item; name: string; back: boolean; onRemove: () => void })
{
    const t = useWords("basket"), lang = useLang();
    const step = product ? stepOf(product) : 1;
    return (
        <AgentInfo
            label={name}
            value={product && counts ? `${packLine(lang, product, packs)}, ${rm(amount, true)}` : product ? t.notForSale : t.goneText}
            className="grid grid-cols-[148px_minmax(0,1fr)] gap-x-6.5 max-sm:grid-cols-[104px_minmax(0,1fr)] max-sm:gap-x-4 max-[374px]:grid-cols-[80px_minmax(0,1fr)] max-[374px]:gap-x-3.5"
        >
            <DesignThumb tone={product?.tone} design={design} picture={product?.picture} className="h-[158px] max-sm:h-[124px] max-[374px]:h-25" />
            <div className="min-w-0">
                <div className="flex justify-between gap-3">
                    <h2 className="text-[28px] leading-[35px] tracking-[-0.015em] max-sm:text-[22px] max-sm:leading-[30px]">{product?.name[lang] ?? t.gone}</h2>
                    {counts && <b className="figures text-[19px] leading-[35px] whitespace-nowrap max-sm:text-[18px] max-sm:leading-[30px]">{rm(amount, true)}</b>}
                </div>
                <p className="small-type font-medium break-words">{design ? design.title : product && t.noDesign}</p>
                {!counts && <p className="small-type mt-1.5 font-semibold text-red-small">{product ? t.notForSale : t.goneText}</p>}
                <div className="mt-3.5 flex flex-wrap items-center gap-x-5.5 gap-y-1.5">
                    {product && counts && (
                        <Stepper
                            small
                            label={fill(t.many, name)}
                            fewer={fill(t.fewer, num(step), name)}
                            more={fill(t.more, num(step), name)}
                            value={packs * product.per}
                            least={product.least * product.per}
                            per={product.per}
                            step={step}
                            onChange={(count) => setPacks(line.id, count / product.per)}
                        />
                    )}
                    <div className="flex flex-wrap gap-x-5.5">
                        {product && (
                            <PageLink
                                href={design ? `/editor?design=${design.id}&packs=${packs}` : `/editor?product=${product.id}&packs=${packs}`}
                                aria-label={`${design ? t.edit : t.design}: ${name}`}
                                className={TEXT_LINK}
                            >
                                {design ? t.edit : t.design}
                            </PageLink>
                        )}
                        <Button variant="text" size="text" autoFocus={back} aria-label={`${t.remove}: ${name}`} onClick={onRemove}>{t.remove}</Button>
                    </div>
                </div>
            </div>
        </AgentInfo>
    );
}

// 移除以后原地留一行，可以反悔
function Gone({ name, onUndo }: { name: string; onUndo: () => void })
{
    const t = useWords("basket"), { undo } = useWords("common");
    return (
        <div className="flex flex-wrap items-center gap-x-5.5">
            <p role="status" className="font-medium break-words">{fill(t.removed, name)}</p>
            <Button variant="text" size="text" autoFocus aria-label={`${undo}: ${name}`} onClick={onUndo}>{undo}</Button>
        </div>
    );
}

export function Basket()
{
    const t = useWords("basket"), { states, yourName, toProducts } = useWords("common");
    const lang = useLang(), navigate = useNavigate();
    const now = useShop((all) => all);
    // 下单后购物篮就空了。换到账单页以前，画面停在下单那一刻
    const [sent, setSent] = useState<Shop | null>(null);
    const [typed, setTyped] = useState<string | null>(null);
    const [removed, setRemoved] = useState<Removed[]>([]);
    const [back, setBack] = useState("");

    const shop = sent ?? now;
    if (!shop.ready)
    {
        return (
            <section className="min-h-[90vh] px-8 pt-12.5 max-md:px-5 max-md:pt-7">
                <h1 className="text-title text-center">{t.heading}</h1>
            </section>
        );
    }

    const { lines, goods, postage: post, total } = reckon(shop);
    const seen: Record<string, number> = {};
    const items = lines.map((item) =>
    {
        // 同一个产品、同一个设计名可能不止一行，名字后面加个号
        const name = [item.product?.name[lang] ?? t.gone, item.design?.title].filter(Boolean).join(lang === "zh" ? "，" : ", ");
        seen[name] = (seen[name] ?? 0) + 1;
        return { ...item, name: seen[name] > 1 ? `${name} (${seen[name]})` : name };
    });
    const gone = removed.filter(({ line }) => !lines.some((item) => item.line.id === line.id));

    const drop = (line: BasketLine, name: string) =>
    {
        setRemoved([...gone, { line, name }]);
        return removeLine(line.id);
    };
    const undo = ({ line }: Removed) =>
    {
        setBack(line.id);
        return putBack(line);
    };
    const own = shop.orders.some(({ sample }) => !sample) && <PageLink href="/bill" className={TEXT_LINK}>{t.orders}</PageLink>;

    if (!items.length)
    {
        return (
            <section className="mx-auto flex max-w-[760px] flex-col items-center gap-3.5 px-8 pt-24 pb-55 text-center max-md:px-5 max-md:pt-16 max-md:pb-45">
                {gone.length > 0 && <Gone name={gone[gone.length - 1].name} onUndo={() => undo(gone[gone.length - 1])} />}
                <h1 className="text-title">{t.empty}</h1>
                <p className="font-medium text-balance">{t.emptyText}</p>
                <div className="mt-3.5 flex flex-wrap justify-center gap-3">
                    <PageLink href="/products" className={buttonVariants()}>{toProducts}</PageLink>
                    <PageLink href="/editor" className={buttonVariants({ variant: "outline" })}>{t.toEditor}</PageLink>
                </div>
                {own}
            </section>
        );
    }

    const who = typed ?? (shop.person || shop.name);
    const place = async () =>
    {
        setSent(getShop());
        const order = await placeOrder(who.trim());
        if (order)
        {
            trackDemoOrder();
            return navigate(link(lang, `/bill?no=${order.no}`));
        }
        setSent(null);
    };
    const [before, after] = t.to.split("#");
    const rows = [...items.map((item) => ({ id: item.line.id, made: item.line.made, item, note: undefined })), ...gone.map((note) => ({ id: note.line.id, made: note.line.made, item: undefined, note }))].sort((a, b) => a.made - b.made);
    const posting = fill(t.post, states[shop.state]);

    return (
        <>
            <h1 className="text-title px-8 pt-12.5 text-center max-md:px-5 max-md:pt-7">{t.heading}</h1>
            <div className="mx-auto grid max-w-[1240px] grid-cols-2 items-start gap-18 px-8 pt-14 pb-39 max-lg:max-w-[704px] max-lg:grid-cols-1 max-lg:gap-14 max-md:px-5 max-md:pt-8.5 max-md:pb-32.5">
                <div className="min-w-0">
                    <ul>
                        {rows.map(({ id, item, note }) => (
                            <li key={id} className="border-b border-hair pt-8.5 pb-6.5 first:pt-0">
                                {item
                                    ? <Line item={item} name={item.name} back={back === id} onRemove={() => drop(item.line, item.name)} />
                                    : <Gone name={note.name} onUndo={() => undo(note)} />}
                            </li>
                        ))}
                    </ul>
                    <div className="mt-8 grid gap-5.5">
                        <div>
                            <StateSelect label={t.where} />
                            <p className="small-type mt-2 font-medium">{fill(t.days, workDays(lang, POST_DAYS[isEast(shop.state) ? "east" : "west"]), rm(postage(shop.state)))}</p>
                        </div>
                        <div>
                            <Label htmlFor="bill-name">{t.who}</Label>
                            <Input
                                id="bill-name"
                                aria-describedby="bill-name-note"
                                value={who}
                                maxLength={40}
                                autoComplete="off"
                                onValueChange={(value) =>
                                {
                                    setTyped(value);
                                    setPerson(value.trim());
                                }}
                            />
                            <p id="bill-name-note" className="small-type mt-2 font-medium">{t.keep}</p>
                        </div>
                    </div>
                </div>

                <section aria-label={t.bill} className="sheet px-11 pt-10 pb-9 max-sm:px-5 max-sm:pt-6 max-sm:pb-5.5 lg:sticky lg:top-6">
                    <div className="flex items-center justify-between gap-4">
                        <h2 className="text-[40px] leading-12 tracking-[-0.022em]">{t.bill}</h2>
                        <Sign className="gap-2 text-[18px] leading-6" />
                    </div>
                    <p className="mt-3.5 mb-4 font-medium break-words">{before}<b>{who.trim() || yourName}</b>{after.replace("@", () => states[shop.state])}</p>
                    <div className="figures border-t-2 border-b border-t-ink border-b-hair py-2 text-[17px] leading-[25px] font-medium">
                        {items.map(({ line, product, packs, counts, amount }) => product && counts && (
                            <div key={line.id} className="flex justify-between gap-5 py-3">
                                <span>{product.name[lang]}<span className="block text-[15px] leading-[21px]">{packLine(lang, product, packs)}</span></span>
                                <span className="whitespace-nowrap">{rm(amount, true)}</span>
                            </div>
                        ))}
                        <div className="flex justify-between gap-5 py-3">
                            <span>{posting}</span>
                            <span className="whitespace-nowrap">{rm(post, true)}</span>
                        </div>
                    </div>
                    <AgentInfo label={t.total} value={`${rm(goods, true)} + ${posting} ${rm(post, true)} = ${rm(total, true)}. ${t.charged}: ${rm(0, true)}`}>
                        <p role="status" className="flex items-baseline justify-between gap-4 pt-4.5 pb-1">
                            <span className="text-[19px] leading-[26px] font-bold">{t.total}</span>
                            <span className="font-head text-[42px] leading-[52px] tracking-[-0.02em] whitespace-nowrap max-[374px]:text-[36px]">{rm(total, true)}</span>
                        </p>
                        <p className="figures flex justify-between gap-5 pb-6.5 text-[17px] leading-[25px] font-bold text-red-small">
                            <span>{t.charged}</span>
                            <span className="whitespace-nowrap">{rm(0, true)}</span>
                        </p>
                    </AgentInfo>
                    <Button
                        data-agent-confirm={fill(t.sure, rm(total, true))}
                        disabled={!goods}
                        onClick={place}
                        className="min-h-15 w-full text-[19px] leading-7"
                    >
                        {t.place}
                    </Button>
                    <p className="small-type mt-3.5 text-center font-medium text-balance">{t.noCard}</p>
                    {own && <p className="mt-1.5 text-center">{own}</p>}
                </section>
            </div>
        </>
    );
}
