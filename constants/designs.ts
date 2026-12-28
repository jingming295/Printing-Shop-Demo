import type { StaticImageData } from "next/image";
import flyerFlat from "@/assets/designs/flyer-flat.webp";
import sheetFlat from "@/assets/designs/sheet-flat.webp";
import sheetKite from "@/assets/designs/sheet-kite.webp";
import sheetMorning from "@/assets/designs/sheet-morning.webp";
import sheetFestival from "@/assets/designs/sheet-festival.webp";
import sheetSwimming from "@/assets/designs/sheet-swimming.webp";
import sheetGoatSale from "@/assets/designs/sheet-goat-sale.webp";
import sheetGoatFair from "@/assets/designs/sheet-goat-fair.webp";
import cardFlat from "@/assets/designs/card-flat.webp";
import cardKite from "@/assets/designs/card-kite.webp";
import cardSeal from "@/assets/designs/card-seal.webp";
import cardSun from "@/assets/designs/card-sun.webp";
import cardFlowers from "@/assets/designs/card-flowers.webp";
import cardDurian from "@/assets/designs/card-durian.webp";
import cardPlain from "@/assets/designs/card-plain.webp";
import stickerFlat from "@/assets/designs/sticker-flat.webp";
import stickerKite from "@/assets/designs/sticker-kite.webp";
import stickerHandmade from "@/assets/designs/sticker-handmade.webp";
import stickerKaya from "@/assets/designs/sticker-kaya.webp";
import stickerThanks from "@/assets/designs/sticker-thanks.webp";
import stickerGoat from "@/assets/designs/sticker-goat.webp";
import stickerDurian from "@/assets/designs/sticker-durian.webp";
import rayaFlat from "@/assets/designs/raya-flat.webp";
import rayaLanterns from "@/assets/designs/raya-lanterns.webp";
import rayaOxblood from "@/assets/designs/raya-oxblood.webp";
import rayaKetupat from "@/assets/designs/raya-ketupat.webp";
import rayaCrescent from "@/assets/designs/raya-crescent.webp";
import rayaStars from "@/assets/designs/raya-stars.webp";
import rayaKite from "@/assets/designs/raya-kite.webp";
import standFlat from "@/assets/designs/stand-flat.webp";
import standKite from "@/assets/designs/stand-kite.webp";
import standFestival from "@/assets/designs/stand-festival.webp";
import standSwimming from "@/assets/designs/stand-swimming.webp";
import standGoatSale from "@/assets/designs/stand-goat-sale.webp";
import standGoatFair from "@/assets/designs/stand-goat-fair.webp";
import standDurian from "@/assets/designs/stand-durian.webp";

// 产品页上“挑一个设计”的图：编辑器里的真模板印好以后的样子。图上没有店名，名字另外写上去。
// 模板改了，图也要重新印，不然和编辑器里打开的不一样
export interface Shot
{
    pictures: Record<string, StaticImageData>; // 模板 id 对应的图
    left: number; // 成品的左上角在图里哪里、有多宽，单位像素
    top: number;
    width: number;
    flat: StaticImageData; // 第一个模板的平面图，画裁切线的那张纸用
    dark?: boolean; // 平面图的边上颜色深，线要画浅色
    drawing: [number, number]; // 平面图上的画在哪里，0 到 1
}

const SHEET: Shot = {
    pictures: { kite: sheetKite, morning: sheetMorning, festival: sheetFestival, swimming: sheetSwimming, "goat-sale": sheetGoatSale, "goat-fair": sheetGoatFair },
    left: 58.3,
    top: 53.5,
    width: 761.6,
    flat: sheetFlat,
    drawing: [0.5, 0.38],
};

const CARD: Shot = {
    pictures: { kite: cardKite, seal: cardSeal, sun: cardSun, flowers: cardFlowers, durian: cardDurian, plain: cardPlain },
    left: 64.2,
    top: 62.1,
    width: 849.1,
    flat: cardFlat,
    dark: true,
    drawing: [0.78, 0.3],
};

const STICKER: Shot = {
    pictures: { kite: stickerKite, handmade: stickerHandmade, kaya: stickerKaya, thanks: stickerThanks, goat: stickerGoat, durian: stickerDurian },
    left: 43.5,
    top: 41.2,
    width: 650.1,
    flat: stickerFlat,
    dark: true,
    drawing: [0.5, 0.33],
};

const RAYA: Shot = {
    pictures: { lanterns: rayaLanterns, oxblood: rayaOxblood, ketupat: rayaKetupat, crescent: rayaCrescent, stars: rayaStars, kite: rayaKite },
    left: 43.3,
    top: 53.2,
    width: 526.7,
    flat: rayaFlat,
    dark: true,
    drawing: [0.5, 0.36],
};

const STAND: Shot = {
    pictures: { kite: standKite, festival: standFestival, swimming: standSwimming, "goat-sale": standGoatSale, "goat-fair": standGoatFair, durian: standDurian },
    left: 53.2,
    top: 63.1,
    width: 513.5,
    flat: standFlat,
    drawing: [0.5, 0.355],
};

// 红包封有自己的六张图，在 constants/pictures.ts
export const SHOTS: Record<string, Shot> = {
    "posters": SHEET,
    "a4": { ...SHEET, flat: flyerFlat, drawing: [0.533, 0.529] },
    "cards": CARD,
    "stickers": STICKER,
    "sampul-raya": RAYA,
    "rollup": STAND,
};
