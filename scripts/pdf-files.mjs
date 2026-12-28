// 读 PDF 要用的文件（线程、字符表、标准字体、解码器）从 node_modules 复制到 public/pdfjs。
// yarn dev 和 yarn build 之前会自动运行，这样版本永远和装着的 pdfjs-dist 一样。
import { cp, mkdir, rm } from "node:fs/promises";
import { basename } from "node:path";

const from = new URL("../node_modules/pdfjs-dist/", import.meta.url), to = new URL("../public/pdfjs/", import.meta.url);

await rm(to, { recursive: true, force: true });
await mkdir(to, { recursive: true });
await Promise.all(["LICENSE", "legacy/build/pdf.worker.min.mjs", "cmaps", "iccs", "standard_fonts", "wasm"].map((file) =>
    // quickjs 是给 PDF 里的脚本用的，我们不运行脚本
    cp(new URL(file, from), new URL(basename(file), to), { recursive: true, filter: (path) => !/quickjs/i.test(path) })));
