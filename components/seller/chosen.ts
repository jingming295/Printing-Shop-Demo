"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "@/hooks/useQuery";

const WIDE = "(min-width: 1181px)"; // 三栏并排，跟 globals.css 的 xl 一样

export const isWide = () => window.matchMedia(WIDE).matches;

// 打开的是哪一张订单、哪一个产品，写在网址里。
// 大屏上换一个只是换右边那一栏；小屏上打开的是整页，按浏览器的返回键就回到列表
export function useChosen(name: "no" | "id")
{
    const asked = useQuery(name), heading = useRef<HTMLHeadingElement>(null);
    const last = useRef<{ asked: string | null; moved: boolean; top?: number; back?: string }>({ asked, moved: false });

    const open = (id: string) =>
    {
        const url = `${window.location.pathname}?${name}=${id}`, { state } = window.history;
        last.current.moved = true;
        if (asked || isWide()) return window.history.replaceState({ list: state?.list }, "", url);
        last.current.top = window.scrollY;
        window.history.scrollRestoration = "manual"; // 列表这一页回来时由下面自己滚，每一页各记各的
        window.history.pushState({ list: true }, "", url);
        window.history.scrollRestoration = "auto";
    };

    // back：回到列表时停在哪一行，不写就是刚才打开的那一行
    const close = (back?: string) =>
    {
        last.current.back = back;
        if (window.history.state?.list) window.history.back();
        else window.history.replaceState(null, "", window.location.pathname);
    };

    // 小屏上换了一页，就从头看起；回到列表时，回到刚才那一行
    useEffect(() =>
    {
        const { asked: before, top, moved, back } = last.current;
        last.current.asked = asked;
        if (asked === before || isWide()) return;
        if (asked && moved)
        {
            window.scrollTo(0, 0);
            heading.current?.focus({ preventScroll: true });
        }
        if (!asked && before)
        {
            const row = document.querySelector<HTMLElement>(`[data-row="${CSS.escape(back ?? before)}"]`);
            window.scrollTo(0, top ?? 0);
            (row ?? document.getElementById("content"))?.focus({ preventScroll: true });
            if (back || top === undefined) row?.scrollIntoView({ block: "center" });
            last.current.top = last.current.back = undefined;
            // Safari 在这之后才自己滚，太早改回 auto 会被它滚回原来的地方
            requestAnimationFrame(() => { window.history.scrollRestoration = "auto"; });
        }
    }, [asked]);

    return { asked, open, close, heading };
}
