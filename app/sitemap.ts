import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/constants/products";
import { LANGS } from "@/lib/lang";
import { fullUrl, languageUrls } from "@/lib/metadata";
import { productPath } from "@/lib/product";

export default function sitemap(): MetadataRoute.Sitemap
{
    const paths = ["/", "/products", "/templates", ...PRODUCTS.map(productPath), "/editor", "/about"];
    return paths.flatMap((path) => LANGS.map((lang) => ({ url: fullUrl(lang, path), alternates: { languages: languageUrls(path) } })));
}
