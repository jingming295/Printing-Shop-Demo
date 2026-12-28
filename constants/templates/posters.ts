import { shape, shopName, side, sticker, words } from "@/lib/design/make";
import type { Template } from "./index";

// A2 海报和 A4 传单共用
const SHEET = { for: ["posters", "a4"], base: [2100, 2970] } satisfies Partial<Template>;
const PAPER = "#F6F0E4", INK = "#1E1C1A", RED = "#CB3B27", OCHRE = "#E0AE48", PINE = "#1F4A3C", CELADON = "#A9BFB0";

export const POSTERS: Template[] = [
    {
        id: "kite",
        ...SHEET,
        name: { en: "Kite shop", ms: "Kedai wau", zh: "风筝店" },
        make: ({ name }) =>
        {
            const line = { color: INK, role: "line" } as const;
            return {
                pages: [side(
                    { ground: "#F1D3C6", pattern: "rays", color: "#E8BFB0" },
                    words("Wau buatan tangan", 560, 142, 900, 64, { ...line, align: "left" }),
                    words("Buka setiap hari", 1540, 142, 900, 64, { ...line, role: "line2", align: "right" }),
                    sticker("kite", 1050, 1130, 2000),
                    shopName(name, 1050, 2440, 1880, 800, INK),
                )],
            };
        },
    },
    {
        id: "morning",
        ...SHEET,
        name: { en: "Kite morning", ms: "Pagi main wau", zh: "放风筝的早上" },
        make: ({ over, name }) =>
        {
            const string = { bow: PAPER, tassel: PAPER };
            return {
                pages: [side(
                    CELADON,
                    sticker("cloud", 402, 984, 612),
                    sticker("cloud", 1697, 1656, 775),
                    sticker("cloud", 286, 1957, 490),
                    sticker("strings", 1030, 1585, 949),
                    sticker("kite", 560, 960, 853, { turn: -14, colors: string }),
                    sticker("kite", 1500, 780, 934, { turn: 12, colors: { ...string, wing: OCHRE, trim: RED, tail: PINE, spine: RED, eye: PINE, stripe: OCHRE } }),
                    sticker("kite", 1120, 1570, 690, { turn: -4, colors: { ...string, wing: "#F1D3C6", trim: RED, tail: RED, spine: PINE, vines: PINE, eye: PINE, stripe: "#F1D3C6" } }),
                    words("Jom main", 716, 272, 1300, 250, { font: "Caprasimo", role: "title", align: "right" }),
                    words("wau", 1711, 272, 560, 250, { font: "Caprasimo", color: RED, align: "left" }),
                    shape("square", 1050, (2350 + 2970 + over) / 2, 2100 + over * 2, 620 + over, PINE),
                    shopName(name, 1050, 2560, 1840, 300, PAPER),
                    words("Sabtu dan Ahad, 8 pagi, tepi pantai", 1050, 2838, 1880, 88, { color: PAPER, role: "line" }),
                )],
            };
        },
    },
    {
        id: "festival",
        ...SHEET,
        name: { en: "Festival", ms: "Pesta", zh: "节庆" },
        make: ({ name }) =>
        {
            const gold = "#E8BE62";
            return {
                pages: [side(
                    { ground: PINE, pattern: "rays", color: "#275646" },
                    words("27–28 Mac 2027", 470, 142, 720, 64, { color: gold, align: "left", role: "line" }),
                    words("9 pagi – 7 malam", 1630, 142, 720, 64, { color: gold, align: "right", role: "line2" }),
                    sticker("kite", 1050, 1110, 1960, { colors: { bow: OCHRE, tassel: OCHRE, trim: gold, spine: "#E8BFB0", tail: OCHRE, stripe: PINE, eye: RED } }),
                    words("PESTA WAU", 1050, 2320, 1920, 400, { font: "Dela Gothic One", color: OCHRE, fit: 800, role: "title" }),
                    shopName(name, 1050, 2830, 1200, 130, PAPER),
                )],
            };
        },
    },
    {
        id: "swimming",
        ...SHEET,
        name: { en: "Swimming class", ms: "Kelas renang", zh: "游泳班" },
        make: ({ over, name }) =>
        {
            return {
                pages: [side(
                    CELADON,
                    sticker("water", 1050, 1485, 2100),
                    sticker("swimmers", 1050, 1752, 1420),
                    words("Belajar\nrenang", 1050, 480, 1860, 430, { weight: 900, align: "left", leading: 0.86, spacing: -40, role: "title" }),
                    shape("square", 1050, (2560 + 2970 + over) / 2, 2100 + over * 2, 410 + over, RED),
                    shopName(name, 700, 2700, 1160, 170, PAPER, { align: "left" }),
                    words("Sabtu dan Ahad, 8 pagi", 700, 2856, 1160, 80, { color: "#F9E3DC", align: "left", role: "line" }),
                    words("RM 40", 1690, 2694, 580, 130, { color: "#FFFFFF", weight: 900, align: "right" }),
                    words("satu kelas", 1690, 2856, 580, 80, { color: "#F9E3DC", align: "right" }),
                )],
            };
        },
    },
    {
        id: "goat-sale",
        ...SHEET,
        name: { en: "Goat year sale", ms: "Jualan Tahun Kambing", zh: "羊年特卖" },
        make: ({ name }) =>
        {
            return {
                pages: [side(
                    "#EDB53C",
                    sticker("goat-word", 1050, 1080, 1560, { colors: { edge: "none", ink: "#CB3420" } }),
                    words("JUALAN", 1050, 2270, 1880, 400, { font: "Dela Gothic One", fit: 430, role: "title" }),
                    shopName(name, 1050, 2610, 1700, 200, "#A3201A"),
                    words("Tahun Kambing, 6 hingga 20 Februari", 1050, 2822, 1880, 80, { role: "line" }),
                )],
            };
        },
    },
    {
        id: "goat-fair",
        ...SHEET,
        name: { en: "Goat year fair", ms: "Pasar Tahun Kambing", zh: "羊年市集" },
        make: ({ name }) =>
        {
            return {
                pages: [side(
                    "#BC2B1E",
                    sticker("goat-ram", 1110, 1010, 1480, { colors: { ground: "#D9482F", ink: "#96201A" } }),
                    words("Pasar Tahun Kambing", 1050, 2240, 1880, 260, { font: "Young Serif", color: PAPER, fit: 520, role: "title" }),
                    shopName(name, 1050, 2640, 1700, 190, OCHRE),
                    words("6 dan 7 Februari, 10 pagi hingga 9 malam", 1050, 2838, 1880, 80, { color: PAPER, role: "line" }),
                )],
            };
        },
    },
];
