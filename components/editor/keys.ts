"use client";

import { useEffect } from "react";
import type { EditorStore } from "@/lib/design/editor";
import { words, type NewItem } from "@/lib/design/make";
import type { Item } from "@/lib/design/types";

const KIND = "application/x-print-shop-items";

const busy = (target: EventTarget | null) => target instanceof Element && !!target.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=listbox], [role=menu]");
// 按钮上按空格和回车是按那个按钮
const onButton = (target: EventTarget | null) => target instanceof Element && !!target.closest("button, a, [role=slider], [role=checkbox]");

// 键盘快捷键和剪贴板，整页有效；正在输入框里打字时不插手
export function useKeys(store: EditorStore, addText: (text: string) => NewItem)
{
    useEffect(() =>
    {
        // 有的浏览器在没有选中文字时不发复制、粘贴事件，自己另外记一份
        let copied: Item[] = [], pasted = 0;

        const down = (event: KeyboardEvent) =>
        {
            const { key, code, shiftKey, altKey } = event, mod = event.ctrlKey || event.metaKey, { state } = store;
            if (event.defaultPrevented || event.isComposing || busy(event.target) || state.dialog) return;
            const letter = code.startsWith("Key") ? code.slice(3).toLowerCase() : key.toLowerCase();
            const run = (act: () => void) =>
            {
                event.preventDefault();
                act();
            };

            if (mod && !altKey)
            {
                if (letter === "z") return run(shiftKey ? store.redo : store.undo);
                if (letter === "y") return run(store.redo);
                if (letter === "d") return run(store.duplicate);
                if (letter === "a") return run(store.pickAll);
                if (letter === "g") return run(shiftKey ? store.ungroup : store.group);
                if (letter === "c" || letter === "x") copied = store.picked;
                if (letter === "v")
                {
                    const now = Date.now();
                    window.setTimeout(() => { if (pasted < now && copied.length) store.paste(copied); }, 60);
                }
                return;
            }
            if (altKey) return;

            if (key === "Escape")
            {
                if (state.cropping) return run(() => store.set({ cropping: null }));
                if (state.picked.length) run(store.clear);
                return;
            }
            if (key === "Enter" && !onButton(event.target))
            {
                const [item, more] = store.picked;
                if (state.cropping) return run(() => store.set({ cropping: null }));
                if (item && !more && !item.locked && item.kind === "text") return run(() => store.set({ typing: item.id }));
                if (item && !more && !item.locked && item.kind === "picture") return run(() => store.set({ cropping: item.id }));
            }
            if (key === " " && !onButton(event.target)) return run(() => { if (!state.grab) store.set({ grab: true }); });
            if (key === "+" || key === "=") return run(() => store.zoomTo(state.view.zoom * 1.25));
            if (key === "-" || key === "_") return run(() => store.zoomTo(state.view.zoom / 1.25));
            if (key === "0") return run(store.fit);
            if (!state.picked.length) return;

            if (key === "Delete" || key === "Backspace") return run(() => store.remove());
            if (code === "BracketRight") return run(() => store.order(shiftKey ? "front" : "up"));
            if (code === "BracketLeft") return run(() => store.order(shiftKey ? "back" : "down"));
            const step = shiftKey ? 10 : 1, moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
            if (moves[key]) run(() => store.nudge(...moves[key]));
        };
        const up = ({ key }: KeyboardEvent) => { if (key === " " && store.state.grab) store.set({ grab: false }); };
        const away = () => { if (store.state.grab) store.set({ grab: false }); };

        const copy = (event: ClipboardEvent) =>
        {
            const items = store.picked;
            if (busy(event.target) || !items.length || !event.clipboardData || !window.getSelection()?.isCollapsed) return;
            event.preventDefault();
            copied = items;
            event.clipboardData.setData(KIND, JSON.stringify(items));
            event.clipboardData.setData("text/plain", items.flatMap((item) => (item.kind === "text" || item.kind === "code" ? [item.text] : [])).join("\n"));
            if (event.type === "cut") store.remove();
        };
        const paste = (event: ClipboardEvent) =>
        {
            if (busy(event.target) || store.state.dialog || !event.clipboardData) return;
            pasted = Date.now();
            // 图片文件由上传那边接手
            if (event.clipboardData.files.length) return;
            const kept = event.clipboardData.getData(KIND), text = event.clipboardData.getData("text/plain").trim();
            if (!kept && !text) return;
            event.preventDefault();
            if (kept)
            {
                try
                {
                    store.paste(JSON.parse(kept) as Item[]);
                }
                catch
                {
                    // 不是我们写的，当没看到
                }
            }
            else store.put([addText(text.slice(0, 400))]);
        };

        window.addEventListener("keydown", down);
        window.addEventListener("keyup", up);
        window.addEventListener("blur", away);
        document.addEventListener("copy", copy);
        document.addEventListener("cut", copy);
        document.addEventListener("paste", paste);
        return () =>
        {
            window.removeEventListener("keydown", down);
            window.removeEventListener("keyup", up);
            window.removeEventListener("blur", away);
            document.removeEventListener("copy", copy);
            document.removeEventListener("cut", copy);
            document.removeEventListener("paste", paste);
        };
    }, [store, addText]);
}

// 贴进来的一段普通文字
export const plainText = (width: number, height: number, color: string) => (text: string) =>
    words(text, 0, 0, width * 0.8, Math.sqrt(width * height) * (text.length > 60 ? 0.034 : 0.055), { color, weight: text.length > 60 ? 400 : 700 });
