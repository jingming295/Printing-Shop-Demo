"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { FileInputTrigger } from "@/components/ui/file-input";
import { Input } from "@/components/ui/input";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useLang, useWords } from "@/components/WordsProvider";
import { ART, ART_KINDS, type ArtInfo } from "@/constants/art";
import { makeDoc, templatesFor } from "@/constants/templates";
import { inkOn, useEditor, usePage, useStore } from "@/lib/design/editor";
import { goodWidth } from "@/lib/design/check";
import { code, shape, shapeHeight, sticker, words, type NewItem } from "@/lib/design/make";
import { paintSmall } from "@/lib/design/paint";
import { drawPattern, PATTERNS, type PatternName } from "@/lib/design/patterns";
import { useThumb } from "@/lib/design/pictures";
import { codePath } from "@/lib/design/qr";
import { patternOn } from "@/lib/design/recolor";
import { SHAPES, shapePath, type ShapeName } from "@/lib/design/shapes";
import { fill } from "@/lib/fill";
import { millimetres, num } from "@/lib/measure";
import { fullPhoto, printRules } from "@/lib/print";
import { deleteFile, getShop, readFiles } from "@/lib/store/shop";
import type { StoredFile } from "@/lib/store/types";
import { cn } from "@/lib/utils";
import { AnyColor, Inks } from "./Colors";
import { Heading, LineSample } from "./ObjectPanel";
import { FONT_LIST, fontLook, setFont, useTexts, WordsFields } from "./text";
import { useUploads } from "./Uploads";

export interface PanelProps
{
    phone: boolean;
}

const TILE = "grid min-w-0 place-items-center justify-normal rounded-work bg-work-tile hover:bg-[#e3e5e9] focus-visible:outline-offset-0!";
const NOTE = "text-[14px] leading-5 text-pretty text-work-soft";

// ---- 模板

const drawn = new Map<string, Promise<string>>();

// 模板的小图就是真的设计，连店名都是访客自己的
function useTemplatePicture(id: string)
{
    const { product, shopName } = useStore(), [url, setUrl] = useState<string>();
    const key = [product.id, product.width, product.height, id, shopName].join(" ");
    useEffect(() =>
    {
        let here = true;
        if (!drawn.has(key)) drawn.set(key, paintSmall(makeDoc(product, id, shopName), 340));
        drawn.get(key)!.then((picture) => { if (here) setUrl(picture); }, () => {});
        return () => { here = false; };
    }, [key, product, id, shopName]);
    return url;
}

function TemplateTile({ id, name, phone }: { id: string; name: string; phone: boolean })
{
    const { product } = useStore(), url = useTemplatePicture(id), t = useWords("editor");
    const { width, height } = useMemo(() => makeDoc(product, null, ""), [product]);
    return (
        <Toggle value={id} aria-label={fill(t.template, name)} className={cn("group text-left text-[13px] leading-[18px] font-semibold", phone && "w-31 flex-none")}>
            <span className="grid place-items-center overflow-hidden rounded-[2px] bg-work-tile bg-contain bg-center bg-no-repeat shadow-[0_0_0_1px_var(--color-work-line)] group-aria-pressed:shadow-[0_0_0_2px_#fff,0_0_0_4px_var(--color-work-blue)]" style={{ aspectRatio: `${width} / ${height}`, backgroundImage: url && `url(${url})` }} />
            <span className="mt-2 block">{name}</span>
        </Toggle>
    );
}

export function TemplatesPanel({ phone }: PanelProps)
{
    const store = useStore(), t = useWords("editor"), lang = useLang(), { product } = store;
    const now = useEditor((state) => state.doc.template) ?? "";
    const { width, height } = useEditor((state) => state.doc);
    const note = <p className={cn(NOTE, phone ? "mt-3" : "mb-3")}>{fill(t.fits, millimetres(lang, width, height))}</p>;
    return (
        <>
            {!phone && note}
            <OneOf aria-label={t.templates} value={now} onValueChange={(id) => store.switchTemplate(id || null)} className={phone ? "thin-scroll -mx-4.5 flex gap-2.5 overflow-x-auto px-4.5 py-1" : "grid grid-cols-2 gap-x-2 gap-y-3"}>
                {templatesFor(product).map(({ id, name }) => <TemplateTile key={id} id={id} name={name[lang]} phone={phone} />)}
                <Toggle value="" aria-label={fill(t.template, t.empty)} className={cn("group text-left text-[13px] leading-[18px] font-semibold", phone && "w-31 flex-none")}>
                    <span className="block rounded-[2px] bg-white shadow-[0_0_0_1px_var(--color-work-line)] group-aria-pressed:shadow-[0_0_0_2px_#fff,0_0_0_4px_var(--color-work-blue)]" style={{ aspectRatio: `${width} / ${height}` }} />
                    <span className="mt-2 block">{t.empty}</span>
                </Toggle>
            </OneOf>
            {phone && note}
        </>
    );
}

// ---- 文字

const READY: { text: string; font: string; weight?: number; size: string; lang?: string }[] = [
    { text: "Buka setiap hari", font: "Caprasimo", size: "text-[21px] leading-[22px]" },
    { text: "Jualan", font: "Shrikhand", size: "text-[26px] leading-7" },
    { text: "羊年大吉", font: "Noto Serif SC", weight: 900, size: "text-[24px] leading-7", lang: "zh" },
    { text: "RM 9.90", font: "Albert Sans", weight: 900, size: "text-[26px] leading-7" },
    { text: "Terima kasih", font: "Pacifico", size: "text-[21px] leading-8" },
    { text: "Beli 2 percuma 1", font: "Anton", size: "text-[21px] leading-7" },
    { text: "恭喜发财", font: "Dela Gothic One", size: "text-[22px] leading-7", lang: "zh" },
    { text: "Selamat Hari Raya", font: "El Messiri", weight: 700, size: "text-[20px] leading-6" },
];

// 放一段新的字，大小照着纸来
function useAddWords()
{
    const store = useStore(), t = useWords("editor");
    const add = (text: string, font: string, size: number, weight = 700) =>
    {
        const { width, height } = store.state.doc, ground = store.page.ground;
        // 用宽和高的平均，横的名片和竖的易拉架才都合适
        return store.put([words(text, 0, 0, width * 0.8, Math.sqrt(width * height) * size, { font, weight, color: inkOn(ground) })]);
    };
    return {
        add,
        heading: (font = "Caprasimo") => add(t.sample1, font, 0.1, 900),
        subheading: () => add(t.sample2, "Albert Sans", 0.055),
        body: () => add(t.sample3, "Albert Sans", 0.034, 400),
    };
}

export function TextPanel({ phone }: PanelProps)
{
    const t = useWords("editor"), { texts, change } = useTexts(), { add, heading, subheading, body } = useAddWords();
    const font = texts[0]?.font ?? "";
    // 没有选中文字时，按字体就是用它加一段新的
    const pickFont = (family: string) => (texts.length ? change(setFont(family)) : heading(family));

    if (phone)
    {
        return (
            <>
                {texts.length > 0 && (
                    <>
                        <WordsFields big />
                        <Heading className="mt-3.5">{t.font}</Heading>
                        <OneOf aria-label={t.fonts} value={font} onValueChange={pickFont} className="thin-scroll -mx-4.5 flex gap-2.5 overflow-x-auto px-4.5 pb-1">
                            {FONT_LIST.map(({ family, name, lang }) => <Toggle key={family} value={family} lang={lang} style={fontLook(family)} className="h-13 flex-none rounded-work border border-work-edge px-4 text-[19px] leading-[26px] whitespace-nowrap aria-pressed:border-work-blue aria-pressed:text-work-blue aria-pressed:shadow-[inset_0_0_0_1px_var(--color-work-blue)]">{name}</Toggle>)}
                        </OneOf>
                    </>
                )}
                <Heading className={texts.length ? "mt-3.5" : "mt-0"}>{t.addWords}</Heading>
                <div className="grid grid-cols-3 gap-2">
                    <Button variant="bare" size="bare" aria-label={t.heading1} onClick={() => heading()} className={cn(TILE, "h-13 text-[17px] font-black")}>{t.short1}</Button>
                    <Button variant="bare" size="bare" aria-label={t.heading2} onClick={() => subheading()} className={cn(TILE, "h-13 text-[15px] font-semibold")}>{t.short2}</Button>
                    <Button variant="bare" size="bare" aria-label={t.heading3} onClick={() => body()} className={cn(TILE, "h-13 text-[14px]")}>{t.short3}</Button>
                </div>
                <Ready add={add} />
            </>
        );
    }
    const button = "mb-2 h-12 w-full justify-start px-3.5 border-work-line";
    return (
        <>
            <Button variant="work-outline" size="bare" onClick={() => heading()} className={cn(button, "text-[22px] font-black")}>{t.heading1}</Button>
            <Button variant="work-outline" size="bare" onClick={() => subheading()} className={cn(button, "text-[16px]")}>{t.heading2}</Button>
            <Button variant="work-outline" size="bare" onClick={() => body()} className={cn(button, "text-[14px] font-normal")}>{t.heading3}</Button>
            <Heading>{t.fonts}</Heading>
            <OneOf aria-label={t.fonts} value={font} onValueChange={pickFont}>
                {FONT_LIST.map(({ family, name, lang }) => (
                    <Toggle key={family} value={family} className="group flex h-11 w-full items-center justify-between border-t border-work-line px-1 text-left hover:bg-work-tile focus-visible:-outline-offset-2! aria-pressed:text-work-blue">
                        <span lang={lang} style={fontLook(family)} className="text-[18px] leading-6">{name}</span>
                        <Icon name="check" size={18} weight={2.2} className="hidden group-aria-pressed:block" />
                    </Toggle>
                ))}
            </OneOf>
            <Ready add={add} />
        </>
    );
}

function Ready({ add }: { add: (text: string, font: string, size: number, weight?: number) => void })
{
    const t = useWords("editor");
    return (
        <>
            <Heading>{t.ready}</Heading>
            <div className="grid grid-cols-2 gap-2">
                {READY.map(({ text, font, weight, size, lang }) => (
                    <Button key={text} variant="bare" size="bare" aria-label={fill(t.addThis, text)} lang={lang} onClick={() => add(text, font, 0.1, weight)} style={fontLook(font)} className={cn(TILE, "h-22 px-2 text-center", size)}>{text}</Button>
                ))}
            </div>
        </>
    );
}

// ---- 贴纸

function StickerTile({ art }: { art: ArtInfo })
{
    const store = useStore(), t = useWords("editor"), lang = useLang(), { id, ratio, words: lines } = art, name = art.name[lang];
    const add = () =>
    {
        const { width, height } = store.state.doc, side = Math.min(width, height) * 0.4, wide = Math.min(side * Math.sqrt(ratio), Math.min(width, height) * 0.7);
        // 贴纸上的字另外放，才改得了
        const letters = (lines ?? []).map((line): NewItem => words(line.text, 0, line.y * wide, wide * 0.8, line.size * wide, { font: line.font, weight: line.weight ?? 400, color: line.color }));
        store.put([sticker(id, 0, 0, wide), ...letters]);
    };
    return (
        <Button variant="bare" size="bare" aria-label={fill(t.addThis, name)} title={name} onClick={add} className={cn(TILE, "h-20.5 p-[7px] max-desk:h-20")}>
            <span className="relative grid size-full min-h-0 place-items-center">
                {/* eslint-disable-next-line @next/next/no-img-element -- 自己的小 SVG，不用再压缩 */}
                <img src={`/art/${id}.svg`} alt="" loading="lazy" draggable={false} className="absolute inset-0 size-full object-contain" />
                {lines && (
                    <svg aria-hidden="true" viewBox={`-50 ${-50 / ratio} 100 ${100 / ratio}`} className="absolute inset-0 size-full">
                        {lines.map((line) => <text key={line.text} y={(line.y + line.size * 0.3) * 100} textAnchor="middle" fill={line.color} fontSize={line.size * 100} style={{ ...fontLook(line.font), fontWeight: line.weight ?? 400 }}>{line.text}</text>)}
                    </svg>
                )}
            </span>
        </Button>
    );
}

export function StickersPanel()
{
    const t = useWords("editor"), [asked, setAsked] = useState("");
    const want = asked.trim().toLowerCase();
    // 三种语言的名字都找得到
    const found = want ? ART.filter(({ kind, name, also = "" }) => kind && [...Object.values(name), t.art[kind], also].some((text) => text.toLowerCase().includes(want))) : null;
    const grid = "grid grid-cols-3 gap-1.5 max-desk:grid-cols-4 max-desk:gap-2";
    return (
        <>
            <label className="flex h-11 items-center gap-2 rounded-work bg-work-tile px-3 text-work-soft focus-within:shadow-[inset_0_0_0_2px_var(--color-work-blue)]">
                <Icon name="search" size={18} />
                <Input variant="bare" type="search" aria-label={t.searchLabel} placeholder={t.search} value={asked} onValueChange={setAsked} autoComplete="off" className="h-full border-0 bg-transparent text-[15px] leading-5 text-work-ink outline-none! placeholder:text-work-soft max-desk:text-[16px]" />
            </label>
            {found && (found.length ? <div className={cn(grid, "mt-4")}>{found.map((art) => <StickerTile key={art.id} art={art} />)}</div> : <p role="status" className={cn(NOTE, "mt-4")}>{t.nothing}</p>)}
            {!found && ART_KINDS.map((kind) => (
                <section key={kind} aria-label={t.art[kind]}>
                    <Heading className="max-desk:mt-3.5">{t.art[kind]}</Heading>
                    <div className={grid}>{ART.filter((art) => art.kind === kind).map((art) => <StickerTile key={art.id} art={art} />)}</div>
                </section>
            ))}
        </>
    );
}

// ---- 形状

export function ShapesPanel()
{
    const store = useStore(), t = useWords("editor");
    const add = (name: ShapeName, dash?: "dash" | "dot") =>
    {
        const { width, height } = store.state.doc, short = Math.min(width, height);
        if (name === "line") store.put([shape("line", 0, 0, width * 0.5, short * 0.012, "#1E1C1A", { dash })]);
        else store.put([shape(name, 0, 0, short * 0.32, shapeHeight(name, short * 0.32), "#CB3B27")]);
    };
    const lines = [["solid", t.solid], ["dash", t.dashed], ["dot", t.dotted]] as const;
    return (
        <>
            <div className="grid grid-cols-3 gap-1.5 max-desk:grid-cols-4 max-desk:gap-2">
                {SHAPES.filter((name) => name !== "line").map((name) => (
                    <Button key={name} variant="bare" size="bare" aria-label={fill(t.addThis, t.shape[name])} title={t.shape[name]} onClick={() => add(name)} className={cn(TILE, "h-20.5 max-desk:h-20")}>
                        <svg aria-hidden="true" viewBox="0 0 1 1" preserveAspectRatio="none" fill="currentColor" style={{ width: 50, height: shapeHeight(name, 50) }}><path d={shapePath(name)} fillRule={name === "ring" ? "evenodd" : undefined} /></svg>
                    </Button>
                ))}
            </div>
            <Heading>{t.lines}</Heading>
            <div className="grid grid-cols-3 gap-1.5 max-desk:gap-2">
                {lines.map(([dash, label]) => <Button key={dash} variant="bare" size="bare" aria-label={fill(t.addThis, label)} title={label} onClick={() => add("line", dash === "solid" ? undefined : dash)} className={cn(TILE, "h-13")}><LineSample dash={dash} /></Button>)}
            </div>
        </>
    );
}

// ---- 二维码

export function CodePanel()
{
    const store = useStore(), t = useWords("editor"), [asked, setAsked] = useState("");
    const { width, height } = store.state.doc, { code: least, safe } = printRules(width, height);
    const text = asked.trim(), made = codePath(text || "https://"), tooLong = !!text && !made;
    const add = () =>
    {
        const size = Math.min(least * 1.25, Math.min(width, height) - safe * 2);
        store.put([code(text, 0, 0, Math.max(size, 5))]);
        setAsked("");
    };
    return (
        <>
            <label htmlFor="code-text" className="mb-1.5 block text-[15px] leading-5 font-semibold">{t.codeAsk}</label>
            <Input id="code-text" variant="work" value={asked} onValueChange={setAsked} placeholder={t.codePlace} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={tooLong} onKeyDown={(event) => { if (event.key === "Enter" && text && made) add(); }} className="max-desk:text-[16px]" />
            <p role={tooLong ? "alert" : undefined} className={cn(NOTE, "mt-1.5", tooLong && "text-work-warn")}>{tooLong ? t.codeLong : t.codeHelp}</p>
            <div className="mt-3 grid place-items-center rounded-work bg-work-tile p-5 max-desk:p-3">
                <svg aria-hidden="true" viewBox={`-2 -2 ${(made?.size ?? 21) + 4} ${(made?.size ?? 21) + 4}`} className={cn("size-44 bg-white max-desk:size-28", !text && "opacity-30")}>{made && <path d={made.d} />}</svg>
            </div>
            <p className={cn(NOTE, "mt-3")}>{fill(t.codeSize, least)}</p>
            <Button variant="work" size="work" disabled={!text || tooLong} onClick={add} className="mt-3 w-full">{t.codeAdd}</Button>
        </>
    );
}

// ---- 背景

const GROUNDS = ["#F1D3C6", "#E0AE48", "#A9BFB0", "#DDC08A", "#F6F0E4", "#FFFFFF"];

function PatternSample({ name }: { name: PatternName })
{
    const { d, line } = useMemo(() => drawPattern({ name, color: "" }, { width: 60, height: 60, bleed: 12 }), [name]);
    return <svg aria-hidden="true" viewBox="0 0 60 60" preserveAspectRatio="xMidYMid slice" className="size-full"><path d={d} fill={line ? "none" : "#a9adb6"} stroke={line ? "#8d929c" : undefined} strokeWidth={line} /></svg>;
}

export function BackgroundPanel()
{
    const store = useStore(), t = useWords("editor"), { controller, aim } = useUploads();
    const { ground, pattern } = usePage(), cut = useEditor((state) => state.doc.cut);
    const setGround = (color: string) => store.changePage((page) =>
        // 花纹的颜色还是自动配的，就跟着底色换
        ({ ...page, ground: color, ...(page.pattern?.color === patternOn(page.ground) && { pattern: { ...page.pattern, color: patternOn(color) } }) }), "ground");
    const tile = cn(TILE, "h-20.5 overflow-hidden max-desk:h-18 aria-pressed:shadow-[inset_0_0_0_2px_var(--color-work-blue)] [&>svg]:pointer-events-none");
    return (
        <>
            {store.product.piece === "sheet" && (
                <>
                    <Heading className="mt-0">{t.cut}</Heading>
                    <OneOf aria-label={t.cut} value={cut ?? "straight"} onValueChange={(next) => store.change((doc) => ({ ...doc, cut: next === "straight" ? undefined : next as "round" | "soft" }))} className="mb-5 grid grid-cols-3 gap-1.5">
                        {(["round", "soft", "straight"] as const).map((one) => (
                            <Toggle key={one} value={one} className="grid h-18 place-items-center gap-1 rounded-work bg-work-tile pt-2.5 pb-2 text-[13px] leading-[18px] font-semibold aria-pressed:bg-work-pick aria-pressed:text-work-blue">
                                <span aria-hidden="true" className={cn("size-6.5 border-2 border-current", one === "round" ? "rounded-full" : one === "soft" && "rounded-[7px]")} />
                                {t.cuts[one]}
                            </Toggle>
                        ))}
                    </OneOf>
                </>
            )}
            <Heading className="mt-0">{t.pageColor}</Heading>
            <Inks label={t.pageColor} first={GROUNDS} value={ground} onChange={setGround} />
            <AnyColor label={t.pageColor} value={ground} onChange={setGround} />
            <Heading>{t.pattern}</Heading>
            <OneOf aria-label={t.pattern} value={pattern?.name ?? "none"} onValueChange={(name) => store.changePage((page) => ({ ...page, pattern: name === "none" ? undefined : { name: name as PatternName, color: page.pattern?.color ?? patternOn(page.ground) } }))} className="grid grid-cols-3 gap-1.5 max-desk:grid-cols-4 max-desk:gap-2">
                {PATTERNS.map((name) => <Toggle key={name} value={name} aria-label={t.patterns[name]} title={t.patterns[name]} className={tile}><PatternSample name={name} /></Toggle>)}
                <Toggle value="none" className={cn(tile, "px-1 text-center text-[13px] leading-[18px] font-semibold text-work-soft")}>{t.noPattern}</Toggle>
            </OneOf>
            {pattern && <AnyColor label={t.patternColor} value={pattern.color} onChange={(color) => store.changePage((page) => (page.pattern ? { ...page, pattern: { ...page.pattern, color } } : page), "pattern")} />}
            <Heading>{t.tool.photos}</Heading>
            <FileInputTrigger controller={controller} onClick={() => aim("ground")} className={buttonVariants({ variant: "work-outline", size: "work", className: "w-full border-work-line" })}><Icon name="photo" size={18} />{t.groundPhoto}</FileInputTrigger>
        </>
    );
}

// ---- 照片和我的文件

function useFiles()
{
    const { round } = useUploads(), [files, setFiles] = useState<StoredFile[]>(), [again, setAgain] = useState(0);
    useEffect(() =>
    {
        let here = true;
        readFiles().then((found) => { if (here) setFiles(found.sort((a, b) => b.made - a.made)); });
        return () => { here = false; };
    }, [round, again]);
    return { files, reread: () => setAgain((count) => count + 1) };
}

function DropZone({ icon, title, note, label }: { icon: "photo" | "upload"; title: string; note: string; label?: string })
{
    const { controller, aim } = useUploads();
    return (
        <FileInputTrigger controller={controller} aria-label={label} onClick={() => aim("add")} className="flex w-full flex-col items-center gap-2 rounded-work border border-dashed border-work-off bg-work-tile px-4 py-6 text-[15px] leading-5 font-semibold hover:bg-[#e3e5e9] max-desk:py-7">
            <Icon name={icon} size={26} />
            {title}
            <span className="text-[14px] leading-5 font-normal text-work-soft">{note}</span>
        </FileInputTrigger>
    );
}

export function PhotosPanel()
{
    const t = useWords("editor"), { files } = useFiles(), { width, height } = useEditor((state) => state.doc);
    return (
        <>
            <DropZone icon="photo" title={t.choosePhoto} note={t.dropPhoto} label={t.choosePhoto} />
            <p className={cn(NOTE, "mt-3")}>{fill(t.pixels, fullPhoto(width, height))}</p>
            {!!files?.length && (
                <>
                    <Heading>{t.yourPhotos}</Heading>
                    <div className="grid grid-cols-3 gap-1.5 max-desk:grid-cols-4 max-desk:gap-2">{files.map((file) => <PhotoTile key={file.id} file={file} />)}</div>
                </>
            )}
        </>
    );
}

function PhotoTile({ file }: { file: StoredFile })
{
    const t = useWords("editor"), { put } = useUploads(), url = useThumb(file.id);
    return (
        <Button variant="bare" size="bare" aria-label={fill(t.addThis, file.name)} title={file.name} onClick={() => put(file)} className={cn(TILE, "h-20.5 overflow-hidden bg-contain bg-center bg-no-repeat max-desk:h-20")} style={{ backgroundImage: url && `url(${url})` }} />
    );
}

export function FilesPanel()
{
    const t = useWords("editor"), { files, reread } = useFiles();
    return (
        <>
            <DropZone icon="upload" title={t.chooseFile} note={t.kindsOfFile} label={t.chooseFile} />
            <p className={cn(NOTE, "mt-3")}>{t.stays}</p>
            <Heading>{t.added}</Heading>
            {files && !files.length && <p className={NOTE}>{t.noFiles}</p>}
            <ul>{files?.map((file) => <FileRow key={file.id} file={file} onDelete={reread} />)}</ul>
        </>
    );
}

function FileRow({ file, onDelete }: { file: StoredFile; onDelete: () => void })
{
    const store = useStore(), t = useWords("editor"), { put } = useUploads(), url = useThumb(file.id);
    const { width, height } = useEditor((state) => state.doc), { dpi } = printRules(width, height);
    const good = file.type.includes("svg") ? t.sharpAlways : fill(t.sharpTo, num(file.width ?? 0), num(goodWidth(file.width ?? 0, dpi)));
    const [asked, setAsked] = useState(false);
    // 订单里的设计也算：账单上的印刷文件还要用到这张图
    const used = () =>
    {
        const { designs, orders } = getShop(), ordered = orders.flatMap(({ lines }) => lines);
        return [store.state, ...designs, ...ordered].some(({ doc }) => doc?.pages.some(({ items }) => items.some((item) => item.kind === "picture" && item.file === file.id)));
    };
    const remove = () => deleteFile(file.id)?.then(onDelete);
    return (
        <li className="border-t border-work-line py-2">
            <div className="flex items-center gap-1">
                <Button variant="bare" size="bare" aria-label={fill(t.addThis, file.name)} onClick={() => put(file)} className="min-w-0 flex-1 justify-start gap-3 rounded-work text-left hover:bg-work-tile">
                    <span aria-hidden="true" className="size-13 flex-none rounded-[2px] bg-work-tile bg-contain bg-center bg-no-repeat" style={{ backgroundImage: url && `url(${url})` }} />
                    <span className="min-w-0 flex-1 text-[14px] leading-5 font-semibold"><span className="block truncate">{file.name}</span><span className="block text-[13px] leading-[18px] font-normal text-work-soft">{good}</span></span>
                </Button>
                <Button variant="work-ghost" size="icon" aria-label={fill(t.deleteFile, file.name)} data-agent-confirm={fill(t.deleteFile, file.name)} onClick={() => (used() ? setAsked(true) : remove())}><Icon name="trash" size={18} /></Button>
            </div>
            {asked && (
                <div role="alert" className="mt-1.5 rounded-work bg-work-tile p-3 text-[14px] leading-5">
                    {t.deleteUsed}
                    <div className="mt-2 flex gap-2">
                        <Button variant="work" size="work" data-agent-confirm={fill(t.deleteFile, file.name)} onClick={remove}>{t.del}</Button>
                        <Button variant="work-outline" size="work" onClick={() => setAsked(false)}>{t.keep}</Button>
                    </div>
                </div>
            )}
        </li>
    );
}

