"use client";

import { useState } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { Icon } from "@/components/Icon";
import { DesignThumb } from "@/components/order/DesignThumb";
import { PageLink } from "@/components/PageLink";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioRow } from "@/components/ui/radio";
import { Tip } from "@/components/ui/tooltip";
import { useLang, useWords } from "@/components/WordsProvider";
import { STATUS_NAMES } from "@/constants/orders";
import { PRODUCTS } from "@/constants/products";
import { useNavigate } from "@/hooks/useNavigate";
import { longDate } from "@/lib/date";
import { fill } from "@/lib/fill";
import { COMMA, link } from "@/lib/lang";
import { pieces, rm } from "@/lib/measure";
import { lineNames, savePrintFile, withDesign } from "@/lib/printFile";
import { reopen, setStatus, useShop } from "@/lib/store/shop";
import { STATUSES, type Order, type OrderLine } from "@/lib/store/types";
import { cn } from "@/lib/utils";
import { LABEL, OUTLINE, Panel } from "./parts";

// 客人买的一样东西：看得到他的设计，可以打开，也可以拿印刷文件
function Line({ line, name, order }: { line: OrderLine; name: string; order: Order })
{
    const t = useWords("seller"), bill = useWords("bill"), lang = useLang(), navigate = useNavigate();
    const product = useShop((shop) => shop.products).find(({ id }) => id === line.product) ?? PRODUCTS.find(({ id }) => id === line.product);
    const [failed, setFailed] = useState(false), drawn = !!(line.doc || line.template);
    const design = () => withDesign(line, order.person, lang);

    return (
        <li className="grid grid-cols-[60px_minmax(0,1fr)_auto] items-center gap-x-3.5 py-2">
            <DesignThumb tone={product?.tone} design={line} picture={line.picture} className="size-15 rounded-paper" />
            <p className="min-w-0 break-words">
                <b className="block text-[15px] leading-[22px]">{line.name[lang]}</b>
                <span className="figures text-work-soft">{line.title && <span className="block">{line.title}</span>}{pieces(lang, line.piece, line.packs * line.per)}{!drawn && <span className="block">{t.noDesign}</span>}</span>
            </p>
            {drawn && (
                <span className="flex">
                    <Tip text={t.openDesign} name={fill(bill.open, name)}>
                        <Button variant="work-ghost" size="icon" onClick={async () => navigate(link(lang, `/editor?design=${await reopen(await design())}&packs=${line.packs}`))}><Icon name="pencil" /></Button>
                    </Tip>
                    <Tip text={t.getPdf} name={fill(bill.pdf, name)}>
                        <Button
                            variant="work-ghost"
                            size="icon"
                            onClick={async () =>
                            {
                                setFailed(false);
                                await savePrintFile(await design(), `${order.no} ${name}`).catch(() => setFailed(true));
                            }}
                            className="data-pending:opacity-45"
                        >
                            <Icon name="download" />
                        </Button>
                    </Tip>
                </span>
            )}
            {failed && <p role="alert" className="col-span-full mt-1.5 font-semibold text-red-small">{bill.failed}</p>}
        </li>
    );
}

export function OrderPanel({ order, who, ...panel }: { order: Order; who: string } & Pick<React.ComponentProps<typeof Panel>, "open" | "onClose" | "heading">)
{
    const t = useWords("seller"), bill = useWords("bill"), { states } = useWords("common"), lang = useLang();
    const { no, lines, goods, postage, total, state } = order;
    const at = STATUSES.indexOf(order.status), date = longDate(lang, order.date), names = lineNames(lines, lang);
    const sums = [[bill.goods, goods], [fill(bill.post, states[state]), postage], [bill.total, total]] as const;
    const told = [`${who}, ${states[state]}`, date, ...lines.map((line, i) => `${names[i]}: ${pieces(lang, line.piece, line.packs * line.per)}, ${rm(line.amount, true)}`), ...sums.map(([label, value]) => `${label}: ${rm(value, true)}`)].join(". ");

    return (
        <Panel {...panel} label={no} action={<PageLink href={`/bill?no=${no}`} aria-label={fill(bill.number, no)} className={cn(OUTLINE, "gap-2")}><Icon name="file" size={18} />{bill.bill}</PageLink>}>
            <p className="text-[15px] leading-[22px] font-medium break-words">{who}{COMMA[lang]}{states[state]}<span className="block text-work-soft">{date}</span></p>
            <div className="grid gap-x-10 @min-[660px]/panel:grid-cols-2">
                <div>
                    <h3 className={cn(LABEL, "font-sans")}>{bill.status}</h3>
                    <RadioGroup aria-label={fill(t.now, no)} value={order.status} onValueChange={(status) => { if (status) setStatus(no, status); }}>
                        {STATUSES.map((status, i) => <RadioRow key={status} value={status} passed={i <= at}>{STATUS_NAMES[status][lang]}</RadioRow>)}
                    </RadioGroup>
                </div>
                <div>
                    <h3 className={cn(LABEL, "font-sans")}>{t.items}</h3>
                    <ul>{lines.map((line, i) => <Line key={line.id} line={line} name={names[i]} order={order} />)}</ul>
                    <AgentInfo label={`${bill.total}, ${no}`} value={told} className="figures mt-3 border-t border-work-line pt-2.5 text-[15px] leading-[22px] font-medium">
                        {sums.map(([label, value], i) => <p key={label} className={cn("flex justify-between gap-4 py-[5px]", i === 2 && "font-bold")}><span>{label}</span><span className="whitespace-nowrap">{rm(value, true)}</span></p>)}
                    </AgentInfo>
                </div>
            </div>
        </Panel>
    );
}
