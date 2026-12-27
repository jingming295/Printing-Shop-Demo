import type { Metadata } from "next";
import { MyProduct } from "@/components/product/MyProduct";
import { WordsProvider } from "@/components/WordsProvider";
import { SITE_NAME } from "@/config/site";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { privateMetadata } from "@/lib/metadata";

export const metadata: Metadata = privateMetadata(SITE_NAME);

// 卖家自己加的产品，只存在这个浏览器里：/products/mine?id=…
export default async function MyProductPage({ params }: PageProps<"/[lang]/products/mine">)
{
    const { product } = getTexts((await params).lang as Lang);
    return (
        <WordsProvider words={{ product }}>
            <MyProduct />
        </WordsProvider>
    );
}
