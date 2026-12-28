"use client";

import { loadArt, type Art } from "./art";
import { groundMarks, itemMatrix, marksOf, SLANT, type Mark } from "./marks";
import { drawPicture } from "./pictures";
import { cutPath } from "./shapes";
import { fontStack, readyLetters } from "./text";
import type { Doc, Item, Page } from "./types";

const PEN = 100;

const seen = (page: Page) => page.items.filter((item) => !item.hidden);

// 画之前先把字体和贴纸的图拿到手
export async function readyPages(pages: Page[])
{
    const items = pages.flatMap(seen), arts = new Map<string, Art | undefined>();
    await Promise.all([
        ...items.map((item) => (item.kind === "text" ? readyLetters(item) : undefined)),
        ...items.map(async (item) => { if (item.kind === "sticker") arts.set(item.art, await loadArt(item.art)); }),
    ]);
    return (item: Item) => (item.kind === "sticker" ? arts.get(item.art) : undefined);
}

async function drawMarks(pen: CanvasRenderingContext2D, marks: Mark[], density: number)
{
    for (const mark of marks)
    {
        pen.save();
        if (mark.kind === "path")
        {
            if (mark.at) pen.transform(...mark.at);
            const path = new Path2D(mark.d);
            if (mark.fill)
            {
                pen.fillStyle = mark.fill;
                pen.fill(path, mark.even ? "evenodd" : "nonzero");
            }
            if (mark.stroke)
            {
                pen.strokeStyle = mark.stroke;
                pen.lineWidth = mark.width ?? 1;
                if (mark.round) [pen.lineCap, pen.lineJoin] = ["round", "round"];
                if (mark.dash) pen.setLineDash(mark.dash);
                pen.stroke(path);
            }
        }
        else if (mark.kind === "letters")
        {
            pen.fillStyle = mark.color;
            pen.font = `${mark.weight} ${PEN}px ${fontStack(mark.font)}`;
            if (mark.slant) pen.transform(1, 0, -SLANT, 1, SLANT * mark.y, 0);
            for (const { char, x, y, turn } of mark.letters)
            {
                pen.save();
                pen.translate(x, y);
                if (turn) pen.rotate(turn * Math.PI / 180);
                pen.scale(mark.size / PEN, mark.size / PEN);
                pen.fillText(char, 0, 0);
                pen.restore();
            }
        }
        else
        {
            const { file, crop, look, width, height } = mark;
            // 照片不见了（换了浏览器、清过资料）就空着
            const picture = await drawPicture(file, crop, look, width * density, height * density).catch(() => null);
            if (picture)
            {
                pen.imageSmoothingQuality = "high";
                pen.drawImage(picture, -width / 2, -height / 2, width, height);
            }
        }
        pen.restore();
    }
}

interface PaintOptions
{
    density: number; // 一毫米几个像素
    over?: number; // 裁切线外面再带多少毫米
}

// 一页画成图。贴纸裁掉的地方是透明的
export async function paintPage(doc: Doc, page: Page, { density, over = 0 }: PaintOptions)
{
    const artOf = await readyPages([page]);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round((doc.width + over * 2) * density);
    canvas.height = Math.round((doc.height + over * 2) * density);
    const pen = canvas.getContext("2d")!;
    pen.scale(canvas.width / (doc.width + over * 2), canvas.height / (doc.height + over * 2));
    pen.translate(over, over);
    await drawMarks(pen, groundMarks(doc, page), density);
    for (const item of seen(page))
    {
        const marks = marksOf(item, artOf(item));
        const fade = item.fade ?? 1;
        if (fade < 1 && marks.length > 1)
        {
            // 整个对象一起变淡，里面重叠的地方才不会露出来
            const layer = document.createElement("canvas");
            [layer.width, layer.height] = [canvas.width, canvas.height];
            const top = layer.getContext("2d")!;
            top.setTransform(pen.getTransform());
            top.transform(...itemMatrix(item));
            await drawMarks(top, marks, density);
            pen.save();
            pen.globalAlpha = fade;
            pen.setTransform(1, 0, 0, 1, 0, 0);
            pen.drawImage(layer, 0, 0);
            pen.restore();
        }
        else
        {
            pen.save();
            pen.globalAlpha = fade;
            pen.transform(...itemMatrix(item));
            await drawMarks(pen, marks, density);
            pen.restore();
        }
    }
    if (doc.cut)
    {
        // 最后才裁。一边画一边裁的话，边上会透出底色的细线
        pen.globalCompositeOperation = "destination-in";
        pen.fill(new Path2D(cutPath(doc.width, doc.height, doc.cut, over)));
    }
    return canvas;
}

// 购物篮、账单和“我的设计”里的小图
export async function paintSmall(doc: Doc, longest = 480)
{
    const canvas = await paintPage(doc, doc.pages[0], { density: longest / Math.max(doc.width, doc.height) });
    return canvas.toDataURL("image/webp", 0.88);
}

const MOST = 48_000_000; // 手机浏览器的画布有上限

export async function makePng(doc: Doc, page: Page, dpi: number)
{
    const density = Math.min(dpi / 25.4, Math.sqrt(MOST / (doc.width * doc.height)));
    const canvas = await paintPage(doc, page, { density });
    return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The picture is too big for this browser"))), "image/png"));
}
