"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { useWords } from "@/components/WordsProvider";
import { SITE_URL } from "@/config/site";
import { PRODUCTS } from "@/constants/products";

const ID = "G-ZN2YGBE9T8";
const DISABLE = `ga-disable-${ID}` as const;
const CHOICE = "shop-analytics";
const pages = new Set(["/", "/about", "/products", "/products/mine", "/basket", "/bill", "/editor",
    ...PRODUCTS.map(({ slug }) => `/products/${slug}`)]);

type Choice = "yes" | "no" | "ask" | null;

function choice(): Choice
{
    if (location.origin !== SITE_URL) return null;
    try
    {
        const saved = localStorage.getItem(CHOICE);
        return saved === "yes" || saved === "no" ? saved : "ask";
    } catch { return null; }
}

function subscribe(change: () => void)
{
    window.addEventListener("storage", change);
    window.addEventListener(CHOICE, change);
    return () =>
    {
        window.removeEventListener("storage", change);
        window.removeEventListener(CHOICE, change);
    };
}

const useChoice = () => useSyncExternalStore(subscribe, choice, () => null);

export function AnalyticsChoice()
{
    const saved = useChoice();
    const [editing, setEditing] = useState(false);
    const t = useWords("common");
    if (!saved) return null;

    function save(value: "yes" | "no")
    {
        try { localStorage.setItem(CHOICE, value); } catch { return; }
        setEditing(false);
        window.dispatchEvent(new Event(CHOICE));
    }

    return (
        <div data-agent-hidden className="print:hidden">
            <Button variant="text" size="text" onClick={() => setEditing(true)}>{t.analytics}</Button>
            {(editing || saved === "ask") && (
                <aside aria-label={t.analytics} className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-[740px] flex-wrap items-center justify-center gap-2 rounded-paper border border-ink bg-paper p-4 text-left text-ink shadow-lg">
                    <p className="min-w-0 grow basis-[340px] text-[16px] leading-6 font-medium">{t.analyticsAsk}</p>
                    <Button size="sm" variant="outline" onClick={() => save("no")}>{t.analyticsNo}</Button>
                    <Button size="sm" onClick={() => save("yes")}>{t.analyticsYes}</Button>
                </aside>
            )}
        </div>
    );
}

declare global
{
    interface Window
    {
        dataLayer?: IArguments[];
        [DISABLE]?: boolean;
    }
}

// Google 标签读取的是 arguments 对象。脚本还没下载好时先排队。
function tag(...args: unknown[]): void;
function tag()
{
    // eslint-disable-next-line prefer-rest-params -- gtag 需要原生 arguments，数组会当成自定义事件。
    (window.dataLayer ??= []).push(arguments);
}

let started = false;
let previous = "";

export function Analytics()
{
    const enabled = useChoice() === "yes";
    const pathname = usePathname();
    const known = pages.has(pathname.replace(/^\/(ms|zh)(?=\/|$)/, "") || "/");

    useEffect(() =>
    {
        window[DISABLE] = !enabled || !known;
        if (!enabled || !known)
        {
            previous = "";
            return;
        }
        // 只传预设路径。账单号、设计编号、付款链接和表单内容都留在浏览器。
        const url = SITE_URL + pathname;
        if (url === previous) return;
        const referrer = previous || (document.referrer ? new URL(document.referrer).origin : "");
        tag("set", { page_location: url, page_title: document.title, page_referrer: referrer });
        if (!started)
        {
            tag("js", new Date());
            tag("config", ID, {
                send_page_view: true, allow_google_signals: false, allow_ad_personalization_signals: false,
                cookie_domain: "none",
            });
            started = true;
        }
        // 首屏已由 config 发送，只有站内换页需要手动发送。
        else tag("event", "page_view", { send_to: ID });
        previous = url;
    }, [enabled, known, pathname]);

    return enabled && known ? <Script src={`https://www.googletagmanager.com/gtag/js?id=${ID}`} referrerPolicy="origin" /> : null;
}

export function trackDemoOrder()
{
    if (started && choice() === "yes") tag("event", "demo_order_complete", { send_to: ID });
}
