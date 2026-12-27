"use client";

import { ProductView } from "@/components/product/ProductView";
import { useWords } from "@/components/WordsProvider";
import { useQuery } from "@/hooks/useQuery";

export function MyProduct()
{
    const { mineAbout, mineAsk } = useWords("product");
    const id = useQuery("id");
    return <ProductView key={id} id={id} about={mineAbout} {...mineAsk} />;
}
