"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useWords } from "@/components/WordsProvider";
import { usePage, useEditor, usePicked, useStore } from "@/lib/design/editor";
import { boxOf, corners, toLocal, toPaper, unite, wholePicture, type Box, type Point } from "@/lib/design/geometry";
import { heightOf, itemMatrix } from "@/lib/design/marks";
import { usePicture } from "@/lib/design/pictures";
import { cutPath } from "@/lib/design/shapes";
import { layoutText, lettersVersion, watchLetters, type TextLayout } from "@/lib/design/text";
import type { Item, PictureItem, TextItem } from "@/lib/design/types";
import { FOOT } from "@/lib/print";
import type { Handle } from "./gestures";

const BLUE = "var(--color-work-blue)";

function useToScreen()
{
    const { zoom, x, y } = useEditor((state) => state.view);
    return ([px, py]: Point): Point => [x + px * zoom, y + py * zoom];
}

const line = (points: Point[]) => points.map((point) => point.map((value) => value.toFixed(1)).join(" ")).join("L");
const frameOf = (item: Item, at: (point: Point) => Point) => corners(item.width, heightOf(item)).map((point) => at(toPaper(item, point)));

export function LayerHighlight()
{
    const id = useEditor((state) => state.highlighted), { items } = usePage(), at = useToScreen();
    useSyncExternalStore(watchLetters, lettersVersion, () => 0);
    const item = id && items.find((one) => one.id === id);
    if (!item || item.hidden) return null;
    const d = `M${line(frameOf(item, at))}Z`;
    return (
        <g data-highlight={id} pointerEvents="none" strokeLinejoin="round" aria-hidden="true">
            <path d={d} stroke="#fff" strokeWidth={4} fill="none" />
            <path d={d} stroke={BLUE} strokeWidth={2} fill={BLUE} fillOpacity={0.08} />
        </g>
    );
}

// 裁切线、安全线，易拉架还有卷进底座的那一截
export function Guides({ standee }: { standee: boolean })
{
    const { width, height, safe, cut } = useEditor((state) => state.doc);
    const { zoom, x, y } = useEditor((state) => state.view);
    const at = `translate(${x} ${y}) scale(${zoom})`;
    const still = { fill: "none", vectorEffect: "non-scaling-stroke" } as const;
    return (
        <g pointerEvents="none">
            <path transform={at} d={cutPath(width, height, cut)} {...still} stroke="rgb(22 24 29 / 0.5)" />
            <path transform={at} d={cutPath(width, height, cut, -safe)} {...still} stroke={BLUE} strokeDasharray="4 3" />
            {standee && <path transform={at} d={`M0 ${height - FOOT}H${width}`} {...still} stroke={BLUE} strokeDasharray="10 4" />}
        </g>
    );
}

// 拉哪些点：文字只有左右和四角，线只有两头
function handlesFor(items: Item[]): Handle[]
{
    const all: Handle[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    if (items.length > 1) return all;
    const [item] = items;
    if (item.kind === "shape" && item.shape === "line") return [[-1, 0], [1, 0]];
    if (item.kind === "code" || (item.kind === "text" && item.curve)) return all;
    if (item.kind === "text" && !item.fit) return [...all, [1, 0], [-1, 0]];
    return [...all, [0, -1], [1, 0], [0, 1], [-1, 0]];
}

const CURSORS = ["ew-resize", "nwse-resize", "ns-resize", "nesw-resize"];
const cursorOf = ([x, y]: Handle, turn: number) => CURSORS[((Math.round((Math.atan2(y, x) * 180 / Math.PI + turn) / 45) % 4) + 4) % 4];

function HandleView({ at: [x, y], handle, turn, big }: { at: Point; handle: Handle; turn: number; big: boolean })
{
    const size = big ? 15 : 11, reach = big ? 40 : 22;
    return (
        <g data-handle={handle.join(" ")} style={{ cursor: cursorOf(handle, turn) }} pointerEvents="all" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn})`}>
            <rect x={-reach / 2} y={-reach / 2} width={reach} height={reach} fill="transparent" />
            <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={big ? size / 2 : 0} fill="#fff" stroke={BLUE} strokeWidth={2} />
        </g>
    );
}

export function Selection({ big }: { big: boolean })
{
    const picked = usePicked(), at = useToScreen(), { zoom } = useEditor((state) => state.view), room = useEditor((state) => state.stage);
    const typing = useEditor((state) => state.typing), cropping = useEditor((state) => state.cropping), lines = useEditor((state) => state.lines);
    useSyncExternalStore(watchLetters, lettersVersion, () => 0);
    const shown = picked.filter(({ hidden }) => !hidden);

    const snaps = lines.map(({ axis, at: place, from, to }) =>
    {
        const [a, b] = axis === "x" ? [at([place, from]), at([place, to])] : [at([from, place]), at([to, place])];
        return <path key={`${axis}${place}`} d={`M${line([a, b])}`} stroke={BLUE} />;
    });
    if (!shown.length || cropping) return <g pointerEvents="none">{snaps}</g>;

    const free = shown.filter(({ locked }) => !locked), one = shown.length === 1 ? shown[0] : null;
    const turn = one?.turn ?? 0;
    const box: Point[] = one
        ? frameOf(one, at)
        : (({ left, top, right, bottom }) => ([[left, top], [right, top], [right, bottom], [left, bottom]] as Point[]).map(at))(unite(shown.map(boxOf)));
    const [a, b, c, d] = box, mix = (p: Point, q: Point, k: number): Point => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    const place = ([x, y]: Handle) => mix(mix(a, b, (x + 1) / 2), mix(d, c, (x + 1) / 2), (y + 1) / 2);
    const [wide, high] = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(d[0] - a[0], d[1] - a[1])];
    // 太小的时候中间的点会挤在一起，只留四个角
    const handles = free.length === shown.length && !typing ? handlesFor(shown).filter(([x, y]) => (x && y) || (x ? high > 44 || one?.kind === "text" || one?.kind === "shape" : wide > 44)) : [];

    // 旋转的点在下面，下面没有地方就放到上面
    const gap = big ? 34 : 26, under = place([0, 1]), over = place([0, -1]);
    const away = ([x, y]: Point, side: number): Point => { const angle = turn * Math.PI / 180; return [x - Math.sin(angle) * gap * side, y + Math.cos(angle) * gap * side]; };
    const below = away(under, 1), fits = below[1] < room.height - 14 && below[1] > 14 && below[0] > 14 && below[0] < room.width - 14;
    const [from, spin] = fits ? [under, below] : [over, away(over, -1)];

    return (
        <g>
            <g pointerEvents="none" fill="none" stroke={BLUE}>
                {!one && shown.map((item) => <path key={item.id} d={`M${line(frameOf(item, at))}Z`} strokeWidth={1} opacity={0.6} />)}
                <path d={`M${line(box)}Z`} strokeWidth={free.length ? 2 : 1.5} strokeDasharray={free.length ? undefined : "5 4"} />
                {snaps}
            </g>
            {handles.length > 0 && zoom > 0 && (
                <>
                    <path d={`M${line([from, spin])}`} stroke={BLUE} strokeWidth={1.5} pointerEvents="none" />
                    <g data-handle="turn" pointerEvents="all" transform={`translate(${spin[0].toFixed(1)} ${spin[1].toFixed(1)})`} className="cursor-grab active:cursor-grabbing">
                        <circle r={big ? 20 : 13} fill="transparent" />
                        <circle r={big ? 9 : 7} fill="#fff" stroke={BLUE} strokeWidth={2} />
                    </g>
                    {handles.map((handle) => <HandleView key={handle.join()} at={place(handle)} handle={handle} turn={turn} big={big} />)}
                </>
            )}
        </g>
    );
}

export function Marquee({ box }: { box: Box })
{
    const at = useToScreen(), [left, top] = at([box.left, box.top]), [right, bottom] = at([box.right, box.bottom]);
    return <rect x={left} y={top} width={right - left} height={bottom - top} fill={BLUE} fillOpacity={0.08} stroke={BLUE} pointerEvents="none" />;
}

// 裁照片：整张淡淡地露出来，中间是留下的部分
export function Cropping({ big }: { big: boolean })
{
    const id = useEditor((state) => state.cropping), { items } = usePage();
    const item = items.find((one): one is PictureItem => one.id === id && one.kind === "picture");
    return item ? <CropView item={item} big={big} /> : null;
}

function CropView({ item, big }: { item: PictureItem; big: boolean })
{
    const at = useToScreen(), { zoom, x, y } = useEditor((state) => state.view), url = usePicture(item.file, item.look);
    const { left, top, width, height } = wholePicture(item);
    const frame = (px: number, py: number): Point => at(toPaper(item, [px * item.width / 2, py * item.height / 2]));
    const window = `M${line([frame(-1, -1), frame(1, -1), frame(1, 1), frame(-1, 1)])}Z`;
    const handles: Handle[] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    return (
        <g>
            <g transform={`translate(${x} ${y}) scale(${zoom}) matrix(${itemMatrix(item).join(" ")})`} opacity={0.35} pointerEvents="none">
                {url && <image href={url} x={left} y={top} width={width} height={height} preserveAspectRatio="none" />}
            </g>
            <path d={window} fill="transparent" stroke={BLUE} strokeWidth={2} pointerEvents="all" className="cursor-move" />
            <path pointerEvents="none" stroke="#fff" strokeOpacity={0.7} d={[-1 / 3, 1 / 3].map((third) => `M${line([frame(third, -1), frame(third, 1)])}M${line([frame(-1, third), frame(1, third)])}`).join("")} />
            {handles.map((handle) => <HandleView key={handle.join()} at={frame(...handle)} handle={handle} turn={item.turn} big={big} />)}
        </g>
    );
}

// ---- 直接在画面上打字：字还是照原样画，只另外画光标；键盘交给一个看不见的输入框

interface Caret
{
    start: number;
    end: number;
    back: boolean; // 往左选的，光标在开头
}

const rowOf = ({ lines }: TextLayout, at: number) => Math.max(0, lines.findLastIndex(({ from }) => from <= at));

// 光标在第几个字前面时，落在对象的哪里
function caretAt(layout: TextLayout, at: number, align: TextItem["align"], width: number)
{
    const row = layout.lines[rowOf(layout, at)], next = row.letters.find((letter) => letter.at >= at), last = row.letters.at(-1);
    if (next) return { x: next.x, y: next.y, turn: next.turn };
    if (!last) return { x: align === "left" ? -width / 2 : align === "right" ? width / 2 : 0, y: row.y, turn: 0 };
    const angle = last.turn * Math.PI / 180;
    return { x: last.x + last.width * Math.cos(angle), y: last.y + last.width * Math.sin(angle), turn: last.turn };
}

// 点在哪个字旁边
function indexAt(layout: TextLayout, [px, py]: Point, item: TextItem)
{
    let best = { at: 0, far: Infinity };
    for (const row of layout.lines)
    {
        const last = row.letters.at(-1);
        const places = [...row.letters.map(({ at }) => at), last ? last.at + last.char.length : row.from].map((at) => Math.min(at, row.to));
        for (const at of places)
        {
            const { x, y } = caretAt({ ...layout, lines: [row] }, at, item.align, item.width);
            const far = Math.hypot(x - px, (y - layout.size * 0.33 - py) * (item.curve ? 1 : 4));
            if (far < best.far) best = { at, far };
        }
    }
    return best.at;
}

export function Typing({ fromRef }: { fromRef: React.RefObject<Point | null> })
{
    const id = useEditor((state) => state.typing), { items } = usePage();
    const item = items.find((one): one is TextItem => one.id === id && one.kind === "text");
    return item ? <TypingBox key={item.id} item={item} fromRef={fromRef} /> : null;
}

function TypingBox({ item, fromRef }: { item: TextItem; fromRef: React.RefObject<Point | null> })
{
    const store = useStore(), t = useWords("editor"), at = useToScreen(), { zoom, x, y } = useEditor((state) => state.view);
    const box = useRef<HTMLTextAreaElement>(null);
    const [caret, setCaret] = useState<Caret>({ start: 0, end: item.text.length, back: false });
    useSyncExternalStore(watchLetters, lettersVersion, () => 0);
    const layout = layoutText(item), { size, lines } = layout;

    const select = (start: number, end = start, back = false) =>
    {
        box.current?.setSelectionRange(start, end, back ? "backward" : "forward");
        setCaret({ start, end, back });
    };

    // 点两下进来的，光标放在点的地方；从别的地方进来就全选
    useEffect(() =>
    {
        const field = box.current!, point = fromRef.current;
        fromRef.current = null;
        store.settle();
        field.focus({ preventScroll: true });
        if (!point) field.select();
        else
        {
            const place = indexAt(layoutText(item), toLocal(item, point), item), words = [...item.text.matchAll(/\S+/g)];
            const word = words.find(({ index, 0: part }) => index <= place && index + part.length >= place);
            field.setSelectionRange(word?.index ?? place, word ? word.index + word[0].length : place);
        }
        return () =>
        {
            // 什么都没写就当作没有这个对象
            const left = store.items.find((one) => one.id === item.id);
            if (left?.kind === "text" && !left.text.trim()) store.remove([left.id]);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- 只在开始打字时做一次
    }, []);

    // 在字上按住拖动就是选字
    const drag = (event: React.PointerEvent<SVGRectElement>) =>
    {
        event.preventDefault();
        event.stopPropagation();
        const { left, top } = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
        const place = ({ clientX, clientY }: { clientX: number; clientY: number }) => indexAt(layoutText(item), toLocal(item, [(clientX - left - x) / zoom, (clientY - top - y) / zoom]), item);
        const start = event.shiftKey ? (caret.back ? caret.end : caret.start) : place(event);
        const go = (now: number) => select(Math.min(start, now), Math.max(start, now), now < start);
        go(place(event));
        box.current?.focus({ preventScroll: true });
        const move = (next: PointerEvent) => go(place(next));
        const stop = () =>
        {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", stop);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", stop);
    };

    // 看不见的输入框不知道画面上在哪里换行，上下键和行首行尾自己算
    const keys = (event: React.KeyboardEvent<HTMLTextAreaElement>) =>
    {
        event.stopPropagation();
        if (event.nativeEvent.isComposing) return;
        const { key, shiftKey } = event, mod = event.ctrlKey || event.metaKey;
        if (key === "Escape" || (key === "Enter" && mod))
        {
            event.preventDefault();
            store.set({ typing: null });
        }
        if (mod && key.toLowerCase() === "z")
        {
            event.preventDefault();
            if (shiftKey) store.redo();
            else store.undo();
        }
        const head = caret.back ? caret.start : caret.end, tail = caret.back ? caret.end : caret.start, row = rowOf(layout, head);
        let to: number | null = null;
        if (!mod && !event.altKey && (key === "ArrowUp" || key === "ArrowDown"))
        {
            const next = lines[row + (key === "ArrowUp" ? -1 : 1)], here = caretAt(layout, head, item.align, item.width);
            to = next ? indexAt({ ...layout, lines: [next] }, [here.x, next.y - size * 0.33], item) : key === "ArrowUp" ? 0 : item.text.length;
        }
        if (!mod && key === "Home") to = lines[row].from;
        if (!mod && key === "End") to = lines[row].to;
        if (to === null) return;
        event.preventDefault();
        if (shiftKey) select(Math.min(tail, to), Math.max(tail, to), to < tail);
        else select(to);
    };

    const matrix = `translate(${x} ${y}) scale(${zoom}) matrix(${itemMatrix(item).join(" ")})`;
    const now = caretAt(layout, caret.back ? caret.start : caret.end, item.align, item.width);
    const [left, top] = at(toPaper(item, [now.x, now.y]));
    const bar = { y: -size * 0.86, height: size * 1.1 };
    return (
        <>
            <svg className="pointer-events-none absolute inset-0 size-full">
                <g transform={matrix}>
                    <rect x={-item.width / 2} y={-layout.height / 2} width={item.width} height={layout.height} fill="transparent" className="pointer-events-auto cursor-text" onPointerDown={drag} />
                    {/* 整组一起变淡，字和字叠到的地方才不会变深 */}
                    {caret.start !== caret.end && (
                        <g opacity={0.25} fill={BLUE}>
                            {lines.flatMap(({ letters }) => letters).filter(({ at: index }) => index >= caret.start && index < caret.end).map((letter) => (
                                <rect key={letter.at} transform={`translate(${letter.x} ${letter.y}) rotate(${letter.turn})`} width={letter.width + size * item.spacing / 1000 + 0.5 / zoom} {...bar} />
                            ))}
                        </g>
                    )}
                    {caret.start === caret.end && <rect key={`${caret.end} ${item.text}`} className="caret-blink" transform={`translate(${now.x} ${now.y}) rotate(${now.turn})`} x={-0.75 / zoom} width={1.5 / zoom} {...bar} fill={BLUE} />}
                </g>
            </svg>
            <textarea
                ref={box}
                aria-label={t.words}
                value={item.text}
                onChange={(event) =>
                {
                    store.patch({ text: event.target.value }, "typing", [item.id]);
                    setCaret({ start: event.target.selectionStart, end: event.target.selectionEnd, back: false });
                }}
                onSelect={({ currentTarget: { selectionStart: start, selectionEnd: end, selectionDirection } }) => setCaret({ start, end, back: selectionDirection === "backward" })}
                onKeyDown={keys}
                onBlur={(event) =>
                {
                    // 点了工具栏或面板，还接着打字；点了画面别的地方才算打完
                    if (!event.relatedTarget && document.hasFocus()) requestAnimationFrame(() => { if (store.state.typing === item.id && document.activeElement === document.body) box.current?.focus({ preventScroll: true }); });
                }}
                spellCheck={false}
                autoCapitalize="off"
                data-agent-hidden
                className="absolute w-px resize-none overflow-hidden border-0 p-0 text-[16px] opacity-0 outline-none"
                style={{ left, top: top - size * zoom * 0.86, height: Math.max(16, size * zoom) }}
            />
        </>
    );
}
