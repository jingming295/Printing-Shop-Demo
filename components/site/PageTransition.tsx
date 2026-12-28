"use client";

import { useLayoutEffect, ViewTransition } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "@/components/WordsProvider";

// 换语言时连根布局都会重建，记住这个标签页上次显示的页面。
let previous: { path: string; lang: string } | undefined;

export function PageTransition({ children }: { children: React.ReactNode })
{
    const path = usePathname(), lang = useLang();

    useLayoutEffect(() =>
    {
        const from = previous;
        previous = { path, lang };
        if (!from || from.path === path || window.matchMedia("print, (prefers-reduced-motion: reduce)").matches) return;

        // 浏览器拍第二张快照前把新页面排除在外，淡出旧画面时新控件就能点。
        const transition = document.activeViewTransition;
        if (transition)
        {
            const body = document.body;
            body.classList.add("live-page");
            const show = () => body.classList.remove("live-page");
            transition.ready.then(show, show);
        }

        // 换语言时只淡化，翻页时正文轻轻上移，页头保持原位。
        const language = from.lang !== lang;
        if (language && transition) return;
        const page = document.querySelector("[data-seller-pages], main");
        if (!page) return;
        const motion = language ? "language-in" : "page-in";
        const clear = () =>
        {
            page.classList.remove(motion);
            page.removeEventListener("animationend", end);
            page.removeEventListener("animationcancel", end);
        };
        const end = (event: Event) => { if (event.target === page) clear(); };
        page.classList.add(motion);
        page.addEventListener("animationend", end);
        page.addEventListener("animationcancel", end);
        return clear;
    }, [path, lang]);

    return (
        <ViewTransition name="screen" default="none" share="language" update={{ page: "page", default: "none" }}>
            {children}
        </ViewTransition>
    );
}
