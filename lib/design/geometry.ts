import { heightOf } from "./marks";
import { layoutText } from "./text";
import type { Doc, Item, PictureItem, TextItem } from "./types";

export interface Box
{
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export type Point = [x: number, y: number];

// 顺时针转 turn 度
export function rotate([x, y]: Point, turn: number): Point
{
    const angle = turn * Math.PI / 180, [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    return [x * cos - y * sin, x * sin + y * cos];
}

// 纸上的一点，换成对象自己的坐标（正中间是 0，没有转过）
export const toLocal = ({ x, y, turn }: Pick<Item, "x" | "y" | "turn">, [px, py]: Point) => rotate([px - x, py - y], -turn);

export function toPaper({ x, y, turn }: Pick<Item, "x" | "y" | "turn">, point: Point): Point
{
    const [dx, dy] = rotate(point, turn);
    return [x + dx, y + dy];
}

export function boxAround(points: Point[]): Box
{
    const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
    return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}

export const corners = (width: number, height: number): Point[] =>
    [[-width / 2, -height / 2], [width / 2, -height / 2], [width / 2, height / 2], [-width / 2, height / 2]];

// 转过的对象，外面套一个正的框
export const boxOf = (item: Item) => boxAround(corners(item.width, heightOf(item)).map((point) => toPaper(item, point)));

export const unite = (boxes: Box[]): Box => ({
    left: Math.min(...boxes.map(({ left }) => left)),
    top: Math.min(...boxes.map(({ top }) => top)),
    right: Math.max(...boxes.map(({ right }) => right)),
    bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
});

export const middleOf = ({ left, top, right, bottom }: Box): Point => [(left + right) / 2, (top + bottom) / 2];

// 字真正占的地方，不是文字框
export function inkBox(item: TextItem)
{
    const { lines, size } = layoutText(item);
    const points = lines.flatMap(({ letters }) => letters).flatMap(({ x, y, width, turn }) =>
        ([[0, -size * 0.72], [width, -size * 0.72], [width, size * 0.02], [0, size * 0.02]] as Point[]).map((point) =>
        {
            const [dx, dy] = rotate(point, turn);
            return toPaper(item, [x + dx, y + dy]);
        }));
    return points.length ? boxAround(points) : null;
}

export function touches(item: Item, point: Point, slack = 0)
{
    const [x, y] = toLocal(item, point);
    return Math.abs(x) <= item.width / 2 + slack && Math.abs(y) <= heightOf(item) / 2 + slack;
}

// 高度变了以后，上边不动
export function keepTop<T extends Item>(before: Item, after: T): T
{
    const down = (heightOf(after) - heightOf(before)) / 2;
    if (!down) return after;
    const [dx, dy] = rotate([0, down], after.turn);
    return { ...after, x: after.x + dx, y: after.y + dy };
}

// 裁过的照片，整张在对象坐标里占哪里
export function wholePicture({ width, height, crop: [left, top, wide, high] }: PictureItem)
{
    const [w, h] = [width / wide, height / high];
    return { left: -width / 2 - left * w, top: -height / 2 - top * h, width: w, height: h };
}

// 铺满整页要裁掉哪些：照片自己的比例不变
export function cover({ width, height, bleed }: Pick<Doc, "width" | "height" | "bleed">, item: Pick<PictureItem, "width" | "height" | "crop">)
{
    const [w, h] = [width + bleed * 2, height + bleed * 2], page = w / h;
    const ratio = item.width / item.crop[2] / (item.height / item.crop[3]);
    const crop: PictureItem["crop"] = ratio > page ? [(1 - page / ratio) / 2, 0, page / ratio, 1] : [0, (1 - ratio / page) / 2, 1, ratio / page];
    return { x: width / 2, y: height / 2, width: w, height: h, turn: 0, crop };
}
