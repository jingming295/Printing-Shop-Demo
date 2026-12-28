import type { Doc, Page } from "./types";

export const PATTERNS = ["rays", "dots", "checks", "stripes", "waves", "stars"] as const;
export type PatternName = (typeof PATTERNS)[number];

export interface Pattern
{
    d: string;
    line?: number; // 用线画的，线宽
}

const round = (value: number) => Math.round(value * 100) / 100;

// 青包上的八角星格子
function stars(cell: number, x: number, y: number)
{
    let d = "";
    for (const radius of [0.5, 0.25])
    {
        for (let i = 0; i < 16; i++)
        {
            const angle = i * Math.PI / 8, r = cell * radius * (i % 2 ? 0.765 : 1);
            d += `${i ? "L" : "M"}${round(x + r * Math.cos(angle))} ${round(y + r * Math.sin(angle))}`;
        }
        d += "Z";
    }
    const at = (u: number, v: number) => `${round(x + cell * u)} ${round(y + cell * v)}`;
    return `${d}M${at(0.5, 0)}L${at(0.62, 0.38)}L${at(0.5, 0.5)}L${at(0.38, 0.62)}L${at(0, 0.5)}`;
}

// 底色上的花纹，铺满到出血
export function drawPattern({ name }: NonNullable<Page["pattern"]>, { width, height, bleed }: Pick<Doc, "width" | "height" | "bleed">): Pattern
{
    const short = Math.min(width, height);
    const [left, top, right, bottom] = [-bleed, -bleed, width + bleed, height + bleed];
    let d = "";

    if (name === "rays")
    {
        // 从偏上的地方往外照
        const x = width / 2, y = height * 0.38, far = Math.hypot(width, height);
        for (let i = 0; i < 24; i += 2)
        {
            const [a, b] = [(i - 0.5) * Math.PI / 12, (i + 0.5) * Math.PI / 12];
            d += `M${round(x)} ${round(y)}L${round(x + far * Math.cos(a))} ${round(y + far * Math.sin(a))}L${round(x + far * Math.cos(b))} ${round(y + far * Math.sin(b))}Z`;
        }
        return { d };
    }

    if (name === "stripes")
    {
        const step = short / 9;
        for (let x = left; x < right; x += step) d += `M${round(x)} ${top}H${round(Math.min(right, x + step / 2))}V${bottom}H${round(x)}Z`;
        return { d };
    }

    if (name === "waves")
    {
        const step = short / 9, high = step * 0.35;
        for (let y = top + step / 2; y < bottom + step; y += step)
        {
            d += `M${left - step} ${round(y)}`;
            for (let x = left - step; x < right + step; x += step * 1.4)
            {
                d += `c${round(step * 0.23)} ${round(-high)} ${round(step * 0.47)} ${round(-high)} ${round(step * 0.7)} 0c${round(step * 0.23)} ${round(high)} ${round(step * 0.47)} ${round(high)} ${round(step * 0.7)} 0`;
            }
        }
        return { d, line: round(step * 0.12) };
    }

    // 剩下的都是格子，从正中间往外排，左右才对称
    const cell = name === "stars" ? short / 8 : short / 9;
    const columns = Math.ceil((width / 2 + bleed) / cell + 1), rows = Math.ceil((height / 2 + bleed) / cell + 1);
    for (let row = -rows; row <= rows; row++)
    {
        for (let column = -columns; column <= columns; column++)
        {
            const [x, y] = [width / 2 + column * cell, height / 2 + row * cell];
            if (name === "stars") d += stars(cell, x, y);
            if (name === "dots")
            {
                const r = round(cell * 0.2);
                d += `M${round(x + (row % 2 ? cell / 2 : 0) - r)} ${round(y)}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 ${-r * 2} 0Z`;
            }
            if (name === "checks" && (row + column) % 2 === 0) d += `M${round(x - cell / 2)} ${round(y - cell / 2)}h${round(cell)}v${round(cell)}h${round(-cell)}Z`;
        }
    }
    return name === "stars" ? { d, line: round(cell * 0.035) } : { d };
}
