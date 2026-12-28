"use client";

import { useState } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { Button } from "@/components/ui/button";
import { useLang, useWords } from "@/components/WordsProvider";
import { STATUS_NAMES } from "@/constants/orders";
import { longDate } from "@/lib/date";
import { fill } from "@/lib/fill";
import { COMMA } from "@/lib/lang";
import { rm } from "@/lib/measure";
import { setStatus, useShop } from "@/lib/store/shop";
import { STATUSES, type Order, type Status } from "@/lib/store/types";
import { cn } from "@/lib/utils";
import { useChosen } from "./chosen";
import { OrderPanel } from "./OrderPanel";
import { Middle, Rail, WorkSelect } from "./parts";

const ALL = "all";

// 五栏。窄一点时，买了什么写到客户下面；手机上变成一张张卡片
const COLUMNS = "grid grid-cols-[84px_minmax(0,1fr)_minmax(0,1.35fr)_92px_164px] items-center gap-x-4.5 px-4 @max-[690px]/list:grid-cols-[76px_minmax(0,1fr)_84px_148px]";

export function Orders()
{
    const t = useWords("seller"), bill = useWords("bill"), { states, yourName } = useWords("common"), lang = useLang();
    const { ready, orders } = useShop((shop) => shop);
    const [only, setOnly] = useState(ALL);
    const { asked, open, close, heading } = useChosen("no");

    const newest = [...orders].reverse(), found = newest.find(({ no }) => no === asked), chosen = found ?? newest[0];
    const rows = newest.filter(({ status }) => only === ALL || status === only);
    const name = (status: Status) => STATUS_NAMES[status][lang];
    const kinds = [{ id: ALL, name: t.allOrders, count: orders.length }, ...STATUSES.map((id) => ({ id, name: name(id), count: orders.filter(({ status }) => status === id).length }))];
    const steps = STATUSES.map((value) => ({ value, label: name(value) }));
    const who = ({ person, sample }: Order) => (sample ? fill(t.sample, person) : person || yourName);
    const things = ({ lines }: Order) => [...new Set(lines.map((line) => line.name[lang]))].join(lang === "zh" ? "、" : ", ");

    return (
        <>
            <Rail title={bill.status} value={only} onChange={setOnly} items={kinds} />
            <Middle>
                <h1 className="mt-[7px] mb-[21px] font-sans text-[22px] leading-[30px] font-bold tracking-[-0.01em] max-md:mt-0 max-md:mb-3.5">{kinds.find(({ id }) => id === only)!.name}</h1>
                <div className="@container/list overflow-hidden rounded-work border border-work-line bg-white">
                    <div aria-hidden="true" className={cn(COLUMNS, "h-10 text-[13px] leading-[18px] font-semibold text-work-soft @max-[500px]/list:hidden")}>
                        <span>{bill.order}</span>
                        <span>{t.customer}</span>
                        <span className="@max-[690px]/list:hidden">{t.items}</span>
                        <span className="text-right">{bill.total}</span>
                        <span>{bill.status}</span>
                    </div>
                    <ul className="min-h-23 @min-[500px]/list:border-t @min-[500px]/list:border-work-line">
                        {ready && rows.map((order) =>
                        {
                            const { no, state, status } = order, place = states[state], date = longDate(lang, order.date), total = rm(order.total, true), on = order === chosen;
                            return (
                                <li key={no} className="border-t border-work-line first:border-t-0">
                                    <AgentInfo
                                        label={`${bill.order} ${no}`}
                                        value={`${who(order)}, ${place}. ${things(order)}. ${date}. ${total}. ${name(status)}`}
                                        className={cn(
                                            COLUMNS,
                                            "relative min-h-23 py-3 @max-[500px]/list:grid-cols-[minmax(0,1fr)_auto] @max-[500px]/list:gap-x-3 @max-[500px]/list:gap-y-0.5 @max-[500px]/list:p-3.5",
                                            on ? "xl:bg-work-pick" : "hover:bg-[#f7f7f8]"
                                        )}
                                    >
                                        <Button
                                            variant="bare"
                                            size="bare"
                                            data-row={no}
                                            aria-current={on ? "true" : undefined}
                                            onClick={() => open(no)}
                                            className={cn("figures -my-2.75 justify-start py-2.75 text-[16px] leading-[22px] font-bold whitespace-nowrap after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-work focus-visible:after:shadow-[inset_0_0_0_2px_var(--color-work-blue)]", on && "xl:text-work-blue")}
                                        >
                                            {no}
                                        </Button>
                                        <span className="min-w-0 break-words @max-[500px]/list:hidden">
                                            <b className="block font-semibold">{who(order)}</b>
                                            <span className="text-work-soft">{place}</span>
                                            <span className="hidden @max-[690px]/list:block">{things(order)}</span>
                                        </span>
                                        <span className="min-w-0 break-words @max-[690px]/list:hidden">{things(order)}<span className="block text-work-soft">{date}</span></span>
                                        <span className="figures flex justify-end text-[15px] font-bold whitespace-nowrap">{total}</span>
                                        <span className="col-span-full mb-1.5 hidden break-words text-work-soft @max-[500px]/list:block">{who(order)}{COMMA[lang]}{place}<br />{things(order)}</span>
                                        <WorkSelect label={fill(t.statusOf, no)} value={status} items={steps} onChange={(next) => setStatus(no, next as Status)} className="relative z-1 @max-[500px]/list:col-span-full" />
                                    </AgentInfo>
                                </li>
                            );
                        })}
                        {ready && !rows.length && <li className="grid min-h-23 place-items-center p-4 text-center text-[15px] font-medium text-work-soft">{t.noOrders}</li>}
                    </ul>
                </div>
                <p className="mx-0.5 mt-3.5 text-work-soft">{t.sees}</p>
            </Middle>
            {ready && chosen && <OrderPanel key={chosen.no} order={chosen} who={who(chosen)} open={!!found} onClose={() => close()} heading={heading} />}
        </>
    );
}
