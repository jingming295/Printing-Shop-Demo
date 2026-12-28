import type { Words } from "@/lib/lang";

// 烫金。只有红包和青包用得到，导出 PDF 时是单独一版
export const FOIL = "#E2B65A";

export interface Ink
{
    color: string;
    name: Words;
}

// 编辑器里先给这些颜色，其他的自己调
export const INKS: Ink[] = [
    { color: "#CB3B27", name: { en: "Vermilion", ms: "Merah cili", zh: "朱红" } },
    { color: "#98191C", name: { en: "Wine red", ms: "Merah gelap", zh: "酒红" } },
    { color: "#5E1C19", name: { en: "Oxblood", ms: "Merah hati", zh: "暗红" } },
    { color: "#E0AE48", name: { en: "Ochre", ms: "Oker", zh: "土黄" } },
    { color: "#DDC08A", name: { en: "Sand", ms: "Pasir", zh: "沙色" } },
    { color: "#CE9F78", name: { en: "Clay", ms: "Tanah liat", zh: "陶土" } },
    { color: "#F1D3C6", name: { en: "Blush", ms: "Merah jambu", zh: "淡粉" } },
    { color: "#A9BFB0", name: { en: "Celadon", ms: "Seladon", zh: "青瓷" } },
    { color: "#4B7F63", name: { en: "Leaf green", ms: "Hijau daun", zh: "叶绿" } },
    { color: "#1F4A3C", name: { en: "Pine", ms: "Hijau tua", zh: "松绿" } },
    { color: "#1E1C1A", name: { en: "Ink black", ms: "Hitam dakwat", zh: "墨黑" } },
    { color: "#5A5F69", name: { en: "Grey", ms: "Kelabu", zh: "灰" } },
    { color: "#F6F0E4", name: { en: "Paper", ms: "Kertas", zh: "纸色" } },
    { color: "#FFFFFF", name: { en: "White", ms: "Putih", zh: "白色" } },
];

export const FOIL_INK: Ink = { color: FOIL, name: { en: "Gold foil", ms: "Kerajang emas", zh: "烫金" } };

export const inkName = (color: string) => [...INKS, FOIL_INK].find((ink) => ink.color.toLowerCase() === color.toLowerCase())?.name;
