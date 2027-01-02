import type { Metadata } from "next";
import { Delivery } from "@/components/home/Delivery";
import { EditorPreview } from "@/components/home/EditorPreview";
import { Goats } from "@/components/home/Goats";
import { Opening } from "@/components/home/Opening";
import { Steps } from "@/components/home/Steps";
import { WordsProvider } from "@/components/WordsProvider";
import { SITE_NAMES } from "@/config/site";
import { getTexts } from "@/i18n";
import { HTML_LANG, type Lang } from "@/lib/lang";
import { fullUrl, pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata>
{
    const lang = (await params).lang as Lang;
    return pageMetadata(lang, "/", getTexts(lang).home);
}

export default async function HomePage({ params }: PageProps<"/[lang]">)
{
    const lang = (await params).lang as Lang;
    const { common, home } = getTexts(lang);
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAMES[lang],
        description: home.description,
        url: fullUrl(lang, "/"),
        inLanguage: HTML_LANG[lang],
        publisher: { "@type": "Organization", name: "ByteSphere" },
    };

    return (
        <WordsProvider words={{ home }}>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <Opening />
            <EditorPreview t={home} lang={lang} />
            <Goats t={home} common={common} lang={lang} />
            <Steps t={home} />
            <Delivery />
        </WordsProvider>
    );
}
