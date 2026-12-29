"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { makeDoc, templateOf } from "@/constants/templates";
import type { Product } from "@/constants/products";
import type { Lang } from "@/lib/lang";
import { makeId, saveDesign } from "@/lib/store/shop";
import type { Design } from "@/lib/store/types";
import { boxOf, cover, keepTop, middleOf, rotate, unite, type Point } from "./geometry";
import { scaleItem, type NewItem } from "./make";
import { paintSmall } from "./paint";
import type { SnapLine } from "./snap";
import type { Doc, Item, Page, TextItem } from "./types";

export const TOOLS = ["templates", "text", "photos", "stickers", "shapes", "code", "background", "files"] as const;
export type Tool = (typeof TOOLS)[number];
// 手机上从下面拉出来的，比电脑多几个
export type Drawer = Tool | "object" | "layers" | "check" | "more";

export interface View
{
    zoom: number; // 一毫米几个像素
    x: number; // 成品左上角在画面的哪里
    y: number;
}

export interface EditorState
{
    doc: Doc;
    title: string;
    id: string | null; // 存过以后才有
    saving: "new" | "waiting" | "saved" | "failed";
    page: number;
    picked: string[];
    highlighted: string | null; // 图层列表里指着的对象，不改变选择
    typing: string | null; // 正在画面上打字的那个
    cropping: string | null;
    drawer: Drawer | null;
    dialog: "preview" | "download" | null;
    view: View;
    fitted: boolean; // 跟着窗口大小自动缩放
    stage: { width: number; height: number; pad: [top: number, right: number, bottom: number, left: number] };
    guides: boolean;
    snapping: boolean;
    grab: boolean; // 按着空格，抓着纸走
    lines: SnapLine[];
    canUndo: boolean;
    canRedo: boolean;
}

interface Step
{
    doc: Doc;
    page: number;
}

export type Order = "front" | "back" | "up" | "down";
export type Side = "left" | "center" | "right" | "top" | "middle" | "bottom";

const STEPS = 100;
const PAUSE = 800; // 停这么久，下一次改动才另外算一步
export const REAL = 96 / 25.4; // 100% 是屏幕上的实际大小

const bright = (color: string) =>
{
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
    return r * 0.299 + g * 0.587 + b * 0.114;
};

// 在这个底色上看得清的字
export const inkOn = (ground: string) => (bright(ground) > 140 ? "#1E1C1A" : "#F6F0E4");

interface Start
{
    product: Product;
    lang: Lang;
    shopName: string;
    blank: string; // 白纸开始时叫什么
    template?: string | null;
    design?: Design;
}

// 一份打开的设计。画面上的每个部分只听自己关心的那一小块
export class EditorStore
{
    readonly product: Product;
    state: EditorState;

    private readonly lang: Lang;
    readonly shopName: string;
    private readonly blank: string;
    private readonly listeners = new Set<() => void>();
    private past: Step[] = [];
    private future: Step[] = [];
    private last = { tag: "", time: 0 };
    private made: number;
    private preview?: string;
    private timer = 0;

    constructor({ product, lang, shopName, blank, template, design }: Start)
    {
        this.product = product;
        this.lang = lang;
        this.shopName = shopName;
        this.blank = blank;
        this.made = design?.made ?? Date.now();
        this.preview = design?.preview;
        const doc = design?.doc ?? makeDoc(product, template, shopName);
        this.state = {
            doc,
            title: design?.title ?? this.titleOf(doc.template),
            id: design?.id ?? null,
            saving: design ? "saved" : "new",
            page: 0,
            picked: [],
            highlighted: null,
            typing: null,
            cropping: null,
            drawer: null,
            dialog: null,
            view: { zoom: 1, x: 0, y: 0 },
            fitted: true,
            stage: { width: 0, height: 0, pad: [0, 0, 0, 0] },
            guides: true,
            snapping: true,
            grab: false,
            lines: [],
            canUndo: false,
            canRedo: false,
        };
    }

    subscribe = (listener: () => void) =>
    {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    };

    set(change: Partial<EditorState>)
    {
        this.state = { ...this.state, ...change };
        this.listeners.forEach((listener) => listener());
    }

    private titleOf = (template: string | undefined) => templateOf(this.product, template)?.name[this.lang] ?? this.blank;

    get page() { return this.state.doc.pages[this.state.page]; }
    get items() { return this.page.items; }
    get picked() { return this.items.filter(({ id }) => this.state.picked.includes(id)); }

    // ---- 改动、撤销

    // 标签一样、又接得很近的改动算同一步；# 开头的是一次拖动，不管多久都算一步
    change(make: (doc: Doc) => Doc, tag = "", also: Partial<EditorState> = {})
    {
        const { doc, page } = this.state, next = make(doc);
        if (next === doc)
        {
            if (Object.keys(also).length) this.set(also);
            return;
        }
        const now = Date.now();
        const same = tag !== "" && tag === this.last.tag && (tag.startsWith("#") || now - this.last.time < PAUSE);
        if (!same) this.past = [...this.past.slice(1 - STEPS), { doc, page }];
        this.last = { tag, time: now };
        this.future = [];
        this.set({ ...also, doc: next, canUndo: true, canRedo: false });
        this.saveLater();
    }

    // 接下来的改动另外算一步
    settle = () => { this.last = { tag: "", time: 0 }; };

    private travel(from: "past" | "future", to: "past" | "future")
    {
        const step = this[from].at(-1);
        if (!step) return;
        const { doc, page, picked } = this.state;
        this[from] = this[from].slice(0, -1);
        this[to] = [...this[to], { doc, page }];
        this.settle();
        // 回到改动发生的那一面
        const at = step.page, kept = picked.filter((id) => step.doc.pages[at].items.some((item) => item.id === id));
        this.set({
            doc: step.doc, page: at, picked: kept, lines: [], cropping: null,
            typing: kept.includes(this.state.typing ?? "") ? this.state.typing : null,
            canUndo: this.past.length > 0, canRedo: this.future.length > 0,
        });
        this.saveLater();
    }

    undo = () => this.travel("past", "future");
    redo = () => this.travel("future", "past");

    changePage(make: (page: Page) => Page, tag?: string, also?: Partial<EditorState>)
    {
        const at = this.state.page;
        this.change((doc) =>
        {
            const page = make(doc.pages[at]);
            return page === doc.pages[at] ? doc : { ...doc, pages: doc.pages.map((item, i) => (i === at ? page : item)) };
        }, tag, also);
    }

    changeItems(ids: string[], make: (item: Item) => Item, tag?: string, also?: Partial<EditorState>)
    {
        this.changePage((page) =>
        {
            let touched = false;
            const items = page.items.map((item) =>
            {
                const next = ids.includes(item.id) ? make(item) : item;
                if (next !== item) touched = true;
                return next;
            });
            return touched ? { ...page, items } : page;
        }, tag, also);
    }

    // 改选中的对象。文字变高时，上边不动
    patch(change: Partial<Item>, tag?: string, ids = this.state.picked)
    {
        this.changeItems(ids, (item) =>
        {
            const next = { ...item, ...change } as Item;
            return item.kind === "text" ? keepTop(item, next) : next;
        }, tag && `${tag} ${ids.join()}`);
    }

    // ---- 选中

    // 组合里选一个，整组都选上
    private whole(ids: string[])
    {
        const groups = new Set(this.items.filter(({ id }) => ids.includes(id)).map(({ group }) => group).filter(Boolean));
        return this.items.filter(({ id, group }) => ids.includes(id) || (group && groups.has(group))).map(({ id }) => id);
    }

    pick(ids: string[], { alone = false, add = false } = {})
    {
        const chosen = alone ? ids : this.whole(ids), { picked } = this.state;
        this.settle();
        const next = !add ? chosen : chosen.every((id) => picked.includes(id)) ? picked.filter((id) => !chosen.includes(id)) : [...new Set([...picked, ...chosen])];
        this.set({ picked: next, typing: null, cropping: null, lines: [] });
    }

    pickAll = () => this.pick(this.items.filter(({ hidden, locked }) => !hidden && !locked).map(({ id }) => id));

    clear = () => this.set({ picked: [], typing: null, cropping: null, lines: [] });

    // ---- 放上去、拿掉、排次序

    // 新对象的位置从正中间算起；同一个地方已经有东西就错开一点
    put(items: NewItem[], { at, tag }: { at?: Point; tag?: string } = {})
    {
        const { doc, page } = this.state, step = Math.min(doc.width, doc.height) * 0.04;
        let [x, y] = at ?? this.middle();
        while (!at && this.items.some((item) => Math.abs(item.x - x - items[0].x) < step / 4 && Math.abs(item.y - y - items[0].y) < step / 4))
        {
            x += step;
            y += step;
            if (x > doc.width || y > doc.height) break;
        }
        const group = items.length > 1 ? makeId() : undefined;
        const made = items.map((item) => ({ ...item, id: makeId(), x: item.x + x, y: item.y + y, ...(group && { group }) }) as Item);
        this.change(
            (old) => ({ ...old, pages: old.pages.map((side, i) => (i === page ? { ...side, items: [...side.items, ...made] } : side)) }),
            tag,
            { picked: made.map(({ id }) => id), typing: null, cropping: null }
        );
        return made;
    }

    // 画面上看得到的那一块纸，正中间在哪里
    private middle(): Point
    {
        const { doc, view, stage } = this.state;
        const see = (start: number, size: number, room: number) =>
        {
            const [from, to] = [Math.max(0, -start / view.zoom), Math.min(size, (room - start) / view.zoom)];
            return to - from > size * 0.2 ? (from + to) / 2 : size / 2;
        };
        return [see(view.x, doc.width, stage.width), see(view.y, doc.height, stage.height)];
    }

    remove = (ids = this.state.picked) =>
    {
        const gone = this.items.filter(({ id, locked }) => ids.includes(id) && !locked).map(({ id }) => id);
        if (!gone.length) return;
        this.changePage(
            (page) => ({ ...page, items: page.items.filter(({ id }) => !gone.includes(id)) }),
            "",
            { picked: this.state.picked.filter((id) => !gone.includes(id)), typing: null, cropping: null }
        );
    };

    duplicate = () => this.paste(this.picked);

    paste(items: Item[])
    {
        if (!items.length) return;
        const { doc } = this.state, step = Math.min(doc.width, doc.height) * 0.04;
        const groups = new Map<string, string>(), known = this.items;
        const again = (group: string) => groups.get(group) ?? groups.set(group, makeId()).get(group)!;
        // 从别的设计贴过来的可能大小差很多，也可能落在纸外面
        const here = items.every(({ id }) => doc.pages.some((page) => page.items.some((item) => item.id === id)));
        const box = unite(items.map(boxOf)), room = doc.bleed * 2;
        const k = here ? 1 : Math.min(1, (doc.width + room) / (box.right - box.left), (doc.height + room) / (box.bottom - box.top));
        const outside = box.left > doc.width || box.top > doc.height || k < 1;
        const [cx, cy] = middleOf(box), taken = known.some((item) => items.some((one) => Math.hypot(item.x - one.x, item.y - one.y) < step / 4));
        const [dx, dy] = outside ? [doc.width / 2 - cx * k, doc.height / 2 - cy * k] : taken ? [step, step] : [0, 0];
        const made = items.map((item) =>
        {
            // 复制出来的不算模板里的，换模板时留着
            const copy = scaleItem(item, outside ? k : 1, dx, dy);
            return { ...copy, id: makeId(), set: undefined, locked: undefined, ...(item.group && { group: again(item.group) }) } as Item;
        });
        this.changePage((page) => ({ ...page, items: [...page.items, ...made] }), "", { picked: made.map(({ id }) => id), typing: null, cropping: null });
    }

    order(to: Order, ids = this.state.picked)
    {
        this.changePage((page) =>
        {
            const { items } = page, chosen = items.filter(({ id }) => ids.includes(id)), rest = items.filter(({ id }) => !ids.includes(id));
            if (!chosen.length || !rest.length) return page;
            let next: Item[];
            if (to === "front") next = [...rest, ...chosen];
            else if (to === "back") next = [...chosen, ...rest];
            else
            {
                // 越过紧挨着的那一个
                const edge = to === "up" ? items.indexOf(chosen.at(-1)!) + 1 : items.indexOf(chosen[0]) - 1;
                const passed = to === "up" ? items.slice(edge).find((item) => !ids.includes(item.id)) : items.slice(0, edge + 1).findLast((item) => !ids.includes(item.id));
                const at = passed ? rest.indexOf(passed) + (to === "up" ? 1 : 0) : to === "up" ? rest.length : 0;
                next = [...rest.slice(0, at), ...chosen, ...rest.slice(at)];
            }
            return next.every((item, i) => item === items[i]) ? page : { ...page, items: next };
        });
    }

    // 图层面板里拖到别的位置
    moveTo(id: string, index: number, tag?: string)
    {
        this.changePage((page) =>
        {
            const item = page.items.find((one) => one.id === id);
            if (!item || page.items.indexOf(item) === index) return page;
            const rest = page.items.filter((one) => one !== item);
            return { ...page, items: [...rest.slice(0, index), item, ...rest.slice(index)] };
        }, tag);
    }

    group = () =>
    {
        const { picked } = this.state;
        if (picked.length < 2) return;
        const group = makeId();
        this.changeItems(picked, (item) => ({ ...item, group }));
    };

    ungroup = () => this.changeItems(this.state.picked, (item) => (item.group ? { ...item, group: undefined } : item));

    // 只选一个就对齐纸，选几个就互相对齐。放得进安全线里的东西，靠边时停在安全线上
    align(side: Side)
    {
        const picked = this.picked.filter(({ locked }) => !locked), { width, height, safe } = this.state.doc;
        if (!picked.length) return;
        const groups = new Set(picked.map(({ id, group }) => group ?? id)), all = unite(picked.map(boxOf));
        const fits = all.right - all.left <= width - safe * 2 && all.bottom - all.top <= height - safe * 2;
        const edge = fits ? safe : 0;
        const to = groups.size > 1 ? all : { left: edge, top: edge, right: width - edge, bottom: height - edge };
        const boxes = new Map([...groups].map((key) => [key, unite(picked.filter(({ id, group }) => (group ?? id) === key).map(boxOf))]));
        this.changeItems(picked.map(({ id }) => id), (item) =>
        {
            const box = boxes.get(item.group ?? item.id)!, [x, y] = middleOf(box), [toX, toY] = middleOf(to);
            const [dx, dy] = {
                left: [to.left - box.left, 0], center: [toX - x, 0], right: [to.right - box.right, 0],
                top: [0, to.top - box.top], middle: [0, toY - y], bottom: [0, to.bottom - box.bottom],
            }[side];
            return Math.abs(dx) + Math.abs(dy) < 0.001 ? item : { ...item, x: item.x + dx, y: item.y + dy };
        });
    }

    nudge(dx: number, dy: number)
    {
        const ids = this.picked.filter(({ locked }) => !locked).map(({ id }) => id);
        this.changeItems(ids, (item) => ({ ...item, x: item.x + dx, y: item.y + dy }), `nudge ${ids.join()}`);
    }

    // 几个一起转，绕着整体的正中间
    turnTo(turn: number, tag?: string)
    {
        const picked = this.picked.filter(({ locked }) => !locked);
        if (!picked.length) return;
        const by = turn - picked[0].turn, [cx, cy] = middleOf(unite(picked.map(boxOf)));
        this.changeItems(picked.map(({ id }) => id), (item) =>
        {
            const [dx, dy] = picked.length > 1 ? rotate([item.x - cx, item.y - cy], by) : [item.x - cx, item.y - cy];
            return { ...item, turn: tidyTurn(item.turn + by), ...(picked.length > 1 && { x: cx + dx, y: cy + dy }) };
        }, tag && `${tag} ${this.state.picked.join()}`);
    }

    // 照片铺满整页，盖过出血，多出来的裁掉，放到最下面
    fillPage(id: string)
    {
        const { doc } = this.state;
        this.changePage((page) =>
        {
            const item = page.items.find((one) => one.id === id);
            return item?.kind === "picture" ? { ...page, items: [{ ...item, ...cover(doc, item) }, ...page.items.filter((one) => one !== item)] } : page;
        }, "", { cropping: null });
    }

    // ---- 纸、模板、名字

    turnPage = (page: number) => this.set({ page, picked: [], typing: null, cropping: null, lines: [] });

    switchTemplate(id: string | null)
    {
        const { doc, title } = this.state;
        const before = makeDoc(this.product, doc.template, this.shopName), after = makeDoc(this.product, id, this.shopName);
        const named = (pages: Page[]) => pages.flatMap(({ items }) => items).filter((item): item is TextItem => item.kind === "text" && !!item.role);
        // 改过的字接到新模板里同样用处的字上；店名一直接过去
        const samples = named(before.pages), changed = new Map<string, string>();
        for (const { role, text } of named(doc.pages))
        {
            if (!changed.has(role!) && (role === "name" || !samples.some((item) => item.role === role && item.text === text))) changed.set(role!, text);
        }
        const pages = after.pages.map((page, i): Page =>
        {
            const items = page.items.map((item) => (item.kind === "text" && item.role && changed.has(item.role) ? { ...item, text: changed.get(item.role)! } : item));
            // 自己加上去的留着，叠在最上面
            return { ...page, items: [...items, ...(doc.pages[i]?.items.filter((item) => !item.set) ?? [])] };
        });
        this.change(() => ({ ...after, pages }), "", {
            title: title === this.titleOf(doc.template) ? this.titleOf(after.template) : title,
            page: Math.min(this.state.page, pages.length - 1), picked: [], typing: null, cropping: null,
        });
    }

    rename(title: string)
    {
        this.set({ title });
        this.saveLater();
    }

    // ---- 画面

    // 纸连同出血刚好放得进窗口
    private best({ width, height, pad: [top, right, bottom, left] }: EditorState["stage"]): View
    {
        const { doc } = this.state, [w, h] = [Math.max(40, width - left - right), Math.max(40, height - top - bottom)];
        const zoom = Math.min(w / (doc.width + doc.bleed * 2), h / (doc.height + doc.bleed * 2));
        return { zoom, x: left + (w - doc.width * zoom) / 2, y: top + (h - doc.height * zoom) / 2 };
    }

    fit = () => this.set({ view: this.best(this.state.stage), fitted: true });

    resize(stage: EditorState["stage"])
    {
        const { fitted, view, stage: old } = this.state;
        const moved = { ...view, x: view.x + (stage.width - old.width) / 2, y: view.y + (stage.height - old.height) / 2 };
        this.set({ stage, view: fitted || !old.width ? this.best(stage) : moved });
    }

    pan(dx: number, dy: number)
    {
        const { view, doc, stage } = this.state, keep = 60;
        // 纸不能整张推到画面外面
        const inside = (at: number, size: number, room: number) => Math.min(room - keep, Math.max(keep - size * view.zoom, at));
        this.set({ view: { ...view, x: inside(view.x + dx, doc.width, stage.width), y: inside(view.y + dy, doc.height, stage.height) }, fitted: false });
    }

    // 放大缩小时，指着的那一点不动
    zoomTo(zoom: number, at?: Point)
    {
        const { view, stage } = this.state, fit = this.best(stage).zoom;
        const next = Math.min(Math.max(8, fit * 14), Math.max(fit / 3, zoom)), k = next / view.zoom;
        const [x, y] = at ?? [stage.width / 2, stage.height / 2];
        this.set({ view: { zoom: next, x: x - (x - view.x) * k, y: y - (y - view.y) * k }, fitted: false });
    }

    // ---- 自动保存

    private saveLater()
    {
        if (this.state.saving !== "waiting") this.set({ saving: "waiting" });
        window.clearTimeout(this.timer);
        this.timer = window.setTimeout(() => { this.save(); }, 500);
    }

    // 离开这一页时还没存的，马上存
    flush = () => (this.state.saving === "waiting" ? this.save() : Promise.resolve(this.state.id));

    async save()
    {
        window.clearTimeout(this.timer);
        const { doc, title } = this.state, id = this.state.id ?? makeId();
        const design = (preview?: string): Design => ({ id, product: this.product.id, title: title.trim() || this.titleOf(doc.template), doc, preview, made: this.made, changed: Date.now() });
        this.set({ id, saving: "waiting" });
        const kept = await saveDesign(design(this.preview));
        // 先存内容，再画小图；画的时候又改了就留给下一次
        this.preview = await paintSmall(doc).catch(() => this.preview);
        if (this.state.doc !== doc || this.state.title !== title) return id;
        const withPreview = await saveDesign(design(this.preview));
        if (this.state.doc === doc && this.state.title === title) this.set({ saving: kept || withPreview ? "saved" : "failed" });
        return id;
    }
}

export const tidyTurn = (turn: number) =>
{
    const value = ((turn % 360) + 540) % 360 - 180;
    return Math.round((value === -180 ? 180 : value) * 100) / 100 || 0;
};

export const EditorContext = createContext<EditorStore | null>(null);

export function useStore()
{
    const store = useContext(EditorContext);
    if (!store) throw new Error("EditorContext is missing");
    return store;
}

export function useEditor<T>(pick: (state: EditorState) => T): T
{
    const store = useStore(), read = () => pick(store.state);
    return useSyncExternalStore(store.subscribe, read, read);
}

export const usePage = () => useEditor(({ doc, page }) => doc.pages[page]);

export function usePicked()
{
    const { items } = usePage(), picked = useEditor((state) => state.picked);
    return useMemo(() => items.filter(({ id }) => picked.includes(id)), [items, picked]);
}
