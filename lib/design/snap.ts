import type { Box } from "./geometry";
import type { Doc } from "./types";

// 对齐线。x 是竖的，y 是横的
export interface SnapLine
{
    axis: "x" | "y";
    at: number;
    from: number;
    to: number;
}

interface Edge
{
    at: number;
    from: number;
    to: number;
}

export interface Edges
{
    x: Edge[];
    y: Edge[];
}

// 能吸过去的位置：纸边、正中间、安全线，还有其他对象的边和中间
export function edgesOf({ width, height, safe }: Doc, others: Box[]): Edges
{
    const list = (long: number, across: number) => [0, safe, long / 2, long - safe, long].map((at): Edge => ({ at, from: 0, to: across }));
    return {
        x: [...list(width, height), ...others.flatMap(({ left, right, top, bottom }) => [left, (left + right) / 2, right].map((at): Edge => ({ at, from: top, to: bottom })))],
        y: [...list(height, width), ...others.flatMap(({ left, right, top, bottom }) => [top, (top + bottom) / 2, bottom].map((at): Edge => ({ at, from: left, to: right })))],
    };
}

// 这几个位置里，离哪条线最近、要挪多少
export function nearest(edges: Edge[], places: number[], reach: number)
{
    let best: { move: number; at: number } | null = null;
    for (const { at } of edges)
    {
        for (const place of places)
        {
            const move = at - place;
            if (Math.abs(move) <= reach && (!best || Math.abs(move) < Math.abs(best.move) - 1e-6)) best = { move, at };
        }
    }
    return best;
}

// 挪好以后，贴上了哪几条线
export function linesFor(edges: Edges, box: Box): SnapLine[]
{
    const match = (axis: "x" | "y", places: number[], from: number, to: number) =>
    {
        const lines = new Map<number, SnapLine>();
        for (const edge of edges[axis])
        {
            if (!places.some((place) => Math.abs(place - edge.at) < 0.01)) continue;
            const key = Math.round(edge.at * 100), known = lines.get(key);
            lines.set(key, { axis, at: edge.at, from: Math.min(known?.from ?? from, edge.from), to: Math.max(known?.to ?? to, edge.to) });
        }
        return [...lines.values()];
    };
    const { left, right, top, bottom } = box;
    return [...match("x", [left, (left + right) / 2, right], top, bottom), ...match("y", [top, (top + bottom) / 2, bottom], left, right)];
}
