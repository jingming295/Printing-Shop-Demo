"use client";

import { useCallback, useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/button";
import { useWords } from "@/components/WordsProvider";
import { useEditor, usePage, useStore } from "@/lib/design/editor";
import type { Item } from "@/lib/design/types";
import { fill } from "@/lib/fill";
import { cn } from "@/lib/utils";
import { useNames } from "./names";

let drags = 0;

function Layer({ item, name, at, count, phone }: { item: Item; name: string; at: number; count: number; phone: boolean })
{
    const store = useStore(), t = useWords("editor"), on = useEditor((state) => state.picked.includes(item.id));
    const row = useRef<HTMLLIElement>(null), high = phone ? "h-12" : "h-11";
    const highlight = () => store.set({ highlighted: item.id });
    const clear = useCallback(() =>
    {
        if (store.state.highlighted === item.id) store.set({ highlighted: null });
    }, [store, item.id]);

    // 切面、删除对象或收起图层时，这一行消失了，鼠标不会发出离开事件
    useEffect(() => clear, [clear]);

    // 换次序时这一行会在页面里搬家，所以由窗口来听
    const drag = ({ pointerId, clientY }: React.PointerEvent) =>
    {
        clear();
        const tag = `#layer${++drags}`, size = row.current!.offsetHeight;
        const move = (event: PointerEvent) =>
        {
            if (event.pointerId !== pointerId) return;
            const to = Math.max(0, Math.min(count - 1, at + Math.round((event.clientY - clientY) / size)));
            store.moveTo(item.id, count - 1 - to, tag);
        };
        const stop = (event: PointerEvent) =>
        {
            if (event.pointerId !== pointerId) return;
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", stop);
            window.removeEventListener("pointercancel", stop);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", stop);
        window.addEventListener("pointercancel", stop);
    };
    return (
        <li
            ref={row}
            onPointerEnter={(event) => { if (event.pointerType === "mouse" && !event.buttons) highlight(); }}
            onPointerLeave={clear}
            onFocus={(event) => { if (event.target.matches(":focus-visible")) highlight(); }}
            onBlur={(event) => { if (!event.currentTarget.matches(":hover")) clear(); }}
            className={cn("group flex items-center rounded-work", on ? "bg-work-pick text-work-blue" : "hover:bg-work-tile")}
        >
            <Button
                variant="bare"
                size="bare"
                aria-label={fill(t.move, name)}
                data-agent-hidden
                onPointerDown={drag}
                onKeyDown={(event) =>
                {
                    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                    event.preventDefault();
                    store.order(event.key === "ArrowUp" ? "up" : "down", [item.id]);
                }}
                className={cn("w-6 flex-none cursor-grab touch-none text-work-off active:cursor-grabbing", high)}
            >
                <Icon name="drag" size={18} weight={2.6} />
            </Button>
            <Button variant="bare" size="bare" aria-pressed={on} onClick={(event) => store.pick([item.id], { add: event.shiftKey || event.ctrlKey || event.metaKey, alone: on })} className={cn("min-w-0 flex-1 justify-start gap-2 rounded-work px-1 text-left text-[15px] leading-5 font-semibold", high, item.hidden && "opacity-45")}>
                <span className="truncate">{name}</span>
                {item.group && <Icon name="group" size={14} className="text-work-off" />}
            </Button>
            {item.locked && <Button variant="bare" size="bare" aria-label={fill(t.unlockThis, name)} onClick={() => store.changeItems([item.id], (one) => ({ ...one, locked: undefined }))} className={cn("w-9 flex-none", high)}><Icon name="lock" size={18} /></Button>}
            <Button variant="bare" size="bare" aria-label={fill(item.hidden ? t.show : t.hide, name)} onClick={() => store.changeItems([item.id], (one) => ({ ...one, hidden: one.hidden ? undefined : true }))} className={cn("w-11 flex-none", high, item.hidden && "opacity-45")}>
                <Icon name={item.hidden ? "eye-off" : "eye"} size={18} />
            </Button>
        </li>
    );
}

// 图层：最上面的排在最前
export function LayersPanel({ phone }: { phone: boolean })
{
    const store = useStore(), t = useWords("editor"), { items, ground } = usePage(), names = useNames();
    return (
        <>
            {!items.length && <p className="mb-2 text-[14px] leading-5 text-work-soft">{t.noLayers}</p>}
            <ul aria-label={t.layers}>
                {items.toReversed().map((item, i) => <Layer key={item.id} item={item} name={names.get(item.id)!} at={i} count={items.length} phone={phone} />)}
            </ul>
            <Button variant="bare" size="bare" aria-label={fill(t.open, t.tool.background)} onClick={() => store.set({ drawer: "background", picked: [], typing: null })} className={cn("w-full justify-start gap-2 rounded-work px-7 text-left text-[15px] leading-5 font-semibold hover:bg-work-tile", phone ? "h-12" : "h-11")}>
                <span className="flex-1">{t.tool.background}</span>
                <span aria-hidden="true" className="size-4.5 rounded-[2px] shadow-[inset_0_0_0_1px_rgb(22_24_29/0.2)]" style={{ background: ground }} />
            </Button>
        </>
    );
}
