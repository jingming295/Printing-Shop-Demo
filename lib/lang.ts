export const LANGS = ["en", "ms", "zh"] as const;
export type Lang = (typeof LANGS)[number];

// 同一句话的三种语言
export type Words = Record<Lang, string>;

export const HTML_LANG: Record<Lang, string> = { en: "en-MY", ms: "ms-MY", zh: "zh-Hans-MY" };

// 两样东西中间的逗号
export const COMMA: Words = { en: ", ", ms: ", ", zh: "，" };

// 英文没有前缀：/products、/ms/products、/zh/products
export function link(lang: Lang, path: string)
{
    if (lang === "en") return path;
    const at = path.search(/[?#]/);
    const page = at < 0 ? path : path.slice(0, at);
    return `/${lang}${page === "/" ? "" : page}${at < 0 ? "" : path.slice(at)}`;
}
