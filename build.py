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
import urllib.parse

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

# one page for one project: written in Arabic in src/<name>.html, English text in src/<name>.en.json
PROJECTS = {
    "novyx": {
        "ar": {"title": "مشروع NOVYX | موقع استوديو لبناء العلامات | كوديا", "desc": "كيف يجيب موقع NOVYX عن أسئلة العميل الجديد: من المنهج إلى المشاريع إلى أول رسالة، بالعربية والإنجليزية وعلى الموبايل.", "say": "أهلًا كوديا، شاهدت مشروع NOVYX وأريد أن أتحدث معكم عن موقع لنشاطي.",
               "tokens": {"FIRST": "855", "OTHERFIRST": "958", "NOVYX": "ar"}},
        "en": {"title": "NOVYX | Website for a branding studio | KODEA", "desc": "How the NOVYX website answers a new client's questions, from the studio's approach to its projects and the first message, in Arabic and English and on the phone.", "say": "Hello KODEA, I saw the NOVYX project and would like to talk about a website for my business.",
               "tokens": {"FIRST": "958", "OTHERFIRST": "855", "NOVYX": ""}},
        "copies": ["ar-[0-9].webp", "en-[0-9].webp"],
    },
}


def logo_paths():
    svg = (ROOT / "src" / "logo-horizontal.svg").read_text(encoding="utf-8")
    paths = re.findall(r'<path fill="(#\w+)"[^>]*\sd="([^"]+)"', svg)
    return paths[0][1], paths[1][1], paths[2][1]  # symbol, dot, wordmark


def head(p, pages=PAGES):
    e = html.escape
    return f"""<meta name="description" content="{e(p['desc'])}">
<link rel="canonical" href="{p['url']}">
<link rel="alternate" hreflang="ar" href="{pages['ar']['url']}">
<link rel="alternate" hreflang="en" href="{pages['en']['url']}">
<link rel="alternate" hreflang="x-default" href="{pages['ar']['url']}">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(p['title'])}">
<meta property="og:description" content="{e(p['desc'])}">
<meta property="og:url" content="{p['url']}">
<meta property="og:locale" content="{p['locale']}">
<meta property="og:site_name" content="KODEA">
<meta property="og:image" content="{SITE}/assets/img/share-{p.get('share', p['code'])}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<title>{e(p['title'])}</title>"""


def english(text, name="home"):
    data = json.loads((ROOT / "src" / f"{name}.en.json").read_text(encoding="utf-8"))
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


def project_pages(name):
    return {lang: {**PAGES[lang], **PROJECTS[name][lang], "file": f"{'en/' if lang == 'en' else ''}work/{name}.html", "url": f"{SITE}/{'en/' if lang == 'en' else ''}work/{name}.html",
                   "other": f"../en/work/{name}.html" if lang == "ar" else f"../../work/{name}.html", "share": f"{name}-{lang}"} for lang in PAGES}


def write_project(name, logo):
    """work/<name>.html in both languages, and copies of its pictures for when it is opened from a folder."""
    pages, source = project_pages(name), (ROOT / "src" / f"{name}.html").read_text(encoding="utf-8")
    for lang, p in pages.items():
        text = english(source, name) if lang == "en" else source
        trail = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "KODEA" if lang == "en" else "كوديا", "item": PAGES[lang]["url"]}, {"@type": "ListItem", "position": 2, "name": name.upper(), "item": p["url"]}]}
        facts_tag = '\n<script type="application/ld+json">' + json.dumps(trail, ensure_ascii=False) + "</script>"
        tokens = {"HEAD": head(p, pages) + facts_tag, "LANG": lang, "DIR": p["dir"], "OTHER": p["other"], "OTHERLANG": p["otherlang"], "OTHERNAME": p["othername"], "FONT": "alexandria-arabic" if lang == "ar" else "inter-latin",
                  "BASE": "../" if lang == "ar" else "../../", "HOME": "../index.html", "HELLO": urllib.parse.quote(p["say"]), "SYMBOL": logo[0], "DOT": logo[1], "WORDMARK": logo[2], **p["tokens"]}
        for key, value in tokens.items():
            text = text.replace(f"@@{key}@@", value)
        if "@@" in text:
            raise SystemExit(f"{name}: a @@TOKEN@@ was left in the page")
        if lang == "en" and leftovers(text.replace(">العربية</button>", "><")):
            raise SystemExit(f"{name}: missing English text for:\n  " + "\n  ".join(leftovers(text)))
        out = ROOT / p["file"]
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(text, encoding="utf-8", newline="\n")
        print(f"wrote {p['file']}  ({len(text.encode('utf-8')) // 1024} KB)")
    files = sorted(f for pattern in PROJECTS[name]["copies"] for f in (ROOT / "assets/img" / name).glob(pattern))
    data = {f.stem: "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode() for f in files}
    (ROOT / f"assets/js/{name}-images.js").write_text("/* Generated by build.py. Used only when the page is opened as a file or a picture fails to load. */\n" f"window.KODEA_PROJECT = {json.dumps(data, indent=0)};\n", encoding="utf-8", newline="\n")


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
    groups = [PAGES] + [project_pages(n) for n in PROJECTS]
    urls = "".join(f'  <url><loc>{p["url"]}</loc><xhtml:link rel="alternate" hreflang="ar" href="{g["ar"]["url"]}"/><xhtml:link rel="alternate" hreflang="en" href="{g["en"]["url"]}"/></url>\n' for g in groups for p in g.values())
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
    for name in PROJECTS:
        write_project(name, (symbol, dot, wordmark))


if __name__ == "__main__":
    main()
