import { FOIL } from "@/constants/inks";
import type { Art } from "./art";
import type { Item } from "./types";

// 一个对象里有哪些颜色，slot 是换颜色时要改的地方
export interface ColorIn
{
    slot: string;
    color: string;
}

export function colorsIn(item: Item, art?: Art): ColorIn[]
{
    switch (item.kind)
    {
        case "text": case "shape": return [{ slot: "color", color: item.color }];
        case "code": return [{ slot: "color", color: item.color }, ...(item.ground ? [{ slot: "ground", color: item.ground }] : [])];
        case "picture": return item.look?.ink ? [{ slot: "ink", color: item.look.ink }] : [];
        case "sticker":
        {
            // 本来同一种颜色的几层，换颜色时一起换
            const layers = new Map<string, string[]>();
            for (const { slot, color } of art?.inks ?? []) layers.set(color, [...(layers.get(color) ?? []), slot]);
            return [...layers].map(([color, slots]) => ({ slot: slots.join(" "), color: item.colors?.[slots[0]] ?? color })).filter(({ color }) => color !== "none");
        }
    }
}

export function paintSlot(item: Item, slot: string, color: string): Item
{
    if (item.kind === "sticker") return { ...item, colors: { ...item.colors, ...Object.fromEntries(slot.split(" ").map((one) => [one, color])) } };
    if (item.kind === "picture") return { ...item, look: { ...item.look, ink: color } };
    return { ...item, [slot]: color } as Item;
}

const rgb = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
const hex = (parts: number[]) => `#${parts.map((part) => Math.round(Math.max(0, Math.min(255, part))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;

export const mix = (a: string, b: string, k: number) =>
{
    const [from, to] = [rgb(a), rgb(b)];
    return hex(from.map((part, i) => part + (to[i] - part) * k));
};

export function grey(color: string)
{
    const [r, g, b] = rgb(color);
    return r * 0.299 + g * 0.587 + b * 0.114;
}

// 整个对象只用一种墨：深的地方全上，浅的地方淡一点。烫金没有深浅，浅的地方就不烫
export function inOneInk(item: Item, ink: string, art?: Art): Item
{
    if (item.kind === "picture") return { ...item, look: { ...item.look, ink } };
    if (item.kind !== "sticker") return { ...item, color: ink };
    const inks = art?.inks ?? [], greys = inks.map(({ color }) => grey(color));
    const [darkest, lightest] = [Math.min(...greys), Math.max(...greys)];
    const colors = Object.fromEntries(inks.map(({ slot }, i) =>
    {
        const light = lightest > darkest ? (greys[i] - darkest) / (Math.max(lightest, 235) - darkest) : 0;
        return [slot, ink === FOIL ? (light < 0.5 ? FOIL : "none") : mix(ink, "#FFFFFF", light)];
    }));
    return { ...item, colors };
}

// 花纹默认的颜色：比底色深一点，底色很深就浅一点
export const patternOn = (ground: string) => (grey(ground) > 110 ? mix(ground, "#6B2A12", 0.13) : mix(ground, "#FFFFFF", 0.14));
