// 形状都画在 0 到 1 的格子里，用的时候再拉到需要的宽和高
export const SHAPES = ["circle", "square", "triangle", "star", "arch", "half", "leaf", "ring", "arrow", "plus", "bubble", "wave", "line"] as const;
export type ShapeName = (typeof SHAPES)[number];

const K = 0.2761424; // 四分之一圆的控制点，半径 0.5
const CIRCLE = `M0.5 0C${0.5 + K} 0 1 ${0.5 - K} 1 0.5C1 ${0.5 + K} ${0.5 + K} 1 0.5 1C${0.5 - K} 1 0 ${0.5 + K} 0 0.5C0 ${0.5 - K} ${0.5 - K} 0 0.5 0Z`;
const HOLE = `M0.5 0.23C${0.5 - K * 0.54} 0.23 0.23 ${0.5 - K * 0.54} 0.23 0.5C0.23 ${0.5 + K * 0.54} ${0.5 - K * 0.54} 0.77 0.5 0.77C${0.5 + K * 0.54} 0.77 0.77 ${0.5 + K * 0.54} 0.77 0.5C0.77 ${0.5 - K * 0.54} ${0.5 + K * 0.54} 0.23 0.5 0.23Z`;

const star = Array.from({ length: 10 }, (_, i) =>
{
    const angle = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.45 : 1;
    // 五角星不是正方的，拉满整个格子
    return [(Math.cos(angle) * r / 0.9511 + 1) / 2, (Math.sin(angle) * r + 1) / 1.809];
});

const PATHS: Record<Exclude<ShapeName, "line">, string> = {
    circle: CIRCLE,
    square: "M0 0H1V1H0Z",
    triangle: "M0.5 0L1 1H0Z",
    star: `M${star.map((point) => point.map((v) => v.toFixed(4)).join(" ")).join("L")}Z`,
    arch: "M0 1V0.5C0 0.2239 0.2239 0 0.5 0C0.7761 0 1 0.2239 1 0.5V1Z",
    half: "M0 1C0 0.4477 0.2239 0 0.5 0C0.7761 0 1 0.4477 1 1Z",
    leaf: "M0 1C-0.02 0.42 0.42 -0.02 1 0C1.02 0.58 0.58 1.02 0 1Z",
    ring: CIRCLE + HOLE,
    arrow: "M0 0.32H0.5V0L1 0.5L0.5 1V0.68H0Z",
    plus: "M0.33 0H0.67V0.33H1V0.67H0.67V1H0.33V0.67H0V0.33H0.33Z",
    bubble: "M0.06 0H0.94Q1 0 1 0.07V0.67Q1 0.74 0.94 0.74H0.46L0.2 1V0.74H0.06Q0 0.74 0 0.67V0.07Q0 0 0.06 0Z",
    wave: "M0 0.21C0.083 -0.07 0.167 -0.07 0.25 0.21C0.333 0.49 0.417 0.49 0.5 0.21C0.583 -0.07 0.667 -0.07 0.75 0.21C0.833 0.49 0.917 0.49 1 0.21V0.79C0.917 1.07 0.833 1.07 0.75 0.79C0.667 0.51 0.583 0.51 0.5 0.79C0.417 1.07 0.333 1.07 0.25 0.79C0.167 0.51 0.083 0.51 0 0.79Z",
};

// 新放上去时的样子：宽除以高
export const SHAPE_RATIO: Partial<Record<ShapeName, number>> = { half: 2, bubble: 1.25, wave: 3.6, arrow: 1.15, star: 1.05 };

export const shapePath = (shape: Exclude<ShapeName, "line">) => PATHS[shape];

// 圆角方形，圆角不能超过短边的一半
export function roundedBox(width: number, height: number, round: number, left = 0, top = 0)
{
    const r = Math.min(round, width / 2, height / 2);
    if (r <= 0) return `M${left} ${top}H${left + width}V${top + height}H${left}Z`;
    const [right, bottom] = [left + width, top + height];
    return `M${left + r} ${top}H${right - r}A${r} ${r} 0 0 1 ${right} ${top + r}V${bottom - r}A${r} ${r} 0 0 1 ${right - r} ${bottom}H${left + r}A${r} ${r} 0 0 1 ${left} ${bottom - r}V${top + r}A${r} ${r} 0 0 1 ${left + r} ${top}Z`;
}

// 贴纸裁成的形状
export function cutPath(width: number, height: number, cut: "round" | "soft" | undefined, grow = 0)
{
    const [w, h] = [width + grow * 2, height + grow * 2];
    if (cut !== "round") return roundedBox(w, h, cut ? Math.min(width, height) * 0.16 + grow : 0, -grow, -grow);
    const [a, b] = [w / 2, h / 2];
    return `M${-grow} ${height / 2}a${a} ${b} 0 1 1 ${w} 0a${a} ${b} 0 1 1 ${-w} 0Z`;
}
