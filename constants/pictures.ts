import type { StaticImageData } from "next/image";
import stickers from "@/assets/pictures/stickers.webp";
import cards from "@/assets/pictures/cards.webp";
import redPackets from "@/assets/pictures/red-packets.webp";
import rayaPackets from "@/assets/pictures/raya-packets.webp";
import flyers from "@/assets/pictures/flyers.webp";
import posters from "@/assets/pictures/posters.webp";
import standee from "@/assets/pictures/standee.webp";
import goatPapercut from "@/assets/pictures/goat-papercut.webp";
import goatWindow from "@/assets/pictures/goat-window.webp";
import goatRam from "@/assets/pictures/goat-ram.webp";
import goatWord from "@/assets/pictures/goat-word.webp";
import goatSeal from "@/assets/pictures/goat-seal.webp";
import goatThree from "@/assets/pictures/goat-three.webp";

// 图上写店名的位置：先挪到纸上（at），再把字缩到 width × height 里
export interface NameSpot
{
    at: string;
    width: number;
    height: number;
    lines: 1 | 2;
    fill: string;
    start?: boolean; // 靠左
}

export interface Picture
{
    src: StaticImageData;
    names: NameSpot[];
    air: [number, number]; // 图片上下的留白，占图宽的百分比
    wide?: number; // 占色块宽度的百分之几，不写就是 97
    home: [number, number, number, number]; // 首页第一屏：色块、图、上边距、下边距
    shelf: number; // 产品页上占一行的几分之几
    more: number; // “还可以印这些”里的宽窄比例
    order: number; // 手机上的次序
}

const PACKET = { air: [8.9, 8.6], home: [162, 160, -26, -3], shelf: 0.262, more: 0.15, order: 8 } satisfies Partial<Picture>;

export const PICTURES: Record<string, Picture> = {
    "stickers": {
        src: stickers,
        names: [
            { at: "translate(345.6 311.9) rotate(7) scale(0.5809) translate(0 140)", width: 620, height: 210, lines: 2, fill: "#F6F0E4" },
            { at: "translate(669.1 686.9) rotate(-5) scale(0.4097) translate(0 0)", width: 1080, height: 330, lines: 2, fill: "#F1D3C6" },
        ],
        air: [4.9, 5.7],
        home: [184, 178, -34, 2],
        shelf: 0.335,
        more: 0.172,
        order: 1,
    },
    "cards": {
        src: cards,
        names: [
            { at: "translate(372.1 245.2) rotate(-7) scale(0.2907) translate(-780 150)", width: 1560, height: 640, lines: 2, fill: "#F6F0E4", start: true },
            { at: "translate(616.3 535.8) rotate(6) scale(0.2907) translate(-780 20)", width: 1100, height: 170, lines: 1, fill: "#1E1C1A", start: true },
        ],
        air: [5.8, 6.1],
        wide: 106,
        home: [172, 170, -38, 0],
        shelf: 0.35,
        more: 0.18,
        order: 2,
    },
    "red-packets": {
        src: redPackets,
        names: [
            { at: "translate(274.4 507.9) rotate(-6) scale(0.5128) translate(0 665)", width: 690, height: 96, lines: 1, fill: "#E2B65A" },
            { at: "translate(715.4 564.3) rotate(5) scale(0.5128) translate(0 665)", width: 690, height: 96, lines: 1, fill: "#A3201A" },
        ],
        air: [8.9, 8.6],
        home: [162, 160, -26, -3],
        shelf: 0.315,
        more: 0.18,
        order: 3,
    },
    "raya-packets": {
        src: rayaPackets,
        names: [
            { at: "translate(380 695.3) rotate(-4) scale(0.3333) translate(0 1322)", width: 1380, height: 220, lines: 1, fill: "#F6F0E4" },
        ],
        air: [9.5, 13.1],
        home: [150, 142, -36, -4],
        shelf: 0.262,
        more: 0.146,
        order: 5,
    },
    "flyers": {
        src: flyers,
        names: [
            { at: "translate(439.6 711.4) rotate(-4) scale(0.3356) translate(0 1075)", width: 1840, height: 300, lines: 1, fill: "#F6F0E4" },
        ],
        air: [12.2, 15.1],
        home: [190, 188, -36, -8],
        shelf: 0.266,
        more: 0.173,
        order: 6,
    },
    "posters": {
        src: posters,
        names: [
            { at: "translate(487.9 657.9) rotate(3) scale(0.403) translate(0 955)", width: 1880, height: 800, lines: 2, fill: "#1E1C1A" },
        ],
        air: [2.6, 5.0],
        home: [248, 244, -20, 0],
        shelf: 0.29,
        more: 0.193,
        order: 7,
    },
    "standee": {
        src: standee,
        names: [
            { at: "translate(450 1056.8) rotate(0) scale(0.4891) translate(0 -1500)", width: 1360, height: 740, lines: 2, fill: "#5E1C19" },
        ],
        air: [6.1, 5.8],
        home: [222, 214, -24, -4],
        shelf: 0.182,
        more: 0.136,
        order: 4,
    },
    "goat-papercut": {
        src: goatPapercut,
        names: [
            { at: "translate(306.7 566.5) rotate(0) scale(0.6667) translate(0 665)", width: 690, height: 96, lines: 1, fill: "#E2B65A" },
        ],
        ...PACKET,
    },
    "goat-window": {
        src: goatWindow,
        names: [
            { at: "translate(306.7 566.5) rotate(0) scale(0.6667) translate(0 665)", width: 690, height: 96, lines: 1, fill: "#B4261C" },
        ],
        ...PACKET,
    },
    "goat-ram": {
        src: goatRam,
        names: [
            { at: "translate(306.7 566.5) rotate(0) scale(0.6667) translate(0 665)", width: 690, height: 96, lines: 1, fill: "#E2B65A" },
        ],
        ...PACKET,
    },
    "goat-word": {
        src: goatWord,
        names: [
            { at: "translate(306.7 566.5) rotate(0) scale(0.6667) translate(0 665)", width: 690, height: 96, lines: 1, fill: "#A3201A" },
        ],
        ...PACKET,
    },
    "goat-seal": {
        src: goatSeal,
        names: [
            { at: "translate(306.7 566.5) rotate(0) scale(0.6667) translate(0 665)", width: 690, height: 96, lines: 1, fill: "#8E1D17" },
        ],
        ...PACKET,
    },
    "goat-three": {
        src: goatThree,
        names: [
            { at: "translate(306.7 566.5) rotate(0) scale(0.6667) translate(0 665)", width: 690, height: 96, lines: 1, fill: "#E2B65A" },
        ],
        ...PACKET,
    },
};
