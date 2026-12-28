import { preload } from "react-dom";
import grain from "@/assets/pictures/grain.webp";
import { AnalyticsAsk } from "@/components/site/Analytics";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";

export default async function ShopLayout({ children, params }: LayoutProps<"/[lang]">)
{
    const t = getTexts((await params).lang as Lang).common;
    // 整页都是这张纸。样式表里才提到它，不先说一声就会最后才下载
    preload(grain.src, { as: "image", fetchPriority: "high" });

    return (
        <div className="shop-page paper min-h-dvh overflow-x-clip">
            <a href="#content" className="absolute top-2 left-2 z-10 -translate-y-24 rounded-paper bg-ink px-5 py-3 font-bold text-white focus:translate-y-0 focus:text-white">
                {t.skip}
            </a>
            <Header />
            <main id="content">{children}</main>
            <Footer t={t} />
            <AnalyticsAsk />
        </div>
    );
}
