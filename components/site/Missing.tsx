"use client";

import { PageLink } from "@/components/PageLink";
import { buttonVariants } from "@/components/ui/button";
import { useWords } from "@/components/WordsProvider";

// 这一页没有东西：说一声，给两条路
export function Missing({ title, text }: { title?: string; text?: string })
{
    const t = useWords("common");
    return (
        <section className="mx-auto flex max-w-[760px] flex-col items-center gap-3.5 px-8 pt-30 pb-55 text-center max-md:px-5 max-md:pt-20 max-md:pb-45">
            <h1 className="text-title">{title ?? t.goneTitle}</h1>
            <p className="font-medium text-balance">{text ?? t.goneText}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
                <PageLink href="/products" className={buttonVariants()}>{t.toProducts}</PageLink>
                <PageLink href="/" className={buttonVariants({ variant: "outline" })}>{t.toHome}</PageLink>
            </div>
        </section>
    );
}
