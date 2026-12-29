"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useWords } from "@/components/WordsProvider";
import { useEditor, usePage, useStore } from "@/lib/design/editor";
import type { Box, Point } from "@/lib/design/geometry";
import { cutPath } from "@/lib/design/shapes";
import { cn } from "@/lib/utils";
import { Gestures } from "./gestures";
import { GroundView, ItemView } from "./ItemView";
import { Cropping, Guides, LayerHighlight, Marquee, Selection, Typing } from "./Overlay";

const RULER = 22;
const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

// 上面和左边的尺，0 在裁切线上
function Rulers()
{
    const { zoom, x, y } = useEditor((state) => state.view), { width, height } = useEditor((state) => state.stage);
    const step = STEPS.find((one) => one * zoom >= 60) ?? 2000, small = step / 5;
    const marks = (start: number, room: number) =>
    {
        const from = Math.floor((RULER - start) / zoom / small), to = Math.ceil((room - start) / zoom / small);
        return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => ({ at: Math.round(start + (from + i) * small * zoom) + 0.5, value: (from + i) * small, big: (from + i) % 5 === 0 }));
    };
    const [across, down] = [marks(x, width), marks(y, height)];
    const text = { fontSize: 11, fontWeight: 500, fill: "var(--color-work-soft)" } as const;
    return (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
            <path d={`M0 0H${width}V${RULER}H${RULER}V${height}H0Z`} fill="#f7f7f8" />
            <path d={`M0 ${RULER - 0.5}H${width}M${RULER - 0.5} ${RULER}V${height}`} stroke="var(--color-work-line)" />
            <path d={across.map(({ at, big }) => `M${at} ${big ? 0 : 15}V${RULER}`).join("")} stroke="#a3a8b1" />
            <path d={down.filter(({ at }) => at > RULER).map(({ at, big }) => `M${big ? 0 : 15} ${at}H${RULER}`).join("")} stroke="#a3a8b1" />
            {across.filter(({ big }) => big).map(({ at, value }) => <text key={value} x={at + 4} y={10.5} {...text}>{value}</text>)}
            {down.filter(({ at, big }) => big && at > RULER).map(({ at, value }) => <text key={value} transform={`translate(4.5 ${at + 4}) rotate(90)`} {...text}>{value}</text>)}
            <path d={`M0 0H${RULER}V${RULER}H0Z`} fill="#f7f7f8" />
        </svg>
    );
}

// 画布：纸、上面的东西、参考线和选框。pad 是四周留给工具条的地方
export function Stage({ phone, pad, className, children }: { phone: boolean; pad: [number, number, number, number]; className?: string; children?: React.ReactNode })
{
    const store = useStore(), t = useWords("editor"), clip = useId();
    const { width, height, bleed, safe, cut } = useEditor((state) => state.doc), { items, ground, pattern } = usePage();
    const { zoom, x, y } = useEditor((state) => state.view), guides = useEditor((state) => state.guides), grab = useEditor((state) => state.grab);
    const box = useRef<HTMLDivElement>(null), hands = useRef<Gestures>(null), fromRef = useRef<Point>(null);
    const [marquee, setMarquee] = useState<Box | null>(null);
    const [top, right, bottom, left] = pad;

    // 画出来之前先量好，不然纸会先出现在角落，再跳到中间
    useLayoutEffect(() =>
    {
        const stage = box.current!, measure = () => store.resize({ width: stage.clientWidth, height: stage.clientHeight, pad: [top, right, bottom, left] });
        const watch = new ResizeObserver(measure);
        measure();
        watch.observe(stage);
        return () => watch.disconnect();
    }, [store, top, right, bottom, left]);

    useEffect(() =>
    {
        const stage = box.current!;
        const gestures = new Gestures(store, stage, {
            marquee: setMarquee,
            type: (id, point) =>
            {
                fromRef.current = point;
                // 手机上键盘会盖住半个画面，改在下面的抽屉里打字
                store.set(phone ? { picked: [id], cropping: null, drawer: "text" } : { picked: [id], cropping: null, typing: id });
            },
        });
        hands.current = gestures;
        // React 的滚轮事件不能拦住页面缩放
        const wheel = (event: WheelEvent) => gestures.wheel(event);
        stage.addEventListener("wheel", wheel, { passive: false });
        return () =>
        {
            gestures.cancel();
            stage.removeEventListener("wheel", wheel);
        };
    }, [store, phone]);

    // 关掉参考线，就看裁好以后的样子
    const over = guides ? bleed : 0, edge = cutPath(width, height, cut, over);
    const sheet = { left: x - over * zoom, top: y - over * zoom, width: (width + over * 2) * zoom, height: (height + over * 2) * zoom };
    const rounded = cut === "round" ? "50%" : cut ? (Math.min(width, height) * 0.16 + over) * zoom : 0;
    return (
        <div className={cn("relative min-h-0 min-w-0 overflow-hidden", className)}>
            <div
                ref={box}
                data-stage
                role="group"
                aria-label={t.canvas}
                tabIndex={0}
                className={cn("absolute inset-0 touch-none select-none focus-visible:-outline-offset-2! data-touched:outline-none!", grab && "cursor-grab active:cursor-grabbing")}
                // 焦点自己给：先收走面板里正在填的格子，点两下打字时又不会被抢回来
                onMouseDown={(event) => event.preventDefault()}
                onPointerDown={({ nativeEvent, currentTarget }) =>
                {
                    currentTarget.dataset.touched = "";
                    currentTarget.focus({ preventScroll: true });
                    hands.current?.down(nativeEvent);
                }}
                onPointerMove={({ nativeEvent }) => hands.current?.move(nativeEvent)}
                onPointerUp={({ nativeEvent }) => hands.current?.up(nativeEvent)}
                onPointerCancel={({ nativeEvent }) => hands.current?.up(nativeEvent)}
                // 点过来的不画外框，用键盘走过来的才画
                onBlur={({ currentTarget }) => { delete currentTarget.dataset.touched; }}
                onContextMenu={(event) => event.preventDefault()}
            >
                <div aria-hidden="true" className="absolute shadow-page" style={{ ...sheet, borderRadius: rounded }} />
                <svg className="absolute inset-0 size-full">
                    <clipPath id={clip}><path d={edge} /></clipPath>
                    <g transform={`translate(${x} ${y}) scale(${zoom})`} clipPath={`url(#${clip})`}>
                        <GroundView width={width} height={height} bleed={bleed} safe={safe} cut={cut} ground={ground} pattern={pattern} />
                        {items.map((item) => <ItemView key={item.id} item={item} />)}
                    </g>
                    {guides && <Guides standee={store.product.piece === "standee"} />}
                    <LayerHighlight />
                    {marquee && <Marquee box={marquee} />}
                    <Selection big={phone} />
                    <Cropping big={phone} />
                </svg>
                {!phone && <Typing fromRef={fromRef} />}
                {!phone && <Rulers />}
            </div>
            {children}
        </div>
    );
}
