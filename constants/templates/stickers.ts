import { shape, shopName, side, sticker, words } from "@/lib/design/make";
import type { Template } from "./index";

// 一枚贴纸，裁成圆的或圆角的
const PIECE = { for: ["stickers"], base: [60, 60] } satisfies Partial<Template>;
const PAPER = "#F6F0E4", RED = "#CB3B27", OCHRE = "#E0AE48", PINE = "#1F4A3C", OX = "#5E1C19";

export const STICKERS: Template[] = [
    {
        id: "kite",
        ...PIECE,
        name: { en: "Kite badge", ms: "Lencana wau", zh: "风筝徽章" },
        make: ({ name }) => ({
            cut: "round",
            pages: [side(
                PAPER,
                shape("circle", 30, 30, 54.4, 54.4, RED),
                shape("circle", 30, 30, 50.2, 50.2, OCHRE, { line: 0.6 }),
                sticker("kite-plain", 30, 20, 27.5, { colors: { wing: OCHRE, tail: "#F1D3C6", spine: PAPER, trim: RED } }),
                shopName(name, 30, 40, 39, 13.5, PAPER),
            )],
        }),
    },
    {
        id: "handmade",
        ...PIECE,
        name: { en: "Handmade", ms: "Buatan tangan", zh: "手工制作" },
        make: ({ name }) => ({
            cut: "round",
            pages: [side(
                PAPER,
                sticker("burst", 30, 30, 57, { colors: { edge: "none" } }),
                words("Buatan tangan", 30, 26.5, 38, 10, { font: "Caprasimo", color: OX, fit: 19, role: "title" }),
                shopName(name, 30, 43, 28, 5.6, RED),
            )],
        }),
    },
    {
        id: "kaya",
        ...PIECE,
        name: { en: "Kaya label", ms: "Label kaya", zh: "咖椰标签" },
        make: ({ name }) => ({
            cut: "soft",
            pages: [side(
                PINE,
                sticker("kaya", 30, 30, 73, { height: 76, colors: { edge: "none" } }),
                shopName(name, 30, 20.5, 48, 20, PAPER),
                words("Kaya pandan", 30, 42, 50, 6.4, { color: PINE, weight: 900, role: "title" }),
                words("250 g", 30, 49.5, 50, 4.4, { color: PINE, role: "line" }),
            )],
        }),
    },
    {
        id: "thanks",
        ...PIECE,
        name: { en: "Thank you", ms: "Terima kasih", zh: "谢谢" },
        make: ({ name }) => ({
            cut: "soft",
            pages: [side(
                "#EBBDAF",
                sticker("thanks", 30, 25.5, 51, { colors: { edge: "none", cloud: PAPER } }),
                words("Terima\nkasih", 30, 25, 44, 8.2, { font: "Dela Gothic One", color: PINE, leading: 1, role: "title" }),
                shopName(name, 30, 50, 46, 7.5, PINE),
            )],
        }),
    },
    {
        id: "goat",
        ...PIECE,
        name: { en: "Goat year", ms: "Tahun Kambing", zh: "羊年" },
        make: ({ name }) => ({
            cut: "round",
            pages: [side(
                "#98191C",
                sticker("goat-papercut", 30, 24.5, 39),
                shopName(name, 30, 50, 30, 6.4, "#E2B65A"),
            )],
        }),
    },
    {
        id: "durian",
        ...PIECE,
        name: { en: "Durian", ms: "Durian", zh: "榴梿" },
        make: ({ name }) => ({
            cut: "round",
            pages: [side(
                "#A9BFB0",
                sticker("durian", 30, 23.5, 34),
                shopName(name, 30, 48, 34, 8.5, PINE),
            )],
        }),
    },
];
