"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { useWords } from "@/components/WordsProvider";
import { SITE_URL } from "@/config/site";
import { PRODUCTS } from "@/constants/products";
import { useShop } from "@/lib/store/shop";

const ID = "G-ZN2YGBE9T8";
const DISABLE = `ga-disable-${ID}` as const;
const CHOICE = "shop-analytics";
const pages = new Set(["/", "/about", "/products", "/products/mine", "/basket", "/bill", "/editor", "/seller", "/seller/products",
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

// 页脚的按钮在一处，问题在另一处：记住是哪个按钮打开的，答完把焦点还给它
let opener: HTMLElement | null = null;
const useOpener = () => useSyncExternalStore(subscribe, () => opener, () => null);

function setOpener(button: HTMLElement | null)
{
    opener = button;
    window.dispatchEvent(new Event(CHOICE));
}

// 页脚里的按钮，随时可以改
export function AnalyticsSettings()
{
    const saved = useChoice();
    const t = useWords("common");
    if (!saved) return null;
    return <Button data-agent-hidden variant="text" size="text" onClick={(event) => setOpener(event.currentTarget)}>{t.analytics}</Button>;
}

// 一进门先看店：往下看过半屏，或者去了第二页，才问
function useSettled()
{
    const pathname = usePathname();
    const [first] = useState(pathname);
    const [settled, setSettled] = useState(false);
    if (!settled && pathname !== first) setSettled(true);

    useEffect(() =>
    {
        const look = () => { if (window.scrollY > window.innerHeight / 2) setSettled(true); };
        window.addEventListener("scroll", look, { passive: true });
        return () => window.removeEventListener("scroll", look);
    }, []);
    return settled;
}

// 放在页脚后面、粘在屏幕底部：翻页时浮着，到了最底就落在页脚下面，不会盖住页脚的链接
export function AnalyticsAsk()
{
    const saved = useChoice();
    const settled = useSettled();
    const asked = useOpener();
    const trouble = useShop((shop) => shop.trouble); // 存不进去的提示也在屏幕底部，先让它说完
    const strip = useRef<HTMLElement>(null);
    const question = useId();
    const t = useWords("common");
    const open = saved !== null && (asked !== null || (saved === "ask" && settled && !trouble));

    useEffect(() =>
    {
        if (!asked) return;
        const buttons = [...strip.current?.querySelectorAll("button") ?? []];
        (buttons.find((button) => button.ariaPressed === "true") ?? buttons[0])?.focus();
    }, [asked]);

    // 去了编辑器再回来，不要还开着
    useEffect(() => () => { opener = null; }, []);

    if (!open) return null;

    function save(value: "yes" | "no")
    {
        try { localStorage.setItem(CHOICE, value); } catch { return; }
        asked?.focus();
        setOpener(null);
    }

    const answer = (value: "yes" | "no", label: string) => (
        <Button
            variant="text"
            size="text"
            aria-pressed={saved === "ask" ? undefined : saved === value}
            className="aria-pressed:font-bold aria-pressed:decoration-2"
            onClick={() => save(value)}
        >
            {label}
        </Button>
    );

    return (
        <aside
            ref={strip}
            data-agent-hidden
            aria-labelledby={question}
            className="sheet sticky bottom-[max(12px,env(safe-area-inset-bottom))] z-40 mx-auto mb-3 flex w-fit max-w-[calc(100%-24px)] items-center gap-3 rounded-paper py-1.5 pr-3 pl-5 transition-opacity duration-300 max-md:gap-2 max-md:pr-2 max-md:pl-4 starting:opacity-0"
        >
            <p id={question} className="text-[16px] leading-[22px] font-medium text-pretty">{t.analyticsAsk}</p>
            {answer("no", t.analyticsNo)}
            {answer("yes", t.analyticsYes)}
        </aside>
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
            // 改口说不要，之前放的 Cookie 也拿走
            if (choice() === "no")
            {
                for (const [, name] of document.cookie.matchAll(/(_ga\w*)=/g)) document.cookie = `${name}=; path=/; max-age=0`;
            }
            return;
        }
        // 只传预设路径。账单号、设计编号、付款链接和表单内容都留在浏览器。
        const url = SITE_URL + pathname;
        if (url === previous) return;
        const referrer = previous || (document.referrer ? new URL(document.referrer).origin : "");
        tag("set", { page_location: url, page_title: document.title, page_referrer: referrer });
        if (!started)
        {
            // 写在 config 里不生效，要用 set：不拿去做广告；Cookie 只放在这个网址，不跟去 bytespheres.com 的其他网站
            tag("set", { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_domain: "none" });
            tag("js", new Date());
            tag("config", ID, { send_page_view: true });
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
