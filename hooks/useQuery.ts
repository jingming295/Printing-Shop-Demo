"use client";

import { useSyncExternalStore } from "react";

const subscribe = (changed: () => void) =>
{
    window.addEventListener("popstate", changed);
    return () => window.removeEventListener("popstate", changed);
};

// 网址问号后面的值。只在浏览器里读，页面才能预先生成好
export const useQuery = (name: string) =>
    useSyncExternalStore(subscribe, () => new URLSearchParams(window.location.search).get(name), () => null);
