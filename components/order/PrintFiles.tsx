"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogCross, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLang, useWords } from "@/components/WordsProvider";
import { fill } from "@/lib/fill";
import { millimetres } from "@/lib/measure";
import { savePrintFile } from "@/lib/printFile";
import type { Order } from "@/lib/store/types";

// 一个设计直接下载，几个设计就先让人挑
export function PrintFiles({ order }: { order: Order })
{
    const t = useWords("bill"), { close } = useWords("common"), lang = useLang();
    const [failed, setFailed] = useState(false);
    const lines = order.lines.filter(({ doc }) => doc);
    const names = lines.map(({ name, title }) => [name[lang], title].filter(Boolean).join(" "));
    const make = async (at: number) =>
    {
        setFailed(false);
        const twin = names.indexOf(names[at]) < at ? ` ${at + 1}` : "";
        await savePrintFile(lines[at], `${order.no} ${names[at]}${twin}`).catch(() => setFailed(true));
    };
    const trouble = failed && <p role="alert" className="mt-3 basis-full font-semibold text-red-small">{t.failed}</p>;

    if (!lines.length) return null;
    if (lines.length === 1)
    {
        return (
            <>
                <Button variant="outline" onClick={() => make(0)} className="data-pending:opacity-60"><Icon name="file" weight={2} />{t.file}</Button>
                {trouble}
            </>
        );
    }
    return (
        <Dialog>
            <DialogTrigger className={buttonVariants({ variant: "outline" })}><Icon name="file" weight={2} />{t.files}</DialogTrigger>
            <DialogContent look="paper" className="text-left">
                <DialogTitle look="paper" className="pr-12">{t.files}</DialogTitle>
                <DialogDescription look="paper" className="mt-2 mb-5">{t.filesText}</DialogDescription>
                <DialogCross aria-label={close} className="absolute top-4 right-4 hover:bg-ink hover:text-white" />
                <div className="border-t-2 border-ink">
                    {lines.map(({ id, name, title, doc }, i) => (
                        <Button
                            key={id}
                            variant="bare"
                            size="bare"
                            aria-label={fill(t.pdf, names.indexOf(names[i]) < i ? `${names[i]} ${i + 1}` : names[i])}
                            onClick={() => make(i)}
                            className="group flex w-full justify-between gap-4 border-b border-hair px-1 py-3.5 text-left hover:text-red-deep data-pending:opacity-60"
                        >
                            <span className="min-w-0">
                                <b className="block">{name[lang]}</b>
                                <span className="figures block text-[15px] leading-[21px] break-words">{title}{title && ", "}{millimetres(lang, doc!.width, doc!.height)}<span className="hidden group-data-pending:inline">, {t.making}</span></span>
                            </span>
                            <span className="flex flex-none items-center gap-2 font-bold"><Icon name="download" weight={2} />PDF</span>
                        </Button>
                    ))}
                </div>
                {trouble}
            </DialogContent>
        </Dialog>
    );
}
