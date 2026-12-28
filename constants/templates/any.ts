import { FOIL } from "@/constants/inks";
import { shape, shopName, side, sticker } from "@/lib/design/make";
import type { Paper, Template } from "./index";

// 卖家自己加的产品什么尺寸都有，这几个按纸的宽窄自己排
const PAPER = "#F6F0E4", INK = "#1E1C1A", OCHRE = "#E0AE48", PINE = "#1F4A3C";

// 图和店名：横的一左一右，直的一上一下。ratio 是图的宽除以高
function split({ width, height }: Paper, ratio: number)
{
    if (width > height * 1.35)
    {
        const wide = Math.min(width * 0.4, height * 0.8 * ratio);
        const left = width * 0.05, gap = width * 0.045;
        const rest = width - left * 2 - wide - gap;
        return { art: [left + wide / 2, height / 2, wide], name: [left + wide + gap + rest / 2, height / 2, rest, height * 0.62] } as const;
    }
    const wide = Math.min(width * 0.86, height * 0.56 * ratio);
    const top = height * 0.05, end = top + wide / ratio;
    const room = height * 0.93 - end;
    return { art: [width / 2, top + wide / ratio / 2, wide], name: [width / 2, end + room / 2 + height * 0.01, width * 0.86, room * 0.72] } as const;
}

export const ANY: Template[] = [
    {
        id: "any-kite",
        name: { en: "Kite and name", ms: "Wau dan nama", zh: "风筝和店名" },
        make: (paper) =>
        {
            const { art, name } = split(paper, 1.27);
            return { pages: [side({ ground: "#F1D3C6", pattern: "rays", color: "#E8BFB0" }, sticker("kite", ...art), shopName(paper.name, ...name, INK))] };
        },
    },
    {
        id: "any-name",
        name: { en: "Only the name", ms: "Nama sahaja", zh: "只有店名" },
        make: ({ width, height, name }) => ({
            pages: [side(OCHRE, shopName(name, width / 2, height / 2, width * 0.84, height * 0.6, INK))],
        }),
    },
    {
        id: "any-goat",
        name: { en: "Goat year", ms: "Tahun Kambing", zh: "羊年" },
        make: (paper) =>
        {
            const { art, name } = split(paper, 1);
            return { pages: [side("#98191C", sticker("goat-papercut", ...art), shopName(paper.name, ...name, FOIL))] };
        },
    },
    {
        id: "any-frame",
        name: { en: "Name in a frame", ms: "Nama dalam bingkai", zh: "带边框的店名" },
        make: ({ width, height, name }) =>
        {
            const edge = Math.min(width, height) * 0.075;
            return {
                pages: [side(
                    PINE,
                    shape("square", width / 2, height / 2, width - edge * 2, height - edge * 2, OCHRE, { line: edge * 0.09, round: edge * 0.6 }),
                    shopName(name, width / 2, height / 2, width - edge * 4.4, height * 0.56, PAPER),
                )],
            };
        },
    },
];
