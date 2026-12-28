import type { Metadata } from "next";
import { Products } from "@/components/seller/Products";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { privateMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/seller/products">): Promise<Metadata>
{
    return privateMetadata(getTexts((await params).lang as Lang).seller.titleProducts);
}

export default function SellerProductsPage()
{
    return <Products />;
}
