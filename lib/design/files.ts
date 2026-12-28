"use client";

import { printRules } from "@/lib/print";
import { saveFile } from "@/lib/store/shop";
import type { NewFile, StoredFile } from "@/lib/store/types";
import type { Doc } from "./types";

export const FILE_LIMIT = 50 * 1024 * 1024;
export const ACCEPT = ["application/pdf", "image/png", "image/jpeg", "image/webp", "image/svg+xml", ".pdf", ".png", ".jpg", ".jpeg", ".webp", ".svg"];

export type Trouble = "type" | "size" | "broken" | "locked" | "save";

// 读不了的文件：kind 是给访客看的哪一句话
export class FileTrouble extends Error
{
    kind: Trouble;

    constructor(kind: Trouble)
    {
        super(`The file could not be read: ${kind}`);
        this.kind = kind;
    }
}

export interface Upload
{
    pictures: StoredFile[]; // PDF 有正反两页时是两张
    size?: [width: number, height: number]; // PDF 一页本来多大，毫米
}

const POINT = 25.4 / 72;
const PDF_FILES = "/pdfjs/"; // scripts/pdf-files.mjs 从 pdfjs-dist 抄到 public 里的

async function readPicture(file: File, type: string): Promise<NewFile>
{
    const url = URL.createObjectURL(file), image = new Image();
    try
    {
        image.src = url;
        await image.decode();
    }
    catch
    {
        throw new FileTrouble("broken");
    }
    finally
    {
        URL.revokeObjectURL(url);
    }
    if (!image.naturalWidth || !image.naturalHeight) throw new FileTrouble("broken");
    return { name: file.name, type, data: file.type === type ? file : new Blob([file], { type }), width: image.naturalWidth, height: image.naturalHeight };
}

// SVG 要写明宽和高，不然有的浏览器画不出来；里面的程序一律拿掉
async function readSvg(file: File): Promise<NewFile>
{
    const root = new DOMParser().parseFromString(await file.text(), "image/svg+xml").documentElement;
    if (root.nodeName !== "svg") throw new FileTrouble("broken");
    root.querySelectorAll("script, foreignObject").forEach((element) => element.remove());
    // 连到别处的图片显示不出来，留着只会印出一个破图标
    root.querySelectorAll("image").forEach((element) =>
    {
        if (!(element.getAttribute("href") ?? element.getAttribute("xlink:href") ?? "").startsWith("data:")) element.remove();
    });
    const long = (name: string) => { const value = root.getAttribute(name); return value && !value.endsWith("%") ? parseFloat(value) : 0; };
    const [, , wide, high] = (root.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
    const [width, height] = [wide || long("width"), high || long("height")];
    if (!(width > 0 && height > 0)) throw new FileTrouble("broken");
    if (!root.hasAttribute("viewBox")) root.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const k = 1000 / Math.max(width, height);
    root.setAttribute("width", String(width * k));
    root.setAttribute("height", String(height * k));
    const data = new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" });
    return readPicture(new File([data], file.name, { type: data.type }), data.type);
}

const APPLE = typeof navigator !== "undefined" && /iPhone|iPad|Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const MOST = APPLE ? 16_000_000 : 28_000_000; // 画布的像素上限

// PDF 的每一页画成一张够细的图
async function readPdf(file: File, doc: Doc): Promise<{ pictures: NewFile[]; size: [number, number] }>
{
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = `${PDF_FILES}pdf.worker.min.mjs`;
    const task = pdfjs.getDocument({
        data: await file.arrayBuffer(),
        cMapUrl: `${PDF_FILES}cmaps/`, iccUrl: `${PDF_FILES}iccs/`, standardFontDataUrl: `${PDF_FILES}standard_fonts/`, wasmUrl: `${PDF_FILES}wasm/`,
        verbosity: 0,
    });
    try
    {
        const pdf = await task.promise, pictures: NewFile[] = [];
        let size: [number, number] = [0, 0];
        for (let number = 1; number <= Math.min(pdf.numPages, doc.pages.length); number++)
        {
            const page = await pdf.getPage(number), { width, height } = page.getViewport({ scale: 1 });
            if (number === 1) size = [width * POINT, height * POINT];
            // 会被拉大到整张纸时，按拉大以后的尺寸画
            const wanted = Math.max(doc.width, doc.height) / Math.max(width, height) / 25.4 * printRules(doc.width, doc.height).dpi;
            const viewport = page.getViewport({ scale: Math.min(wanted, Math.sqrt(MOST / (width * height))) });
            const canvas = document.createElement("canvas");
            [canvas.width, canvas.height] = [Math.round(viewport.width), Math.round(viewport.height)];
            // 没有印东西的地方留空，底色才透得出来
            await page.render({ canvas: null, canvasContext: canvas.getContext("2d")!, viewport, background: "rgba(0,0,0,0)", intent: "print" }).promise;
            const data = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
            if (!data) throw new FileTrouble("broken");
            pictures.push({ name: number > 1 ? `${file.name} (${number})` : file.name, type: "image/png", data, width: canvas.width, height: canvas.height });
        }
        return { pictures, size };
    }
    catch (error)
    {
        if (error instanceof FileTrouble) throw error;
        throw new FileTrouble((error as Error | null)?.name === "PasswordException" ? "locked" : "broken");
    }
    finally
    {
        task.destroy();
    }
}

// 有的系统不报文件类型，看开头几个字节最准
async function typeOf(file: File)
{
    const bytes = new Uint8Array(await file.slice(0, 1024).arrayBuffer()), text = new TextDecoder("latin1").decode(bytes);
    if (text.includes("%PDF-")) return "application/pdf";
    if (bytes[0] === 0x89 && text.startsWith("PNG", 1)) return "image/png";
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
    if (text.startsWith("RIFF") && text.startsWith("WEBP", 8)) return "image/webp";
    if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name) || /<svg[\s>]/.test(text)) return "image/svg+xml";
    return "";
}

// 只收图片，不存
export async function readImage(file: File)
{
    if (file.size > FILE_LIMIT) throw new FileTrouble("size");
    const type = await typeOf(file);
    if (!type || type === "application/pdf") throw new FileTrouble("type");
    return type === "image/svg+xml" ? readSvg(file) : readPicture(file, type);
}

// 读一个文件，存进浏览器
export async function readUpload(file: File, doc: Doc): Promise<Upload>
{
    if (file.size > FILE_LIMIT) throw new FileTrouble("size");
    if (await typeOf(file) !== "application/pdf") return { pictures: [await saveFile(await readImage(file))] };
    const { pictures, size } = await readPdf(file, doc);
    return { pictures: await Promise.all(pictures.map(saveFile)), size };
}
