import type { Lang } from "@/lib/lang";
import { en } from "./en";
import { ms } from "./ms";
import { zh } from "./zh";

// 三种语言的全部文字。只在服务端引用，客户端用 useWords 拿自己需要的那几组
export type Texts = typeof en;

// 价钱和单位不能断开换行，马来文的 apa-apa 也不能
const tidy = (text: string, lang: Lang) =>
{
    let out = text
        .replace(/\bRM (?=\d)/g, "RM\u00a0")
        .replace(/([\d#@]) (?=(?:mm|cm|gsm|ft|MB|kaki|毫米|厘米|英尺|克|枚|张|个)(?![a-z]))/g, "$1\u00a0")
        .replace(/(\w)'(\w)/g, "$1’$2");
    if (lang === "ms") out = out.replace(/\b(\w+)-(?=\1\b)/gi, "$1-\u2060");
    return out;
};

function tidyAll<T>(value: T, lang: Lang): T
{
    if (typeof value === "string") return tidy(value, lang) as T;
    if (Array.isArray(value)) return value.map((item) => tidyAll(item, lang)) as T;
    if (value && typeof value === "object")
    {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, tidyAll(item, lang)])) as T;
    }
    return value;
}

const TEXTS: Record<Lang, Texts> = { en: tidyAll(en, "en"), ms: tidyAll(ms, "ms"), zh: tidyAll(zh, "zh") };

export const getTexts = (lang: Lang) => TEXTS[lang];
