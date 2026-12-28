import { FOIL } from "@/constants/inks";
import { shape, shopName, side, sticker, words } from "@/lib/design/make";
import type { Words } from "@/lib/lang";
import type { Template } from "./index";

// ---- 红包封：六只羊，祝福在下面，店名在最底

const PACKET = { for: ["angpao"], base: [800, 1550] } satisfies Partial<Template>;

interface GoatPacket
{
    goat: string;
    name: Words;
    paper: string;
    ink: string;
    title: string;
    owner?: string; // 店名的颜色
    size?: number; // 羊有多宽
    y?: number;
    more?: Record<string, string>;
}

const goat = ({ goat: id, name: label, paper, ink, title, owner = ink, size = 700, y = 600, more }: GoatPacket): Template => ({
    id: `goat-${id}`,
    ...PACKET,
    name: label,
    make: ({ name }) => ({
        pages: [side(
            paper,
            sticker(`goat-${id}`, 400, y, size, { colors: { ink, ground: paper, ...more } }),
            words(title, 400, 1285, 760, 104, { font: id === "word" ? "Noto Sans SC" : "Noto Serif SC", weight: 900, color: id === "word" ? owner : ink, spacing: 270, role: "title" }),
            shopName(name, 400, 1440, 690, 96, owner),
        ), side(paper, shopName(name, 400, 1440, 460, 64, owner))],
    }),
});

export const PACKETS: Template[] = [
    goat({ goat: "papercut", name: { en: "Papercut goat", ms: "Kambing guntingan kertas", zh: "剪纸羊" }, paper: "#98191C", ink: FOIL, title: "吉羊如意" }),
    goat({ goat: "window", name: { en: "Window flower", ms: "Bunga tingkap", zh: "窗花羊" }, paper: "#EBBBAD", ink: "#B4261C", size: 680, title: "喜气羊羊" }),
    goat({ goat: "ram", name: { en: "Big horn", ms: "Tanduk besar", zh: "大角羊" }, paper: "#B9281C", ink: FOIL, size: 680, y: 660, title: "羊羊得意" }),
    goat({ goat: "word", name: { en: "The word 羊", ms: "Tulisan 羊", zh: "羊字" }, paper: "#EDB53C", ink: "#CB3420", owner: "#A3201A", size: 720, y: 680, title: "羊年大吉", more: { edge: "none" } }),
    goat({ goat: "seal", name: { en: "Goat seal", ms: "Cap mohor", zh: "印章羊" }, paper: "#D9B980", ink: "#BE2A1C", owner: "#8E1D17", size: 570, title: "大吉羊" }),
    goat({ goat: "three", name: { en: "Three goats", ms: "Tiga kambing", zh: "三羊开泰" }, paper: "#B3261B", ink: FOIL, title: "三羊开泰" }),
];

// ---- 青包

const RAYA = { for: ["sampul-raya"], base: [1600, 3119] } satisfies Partial<Template>;
const PAPER = "#F6F0E4";

const greeting = (color: string, y = 2631, size = 132) =>
    words("Selamat Hari Raya", 800, y, 1500, size, { font: "El Messiri", color, role: "title" });

// 从上面垂下来的线
const cord = (x: number, from: number, to: number, color: string, wide = 8) =>
    shape("line", x, (from + to) / 2, to - from, wide, color, { turn: 90 });

// 背面只有店名
const back = (paper: string, name: string, color: string) => side(paper, shopName(name, 800, 2872, 920, 130, color));

const band = (over: number, color: string) => [
    shape("square", 800, (2480 + 3119 + over) / 2, 1600 + over * 2, 639 + over, color),
    shape("line", 800, 2480, 1600 + over * 2, 20, FOIL),
];

function arch(base: string, inside: string, colors?: Record<string, string>)
{
    return sticker("raya-arch", 800, 1430, 940, { colors: { ground: base, inside, ...colors } });
}

export const RAYA_PACKETS: Template[] = [
    {
        id: "lanterns",
        ...RAYA,
        name: { en: "Lanterns", ms: "Pelita", zh: "灯笼" },
        make: ({ over, name }) => ({
            pages: [side(
                { ground: "#18402F", pattern: "stars", color: FOIL },
                arch("#18402F", "#113324"),
                sticker("crescent", 810, 1100, 250),
                cord(570, 1010, 1336, FOIL),
                sticker("lantern", 570, 1563, 225),
                cord(1030, 1010, 1466, FOIL),
                sticker("lantern", 1030, 1693, 225),
                sticker("ketupat", 800, 1930, 315),
                ...band(over, "#18402F"),
                greeting(FOIL),
                shopName(name, 800, 2872, 1380, 220, PAPER),
            ), back("#18402F", name, PAPER)],
        }),
    },
    {
        id: "oxblood",
        ...RAYA,
        name: { en: "Oxblood arch", ms: "Gerbang merah hati", zh: "暗红拱门" },
        make: ({ over, name }) => ({
            pages: [side(
                { ground: "#5E1C19", pattern: "stars", color: "#7E3029" },
                arch("#5E1C19", "#471311"),
                sticker("crescent", 810, 1010, 230),
                cord(800, 1140, 1330, FOIL),
                sticker("lantern", 800, 1760, 430),
                ...band(over, "#5E1C19"),
                greeting(FOIL),
                shopName(name, 800, 2872, 1380, 220, "#F1D3C6"),
            ), back("#5E1C19", name, "#F1D3C6")],
        }),
    },
    {
        id: "ketupat",
        ...RAYA,
        name: { en: "Ketupat", ms: "Ketupat", zh: "马来粽" },
        make: ({ over, name }) => ({
            pages: [side(
                "#4B7F63",
                cord(400, -over, 612, "#F6E3A8", 12),
                sticker("ketupat", 400, 1010, 380, { colors: { gold: "#F6E3A8" } }),
                cord(1200, -over, 832, "#F6E3A8", 12),
                sticker("ketupat", 1200, 1230, 380, { colors: { gold: "#F6E3A8" } }),
                cord(800, -over, 1212, PAPER, 12),
                sticker("ketupat", 800, 1690, 460, { colors: { gold: PAPER } }),
                greeting("#F6E3A8", 2520, 150),
                shopName(name, 800, 2800, 1380, 260, PAPER),
            ), back("#4B7F63", name, PAPER)],
        }),
    },
    {
        id: "crescent",
        ...RAYA,
        name: { en: "Moon and star", ms: "Bulan dan bintang", zh: "弯月和星星" },
        make: ({ name }) => ({
            pages: [side(
                { ground: "#1E1C1A", pattern: "stars", color: "#312D28" },
                sticker("crescent", 800, 1180, 1120),
                greeting(FOIL, 2300, 168),
                shopName(name, 800, 2700, 1380, 300, PAPER),
            ), back("#1E1C1A", name, PAPER)],
        }),
    },
    {
        id: "stars",
        ...RAYA,
        name: { en: "Star tiles", ms: "Jubin bintang", zh: "八角星" },
        make: ({ name }) => ({
            pages: [side(
                { ground: "#DDC08A", pattern: "stars", color: "#B9893F" },
                shape("arch", 800, 1560, 1120, 1840, PAPER),
                shape("arch", 800, 1560, 1040, 1760, "#B9893F", { line: 10 }),
                sticker("crescent", 800, 1130, 330, { colors: { gold: "#B9893F" } }),
                words("Selamat\nHari Raya", 800, 1690, 960, 210, { font: "El Messiri", color: "#5E1C19", leading: 1.05, role: "title" }),
                shopName(name, 800, 2170, 900, 240, "#5E1C19"),
            ), back("#DDC08A", name, "#5E1C19")],
        }),
    },
    {
        id: "kite",
        ...RAYA,
        name: { en: "Moon kite", ms: "Wau bulan", zh: "月亮风筝" },
        make: ({ over, name }) => ({
            pages: [side(
                { ground: "#F1D3C6", pattern: "rays", color: "#E8BFB0" },
                sticker("kite", 800, 1140, 1440),
                shape("square", 800, (2130 + 3119 + over) / 2, 1600 + over * 2, 989 + over, "#1F4A3C"),
                greeting("#F1D3C6", 2370, 150),
                shopName(name, 800, 2700, 1380, 300, PAPER),
            ), back("#1F4A3C", name, PAPER)],
        }),
    },
];
