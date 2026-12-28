// 编辑器里能选的字体。中文字从 han 那套里拿
export const HAN_FONTS = ["Noto Serif SC", "Noto Sans SC"] as const;
export type HanFont = (typeof HAN_FONTS)[number];

export const PLAIN = "Albert Sans"; // 中文字体里的字母和数字用这套

export interface Lettering
{
    family: string;
    name: string; // 列表里显示的名字
    weights: number[];
    han: HanFont;
    hanWeights: number[]; // 和 weights 一一对应
    up: number; // 一行里基线上面和下面各占字高的几倍，从字体文件里抄来的
    down: number;
}

const one = (family: string, up: number, down: number, han: HanFont, hanWeight: number, name = family): Lettering =>
    ({ family, name, weights: [400], han, hanWeights: [hanWeight], up, down });

export const LETTERINGS: Lettering[] = [
    one("Caprasimo", 0.918, 0.229, "Noto Serif SC", 900),
    { family: "Albert Sans", name: "Albert Sans", weights: [400, 700, 900], han: "Noto Sans SC", hanWeights: [400, 700, 700], up: 0.95, down: 0.25 },
    one("Dela Gothic One", 1.16, 0.288, "Noto Sans SC", 700, "Dela Gothic"),
    one("Shrikhand", 1.026, 0.432, "Noto Serif SC", 900),
    { family: "Noto Serif SC", name: "思源宋体", weights: [900], han: "Noto Serif SC", hanWeights: [900], up: 1.151, down: 0.286 },
    { family: "Noto Sans SC", name: "思源黑体", weights: [400, 700], han: "Noto Sans SC", hanWeights: [400, 700], up: 1.16, down: 0.288 },
    one("Young Serif", 1.046, 0.366, "Noto Serif SC", 900),
    one("Anton", 1.1763, 0.3291, "Noto Sans SC", 700),
    one("Pacifico", 1.303, 0.453, "Noto Sans SC", 400),
    { family: "El Messiri", name: "El Messiri", weights: [700], han: "Noto Serif SC", hanWeights: [900], up: 1.019, down: 0.544 },
];

// 换字体时挑最接近的粗细
export const nearWeight = (weights: number[], weight: number) =>
    weights.reduce((best, item) => (Math.abs(item - weight) < Math.abs(best - weight) ? item : best));

export const isHan = (family: string) => HAN_FONTS.some((item) => item === family);

export const letteringOf = (family: string) => LETTERINGS.find((item) => item.family === family) ?? LETTERINGS[0];
