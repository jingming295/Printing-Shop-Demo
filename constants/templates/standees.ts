import { shape, shopName, side, sticker, words } from "@/lib/design/make";
import type { Template } from "./index";

// 易拉架。最下面 200 格卷在底座里，不放字
const STANDEE = { for: ["rollup"], base: [1540, 4003.6] } satisfies Partial<Template>;
const PAPER = "#F6F0E4", INK = "#1E1C1A", RED = "#CB3B27", OCHRE = "#E0AE48", PINE = "#1F4A3C", OX = "#5E1C19", BLUSH = "#F1D3C6", CELADON = "#A9BFB0";
const END = 4003.6;

const band = (over: number, from: number, color: string) => shape("square", 770, (from + END + over) / 2, 1540 + over * 2, END - from + over, color);

export const STANDEES: Template[] = [
    {
        id: "kite",
        ...STANDEE,
        name: { en: "Three kites", ms: "Tiga wau", zh: "三只风筝" },
        make: ({ over, name }) => ({
            pages: [side(
                OCHRE,
                shape("line", 770, 2350, 2340, 9, OX, { turn: 90 }),
                shopName(name, 770, 500, 1360, 740, OX),
                sticker("kite", 770, 1420, 1380, { colors: { bow: OX, tassel: OX, tail: PINE } }),
                sticker("kite", 770, 2230, 1218, { colors: { bow: "none", tassel: OX, spine: OX, wing: PINE, tail: RED } }),
                sticker("kite", 770, 2950, 1056, { colors: { bow: "none", tassel: OX, spine: RED, wing: INK, tail: BLUSH, stripe: RED } }),
                band(over, 3390, RED),
                words("Buka setiap hari", 770, 3540, 1400, 150, { font: "Caprasimo", color: PAPER, role: "line" }),
                words("10 pagi – 9 malam", 770, 3706, 1400, 96, { color: PAPER, role: "line2" }),
            )],
        }),
    },
    {
        id: "festival",
        ...STANDEE,
        name: { en: "Festival", ms: "Pesta", zh: "节庆" },
        make: ({ name }) => ({
            pages: [side(
                { ground: PINE, pattern: "rays", color: "#275646" },
                shopName(name, 770, 260, 1200, 190, PAPER),
                sticker("kite", 770, 1330, 1460, { colors: { bow: OCHRE, tassel: OCHRE, trim: "#E8BE62", spine: "#E8BFB0", tail: OCHRE, stripe: PINE, eye: RED } }),
                words("PESTA\nWAU", 770, 2720, 1400, 520, { font: "Dela Gothic One", color: OCHRE, fit: 1000, role: "title" }),
                words("27–28 Mac 2027", 770, 3420, 1400, 150, { color: PAPER, role: "line" }),
                words("9 pagi – 7 malam", 770, 3610, 1400, 110, { color: "#E8BE62", role: "line2" }),
            )],
        }),
    },
    {
        id: "swimming",
        ...STANDEE,
        name: { en: "Swimming class", ms: "Kelas renang", zh: "游泳班" },
        make: ({ over, name }) => ({
            pages: [side(
                CELADON,
                sticker("water", 1160, 1900, 2850),
                words("Belajar\nrenang", 770, 520, 1360, 400, { weight: 900, align: "left", leading: 0.9, spacing: -30, role: "title" }),
                sticker("swimmers", 770, 2030, 1420),
                band(over, 3040, RED),
                shopName(name, 770, 3190, 1360, 170, PAPER, { align: "left" }),
                words("Sabtu dan Ahad, 8 pagi", 770, 3390, 1360, 104, { color: "#F9E3DC", align: "left", role: "line" }),
                words("RM 40 satu kelas", 770, 3590, 1360, 160, { color: "#FFFFFF", weight: 900, align: "left", role: "line2" }),
            )],
        }),
    },
    {
        id: "goat-sale",
        ...STANDEE,
        name: { en: "Goat year sale", ms: "Jualan Tahun Kambing", zh: "羊年特卖" },
        make: ({ name }) => ({
            pages: [side(
                "#EDB53C",
                words("羊年大吉", 770, 300, 1400, 260, { font: "Noto Sans SC", weight: 700, color: "#A3201A", spacing: 160, role: "line" }),
                sticker("goat-word", 770, 1400, 1340, { colors: { edge: "none", ink: "#CB3420" } }),
                words("JUALAN", 770, 2640, 1380, 400, { font: "Dela Gothic One", fit: 420, role: "title" }),
                words("6 hingga 20 Februari", 770, 2990, 1400, 128, { role: "line2" }),
                shopName(name, 770, 3440, 1360, 420, "#A3201A"),
            )],
        }),
    },
    {
        id: "goat-fair",
        ...STANDEE,
        name: { en: "Goat year fair", ms: "Pasar Tahun Kambing", zh: "羊年市集" },
        make: ({ name }) => ({
            pages: [side(
                "#BC2B1E",
                shopName(name, 770, 290, 1300, 220, OCHRE),
                sticker("goat-ram", 780, 1360, 1300, { colors: { ground: "#D9482F", ink: "#96201A" } }),
                words("Pasar Tahun\nKambing", 770, 2720, 1400, 300, { font: "Young Serif", color: PAPER, fit: 560, role: "title" }),
                words("6 dan 7 Februari", 770, 3340, 1400, 150, { color: OCHRE, role: "line" }),
                words("10 pagi hingga 9 malam", 770, 3540, 1400, 110, { color: PAPER, role: "line2" }),
            )],
        }),
    },
    {
        id: "durian",
        ...STANDEE,
        name: { en: "Durian stall", ms: "Gerai durian", zh: "榴梿摊" },
        make: ({ over, name }) => ({
            pages: [side(
                "#CFD6A4",
                words("Durian\nkampung", 770, 560, 1400, 340, { font: "Caprasimo", color: PINE, fit: 680, role: "title" }),
                sticker("durian", 520, 1560, 860, { turn: -10 }),
                sticker("durian", 1010, 2360, 900, { turn: 8 }),
                band(over, 3040, PINE),
                shopName(name, 770, 3230, 1360, 260, "#CFD6A4"),
                words("Terus dari kebun", 770, 3480, 1400, 130, { color: PAPER, role: "line" }),
                words("10 pagi – 9 malam", 770, 3660, 1400, 104, { color: PAPER, role: "line2" }),
            )],
        }),
    },
];
