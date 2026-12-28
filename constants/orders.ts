import type { Words } from "@/lib/lang";
import type { Order, Status } from "@/lib/store/types";
import { PRODUCTS } from "@/constants/products";
import { postage, type State } from "@/constants/states";
import { cents } from "@/lib/measure";

export const STATUS_NAMES: Record<Status, Words> = {
    received: { en: "Received", ms: "Diterima", zh: "已收到" },
    checked: { en: "File checked", ms: "Fail disemak", zh: "检查文件" },
    printing: { en: "Printing", ms: "Dicetak", zh: "印刷中" },
    posted: { en: "In the post", ms: "Dalam pos", zh: "寄出了" },
    delivered: { en: "Delivered", ms: "Sampai", zh: "送到了" },
};

const sample = (no: string, date: string, person: string, state: State, status: Status, items: [product: string, packs: number, template: string][]): Order =>
{
    const lines = items.map(([id, packs, template], i) =>
    {
        const { name, picture, price, per, pack, piece } = PRODUCTS.find((product) => product.id === id)!;
        return { id: `${no}-${i}`, product: id, name, title: "", picture, price, per, pack, piece, packs, amount: cents(price * packs), template };
    });
    const goods = cents(lines.reduce((sum, { amount }) => sum + amount, 0));
    return { no, date, person, state, postage: postage(state), lines, goods, total: cents(goods + postage(state)), status, sample: true };
};

// 店里原来就有的两张示范订单。访客自己的从 BS-0003 开始
export const SAMPLE_ORDERS: Order[] = [
    sample("BS-0001", "2026-12-18T02:30:00.000Z", "Kopitiam Selera", "12", "delivered", [["cards", 3, "seal"]]),
    sample("BS-0002", "2026-12-24T06:10:00.000Z", "Kopitiam Selera", "12", "printing", [["stickers", 20, "kaya"]]),
];
