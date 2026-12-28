import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "../globals.css";
import { AgentBridge } from "@/components/AgentBridge";
import { Analytics } from "@/components/site/Analytics";
import { PageTransition } from "@/components/site/PageTransition";
import { StoreKeeper } from "@/components/site/StoreKeeper";
import { WordsProvider } from "@/components/WordsProvider";
import { SITE_NAME, SITE_URL } from "@/config/site";
import { getTexts } from "@/i18n";
import { PRELOAD, PRELOAD_ZH } from "@/lib/fonts.generated";
import { HTML_LANG, LANGS, type Lang } from "@/lib/lang";

export const dynamicParams = false;

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: SITE_NAME,
    applicationName: SITE_NAME,
    formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = { themeColor: "#cb3b27" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">)
{
    const lang = (await params).lang as Lang;
    for (const file of lang === "zh" ? [...PRELOAD, ...PRELOAD_ZH] : PRELOAD)
    {
        preload(file, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
    }

    return (
        <html lang={HTML_LANG[lang]}>
            <body>
                <WordsProvider lang={lang} words={{ common: getTexts(lang).common }}>
                    <PageTransition>{children}</PageTransition>
                    <StoreKeeper />
                    <Analytics />
                    <AgentBridge />
                </WordsProvider>
            </body>
        </html>
    );
}
