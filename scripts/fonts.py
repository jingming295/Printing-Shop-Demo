# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.67.0", "brotli==1.2.0"]
# ///
"""用开源字体的原始文件裁出全站要用的字体。

  uv run scripts/fonts.py            全部重做
  uv run scripts/fonts.py --ui       只重做网站文字用到的中文（改过文字之后跑这个，很快）
  uv run scripts/fonts.py --check    网站文字里有中文字没有字体时报错

会写 public/fonts/*、app/fonts.css、lib/fonts.generated.ts、lib/cjk.generated.json，这些都不要手改。
"""

import hashlib
import io
import json
import re
import sys
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "fonts"
CACHE = ROOT / "node_modules" / ".cache" / "fonts"
CSS = ROOT / "app" / "fonts.css"
TS = ROOT / "lib" / "fonts.generated.ts"
CJK = ROOT / "lib" / "cjk.generated.json"

GOOGLE = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
SOURCES = {
    "AlbertSans": "albertsans/AlbertSans%5Bwght%5D.ttf",
    "YoungSerif": "youngserif/YoungSerif-Regular.ttf",
    "Caprasimo": "caprasimo/Caprasimo-Regular.ttf",
    "Shrikhand": "shrikhand/Shrikhand-Regular.ttf",
    "DelaGothicOne": "delagothicone/DelaGothicOne-Regular.ttf",
    "Anton": "anton/Anton-Regular.ttf",
    "Pacifico": "pacifico/Pacifico-Regular.ttf",
    "ElMessiri": "elmessiri/ElMessiri%5Bwght%5D.ttf",
    "NotoSerifSC": "notoserifsc/NotoSerifSC%5Bwght%5D.ttf",
    "NotoSansSC": "notosanssc/NotoSansSC%5Bwght%5D.ttf",
}
# 照 Google 的分法把中文切成小份：常一起出现的字放在同一份
SLICES = "https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@900&display=swap"
AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36"

LATIN = "U+20-7E,U+A0-17F,U+218-21B,U+2C6,U+2DA,U+2DC,U+2010-2015,U+2018-201E,U+2020-2022,U+2026,U+202F,U+2030,U+2032-2033,U+2039-203A,U+2044,U+20AC,U+2122,U+2190-2193,U+2212"

# 网站自己用的：名称、来源、粗细、加载前顶替它的系统字体
SITE = [
    ("Young Serif", "YoungSerif", None, "Times New Roman"),
    ("Albert Sans", "AlbertSans", (400, 900), "Arial"),
    ("Caprasimo", "Caprasimo", None, "Times New Roman"),
]
# 编辑器里排设计用的。用 WOFF 1，因为导出 PDF 时要从同一个文件里读字形
LETTERING = [
    ("Caprasimo", "Caprasimo", 400, None),
    ("Albert Sans", "AlbertSans", 400, 400),
    ("Albert Sans", "AlbertSans", 700, 700),
    ("Albert Sans", "AlbertSans", 900, 900),
    ("Young Serif", "YoungSerif", 400, None),
    ("Shrikhand", "Shrikhand", 400, None),
    ("Dela Gothic One", "DelaGothicOne", 400, None),
    ("Anton", "Anton", 400, None),
    ("Pacifico", "Pacifico", 400, None),
    ("El Messiri", "ElMessiri", 700, 700),
]
CHINESE = [("Noto Serif SC", "NotoSerifSC", 900), ("Noto Sans SC", "NotoSansSC", 400), ("Noto Sans SC", "NotoSansSC", 700)]

# 网站自己的文字，一行一个文件，页面只下载用得到的那几个
UI_PARTS = [
    ("latin-pages", ["i18n/en", "i18n/ms", "components/site/Languages.tsx"]),
    ("shared", ["i18n/zh/common.ts", "constants", "config", "lib/measure.ts"]),
    ("home", ["i18n/zh/home.ts"]),
    ("products", ["i18n/zh/products.ts", "i18n/zh/product.ts", "i18n/zh/about.ts"]),
    ("orders", ["i18n/zh/basket.ts", "i18n/zh/bill.ts"]),
    ("work", ["i18n", "components", "app", "lib"]),
]
# 去掉注释时要认得字符串，网址里的 // 不是注释
CODE = re.compile(r'''"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`|//[^\n]*|/\*.*?\*/''', re.S)
HAN = re.compile(r"[\u2e80-\u2fdf\u3000-\u303f\u3105-\u312f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]")


def fetch(url, name):
    path = CACHE / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        request = urllib.request.Request(url, headers={"User-Agent": AGENT})
        path.write_bytes(urllib.request.urlopen(request, timeout=300).read())
    return path


def source(name):
    return fetch(GOOGLE + SOURCES[name], name + ".ttf")


def parse_ranges(text):
    chars = set()
    for part in text.replace("U+", "").split(","):
        a, _, b = part.strip().partition("-")
        chars.update(range(int(a, 16), int(b or a, 16) + 1))
    return chars


def write_ranges(codes):
    out, codes = [], sorted(codes)
    for c in codes:
        if out and out[-1][1] == c - 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out)


def cut(font, codes, features):
    from fontTools import subset

    options = subset.Options()
    options.layout_features = features
    options.name_IDs = [1, 2, 4, 6]
    options.notdef_outline = True
    options.hinting = False
    worker = subset.Subsetter(options)
    worker.populate(unicodes=codes)
    worker.subset(font)
    return font


def save(font, flavor, folder, name):
    buffer = io.BytesIO()
    font.flavor = flavor
    font["head"].modified = font["head"].created  # 同样的输入要得到同样的文件
    font.recalcTimestamp = False
    font.save(buffer)
    data = buffer.getvalue()
    folder.mkdir(parents=True, exist_ok=True)
    file = folder / f"{name}.{hashlib.sha256(data).hexdigest()[:8]}.{flavor}"
    file.write_bytes(data)
    return "/" + file.relative_to(ROOT / "public").as_posix(), len(data)


def open_font(name, codes, features, weight=None):
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer

    font = cut(TTFont(source(name), recalcTimestamp=False), codes, features)
    if weight and "fvar" in font:
        font = instancer.instantiateVariableFont(font, {"wght": weight}, inplace=True)
    return font


SHAPING = ["kern", "mark", "mkmk", "ccmp", "locl", "liga", "lnum", "tnum", "onum", "pnum"]


def site_font(job):
    family, name, weights, fallback = job
    font = open_font(name, parse_ranges(LATIN), SHAPING, weights)
    upem, metrics, cmap = font["head"].unitsPerEm, font["hmtx"], font.getBestCmap()
    # 按平均字宽调整顶替字体的大小（算法同 next/font），字体到了页面也不会跳
    sample = "aaabcdeeeefghiijklmnnoopqrrssttuvwxyz      "
    average = sum(metrics[cmap[ord(c)]][0] for c in sample) / len(sample) / upem
    known = {"Arial": 934.5116279069767 / 2048, "Times New Roman": 854.3953488372093 / 2048}[fallback]
    size, hhea = average / known, font["hhea"]
    file, bytes_ = save(font, "woff2", OUT, name.lower())
    percent = lambda v: f"{v * 100:.2f}%"
    weight = f"{weights[0]} {weights[1]}" if weights else "400"
    css = f"""@font-face {{ font-family: '{family}'; font-weight: {weight}; font-display: swap; src: url('{file}') format('woff2'); unicode-range: {LATIN} }}
@font-face {{ font-family: '{family} Fallback'; src: local('{fallback}'); size-adjust: {percent(size)}; ascent-override: {percent(hhea.ascent / upem / size)}; descent-override: {percent(-hhea.descent / upem / size)}; line-gap-override: {percent(hhea.lineGap / upem / size)} }}
"""
    widths = {}
    if name == "Caprasimo":
        widths = {chr(c): round(metrics[g][0] / upem * 1000) for c, g in sorted(cmap.items()) if c not in (0x2060,)}
    return {"family": family, "file": file, "css": css, "widths": widths, "size": bytes_}


def lettering_font(job):
    family, name, weight, axis = job
    font = open_font(name, parse_ranges(LATIN), ["kern", "mark", "mkmk", "ccmp"], axis)
    file, size = save(font, "woff", OUT, f"{name.lower()}-{weight}")
    return {"family": family, "weight": weight, "file": file, "size": size}


def charset():
    """GB 2312 的简体字，加上 Big5 里常用的那一半繁体字。"""
    chars = set()
    for a in range(0xA1, 0xF8):
        for b in range(0xA1, 0xFF):
            try:
                chars.add(bytes([a, b]).decode("gb2312"))
            except UnicodeDecodeError:
                pass
    for a in range(0xA4, 0xC7):
        for b in [*range(0x40, 0x7F), *range(0xA1, 0xFF)]:
            try:
                chars.add(bytes([a, b]).decode("big5"))
            except UnicodeDecodeError:
                pass
    return {c for c in chars if HAN.match(c)}


def slices():
    css = fetch(SLICES, "slices.css").read_text("utf8")
    wanted, out, left = charset(), [], []
    for text in re.findall(r"unicode-range:\s*([^;]+);", css):
        chars = sorted(chr(c) for c in parse_ranges(text) if chr(c) in wanted)
        wanted -= set(chars)
        if len(chars) >= 60:
            out.append("".join(chars))
        else:
            left += chars
    left += sorted(wanted)
    out += ["".join(left[i:i + 100]) for i in range(0, len(left), 100)]
    return out


def chinese_weight(job):
    from fontTools.ttLib import TTFont

    (family, name, weight), parts = job
    font = open_font(name, [ord(c) for part in parts for c in part], ["ccmp"], weight)
    plain = io.BytesIO()
    font.save(plain)
    files, size = [], 0
    for i, part in enumerate(parts):
        plain.seek(0)
        piece = cut(TTFont(plain, recalcTimestamp=False), [ord(c) for c in part], ["ccmp"])
        file, bytes_ = save(piece, "woff", OUT / "cjk", f"{name.lower()}-{weight}-{i}")
        files.append(file.rsplit("/", 1)[1])
        size += bytes_
    return {"family": family, "weight": weight, "files": files, "size": size}


def ui_parts():
    """网站文字里的每个中文字，放进第一个用到它的那一份。"""
    seen, out = set(), []
    for name, places in UI_PARTS:
        chars = set()
        for place in places:
            path = ROOT / place
            files = [path] if path.is_file() else sorted(p for p in path.rglob("*") if p.suffix in (".ts", ".tsx")) if path.exists() else []
            for file in files:
                if "generated" in file.name:
                    continue
                text = CODE.sub(lambda m: "" if m[0][0] == "/" else m[0], file.read_text("utf8"))
                chars.update(HAN.findall(text))
        chars -= seen
        seen |= chars
        out.append((name, "".join(sorted(chars))))
    return out


def ui_font(job):
    part, chars, family, name, weights = job
    font = open_font(name, [ord(c) for c in chars], ["ccmp"], weights)
    file, size = save(font, "woff2", OUT / "ui", f"{name.lower()}-{part}")
    weight = f"{weights[0]} {weights[1]}" if isinstance(weights, tuple) else str(weights)
    css = f"@font-face {{ font-family: '{family}'; font-weight: {weight}; font-display: swap; src: url('{file}') format('woff2'); unicode-range: {write_ranges(ord(c) for c in chars)} }}\n"
    return {"part": part, "family": family, "file": file, "css": css, "size": size}


def licence():
    texts = [fetch(GOOGLE + path.split("/")[0] + "/OFL.txt", f"OFL-{name}.txt").read_text("utf8").replace("\r", "") for name, path in SOURCES.items()]
    heads = [f"{name}: {text.strip().splitlines()[0]}" for name, text in zip(SOURCES, texts)]
    body = texts[0].split("\n", 1)[1].strip()
    return "The fonts in this folder are subsets of these open fonts:\n\n" + "\n".join(heads) + "\n\n" + body + "\n"


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    parts = ui_parts()
    if mode == "--check":
        have = set()
        for text in re.findall(r"Noto Sans SC'[^}]*unicode-range: ([^ }]+)", CSS.read_text("utf8")):
            have |= {chr(c) for c in parse_ranges(text)}
        missing = sorted(set("".join(chars for _, chars in parts)) - have)
        if missing:
            sys.exit(f"{len(missing)} Chinese characters have no font: {''.join(missing)}\nRun: uv run scripts/fonts.py --ui")
        print("Every Chinese character in the site's texts has a font.")
        return

    for name in SOURCES:
        source(name)
    everything = mode != "--ui"
    jobs = [(p, c, *font) for font in (("Noto Sans SC", "NotoSansSC", (400, 900)), ("Noto Serif SC", "NotoSerifSC", 900)) for p, c in parts if c]
    with ProcessPoolExecutor(4) as pool:
        ui = pool.map(ui_font, jobs)
        if everything:
            pieces = slices()
            chinese = pool.map(chinese_weight, [(c, pieces) for c in CHINESE])
            site, letters = list(pool.map(site_font, SITE)), list(pool.map(lettering_font, LETTERING))
            chinese = list(chinese)
        ui = list(ui)

    shared = f"export const PRELOAD_ZH = {json.dumps([u['file'] for u in ui if u['part'] == 'shared'])};"
    if everything:
        own = {s["family"] for s in site}
        css = "/* 由 scripts/fonts.py 生成，不要手改 */\n" + "".join(s["css"] for s in site)
        css += "".join(f"@font-face {{ font-family: '{x['family']}'; font-weight: {x['weight']}; font-display: swap; src: url('{x['file']}') format('woff') }}\n" for x in letters if x["family"] not in own)
        ts = f"""// 由 scripts/fonts.py 生成，不要手改

// 每一页一打开就要用的字体；中文页还要自己的第一份字
export const PRELOAD = {json.dumps([s["file"] for s in site])};
{shared}

// 招牌字体每个字母的宽度，单位是字号的千分之一
export const SHOP_WIDTHS: Record<string, number> = {json.dumps(next(s["widths"] for s in site if s["widths"]), ensure_ascii=False)};

// 编辑器里的字体。导出 PDF 时从这些文件里读字形
export const LETTERING = {json.dumps([{k: x[k] for k in ("family", "weight", "file")} for x in letters], indent=4)} as const;
"""
        CJK.write_text(json.dumps({"chars": pieces, "fonts": [{k: c[k] for k in ("family", "weight", "files")} for c in chinese]}, ensure_ascii=False, separators=(",", ":")) + "\n", "utf8")
        (OUT / "OFL.txt").write_text(licence(), "utf8")
    else:
        css = "".join(line for line in CSS.read_text("utf8").splitlines(True) if "/fonts/ui/" not in line)
        ts = re.sub(r"export const PRELOAD_ZH = .*", lambda _: shared, TS.read_text("utf8"))
    CSS.write_text(css + "".join(u["css"] for u in ui), "utf8")
    TS.write_text(ts, "utf8")

    # 上次留下、已经没人用的文件
    used = set(re.findall(r"/fonts/[\w./-]+\.woff2?", CSS.read_text("utf8") + ts))
    used |= {f"/fonts/cjk/{f}" for font in json.loads(CJK.read_text("utf8"))["fonts"] for f in font["files"]}
    for file in OUT.rglob("*.woff*"):
        if "/" + file.relative_to(ROOT / "public").as_posix() not in used:
            file.unlink()

    show = lambda rows: ", ".join(f"{r.get('part') or r['family']} {r['size'] / 1024:.0f} KB" for r in rows)
    print("texts:", ", ".join(f"{p} {len(c)}" for p, c in parts), "|", show(ui))
    if everything:
        print("site:", show(site), "| lettering:", show(letters))
        print("chinese:", len(pieces), "files each,", ", ".join(f"{c['family']} {c['weight']} {c['size'] / 1048576:.2f} MB" for c in chinese))


if __name__ == "__main__":
    main()
