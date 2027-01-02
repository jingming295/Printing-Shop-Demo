import type { Metadata } from "next";
import { SITE_NAMES, SITE_URL } from "@/config/site";
import { HTML_LANG, LANGS, link, type Lang } from "@/lib/lang";

export const fullUrl = (lang: Lang, path: string) => SITE_URL + link(lang, path).replace(/^\/$/, "");

// 同一页的三个语言版本，给 Google 看
export const languageUrls = (path: string) => ({
    ...Object.fromEntries(LANGS.map((lang) => [HTML_LANG[lang], fullUrl(lang, path)])),
    "x-default": fullUrl("en", path),
});

interface PageText
{
    title: string;
    description: string;
}

// 上 Google 的页面用这个。share 是 public/share 里的分享图，1200 × 630
export function pageMetadata(lang: Lang, path: string, { title, description }: PageText, share = `home-${lang}`): Metadata
{
    const url = fullUrl(lang, path);
    const images = [{ url: `/share/${share}.jpg`, width: 1200, height: 630, alt: title }];
    return {
        title,
        description,
        alternates: { canonical: url, languages: languageUrls(path) },
        openGraph: { title, description, url, siteName: SITE_NAMES[lang], locale: HTML_LANG[lang].replace("-Hans", "").replace("-", "_"), type: "website", images },
        twitter: { card: "summary_large_image", title, description, images },
    };
}

// 购物篮、账单、卖家模式：只对访客自己有意义
export const privateMetadata = (title: string): Metadata => ({ title, robots: { index: false, follow: true } });
