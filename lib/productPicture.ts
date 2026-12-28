"use client";

import { readImage } from "@/lib/design/files";
import { holdFile } from "@/lib/store/shop";

const LONGEST = 1600; // 首页最大的色块在两倍屏上也够用

// 卖家给产品换的图。手机拍的照片动不动几千像素，先缩小再留着
export async function readProductPicture(file: File)
{
    const read = await readImage(file), { width = 1, height = 1 } = read, scale = LONGEST / Math.max(width, height);
    if (scale >= 1 || read.type === "image/svg+xml") return holdFile({ ...read, use: "shop" });
    const url = URL.createObjectURL(read.data), image = new Image(), canvas = document.createElement("canvas");
    image.src = url;
    await image.decode().finally(() => URL.revokeObjectURL(url));
    [canvas.width, canvas.height] = [Math.round(width * scale), Math.round(height * scale)];
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    // 照片存 JPG；别的可能有透明的地方，存 WebP（不会存 WebP 的浏览器自己改用 PNG）
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, read.type === "image/jpeg" ? "image/jpeg" : "image/webp", 0.9));
    return holdFile(small ? { ...read, data: small, type: small.type, width: canvas.width, height: canvas.height, use: "shop" } : { ...read, use: "shop" });
}
