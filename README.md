# KODEA website

One page in two languages: Arabic (`index.html`) and English (`en/index.html`). Both are generated, so edit the source instead.

- **Page, design and 3D scenes:** `src/home.html` (written in Arabic).
- **English text:** `src/home.en.json`. `strings` maps each Arabic text to its English one; `blocks` swaps whole pieces of markup.
- **Settings:** `src/config.json`. `pagespeed_key` turns on the "is your site fast on a phone?" tool; while it is empty the tool is left out of the page. The key is visible in the page, so limit it to the KODEA domain and to the PageSpeed Insights API.
- **Build:** `python build.py`. It stops with a list if any English text is missing. It also writes `sitemap.xml`, `robots.txt` and the data search engines read.
- **Preview:** `python -m http.server 4173` in this folder, then open http://localhost:4173

The scene is built for right-to-left and mirrored for English (`DIR` in the script). Charts, code and logos are kept unmirrored with `asIs()`.

Type: one scale of seven steps (`--fs-*` in the "type" block of `src/home.html`). Arabic is set in Alexandria, English in Inter.

Sections: the glass system (five systems, four layers), a dive through its screen into the first project, seven projects, more projects, four services, "build your system", from idea to launch, the shop front, free tools, questions, contact sentence, footer.

**Projects.** Each has its own camera and props: `SHOTS` (angles) and `SCENERY` (objects). Pictures are WebP copies in `assets/img`; the originals are in `src/pictures`. Reporto and Edu Master screens are illustrations drawn in the page and labelled so.
The dive works because the last frame of the glass system and the first frame of the projects show the same crop of the same picture (`fill()` and `ASIDE`). Change the first project's screen and both ends follow.
`assets/js/work-images.js` holds embedded copies of the pictures so the page also works when opened straight from the folder. `build.py` regenerates it.

**Build your system.** Businesses are in `KINDS` and parts in `PARTS` (each part has one name per business, in the same order). The choices go to WhatsApp, travel with the contact sentence, print as a summary, or open from a link: `#build=<business>.<parts>.<colour>.<second colour>`.

**The shop front.** The visitor's name on a lit sign, in 3D (`shop` in the script): a painted timber front in the visitor's colour, rain, and wet paving that reflects the street. Shadows are drawn only when the shop changes, so the scene costs about the same as the first screen. Four businesses, three signs, six colours or the colour of an uploaded logo, which stays on the visitor's device. The picture can be saved, and the logo colours can be tried on "build your system".

**Five views of the shop.** Tabs over the same scene; the name, business, colour and logo are typed once and used in all of them. Each extra view is built only when it is first opened.
- *Step inside*: one order goes from the customer's phone to the till, the team, WhatsApp and the owner (`makeInside`, texts in `STORY`).
- *A full day*: a clock from 8 am to midnight changes the light, with one line without a system and one with it (`sunlight`, texts in `DAY`).
- *Your brand*: name and colour on a van, bag, cards, phone and a cup, box or bottle (`makeThings`).
- *On your photo*: the visitor's own photo with the lit sign set by four corners (`makeWall`). The photo is never uploaded.

**Type your problem** (in "build your system"). Words are matched to parts by the patterns in `HINTS`; there is no AI service behind it. When nothing matches it says so, and the visitor's sentence still goes into the WhatsApp message. Add new words to `HINTS`.

**Free tools.** KODEA stores nothing.
- Domain search asks the public registries (.com .net .org .store .shop .app). For .ae .com.eg .com.sa it can only ask Google's DNS, so it says "looks available". It needs no key.
- "How do customers see your website?" opens the visitor's site through Microlink's free service, shows it on three phones (the site itself, a WhatsApp chat, a Google result), and gives a score out of six. It needs no key, but the free limit seen on 25 December 2026 was 5 checks a day for each visitor; after that the page says so. The example before the first check is NOVYX.

**Speed.** Below about 45 frames a second the scene lowers its own sharpness (`lighten()`). If three.js cannot be fetched from jsDelivr the page tries unpkg once, then shows a flat version without 3D (`.flat`).

Before going live: three.js 0.170.0 loads from jsDelivr and the fonts (Alexandria, Inter, JetBrains Mono) from Google Fonts. Host them locally.

The previous design (`old-home/` and its files) is kept on the original computer only; see `.gitignore`.
