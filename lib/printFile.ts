import type { OrderLine } from "@/lib/store/types";
import { printRules } from "@/lib/print";

// 订单里一个设计的印刷文件。用的是下单那一刻的设计，之后再改也不影响
export async function savePrintFile({ doc, piece }: OrderLine, name: string)
{
    if (!doc) return;
    const { makePdf, saveBlob } = await import("@/lib/design/pdf");
    const { dpi } = printRules(doc.width, doc.height);
    saveBlob(await makePdf(doc, { title: name, foil: piece === "packet", dpi }), `${name}.pdf`);
}
