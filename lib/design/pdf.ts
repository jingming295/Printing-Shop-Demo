"use client";

import { FOIL } from "@/constants/inks";
import { letteringOf } from "@/constants/lettering";
import { SITE_NAME } from "@/config/site";
import { LETTERING } from "@/lib/fonts.generated";
import { findSlices } from "@/lib/letters";
import { openFace, type Face } from "./font";
import { groundMarks, itemMatrix, marksOf, printedPages, SLANT, type LettersMark, type Mark, type PictureMark } from "./marks";
import { readyPages } from "./paint";
import { movePath, readPath, type Matrix, type Segment } from "./path";
import { drawPicture } from "./pictures";
import { cutPath } from "./shapes";
import { fontStack, hanWeight, latinOf } from "./text";
import type { Doc } from "./types";

const POINT = 72 / 25.4;
const SLUG = 8; // 出血外面再留多少毫米放裁切记号

const n = (value: number) => String(Number(value.toFixed(3)));
const text = (value: string) => new TextEncoder().encode(value);

// ---- 文件本身：一个个编了号的对象，最后一张目录说每个对象从第几个字节开始

class Paper
{
    private parts: (Uint8Array<ArrayBuffer> | null)[] = [];

    reserve = () => this.parts.push(null);

    put(id: number, body: string)
    {
        this.parts[id - 1] = text(`${id} 0 obj\n${body}\nendobj\n`);
        return id;
    }

    add = (body: string) => this.put(this.reserve(), body);

    async stream(dictionary: string, data: Uint8Array<ArrayBuffer>, packed = false)
    {
        const id = this.reserve();
        let [bytes, filter] = [data, ""];
        if (!packed && typeof CompressionStream !== "undefined")
        {
            bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
            filter = " /Filter /FlateDecode";
        }
        const [head, tail] = [text(`${id} 0 obj\n<< ${dictionary}${filter} /Length ${bytes.length} >>\nstream\n`), text("\nendstream\nendobj\n")];
        const whole = new Uint8Array(head.length + bytes.length + tail.length);
        whole.set(head);
        whole.set(bytes, head.length);
        whole.set(tail, head.length + bytes.length);
        this.parts[id - 1] = whole;
        return id;
    }

    save(root: number, info: number)
    {
        const head = new Uint8Array([...text("%PDF-1.6\n%"), 0xe2, 0xe3, 0xcf, 0xd3, 10]);
        let at = head.length, table = `xref\n0 ${this.parts.length + 1}\n0000000000 65535 f \n`;
        for (const part of this.parts)
        {
            table += `${String(at).padStart(10, "0")} 00000 n \n`;
            at += part!.length;
        }
        const tail = text(`${table}trailer\n<< /Size ${this.parts.length + 1} /Root ${root} 0 R /Info ${info} 0 R >>\nstartxref\n${at}\n%%EOF\n`);
        return new Blob([head, ...this.parts as Uint8Array<ArrayBuffer>[], tail], { type: "application/pdf" });
    }
}

const quoted = (value: string) =>
    `<FEFF${Array.from({ length: value.length }, (_, i) => value.charCodeAt(i).toString(16).padStart(4, "0")).join("").toUpperCase()}>`;

// ---- 一页上的东西

function outline(segments: Segment[])
{
    return segments.map((segment) => (segment[0] === "Z" ? "h" : `${segment.slice(1).map((value) => n(value as number)).join(" ")} ${segment[0].toLowerCase()}`)).join("\n");
}

const matrix = (m: Matrix) => `${m.map((value) => String(Number(value.toFixed(6)))).join(" ")} cm`;

class Painter
{
    images = new Map<string, number>();
    fades = new Map<number, number>();
    layers: number[] = [];

    constructor(private file: Paper, private foil: number | null, private dpi: number) {}

    color(value: string, stroke = false)
    {
        // 烫金单独一版，不和其他颜色混在一起
        if (this.foil && value.toUpperCase() === FOIL) return stroke ? "/Foil CS 1 SCN" : "/Foil cs 1 scn";
        const [r, g, b] = [1, 3, 5].map((at) => n(parseInt(value.slice(at, at + 2), 16) / 255));
        return `${r} ${g} ${b} ${stroke ? "RG" : "rg"}`;
    }

    fade(value: number)
    {
        if (!this.fades.has(value)) this.fades.set(value, this.file.add(`<< /Type /ExtGState /ca ${n(value)} /CA ${n(value)} >>`));
        return `/G${this.fades.get(value)} gs`;
    }

    async letters({ letters, y, font, weight, size, color, slant }: LettersMark)
    {
        const latin = latinOf(font, weight), { file } = LETTERING.find((item) => item.family === latin.family && item.weight === latin.weight)!;
        const chinese = await findSlices(letteringOf(font).han, hanWeight(font, weight), letters.map(({ char }) => char).join(""));
        const faces: Face[] = await Promise.all([openFace(file), ...chinese.map(({ url }) => openFace(url))]);
        const lean: Matrix = slant ? [1, 0, -SLANT, 1, SLANT * y, 0] : [1, 0, 0, 1, 0, 0];
        const out: string[] = [], drawn: string[] = [];
        for (const { char, x, y: at, turn } of letters)
        {
            const angle = turn * Math.PI / 180, [cos, sin] = [Math.cos(angle), Math.sin(angle)];
            const glyphs = [...char].map((part) => faces.find((face) => face.has(part))?.glyph(part));
            if (glyphs.length === 1 && glyphs[0])
            {
                const { path, unitsPerEm } = glyphs[0], k = size / unitsPerEm;
                if (path.length) out.push(outline(movePath(movePath(path, [cos * k, sin * k, sin * k, -cos * k, x, at]), lean)));
            }
            // 字体里没有的字（表情、淡米尔文、爪夷文）照屏幕上的样子印成图
            else if (char.trim()) drawn.push(`q\n${matrix(lean)}\n${matrix([cos, sin, -sin, cos, x, at])}\n${await this.letterPicture(char, font, weight, size, color)}\nQ`);
        }
        return [out.length ? `${this.color(color)}\n${out.join("\n")}\nf` : "", ...drawn].filter(Boolean).join("\n");
    }

    async letterPicture(char: string, font: string, weight: number, size: number, color: string)
    {
        const pen = document.createElement("canvas").getContext("2d")!, em = Math.min(1200, size / 25.4 * Math.max(300, this.dpi));
        const write = () =>
        {
            pen.font = `${weight} ${em}px ${fontStack(font)}`;
            pen.fillStyle = color;
        };
        write();
        const { actualBoundingBoxLeft: left, actualBoundingBoxRight: right, actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText(char);
        [pen.canvas.width, pen.canvas.height] = [Math.max(1, Math.ceil(left + right) + 4), Math.max(1, Math.ceil(up + down) + 4)];
        write();
        pen.fillText(char, left + 2, up + 2);
        const id = await this.image(pen.canvas), k = size / em, { width, height } = pen.canvas;
        this.images.set(`${font} ${weight} ${size} ${color} ${char}`, id);
        return `${matrix([width * k, 0, 0, -height * k, -(left + 2) * k, (height - up - 2) * k])}\n/I${id} Do`;
    }

    // 有透明的地方就另外存一张深浅图，没有就存成 JPEG
    async image(canvas: HTMLCanvasElement)
    {
        const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
        const base = `/Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /BitsPerComponent 8`;
        let clear = false;
        for (let i = 3; i < data.length && !clear; i += 4) clear = data[i] < 255;
        if (!clear)
        {
            const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.93));
            return this.file.stream(`${base} /ColorSpace /DeviceRGB /Filter /DCTDecode`, new Uint8Array(await blob!.arrayBuffer()), true);
        }
        const [colors, alpha] = [new Uint8Array(data.length / 4 * 3), new Uint8Array(data.length / 4)];
        for (let i = 0, k = 0, c = 0; i < data.length; i += 4)
        {
            colors[c++] = data[i];
            colors[c++] = data[i + 1];
            colors[c++] = data[i + 2];
            alpha[k++] = data[i + 3];
        }
        const mask = await this.file.stream(`${base} /ColorSpace /DeviceGray`, alpha);
        return this.file.stream(`${base} /ColorSpace /DeviceRGB /SMask ${mask} 0 R`, colors);
    }

    async picture({ file, width, height, crop, look }: PictureMark)
    {
        const key = JSON.stringify([file, width, height, crop, look]);
        if (!this.images.has(key))
        {
            // 比要求的再细一点，但不会比原图更大
            const canvas = await drawPicture(file, crop, look, width / 25.4 * this.dpi * 1.2, height / 25.4 * this.dpi * 1.2).catch(() => null);
            if (!canvas) return "";
            this.images.set(key, await this.image(canvas));
        }
        // 图片在 PDF 里是从下往上放的
        return `q\n${matrix([width, 0, 0, -height, -width / 2, height / 2])}\n/I${this.images.get(key)} Do\nQ`;
    }

    async marks(marks: Mark[])
    {
        const out: string[] = [];
        for (const mark of marks)
        {
            if (mark.kind === "letters") out.push(await this.letters(mark));
            else if (mark.kind === "picture") out.push(await this.picture(mark));
            else
            {
                const paint = mark.fill && mark.stroke ? (mark.even ? "B*" : "B") : mark.fill ? (mark.even ? "f*" : "f") : "S";
                out.push([
                    "q",
                    mark.at && matrix(mark.at),
                    mark.fill && this.color(mark.fill),
                    mark.stroke && `${this.color(mark.stroke, true)}\n${n(mark.width ?? 1)} w ${mark.round ? "1 J 1 j" : "0 J 0 j"} [${(mark.dash ?? []).map(n).join(" ")}] 0 d`,
                    outline(readPath(mark.d)),
                    paint,
                    "Q",
                ].filter(Boolean).join("\n"));
            }
        }
        return out.filter(Boolean).join("\n");
    }

    resources(extra: string[] = [])
    {
        const names = (letter: string, ids: Iterable<number>) => [...ids].map((id) => `/${letter}${id} ${id} 0 R`).join(" ");
        const spaces = [this.foil && `/Foil ${this.foil} 0 R`, ...extra].filter(Boolean).join(" ");
        return `<< /XObject << ${names("I", this.images.values())} ${names("L", this.layers)} >> /ExtGState << ${names("G", this.fades.values())} >> /ColorSpace << ${spaces} >> >>`;
    }
}

interface PdfOptions
{
    title: string;
    foil: boolean; // 红包和青包：金色是烫金
    dpi: number;
}

// 能直接送印的 PDF：带出血和裁切记号，字都是路径
export async function makePdf(doc: Doc, { title, foil, dpi }: PdfOptions)
{
    const file = new Paper();
    const [root, pages] = [file.reserve(), file.reserve()];
    const ink = (name: string, [r, g, b]: number[]) =>
        file.add(`[/Separation /${name} /DeviceRGB << /FunctionType 2 /Domain [0 1] /C0 [1 1 1] /C1 [${n(r)} ${n(g)} ${n(b)}] /N 1 >>]`);
    const gold = foil ? ink("Gold#20Foil", [0.886, 0.714, 0.353]) : null;
    const knife = doc.cut ? ink("CutContour", [0.93, 0, 0.55]) : null;
    const printed = printedPages(doc), artOf = await readyPages(printed);
    const { width, height, bleed } = doc, edge = bleed + SLUG;
    const [W, H] = [(width + edge * 2) * POINT, (height + edge * 2) * POINT];
    const box = (over: number) => `[${[edge - over, edge - over, edge + width + over, edge + height + over].map((value) => n(value * POINT)).join(" ")}]`;
    const kids: number[] = [];

    for (const page of printed)
    {
        const painter = new Painter(file, gold, dpi);
        // 从这里开始，单位是毫米，y 朝下，和编辑器里一样
        const out = ["q", matrix([POINT, 0, 0, -POINT, edge * POINT, H - edge * POINT]), "q", outline(readPath(cutPath(width, height, doc.cut, bleed))), "W n"];
        out.push(await painter.marks(groundMarks(doc, page)));
        for (const item of page.items.filter(({ hidden }) => !hidden))
        {
            const marks = marksOf(item, artOf(item)), fade = item.fade ?? 1;
            const drawn = await painter.marks(marks);
            if (!drawn) continue;
            if (fade < 1)
            {
                const reach = Math.hypot(width, height) * 2;
                const layer = await file.stream(`/Type /XObject /Subtype /Form /BBox [${n(-reach)} ${n(-reach)} ${n(reach)} ${n(reach)}] /Group << /S /Transparency >> /Resources ${painter.resources()}`, text(drawn));
                painter.layers.push(layer);
                out.push("q", matrix(itemMatrix(item)), painter.fade(fade), `/L${layer} Do`, "Q");
            }
            else out.push("q", matrix(itemMatrix(item)), drawn, "Q");
        }
        out.push("Q");
        if (knife) out.push("q", "/Knife CS 1 SCN 0.1 w", outline(readPath(cutPath(width, height, doc.cut))), "S Q");
        // 四个角各两条裁切记号，画在出血外面
        out.push("0 0 0 RG 0.09 w");
        for (const [x, side] of [[0, -1], [width, 1]])
        {
            for (const [y, down] of [[0, -1], [height, 1]])
            {
                const far = bleed + 1.5, long = far + 5;
                out.push(`${n(x + side * far)} ${n(y)} m ${n(x + side * long)} ${n(y)} l ${n(x)} ${n(y + down * far)} m ${n(x)} ${n(y + down * long)} l S`);
            }
        }
        out.push("Q");
        const content = await file.stream("", text(out.join("\n")));
        kids.push(file.add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${n(W)} ${n(H)}] /BleedBox ${box(bleed)} /TrimBox ${box(0)} /Contents ${content} 0 R /Resources ${painter.resources(knife ? [`/Knife ${knife} 0 R`] : [])} >>`));
    }

    file.put(pages, `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((id) => `${id} 0 R`).join(" ")}] >>`);
    file.put(root, `<< /Type /Catalog /Pages ${pages} 0 R >>`);
    return file.save(root, file.add(`<< /Title ${quoted(title)} /Producer ${quoted(SITE_NAME)} >>`));
}

// 交给浏览器存成文件
export function saveBlob(blob: Blob, name: string)
{
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name.replace(/[\\/:*?"<>|\s]+/g, " ").trim();
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
