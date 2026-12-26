#!/usr/bin/env python3
"""Build the KODEA home page in Arabic (index.html) and English (en/index.html).

The page is written once, in Arabic, in src/home.html. English text lives in
src/home.en.json: "strings" maps an Arabic text to its English one, "blocks"
swaps whole pieces of markup. Run:  python build.py

python build.py --drafts  also shows client words that are not approved yet (src/clients.json), marked as samples.
Use it for trying things out only. What goes online is built without it.
"""
import base64
import html
import json
import pathlib
import re
import sys
import urllib.parse

ROOT = pathlib.Path(__file__).parent
SITE = "https://kodeaa.com"
ARABIC = re.compile(r"[\u0600-\u06ff]")
PAGES = {
    "ar": {
        "code": "ar",
        "file": "index.html", "dir": "rtl", "url": f"{SITE}/", "locale": "ar_AR",
        "title": "كوديا | وكالة رقمية تصمّم وتبرمج أي نظام",
        "desc": "كوديا وكالة رقمية متكاملة. نصمّم ونطوّر المواقع والمتاجر والتطبيقات، ونبني أنظمة لإدارة أعمال الشركات.",
        "other": "en/index.html", "otherlang": "en", "othername": "English",
    },
    "en": {
        "code": "en",
        "file": "en/index.html", "dir": "ltr", "url": f"{SITE}/en/", "locale": "en_GB",
        "title": "KODEA | A digital agency that designs and builds any system",
        "desc": "KODEA is an integrated digital agency. We design and build websites, stores, apps and business software for companies.",
        "other": "../index.html", "otherlang": "ar", "othername": "العربية",
    },
}

# one page for one project. src/project.html is the frame they share; src/projects/<name>.html holds a project's own part,
# in Arabic, with its English text in <name>.en.json. The order here is the order of "next project".
PROJECTS = {
    "novyx": {
        "ar": {"name": "NOVYX", "lead": "كيف يقدّم استوديو إبداعي منهجه لعميل جديد؟", "title": "مشروع NOVYX | موقع استوديو لبناء العلامات | كوديا", "desc": "كيف يجيب موقع NOVYX عن أسئلة العميل الجديد: من المنهج إلى المشاريع إلى أول رسالة، بالعربية والإنجليزية وعلى الموبايل.", "say": "أهلًا كوديا، شاهدت مشروع NOVYX وأريد أن أتحدث معكم عن موقع لنشاطي.",
               "tokens": {"FIRST": "855", "OTHERFIRST": "958", "NOVYX": "ar"}},
        "en": {"name": "NOVYX", "lead": "How does a creative studio show a new client the way it thinks?", "title": "NOVYX | Website for a branding studio | KODEA", "desc": "How the NOVYX website answers a new client's questions, from the studio's approach to its projects and the first message, in Arabic and English and on the phone.", "say": "Hello KODEA, I saw the NOVYX project and would like to talk about a website for my business.",
               "tokens": {"FIRST": "958", "OTHERFIRST": "855", "NOVYX": ""}},
    },
    "hq-coating": {
        "ar": {"name": "HQ Coating", "lead": "ماذا يحدث للمعدن قبل أن يغادر المصنع؟", "title": "مشروع HQ Coating | موقع مصنع لطلاء المعادن | كوديا", "desc": "كيف يجيب موقع HQ Coating عن أسئلة المقاول: من تحضير المعدن إلى المقاسات وطلب السعر، بالعربية والإنجليزية وعلى الموبايل.", "say": "أهلًا كوديا، شاهدت مشروع HQ Coating وأريد أن أتحدث معكم عن موقع لمصنعي.", "tokens": {}},
        "en": {"name": "HQ Coating", "lead": "What happens to the metal before it leaves the factory?", "title": "HQ Coating | Website for a metal coating factory | KODEA", "desc": "How the HQ Coating website answers a contractor's questions, from preparing the metal to sizes and asking for a price, in Arabic and English and on the phone.", "say": "Hello KODEA, I saw the HQ Coating project and would like to talk about a website for my factory.", "tokens": {}},
    },
    "optimomania": {
        "ar": {"name": "OptimoMania", "lead": "رحلة بموعد محدّد أم برنامج خاص؟", "title": "مشروع OptimoMania | موقع شركة سياحة | كوديا", "desc": "كيف يساعد موقع OptimoMania المسافر على الاختيار بين رحلة بموعد محدّد وبرنامج خاص، من المواعيد والأسعار إلى برنامج كل يوم.", "say": "أهلًا كوديا، شاهدت مشروع OptimoMania وأريد أن أتحدث معكم عن موقع لشركة سياحة.", "tokens": {"BUILDER": "7"}},
        "en": {"name": "OptimoMania", "lead": "A scheduled departure or a private itinerary?", "title": "OptimoMania | Website for a travel company | KODEA", "desc": "How the OptimoMania website helps travellers choose between a scheduled departure and a private itinerary, from dates and prices to the daily programme.", "say": "Hello KODEA, I saw the OptimoMania project and would like to talk about a website for a travel company.", "tokens": {"BUILDER": "8"}},
    },
    "control-oil": {
        "ar": {"name": "كنترول أويل", "lead": "عطل طارئ أم تجهيز شبكة لمكتب؟", "title": "مشروع كنترول أويل | موقع خدمات للمنازل والشركات | كوديا", "desc": "كيف يخدم موقع كنترول أويل صاحب العطل الطارئ ومن يجهّز مكتبه: صفحة لكل خدمة، وزر اتصال لا يغيب، بالعربية والإنجليزية.", "say": "أهلًا كوديا، شاهدت مشروع كنترول أويل وأريد أن أتحدث معكم عن موقع لخدماتي.", "tokens": {"PREP": "6", "FAQ": "7", "CLIENTLANG": ""}},
        "en": {"name": "Control Oil", "lead": "An urgent fault, or a network for an office?", "title": "Control Oil | Website for home and business services | KODEA", "desc": "How the Control Oil website serves both an urgent fault and a planned office network: a page for every service and a call button that never leaves, in Arabic and English.", "say": "Hello KODEA, I saw the Control Oil project and would like to talk about a website for my services.", "tokens": {"PREP": "5", "FAQ": "6", "CLIENTLANG": "en/"}},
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


def english(text, *names):
    data = {"strings": {}, "blocks": {}}
    for name in names or ("home",):
        part = json.loads((ROOT / "src" / f"{name}.en.json").read_text(encoding="utf-8"))
        data["strings"].update(part["strings"])
        data["blocks"].update(part["blocks"])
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


DRAFTS = "--drafts" in sys.argv
CLIENT_WORDS = {"ar": {"title": "عملاؤنا", "see": "شاهد المشروع من الداخل", "visit": "زيارة الموقع", "seeit": "اضغط على الشعار لمشاهدة المشروع", "visitit": "اضغط على الشعار لزيارة الموقع", "draft": "رأي مؤقت للتجربة", "stop": "إيقاف المؤشر", "play": "تشغيل المؤشر", "comma": "، ", "over": "حرّك المؤشر على أي شعار لتقرأ رأي صاحبه.", "tap": "اضغط على أي شعار لتقرأ رأي صاحبه.", "over0": "حرّك المؤشر على أي شعار لتعرف صاحبه.", "tap0": "اضغط على أي شعار لتعرف صاحبه."},
                "en": {"title": "Our clients", "see": "See the project from the inside", "visit": "Visit the website", "seeit": "Click the logo to see the project", "visitit": "Click the logo to visit the website", "draft": "Sample words for now", "stop": "Stop the pointer", "play": "Start the pointer", "comma": ", ", "over": "Move over any logo to read what they said.", "tap": "Tap any logo to read what they said.", "over0": "Move over any logo to see who it is.", "tap0": "Tap any logo to see who it is."}}


def clients(lang):
    """Every client's logo, and the pointer that presses them. Their own words show only when marked "approved" in src/clients.json; until then, a line about the project."""
    everything, w, e = json.loads((ROOT / "src/clients.json").read_text(encoding="utf-8")), CLIENT_WORDS[lang], html.escape
    words, logos, spoke = "", "", False
    if DRAFTS:  # sample opinions live in a file that never leaves this computer
        for v in everything:
            if v["approved"] is not True:
                for x, texts in json.loads((ROOT / "src/clients.samples.json").read_text(encoding="utf-8")).get(v["id"], {}).items():
                    v[x].update(texts)
    for v in everything:
        if v["approved"] is True and any(v[x][k].strip() in ("", "اسم العميل", "المسمى الوظيفي", "Client name", "Job title") for x in PAGES for k in ("text", "by", "role")):
            raise SystemExit(f"src/clients.json: {v['id']} is approved but still has sample text")
        t, said, name = v[lang], v["approved"] is True or DRAFTS, e(v[lang]["name"])
        spoke = spoke or said
        body = f'<blockquote>{e(t["text"])}</blockquote>' if said else f'<p>{e(t["line"])}</p>' if t["line"] else ""
        by = "" if not said else f'<p class="c-by">{e(t["by"])}{w["comma"]}{e(t["role"])}</p>' if v["approved"] is True else f'<p class="c-by">{w["draft"]}</p>'
        inside, link = "project" in v, f'work/{v["project"]}.html' if "project" in v else e(v.get("link", ""))
        to = f' href="{link}"' + ("" if inside else ' target="_blank" rel="noopener"')
        go = f'<p class="c-go"><span class="by-mouse">{w["seeit" if inside else "visitit"]}</span><a class="by-touch" tabindex="-1"{to}>{w["see" if inside else "visit"]}</a></p>' if link else ""
        words += f'<article class="c-one" id="c-{v["id"]}" data-id="{v["id"]}"><h3><bdi>{name}</bdi><span>{w["comma"]}{e(t["kind"])}</span></h3>{body}{by}{go}</article>'
        x, wide, tall = v.get("logo", (0, 0, 0))  # where it sits in assets/img/client-logos.webp
        art, more = ("<i></i><i></i>", f' style="--x:{x};--w:{wide};--h:{tall}"') if wide else (f"<bdi>{name}</bdi>", "")
        tag, attrs = ("a", to) if link else ("button", ' type="button"')
        logos += f'<{tag} class="c-logo{"" if wide else " c-type"}" data-id="{v["id"]}"{attrs}{more} aria-label="{name}" aria-describedby="c-{v["id"]}">{art}</{tag}>'
    n = "" if spoke else "0"
    return (f'  <div class="clients" id="clients" role="region" aria-labelledby="clientsTitle"><div class="c-head"><div><h2 id="clientsTitle">{w["title"]}</h2><p class="c-hint"><span class="by-mouse">{w["over" + n]}</span><span class="by-touch">{w["tap" + n]}</span></p></div>'
            f'<button type="button" class="c-stop" data-stop="{w["stop"]}" data-play="{w["play"]}" aria-label="{w["stop"]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="p1" d="M8 5v14M16 5v14"/><path class="p2" d="M8 5l11 7-11 7z"/></svg></button></div>'
            f'<div class="c-desk">{logos}<div class="c-bub">{words}</div><div class="c-ptr" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M9 8l20 9-9 3.200L16.500 29z" fill="#ff4b2b" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg></div></div></div>\n')


SOCIAL_ART = {"Instagram": '<rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.2"/><circle class="f" cx="17.2" cy="6.8" r="1.25"/>', "Facebook": '<path class="f" d="M13.700 21.500v-8h2.700l.5-3.300h-3.200V8.100c0-1 .4-1.700 1.800-1.700h1.600V3.500c-.5-.1-1.400-.2-2.400-.2-2.700 0-4.300 1.600-4.300 4.300v2.600H7.500v3.300h2.900v8z"/>',
              "LinkedIn": '<circle class="f" cx="5.600" cy="5.600" r="1.900"/><path class="f" d="M4 9.500h3.200V20H4zM9.700 9.500h3.100v1.500c.5-.9 1.700-1.800 3.400-1.800 3.200 0 4 2 4 4.900V20H17v-5.300c0-1.400-.2-2.700-1.900-2.700s-2.100 1.300-2.100 2.600V20H9.700z"/>', "YouTube": '<rect x="2" y="5" width="20" height="14" rx="4.4"/><path class="f" d="M10 8.900l5.400 3.100-5.400 3.100z"/>'}


def accounts():
    return json.loads((ROOT / "src/config.json").read_text(encoding="utf-8"))["social"]


def social():
    return '<p class="social">' + "".join(f'<a href="{html.escape(u)}" target="_blank" rel="noopener" aria-label="{n}"><svg viewBox="0 0 24 24" aria-hidden="true">{SOCIAL_ART[n]}</svg></a>' for n, u in accounts().items()) + "</p>"


def facts(p, text):
    """What search engines read: who KODEA is, and the questions on the page."""
    plain = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s)).strip()
    asked = re.findall(r"<summary>(.*?)</summary><p>(.*?)</p>", text)
    graph = [
        {"@type": "ProfessionalService", "@id": f"{SITE}/#kodea", "name": "KODEA", "alternateName": "كوديا", "url": p["url"], "description": p["desc"], "logo": f"{SITE}/assets/img/favicon_512.png",
         "image": f"{SITE}/assets/img/share-{p['code']}.jpg", "email": "hello@kodeaa.com", "sameAs": list(accounts().values()), "availableLanguage": ["ar", "en"]},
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


def webp_size(path):
    b = path.read_bytes()[:30]
    if b[12:16] == b"VP8 ":
        return int.from_bytes(b[26:28], "little") & 0x3FFF, int.from_bytes(b[28:30], "little") & 0x3FFF
    if b[12:16] == b"VP8X":
        return int.from_bytes(b[24:27], "little") + 1, int.from_bytes(b[27:30], "little") + 1
    raise SystemExit(f"{path.name}: unknown kind of webp")


def next_project(name, lang):
    order = list(PROJECTS)
    to = order[(order.index(name) + 1) % len(order)]
    p = PROJECTS[to][lang]
    latin = ' dir="ltr" lang="en"' if lang == "ar" and p["name"].isascii() else ""
    return (f'<a class="next" id="next" href="{to}.html"><span class="next-words"><span class="kind">المشروع التالي</span><strong{latin}>{p["name"]}</strong><span>{p["lead"]}</span></span>'
            f'<span class="next-pic"><img loading="lazy" src="@@BASE@@assets/img/{to}/{lang}-0.webp" alt=""></span></a>\n')


def write_project(name, logo):
    """work/<name>.html in both languages, and copies of its pictures for when it is opened from a folder."""
    pages, shell = project_pages(name), (ROOT / "src/project.html").read_text(encoding="utf-8")
    sets, main, ask = re.fullmatch(r"<!--sets-->\n(.*?)<!--main-->\n(.*?)<!--ask-->\n(.*)", (ROOT / "src/projects" / f"{name}.html").read_text(encoding="utf-8"), re.S).groups()
    for lang, p in pages.items():
        text = shell.replace("@@SETS@@", sets).replace("@@MAIN@@", main).replace("@@ASK@@", ask).replace("@@NEXT@@", next_project(name, lang))
        if lang == "en":
            text = english(text, "project", f"projects/{name}")
        trail = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "KODEA" if lang == "en" else "كوديا", "item": PAGES[lang]["url"]}, {"@type": "ListItem", "position": 2, "name": p["name"], "item": p["url"]}]}
        facts_tag = '\n<script type="application/ld+json">' + json.dumps(trail, ensure_ascii=False) + "</script>"
        tokens = {"HEAD": head(p, pages) + facts_tag, "LANG": lang, "DIR": p["dir"], "OTHER": p["other"], "OTHERLANG": p["otherlang"], "OTHERNAME": p["othername"], "FONT": "alexandria-arabic" if lang == "ar" else "inter-latin",
                  "BASE": "../" if lang == "ar" else "../../", "HOME": "../index.html", "HELLO": urllib.parse.quote(p["say"]), "SYMBOL": logo[0], "DOT": logo[1], "WORDMARK": logo[2], "NAME": name, "SOCIAL": social(), "SUBJECT": urllib.parse.quote(p["name"]), **p["tokens"]}
        for key, value in tokens.items():
            text = text.replace(f"@@{key}@@", value)
        size = lambda m: '%s width="%d" height="%d"%s' % (m.group(1), *webp_size(ROOT / m.group(2)), m.group(3)) if " width=" not in m.group(0) else m.group(0)
        text = re.sub(r'(<img[^>]* src="[./]*(assets/img/[^"]+\.webp)")([^>]*>)', size, text)
        if "@@" in text:
            raise SystemExit(f"{name}: a @@TOKEN@@ was left in the page")
        if lang == "en" and leftovers(text.replace(">العربية</button>", "><")):
            raise SystemExit(f"{name}: missing English text for:\n  " + "\n  ".join(leftovers(text)))
        out = ROOT / p["file"]
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(text, encoding="utf-8", newline="\n")
        print(f"wrote {p['file']}  ({len(text.encode('utf-8')) // 1024} KB)")
    files = sorted(f for pattern in ("ar-[0-9].webp", "en-[0-9].webp") for f in (ROOT / "assets/img" / name).glob(pattern))
    data = {f.stem: "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode() for f in files}
    (ROOT / f"assets/js/{name}-images.js").write_text("/* Generated by build.py. Used only when the page is opened as a file or a picture fails to load. */\n" f"window.KODEA_PROJECT = {json.dumps(data, indent=0)};\n", encoding="utf-8", newline="\n")


# small pages that stand alone: src/<name>.html is the page, src/<name>.json its words in both languages
SIMPLE = {"privacy": True, "excel": False}  # True: listed for search engines. The Excel page is still being tried out


def simple_pages(name):
    words = json.loads((ROOT / "src" / f"{name}.json").read_text(encoding="utf-8"))
    return {lang: {**PAGES[lang], "title": w["title"], "desc": w["desc"], "file": f"{'en/' if lang == 'en' else ''}{name}.html", "url": f"{SITE}/{'en/' if lang == 'en' else ''}{name}.html",
                   "other": f"en/{name}.html" if lang == "ar" else f"../{name}.html", "words": w} for lang, w in words.items()}


def write_simple(name, logo):
    pages, source, e = simple_pages(name), (ROOT / "src" / f"{name}.html").read_text(encoding="utf-8"), html.escape
    if pages["ar"]["words"].keys() != pages["en"]["words"].keys():
        raise SystemExit(f"src/{name}.json: the two languages do not have the same words")
    for lang, p in pages.items():
        tokens = {**{k: e(v) for k, v in p["words"].items() if isinstance(v, str)}, "lang": lang, "dir": p["dir"], "base": "" if lang == "ar" else "../", "font": "alexandria-arabic" if lang == "ar" else "inter-latin", "home": "index.html", "other": p["other"], "otherlang": p["otherlang"], "othername": p["othername"],
                  "SYMBOL": logo[0], "DOT": logo[1], "WORDMARK": logo[2], "WORDS": json.dumps(p["words"], ensure_ascii=False).replace("</", "<\\/"), "PARTS": "".join(f'<section class="part"><h2>{e(a)}</h2><p>{e(b)}</p></section>\n' for a, b in p["words"].get("parts", []))}
        text = re.sub(r"\{\{(\w+)\}\}", lambda m: tokens[m.group(1)], source).replace("<!--head-->", head(p, pages) + ("" if SIMPLE[name] else '\n<meta name="robots" content="noindex">'))
        (ROOT / p["file"]).write_text(text, encoding="utf-8", newline="\n")
        print(f"wrote {p['file']}  ({len(text.encode('utf-8')) // 1024} KB)")


def main():
    symbol, dot, wordmark = logo_paths()
    source = (ROOT / "src" / "home.html").read_text(encoding="utf-8")
    source = source.replace("@@SYMBOL@@", symbol).replace("@@DOT@@", dot).replace("@@WORDMARK@@", wordmark)
    config = json.loads((ROOT / "src" / "config.json").read_text(encoding="utf-8"))
    key, check = config["pagespeed_key"].strip(), config.get("check_url", "").strip().rstrip("/")
    if check and not re.fullmatch(r"https?://[\w.:-]+", check):
        raise SystemExit("check_url in src/config.json should look like https://kodea-check.name.workers.dev")
    source = source.replace("@@CHECK_URL@@", check)
    if key:
        source = source.replace("@@PSI_KEY@@", key)
    else:  # no key, no speed tool
        source = re.sub(r"<!--psi-->.*?<!--/psi-->", "", source, flags=re.S)
        source = re.sub(r"/\* -+ how fast is the site.*?(?=/\* -+ the visitor's own site)", "", source, flags=re.S)
    write_images()
    write_three()
    groups = [PAGES] + [project_pages(n) for n in PROJECTS] + [simple_pages(n) for n, listed in SIMPLE.items() if listed]
    urls = "".join(f'  <url><loc>{p["url"]}</loc><xhtml:link rel="alternate" hreflang="ar" href="{g["ar"]["url"]}"/><xhtml:link rel="alternate" hreflang="en" href="{g["en"]["url"]}"/></url>\n' for g in groups for p in g.values())
    (ROOT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n{urls}</urlset>\n', encoding="utf-8", newline="\n")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /old-home/\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8", newline="\n")
    faces = (ROOT / "assets/css/fonts.css").read_text(encoding="utf-8").split("*/", 1)[1].strip().replace("../fonts/", "assets/fonts/")
    for lang, p in PAGES.items():
        text = english(source) if lang == "en" else source
        for key, value in {"HEAD": head(p), "LANG": lang, "DIR": p["dir"], "OTHER": p["other"], "OTHERLANG": p["otherlang"], "OTHERNAME": p["othername"], "FONT": "alexandria-arabic" if lang == "ar" else "inter-latin", "FACES": faces if lang == "ar" else faces.replace("url(assets/", "url(../assets/")}.items():
            text = text.replace(f"@@{key}@@", value)
        if lang == "en" and leftovers(text):
            raise SystemExit("Missing English text for:\n  " + "\n  ".join(leftovers(text)))
        text = text.replace("@@CLIENTS@@", clients(lang)).replace("@@SOCIAL@@", social())
        text = text.replace("</head>", facts(p, text) + ('\n<meta name="robots" content="noindex">' if DRAFTS else "") + "\n</head>", 1)
        out = ROOT / p["file"]
        out.parent.mkdir(exist_ok=True)
        out.write_text(text, encoding="utf-8", newline="\n")
        print(f"wrote {p['file']}  ({len(text.encode('utf-8')) // 1024} KB)")
    for name in PROJECTS:
        write_project(name, (symbol, dot, wordmark))
    for name in SIMPLE:
        write_simple(name, (symbol, dot, wordmark))
    lost = (ROOT / "src/404.html").read_text(encoding="utf-8").replace("{{SYMBOL}}", symbol).replace("{{DOT}}", dot).replace("{{WORDMARK}}", wordmark)
    (ROOT / "404.html").write_text(lost, encoding="utf-8", newline="\n")  # GitHub Pages shows it for a wrong address


if __name__ == "__main__":
    main()
