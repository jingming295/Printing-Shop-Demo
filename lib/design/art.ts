"use client";

import { useEffect, useSyncExternalStore } from "react";

export interface ArtPath
{
    slot: string; // 哪一种墨，换颜色时用
    d: string;
    fill?: string;
    stroke?: string;
    width?: number;
    round?: boolean; // 线头和转角是圆的
    even?: boolean;
}

export interface Art
{
    width: number;
    height: number;
    paths: ArtPath[];
    inks: { slot: string; color: string }[];
}

const loading = new Map<string, Promise<Art | undefined>>();
const loaded = new Map<string, Art>();
const listeners = new Set<() => void>();

const attribute = (text: string, name: string) => text.match(new RegExp(` ${name}="([^"]*)"`))?.[1];

// public/art 里的图都是自己做的，只有 <path>，不用完整的解析器
export function readArt(svg: string): Art
{
    const [width, height] = (attribute(svg, "viewBox") ?? "0 0 1 1").split(" ").slice(2).map(Number);
    const paths = [...svg.matchAll(/<path([^>]*)\/>/g)].map(([, text]): ArtPath =>
    {
        const [fill, stroke] = [attribute(text, "fill"), attribute(text, "stroke")];
        return {
            slot: attribute(text, "class") ?? "ink",
            d: attribute(text, "d") ?? "",
            fill: fill === "none" ? undefined : fill,
            stroke,
            width: stroke ? Number(attribute(text, "stroke-width") ?? 1) : undefined,
            round: attribute(text, "stroke-linejoin") === "round" || attribute(text, "stroke-linecap") === "round" || undefined,
            even: attribute(text, "fill-rule") === "evenodd" || undefined,
        };
    });
    const inks = new Map(paths.map(({ slot, fill, stroke }) => [slot, fill ?? stroke ?? "#1E1C1A"]));
    return { width, height, paths, inks: [...inks].map(([slot, color]) => ({ slot, color })) };
}

export function loadArt(id: string)
{
    if (!loading.has(id))
    {
        loading.set(id, fetch(`/art/${id}.svg`).then(async (answer) =>
        {
            if (!answer.ok) throw new Error(`No drawing ${id}`);
            const art = readArt(await answer.text());
            loaded.set(id, art);
            listeners.forEach((listener) => listener());
            return art;
        }).catch(() =>
        {
            loading.delete(id); // 下次再试
            return undefined;
        }));
    }
    return loading.get(id)!;
}

export const getArt = (id: string) => loaded.get(id);

const subscribe = (listener: () => void) =>
{
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

export function useArt(id: string | undefined)
{
    useEffect(() => { if (id) loadArt(id); }, [id]);
    return useSyncExternalStore(subscribe, () => (id ? loaded.get(id) : undefined), () => undefined);
}
