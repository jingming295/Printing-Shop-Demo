import { shape, shopName, side, sticker, words } from "@/lib/design/make";
import type { Template } from "./index";

// 名片，正面和背面。电话是空号
const CARD = { for: ["cards"], base: [90, 54] } satisfies Partial<Template>;
const PAPER = "#F6F0E4", INK = "#1E1C1A", RED = "#CB3B27", OCHRE = "#E0AE48", PINE = "#1F4A3C", OX = "#5E1C19";
const PHONE = "012-000 0000", OPEN = "Buka setiap hari";

const contact = (color: string, x = 32, y = 40.2) => [
    words(PHONE, x, y, 52, 3.8, { color, align: "left", role: "phone" }),
    words(OPEN, x, y + 5, 52, 3.8, { color, align: "left", role: "line" }),
];

export const CARDS: Template[] = [
    {
        id: "kite",
        ...CARD,
        name: { en: "Kite at night", ms: "Wau malam", zh: "夜里的风筝" },
        make: ({ name }) => ({
            pages: [
                side(
                    INK,
                    sticker("kite", 70, 16.5, 35, { turn: 12, colors: { bow: "#DDC08A", tassel: "#DDC08A", spine: OCHRE, tail: "#E9B8A8", stripe: INK } }),
                    shopName(name, 45, 38.4, 78, 22, PAPER, { align: "left" }),
                ),
                side(
                    PAPER,
                    sticker("kite-plain", 75, 14.4, 14.6),
                    shopName(name, 33.5, 28, 55, 8.5, INK, { align: "left" }),
                    ...contact(INK),
                ),
            ],
        }),
    },
    {
        id: "seal",
        ...CARD,
        name: { en: "Red seal", ms: "Cap merah", zh: "红印章" },
        make: ({ name }) => ({
            pages: [
                side(
                    PAPER,
                    sticker("goat-seal", 45, 17.5, 15),
                    shopName(name, 45, 38, 74, 16, INK),
                ),
                side(
                    "#BE2A1C",
                    sticker("goat-seal", 75, 40.5, 14, { colors: { ink: PAPER, ground: "#BE2A1C" } }),
                    shopName(name, 33.5, 14, 55, 9, PAPER, { align: "left" }),
                    ...contact(PAPER),
                ),
            ],
        }),
    },
    {
        id: "sun",
        ...CARD,
        name: { en: "Sunny kite", ms: "Wau dan matahari", zh: "阳光风筝" },
        make: ({ name }) => ({
            pages: [
                side(
                    { ground: OCHRE, pattern: "rays", color: "#E7BC63" },
                    sticker("kite-plain", 45, 17.4, 29, { colors: { trim: "#F1D3C6" } }),
                    shopName(name, 45, 40.5, 76, 14, OX),
                ),
                side(
                    OX,
                    sticker("kite-plain", 74, 41, 17, { colors: { wing: OCHRE, trim: OX, tail: "#F1D3C6", spine: PAPER } }),
                    shopName(name, 33.5, 14, 55, 9, OCHRE, { align: "left" }),
                    ...contact(PAPER),
                ),
            ],
        }),
    },
    {
        id: "flowers",
        ...CARD,
        name: { en: "Kite flowers", ms: "Bunga wau", zh: "风筝花" },
        make: ({ name }) => ({
            pages: [
                side(
                    PINE,
                    ...[9, 27, 45, 63, 81].map((x, i) => sticker("flower", x, 10.5, 12, { colors: { edge: "none", petals: i % 2 ? "#F1D3C6" : OCHRE, dots: PINE } })),
                    ...[9, 27, 45, 63, 81].map((x, i) => sticker("flower", x, 43.5, 12, { colors: { edge: "none", petals: i % 2 ? OCHRE : "#F1D3C6", dots: PINE } })),
                    shopName(name, 45, 27, 78, 15, PAPER),
                ),
                side(
                    "#F1D3C6",
                    sticker("flower", 76, 14, 14, { colors: { edge: "none", petals: PINE, dots: "#F1D3C6" } }),
                    shopName(name, 33.5, 28, 55, 8.5, PINE, { align: "left" }),
                    ...contact(PINE),
                ),
            ],
        }),
    },
    {
        id: "durian",
        ...CARD,
        name: { en: "Durian stall", ms: "Gerai durian", zh: "榴梿摊" },
        make: ({ name }) => ({
            pages: [
                side(
                    "#A9BFB0",
                    sticker("durian", 70, 26, 31),
                    shopName(name, 28, 22, 42, 20, PINE, { align: "left" }),
                    words("Durian kampung,\nterus dari kebun", 28, 41.5, 42, 4.1, { color: PINE, align: "left", role: "title", leading: 1.25 }),
                ),
                side(
                    PINE,
                    sticker("durian", 75, 40, 15, { colors: { edge: "none" } }),
                    shopName(name, 33.5, 14, 55, 9, "#CFD6A4", { align: "left" }),
                    ...contact(PAPER),
                ),
            ],
        }),
    },
    {
        id: "plain",
        ...CARD,
        name: { en: "Only the name", ms: "Nama sahaja", zh: "只有店名" },
        make: ({ name }) => ({
            pages: [
                side(
                    "#FFFFFF",
                    shopName(name, 45, 24, 76, 24, INK),
                    shape("line", 45, 42, 12, 0.7, RED),
                ),
                side(
                    "#FFFFFF",
                    shopName(name, 45, 17, 60, 8, INK),
                    shape("line", 45, 26, 12, 0.7, RED),
                    words(PHONE, 45, 33.5, 76, 3.8, { role: "phone" }),
                    words(OPEN, 45, 39, 76, 3.8, { role: "line" }),
                ),
            ],
        }),
    },
];
