"use client";

import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { Button } from "@ui-sdk/react/button";
import { useLang, useWords } from "@/components/WordsProvider";
import { useNavigate } from "@/hooks/useNavigate";
import { HTML_LANG, LANGS, link, type Lang } from "@/lib/lang";
import { cn } from "@/lib/utils";

const NAMES: Record<Lang, { full: string; short: string }> = {
    en: { full: "English", short: "EN" },
    ms: { full: "Melayu", short: "BM" },
    zh: { full: "中文", short: "中文" },
};

// 同一页的另一种语言。不看浏览器语言，也不自动跳转
export function Languages({ big = false, className }: { big?: boolean; className?: string })
{
    const t = useWords("common");
    const now = useLang();
    const navigate = useNavigate();
    // 地址重写之后 usePathname 在服务端和浏览器不一样，所以从布局的分段拼出来
    const path = `/${useSelectedLayoutSegments().filter((segment) => !segment.startsWith("(")).join("/")}`;

    return (
        <div role="group" aria-label={t.language} className={cn(big ? "grid grid-cols-3 gap-2" : "flex", className)}>
            {LANGS.map((lang) => (
                <Button
                    key={lang}
                    render={<Link href={link(lang, path)} hrefLang={HTML_LANG[lang]} prefetch={false} />}
                    lang={lang}
                    aria-label={big || NAMES[lang].full === NAMES[lang].short ? undefined : `${NAMES[lang].short}, ${NAMES[lang].full}`}
                    aria-current={lang === now ? "true" : undefined}
                    onClick={(event, { source }) =>
                    {
                        // 账单号、产品号写在问号后面，换语言时一起带走
                        const target = link(lang, path) + window.location.search;
                        if (source !== "agent" && !window.location.search) return;
                        event.preventDefault();
                        return navigate(target);
                    }}
                    className={cn(
                        "grid h-11 min-w-11 place-items-center rounded-paper px-1.5 text-[15px] leading-5 font-semibold text-ink no-underline",
                        big && "h-13 border-2 border-ink text-[16px]",
                        lang === now && "bg-ink text-white hover:text-white"
                    )}
                >
                    {big ? NAMES[lang].full : NAMES[lang].short}
                </Button>
            ))}
        </div>
    );
}
