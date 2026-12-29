"use client";

import { useEffect, useState } from "react";
import { AgentInfo } from "@/components/AgentInfo";
import { Icon, type IconName } from "@/components/Icon";
import { PageLink } from "@/components/PageLink";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useLang, useWords } from "@/components/WordsProvider";
import { useNavigate } from "@/hooks/useNavigate";
import { REAL, TOOLS, useEditor, useStore, type Drawer, type Tool } from "@/lib/design/editor";
import { paintPage } from "@/lib/design/paint";
import { fill } from "@/lib/fill";
import { link } from "@/lib/lang";
import { amount, cents, millimetres, rm } from "@/lib/measure";
import { productPath } from "@/lib/product";
import { addToBasket, useShop } from "@/lib/store/shop";
import { cn } from "@/lib/utils";
import { useChecks } from "./CheckPanel";
import { IconButton } from "./ObjectBar";

export const TOOL_ICONS: Record<Tool, IconName> = { templates: "templates", text: "text", photos: "photo", stickers: "sticker", shapes: "shapes", code: "qr", background: "background", files: "upload" };

function useSaved()
{
    const t = useWords("editor"), saving = useEditor((state) => state.saving);
    return saving === "new" ? t.autoSave : saving === "failed" ? t.failed : saving === "waiting" ? t.waiting : t.saved;
}

export function Save()
{
    const store = useStore(), t = useWords("editor"), saving = useEditor((state) => state.saving);
    return (
        <Button
            variant="work-ghost"
            size="work"
            className="px-2.5"
            disabled={saving === "saved" || saving === "waiting"}
            onClick={async () => { await store.save(); }}
        >
            <Icon name={saving === "saved" ? "check" : "save"} size={18} weight={2} />
            {saving === "failed" ? t.retrySave : t.saveDesign}
        </Button>
    );
}

function useAdd(packs: number)
{
    const store = useStore(), lang = useLang(), navigate = useNavigate();
    return async () =>
    {
        store.set({ typing: null, cropping: null });
        const id = await store.flush() ?? await store.save();
        await addToBasket({ product: store.product.id, design: id, packs });
        return navigate(link(lang, "/basket"));
    };
}

function Steps()
{
    const store = useStore(), t = useWords("editor");
    const [canUndo, canRedo] = [useEditor((state) => state.canUndo), useEditor((state) => state.canRedo)];
    return (
        <div className="flex">
            <IconButton icon="undo" label={t.undo} disabled={!canUndo} onClick={store.undo} />
            <IconButton icon="redo" label={t.redo} disabled={!canRedo} onClick={store.redo} />
        </div>
    );
}

function Name({ className }: { className?: string })
{
    const store = useStore(), t = useWords("editor"), title = useEditor((state) => state.title);
    return <Input variant="bare" aria-label={t.name} value={title} maxLength={60} autoComplete="off" onValueChange={(next) => store.rename(next)} className={cn("block truncate rounded-[2px] border-0 bg-transparent p-0 font-bold", className)} />;
}

export function TopBar({ packs }: { packs: number })
{
    const store = useStore(), t = useWords("editor"), lang = useLang(), saved = useSaved(), add = useAdd(packs), { product } = store;
    const { width, height } = useEditor((state) => state.doc);
    // 价钱可能刚被卖家改过
    const now = useShop((shop) => shop.products.find(({ id }) => id === product.id)) ?? product;
    const total = rm(cents(now.price * packs), true), count = amount(lang, now, packs);
    const line = fill(t.sizeLine, product.name[lang], millimetres(lang, width, height)) + saved;
    return (
        <header className="flex items-center gap-2.5 border-b border-work-line bg-white pr-4 pl-2.5">
            <PageLink href={productPath(product)} aria-label={t.back} className={buttonVariants({ variant: "work-ghost", size: "icon" })}><Icon name="back" weight={2} /></PageLink>
            <div className="min-w-0 flex-1">
                <Name className="w-full max-w-90 text-[16px] leading-[22px]" />
                <AgentInfo label={t.about} value={line}>
                    <p role="status" className="truncate text-[13px] leading-[18px] text-work-soft">{line}</p>
                </AgentInfo>
            </div>
            <Steps />
            <Save />
            <Button variant="work-outline" size="work" onClick={() => store.set({ dialog: "preview", typing: null, cropping: null })}><Icon name="eye" size={18} />{t.preview}</Button>
            <Button variant="work-outline" size="work" aria-label={t.download} onClick={() => store.set({ dialog: "download", typing: null, cropping: null })}><Icon name="download" size={18} />PDF</Button>
            <AgentInfo label={t.price} value={`${total}, ${count}`} className="figures ml-1.5 text-right">
                <b className="block text-[16px] leading-5">{total}</b>
                <span className="block text-[13px] leading-[17px] text-work-soft">{count}</span>
            </AgentInfo>
            <Button variant="work" size="work" onClick={add} className="px-5.5 font-bold">{t.add}</Button>
        </header>
    );
}

export function PhoneTop({ packs }: { packs: number })
{
    const store = useStore(), t = useWords("editor"), lang = useLang(), saved = useSaved(), add = useAdd(packs), { product } = store;
    const now = useShop((shop) => shop.products.find(({ id }) => id === product.id)) ?? product, total = rm(cents(now.price * packs)), count = amount(lang, now, packs);
    const { width, height } = useEditor((state) => state.doc);
    const line = fill(t.sizeLine, product.name[lang], millimetres(lang, width, height)) + saved;
    return (
        <header className="flex h-15 flex-none items-center gap-0.5 border-b border-work-line bg-white pr-3 pl-1">
            <PageLink href={productPath(product)} aria-label={t.back} className={buttonVariants({ variant: "work-ghost", size: "icon" })}><Icon name="back" size={22} weight={2} /></PageLink>
            <div className="min-w-0 flex-1">
                {/* 点到格子上面或下面一点也算，手指才点得准 */}
                <label className="relative isolate block before:absolute before:inset-x-0 before:-top-2.75 before:-bottom-2.5 before:-z-1">
                    <Name className="w-full text-[16px] leading-5" />
                </label>
                <AgentInfo label={t.about} value={line}>
                    <p role="status" className="truncate text-[13px] leading-[17px] text-work-soft">{saved === t.saved ? t.savedShort : saved === t.autoSave ? t.autoShort : saved}</p>
                </AgentInfo>
            </div>
            <Steps />
            <AgentInfo label={t.price} value={`${total}, ${count}`} className="ml-1 flex-none">
                <Button variant="work" size="bare" onClick={add} aria-label={fill(t.addFull, total, count)} className="figures h-11 px-3.5 text-[15px] leading-[22px] font-bold whitespace-nowrap"><Icon name="basket" size={18} weight={2.2} />{total}</Button>
            </AgentInfo>
        </header>
    );
}

const TOOL = "flex flex-col items-center rounded-work text-center text-[12px] leading-4 font-semibold text-[#4a4f59] hover:bg-work-tile aria-pressed:bg-work-pick aria-pressed:text-work-blue";

// 左边一排工具。总有一个是开着的
export function Rail({ tool }: { tool: Tool })
{
    const store = useStore(), t = useWords("editor");
    return (
        <OneOf aria-label={t.tools} orientation="vertical" value={tool} onValueChange={(next) => store.set({ drawer: next as Tool })} className="thin-scroll flex flex-col gap-0.5 overflow-y-auto border-r border-work-line bg-white px-1.5 py-2">
            {TOOLS.map((name) => <Toggle key={name} value={name} className={cn(TOOL, "flex-none gap-[5px] pt-2.5 pb-2 focus-visible:-outline-offset-2!")}><Icon name={TOOL_ICONS[name]} size={22} />{t.tool[name]}</Toggle>)}
        </OneOf>
    );
}

const PHONE_TOOLS = ["templates", "text", "photos", "stickers"] as const;

export function PhoneTools({ side }: { side: boolean })
{
    const store = useStore(), t = useWords("editor"), drawer = useEditor((state) => state.drawer);
    const home: Drawer | null = drawer && ([...PHONE_TOOLS, "more"] as Drawer[]).includes(drawer) ? drawer : drawer && drawer !== "object" ? "more" : null;
    const toggle = (name: Drawer) => store.set({ drawer: home === name ? null : name });
    const button = cn(TOOL, "gap-1 pt-[7px]", side ? "h-13 pt-1.5" : "h-14");
    return (
        <nav aria-label={t.tools} className={cn("flex-none bg-white", side ? "thin-scroll flex w-19 flex-col gap-0.5 overflow-y-auto border-r border-work-line p-1.5" : "grid grid-cols-5 gap-0.5 border-t border-work-line px-2 pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))]")}>
            {PHONE_TOOLS.map((name) => <Button key={name} variant="bare" size="bare" aria-pressed={home === name} onClick={() => toggle(name)} className={cn(button, "justify-start")}><Icon name={TOOL_ICONS[name]} size={22} />{t.tool[name]}</Button>)}
            <Button variant="bare" size="bare" aria-pressed={home === "more"} onClick={() => toggle("more")} className={cn(button, "justify-start")}><Icon name="grid" size={22} />{t.more}</Button>
        </nav>
    );
}

// 正面和背面的小图，停手以后再重画
function PageThumb({ page }: { page: number })
{
    const store = useStore(), doc = useEditor((state) => state.doc), [url, setUrl] = useState<string>(), side = doc.pages[page];
    useEffect(() =>
    {
        let here = true;
        const wait = window.setTimeout(() =>
        {
            const { doc: now } = store.state;
            paintPage(now, now.pages[page], { density: 100 / Math.max(now.width, now.height) }).then((canvas) => { if (here) setUrl(canvas.toDataURL("image/webp", 0.8)); }, () => {});
        }, 350);
        return () =>
        {
            here = false;
            window.clearTimeout(wait);
        };
    }, [store, side, page, doc.cut]);
    const ratio = doc.width / doc.height;
    return <span aria-hidden="true" className="hidden flex-none bg-white bg-cover shadow-[0_0_0_1px_var(--color-work-line)] @min-[700px]:block" style={{ width: ratio > 1 ? 40 : 34 * ratio, height: ratio > 1 ? 40 / ratio : 34, backgroundImage: url && `url(${url})` }} />;
}

export function Sides({ phone }: { phone: boolean })
{
    const store = useStore(), t = useWords("editor"), page = useEditor((state) => state.page), count = useEditor((state) => state.doc.pages.length);
    if (count < 2) return null;
    return (
        <OneOf aria-label={t.side} value={String(page)} onValueChange={(next) => store.turnPage(Number(next))} className={cn("flex", phone ? "gap-1.5" : "gap-2")}>
            {[t.front, t.backSide].map((name, i) => (
                <Toggle key={name} value={String(i)} className={cn("flex items-center gap-2 rounded-work bg-white text-[14px] leading-5 font-semibold shadow-[inset_0_0_0_1px_var(--color-work-line)] hover:bg-work-tile aria-pressed:shadow-[inset_0_0_0_2px_var(--color-work-blue)]", phone ? "h-11 px-3" : "h-11 px-3 @min-[700px]:pl-2")}>
                    {!phone && <PageThumb page={i} />}{name}
                </Toggle>
            ))}
        </OneOf>
    );
}

export function Foot()
{
    const store = useStore(), t = useWords("editor"), { zoom } = useEditor((state) => state.view);
    const [guides, snapping] = [useEditor((state) => state.guides), useEditor((state) => state.snapping)], percent = Math.round(zoom / REAL * 100);
    return (
        <footer className="@container border-t border-work-line bg-white">
            <div className="flex h-full items-center gap-2.5 px-3 text-[14px] whitespace-nowrap @min-[700px]:gap-3.5">
                <Sides phone={false} />
                <Checkbox className="text-[14px] @min-[700px]:ml-1" checked={guides} onCheckedChange={(on) => store.set({ guides: on })}>{t.guides}</Checkbox>
                <Checkbox className="text-[14px]" checked={snapping} onCheckedChange={(on) => store.set({ snapping: on })}>{t.snap}</Checkbox>
                <span className="flex-1" />
                <div className="flex items-center">
                    <Button variant="work-ghost" size="icon" aria-label={t.zoomOut} onClick={() => store.zoomTo(zoom / 1.25)}><Icon name="minus" size={16} /></Button>
                    <AgentInfo label={t.zoom} value={`${percent}%`} className="figures min-w-12 text-center font-semibold">{percent}%</AgentInfo>
                    <Button variant="work-ghost" size="icon" aria-label={t.zoomIn} onClick={() => store.zoomTo(zoom * 1.25)}><Icon name="plus" size={16} /></Button>
                    <Button variant="work-ghost" size="bare" aria-label={t.fitFull} onClick={store.fit} className="ml-1 h-11 px-2.5">{t.fit}</Button>
                </div>
            </div>
        </footer>
    );
}

// 手机上“更多”里的工具
export function MorePanel()
{
    const store = useStore(), t = useWords("editor"), guides = useEditor((state) => state.guides), wrong = useChecks().filter(({ ok }) => !ok).length;
    const tile = "relative h-20 flex-col gap-[7px] rounded-work bg-work-tile px-1 text-center text-[13px] leading-[18px] font-semibold hover:bg-[#e3e5e9] aria-pressed:bg-work-pick aria-pressed:text-work-blue";
    const drawers: [Drawer, IconName, string][] = [["layers", "layers", t.layers], ["check", "check", t.check], ["background", "background", t.tool.background], ["shapes", "shapes", t.tool.shapes], ["code", "qr", t.tool.code], ["files", "upload", t.tool.files]];
    return (
        <div className="grid grid-cols-3 gap-2">
            {drawers.map(([name, icon, label]) => (
                <Button key={name} variant="bare" size="bare" aria-label={name === "check" && wrong ? fill(t.warnings, wrong) : label} onClick={() => store.set({ drawer: name })} className={tile}>
                    <Icon name={icon} size={24} />{label}
                    {name === "check" && wrong > 0 && <span aria-hidden="true" className="figures absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-work-warn text-[12px] leading-4 text-white">{wrong}</span>}
                </Button>
            ))}
            <Button variant="bare" size="bare" onClick={() => store.set({ dialog: "preview", cropping: null })} className={tile}><Icon name="eye" size={24} />{t.preview}</Button>
            <Button variant="bare" size="bare" aria-label={t.download} onClick={() => store.set({ dialog: "download", cropping: null })} className={tile}><Icon name="download" size={24} />PDF</Button>
            <Button variant="bare" size="bare" aria-pressed={guides} onClick={() => store.set({ guides: !guides })} className={tile}><Icon name="guides" size={24} />{t.guides}</Button>
        </div>
    );
}
