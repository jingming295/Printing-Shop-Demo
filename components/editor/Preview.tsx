"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogCross, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { OneOf, Toggle } from "@/components/ui/toggle";
import { useWords } from "@/components/WordsProvider";
import { FOIL } from "@/constants/inks";
import { useEditor, useStore } from "@/lib/design/editor";
import { hasFoil, printedPages } from "@/lib/design/marks";
import { makePng, paintPage } from "@/lib/design/paint";
import { makePdf, saveBlob } from "@/lib/design/pdf";
import { cutPath } from "@/lib/design/shapes";
import type { Doc, Page } from "@/lib/design/types";
import { fill } from "@/lib/fill";
import { printRules } from "@/lib/print";
import { cn } from "@/lib/utils";

interface Print
{
    url: string;
    foil?: string; // 只有烫金的地方不透明，闪光照着它露出来
    width: number;
    height: number;
}

// 红包上金色的地方，另外做一张遮罩
function foilMask(canvas: HTMLCanvasElement)
{
    const copy = document.createElement("canvas");
    [copy.width, copy.height] = [canvas.width, canvas.height];
    const pen = copy.getContext("2d", { willReadFrequently: true })!, gold = [1, 3, 5].map((at) => parseInt(FOIL.slice(at, at + 2), 16));
    pen.drawImage(canvas, 0, 0);
    const pixels = pen.getImageData(0, 0, copy.width, copy.height), { data } = pixels;
    for (let i = 0; i < data.length; i += 4)
    {
        const far = Math.hypot(data[i] - gold[0], data[i + 1] - gold[1], data[i + 2] - gold[2]);
        data[i + 3] = Math.max(0, 1 - far / 70) * data[i + 3];
    }
    pen.putImageData(pixels, 0, 0);
    return copy.toDataURL("image/webp", 0.8);
}

async function printOf(doc: Doc, page: Page, gold: boolean): Promise<Print>
{
    const canvas = await paintPage(doc, page, { density: 1500 / Math.max(doc.width, doc.height) });
    return { url: canvas.toDataURL("image/webp", 0.92), foil: gold && hasFoil(page) ? foilMask(canvas) : undefined, width: canvas.width, height: canvas.height };
}

const SHEET = { width: 297, height: 420, edge: 8, gap: 4 }; // A3 上排贴纸，毫米

export function perSheet({ width, height }: Pick<Doc, "width" | "height">)
{
    const fit = (room: number, size: number) => Math.max(1, Math.floor((room - SHEET.edge * 2 + SHEET.gap) / (size + SHEET.gap)));
    return [fit(SHEET.width, width), fit(SHEET.height, height)];
}

// 一整张 A3：每一枚贴纸外面有一圈很细的刀线
async function sheetOf(doc: Doc): Promise<Print>
{
    const density = 1600 / SHEET.height, [across, down] = perSheet(doc), canvas = document.createElement("canvas");
    const one = await paintPage(doc, doc.pages[0], { density });
    [canvas.width, canvas.height] = [Math.round(SHEET.width * density), Math.round(SHEET.height * density)];
    const pen = canvas.getContext("2d")!;
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.scale(density, density);
    const [left, top] = [(SHEET.width - across * (doc.width + SHEET.gap) + SHEET.gap) / 2, (SHEET.height - down * (doc.height + SHEET.gap) + SHEET.gap) / 2];
    pen.strokeStyle = "rgb(22 24 29 / 0.28)";
    pen.lineWidth = 0.25;
    for (let i = 0; i < across * down; i++)
    {
        const [x, y] = [left + (i % across) * (doc.width + SHEET.gap), top + Math.floor(i / across) * (doc.height + SHEET.gap)];
        pen.drawImage(one, x, y, doc.width, doc.height);
        pen.save();
        pen.translate(x, y);
        pen.stroke(new Path2D(cutPath(doc.width, doc.height, doc.cut)));
        pen.restore();
    }
    return { url: canvas.toDataURL("image/webp", 0.92), width: canvas.width, height: canvas.height };
}

function Printed({ print, name, pair, cut }: { print?: Print; name: string; pair: boolean; cut: boolean })
{
    const { doc } = useStore().state, ratio = print ? print.width / print.height : doc.width / doc.height;
    return (
        <figure className="min-w-0 text-center">
            <div
                // 光跟着手走
                onPointerMove={(event) =>
                {
                    const { left, width } = event.currentTarget.getBoundingClientRect();
                    event.currentTarget.style.setProperty("--shine", `${110 - (event.clientX - left) / width * 120}%`);
                    event.currentTarget.dataset.held = "";
                }}
                onPointerLeave={(event) => { delete event.currentTarget.dataset.held; }}
                className={cn("group relative mx-auto", !cut && "shadow-page")}
                style={{ aspectRatio: ratio, width: `min(100%, calc(${pair && ratio > 1 ? 34 : 66}dvh * ${ratio}))` }}
            >
                {/* eslint-disable-next-line @next/next/no-img-element -- 刚画出来的图，只在这个页面里 */}
                {print && <img src={print.url} alt={name} className={cn("absolute inset-0 size-full", cut && "drop-shadow-[0_2px_5px_rgb(22_24_29/0.22)]")} />}
                {print?.foil && <span aria-hidden="true" className="foil-shine absolute inset-0" style={{ maskImage: `url(${print.foil})`, WebkitMaskImage: `url(${print.foil})` }} />}
            </div>
            <figcaption className="mt-3 text-[14px] leading-5 text-work-soft">{name}</figcaption>
        </figure>
    );
}

function PreviewContent()
{
    const store = useStore(), t = useWords("editor"), { doc } = store.state, { piece } = store.product;
    const pages = printedPages(doc), stickers = piece === "sheet";
    const [prints, setPrints] = useState<Print[]>([]), [sheet, setSheet] = useState<Print>(), [show, setShow] = useState("one");

    useEffect(() =>
    {
        let here = true;
        Promise.all(printedPages(doc).map((page) => printOf(doc, page, piece === "packet"))).then((made) => { if (here) setPrints(made); }, () => {});
        if (stickers) sheetOf(doc).then((made) => { if (here) setSheet(made); }, () => {});
        return () => { here = false; };
    }, [doc, piece, stickers]);

    const [across, down] = perSheet(doc);
    return (
        <>
            <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 pr-12">
                <div className="min-w-0 flex-1 basis-52">
                    <DialogTitle>{t.preview}</DialogTitle>
                    <DialogDescription>{show === "sheet" ? fill(t.perSheet, across * down) : t.previewText}</DialogDescription>
                </div>
                {stickers && (
                    <OneOf aria-label={t.preview} value={show} onValueChange={setShow} className="flex gap-1 rounded-work bg-work-tile p-1">
                        {([["one", t.previewOne], ["sheet", t.previewSheet]] as const).map(([value, label]) => <Toggle key={value} value={value} className="h-9 rounded-work px-3 text-[14px] leading-5 font-semibold aria-pressed:bg-white aria-pressed:shadow-work">{label}</Toggle>)}
                    </OneOf>
                )}
                <Button variant="work-outline" size="work" onClick={() => store.set({ dialog: "download" })}><Icon name="download" size={18} />{t.download}</Button>
            </div>
            <div className={cn("grid items-center gap-8 rounded-work bg-work-desk p-8 max-md:p-5", pages.length > 1 && doc.width < doc.height && "md:grid-cols-2")}>
                {show === "sheet"
                    ? <Printed print={sheet} name={t.previewSheet} pair={false} cut={false} />
                    : pages.map((page, i) => <Printed key={i} print={prints[i]} name={doc.pages.length > 1 ? (doc.pages.indexOf(page) ? t.backSide : t.front) : store.state.title} pair={pages.length > 1} cut={!!doc.cut} />)}
            </div>
        </>
    );
}

function DownloadContent()
{
    const store = useStore(), t = useWords("editor"), { doc, title, page } = store.state, [failed, setFailed] = useState(false);
    const { dpi } = printRules(doc.width, doc.height), name = title.trim() || t.blank;
    const make = async (work: () => Promise<void>) =>
    {
        setFailed(false);
        await work().catch(() => setFailed(true));
    };
    const pdf = () => make(async () => saveBlob(await makePdf(doc, { title: name, foil: store.product.piece === "packet", dpi }), `${name}.pdf`));
    const png = () => make(async () => saveBlob(await makePng(doc, doc.pages[page], dpi), `${name}${doc.pages.length > 1 ? ` ${page ? t.backSide : t.front}` : ""}.png`));
    const choice = "group w-full items-start justify-start gap-3.5 rounded-work border border-work-edge bg-white p-4 text-left hover:border-work-ink data-pending:opacity-60";
    return (
        <>
            <DialogTitle className="pr-12">{t.download}</DialogTitle>
            <DialogDescription className="mb-4">{t.stays}</DialogDescription>
            <div className="grid gap-2.5">
                {([["file", t.pdf, t.pdfText, pdf], ["photo", t.png, t.pngText, png]] as const).map(([icon, label, text, run]) => (
                    <Button key={label} variant="bare" size="bare" aria-label={label} onClick={run} className={choice}>
                        <Icon name={icon} size={24} className="mt-0.5" />
                        <span className="min-w-0 flex-1">
                            <span className="block text-[16px] leading-6 font-bold">{label}<span className="hidden font-normal text-work-soft group-data-pending:inline">, {t.making}</span></span>
                            <span className="block text-[14px] leading-5 text-work-soft">{text}</span>
                        </span>
                    </Button>
                ))}
            </div>
            {failed && <p role="alert" className="mt-3 font-semibold text-work-warn">{t.madeFail}</p>}
        </>
    );
}

// 预览和下载
export function Dialogs()
{
    const store = useStore(), t = useWords("editor"), dialog = useEditor((state) => state.dialog);
    return (
        <Dialog open={!!dialog} onOpenChange={(open) => { if (!open) store.set({ dialog: null }); }}>
            <DialogContent className={dialog === "preview" ? "w-[min(1040px,calc(100vw-32px))]" : "w-[min(480px,calc(100vw-32px))]"}>
                <DialogCross aria-label={t.close} className="absolute top-4 right-4 max-md:top-3 max-md:right-3" />
                {dialog === "preview" ? <PreviewContent /> : <DownloadContent />}
            </DialogContent>
        </Dialog>
    );
}
