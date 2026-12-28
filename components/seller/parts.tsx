"use client";

import { Icon } from "@/components/Icon";
import { Languages } from "@/components/site/Languages";
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useWords } from "@/components/WordsProvider";
import { resetShop, useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";
import { dropDraft, say } from "./desk";

export const LABEL = "mt-4.5 mb-2 text-[13px] leading-[18px] font-semibold text-work-soft";
export const OUTLINE = buttonVariants({ variant: "work-outline", size: "work", className: "text-[14px]" });

// 弹出来问一次
export function AskBox({ title, text, children }: { title: string; text: string; children: React.ReactNode })
{
    return (
        <AlertDialogContent look="work" className="w-[min(440px,calc(100vw-32px))] gap-0 p-6.5">
            <AlertDialogTitle className="font-sans text-[20px] leading-7 font-bold break-words">{title}</AlertDialogTitle>
            <AlertDialogDescription className="mt-2 mb-5.5 text-[15px] leading-[23px] font-normal">{text}</AlertDialogDescription>
            <div className="flex flex-wrap gap-2 max-sm:*:flex-1 max-sm:*:whitespace-nowrap">{children}</div>
        </AlertDialogContent>
    );
}

// 还原整个示范店
function ResetDemo({ className }: { className?: string })
{
    const t = useWords("reset");
    const reset = async () =>
    {
        await resetShop();
        dropDraft();
        window.history.replaceState(null, "", window.location.pathname);
        say(t.done);
    };
    return (
        <AlertDialog>
            <AlertDialogTrigger className={cn(OUTLINE, "w-full", className)}><Icon name="undo" size={16} weight={2} />{t.reset}</AlertDialogTrigger>
            <AskBox title={t.ask} text={t.text}>
                <AlertDialogClose variant="work" size="work" data-agent-confirm={t.text} onClick={reset}>{t.yes}</AlertDialogClose>
                <AlertDialogClose variant="work-outline" size="work">{t.no}</AlertDialogClose>
            </AskBox>
        </AlertDialog>
    );
}

interface RailProps
{
    title: string;
    value: string;
    onChange: (value: string) => void;
    items: { id: string; name: string; count: number }[];
    children?: React.ReactNode; // 最后面的按钮
}

// 左边一栏：按状态或品类挑。手机上是一排可以横着滑的按钮
export function Rail({ title, value, onChange, items, children }: RailProps)
{
    const { here } = useWords("seller"), ready = useShop((shop) => shop.ready);
    return (
        <section
            aria-label={title}
            className="thin-scroll sticky top-16 flex h-[calc(100dvh-64px)] w-59 flex-none flex-col self-start overflow-y-auto border-r border-work-line bg-white px-3.5 py-5 max-2xl:w-52 max-xl:group-has-data-[panel=open]/seller:hidden max-md:static max-md:h-auto max-md:w-full max-md:border-r-0 max-md:border-b max-md:px-0 max-md:pt-2 max-md:pb-3"
        >
            <h2 className="mb-2.5 pl-3 font-sans text-[18px] leading-6 font-bold max-md:hidden">{title}</h2>
            <OneOf
                orientation="vertical"
                aria-label={title}
                value={value}
                onValueChange={onChange}
                className="flex flex-col gap-0.5 max-md:flex-row max-md:overflow-x-auto max-md:px-4 max-md:[scrollbar-width:none]"
            >
                {items.map(({ id, name, count }) => (
                    <Toggle
                        key={id}
                        value={id}
                        className="flex min-h-11 w-full flex-none items-center justify-between gap-3 rounded-work px-3 text-left text-[15px] leading-5 font-semibold hover:bg-work-tile focus-visible:-outline-offset-2! aria-pressed:bg-work-pick aria-pressed:text-work-blue max-md:w-auto max-md:whitespace-nowrap"
                    >
                        <span className="min-w-0 break-words">{name}</span>
                        <span className="figures min-w-[1ch] text-right font-medium">{ready && count}</span>
                    </Toggle>
                ))}
            </OneOf>
            {children}
            <div className="mt-auto pt-8 max-md:hidden">
                <p className="mb-2.5 px-3 text-balance text-work-soft">{here}</p>
                <ResetDemo />
            </div>
        </section>
    );
}

// 中间一栏
export function Middle({ children }: { children: React.ReactNode })
{
    const { here } = useWords("seller");
    return (
        <main id="content" tabIndex={-1} className="min-w-0 flex-1 bg-work-desk px-6 outline-none pt-5 pb-8 max-xl:group-has-data-[panel=open]/seller:hidden max-md:px-4 max-md:pt-4.5 max-md:pb-7">
            {children}
            <div className="mt-6 grid gap-2.5 md:hidden">
                <Languages big look="work" under="/seller" />
                <ResetDemo />
                <p className="text-center text-work-soft">{here}</p>
            </div>
        </main>
    );
}

interface PanelProps
{
    label: string;
    open: boolean; // 小屏上才有关系：开着就占满整页
    onClose: () => void;
    heading: React.Ref<HTMLHeadingElement>;
    action?: React.ReactNode;
    children: React.ReactNode;
    foot?: React.ReactNode; // 一直看得到的按钮
}

// 右边一栏。小屏上是单独的一页，左上角有返回
export function Panel({ label, open, onClose, heading, action, children, foot }: PanelProps)
{
    const { backList } = useWords("seller");
    return (
        <section
            aria-label={label}
            data-panel={open ? "open" : "closed"}
            className={cn(
                "flex w-106 flex-none flex-col self-start border-l border-work-line bg-white max-2xl:w-93 xl:sticky xl:top-16 xl:h-[calc(100dvh-64px)] max-xl:min-h-dvh max-xl:w-full max-xl:border-0",
                !open && "max-xl:hidden"
            )}
        >
            <div className="thin-scroll @container/panel flex-1 px-5 pt-4.5 pb-5.5 xl:min-h-0 xl:overflow-y-auto max-xl:pt-2">
                <div className="mb-3 flex items-center gap-1.5 bg-white max-xl:sticky max-xl:top-0 max-xl:z-10 max-xl:-mx-5 max-xl:mb-1 max-xl:px-5 max-xl:py-1.5">
                    <Button variant="work-ghost" size="icon" aria-label={backList} onClick={onClose} className="-ml-3 xl:hidden"><Icon name="back" size={22} weight={2} /></Button>
                    <h2 ref={heading} tabIndex={-1} className="figures min-w-0 flex-1 font-sans text-[18px] leading-6 font-bold break-words outline-none">{label}</h2>
                    {action}
                </div>
                {children}
            </div>
            {foot}
        </section>
    );
}

interface WorkSelectProps
{
    label: string;
    value: string;
    items: { value: string; label: string }[];
    onChange: (value: string) => void;
    className?: string;
}

export function WorkSelect({ label, value, items, onChange, className }: WorkSelectProps)
{
    return (
        <Select items={items} value={value} onValueChange={(next) => { if (next) onChange(next); }}>
            <SelectTrigger variant="work" aria-label={label} className={className} />
            <SelectContent className="rounded-work border-work-line bg-white">
                {items.map((item) => (
                    <SelectItem key={item.value} value={item.value} className="rounded-work text-[15px] leading-5 data-highlighted:bg-work-tile data-highlighted:text-work-ink data-selected:text-work-blue">
                        {item.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
