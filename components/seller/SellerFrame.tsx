"use client";

import { useEffect } from "react";
import { useSelectedLayoutSegments } from "next/navigation";
import { Icon } from "@/components/Icon";
import { PageLink } from "@/components/PageLink";
import { Brand } from "@/components/site/Brand";
import { Languages } from "@/components/site/Languages";
import { AlertDialog, AlertDialogClose } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLang, useWords } from "@/components/WordsProvider";
import { useNavigate } from "@/hooks/useNavigate";
import { fill } from "@/lib/fill";
import { link } from "@/lib/lang";
import { useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";
import { answer, dropDraft, isDirty, leave, NEW, saveDraft, useDesk } from "./desk";
import { AskBox } from "./parts";

// 产品改了没保存就要走：先问
function Leaving()
{
    const t = useWords("seller"), lang = useLang(), { leaving } = useDesk();
    const name = leaving?.product.name[lang] || t.fresh;
    return (
        <AlertDialog open={!!leaving?.open} onOpenChange={(open) => { if (!open) answer(false); }}>
            <AskBox title={fill(t.leaveAsk, name)} text={leaving?.product.id === NEW ? t.leaveNew : t.leaveText}>
                <Button variant="work" size="work" onClick={() => answer(saveDraft() !== null)}>{t.saveFirst}</Button>
                <Button
                    variant="work-outline"
                    size="work"
                    onClick={() =>
                    {
                        dropDraft();
                        answer(true);
                    }}
                >
                    {t.dont}
                </Button>
                <AlertDialogClose variant="work-ghost" size="work">{t.stay}</AlertDialogClose>
            </AskBox>
        </AlertDialog>
    );
}

const TAB = "flex h-11 items-center justify-center gap-2 rounded-work px-4 text-[15px] leading-5 font-semibold text-work-ink no-underline hover:bg-work-tile hover:text-work-ink aria-[current=page]:bg-work-pick aria-[current=page]:text-work-blue max-md:flex-1";

// 卖家模式的外框：上边栏，下面是订单页或产品页
export function SellerFrame({ children }: { children: React.ReactNode })
{
    const t = useWords("seller"), common = useWords("common"), lang = useLang(), navigate = useNavigate();
    const [segment] = useSelectedLayoutSegments();
    const { ready, orders, products } = useShop((shop) => shop);
    const desk = useDesk(), dirty = isDirty(desk);

    // 关掉网页或重新整理，浏览器自己会问
    useEffect(() =>
    {
        if (!dirty) return;
        const ask = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", ask);
        return () => window.removeEventListener("beforeunload", ask);
    }, [dirty]);

    const guard = (href: string) => (event: { preventDefault: () => void; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean }) =>
    {
        // 开在新标签页的，这一页还在
        if (!dirty || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        leave().then((go) => { if (go) navigate(link(lang, href)); });
    };
    const tabs = [
        { href: "/seller", name: t.orders, count: orders.length, here: !segment },
        { href: "/seller/products", name: common.products, count: products.length, here: segment === "products" },
    ];

    return (
        <div data-seller className="work group/seller flex min-h-dvh flex-col bg-white text-[14px] leading-5 text-work-ink">
            <a href="#content" className="absolute top-2 left-2 z-30 -translate-y-24 rounded-work bg-work-ink px-4 py-3 text-[15px] font-bold text-white focus:translate-y-0 focus:text-white">{common.skip}</a>
            <header className="sticky top-0 z-20 flex h-16 items-center gap-x-3.5 border-b border-work-line bg-white px-5 max-xl:group-has-data-[panel=open]/seller:hidden max-md:static max-md:h-auto max-md:flex-wrap max-md:gap-2 max-md:px-4 max-md:py-2">
                <Brand label={common.home} onClick={guard("/")} className="text-[20px] leading-[26px] max-[350px]:[&>span]:hidden" />
                <span aria-hidden="true" className="h-6 w-px bg-work-line max-md:hidden" />
                <span className="text-[15px] leading-5 font-semibold whitespace-nowrap text-work-soft max-md:hidden">{common.seller}</span>
                <nav aria-label={common.seller} className="ml-3.5 flex flex-1 gap-1 max-md:order-last max-md:ml-0 max-md:basis-full">
                    {tabs.map(({ href, name, count, here }) => (
                        <PageLink key={href} href={href} aria-current={here ? "page" : undefined} onClick={guard(href)} className={TAB}>
                            {name} <span className="figures min-w-[1ch]">{ready && count}</span>
                        </PageLink>
                    ))}
                </nav>
                <Languages look="work" under="/seller" className="max-md:hidden" />
                <PageLink href="/" onClick={guard("/")} className={cn(buttonVariants({ variant: "work", size: "work" }), "px-4.5 font-bold whitespace-nowrap max-md:ml-auto max-xs:px-3.5")}>
                    <Icon name="swap" size={18} weight={2.4} />
                    {t.leave}
                </PageLink>
            </header>
            <div data-seller-pages className="flex flex-1 max-md:flex-col">{children}</div>
            <Leaving />
            <p role="status" className="sr-only">{desk.said}</p>
        </div>
    );
}
