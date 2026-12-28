import type { StoredFile } from "@/lib/store/types";
import type { Point } from "./geometry";
import type { NewItem } from "./make";
import type { Doc, PictureItem } from "./types";

type Sized = Pick<StoredFile, "id" | "type" | "width" | "height">;
type Made = Extract<NewItem, { kind: "picture" }>;

const close = (a: number, b: number, slack: number) => Math.abs(a - b) <= slack;

// 四周裁掉一样多，让照片刚好盖满 width × height
function centred(ratio: number, frame: number): PictureItem["crop"]
{
    return ratio > frame ? [(1 - frame / ratio) / 2, 0, frame / ratio, 1] : [0, (1 - ratio / frame) / 2, 1, ratio / frame];
}

// 一个文件放到纸上时多大、在哪里。real 是 PDF 一页本来的大小，毫米
export function placePicture({ width, height, bleed, safe }: Doc, { id, type, width: w = 1, height: h = 1 }: Sized, { real, at }: { real?: [number, number]; at?: Point } = {}): Made
{
    const [x, y] = [width / 2, height / 2], [outW, outH] = [width + bleed * 2, height + bleed * 2];
    const base = { kind: "picture", file: id, crop: [0, 0, 1, 1], turn: 0, x, y } satisfies Partial<Made>;
    const ratio = w / h;
    const lay = (wide: number, high: number, turned: boolean): Made => (turned ? { ...base, width: high, height: wide, turn: 90 } : { ...base, width: wide, height: high });

    if (real)
    {
        // 和成品一样大就对准裁切线，带了出血就对准出血。横竖放反了就转过来
        for (const turned of [false, true])
        {
            const [a, b] = turned ? [real[1], real[0]] : real;
            if (close(a, width, 1.6) && close(b, height, 1.6)) return lay(width, height, turned);
            if (close(a, outW, 1.6) && close(b, outH, 1.6)) return lay(outW, outH, turned);
        }
        for (const turned of [false, true])
        {
            const page = turned ? 1 / ratio : ratio;
            if (close(page / (outW / outH), 1, 0.006)) return lay(outW, outH, turned);
            if (close(page / (width / height), 1, 0.02)) return lay(width, height, turned);
        }
    }
    // 照片的长宽比和纸差不多，就直接铺满
    else if (type === "image/jpeg" && !at && close(ratio / (width / height), 1, 0.03)) return { ...base, width: outW, height: outH, crop: centred(ratio, outW / outH) };

    const room = real ? 1 : 0.85, [roomW, roomH] = real ? [width, height] : [(width - safe * 2) * room, (height - safe * 2) * room];
    const wide = Math.min(roomW, roomH * ratio);
    return { ...base, width: wide, height: wide / ratio, ...(at && { x: at[0], y: at[1] }) };
}

// 换一张照片，框不变
export const swapPicture = (item: PictureItem, { id, width = 1, height = 1 }: Sized): PictureItem =>
    ({ ...item, file: id, crop: centred(width / height, item.width / item.height), look: item.look?.clear ? { ...item.look, clear: undefined } : item.look });
