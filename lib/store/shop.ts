"use client";

import { useSyncExternalStore } from "react";
import { CATEGORIES, PRODUCTS, type Category, type Product } from "@/constants/products";
import { SAMPLE_ORDERS } from "@/constants/orders";
import { postage, type State } from "@/constants/states";
import { cents } from "@/lib/measure";
import type { Doc } from "@/lib/design/types";
import { clearAll, readAll, readOne, write, type Change, type Table } from "./db";
import { fileOf, type BasketLine, type Design, type NewFile, type Order, type OrderLine, type Status, type StoredFile } from "./types";

export const NAME_LIMIT = 20;
export const DEFAULT_NAME = "Kedai Wau";

export interface Shop
{
    ready: boolean; // 已经读完浏览器里的资料
    trouble: null | "memory" | "full"; // 浏览器不肯存，或者空间满了
    name: string; // 店名，可以是空的
    products: Product[];
    categories: Category[];
    designs: Design[];
    basket: BasketLine[];
    orders: Order[];
    person: string; // 账单上的名字
    state: State; // 送到哪一州
    fresh: string | null; // 这次打开网站以后刚下的单
}

type Kept<T> = (T & { made?: number }) | { id: string; gone: true };
type Setting = { key: string; value: unknown };

// 所有人一开始看到的样子。服务端也用这一份
const START: Shop = {
    ready: false,
    trouble: null,
    name: DEFAULT_NAME,
    products: PRODUCTS,
    categories: CATEGORIES,
    designs: [],
    basket: [],
    orders: SAMPLE_ORDERS,
    person: "",
    state: "01",
    fresh: null,
};

let shop = START;
let loading: Promise<void> | null = null;
let channel: BroadcastChannel | null = null;
const listeners = new Set<() => void>();

function set(change: Partial<Shop>)
{
    shop = { ...shop, ...change };
    listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) =>
{
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

export function useShop<T>(pick: (shop: Shop) => T): T
{
    return useSyncExternalStore(subscribe, () => pick(shop), () => pick(START));
}

export const getShop = () => shop;

export function makeId()
{
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    return Array.from(bytes, (byte) => (byte % 36).toString(36)).join("") + Date.now().toString(36);
}

// 预设在前，按原来的顺序；改过的盖上去，删掉的拿走；新加的排后面
function merge<T extends { id: string }>(preset: T[], kept: Kept<T>[])
{
    const byId = new Map(kept.map((item) => [item.id, item]));
    const known = new Set(preset.map((item) => item.id));
    const added = kept.filter((item): item is T & { made?: number } => !known.has(item.id) && !("gone" in item));
    added.sort((a, b) => (a.made ?? 0) - (b.made ?? 0));
    return [...preset.map((item) => byId.get(item.id) ?? item).filter((item): item is T => !("gone" in item)), ...added];
}

const READERS: { [K in Table]?: () => Promise<Partial<Shop>> } = {
    settings: async () =>
    {
        const kept = Object.fromEntries((await readAll<Setting>("settings")).map(({ key, value }) => [key, value]));
        return { name: (kept.name as string) ?? START.name, person: (kept.person as string) ?? "", state: (kept.state as State) ?? START.state };
    },
    products: async () => ({ products: merge(PRODUCTS, await readAll<Kept<Product>>("products")) }),
    categories: async () => ({ categories: merge(CATEGORIES, await readAll<Kept<Category>>("categories")) }),
    designs: async () => ({ designs: (await readAll<Design>("designs")).sort((a, b) => b.changed - a.changed) }),
    basket: async () => ({ basket: (await readAll<BasketLine>("basket")).sort((a, b) => a.made - b.made) }),
    orders: async () =>
    {
        const kept = await readAll<Order>("orders");
        const samples = SAMPLE_ORDERS.filter((order) => !kept.some(({ no }) => no === order.no));
        return { orders: [...samples, ...kept].sort((a, b) => a.no.localeCompare(b.no)) };
    },
};

async function read(tables: Table[])
{
    const parts = await Promise.all(tables.map((table) => READERS[table]?.() ?? {}));
    return Object.assign({}, ...parts) as Partial<Shop>;
}

// 浏览器整个不能存时，关掉提示以后就不再说；空间满了则每次都要说
let told = false;
const noKeeping = () => (told ? null : "memory");

// 页面打开后读一次；别的标签页改了东西就只重读那几张表
export function loadShop()
{
    loading ??= read(Object.keys(READERS) as Table[])
        .then((kept) => set({ ...kept, ready: true }))
        .catch(() => set({ ready: true, trouble: noKeeping() }));
    if (!channel && typeof BroadcastChannel !== "undefined")
    {
        try
        {
            channel = new BroadcastChannel("printing-shop-demo");
            channel.onmessage = ({ data }: MessageEvent<Table[]>) => { read(data).then(set, () => {}); };
        } catch { channel = null; }
    }
    return loading;
}

// 通知失败不影响已经完成的本地保存。
function notifyTabs(tables: string[])
{
    try { channel?.postMessage(tables); }
    catch { channel = null; }
}

// 先改画面，再写进浏览器。写不进去时画面照样能用，只提醒一声
async function save(change: Partial<Shop>, changes: Change[])
{
    set(change);
    try
    {
        await loading;
        await write(changes);
        notifyTabs([...new Set(changes.map(({ table }) => table))]);
        if (shop.trouble === "full") set({ trouble: null });
        return true;
    }
    catch (error)
    {
        set({ trouble: (error as Error | null)?.name === "QuotaExceededError" ? "full" : noKeeping() });
        return false;
    }
}

export function closeTrouble()
{
    told ||= shop.trouble === "memory";
    set({ trouble: null });
}

const setting = (key: string, value: unknown): Change => ({ table: "settings", put: { key, value } });

export const setName = (name: string) =>
{
    const value = [...name].slice(0, NAME_LIMIT).join("");
    return save({ name: value }, [setting("name", value)]);
};
export const setPerson = (person: string) => save({ person }, [setting("person", person)]);
export const setState = (state: State) => save({ state }, [setting("state", state)]);

// 产品换了图或删掉以后，旧的那张没有别处用到就一起清掉。订单里的快照还要用
function dropPicture(picture: string, products: Product[]): Change[]
{
    const file = fileOf(picture);
    if (!file || [...products, ...shop.orders.flatMap(({ lines }) => lines)].some((item) => item.picture === picture)) return [];
    memoryFiles.delete(file);
    return [{ table: "files", remove: file }];
}

// 新上传的图跟着产品一起写进去，要么都在，要么都不在
export function saveProduct(product: Product)
{
    const old = shop.products.find(({ id }) => id === product.id);
    const kept = old ? product : { ...product, made: Date.now() };
    const products = old ? shop.products.map((item) => (item.id === product.id ? kept : item)) : [...shop.products, kept];
    const changes: Change[] = [{ table: "products", put: kept }];
    const picture = old?.picture !== product.picture && memoryFiles.get(fileOf(product.picture) ?? "");
    if (picture) changes.push({ table: "files", put: picture });
    if (old) changes.push(...dropPicture(old.picture, products));
    // 一包几件改了，购物篮里还是原来那么多件
    const basket = shop.basket.map((line) => (old && line.product === old.id && old.per !== product.per ? { ...line, packs: Math.ceil(line.packs * old.per / product.per) } : line));
    changes.push(...basket.filter((line) => !shop.basket.includes(line)).map((line): Change => ({ table: "basket", put: line })));
    return save({ products, basket }, changes);
}

export function deleteProduct(id: string)
{
    const preset = PRODUCTS.some((product) => product.id === id), old = shop.products.find((product) => product.id === id);
    const products = shop.products.filter((product) => product !== old);
    return save(
        { products },
        [preset ? { table: "products", put: { id, gone: true } } : { table: "products", remove: id }, ...dropPicture(old?.picture ?? "", products)]
    );
}

export function addCategory(name: string)
{
    const category: Category = { id: makeId(), name: { en: name, ms: name, zh: name } };
    save({ categories: [...shop.categories, category] }, [{ table: "categories", put: { ...category, made: Date.now() } }]);
    return category;
}

export function deleteCategory(id: string)
{
    const preset = CATEGORIES.some((category) => category.id === id);
    return save(
        { categories: shop.categories.filter((category) => category.id !== id) },
        [preset ? { table: "categories", put: { id, gone: true } } : { table: "categories", remove: id }]
    );
}

export function saveDesign(design: Design)
{
    return save(
        { designs: [design, ...shop.designs.filter(({ id }) => id !== design.id)] },
        [{ table: "designs", put: design }]
    );
}

export function deleteDesign(id: string)
{
    const basket = shop.basket.filter((line) => line.design === id).map((line) => ({ ...line, design: undefined }));
    return save(
        { designs: shop.designs.filter((design) => design.id !== id), basket: shop.basket.map((line) => basket.find((item) => item.id === line.id) ?? line) },
        [{ table: "designs", remove: id }, ...basket.map((line): Change => ({ table: "basket", put: line }))]
    );
}

// 存不进浏览器时，至少这次打开的页面里还用得到
const memoryFiles = new Map<string, StoredFile>();

// 先只放在这一页里。产品图要等卖家按了保存才写进浏览器
export function holdFile(file: NewFile)
{
    const stored: StoredFile = { ...file, id: makeId(), made: Date.now() };
    memoryFiles.set(stored.id, stored);
    return stored;
}

export async function saveFile(file: NewFile)
{
    const stored = holdFile(file);
    await save({}, [{ table: "files", put: stored }]);
    return stored;
}

export async function readFile(id: string)
{
    const file = memoryFiles.get(id) ?? await readOne<StoredFile>("files", id).catch(() => undefined);
    if (file) memoryFiles.set(id, file);
    return file;
}

// 编辑器里“我的文件”
export const readFiles = async () =>
    (await readAll<StoredFile>("files").catch(() => [...memoryFiles.values()])).filter(({ use }) => use !== "shop");

export function deleteFile(id: string)
{
    memoryFiles.delete(id);
    return save({}, [{ table: "files", remove: id }]);
}

// 同一个设计再放一次，就是改数量，不会多出一行
export function addToBasket(line: Pick<BasketLine, "product" | "design" | "packs">)
{
    const same = shop.basket.find((item) => item.product === line.product && item.design === line.design);
    const added: BasketLine = same ? { ...same, packs: line.packs } : { ...line, id: makeId(), made: Date.now() };
    const basket = same ? shop.basket.map((item) => (item.id === same.id ? added : item)) : [...shop.basket, added];
    return save({ basket }, [{ table: "basket", put: added }]);
}

export function setPacks(id: string, packs: number)
{
    const line = shop.basket.find((item) => item.id === id);
    if (!line || line.packs === packs) return;
    const changed = { ...line, packs };
    return save({ basket: shop.basket.map((item) => (item.id === id ? changed : item)) }, [{ table: "basket", put: changed }]);
}

export const removeLine = (id: string) =>
    save({ basket: shop.basket.filter((line) => line.id !== id) }, [{ table: "basket", remove: id }]);

export const putBack = (line: BasketLine) =>
    save({ basket: [...shop.basket.filter(({ id }) => id !== line.id), line].sort((a, b) => a.made - b.made) }, [{ table: "basket", put: line }]);

// 购物篮的账。下架或删掉的产品不算；卖家把最少数量调高了，就按新的算
export function reckon({ basket, products, designs, state }: Pick<Shop, "basket" | "products" | "designs" | "state">)
{
    const lines = basket.map((line) =>
    {
        const product = products.find(({ id }) => id === line.product);
        const packs = Math.max(line.packs, product?.least ?? 1), counts = !!product?.shown;
        return { line, product, design: designs.find(({ id }) => id === line.design), packs, counts, amount: counts ? cents(product.price * packs) : 0 };
    });
    const goods = cents(lines.reduce((sum, { amount }) => sum + amount, 0));
    const post = lines.some(({ counts }) => counts) ? postage(state) : 0;
    return { lines, goods, postage: post, total: cents(goods + post) };
}

export async function placeOrder(person: string)
{
    const { lines, goods, postage: post, total } = reckon(shop);
    const bought = lines.filter(({ counts }) => counts);
    if (!bought.length) return null;
    const last = Math.max(...shop.orders.map(({ no }) => Number(no.slice(3))));
    const order: Order = {
        no: `BS-${String(last + 1).padStart(4, "0")}`,
        date: new Date().toISOString(),
        person,
        state: shop.state,
        postage: post,
        goods,
        total,
        status: "received",
        lines: bought.map(({ line, product, design, packs, amount }) => ({
            id: line.id,
            product: line.product,
            name: product!.name,
            design: design?.id,
            title: design?.title ?? "",
            picture: product!.picture,
            price: product!.price,
            per: product!.per,
            pack: product!.pack,
            piece: product!.piece,
            packs,
            amount,
            doc: design && structuredClone(design.doc) as Doc,
            preview: design?.preview,
        })),
    };
    await save(
        { orders: [...shop.orders, order], basket: shop.basket.filter((line) => !bought.some((item) => item.line.id === line.id)), person, fresh: order.no },
        [{ table: "orders", put: order }, setting("person", person), ...bought.map(({ line }): Change => ({ table: "basket", remove: line.id }))]
    );
    return order;
}

// 从账单再打开设计。设计已经删掉的话，照订单里那一份放回来
export async function reopen({ design, product, title, doc, preview }: OrderLine)
{
    if (!doc || shop.designs.some(({ id }) => id === design)) return design;
    const id = design ?? makeId(), now = Date.now();
    await saveDesign({ id, product, title, doc, preview, made: now, changed: now });
    return id;
}

export function setStatus(no: string, status: Status)
{
    const order = shop.orders.find((item) => item.no === no);
    if (!order || order.status === status) return;
    const changed = { ...order, status };
    return save({ orders: shop.orders.map((item) => (item.no === no ? changed : item)) }, [{ table: "orders", put: changed }]);
}

export async function resetShop()
{
    memoryFiles.clear();
    set({ ...START, ready: true, trouble: shop.trouble });
    try
    {
        await clearAll();
        notifyTabs(Object.keys(READERS));
    }
    catch
    {
        set({ trouble: noKeeping() });
    }
}
