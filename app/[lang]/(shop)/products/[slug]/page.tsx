import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/product/ProductView";
import { WordsProvider } from "@/components/WordsProvider";
import { SITE_NAMES } from "@/config/site";
import { PRODUCTS } from "@/constants/products";
import { getTexts } from "@/i18n";
import { designsOf } from "@/lib/designs";
import { fill } from "@/lib/fill";
import type { Lang } from "@/lib/lang";
import { priceLine } from "@/lib/measure";
import { fullUrl, pageMetadata } from "@/lib/metadata";
import { productPath } from "@/lib/product";

type Props = PageProps<"/[lang]/products/[slug]">;

export const generateStaticParams = () => PRODUCTS.map(({ slug }) => ({ slug }));

async function find(params: Props["params"])
{
    const { lang, slug } = await params as { lang: Lang; slug: string };
    const product = PRODUCTS.find((item) => item.slug === slug);
    if (!product) notFound();
    const texts = getTexts(lang);
    return { lang, product, texts, item: texts.items[product.id as keyof typeof texts.items] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata>
{
    const { lang, product, item } = await find(params);
    return pageMetadata(lang, productPath(product), { title: item.title, description: fill(item.description, priceLine(lang, product, product.least)) }, product.slug);
}

export default async function ProductPage({ params }: Props)
{
    const { lang, product, texts, item } = await find(params);
    const steps = [[SITE_NAMES[lang], "/"], [texts.common.products, "/products"], [product.name[lang], productPath(product)]];
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: steps.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: fullUrl(lang, path) })),
    };

    return (
        <WordsProvider words={{ product: texts.product }}>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <ProductView id={product.id} about={item.about} ask={item.ask} answer={item.answer} {...designsOf(product, lang, texts)} />
        </WordsProvider>
    );
}
