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

const LOOKS = {
    paper: {
        row: "flex",
        grid: "grid grid-cols-3 gap-2",
        one: "rounded-paper text-ink",
        big: "h-13 border-2 border-ink text-[16px]",
        now: "bg-ink text-white hover:text-white",
    },
    work: {
        row: "flex",
        grid: "grid grid-cols-3 gap-1 rounded-[6px] border border-work-line bg-white p-1",
        one: "rounded-work text-[14px] text-work-ink hover:bg-work-tile hover:text-work-ink",
        big: "",
        now: "bg-work-pick hover:bg-work-pick",
    },
};

interface LanguagesProps
{
    big?: boolean;
    look?: keyof typeof LOOKS;
    under?: string; // 放在里层布局时，那一层自己的地址，例如 /seller
    className?: string;
}

// 同一页的另一种语言。不看浏览器语言，也不自动跳转
export function Languages({ big = false, look = "paper", under = "", className }: LanguagesProps)
{
    const t = useWords("common");
    const now = useLang();
    const navigate = useNavigate();
    // 地址重写之后 usePathname 在服务端和浏览器不一样，所以从布局的分段拼出来
    const path = [under, ...useSelectedLayoutSegments().filter((segment) => !segment.startsWith("("))].join("/") || "/";
    const style = LOOKS[look];

    return (
        <div role="group" aria-label={t.language} className={cn(big ? style.grid : style.row, className)}>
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
                        "grid h-11 min-w-11 place-items-center px-1.5 text-[15px] leading-5 font-semibold no-underline",
                        style.one,
                        big && style.big,
                        lang === now && style.now
                    )}
                >
                    {big ? NAMES[lang].full : NAMES[lang].short}
                </Button>
            ))}
        </div>
    );
}
