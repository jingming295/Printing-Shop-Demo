"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import stamp from "@/assets/pictures/stamp.webp";
import { AgentInfo } from "@/components/AgentInfo";
import { Icon } from "@/components/Icon";
import { PrintFiles } from "@/components/order/PrintFiles";
import { PageLink } from "@/components/PageLink";
import { Sign } from "@/components/site/Brand";
import { Missing } from "@/components/site/Missing";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLang, useWords } from "@/components/WordsProvider";
import { SITE_NAME } from "@/config/site";
import { STATUS_NAMES } from "@/constants/orders";
import { useNavigate } from "@/hooks/useNavigate";
import { useQuery } from "@/hooks/useQuery";
import { longDate } from "@/lib/date";
import { fill } from "@/lib/fill";
import { link } from "@/lib/lang";
import { packCount, packLine, rm } from "@/lib/measure";
import { reopen, useShop } from "@/lib/store/shop";
import { STATUSES, type Order, type OrderLine } from "@/lib/store/types";
import { cn } from "@/lib/utils";

const TABLE = "figures w-full border-collapse text-left text-[17px] leading-[25px] font-medium [&_:is(td,th)]:pr-4 [&_:is(td,th)]:align-top [&_:is(td,th):last-child]:pr-0 [&_th]:pb-2.5 [&_th]:text-[15px] [&_th]:leading-[22px] [&_th]:font-semibold [&_td]:border-t [&_td]:border-hair [&_td]:py-3.75";
const SMALL = "block text-[15px] leading-[21px]";

// 设计的名字，点了就在编辑器里打开；打印出来只是普通的字
function DesignLink({ line, name }: { line: OrderLine; name: string })
{
    const t = useWords("bill"), lang = useLang(), navigate = useNavigate();
    if (!line.title) return null;
    if (!line.doc) return <span className={SMALL}>{line.title}</span>;
    return (
        <Button
            variant="bare"
            size="bare"
            aria-label={fill(t.open, name)}
            onClick={async () => navigate(link(lang, `/editor?design=${await reopen(line)}&packs=${line.packs}`))}
            className={cn(SMALL, "relative text-left font-medium break-words underline decoration-1 underline-offset-3 after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:text-red-deep hover:decoration-2 print:no-underline")}
        >
            {line.title}
        </Button>
    );
}

function Sheet({ order }: { order: Order })
{
    const t = useWords("bill"), { states, yourName } = useWords("common"), lang = useLang();
    const { no, lines, goods, postage, total, person, state } = order;
    const date = longDate(lang, order.date), who = person || yourName, posting = fill(t.post, states[state]);
    const names = lines.map(({ name, title }) => [name[lang], title].filter(Boolean).join(lang === "zh" ? "，" : ", "));
    const told = [
        `${t.to} ${who}, ${states[state]}`,
        date,
        ...lines.map((line, i) => `${names[i]}: ${packLine(lang, line, line.packs)}, ${rm(line.amount, true)}`),
        `${posting}: ${rm(postage, true)}`,
        `${t.total}: ${rm(total, true)}`,
        `${t.charged}: ${rm(0, true)}`,
    ].join(". ");
    const sum = "flex justify-between gap-5 py-1.5 text-[17px] leading-[25px]";

    return (
        <AgentInfo label={fill(t.number, no)} value={told} className="sheet mx-auto max-w-[860px] px-16 pt-14 pb-13 max-sm:px-5 max-sm:pt-7.5 max-sm:pb-8.5 max-[374px]:px-4 print:max-w-none print:p-0">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <h2 className="text-[52px] leading-15 tracking-[-0.022em]">{t.bill}</h2>
                <Sign />
            </div>
            <div className="mt-6.5 mb-9.5 flex flex-wrap justify-between gap-x-10 gap-y-4 text-[17px] leading-[25px] font-medium">
                <p className="min-w-0 break-words">{t.to}<br /><b>{who}</b><br />{states[state]}</p>
                <p><b className="figures">{no}</b><br />{date}<br />{t.sample}</p>
            </div>
            <table className={TABLE}>
                <thead>
                    <tr>
                        <th scope="col">{t.what}</th>
                        <th scope="col" className="max-sm:hidden">{t.many}</th>
                        <th scope="col" className="text-right max-sm:hidden">{t.each}</th>
                        <th scope="col" className="text-right">{t.amount}</th>
                    </tr>
                </thead>
                <tbody className="[&>:first-child>td]:border-t-2 [&>:first-child>td]:border-ink">
                    {lines.map((line, i) => (
                        <tr key={line.id} className="break-inside-avoid">
                            <td>
                                <b>{line.name[lang]}</b>
                                <DesignLink line={line} name={names.indexOf(names[i]) < i ? `${names[i]} (${i + 1})` : names[i]} />
                                <span className={cn(SMALL, "sm:hidden")}>{packLine(lang, line, line.packs)}</span>
                            </td>
                            <td className="max-sm:hidden">{packCount(lang, line, line.packs)}</td>
                            <td className="text-right whitespace-nowrap max-sm:hidden">{rm(line.price, true)}</td>
                            <td className="text-right whitespace-nowrap">{rm(line.amount, true)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="figures relative break-inside-avoid border-t border-hair pt-4 font-medium max-sm:pb-33.5">
                <div className="ml-auto w-85 max-sm:w-full">
                    <p className={sum}><span>{t.goods}</span><span>{rm(goods, true)}</span></p>
                    <p className={sum}><span>{posting}</span><span>{rm(postage, true)}</span></p>
                    <p className="mt-2 flex items-baseline justify-between gap-4 border-t-2 border-ink pt-3">
                        <span className="text-[19px] leading-[26px] font-bold">{t.total}</span>
                        <span className="font-head text-[42px] leading-[52px] font-normal tracking-[-0.02em] whitespace-nowrap max-[374px]:text-[36px]">{rm(total, true)}</span>
                    </p>
                    <p className={cn(sum, "font-bold text-red-small")}><span>{t.charged}</span><span>{rm(0, true)}</span></p>
                </div>
                <Image
                    src={stamp}
                    alt={t.stamp}
                    sizes="190px"
                    loading="eager"
                    className="absolute right-[430px] -bottom-5.5 size-47.5 -rotate-9 max-md:right-auto max-md:left-[calc(50%-300px)] max-sm:-bottom-8.5 max-sm:left-1/2 max-sm:-ml-18.75 max-sm:size-37.5"
                />
            </div>
        </AgentInfo>
    );
}

// 五步走到哪一步。大屏横着排，手机上竖着排
function Steps({ order }: { order: Order })
{
    const t = useWords("bill"), lang = useLang();
    const at = STATUSES.indexOf(order.status), now = STATUS_NAMES[order.status][lang];
    return (
        <AgentInfo label={fill("#, @", t.where, order.no)} value={now}>
            <p role="status" className="sr-only">{now}</p>
            <ol className="mx-auto grid max-w-[1080px] grid-cols-5 max-md:max-w-80 max-md:grid-cols-1">
                {STATUSES.map((status, i) => (
                    <li
                        key={status}
                        aria-current={i === at ? "step" : undefined}
                        className={cn(
                            "relative text-center text-[17px] leading-[25px] max-md:grid max-md:grid-cols-[34px_minmax(0,1fr)] max-md:gap-x-3.5 max-md:pb-5 max-md:text-left",
                            "not-first:before:absolute not-first:before:top-4 not-first:before:right-[calc(50%+26px)] not-first:before:left-[calc(-50%+26px)] not-first:before:h-0.5 not-first:before:bg-ink/24 max-md:before:hidden",
                            "max-md:not-last:after:absolute max-md:not-last:after:top-9.5 max-md:not-last:after:bottom-1 max-md:not-last:after:left-4 max-md:not-last:after:w-0.5 max-md:not-last:after:bg-ink/24",
                            i === at ? "font-bold" : "font-medium"
                        )}
                    >
                        <span className={cn("mx-auto mb-3 grid size-8.5 place-items-center rounded-full border-2 transition-colors duration-300 max-md:m-0", i <= at ? "border-red bg-red text-white" : "border-ink text-transparent")}>
                            <Icon name="check" size={18} weight={3} />
                        </span>
                        <span className="max-md:pt-1">{STATUS_NAMES[status][lang]}</span>
                    </li>
                ))}
            </ol>
        </AgentInfo>
    );
}

function OwnOrders({ orders, no }: { orders: Order[]; no?: string })
{
    const t = useWords("bill"), lang = useLang();
    return (
        <section className="px-8 pt-32 pb-37.5 max-md:px-5 max-md:pt-23 max-md:pb-35 print:hidden">
            <h2 className="text-section mb-7.5 text-center">{t.orders}</h2>
            <table className={cn(TABLE, "mx-auto max-w-[860px]")}>
                <thead>
                    <tr>
                        <th scope="col">{t.order}</th>
                        <th scope="col" className="max-sm:hidden">{t.date}</th>
                        <th scope="col">{t.status}</th>
                        <th scope="col" className="text-right">{t.total}</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map((order) => (
                        <tr key={order.no}>
                            <td>
                                {order.no === no
                                    ? <b aria-current="page">{no}</b>
                                    : <PageLink href={`/bill?no=${order.no}`} className="-my-2.5 inline-block py-2.5 font-bold underline decoration-1 underline-offset-4">{order.no}</PageLink>}
                                <span className={cn(SMALL, "whitespace-nowrap sm:hidden")}>{longDate(lang, order.date)}</span>
                            </td>
                            <td className="max-sm:hidden">{longDate(lang, order.date)}</td>
                            <td>{STATUS_NAMES[order.status][lang]}</td>
                            <td className="text-right whitespace-nowrap">{rm(order.total, true)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}

export function Bill()
{
    const t = useWords("bill"), asked = useQuery("no");
    const { ready, orders, fresh } = useShop((shop) => shop);
    const own = orders.filter(({ sample }) => !sample).reverse();
    // 网址里没有号码，就开最近的一张
    const order = orders.find(({ no }) => no === (asked ?? own[0]?.no)), no = order?.no;

    // 点了另一张账单：还是同一页，自己回到开头
    const heading = useRef<HTMLHeadingElement>(null), last = useRef(no);
    useEffect(() =>
    {
        if (no && last.current && no !== last.current)
        {
            window.scrollTo(0, 0);
            heading.current?.focus({ preventScroll: true });
        }
        last.current = no;
    }, [no]);

    // 存成 PDF 时，浏览器用网页标题做文件名
    useEffect(() =>
    {
        if (!no) return;
        let title = "";
        const before = () =>
        {
            title = document.title;
            document.title = `${SITE_NAME} ${fill(t.number, no)}`;
        };
        const after = () => { document.title = title; };
        window.addEventListener("beforeprint", before);
        window.addEventListener("afterprint", after);
        return () =>
        {
            window.removeEventListener("beforeprint", before);
            window.removeEventListener("afterprint", after);
        };
    }, [no, t]);

    if (!ready) return <div className="min-h-[90vh]" />;
    if (!order)
    {
        return (
            <>
                <Missing title={asked ? t.unknown : t.none} text={asked ? t.unknownText : t.noneText} />
                {own.length > 0 && <OwnOrders orders={own} />}
            </>
        );
    }

    return (
        <>
            <section className="flex flex-col items-center gap-3.5 px-8 pt-12.5 text-center max-md:px-5 max-md:pt-6.5 print:hidden">
                <h1 ref={heading} tabIndex={-1} className="text-title lines-pre outline-none">{fresh === no && order.status === "received" ? t.done : fill(t.number, order.no)}</h1>
                <p className="lines-pre font-medium text-balance">{order.sample ? t.leadSample : t.lead}</p>
                <div className="mt-3 mb-10.5 flex flex-wrap justify-center gap-3 max-sm:w-max max-sm:max-w-full max-sm:flex-col">
                    <Button onClick={() => window.print()}><Icon name="download" weight={2} />{t.save}</Button>
                    <PrintFiles order={order} />
                </div>
            </section>
            <div className="px-8 max-md:px-5 print:p-0"><Sheet order={order} /></div>
            <section className={cn("px-8 pt-32 max-md:px-5 max-md:pt-23 print:hidden", !own.length && "pb-37.5")}>
                <div className="mx-auto mb-11 flex max-w-[760px] flex-col items-center gap-3.5 text-center">
                    <h2 className="text-section">{t.where}</h2>
                    <p className="lines-pre font-medium text-balance">{t.whereText}</p>
                </div>
                <Steps order={order} />
                <p className="mt-8.5 text-center"><PageLink href={`/seller?no=${order.no}`} className={buttonVariants()}><Icon name="swap" weight={2.4} />{t.seller}</PageLink></p>
            </section>
            {own.length > 0 && <OwnOrders orders={own} no={order.no} />}
        </>
    );
}
