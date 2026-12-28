"use client";

import { createContext, useContext, useMemo, useRef, useState } from "react";
import { createFileInputController, FileInput, FileInputDropzone } from "@/components/ui/file-input";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/Icon";
import { useWords } from "@/components/WordsProvider";
import { useStore } from "@/lib/design/editor";
import { ACCEPT, FILE_LIMIT, FileTrouble, readUpload, type Trouble } from "@/lib/design/files";
import type { Point } from "@/lib/design/geometry";
import { placePicture, swapPicture } from "@/lib/design/place";
import { getShop } from "@/lib/store/shop";
import type { StoredFile } from "@/lib/store/types";

// 选好的文件用来做什么：放上去、当背景、换掉一张照片
type Aim = "add" | "ground" | { replace: string };

interface Uploading
{
    controller: ReturnType<typeof createFileInputController>;
    aim: (to: Aim) => void;
    put: (file: StoredFile) => void; // 放上“我的文件”里已经有的
    round: number; // 每多一个文件就加一，列表跟着重读
}

const UploadContext = createContext<Uploading | null>(null);

export function useUploads()
{
    const uploads = useContext(UploadContext);
    if (!uploads) throw new Error("Uploads is missing");
    return uploads;
}

// 整个编辑器都能拖文件进来、贴图进来
export function Uploads({ children }: { children: React.ReactNode })
{
    const store = useStore(), t = useWords("editor");
    const [controller] = useState(createFileInputController);
    const [busy, setBusy] = useState(0), [round, setRound] = useState(0), [trouble, setTrouble] = useState<Trouble | null>(null);
    const to = useRef<Aim>("add");

    const value = useMemo(() =>
    {
        const place = (files: StoredFile[], aim: Aim, more: { real?: [number, number]; at?: Point } = {}) =>
        {
            const { doc, page, title } = store.state;
            if (typeof aim === "object")
            {
                store.changeItems([aim.replace], (item) => (item.kind === "picture" ? swapPicture(item, files[0]) : item));
                return;
            }
            const made = store.put([placePicture(doc, files[0], more)], { at: [0, 0] });
            if (aim === "ground") store.fillPage(made[0].id);
            // 白纸上放一份做好的 PDF：设计就用文件的名字
            if (more.real && title === t.blank && doc.pages.every(({ items }) => !items.length)) store.rename(files[0].name.replace(/\.pdf$/i, "").slice(0, 60));
            // 第二页放到背面
            if (files[1] && page === 0 && doc.pages[1])
            {
                store.turnPage(1);
                store.put([placePicture(doc, files[1], more)], { at: [0, 0] });
                store.turnPage(0);
            }
        };
        return { controller, aim: (next: Aim) => { to.current = next; }, put: (file: StoredFile) => place([file], "add"), round, place };
    }, [store, controller, round, t]);

    const read = async (files: File[], aim: Aim, at?: Point) =>
    {
        setTrouble(null);
        setBusy((count) => count + 1);
        for (const file of files)
        {
            try
            {
                const { pictures, size } = await readUpload(file, store.state.doc);
                value.place(pictures, aim, { real: size, at });
                if (getShop().trouble) setTrouble("save");
                setRound((count) => count + 1);
            }
            catch (error)
            {
                setTrouble(error instanceof FileTrouble ? error.kind : "broken");
            }
        }
        setBusy((count) => count - 1);
    };

    return (
        <UploadContext value={value}>
            <FileInput
                multiple
                controller={controller}
                accept={ACCEPT}
                maxSize={FILE_LIMIT}
                announcement={() => null}
                className="contents"
                onValueChange={(_, { added, reason, event }) =>
                {
                    if (!added.length) return;
                    // 拖进来或贴进来的一律是“放上去”，不管上次按的是哪个按钮
                    const aim = reason === "picker" ? to.current : "add", stage = document.querySelector("[data-stage]")?.getBoundingClientRect();
                    const { view } = store.state, { clientX, clientY } = (reason === "drop" ? event : null) as DragEvent ?? {};
                    const inside = reason === "drop" && stage && clientX > stage.left && clientX < stage.right && clientY > stage.top && clientY < stage.bottom;
                    to.current = "add";
                    read([...added], aim, inside ? [(clientX - stage.left - view.x) / view.zoom, (clientY - stage.top - view.y) / view.zoom] : undefined);
                    queueMicrotask(() => controller.clear());
                }}
                onReject={([{ reasons }]) => setTrouble(reasons.includes("file-too-large") ? "size" : "type")}
            >
                {children}
                <FileInputDropzone target="document" pasteTarget="document" className="pointer-events-none fixed inset-3 z-40 grid place-items-center border-2 border-work-blue bg-white/80 text-[18px] font-bold not-data-dragging:hidden">
                    <span className="flex items-center gap-3"><Icon name="upload" size={26} />{t.drop}</span>
                </FileInputDropzone>
            </FileInput>
            {(busy > 0 || trouble) && (
                <div className="pointer-events-none fixed inset-x-3 top-18 z-30 flex justify-center desk:top-auto desk:bottom-18">
                    <div role={trouble ? "alert" : "status"} className="pointer-events-auto flex min-h-12 max-w-[520px] items-center gap-2 rounded-work bg-work-ink py-1 pr-1.5 pl-4 text-[15px] leading-5 font-semibold text-white shadow-panel">
                        {trouble && <Icon name="warn" className="text-[#f0c674]" />}
                        <span className="py-1.5 pr-2.5">{trouble ? t.errors[trouble] : t.reading}</span>
                        {trouble && <Button variant="bare" size="bare" aria-label={t.closeNote} onClick={() => setTrouble(null)} className="grid size-11 flex-none place-items-center rounded-work hover:bg-white/15"><Icon name="close" weight={2} /></Button>}
                    </div>
                </div>
            )}
        </UploadContext>
    );
}
