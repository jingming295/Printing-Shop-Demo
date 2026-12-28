"use client";

import { FileInputTrigger } from "@/components/ui/file-input";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { Icon, type IconName } from "@/components/Icon";
import { useWords } from "@/components/WordsProvider";
import { useStoredFile } from "@/hooks/useStoredFile";
import { getArt, useArt } from "@/lib/design/art";
import { sharpWidth } from "@/lib/design/check";
import { useEditor, usePicked, useStore, type Side } from "@/lib/design/editor";
import { boxOf, unite } from "@/lib/design/geometry";
import { scaleItem } from "@/lib/design/make";
import { heightOf } from "@/lib/design/marks";
import { colorsIn, paintSlot } from "@/lib/design/recolor";
import type { CodeItem, Item, Look, PictureItem, ShapeItem } from "@/lib/design/types";
import { fill } from "@/lib/fill";
import { num } from "@/lib/measure";
import { printRules } from "@/lib/print";
import { cn } from "@/lib/utils";
import { ColorSwatch } from "./Colors";
import { useNames, usePickedName } from "./names";
import { artOf, IconButton } from "./ObjectBar";
import { Range } from "./Range";
import { TextSettings, WordsFields } from "./text";
import { useUploads } from "./Uploads";

const SIDES: [Side, IconName][] = [["left", "left-edge"], ["center", "center-line"], ["right", "right-edge"], ["top", "top-edge"], ["middle", "middle-line"], ["bottom", "bottom-edge"]];

export const Heading = ({ className, ...props }: React.ComponentProps<"h3">) => <h3 className={cn("mt-5 mb-2 font-sans text-[13px] leading-[18px] font-semibold text-work-soft", className)} {...props} />;

const tidy = (value: number) => Math.round(value * 10) / 10 || 0;

// 改宽或改高，左上角不动。图和贴纸不会变形
function sized(item: Item, width: number | null, height: number | null): Item
{
    let next: Item;
    if (item.kind === "shape") next = { ...item, width: width ?? item.width, height: height ?? item.height };
    else if (item.kind === "text") next = { ...item, width: width ?? item.width, ...(height && item.fit && { fit: height }) };
    else next = { ...scaleItem(item, width ? width / item.width : height! / heightOf(item)), x: item.x, y: item.y };
    const [before, after] = [boxOf(item), boxOf(next)];
    return { ...next, x: next.x + before.left - after.left, y: next.y + before.top - after.top };
}

// 位置、大小、角度、不透明度
function Fields()
{
    const store = useStore(), t = useWords("editor"), picked = usePicked(), ids = picked.map(({ id }) => id);
    const { width: pageWidth, height: pageHeight } = useEditor((state) => state.doc);
    const box = unite(picked.map(boxOf)), [first] = picked, one = picked.length === 1, locked = picked.every((item) => item.locked);
    const [width, height] = one ? [first.width, heightOf(first)] : [box.right - box.left, box.bottom - box.top];
    const reach = Math.max(pageWidth, pageHeight) * 3, tag = (name: string) => `${name} ${ids.join()}`;
    const millimetre = { format: { style: "unit", unit: "millimeter", maximumFractionDigits: 1 } as const, step: 0.5, largeStep: 10, smallStep: 0.1, disabled: locked };

    const move = (dx: number, dy: number, name: string) => store.changeItems(ids, (item) => (item.locked ? item : { ...item, x: item.x + dx, y: item.y + dy }), tag(name));
    const resize = (w: number | null, h: number | null, name: string) =>
    {
        const k = w ? w / width : h! / height;
        store.changeItems(ids, (item) => (item.locked ? item : one ? sized(item, w, h) : scaleItem(item, k, box.left * (1 - k), box.top * (1 - k))), tag(name));
    };
    return (
        <div className="grid grid-cols-2 gap-1.5">
            <NumberInput aria-label={t.x} prefix="X" min={-reach} max={reach} {...millimetre} value={tidy(box.left)} onValueChange={(value) => { if (value !== null) move(value - box.left, 0, "x"); }} />
            <NumberInput aria-label={t.y} prefix="Y" min={-reach} max={reach} {...millimetre} value={tidy(box.top)} onValueChange={(value) => { if (value !== null) move(0, value - box.top, "y"); }} />
            <NumberInput aria-label={t.w} prefix={t.wide} min={0.5} max={reach} {...millimetre} value={tidy(width)} onValueChange={(value) => { if (value) resize(value, null, "w"); }} />
            <NumberInput aria-label={t.h} prefix={t.high} min={0.5} max={reach} {...millimetre} disabled={locked || (one && first.kind === "text" && !first.fit)} value={tidy(height)} onValueChange={(value) => { if (value) resize(null, value, "h"); }} />
            <NumberInput aria-label={t.turn} prefix={t.turn} min={-180} max={180} step={1} largeStep={15} disabled={locked} format={{ style: "unit", unit: "degree", unitDisplay: "narrow", maximumFractionDigits: 1 }} value={tidy(first.turn)} onValueChange={(value) => { if (value !== null) store.turnTo(value, "turn"); }} />
            <NumberInput aria-label={t.opacity} prefix={t.opacity} min={0} max={1} step={0.01} largeStep={0.1} disabled={locked} format={{ style: "percent" }} value={first.fade ?? 1} onValueChange={(value) => { if (value !== null) store.patch({ fade: value < 1 ? value : undefined }, "fade"); }} />
        </div>
    );
}

// 用到的颜色。一个对象按它自己的分格，几个就把一样的颜色并在一起
function ColorsIn()
{
    const store = useStore(), t = useWords("editor"), picked = usePicked(), ids = picked.map(({ id }) => id);
    const [first] = picked;
    useArt(first.kind === "sticker" ? first.art : undefined);
    const single = picked.length === 1 ? colorsIn(first, artOf(first)) : null;
    const colors = single ?? [...new Set(picked.flatMap((item) => colorsIn(item, artOf(item))).map(({ color }) => color.toUpperCase()))].slice(0, 12).map((color) => ({ slot: color, color }));
    if (!colors.length) return null;

    const paint = (slot: string, from: string, color: string) => store.changeItems(ids, (item) =>
    {
        if (single) return paintSlot(item, slot, color);
        return colorsIn(item, item.kind === "sticker" ? getArt(item.art) : undefined).filter((one) => one.color.toUpperCase() === from.toUpperCase()).reduce((next, one) => paintSlot(next, one.slot, color), item);
    }, `color ${slot} ${ids.join()}`);
    return (
        <>
            <Heading>{t.colorsIn}</Heading>
            <div className="grid grid-cols-6 gap-1.5">
                {colors.map(({ slot, color }, i) => <ColorSwatch key={single ? slot : i} label={fill(t.colorOf, i + 1)} value={color} onChange={(next) => paint(slot, color, next)} />)}
            </div>
        </>
    );
}

function ShapeSettings({ item }: { item: ShapeItem })
{
    const store = useStore(), t = useWords("editor"), short = Math.min(item.width, item.height);
    const patch = (change: Partial<ShapeItem>, tag?: string) => store.patch(change, tag);
    const millimetre = (value: number) => `${tidy(value)} mm`;
    if (item.shape === "line")
    {
        return (
            <>
                <Range label={t.thick} value={item.height} min={0.1} max={Math.max(10, item.width / 10)} step={0.1} show={millimetre(item.height)} onChange={(height) => patch({ height }, "thick")} className="mt-2" />
                <OneOf aria-label={t.lines} value={item.dash ?? "solid"} onValueChange={(dash) => patch({ dash: dash === "solid" ? undefined : dash as ShapeItem["dash"] })} className="mt-1 grid grid-cols-3 gap-1.5">
                    {(["solid", "dash", "dot"] as const).map((dash) => (
                        <Toggle key={dash} value={dash} aria-label={{ solid: t.solid, dash: t.dashed, dot: t.dotted }[dash]} className="grid h-11 place-items-center rounded-work bg-work-tile aria-pressed:bg-work-pick aria-pressed:text-work-blue"><LineSample dash={dash} /></Toggle>
                    ))}
                </OneOf>
            </>
        );
    }
    return (
        <>
            <Checkbox className="mt-1" checked={!!item.line} onCheckedChange={(on) => patch({ line: on ? short / 12 : undefined, dash: undefined })}>{t.outline}</Checkbox>
            {item.line && <Range label={t.thick} value={item.line} min={0.1} max={short / 3} step={0.1} show={millimetre(item.line)} onChange={(line) => patch({ line }, "thick")} />}
            {item.shape === "square" && <Range label={t.round} value={item.round ?? 0} min={0} max={short / 2} step={short / 100} show={millimetre(item.round ?? 0)} onChange={(round) => patch({ round: round || undefined }, "round")} />}
        </>
    );
}

export function LineSample({ dash }: { dash: "solid" | "dash" | "dot" })
{
    return (
        <svg width="62" height="8" viewBox="0 0 62 8" aria-hidden="true" stroke="currentColor">
            {dash === "dot" ? <path d="M4 4H60" strokeWidth="6" strokeLinecap="round" strokeDasharray="0 10" /> : <path d="M0 4H62" strokeWidth="4" strokeDasharray={dash === "dash" ? "11 6" : undefined} />}
        </svg>
    );
}

function PictureSettings({ item, phone }: { item: PictureItem; phone: boolean })
{
    const store = useStore(), t = useWords("editor"), { controller, aim } = useUploads(), file = useStoredFile(item.file);
    const { width, height } = useEditor((state) => state.doc), most = file ? sharpWidth(item, file, printRules(width, height).dpi) : Infinity;
    const look = (change: Partial<Look>, tag?: string) => store.changeItems([item.id], (one) => (one.kind === "picture" ? { ...one, look: { ...one.look, ...change } } : one), tag && `${tag} ${item.id}`);
    const { light = 0, contrast = 0, color = 0, clear, ink } = item.look ?? {};
    const second = "px-2 text-[14px]";
    return (
        <>
            {item.width > most && (
                <p className="mt-3 grid grid-cols-[20px_1fr] gap-x-2 text-[14px] leading-5 font-semibold">
                    <Icon name="warn" size={18} className="text-work-warn" />
                    {t.checks.blurry}
                    <span className="col-start-2 font-normal text-work-soft">{fill(t.checks.blurryHelp, num(most))}</span>
                </p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-1.5">
                <Button variant="work-outline" size="work" className={second} onClick={() => store.set({ cropping: item.id, ...(phone && { drawer: null }) })}><Icon name="crop" size={18} />{t.crop}</Button>
                <Button variant="work-outline" size="work" className={second} onClick={() => store.fillPage(item.id)}><Icon name="background" size={18} />{t.fill}</Button>
                <FileInputTrigger controller={controller} onClick={() => aim({ replace: item.id })} className={buttonVariants({ variant: "work-outline", size: "work", className: cn(second, "col-span-2") })}><Icon name="swap" size={18} />{t.replace}</FileInputTrigger>
            </div>
            <Checkbox className="mt-1.5" checked={!!clear} onCheckedChange={(on) => look({ clear: on || undefined })}>{t.clear}</Checkbox>
            <Range label={t.light} value={light} min={-100} max={100} onChange={(value) => look({ light: value || undefined }, "light")} />
            <Range label={t.contrast} value={contrast} min={-100} max={100} onChange={(value) => look({ contrast: value || undefined }, "contrast")} />
            {!ink && <Range label={t.color} value={color} min={-100} max={100} onChange={(value) => look({ color: value || undefined }, "color")} />}
            {(light || contrast || color || clear || ink) && <Button variant="work-outline" size="work" className="mt-2 w-full" onClick={() => store.patch({ look: undefined } as Partial<Item>)}>{t.reset}</Button>}
        </>
    );
}

function CodeSettings({ item }: { item: CodeItem })
{
    const store = useStore(), t = useWords("editor");
    return (
        <>
            <Input variant="work" aria-label={t.codeText} value={item.text} onValueChange={(text) => store.patch({ text }, "words")} className="mt-3" />
            <Checkbox className="mt-1" checked={!!item.ground} onCheckedChange={(on) => store.patch({ ground: on ? "#FFFFFF" : undefined })}>{t.codeBack}</Checkbox>
        </>
    );
}

function Arrange()
{
    const store = useStore(), t = useWords("editor"), picked = usePicked();
    const grouped = !!picked[0].group && picked.every(({ group }) => group === picked[0].group);
    return (
        <div role="group" aria-label={t.order} className="flex justify-between">
            <IconButton icon="up" label={t.up} onClick={() => store.order("up")} />
            <IconButton icon="down-one" label={t.down} onClick={() => store.order("down")} />
            <IconButton icon="behind" label={t.toBack} onClick={() => store.order("back")} />
            {grouped
                ? <IconButton icon="ungroup" label={t.ungroup} onClick={store.ungroup} />
                : <IconButton icon="group" label={t.group} disabled={picked.length < 2} onClick={store.group} />}
        </div>
    );
}

// 选中一个对象时的全部设置。电脑上在右边，手机上在抽屉里
export function ObjectPanel({ phone }: { phone: boolean })
{
    const store = useStore(), t = useWords("editor"), picked = usePicked(), names = useNames(), title = usePickedName();
    if (!picked.length) return null;

    const [first] = picked, one = picked.length === 1 ? first : null, locked = picked.every((item) => item.locked);
    const texts = !locked && picked.some(({ kind }) => kind === "text");
    const place = (
        <>
            {phone && <Heading>{t.place}</Heading>}
            <Fields />
            {!locked && (
                <>
                    <div role="group" aria-label={t.place} className="mt-2 flex justify-between">
                        {SIDES.map(([side, icon]) => <IconButton key={side} icon={icon} label={t.align[side]} onClick={() => store.align(side)} />)}
                    </div>
                    <Arrange />
                </>
            )}
        </>
    );
    const own = !locked && (
        <>
            {texts && <div className={phone ? "" : "mt-3"}><WordsFields /><TextSettings phone={phone} /></div>}
            {one?.kind === "picture" && <PictureSettings item={one} phone={phone} />}
            {one?.kind === "shape" && <ShapeSettings item={one} />}
            {one?.kind === "code" && <CodeSettings item={one} />}
        </>
    );
    return (
        <section aria-label={title}>
            {!phone && (
                <h2 className="mb-3 font-sans">
                    {one
                        ? <Input variant="bare" aria-label={t.renameLayer} value={one.label ?? names.get(one.id)!} maxLength={40} autoComplete="off" onValueChange={(label) => store.patch({ label }, "label")} onBlur={() => { if (one.label !== undefined && !one.label.trim()) store.patch({ label: undefined }, "label"); }} className="h-6 rounded-[2px] bg-transparent text-[18px] leading-6 font-bold outline-offset-4!" />
                        : <span className="block truncate text-[18px] leading-6 font-bold">{title}</span>}
                </h2>
            )}
            {phone ? <>{!locked && <ColorsIn />}{own}{place}</> : <>{place}{own}{!locked && <ColorsIn />}</>}
        </section>
    );
}
