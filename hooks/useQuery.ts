"use client";

import { useSyncExternalStore } from "react";

const CHANGED = "addresschange";

// 同一页只换问号后面的值时，静态页面不会重画，浏览器也不发事件，所以换好地址以后自己喊一声。
// 要等一下再喊：Next 换地址时 React 正在提交画面，那一刻不能更新
if (typeof window !== "undefined")
{
    for (const name of ["pushState", "replaceState"] as const)
    {
        const change = window.history[name].bind(window.history);
        window.history[name] = (...args) =>
        {
            change(...args);
            queueMicrotask(() => window.dispatchEvent(new Event(CHANGED)));
        };
    }
}

const subscribe = (changed: () => void) =>
{
    window.addEventListener("popstate", changed);
    window.addEventListener(CHANGED, changed);
    return () =>
    {
        window.removeEventListener("popstate", changed);
        window.removeEventListener(CHANGED, changed);
    };
};

// 网址问号后面的值。只在浏览器里读，页面才能预先生成好
export const useQuery = (name: string) =>
    useSyncExternalStore(subscribe, () => new URLSearchParams(window.location.search).get(name), () => null);
