"use client";

import { useEffect, useState } from "react";
import { openFile } from "@/hooks/useStoredFile";
import type { Look } from "./types";

const SCREEN = 2000; // 屏幕上用的图，长边最多这么多像素
const MASK = 1400;

const recolored = (look?: Look) => !!look && !!(look.light || look.contrast || look.color || look.ink);
const keyOf = (file: string, look?: Look) => `${file} ${look?.clear ? 1 : 0} ${look?.light ?? 0} ${look?.contrast ?? 0} ${look?.color ?? 0} ${look?.ink ?? ""}`;

const rgb = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));

// 逐点改颜色。不用 ctx.filter，Safari 没有；屏幕、PNG 和 PDF 都走这里，看到的就是印出来的
export function applyLook(data: Uint8ClampedArray, { light = 0, contrast = 0, color = 0, ink }: Look)
{
    const slope = contrast >= 0 ? 1 + contrast / 60 : 1 + contrast / 130;
    const curve = Uint8ClampedArray.from({ length: 256 }, (_, value) =>
    {
        // 变亮时压着高光，白的地方不会糊成一片
        const bright = light >= 0 ? 255 - (255 - value) * (1 - light / 160) : value * (1 + light / 160);
        return (bright - 128) * slope + 128;
    });
    const more = color >= 0 ? 1 + color / 70 : 1 + color / 100;
    const tint = ink ? rgb(ink) : null;
    for (let i = 0; i < data.length; i += 4)
    {
        const [r, g, b] = [curve[data[i]], curve[data[i + 1]], curve[data[i + 2]]];
        const grey = r * 0.299 + g * 0.587 + b * 0.114;
        if (tint)
        {
            for (let k = 0; k < 3; k++) data[i + k] = tint[k] + (255 - tint[k]) * grey / 255;
        }
        else
        {
            data[i] = grey + (r - grey) * more;
            data[i + 1] = grey + (g - grey) * more;
            data[i + 2] = grey + (b - grey) * more;
        }
    }
}

const images = new Map<string, Promise<HTMLImageElement>>();

// 原图，没有改过颜色
export function loadImage(file: string)
{
    if (!images.has(file))
    {
        images.set(file, openFile(file).then(async (stored) =>
        {
            if (!stored) throw new Error(`No file ${file}`);
            const image = new Image();
            image.src = stored.url;
            await image.decode();
            return image;
        }));
        images.get(file)!.catch(() => { images.delete(file); });
    }
    return images.get(file)!;
}

const masks = new Map<string, Promise<HTMLCanvasElement>>();

// 从四边往里走，和边上颜色差不多的地方都变透明，碰到别的颜色就停
function maskOf(file: string)
{
    if (!masks.has(file))
    {
        masks.set(file, loadImage(file).then((image) =>
        {
            const less = Math.min(1, MASK / Math.max(image.naturalWidth, image.naturalHeight));
            const canvas = document.createElement("canvas");
            const width = canvas.width = Math.max(2, Math.round(image.naturalWidth * less)), height = canvas.height = Math.max(2, Math.round(image.naturalHeight * less));
            const pen = canvas.getContext("2d", { willReadFrequently: true })!;
            pen.drawImage(image, 0, 0, width, height);
            const pixels = pen.getImageData(0, 0, width, height), { data } = pixels, edge: number[] = [];
            for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x);
            for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1);
            const middle = [0, 1, 2].map((channel) => edge.map((at) => data[at * 4 + channel]).sort((a, b) => a - b)[edge.length >> 1]);
            const far = (at: number) => Math.hypot(data[at * 4] - middle[0], data[at * 4 + 1] - middle[1], data[at * 4 + 2] - middle[2]);

            const NEAR = 30, SOFT = 72, seen = new Uint8Array(width * height), queue = new Int32Array(width * height);
            let head = 0, tail = 0;
            const visit = (at: number) =>
            {
                if (seen[at]) return;
                seen[at] = 1;
                const distance = data[at * 4 + 3] < 8 ? 0 : far(at);
                // 边缘的半透明过渡也清掉一部分，不留一圈白边
                if (distance < SOFT) data[at * 4 + 3] = Math.min(data[at * 4 + 3], Math.max(0, (distance - NEAR) / (SOFT - NEAR)) * 255);
                if (distance < NEAR) queue[tail++] = at;
            };
            edge.forEach(visit);
            while (head < tail)
            {
                const at = queue[head++], x = at % width;
                if (x > 0) visit(at - 1);
                if (x < width - 1) visit(at + 1);
                if (at >= width) visit(at - width);
                if (at < width * (height - 1)) visit(at + width);
            }
            pen.putImageData(pixels, 0, 0);
            return canvas;
        }));
        masks.get(file)!.catch(() => { masks.delete(file); });
    }
    return masks.get(file)!;
}

// 裁好、改好颜色的一张画布；宽高是要的像素，只会缩小不会放大
export async function drawPicture(file: string, crop: readonly number[], look: Look | undefined, width: number, height: number)
{
    const image = await loadImage(file);
    const vector = !!(await openFile(file))?.type.includes("svg");
    const [from, top, wide, high] = [crop[0] * image.naturalWidth, crop[1] * image.naturalHeight, crop[2] * image.naturalWidth, crop[3] * image.naturalHeight];
    const less = vector ? 1 : Math.min(1, wide / width, high / height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * less));
    canvas.height = Math.max(1, Math.round(height * less));
    const pen = canvas.getContext("2d", { willReadFrequently: recolored(look) })!;
    pen.imageSmoothingQuality = "high";
    // SVG 要先按放大后的尺寸画，再取其中一块，不然会糊
    if (vector) pen.drawImage(image, -crop[0] * canvas.width / crop[2], -crop[1] * canvas.height / crop[3], canvas.width / crop[2], canvas.height / crop[3]);
    else pen.drawImage(image, from, top, wide, high, 0, 0, canvas.width, canvas.height);
    if (recolored(look))
    {
        const pixels = pen.getImageData(0, 0, canvas.width, canvas.height);
        applyLook(pixels.data, look!);
        pen.putImageData(pixels, 0, 0);
    }
    if (look?.clear)
    {
        const mask = await maskOf(file), { width: w, height: h } = mask;
        pen.globalCompositeOperation = "destination-in";
        pen.drawImage(mask, crop[0] * w, crop[1] * h, crop[2] * w, crop[3] * h, 0, 0, canvas.width, canvas.height);
        pen.globalCompositeOperation = "source-over";
    }
    return canvas;
}

const shown = new Map<string, Promise<string>>();

// 屏幕上用的地址：没改过、又不太大的就用原图，其他的另外做一张小的
export function pictureUrl(file: string, look?: Look)
{
    const key = keyOf(file, look);
    if (!shown.has(key))
    {
        shown.set(key, (async () =>
        {
            const stored = await openFile(file);
            if (!stored) throw new Error(`No file ${file}`);
            const { width = SCREEN, height = SCREEN } = stored, less = Math.min(1, SCREEN / Math.max(width, height));
            if (!look?.clear && !recolored(look) && (less > 0.8 || stored.type.includes("svg"))) return stored.url;
            const canvas = await drawPicture(file, [0, 0, 1, 1], look, width * less, height * less);
            const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
            return blob ? URL.createObjectURL(blob) : stored.url;
        })());
        shown.get(key)!.catch(() => { shown.delete(key); });
    }
    return shown.get(key)!;
}

// 换图时先留着上一张，拖动滑杆不会闪
export function usePicture(file: string, look?: Look)
{
    const [url, setUrl] = useState<string>();
    const key = keyOf(file, look);
    useEffect(() =>
    {
        let here = true;
        pictureUrl(file, look).then((found) => { if (here) setUrl(found); }, () => { if (here) setUrl(undefined); });
        return () => { here = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- key 已经包含 file 和 look
    }, [key]);
    return url;
}

const thumbs = new Map<string, Promise<string>>();

// 列表里的小图，不用把整张大照片搬上来
export function useThumb(file: string, longest = 200)
{
    const [url, setUrl] = useState<string>();
    useEffect(() =>
    {
        let here = true;
        if (!thumbs.has(file))
        {
            thumbs.set(file, loadImage(file).then(async ({ naturalWidth: width, naturalHeight: height }) =>
            {
                const k = longest / Math.max(width, height);
                return (await drawPicture(file, [0, 0, 1, 1], undefined, width * k, height * k)).toDataURL("image/webp", 0.85);
            }));
            thumbs.get(file)!.catch(() => { thumbs.delete(file); });
        }
        thumbs.get(file)!.then((found) => { if (here) setUrl(found); }, () => {});
        return () => { here = false; };
    }, [file, longest]);
    return url;
}
