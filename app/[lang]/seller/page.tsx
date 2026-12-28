import type { Metadata } from "next";
import { Orders } from "@/components/seller/Orders";
import { getTexts } from "@/i18n";
import type { Lang } from "@/lib/lang";
import { privateMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/seller">): Promise<Metadata>
{
    return privateMetadata(getTexts((await params).lang as Lang).seller.title);
}

export default function SellerPage()
{
    return <Orders />;
}
