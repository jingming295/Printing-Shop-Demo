import type { Lang } from "@/lib/lang";

export const SITE_URL = "https://printingdemo.bytespheres.com";
export const SITE_NAME = "ByteSphere demo print shop";

// 公开页的分享卡片、应用名和结构化数据按语言写站名；账单打印和导出 PDF 仍用上面的英文 SITE_NAME
export const SITE_NAMES: Record<Lang, string> = {
    en: SITE_NAME,
    ms: "Kedai cetak demo ByteSphere",
    zh: "ByteSphere 示范印刷网店",
};
