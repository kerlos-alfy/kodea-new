#!/usr/bin/env python3
"""Build the KODEA home page in Arabic (index.html) and English (en/index.html).

The page is written once, in Arabic, in src/home.html. English text lives in
src/home.en.json: "strings" maps an Arabic text to its English one, "blocks"
swaps whole pieces of markup. Run:  python build.py
"""
import base64
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
SITE = "https://kodeaa.com"
ARABIC = re.compile(r"[\u0600-\u06ff]")
PAGES = {
    "ar": {
        "code": "ar",
        "file": "index.html", "dir": "rtl", "url": f"{SITE}/", "locale": "ar_EG",
        "title": "كوديا | وكالة رقمية تصمّم وتبرمج أي نظام",
        "desc": "كوديا وكالة رقمية متكاملة. نصمّم ونطوّر المواقع والمتاجر والتطبيقات، ونبني أنظمة لإدارة أعمال الشركات في مصر والخليج.",
        "other": "en/index.html", "otherlang": "en", "othername": "English",
    },
    "en": {
        "code": "en",
        "file": "en/index.html", "dir": "ltr", "url": f"{SITE}/en/", "locale": "en_GB",
        "title": "KODEA | A digital agency that designs and builds any system",
        "desc": "KODEA is an integrated digital agency. We design and build websites, stores, apps and business software for companies in Egypt and the Gulf.",
        "other": "../index.html", "otherlang": "ar", "othername": "العربية",
    },
}


def logo_paths():
    svg = (ROOT / "src" / "logo-horizontal.svg").read_text(encoding="utf-8")
    paths = re.findall(r'<path fill="(#\w+)"[^>]*\sd="([^"]+)"', svg)
    return paths[0][1], paths[1][1], paths[2][1]  # symbol, dot, wordmark


def head(p):
    e = html.escape
    return f"""<meta name="description" content="{e(p['desc'])}">
<link rel="canonical" href="{p['url']}">
<link rel="alternate" hreflang="ar" href="{PAGES['ar']['url']}">
<link rel="alternate" hreflang="en" href="{PAGES['en']['url']}">
<link rel="alternate" hreflang="x-default" href="{PAGES['ar']['url']}">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(p['title'])}">
<meta property="og:description" content="{e(p['desc'])}">
<meta property="og:url" content="{p['url']}">
<meta property="og:locale" content="{p['locale']}">
<meta property="og:site_name" content="KODEA">
<meta property="og:image" content="{SITE}/assets/img/share-{p['code']}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<title>{e(p['title'])}</title>"""


def english(text):
    data = json.loads((ROOT / "src" / "home.en.json").read_text(encoding="utf-8"))
    for ar, en in data["blocks"].items():
        if ar not in text:
            raise SystemExit(f"English block no longer matches the page: {ar[:70]}")
        text = text.replace(ar, en)
    for ar, en in sorted(data["strings"].items(), key=lambda kv: -len(kv[0])):
        value = lambda m, en=en: m.group(1) + en
        text = re.sub(r"([>'\"])" + re.escape(ar) + r"(?=[<'\"])", value, text)
    text = text.replace('assets/img/steps/', 'assets/img/steps/en-')
    text = text.replace("'assets/", "'../assets/").replace('"assets/', '"../assets/')
    return text


def leftovers(text):
    """Arabic that would still be visible on the English page."""
    text = re.sub(r"<title>.*?</title>|<a class=\"lang\".*?</a>|(?<!:)//[^\n]*|٠-٩|٠١٢٣٤٥٦٧٨٩", "", text)
    text = re.sub(r"return \['(?:أهلًا|Hello KODEA).*|`أحتاج إلى.*|const digits.*|const initial = .*|const HINTS = .*|document\.fonts\.load\(`.*|<!--.*?-->", "", text)
    return sorted({m.group(0) for m in re.finditer(r"[^<>'\"`\n]*[\u0600-\u06ff][^<>'\"`\n]*", text)})


def facts(p, text):
    """What search engines read: who KODEA is, and the questions on the page."""
    plain = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s)).strip()
    asked = re.findall(r"<summary>(.*?)</summary><p>(.*?)</p>", text)
    graph = [
        {"@type": "ProfessionalService", "@id": f"{SITE}/#kodea", "name": "KODEA", "alternateName": "كوديا", "url": p["url"], "description": p["desc"], "logo": f"{SITE}/assets/img/favicon_512.png",
         "image": f"{SITE}/assets/img/share-{p['code']}.jpg", "email": "hello@kodeaa.com", "telephone": ["+971507024241", "+201211147966"], "areaServed": ["EG", "AE", "SA", "KW", "QA", "BH", "OM"], "availableLanguage": ["ar", "en"]},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in asked]},
    ]
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/") + "</script>"


def write_images():
    """Copies of the project pictures for when the page is opened straight from a folder."""
    source = (ROOT / "src" / "home.html").read_text(encoding="utf-8")
    names = sorted(set(re.findall(r"src: '((?:work|phone|wall)/[^']+)'", source)))
    data = {n: "data:image/webp;base64," + base64.b64encode((ROOT / "assets/img" / n).read_bytes()).decode() for n in names}
    (ROOT / "assets/js/work-images.js").write_text(
        "/* Generated by build.py. Used only when the page is opened as a file or a picture fails to load. */\n"
        f"window.KODEA_IMAGES = {json.dumps(data, indent=0)};\n", encoding="utf-8", newline="\n")


def write_three():
    """three.js and the few extras the page uses, joined into one ordinary script.
    Browsers refuse module files when the page is opened straight from a folder; this works in both."""
    base, done, out = ROOT / "src/three", {}, []

    def add(path):
        path = path.resolve()
        if path in done:
            return done[path]
        text, uses = path.read_text(encoding="utf-8"), []

        def bring(m):
            names = re.sub(r"\s+", " ", m.group(1)).strip(" ,").replace(" as ", ": ")
            uses.append(f"const {{ {names} }} = {add(main_file if m.group(2) == 'three' else path.parent / m.group(2))};")
            return ""
        text = re.sub(r"^import\s*\{([^}]*)\}\s*from\s*'([^']+)';", bring, text, flags=re.M)
        names = []
        text, n = re.subn(r"export\s*\{([^}]*)\};?\s*$", lambda m: names.append(m.group(1)) or "", text)
        if n != 1 or re.search(r"^\s*(import|export)\b", text, re.M):
            raise SystemExit(f"Cannot join {path.name}: its imports or exports changed shape")
        pairs = [x.split(" as ") for x in (y.strip() for y in names[0].split(",")) if x]
        done[path] = f"M{len(done)}"
        out.append(f"const {done[path]} = (() => {{\n" + "\n".join(uses) + text + "\nreturn { " + ", ".join(f"{p[-1]}: {p[0]}" for p in pairs) + " };\n})();")
        return done[path]

    main_file = base / "build/three.module.min.js"
    extras = ["postprocessing/EffectComposer", "postprocessing/RenderPass", "postprocessing/UnrealBloomPass", "postprocessing/OutputPass", "geometries/RoundedBoxGeometry"]
    everything = [add(main_file)] + [add(base / f"examples/jsm/{n}.js") for n in extras]
    (ROOT / "assets/js/three.js").write_text("/* Generated by build.py from src/three (three.js 0.170.0, MIT licence: src/three/LICENSE). */\n(() => {\n'use strict';\n" + "\n".join(out)
        + "\nwindow.KodeaThree = { " + ", ".join(f"...{m}" for m in everything) + " };\n})();\n", encoding="utf-8", newline="\n")


def main():
    symbol, dot, wordmark = logo_paths()
    source = (ROOT / "src" / "home.html").read_text(encoding="utf-8")
    source = source.replace("@@SYMBOL@@", symbol).replace("@@DOT@@", dot).replace("@@WORDMARK@@", wordmark)
    key = json.loads((ROOT / "src" / "config.json").read_text(encoding="utf-8"))["pagespeed_key"].strip()
    if key:
        source = source.replace("@@PSI_KEY@@", key)
    else:  # no key, no speed tool
        source = re.sub(r"<!--psi-->.*?<!--/psi-->", "", source, flags=re.S)
        source = re.sub(r"/\* -+ how fast is the site.*?(?=/\* -+ the visitor's own site)", "", source, flags=re.S)
    write_images()
    write_three()
    urls = "".join(f'  <url><loc>{p["url"]}</loc><xhtml:link rel="alternate" hreflang="ar" href="{PAGES["ar"]["url"]}"/><xhtml:link rel="alternate" hreflang="en" href="{PAGES["en"]["url"]}"/></url>\n' for p in PAGES.values())
    (ROOT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n{urls}</urlset>\n', encoding="utf-8", newline="\n")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /old-home/\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8", newline="\n")
    for lang, p in PAGES.items():
        text = english(source) if lang == "en" else source
        for key, value in {"HEAD": head(p), "LANG": lang, "DIR": p["dir"], "OTHER": p["other"], "OTHERLANG": p["otherlang"], "OTHERNAME": p["othername"], "FONT": "alexandria-arabic" if lang == "ar" else "inter-latin"}.items():
            text = text.replace(f"@@{key}@@", value)
        if lang == "en" and leftovers(text):
            raise SystemExit("Missing English text for:\n  " + "\n  ".join(leftovers(text)))
        text = text.replace("</head>", facts(p, text) + "\n</head>", 1)
        out = ROOT / p["file"]
        out.parent.mkdir(exist_ok=True)
        out.write_text(text, encoding="utf-8", newline="\n")
        print(f"wrote {p['file']}  ({len(text.encode('utf-8')) // 1024} KB)")


if __name__ == "__main__":
    main()
