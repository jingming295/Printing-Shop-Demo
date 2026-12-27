"use client";

import { createContext, useContext, useMemo } from "react";
import type { Texts } from "@/i18n";
import type { Lang } from "@/lib/lang";

interface Spoken
{
    lang: Lang;
    words: Partial<Texts>;
}

const Context = createContext<Spoken | null>(null);

// 服务端只把这一页用得到的几组文字交给浏览器。里层会接着外层的用
export function WordsProvider({ lang, words, children }: { lang?: Lang; words: Partial<Texts>; children: React.ReactNode })
{
    const above = useContext(Context);
    const value = useMemo(() => ({ lang: lang ?? above?.lang ?? "en", words: { ...above?.words, ...words } }), [above, lang, words]);
    return <Context value={value}>{children}</Context>;
}

function useSpoken()
{
    const spoken = useContext(Context);
    if (!spoken) throw new Error("WordsProvider is missing");
    return spoken;
}

export const useLang = () => useSpoken().lang;

export function useWords<Name extends keyof Texts>(name: Name): Texts[Name]
{
    const words = useSpoken().words[name];
    if (!words) throw new Error(`This page did not pass on the "${name}" texts`);
    return words;
}
