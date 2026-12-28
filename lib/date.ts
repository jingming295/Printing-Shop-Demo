import type { Lang } from "@/lib/lang";

const MONTHS: Record<Exclude<Lang, "zh">, string[]> = {
    en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    ms: ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"],
};
const EIGHT_HOURS = 8 * 60 * 60 * 1000;

// 27 December 2026 / 27 Disember 2026 / 2026 年 12 月 27 日。
// 一律用马来西亚时间，服务端和浏览器写出来才一样
export function longDate(lang: Lang, iso: string)
{
    const date = new Date(Date.parse(iso) + EIGHT_HOURS);
    const [year, month, day] = [date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()];
    return lang === "zh" ? `${year} 年 ${month + 1} 月 ${day} 日` : `${day} ${MONTHS[lang][month]} ${year}`;
}
