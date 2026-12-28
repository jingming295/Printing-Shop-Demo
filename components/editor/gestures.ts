"use client";

import { tidyTurn, type EditorStore } from "@/lib/design/editor";
import { boxAround, boxOf, middleOf, rotate, toLocal, toPaper, touches, unite, wholePicture, type Box, type Point } from "@/lib/design/geometry";
import { scaleItem } from "@/lib/design/make";
import { heightOf } from "@/lib/design/marks";
import { edgesOf, linesFor, nearest, type Edges } from "@/lib/design/snap";
import type { Item, PictureItem } from "@/lib/design/types";

// 鼠标和手指在画布上做的事。handle 是拉哪个点：-1 左上，1 右下，0 不动
export type Handle = [x: -1 | 0 | 1, y: -1 | 0 | 1];

interface Hold
{
    move: (point: Point, event: PointerEvent) => void;
    end?: (moved: boolean) => void;
    reach: number; // 拖过这么多像素才算拖动
    still?: () => void; // 没有拖动就放开
}

const SNAP = 6;
const LEAST = 12; // 再小也有这么多像素，不然抓不到

let gestures = 0;

export class Gestures
{
    private hold: Hold | null = null;
    private from: Point = [0, 0];
    private moved = false;
    private readonly fingers = new Map<number, Point>();
    private pinch: { far: number; middle: Point; zoom: number } | null = null;
    private tap = { time: 0, id: "", x: 0, y: 0 };

    constructor(private readonly store: EditorStore, private readonly stage: HTMLElement, private readonly on: { marquee: (box: Box | null) => void; type: (id: string, point: Point) => void }) {}

    private screen({ clientX, clientY }: { clientX: number; clientY: number }): Point
    {
        const { left, top } = this.stage.getBoundingClientRect();
        return [clientX - left, clientY - top];
    }

    paper([x, y]: Point): Point
    {
        const { view } = this.store.state;
        return [(x - view.x) / view.zoom, (y - view.y) / view.zoom];
    }

    // 点到的是哪一个：先看画出来的地方，再看外框
    private hit(event: PointerEvent, point: Point)
    {
        const { items } = this.store;
        const painted = document.elementsFromPoint(event.clientX, event.clientY).map((element) => element.closest("[data-item]")?.getAttribute("data-item")).find(Boolean);
        return items.find(({ id }) => id === painted) ?? items.findLast((item) => !item.hidden && !item.locked && touches(item, point));
    }

    down(event: PointerEvent)
    {
        const { store } = this, at = this.screen(event), point = this.paper(at);
        this.stage.setPointerCapture(event.pointerId);
        this.fingers.set(event.pointerId, at);
        if (this.fingers.size === 2)
        {
            this.cancel();
            const [a, b] = [...this.fingers.values()];
            this.pinch = { far: Math.hypot(a[0] - b[0], a[1] - b[1]), middle: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], zoom: store.state.view.zoom };
            return;
        }
        if (this.fingers.size > 2) return;

        this.from = at;
        this.moved = false;
        const touch = event.pointerType === "touch", reach = touch ? 8 : 3;
        const target = (event.target as Element).closest<HTMLElement | SVGElement>("[data-handle]")?.dataset.handle;
        const { state } = store;

        if (event.button === 1 || state.grab)
        {
            this.hold = { ...this.panning(), reach: 0 };
            return;
        }
        if (event.button !== 0) return;

        if (state.cropping)
        {
            const item = store.items.find(({ id }) => id === state.cropping);
            if (item?.kind === "picture" && (target || touches(item, point)))
            {
                this.hold = { ...(target ? this.cropEdge(item, target.split(" ").map(Number) as Handle) : this.cropMove(item, point)), reach: 0 };
                return;
            }
            store.set({ cropping: null });
        }

        // 点两下：手机上点第一下以后工具条出来，纸会挪一点，第二下可能碰到控制点，所以认第一下点到的那个。
        // 第二下按着拖就照常拖，放开才算
        const quick = event.timeStamp - this.tap.time < 400 && Math.hypot(event.clientX - this.tap.x, event.clientY - this.tap.y) < 12;
        const again = quick ? store.items.find(({ id }) => id === this.tap.id) : undefined;
        const still = again && (() => this.open(again, point));
        this.tap.time = 0;

        if (target === "turn") this.hold = { ...this.turning(), reach: still ? reach : 0, still };
        else if (target) this.hold = { ...this.sizing(target.split(" ").map(Number) as Handle, point), reach: still ? reach : 1, still };
        else if (still) this.hold = { ...this.moving(point), reach, still };
        else
        {
            const hit = this.hit(event, point), { picked } = store;
            this.tap = { time: event.timeStamp, id: hit?.id ?? "", x: event.clientX, y: event.clientY };
            const inside = !event.shiftKey && picked.some((item) => !item.locked && touches(item, point));
            if (event.shiftKey && hit && state.picked.includes(hit.id))
            {
                // Shift 点已经选中的是不要它了；按着拖就只是走直线
                this.hold = { ...this.moving(point), reach, still: () => store.pick([hit.id], { add: true }) };
            }
            else if (inside)
            {
                // 选中的东西就算压在别的下面，也能直接拖；没有拖就换成点到的那个
                this.hold = { ...this.moving(point), reach, still: () => { if (hit && !state.picked.includes(hit.id)) store.pick([hit.id]); } };
            }
            else if (hit)
            {
                store.pick([hit.id], { add: event.shiftKey });
                this.hold = { ...this.moving(point), reach };
            }
            else
            {
                if (!event.shiftKey) store.clear();
                this.hold = { ...(touch ? this.panning() : this.marquee(point)), reach };
            }
        }
    }

    // 点两下：文字开始打字，照片开始裁，组合里单独选一个
    private open(item: Item, point: Point)
    {
        const { store } = this;
        if (item.group && !(store.state.picked.length === 1 && store.state.picked[0] === item.id))
        {
            store.pick([item.id], { alone: true });
            return;
        }
        if (item.locked) return;
        if (item.kind === "text") this.on.type(item.id, point);
        if (item.kind === "picture") store.set({ picked: [item.id], cropping: item.id });
    }

    move(event: PointerEvent)
    {
        if (!this.fingers.has(event.pointerId)) return;
        const at = this.screen(event);
        this.fingers.set(event.pointerId, at);
        if (this.pinch && this.fingers.size === 2)
        {
            const [a, b] = [...this.fingers.values()], middle: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            this.store.pan(middle[0] - this.pinch.middle[0], middle[1] - this.pinch.middle[1]);
            this.store.zoomTo(this.pinch.zoom * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(1, this.pinch.far), middle);
            this.pinch.middle = middle;
            return;
        }
        if (!this.hold) return;
        if (!this.moved && Math.hypot(at[0] - this.from[0], at[1] - this.from[1]) < this.hold.reach) return;
        this.moved = true;
        this.tap.time = 0;
        this.hold.move(this.paper(at), event);
    }

    up(event: PointerEvent)
    {
        this.fingers.delete(event.pointerId);
        if (this.pinch)
        {
            if (!this.fingers.size) this.pinch = null;
            return;
        }
        const { hold, moved } = this;
        this.hold = null;
        if (!hold) return;
        if (!moved) hold.still?.();
        hold.end?.(moved);
        this.store.set({ lines: [] });
    }

    cancel()
    {
        this.hold?.end?.(this.moved);
        this.hold = null;
        this.on.marquee(null);
        this.store.set({ lines: [] });
    }

    get busy() { return !!this.hold && this.moved; }

    wheel(event: WheelEvent)
    {
        event.preventDefault();
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
        const [dx, dy] = [event.deltaX * unit, event.deltaY * unit];
        // 触控板的两指缩放，浏览器也报成 Ctrl + 滚轮
        if (event.ctrlKey || event.metaKey) this.store.zoomTo(this.store.state.view.zoom * Math.exp(-Math.max(-60, Math.min(60, dy)) / 120), this.screen(event));
        else if (event.shiftKey && !dx) this.store.pan(-dy, 0);
        else this.store.pan(-dx, -dy);
    }

    // ---- 每一种拖动

    private panning(): Omit<Hold, "reach">
    {
        let last = this.from;
        return {
            move: (_, event) =>
            {
                const at = this.screen(event);
                this.store.pan(at[0] - last[0], at[1] - last[1]);
                last = at;
            },
        };
    }

    private marquee(from: Point): Omit<Hold, "reach">
    {
        const { store } = this, before = store.state.picked;
        return {
            move: (point) =>
            {
                const box = boxAround([from, point]);
                this.on.marquee(box);
                const inside = store.items.filter((item) =>
                {
                    if (item.hidden || item.locked) return false;
                    const { left, top, right, bottom } = boxOf(item);
                    return left < box.right && right > box.left && top < box.bottom && bottom > box.top;
                });
                const ids = [...new Set([...before, ...inside.map(({ id }) => id)])];
                if (ids.join() !== store.state.picked.join()) store.pick(ids);
            },
            end: () => this.on.marquee(null),
        };
    }

    private edges(moving: Item[]): Edges
    {
        const { store } = this;
        return edgesOf(store.state.doc, store.items.filter((item) => !item.hidden && !moving.includes(item)).map(boxOf));
    }

    private snaps = ({ altKey, ctrlKey, metaKey }: PointerEvent) => this.store.state.snapping && !altKey && !ctrlKey && !metaKey;

    private get reach() { return SNAP / this.store.state.view.zoom; }

    private moving(from: Point): Omit<Hold, "reach">
    {
        const { store } = this, start = store.picked.filter(({ locked }) => !locked);
        if (!start.length) return { move: () => {} };
        const tag = `#${++gestures}`, box = unite(start.map(boxOf)), edges = this.edges(start), ids = start.map(({ id }) => id);
        return {
            move: (point, event) =>
            {
                let [dx, dy] = [point[0] - from[0], point[1] - from[1]];
                if (event.shiftKey) [dx, dy] = Math.abs(dx) > Math.abs(dy) ? [dx, 0] : [0, dy];
                const snap = this.snaps(event);
                if (snap)
                {
                    dx += nearest(edges.x, [box.left + dx, (box.left + box.right) / 2 + dx, box.right + dx], this.reach)?.move ?? 0;
                    dy += nearest(edges.y, [box.top + dy, (box.top + box.bottom) / 2 + dy, box.bottom + dy], this.reach)?.move ?? 0;
                }
                store.changeItems(ids, (item) =>
                {
                    const { x, y } = start.find(({ id }) => id === item.id)!;
                    return { ...item, x: x + dx, y: y + dy };
                }, tag, { lines: snap ? linesFor(edges, { left: box.left + dx, right: box.right + dx, top: box.top + dy, bottom: box.bottom + dy }) : [] });
            },
        };
    }

    private turning(): Omit<Hold, "reach">
    {
        const { store } = this, start = store.picked.filter(({ locked }) => !locked), tag = `#${++gestures}`;
        const [cx, cy] = start.length > 1 ? middleOf(unite(start.map(boxOf))) : [start[0].x, start[0].y];
        const angle = ([x, y]: Point) => Math.atan2(y - cy, x - cx) * 180 / Math.PI, first = angle(this.paper(this.from));
        return {
            move: (point, event) =>
            {
                let turn = tidyTurn(start[0].turn + angle(point) - first);
                if (event.shiftKey) turn = Math.round(turn / 15) * 15;
                else if (this.snaps(event) && Math.abs(turn - Math.round(turn / 45) * 45) < 3) turn = Math.round(turn / 45) * 45;
                const by = turn - start[0].turn;
                store.changeItems(start.map(({ id }) => id), (item) =>
                {
                    const old = start.find(({ id }) => id === item.id)!, [dx, dy] = rotate([old.x - cx, old.y - cy], by);
                    return { ...item, turn: tidyTurn(Math.round((old.turn + by) * 10) / 10), x: cx + dx, y: cy + dy };
                }, tag);
            },
        };
    }

    private sizing(handle: Handle, from: Point): Omit<Hold, "reach">
    {
        const { store } = this, start = store.picked.filter(({ locked }) => !locked);
        if (start.length !== 1) return this.sizingAll(handle, start);
        const [item] = start;
        if (item.kind === "shape" && item.shape === "line") return this.stretching(item, handle);

        const tag = `#${++gestures}`, [hx, hy] = handle, height = heightOf(item), edges = this.edges(start);
        const anchor = toPaper(item, [-hx * item.width / 2, -hy * height / 2]), least = LEAST / store.state.view.zoom;
        const grab = toPaper(item, [hx * item.width / 2, hy * height / 2]), offset: Point = [grab[0] - from[0], grab[1] - from[1]];
        const corner = hx !== 0 && hy !== 0, straight = item.turn % 90 === 0;
        return {
            move: (point, event) =>
            {
                const at: Point = [point[0] + offset[0], point[1] + offset[1]], snap = this.snaps(event) && straight;
                const free = corner && event.shiftKey && item.kind === "shape";
                if (snap && (!corner || free))
                {
                    const [mx, my] = rotate([hx, hy], item.turn).map((value) => Math.round(value));
                    if (mx) at[0] += nearest(edges.x, [at[0]], this.reach)?.move ?? 0;
                    if (my) at[1] += nearest(edges.y, [at[1]], this.reach)?.move ?? 0;
                }
                const [vx, vy] = rotate([at[0] - anchor[0], at[1] - anchor[1]], -item.turn);
                let next: Item;
                if (corner && !free)
                {
                    // 四个角一律不变形
                    let k = Math.max((vx * hx * item.width + vy * hy * height) / (item.width ** 2 + height ** 2), least / Math.min(item.width, height), 0.02);
                    if (snap)
                    {
                        const end = (value: number) => toPaper({ x: anchor[0], y: anchor[1], turn: item.turn }, [hx * item.width * value, hy * height * value]);
                        const [ex, ey] = end(k), across = nearest(edges.x, [ex], this.reach), down = nearest(edges.y, [ey], this.reach);
                        if (across && Math.abs(ex - anchor[0]) > 1e-6) k *= (across.at - anchor[0]) / (ex - anchor[0]);
                        else if (down && Math.abs(ey - anchor[1]) > 1e-6) k *= (down.at - anchor[1]) / (ey - anchor[1]);
                    }
                    next = scaleItem(item, k);
                }
                else next = this.reshape(item, hx ? Math.max(least, hx * vx) : item.width, hy ? Math.max(least, hy * vy) : height, handle);
                // 文字改宽度会换行，上边不动；其他的，对面那个角不动
                const [x, y] = item.kind === "text" && !hy
                    ? toPaper(item, [hx * (next.width - item.width) / 2, (heightOf(next) - height) / 2])
                    : toPaper({ x: anchor[0], y: anchor[1], turn: item.turn }, [hx * next.width / 2, hy * heightOf(next) / 2]);
                next = { ...next, x, y };
                store.changeItems([item.id], () => next, tag, { lines: snap ? linesFor(edges, boxOf(next)) : [] });
            },
        };
    }

    // 拉四条边：照片是裁，文字是改宽度，其他拉长
    private reshape(item: Item, width: number, height: number, [hx, hy]: Handle): Item
    {
        if (item.kind === "picture")
        {
            const { left, top, width: w, height: h } = wholePicture(item), side = item.flip ? -hx : hx;
            const wide = Math.min(width, side > 0 ? left + w + item.width / 2 : -left + item.width / 2);
            const high = Math.min(height, hy > 0 ? top + h + item.height / 2 : -top + item.height / 2);
            const [x, y, cw, ch] = item.crop;
            return {
                ...item, width: wide, height: high,
                crop: [side < 0 ? x + cw - wide / w : x, hy < 0 ? y + ch - high / h : y, wide / w, high / h],
            };
        }
        if (item.kind === "text") return { ...item, width, ...(hy && item.fit && { fit: height }) };
        if (item.kind === "code") return { ...item, width: Math.max(width, height) };
        return { ...item, width, height };
    }

    private sizingAll(handle: Handle, start: Item[]): Omit<Hold, "reach">
    {
        if (!start.length) return { move: () => {} };
        const { store } = this, tag = `#${++gestures}`, box = unite(start.map(boxOf)), [hx, hy] = handle;
        const [w, h] = [box.right - box.left, box.bottom - box.top], least = LEAST / store.state.view.zoom;
        const [ax, ay] = [hx > 0 ? box.left : box.right, hy > 0 ? box.top : box.bottom];
        return {
            move: ([px, py]) =>
            {
                const k = Math.max(((px - ax) * hx * w + (py - ay) * hy * h) / (w * w + h * h), least / Math.max(w, h));
                store.changeItems(start.map(({ id }) => id), (item) => scaleItem(start.find(({ id }) => id === item.id)!, k, ax * (1 - k), ay * (1 - k)), tag);
            },
        };
    }

    // 线：拉着一头走，另一头不动
    private stretching(item: Item, [hx]: Handle): Omit<Hold, "reach">
    {
        const { store } = this, tag = `#${++gestures}`, [ax, ay] = toPaper(item, [-hx * item.width / 2, 0]);
        return {
            move: ([px, py], event) =>
            {
                const [dx, dy] = [(px - ax) * hx, (py - ay) * hx], long = Math.max(LEAST / store.state.view.zoom, Math.hypot(dx, dy));
                let turn = Math.atan2(dy, dx) * 180 / Math.PI;
                const step = event.shiftKey ? 15 : 90, near = Math.round(turn / step) * step;
                if (event.shiftKey || (this.snaps(event) && Math.abs(turn - near) < 2)) turn = near;
                const [mx, my] = rotate([hx * long / 2, 0], turn);
                store.changeItems([item.id], (old) => ({ ...old, width: long, turn: tidyTurn(turn), x: ax + mx, y: ay + my }) as Item, tag);
            },
        };
    }

    // ---- 裁照片

    private cropMove(item: PictureItem, from: Point): Omit<Hold, "reach">
    {
        const { store } = this, tag = `#${++gestures}`, whole = wholePicture(item), [x, y, w, h] = item.crop, [fx, fy] = toLocal(item, from);
        const keep = (value: number, size: number) => Math.min(1 - size, Math.max(0, value));
        return {
            move: (point) =>
            {
                const [px, py] = toLocal(item, point), side = item.flip ? -1 : 1;
                store.changeItems([item.id], (old) => ({ ...old, crop: [keep(x - side * (px - fx) / whole.width, w), keep(y - (py - fy) / whole.height, h), w, h] }) as Item, tag);
            },
        };
    }

    private cropEdge(item: PictureItem, handle: Handle): Omit<Hold, "reach">
    {
        const { store } = this, tag = `#${++gestures}`, [hx, hy] = handle, least = LEAST * 1.5 / store.state.view.zoom;
        const anchor = toPaper(item, [-hx * item.width / 2, -hy * item.height / 2]);
        return {
            move: (point) =>
            {
                const [vx, vy] = rotate([point[0] - anchor[0], point[1] - anchor[1]], -item.turn);
                const next = this.reshape(item, hx ? Math.max(least, hx * vx) : item.width, hy ? Math.max(least, hy * vy) : item.height, handle) as PictureItem;
                const [x, y] = toPaper({ x: anchor[0], y: anchor[1], turn: item.turn }, [hx * next.width / 2, hy * next.height / 2]);
                store.changeItems([item.id], () => ({ ...next, x, y }), tag);
            },
        };
    }
}
