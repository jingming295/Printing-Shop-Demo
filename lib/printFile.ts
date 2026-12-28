import { PRODUCTS } from "@/constants/products";
import type { Lang } from "@/lib/lang";
import { printRules } from "@/lib/print";
import type { OrderLine } from "@/lib/store/types";

// 每一行的名字：产品加设计名，同名的第二个起加上号码。文件名和按钮名都用它
export function lineNames(lines: OrderLine[], lang: Lang)
{
    const names = lines.map(({ name, title }) => [name[lang], title].filter(Boolean).join(" "));
    return names.map((name, i) => (names.indexOf(name) < i ? `${name} ${i + 1}` : name));
}

// 示范订单没有存设计，要打开或下载时照模板做一份
export async function withDesign(line: OrderLine, person: string, lang: Lang): Promise<OrderLine>
{
    const product = PRODUCTS.find(({ id }) => id === line.product);
    if (line.doc || !line.template || !product) return line;
    const { makeDoc, templateOf } = await import("@/constants/templates");
    return { ...line, design: `sample-${line.id}`, title: templateOf(product, line.template)?.name[lang] ?? "", doc: makeDoc(product, line.template, person) };
}

// 订单里一个设计的印刷文件。用的是下单那一刻的设计，之后再改也不影响
export async function savePrintFile({ doc, piece }: OrderLine, name: string)
{
    if (!doc) return;
    const { makePdf, saveBlob } = await import("@/lib/design/pdf");
    const { dpi } = printRules(doc.width, doc.height);
    saveBlob(await makePdf(doc, { title: name, foil: piece === "packet", dpi }), `${name}.pdf`);
}
