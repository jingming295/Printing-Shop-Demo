import { PICTURES } from "@/constants/pictures";
import { PRODUCTS, type Product, type Tone } from "@/constants/products";
import type { Lang } from "@/lib/lang";
import { millimetres } from "@/lib/measure";

const PRESETS = new Set(PRODUCTS.map(({ id }) => id));

export const isPreset = ({ id }: Pick<Product, "id">) => PRESETS.has(id);

// 预设产品有自己的网址；卖家加的只存在他的浏览器里，用同一页读出来
export const productPath = (product: Pick<Product, "id" | "slug">) =>
    isPreset(product) ? `/products/${product.slug}` : `/products/mine?id=${product.id}`;

export const sizeText = (lang: Lang, product: Pick<Product, "size" | "width" | "height">) =>
    product.size?.[lang] ?? millimetres(lang, product.width, product.height);

export const TONE_CLASS: Record<Tone, string> = {
    celadon: "bg-celadon text-ink",
    sand: "bg-sand text-ink",
    blush: "bg-blush text-ink",
    clay: "bg-clay text-ink",
    red: "bg-red text-white on-black",
    pine: "bg-pine text-paper on-black",
    ink: "bg-ink text-paper on-black ink-black",
};

// 两行色块时（平板首页、产品页），高的站中间
const ROW: Record<string, number> = { posters: 1, standee: 2, flyers: 3 };
const PLAIN = { air: [0, 0], wide: 84, home: [176, 150, -28, 6], shelf: 0.262, more: 0.16, order: 10 } as const;

export const look = (picture: string) => PICTURES[picture] ?? PLAIN;

// 图的宽除以高。卖家自己的图先当成横的
export const ratioOf = (picture: string) => (PICTURES[picture] ? PICTURES[picture].src.width / PICTURES[picture].src.height : 4 / 3);

export const isTall = (picture: string) => picture === "standee";

export const byRow = (a: Product, b: Product) =>
    (ROW[a.picture] ?? (PICTURES[a.picture] ? 0 : 4)) - (ROW[b.picture] ?? (PICTURES[b.picture] ? 0 : 4));

// 首页大屏上排成一行时，从矮到高，高的站在最右边才不会碰到标题。卖家自己的图排在中间
const HOME = PRODUCTS.map(({ picture }) => picture);
const homeAt = ({ picture }: Product) => (HOME.includes(picture) ? HOME.indexOf(picture) : 3.5);

export const byHeight = (a: Product, b: Product) => homeAt(a) - homeAt(b);

// 色块的宽窄，交给 app/shop.css 里的排法用
export function blockStyle(picture: string): React.CSSProperties
{
    const { air, home, shelf, order, ...rest } = look(picture);
    return {
        "--air-top": air[0],
        "--air-bottom": air[1],
        "--wide": rest.wide ?? 97,
        "--home-block": home[0],
        "--home-picture": home[1],
        "--home-top": home[2],
        "--home-bottom": home[3],
        "--shelf": shelf,
        "--order": order,
        "--row": ROW[picture] ?? (PICTURES[picture] ? 0 : 4),
    } as React.CSSProperties;
}
