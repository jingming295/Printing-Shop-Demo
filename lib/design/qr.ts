// 二维码。只用一种编码（UTF-8 字节）和一种纠错等级（M，脏了一成半还能扫）
const EC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
const MAX = 20; // 最大的版本，六百多个字母

const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, value = 1; i < 255; i++)
{
    EXP[i] = EXP[i + 255] = value;
    LOG[value] = i;
    value = (value << 1) ^ (value & 128 ? 0x11d : 0);
}

const sizeOf = (version: number) => version * 4 + 17;

// 对齐图案的位置
function spots(version: number)
{
    if (version === 1) return [];
    const count = Math.floor(version / 7) + 2;
    const step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
    return [6, ...Array.from({ length: count - 1 }, (_, i) => sizeOf(version) - 7 - i * step).reverse()];
}

function capacity(version: number)
{
    let bits = (16 * version + 128) * version + 64;
    if (version >= 2)
    {
        const count = Math.floor(version / 7) + 2;
        bits -= (25 * count - 10) * count - 55;
        if (version >= 7) bits -= 36;
    }
    return bits >> 3;
}

const room = (version: number) => capacity(version) - EC_PER_BLOCK[version] * BLOCKS[version];

function correction(data: Uint8Array, degree: number)
{
    const divisor = new Uint8Array(degree);
    divisor[degree - 1] = 1;
    for (let i = 0; i < degree; i++)
    {
        for (let j = 0; j < degree; j++)
        {
            divisor[j] = (divisor[j] ? EXP[LOG[divisor[j]] + i] : 0) ^ (divisor[j + 1] ?? 0);
        }
    }
    const out = new Uint8Array(degree);
    for (const byte of data)
    {
        const factor = byte ^ out[0];
        out.copyWithin(0, 1);
        out[degree - 1] = 0;
        if (factor) for (let i = 0; i < degree; i++) if (divisor[i]) out[i] ^= EXP[LOG[divisor[i]] + LOG[factor]];
    }
    return out;
}

function words(bytes: Uint8Array, version: number)
{
    const bits: number[] = [];
    const push = (value: number, length: number) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
    push(4, 4);
    push(bytes.length, version < 10 ? 8 : 16);
    bytes.forEach((byte) => push(byte, 8));
    const full = room(version) * 8;
    push(0, Math.min(4, full - bits.length));
    push(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xec; bits.length < full; pad ^= 0xec ^ 0x11) push(pad, 8);
    const data = Uint8Array.from({ length: full / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((all, bit) => all * 2 + bit, 0));

    // 分块，再一块取一个字节交错排开
    const count = BLOCKS[version], degree = EC_PER_BLOCK[version], total = capacity(version);
    const short = count - total % count, length = Math.floor(total / count) - degree;
    const blocks: { data: Uint8Array; check: Uint8Array }[] = [];
    for (let i = 0, at = 0; i < count; i++)
    {
        const part = data.slice(at, at += length + (i < short ? 0 : 1));
        blocks.push({ data: part, check: correction(part, degree) });
    }
    const out: number[] = [];
    for (let i = 0; i <= length; i++) for (const block of blocks) if (i < block.data.length) out.push(block.data[i]);
    for (let i = 0; i < degree; i++) for (const block of blocks) out.push(block.check[i]);
    return out;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
    (x, y) => (x + y) % 2 === 0,
    (_, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0,
    (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0,
];

// 越像真的图案、越不均匀，分数越高；挑分数最低的那种遮罩
function penalty(grid: boolean[][])
{
    const size = grid.length, FINDER = "10111010000", REDNIF = "00001011101";
    let score = 0, dark = 0;
    for (let i = 0; i < size; i++)
    {
        for (const row of [grid[i], grid.map((line) => line[i])])
        {
            const text = row.map(Number).join("");
            for (const [run] of text.matchAll(/0{5,}|1{5,}/g)) score += run.length - 2;
            for (let at = 0; at <= size - 11; at++) if (text.startsWith(FINDER, at) || text.startsWith(REDNIF, at)) score += 40;
        }
        for (let j = 0; j < size; j++)
        {
            if (grid[i][j]) dark++;
            if (i && j && grid[i][j] === grid[i - 1][j] && grid[i][j] === grid[i][j - 1] && grid[i][j] === grid[i - 1][j - 1]) score += 3;
        }
    }
    return score + Math.floor(Math.abs(dark / size / size - 0.5) * 20) * 10;
}

// true 是深色的格子；字太多放不下时回 null
export function makeCode(text: string): boolean[][] | null
{
    const bytes = new TextEncoder().encode(text);
    let version = 1;
    while (version <= MAX && bytes.length * 8 + 4 + (version < 10 ? 8 : 16) > room(version) * 8) version++;
    if (version > MAX) return null;

    const size = sizeOf(version);
    const grid = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
    const taken = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
    const set = (x: number, y: number, dark: boolean) =>
    {
        grid[y][x] = dark;
        taken[y][x] = true;
    };

    for (let i = 0; i < size; i++)
    {
        set(6, i, i % 2 === 0);
        set(i, 6, i % 2 === 0);
    }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]])
    {
        for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++)
        {
            const far = Math.max(Math.abs(x), Math.abs(y));
            if (grid[cy + y]?.[cx + x] !== undefined) set(cx + x, cy + y, far !== 2 && far !== 4);
        }
    }
    const places = spots(version), last = places.length - 1;
    places.forEach((cy, i) => places.forEach((cx, j) =>
    {
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    }));

    const format = (mask: number) =>
    {
        // 等级 M 的代号是 0
        let rest = mask;
        for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
        const bits = ((mask << 10) | rest) ^ 0x5412, bit = (i: number) => ((bits >>> i) & 1) !== 0;
        for (let i = 0; i <= 5; i++) set(8, i, bit(i));
        set(8, 7, bit(6));
        set(8, 8, bit(7));
        set(7, 8, bit(8));
        for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
        for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
        for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
        set(8, size - 8, true);
    };
    format(0);
    if (version >= 7)
    {
        let rest = version;
        for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
        const bits = (version << 12) | rest;
        for (let i = 0; i < 18; i++)
        {
            const [a, b] = [size - 11 + i % 3, Math.floor(i / 3)], dark = ((bits >>> i) & 1) !== 0;
            set(a, b, dark);
            set(b, a, dark);
        }
    }

    // 资料从右下角开始，两格一列蛇形往上走
    const data = words(bytes, version);
    let at = 0;
    for (let right = size - 1; right >= 1; right -= 2)
    {
        if (right === 6) right = 5;
        for (let step = 0; step < size; step++)
        {
            for (let side = 0; side < 2; side++)
            {
                const x = right - side, y = (right + 1) & 2 ? step : size - 1 - step;
                if (taken[y][x] || at >= data.length * 8) continue;
                grid[y][x] = ((data[at >>> 3] >>> (7 - (at & 7))) & 1) !== 0;
                at++;
            }
        }
    }

    const flip = (mask: number) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!taken[y][x] && MASKS[mask](x, y)) grid[y][x] = !grid[y][x]; };
    let best = 0, low = Infinity;
    for (let mask = 0; mask < 8; mask++)
    {
        flip(mask);
        format(mask);
        const score = penalty(grid);
        if (score < low) [best, low] = [mask, score];
        flip(mask);
    }
    flip(best);
    format(best);
    return grid;
}

const drawn = new Map<string, { d: string; size: number } | null>();

// 一条路径，每格是 1，四周不含白边
export function codePath(text: string)
{
    if (!drawn.has(text))
    {
        const grid = makeCode(text);
        if (drawn.size > 50) drawn.clear();
        drawn.set(text, grid && {
            size: grid.length,
            d: grid.map((row, y) => [...row.map((dark) => (dark ? 1 : 0)).join("").matchAll(/1+/g)].map(({ index, 0: run }) => `M${index} ${y}h${run.length}v1h${-run.length}z`).join("")).join(""),
        });
    }
    return drawn.get(text) ?? null;
}
