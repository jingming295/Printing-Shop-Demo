import type { Metadata } from "next";
import { TemplateGallery } from "@/components/products/TemplateGallery";
import { WordsProvider } from "@/components/WordsProvider";
import { PRODUCTS } from "@/constants/products";
import { getTexts } from "@/i18n";
import { designsOf } from "@/lib/designs";
import type { Lang } from "@/lib/lang";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/templates">): Promise<Metadata>
{
    const lang = (await params).lang as Lang;
    return pageMetadata(lang, "/templates", getTexts(lang).products.gallery);
}

export default async function TemplatesPage({ params }: PageProps<"/[lang]/templates">)
{
    const lang = (await params).lang as Lang;
    const texts = getTexts(lang);
    const designs = Object.fromEntries(PRODUCTS.map((product) => [product.id, designsOf(product, lang, texts).designs]));

    return (
        <WordsProvider words={{ products: texts.products }}>
            <TemplateGallery designs={designs} />
        </WordsProvider>
    );
}
