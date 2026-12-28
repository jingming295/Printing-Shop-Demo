import type { Words } from "@/lib/lang";

// 编辑器里的贴纸。图在 public/art/<id>.svg，只有路径，每种墨有自己的 class，可以换颜色
export interface ArtInfo
{
    id: string;
    ratio: number; // 宽除以高
    kind?: ArtKind; // 贴纸面板里放哪一组；没有就只给模板用
    name: Words;
    also?: string; // 名字里没有、可是大家会拿来找的词，三种语言放在一起
    words?: ArtWords[]; // 和贴纸放在一起、可以改的字
}

// 贴纸上的字：位置和大小按贴纸的宽度算，0 在正中间
export interface ArtWords
{
    text: string;
    font: string;
    weight?: number;
    size: number;
    y: number;
    color: string;
}

export const ART_KINDS = ["goat", "shop", "kite", "raya"] as const;
export type ArtKind = (typeof ART_KINDS)[number];

export const ART: ArtInfo[] = [
    { id: "goat-papercut", kind: "goat", ratio: 1, name: { en: "Papercut goat", ms: "Kambing guntingan kertas", zh: "剪纸羊" }, also: "sheep zodiac chinese new year biri-biri tahun baharu cina 山羊 新年 生肖" },
    { id: "goat-window", kind: "goat", ratio: 1, name: { en: "Window flower goat", ms: "Kambing bunga tingkap", zh: "窗花羊" }, also: "sheep zodiac chinese new year biri-biri tahun baharu cina 山羊 新年 生肖" },
    { id: "goat-ram", kind: "goat", ratio: 0.8639, name: { en: "Ram with a big horn", ms: "Kambing bertanduk besar", zh: "大角羊" }, also: "sheep zodiac chinese new year biri-biri tahun baharu cina 山羊 新年 生肖" },
    { id: "goat-word", kind: "goat", ratio: 0.831, name: { en: "Goat made of the word 羊", ms: "Kambing daripada tulisan 羊", zh: "羊字变成的羊" }, also: "sheep zodiac chinese new year biri-biri tahun baharu cina 山羊 新年 生肖" },
    { id: "goat-seal", kind: "goat", ratio: 1, name: { en: "Goat seal", ms: "Kambing cap mohor", zh: "印章羊" }, also: "sheep zodiac chinese new year biri-biri tahun baharu cina 山羊 新年 生肖" },
    { id: "goat-three", kind: "goat", ratio: 1, name: { en: "Three goats, three horns", ms: "Tiga kambing, tiga tanduk", zh: "三羊共角" }, also: "sheep zodiac chinese new year biri-biri tahun baharu cina 山羊 新年 生肖" },

    { id: "durian", kind: "shop", ratio: 0.9037, name: { en: "Durian", ms: "Durian", zh: "榴梿" }, also: "fruit musang king buah 水果 榴莲" },
    {
        id: "kaya", kind: "shop", ratio: 1.4, name: { en: "Kaya label", ms: "Label kaya", zh: "咖椰标签" },
        also: "jam food bread jem makanan roti 果酱 食物",
        words: [
            { text: "Kaya", font: "Caprasimo", size: 0.321, y: -0.105, color: "#F6F0E4" },
            { text: "Pandan, 250 g", font: "Albert Sans", weight: 700, size: 0.088, y: 0.2, color: "#1F4A3C" },
        ],
    },
    {
        id: "sambal", kind: "shop", ratio: 1, name: { en: "Sambal label", ms: "Label sambal", zh: "参巴酱标签" },
        also: "chilli spicy food cili pedas makanan 辣椒 食物",
        words: [
            { text: "Sambal", font: "Shrikhand", size: 0.185, y: 0.09, color: "#F6F0E4" },
            { text: "Pedas betul", font: "Albert Sans", weight: 700, size: 0.083, y: 0.245, color: "#F6E3D6" },
        ],
    },
    {
        id: "fresh", kind: "shop", ratio: 1, name: { en: "Freshly cooked badge", ms: "Lencana baru masak", zh: "现煮徽章" },
        also: "new food makanan 新鲜 食物",
        words: [
            { text: "Baru", font: "Caprasimo", size: 0.202, y: -0.08, color: "#5E1C19" },
            { text: "masak", font: "Caprasimo", size: 0.138, y: 0.09, color: "#5E1C19" },
        ],
    },
    {
        id: "thanks", kind: "shop", ratio: 1.449, name: { en: "Thank you cloud", ms: "Awan terima kasih", zh: "谢谢云朵" },
        also: "thanks 感谢",
        words: [
            { text: "Terima", font: "Dela Gothic One", size: 0.142, y: -0.06, color: "#1F4A3C" },
            { text: "kasih", font: "Dela Gothic One", size: 0.142, y: 0.08, color: "#1F4A3C" },
        ],
    },
    { id: "smile", kind: "shop", ratio: 1, name: { en: "Smile", ms: "Senyum", zh: "笑脸" }, also: "happy face gembira muka 开心 表情" },
    { id: "burst", kind: "shop", ratio: 1, name: { en: "Sale burst", ms: "Bintang jualan", zh: "促销爆炸花" }, also: "star discount offer diskaun tawaran 打折 优惠 星星" },
    { id: "cloud", kind: "shop", ratio: 2.125, name: { en: "Cloud", ms: "Awan", zh: "云" }, also: "sky langit 天空" },

    { id: "kite", kind: "kite", ratio: 1.2692, name: { en: "Moon kite", ms: "Wau bulan", zh: "月亮风筝" }, also: "wau layang-layang" },
    { id: "kite-small", kind: "kite", ratio: 1.258, name: { en: "Small kite", ms: "Wau kecil", zh: "小风筝" }, also: "wau layang-layang" },
    { id: "flower", kind: "kite", ratio: 1, name: { en: "Kite flower", ms: "Bunga wau", zh: "风筝花" }, also: "flower bunga 花朵" },

    { id: "ketupat", kind: "raya", ratio: 0.4627, name: { en: "Ketupat", ms: "Ketupat", zh: "马来粽" }, also: "rice food eid aidilfitri nasi makanan 粽子 开斋节 食物" },
    { id: "lantern", kind: "raya", ratio: 0.4838, name: { en: "Lantern", ms: "Pelita", zh: "灯笼" }, also: "lamp light eid aidilfitri lampu 油灯 灯 开斋节" },
    { id: "crescent", kind: "raya", ratio: 0.8194, name: { en: "Moon and star", ms: "Bulan dan bintang", zh: "弯月和星星" }, also: "eid aidilfitri 月亮 开斋节" },

    { id: "kite-plain", ratio: 1.2857, name: { en: "Plain kite", ms: "Wau ringkas", zh: "简单风筝" } },
    { id: "raya-arch", ratio: 0.5, name: { en: "Arch", ms: "Gerbang", zh: "拱门" } },
    { id: "swimmers", ratio: 0.8637, name: { en: "Swimmers", ms: "Perenang", zh: "游泳的人" } },
    { id: "water", ratio: 0.7071, name: { en: "Water", ms: "Air", zh: "水波" } },
    { id: "strings", ratio: 0.6166, name: { en: "Kite strings", ms: "Tali wau", zh: "风筝线" } },
];

const BY_ID = new Map(ART.map((item) => [item.id, item]));
export const artInfo = (id: string) => BY_ID.get(id);
