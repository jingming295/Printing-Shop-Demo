"use client";

import type { Segment } from "./path";

// 从 WOFF 字体里读出每个字的形状，导出 PDF 时把字变成路径，印刷厂不用装字体
export interface Glyph
{
    path: Segment[]; // 字体自己的单位，y 朝上
    unitsPerEm: number;
}

export interface Face
{
    has: (letter: string) => boolean;
    glyph: (letter: string) => Glyph | null;
}

async function inflate(bytes: Uint8Array<ArrayBuffer>)
{
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readTables(data: ArrayBuffer)
{
    const view = new DataView(data), tables: Record<string, DataView> = {};
    if (view.getUint32(0) !== 0x774f4646) throw new Error("Not a WOFF font");
    await Promise.all(Array.from({ length: view.getUint16(12) }, async (_, i) =>
    {
        const at = 44 + i * 20;
        const tag = String.fromCharCode(...new Uint8Array(data, at, 4));
        const [start, packed, full] = [view.getUint32(at + 4), view.getUint32(at + 8), view.getUint32(at + 12)];
        const bytes = new Uint8Array(data.slice(start, start + packed));
        const open = packed < full ? await inflate(bytes) : bytes;
        tables[tag] = new DataView(open.buffer, open.byteOffset, open.byteLength);
    }));
    return tables;
}

// 字母是第几个字形
function readMap(cmap: DataView)
{
    const map = new Map<number, number>();
    for (let i = 0; i < cmap.getUint16(2); i++)
    {
        const at = cmap.getUint32(4 + i * 8 + 4), format = cmap.getUint16(at);
        if (format === 12)
        {
            for (let group = 0; group < cmap.getUint32(at + 12); group++)
            {
                const from = at + 16 + group * 12;
                const [first, last, glyph] = [cmap.getUint32(from), cmap.getUint32(from + 4), cmap.getUint32(from + 8)];
                for (let code = first; code <= last; code++) map.set(code, glyph + code - first);
            }
        }
        else if (format === 4)
        {
            const count = cmap.getUint16(at + 6) / 2;
            for (let segment = 0; segment < count; segment++)
            {
                const end = cmap.getUint16(at + 14 + segment * 2), start = cmap.getUint16(at + 16 + count * 2 + segment * 2);
                const delta = cmap.getInt16(at + 16 + count * 4 + segment * 2);
                const place = at + 16 + count * 6 + segment * 2, offset = cmap.getUint16(place);
                for (let code = start; code <= end && code !== 0xffff; code++)
                {
                    const glyph = offset ? cmap.getUint16(place + offset + (code - start) * 2) : code;
                    if (glyph || !offset) map.set(code, (glyph + delta) & 0xffff);
                }
            }
        }
    }
    return map;
}

type Point = { x: number; y: number; on: boolean };

// TrueType 的一圈点变成路径；曲线都是二次的，换成三次
function contour(points: Point[]): Segment[]
{
    const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true });
    const first = points.findIndex((point) => point.on);
    const ring = first >= 0 ? [...points.slice(first), ...points.slice(0, first)] : [middle(points[points.length - 1], points[0]), ...points];
    const out: Segment[] = [["M", ring[0].x, ring[0].y]];
    let from = ring[0];
    for (let i = 1; i <= ring.length; i++)
    {
        const point = ring[i % ring.length];
        if (point.on)
        {
            if (i < ring.length) out.push(["L", point.x, point.y]);
            from = point;
            continue;
        }
        const next = ring[(i + 1) % ring.length], to = next.on ? next : middle(point, next);
        out.push(["C", from.x + (point.x - from.x) * 2 / 3, from.y + (point.y - from.y) * 2 / 3, to.x + (point.x - to.x) * 2 / 3, to.y + (point.y - to.y) * 2 / 3, to.x, to.y]);
        from = to;
        if (next.on) i++;
    }
    out.push(["Z"]);
    return out;
}

function readGlyph(tables: Record<string, DataView>, index: number, depth = 0): Segment[]
{
    const { glyf, loca, head } = tables, long = head.getInt16(50) === 1;
    const place = (i: number) => (long ? loca.getUint32(i * 4) : loca.getUint16(i * 2) * 2);
    let at = place(index);
    if (at === place(index + 1) || depth > 6) return [];
    const contours = glyf.getInt16(at);
    at += 10;

    if (contours < 0)
    {
        // 由几个字形拼成的字，例如 é
        const out: Segment[] = [];
        for (let more = true; more;)
        {
            const flags = glyf.getUint16(at), part = glyf.getUint16(at + 2);
            at += 4;
            const [dx, dy] = flags & 1 ? [glyf.getInt16(at), glyf.getInt16(at + 2)] : [glyf.getInt8(at), glyf.getInt8(at + 1)];
            at += flags & 1 ? 4 : 2;
            const f2 = () => glyf.getInt16((at += 2) - 2) / 16384;
            let [a, b, c, d] = [1, 0, 0, 1];
            if (flags & 8) a = d = f2();
            else if (flags & 0x40) [a, d] = [f2(), f2()];
            else if (flags & 0x80) [a, b, c, d] = [f2(), f2(), f2(), f2()];
            for (const segment of readGlyph(tables, part, depth + 1))
            {
                const moved: (string | number)[] = [segment[0]];
                for (let i = 1; i < segment.length; i += 2)
                {
                    const [x, y] = [segment[i] as number, segment[i + 1] as number];
                    moved.push(a * x + c * y + dx, b * x + d * y + dy);
                }
                out.push(moved as unknown as Segment);
            }
            more = (flags & 0x20) !== 0;
        }
        return out;
    }

    const ends = Array.from({ length: contours }, (_, i) => glyf.getUint16(at + i * 2));
    at += contours * 2;
    at += 2 + glyf.getUint16(at);
    const count = (ends[contours - 1] ?? -1) + 1, flags: number[] = [];
    while (flags.length < count)
    {
        const flag = glyf.getUint8(at++);
        flags.push(flag);
        if (flag & 8) for (let repeat = glyf.getUint8(at++); repeat > 0; repeat--) flags.push(flag);
    }
    const axis = (short: number, same: number) =>
    {
        let value = 0;
        return flags.map((flag) =>
        {
            if (flag & short) value += glyf.getUint8(at++) * (flag & same ? 1 : -1);
            else if (!(flag & same)) value += glyf.getInt16((at += 2) - 2);
            return value;
        });
    };
    const xs = axis(2, 16), ys = axis(4, 32);
    const points = flags.map((flag, i): Point => ({ x: xs[i], y: ys[i], on: (flag & 1) !== 0 }));
    return ends.flatMap((end, i) => contour(points.slice(i ? ends[i - 1] + 1 : 0, end + 1)));
}

const faces = new Map<string, Promise<Face>>();

export function openFace(url: string)
{
    if (!faces.has(url))
    {
        faces.set(url, (async () =>
        {
            const answer = await fetch(url);
            if (!answer.ok) throw new Error(`No font ${url}`);
            const tables = await readTables(await answer.arrayBuffer());
            const map = readMap(tables.cmap), unitsPerEm = tables.head.getUint16(18), known = new Map<string, Glyph | null>();
            return {
                has: (letter) => map.has(letter.codePointAt(0)!),
                glyph(letter)
                {
                    if (!known.has(letter))
                    {
                        const index = map.get(letter.codePointAt(0)!);
                        known.set(letter, index === undefined ? null : { path: readGlyph(tables, index), unitsPerEm });
                    }
                    return known.get(letter)!;
                },
            };
        })());
        faces.get(url)!.catch(() => { faces.delete(url); });
    }
    return faces.get(url)!;
}
