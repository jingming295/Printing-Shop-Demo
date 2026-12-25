import type { PRODUCTS } from "@/constants/products";

type Product = (typeof PRODUCTS)[number];

// 例：RM 17.50 per Box (100 pieces in each Box), minimum order 2 Boxes
export function describePrice({ specs, pricing }: Product)
{
    const pack = specs.qtyPerUnit > 1 ? ` (${specs.qtyPerUnit} pieces in each ${specs.unit})` : "";
    const min = `${specs.minOrder} ${specs.minOrder === 1 ? specs.unit : specs.unitPlural}`;
    return `RM ${pricing.unitPrice.toFixed(2)} per ${specs.unit}${pack}, minimum order ${min}`;
}
