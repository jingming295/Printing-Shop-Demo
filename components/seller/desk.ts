"use client";

import { useSyncExternalStore } from "react";
import { PRODUCTS, type Product } from "@/constants/products";
import { LANGS, type Words } from "@/lib/lang";
import { getShop, makeId, saveProduct } from "@/lib/store/shop";

export const NEW = "new"; // 还没保存的新产品，网址里也这样写

// 改了还没保存的产品，一次只有一个。去别的页再回来还在，重新打开网页才没有
interface Draft
{
    base: Product; // 店里已经有的产品，以店里现在的样子为准；新产品从这里开始
    changes: Partial<Product>;
}

interface Desk
{
    draft: Draft | null;
    needName: boolean; // 按了保存，可是一种语言的名称都没写
    done: string | null; // 刚刚保存好的那一个
    leaving: { open: boolean; product: Product; answer: (go: boolean) => void } | null; // 没保存就要走，问一次
    said: string; // 念给读屏软件听的
}

const FRESH: Product = {
    id: NEW, slug: "", name: { en: "", ms: "", zh: "" }, category: "", tone: "celadon", picture: "cards",
    price: 10, per: 1, pack: "single", piece: "card", least: 1, width: 148, height: 210, paper: PRODUCTS[1].paper, days: [2, 3], shown: true,
};

let desk: Desk = { draft: null, needName: false, done: null, leaving: null, said: "" };
const START = desk;
const listeners = new Set<() => void>();

function set(change: Partial<Desk>)
{
    desk = { ...desk, ...change };
    listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) =>
{
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

export const useDesk = () => useSyncExternalStore(subscribe, () => desk, () => START);

export const say = (said: string) => set({ said });

// 产品可能在另一个标签页删掉了，那就没有东西要保存
export const isDirty = ({ draft } = desk) => !!draft && Object.keys(draft.changes).length > 0 && !!savedProduct(draft.base.id);

// 现在存着的样子
export function savedProduct(id: string): Product | undefined
{
    if (id !== NEW) return getShop().products.find((product) => product.id === id);
    return desk.draft?.base.id === NEW ? desk.draft.base : { ...FRESH, category: getShop().categories[0]?.id ?? "" };
}

export const startNew = (category: string) => set({ draft: { base: { ...FRESH, category }, changes: {} }, needName: false, done: null });

export const dropDraft = () => set({ draft: null, needName: false });

// 改回原样的那一栏不算改动
export function change(id: string, part: Partial<Product>)
{
    const base = savedProduct(id);
    if (!base) return;
    const all = { ...desk.draft?.base.id === id && desk.draft.changes, ...part };
    const changes = Object.fromEntries(Object.entries(all).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(base[key as keyof Product])));
    set({ draft: { base, changes }, needName: false, done: null });
}

// 品类删掉了：原来有品类的产品留在原处，新产品改放到 to
export function leaveCategory(from: string, to: string)
{
    if (!desk.draft) return;
    const { base, changes: { category, ...changes } } = desk.draft;
    if ((category ?? base.category) === from) set({ draft: { base: base.category === from ? { ...base, category: to } : base, changes } });
}

// 没写的语言，用写了的那一种
function fullName(name: Words)
{
    const any = LANGS.map((lang) => name[lang].trim()).find(Boolean);
    return any && Object.fromEntries(LANGS.map((lang) => [lang, name[lang].trim() || any])) as Words;
}

// 返回产品的 id；没有名称就存不了。画面马上跟着变，写进浏览器的事在后面做
export function saveDraft()
{
    const { draft } = desk, base = draft && savedProduct(draft.base.id);
    if (!base) return null;
    const product = { ...base, ...draft.changes }, name = fullName(product.name);
    if (!name)
    {
        set({ needName: true });
        return null;
    }
    const id = product.id === NEW ? makeId() : product.id;
    set({ draft: null, needName: false, done: id });
    saveProduct({ ...product, id, slug: product.slug || id, name }).then((kept) => { if (!kept && desk.done === id) set({ done: null }); });
    return id;
}

// 可以走就是 true。有改动没保存，先问
export function leave()
{
    if (!isDirty())
    {
        if (desk.draft) dropDraft();
        return Promise.resolve(true);
    }
    const { base, changes } = desk.draft!;
    return new Promise<boolean>((answer) => set({ leaving: { open: true, product: { ...base, ...changes }, answer } }));
}

export function answer(go: boolean)
{
    if (!desk.leaving?.open) return;
    const { leaving } = desk;
    set({ leaving: { ...leaving, open: false } });
    leaving.answer(go);
}
