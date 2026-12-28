// SVG 路径的读和写。只留直线和三次曲线，画布、PDF 都用同一套
export type Segment =
    | ["M" | "L", number, number]
    | ["C", number, number, number, number, number, number]
    | ["Z"];

export type Matrix = readonly [number, number, number, number, number, number];

const TOKEN = /[a-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;
const COUNT: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

// 圆弧拆成几段三次曲线，每段不超过四分之一圈
function arc(x0: number, y0: number, rx: number, ry: number, turn: number, large: number, sweep: number, x: number, y: number): Segment[]
{
    if (!rx || !ry || (x0 === x && y0 === y)) return [["L", x, y]];
    const cos = Math.cos(turn * Math.PI / 180), sin = Math.sin(turn * Math.PI / 180);
    const px = (cos * (x0 - x) + sin * (y0 - y)) / 2, py = (cos * (y0 - y) - sin * (x0 - x)) / 2;
    let [a, b] = [Math.abs(rx), Math.abs(ry)];
    const grow = Math.sqrt((px / a) ** 2 + (py / b) ** 2);
    if (grow > 1) [a, b] = [a * grow, b * grow];
    const under = Math.max(0, (a * b) ** 2 / ((a * py) ** 2 + (b * px) ** 2) - 1);
    const k = (large === sweep ? -1 : 1) * Math.sqrt(under);
    const cx = k * a * py / b, cy = -k * b * px / a;
    const from = Math.atan2((py - cy) / b, (px - cx) / a);
    let sweepBy = Math.atan2((-py - cy) / b, (-px - cx) / a) - from;
    if (sweep && sweepBy < 0) sweepBy += Math.PI * 2;
    if (!sweep && sweepBy > 0) sweepBy -= Math.PI * 2;
    const parts = Math.ceil(Math.abs(sweepBy) / (Math.PI / 2) - 1e-9);
    const step = sweepBy / parts, pull = 4 / 3 * Math.tan(step / 4);
    const at = (u: number, v: number) =>
        [cos * a * u - sin * b * v + cos * cx - sin * cy + (x0 + x) / 2, sin * a * u + cos * b * v + sin * cx + cos * cy + (y0 + y) / 2];
    return Array.from({ length: parts }, (_, i): Segment =>
    {
        const s = from + step * i, e = s + step;
        const [x1, y1] = at(Math.cos(s) - pull * Math.sin(s), Math.sin(s) + pull * Math.cos(s));
        const [x2, y2] = at(Math.cos(e) + pull * Math.sin(e), Math.sin(e) - pull * Math.cos(e));
        const [x3, y3] = i === parts - 1 ? [x, y] : at(Math.cos(e), Math.sin(e));
        return ["C", x1, y1, x2, y2, x3, y3];
    });
}

export function readPath(d: string): Segment[]
{
    const tokens = d.replace(/([aA][^a-zA-Z]*)/g, looseFlags).match(TOKEN) ?? [];
    const out: Segment[] = [];
    let [x, y, startX, startY, lastX, lastY] = [0, 0, 0, 0, 0, 0]; // last：上一个控制点
    let command = "", before = "";
    for (let i = 0; i < tokens.length;)
    {
        if (/[a-z]/i.test(tokens[i])) command = tokens[i++];
        else if (command === "M") command = "L";
        else if (command === "m") command = "l";
        const upper = command.toUpperCase(), relative = command !== upper;
        const v = tokens.slice(i, i + COUNT[upper]).map(Number);
        i += COUNT[upper];
        const [dx, dy] = relative ? [x, y] : [0, 0];
        const curve = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) =>
        {
            out.push(["C", x1, y1, x2, y2, x3, y3]);
            [x, y] = [x3, y3];
        };
        // 二次曲线换成三次
        const bend = (qx: number, qy: number, x3: number, y3: number) =>
        {
            curve(x + (qx - x) * 2 / 3, y + (qy - y) * 2 / 3, x3 + (qx - x3) * 2 / 3, y3 + (qy - y3) * 2 / 3, x3, y3);
            [lastX, lastY] = [qx, qy];
        };
        if (upper === "Z")
        {
            out.push(["Z"]);
            [x, y] = [startX, startY];
        }
        else if (upper === "M" || upper === "L")
        {
            [x, y] = [v[0] + dx, v[1] + dy];
            out.push([upper, x, y]);
            if (upper === "M") [startX, startY] = [x, y];
        }
        else if (upper === "H" || upper === "V")
        {
            if (upper === "H") x = v[0] + dx;
            else y = v[0] + dy;
            out.push(["L", x, y]);
        }
        else if (upper === "C")
        {
            [lastX, lastY] = [v[2] + dx, v[3] + dy];
            curve(v[0] + dx, v[1] + dy, lastX, lastY, v[4] + dx, v[5] + dy);
        }
        else if (upper === "S")
        {
            const [x1, y1] = /[CS]/.test(before) ? [2 * x - lastX, 2 * y - lastY] : [x, y];
            [lastX, lastY] = [v[0] + dx, v[1] + dy];
            curve(x1, y1, lastX, lastY, v[2] + dx, v[3] + dy);
        }
        else if (upper === "Q") bend(v[0] + dx, v[1] + dy, v[2] + dx, v[3] + dy);
        else if (upper === "T")
        {
            const [qx, qy] = /[QT]/.test(before) ? [2 * x - lastX, 2 * y - lastY] : [x, y];
            bend(qx, qy, v[0] + dx, v[1] + dy);
        }
        else if (upper === "A")
        {
            const [toX, toY] = [v[5] + dx, v[6] + dy];
            out.push(...arc(x, y, v[0], v[1], v[2], v[3], v[4], toX, toY));
            [x, y] = [toX, toY];
        }
        before = upper;
    }
    return out;
}

// 圆弧的两个开关可以和后面的数字连着写：a1 1 0 012 3
function looseFlags(part: string)
{
    const numbers = part.slice(1);
    const value = "\\s*,?\\s*([-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?)";
    const one = new RegExp(`${value}${value}${value}\\s*,?\\s*([01])\\s*,?\\s*([01])${value}${value}`, "gi");
    return part[0] + numbers.replace(one, " $1 $2 $3 $4 $5 $6 $7");
}

const round = (value: number, places: number) => Number(value.toFixed(places));

// 写成最短的相对坐标
export function writePath(segments: Segment[], places = 1)
{
    let out = "", x = 0, y = 0, startX = 0, startY = 0, before = "";
    const put = (letter: string, values: number[]) =>
    {
        const text = values.map((value) => String(value).replace(/^(-?)0\./, "$1.")).reduce((all, value) =>
            all + (all && !/^-/.test(value) ? " " : "") + value, "");
        out += letter === before && letter !== "m" ? (text.startsWith("-") ? "" : " ") + text : letter + text;
        before = letter;
    };
    for (const segment of segments)
    {
        if (segment[0] === "Z")
        {
            out += "z";
            before = "z";
            [x, y] = [startX, startY];
            continue;
        }
        const points = (segment.slice(1) as number[]).map((value) => round(value, places));
        const [toX, toY] = points.slice(-2);
        const near = points.map((value, i) => round(value - (i % 2 ? y : x), places));
        if (segment[0] === "L" && near[1] === 0) put("h", [near[0]]);
        else if (segment[0] === "L" && near[0] === 0) put("v", [near[1]]);
        else put(segment[0].toLowerCase(), near);
        [x, y] = [toX, toY];
        if (segment[0] === "M") [startX, startY] = [x, y];
    }
    return out.replace(/^m/, "M"); // 开头用绝对坐标，几段才能直接接在一起
}

export function movePath(segments: Segment[], [a, b, c, d, e, f]: Matrix)
{
    return segments.map((segment) =>
    {
        if (segment[0] === "Z") return segment;
        const out: (string | number)[] = [segment[0]];
        for (let i = 1; i < segment.length; i += 2)
        {
            const x = segment[i] as number, y = segment[i + 1] as number;
            out.push(a * x + c * y + e, b * x + d * y + f);
        }
        return out as unknown as Segment;
    });
}

// 把控制点也算进去的外框，比真的大一点点
export function pathBox(segments: Segment[])
{
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const segment of segments)
    {
        for (let i = 1; i < segment.length; i += 2)
        {
            const x = segment[i] as number, y = segment[i + 1] as number;
            [left, right] = [Math.min(left, x), Math.max(right, x)];
            [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
        }
    }
    return { left, top, right, bottom };
}
