"use client";

export const HAN = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/u;

const loaded = new Map<string, Promise<void>>();

let slices: ReturnType<typeof readSlices> | null = null;

async function readSlices()
{
    const { chars, fonts } = (await import("@/lib/cjk.generated.json")).default;
    const where = new Map(chars.flatMap((part, i) => [...part].map((letter) => [letter, i] as const)));
    return { chars, fonts, where };
}

// 中文字体切成了八十几份。这几个字在哪几份里
export async function findSlices(family: string, weight: number, text: string)
{
    const letters = [...new Set(text)].filter((letter) => HAN.test(letter));
    if (!letters.length) return [];
    slices ??= readSlices();
    const { chars, fonts, where } = await slices;
    const near = (font: (typeof fonts)[number]) => Math.abs(font.weight - weight);
    const font = fonts.filter((item) => item.family === family).sort((a, b) => near(a) - near(b))[0];
    if (!font) return [];
    const wanted = new Set(letters.map((letter) => where.get(letter)).filter((i) => i !== undefined));
    return [...wanted].map((i) => ({ url: `/fonts/cjk/${font.files[i]}`, weight: font.weight, chars: chars[i] }));
}

async function addFont(family: string, weight: number, url: string, chars: string, key: string)
{
    const unicodeRange = [...chars].map((letter) => `U+${letter.codePointAt(0)!.toString(16)}`).join(",");
    const face = new FontFace(family, `url(${url})`, { weight: String(weight), unicodeRange, display: "swap" });
    document.fonts.add(face);
    // 拿不到就先用系统字体，下次再试
    await face.load().catch(() => { loaded.delete(key); });
}

// 打了哪些字就只拿哪几份。返回的 Promise 在字体能用之后完成。
// 编辑器用另一个名字（as）登记，才不会和网站自己那份字混在一起
export async function loadLetters(family: string, weight: number, text: string, as = family)
{
    const wanted = await findSlices(family, weight, text).catch(() => []);
    await Promise.all(wanted.map(({ url, weight: actual, chars }) =>
    {
        const key = `${as} ${url}`;
        if (!loaded.has(key)) loaded.set(key, addFont(as, actual, url, chars, key));
        return loaded.get(key);
    }));
}
