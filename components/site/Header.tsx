"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { useSelectedLayoutSegments } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Icon } from "@/components/Icon";
import { PageLink } from "@/components/PageLink";
import { useWords } from "@/components/WordsProvider";
import { Brand } from "@/components/site/Brand";
import { Languages } from "@/components/site/Languages";
import { fill } from "@/lib/fill";
import { useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";

export function Header()
{
    const t = useWords("common");
    const segments = useSelectedLayoutSegments();
    const count = useShop((shop) => (shop.ready ? shop.basket.length : null));
    const [open, setOpen] = useState(false);
    const button = useRef<HTMLButtonElement>(null);

    const links = [
        { href: "/products", label: t.products, here: segments[0] === "products" },
        { href: "/templates", label: t.templates, here: segments[0] === "templates" },
        { href: "/editor", label: t.editor, here: false },
        { href: "/#how", label: t.how, here: false },
        { href: "/#delivery", label: t.delivery, here: false },
    ];

    // 换到大屏时菜单没有意义，Esc 也能关
    useEffect(() =>
    {
        if (!open) return;
        const wide = window.matchMedia("(min-width: 1061px)");
        const close = () => setOpen(false);
        const onKey = (event: KeyboardEvent) =>
        {
            if (event.key !== "Escape") return;
            close();
            button.current?.focus();
        };
        wide.addEventListener("change", close);
        window.addEventListener("keydown", onKey);
        return () =>
        {
            wide.removeEventListener("change", close);
            window.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <>
            <PageLink
                href="/about"
                className="relative block bg-red px-5 py-[7px] text-center text-[15px] leading-[22px] font-semibold text-balance text-white no-underline after:absolute after:inset-x-0 after:top-0 after:-bottom-1.5 hover:text-white hover:underline hover:underline-offset-4"
            >
                {t.demo}
            </PageLink>
            <header className="flex min-h-16 items-center gap-x-7 px-8 pb-2 lg:max-desk:gap-x-3 lg:max-desk:px-5 max-md:px-5 max-xs:gap-x-3.5">
                <Brand label={t.home} className="max-xs:text-[22px]" />
                <nav aria-label="ByteSphere" className="flex flex-1 flex-wrap gap-x-6.5 lg:max-desk:gap-x-3 max-lg:hidden">
                    {links.map(({ href, label, here }) => (
                        <PageLink
                            key={href}
                            href={href}
                            aria-current={here ? "page" : undefined}
                            className="under min-w-11 text-center text-[16px] leading-11 font-semibold text-ink no-underline"
                        >
                            {label}
                        </PageLink>
                    ))}
                </nav>
                <Languages className="max-lg:hidden" />
                <span className="flex-1 lg:hidden" />
                <PageLink
                    href="/basket"
                    aria-label={count === null ? t.basket : fill(t.basketCount, count)}
                    className="flex min-w-11 items-center justify-center gap-1.5 text-[16px] leading-11 font-semibold whitespace-nowrap text-ink no-underline"
                >
                    <Icon name="basket" size={22} weight={2} />
                    <span className="max-lg:hidden">{t.basket}</span>
                    <span className="figures min-w-[1ch]">{count}</span>
                </PageLink>
                <PageLink href="/seller" className={cn(buttonVariants({ size: "sm" }), "max-lg:hidden")}>
                    <Icon name="swap" size={18} weight={2.4} />
                    {t.seller}
                </PageLink>
                <Button
                    ref={button}
                    variant="text"
                    size="text"
                    aria-expanded={open}
                    aria-controls="phone-menu"
                    onClick={() => setOpen(!open)}
                    className="gap-2 pl-1.5 no-underline lg:hidden"
                >
                    {open ? t.close : t.menu}
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                        <path d={open ? "M5 5L19 19M19 5L5 19" : "M3 7H21M3 12H21M3 17H21"} />
                    </svg>
                </Button>
            </header>
            {open && (
                <div id="phone-menu" className="phone-menu flex flex-col px-8 pt-4.5 pb-10 max-md:px-5 lg:hidden">
                    <nav aria-label={t.menu} className="border-t border-hair">
                        {links.map(({ href, label }) => (
                            <PageLink
                                key={href}
                                href={href}
                                // 新页面准备好再收起菜单，弱网时不露出原页面
                                onClick={() => startTransition(() => setOpen(false))}
                                className="block border-b border-hair py-[9px] text-center font-head text-[38px] leading-[50px] tracking-[-0.02em] text-ink no-underline"
                            >
                                {label}
                            </PageLink>
                        ))}
                    </nav>
                    <Languages big className="mt-7 mb-3" />
                    <PageLink href="/seller" className={buttonVariants()}>
                        <Icon name="swap" size={20} weight={2.4} />
                        {t.seller}
                    </PageLink>
                </div>
            )}
        </>
    );
}
