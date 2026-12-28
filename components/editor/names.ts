"use client";

import { useMemo } from "react";
import { useLang, useWords } from "@/components/WordsProvider";
import { artInfo } from "@/constants/art";
import type { Editor } from "@/i18n/en/editor";
import { usePage, usePicked } from "@/lib/design/editor";
import type { Item } from "@/lib/design/types";
import { fill } from "@/lib/fill";
import type { Lang } from "@/lib/lang";

const LONGEST = 28;

function short(text: string)
{
    const line = text.trim().replace(/\s+/g, " "), letters = [...line];
    return letters.length > LONGEST ? `${letters.slice(0, LONGEST - 1).join("").trimEnd()}…` : line;
}

function nameOf(item: Item, t: Editor, lang: Lang)
{
    if (item.label) return item.label;
    switch (item.kind)
    {
        case "text": return item.role === "name" ? t.shopName : short(item.text) || t.kinds.text;
        case "sticker": return artInfo(item.art)?.name[lang] ?? t.kinds.sticker;
        case "shape": return t.shape[item.shape];
        default: return t.kinds[item.kind];
    }
}

// 这一面每个对象叫什么。同名的加上编号，读屏和 AI 才分得出来
export function useNames()
{
    const t = useWords("editor"), lang = useLang(), { items } = usePage();
    return useMemo(() =>
    {
        const names = new Map<string, string>(), used = new Map<string, number>();
        for (const item of items)
        {
            const name = nameOf(item, t, lang), count = (used.get(name) ?? 0) + 1;
            used.set(name, count);
            names.set(item.id, count > 1 ? `${name} ${count}` : name);
        }
        return names;
    }, [items, t, lang]);
}

// 选中的叫什么：一组就用最下面那个的名字
export function usePickedName()
{
    const t = useWords("editor"), names = useNames(), picked = usePicked();
    if (!picked.length) return "";
    const { id, group } = picked[0];
    return picked.length === 1 || (group && picked.every((item) => item.group === group)) ? names.get(id)! : fill(t.several, picked.length);
}
