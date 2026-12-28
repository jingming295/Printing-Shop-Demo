"use client";

import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/button";
import { useWords } from "@/components/WordsProvider";
import { openFile } from "@/hooks/useStoredFile";
import { checkDoc, type Check, type Sizes } from "@/lib/design/check";
import { inkOn, useEditor, useStore } from "@/lib/design/editor";
import { words } from "@/lib/design/make";
import { lettersVersion, watchLetters } from "@/lib/design/text";
import { fill } from "@/lib/fill";
import { num } from "@/lib/measure";
import { FOOT } from "@/lib/print";
import { cn } from "@/lib/utils";

// 一直在后面检查；拖动时可以慢半拍，不能卡
export function useChecks(): Check[]
{
    const { product } = useStore(), doc = useDeferredValue(useEditor((state) => state.doc));
    const files = [...new Set(doc.pages.flatMap(({ items }) => items.flatMap((item) => (item.kind === "picture" ? [item.file] : []))))].join();
    const [sizes, setSizes] = useState<Sizes>(() => new Map());
    const version = useSyncExternalStore(watchLetters, lettersVersion, () => 0);
    useEffect(() =>
    {
        if (!files) return;
        let here = true;
        Promise.all(files.split(",").map(openFile)).then((found) =>
        {
            if (here) setSizes(new Map(found.flatMap((file) => (file ? [[file.id, file] as const] : []))));
        });
        return () => { here = false; };
    }, [files]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 字体到了以后字会变宽，要重新量
    return useMemo(() => checkDoc(doc, product, sizes), [doc, product, sizes, version]);
}

function Line({ check: { id, ok, ids, page, value }, phone }: { check: Check; phone: boolean })
{
    const store = useStore(), t = useWords("editor"), text = t.checks[id], all: Record<string, string> = t.checks;
    const help = ok ? "" : fill(all[`${id}Help`] ?? "", value === undefined ? "" : num(value));
    const show = () =>
    {
        if (page !== undefined && page !== store.state.page) store.turnPage(page);
        store.pick(ids!, { alone: true });
        store.set({ drawer: phone ? null : store.state.drawer });
    };
    const addPhone = () =>
    {
        const { width, height, safe } = store.state.doc, size = Math.sqrt(width * height) * 0.045, foot = store.product.piece === "standee" ? FOOT : 0;
        const [made] = store.put([words("012-345 6789", width / 2, height - foot - safe - size, width * 0.8, size, { color: inkOn(store.page.ground), role: "phone" })], { at: [0, 0] });
        store.set(phone ? { drawer: "text" } : { typing: made.id });
    };
    const link = "font-semibold text-work-blue underline underline-offset-3 hover:text-work-ink";
    return (
        <AgentInfo label={text} value={ok ? t.fine : help} className={cn("grid grid-cols-[20px_1fr] gap-x-2 font-semibold", phone ? "py-2 text-[15px] leading-[21px]" : "py-1.5 text-[14px] leading-5")}>
            <Icon name={ok ? "check" : "warn"} size={18} weight={ok ? 2.4 : 2} className={ok ? "text-work-ok" : "text-work-warn"} />
            {text}
            {!ok && (
                <p className={cn("col-start-2 font-normal text-work-soft", phone ? "text-[14px] leading-5" : "text-[13px] leading-[18px]")}>
                    {help}{" "}
                    {ids && <Button variant="bare" size="bare" aria-label={`${t.showMe}: ${text}`} onClick={show} className={link}>{t.showMe}</Button>}
                    {id === "phone" && <Button variant="bare" size="bare" aria-label={t.addPhoneFull} onClick={addPhone} className={link}>{t.addPhone}</Button>}
                </p>
            )}
        </AgentInfo>
    );
}

export function CheckPanel({ phone }: { phone: boolean })
{
    const checks = useChecks();
    return checks.map((check) => <Line key={check.id} check={check} phone={phone} />);
}
