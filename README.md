# KODEA website

One page in two languages: Arabic (`index.html`) and English (`en/index.html`). Both are generated, so edit the source instead.

- **Page, design and 3D scenes:** `src/home.html` (written in Arabic).
- **English text:** `src/home.en.json`. `strings` maps each Arabic text to its English one; `blocks` swaps whole pieces of markup.
- **Settings:** `src/config.json`. `pagespeed_key` turns on the "is your site fast on a phone?" tool; while it is empty the tool is left out of the page. The key is visible in the page, so limit it to the KODEA domain and to the PageSpeed Insights API.
- **Build:** `python build.py`. It stops with a list if any English text is missing. It also writes `sitemap.xml`, `robots.txt` and the data search engines read.
- **Preview:** `python -m http.server 4173` in this folder, then open http://localhost:4173

The scene is built for right-to-left and mirrored for English (`DIR` in the script). Charts, code and logos are kept unmirrored with `asIs()`.

Type: one scale of seven steps (`--fs-*` in the "type" block of `src/home.html`). Arabic is set in Alexandria, English in Inter.

Sections: the glass system (five systems, four layers), a dive through its screen into the first project, seven projects, more projects (a tilted wall of whole pages), four services, "build your system", from idea to launch, the shop front, free tools, the project file (questions), contact sentence, footer. On a phone the questions are a list, and an answer opens as a full page.

**More projects, the wall** (`pageWall` in `src/home.html`). Whole pages of client sites, computer and phone versions side by side, on a tilted wall with its own light canvas (`#wall`), so it can slide over the last project. Picking a project (names, click, or swipe on a phone) brings its pages forward and runs them from top to bottom. To add a project: save the full page at 800 px wide and at most 4000 px tall, and the phone version at 400 px wide, in `assets/img/wall/` (webp); add two strips to `STRIPS` (`r` is height divided by width); add its `<article class="set">` and button in `#rest`. Posts are strips too: the five there are KODEA's own; put client posts in when they are available.

**The project file** (`folder` in `src/home.html`, logic in "the project file" of the first script). The questions are ordinary `<details>` in `#qa`; the 3D page is drawn from their text, and `<mark>` is the sentence the pen highlights. Keep `<summary>…</summary><p>…</p>` as it is, search engines' FAQ data is read from it. `FIRST` holds which questions come first for each situation. Ticked questions and the visitor's own go into one WhatsApp message.

**Projects.** Each has its own camera and props: `SHOTS` (angles) and `SCENERY` (objects). Pictures are WebP copies in `assets/img`; the originals are in `src/pictures`. Reporto and Edu Master screens are illustrations drawn in the page and labelled so.
The dive works because the last frame of the glass system and the first frame of the projects show the same crop of the same picture (`fill()` and `ASIDE`). Change the first project's screen and both ends follow.
`assets/js/work-images.js` holds embedded copies of the pictures so the page also works when opened straight from the folder. `build.py` regenerates it.

**Build your system.** Businesses are in `KINDS` and parts in `PARTS` (each part has one name per business, in the same order). The button takes the choices into the contact sentence, which sends them to WhatsApp; they also print as a summary, or open from a link: `#build=<business>.<parts>.<colour>.<second colour>`.

**The shop front.** The visitor's name on a lit sign, in 3D (`shop` in the script): a painted timber front in the visitor's colour, rain, and wet paving that reflects the street. Shadows are drawn only when the shop changes, so the scene costs about the same as the first screen. Four businesses, three signs, six colours or the colour of an uploaded logo, which stays on the visitor's device. The picture can be saved, and the logo colours can be tried on "build your system".

**One story in four steps.** The shop starts worn and grey with the visitor's name on an old sign (`wear5`). One press sends a wave of paint across it (`waved`, `WAVE`), then four steps follow: identity, marketing, system, AI. `LEN` holds the seconds of each step, `STAND` the camera, `SCENE` the place it happens in; the texts on the held phone are in `FIND` and `CHAT`. The steps play by themselves until the visitor presses pause, a step, a colour or a sign. At the end a slider moves between before and after, and *start with this* puts the business and its system in the contact sentence.
- *Step inside*: one order goes from the customer's phone to the till, the team, WhatsApp and the owner (`makeInside`, texts in `STORY`).
- *Your brand*: name and colour on a van, bag, cards, phone and a cup, box or bottle (`makeThings`).
- *On your photo*: the visitor's own photo with the lit sign set by four corners (`makeWall`). The photo is never uploaded.

**Your phone is the customer** (in "step inside", `goLive()`). The page shows a QR code; the phone that scans it opens `try.html`, and its order appears on the shop's screens. The two pages talk through `assets/js/live.js`: two free public MQTT relays at once (`RELAYS`, at the top of the file), plus the browser's own channel when both pages are on one computer. Messages are encrypted with a key that exists only in the link. Public relays promise nothing, so put your own relay in `RELAYS` before relying on this. The code only works on a phone when the site is opened from an address the phone can reach.

**A copy to keep** (`app.html`). A small working app in the visitor's name and colour: orders or bookings, items with optional price and stock, a daily count, export to a file, and orders from customers' phones while it is open. Everything is kept in that browser only, with no backup. `sw.js` lets it open without internet; after changing the app, raise the number in `NAME` there.

**Project pages** (`work/<name>.html`, `en/work/<name>.html`: NOVYX, HQ Coating, OptimoMania, Control Oil). The shared frame is `src/project.html` with `src/project.en.json`; each project's own part is Arabic in `src/projects/<name>.html`, English text in `src/projects/<name>.en.json`, listed under `PROJECTS` in `build.py` (its order is the order of "next project"). Each project's colours are at the top of `project.css`. They share `assets/css/project.css` and `assets/js/project.js`. The client's real pages are cut into pictures at their own sections (`assets/img/<name>/`): `ar-`/`en-` at computer width, `ar-m-`/`en-m-` at phone width, `p-` project photographs, `form-` the contact form. `window.PROJECT` in the page says where each picture starts (`cuts`) and what each question looks at (`stops`), both in the client's own pixels. If the client's site changes, take the pictures again and update both lists. Without 3D the same questions show as a plain list with pictures. Opened from the folder, `assets/js/<name>-images.js` supplies the strip. Share pictures: `assets/img/share-<name>-ar.jpg` and `-en.jpg`.

**Clients** (after the projects). Every logo in one colour, and an orange pointer that goes round pressing them: the logo takes its own colours and what the client said opens under it. When the visitor moves their mouse over the section the pointer hands over to them, and any logo they stand on opens; a click goes to the project page or the client's website. After they leave or stop for a few seconds it carries on. On phones a tap opens the words and the link is inside them. Everything is in `src/clients.json`, in the order shown: name, field, a line about the project, `project` or `link`, and `logo` = x, width and height inside `assets/img/client-logos.webp` (one picture for all: one-colour logos on top, their own colours 104 px lower, drawn at double size). A client without `logo` appears as its name in type (SoundGrace and Holy Smokes for now). `text`, `by` and `role` are the client's opinion: they are empty until real ones arrive, and until then `python build.py` shows the line about the project instead. To publish one, put in the client's own words, name and role, then `"approved": true`. `python build.py --drafts` shows the samples from `src/clients.samples.json` (kept on this computer only, ignored by git), marked as samples, for looking at the design only; never upload that build. Visitors who ask for less motion get the logos without the moving pointer.

**Mouse pointer.** `assets/js/pointer.js` draws KODEA's pointer (arrow, press, drag) and the orange dot that follows it. It loads only on devices with a mouse. In stylesheets write `cursor: var(--hand, pointer)`, `var(--grab, grab)`, `var(--grabbing, grabbing)` or `var(--arrow, default)` instead of the plain words.

**Social accounts** are in `src/config.json` under `social`; they appear at the foot of the home and project pages and in what search engines read.

**One number.** All WhatsApp messages go to `PHONE` in `src/home.html` (also written in `src/project.html`, `src/excel.html` and `app.html`), and each says which section it was sent from. The site names no country in KODEA's own words.

**Excel to system** (`excel.html`, `en/excel.html`; linked from the home page after the builder, and listed for search engines). The page is `src/excel.html`, its words `src/excel.json`. `assets/js/sheet.js` reads .xlsx and .csv on the visitor's device with no library and no network, finds the heading row and works out each column (date, phone, money, status...). It adds up quantities and amounts, but averages unit prices. When there is no clear table it says so instead of guessing. Limits: 8 MB and 20,000 records. Edits last only as long as the page is open.

**Privacy and wrong links.** `src/privacy.json` says what each tool sends and to whom: update it whenever a tool or an outside service changes. `404.html` (from `src/404.html`) is what GitHub Pages shows for a wrong address.

**A link for one client** (`link.html`, for the KODEA team, not linked from the site). Type a name, business and colour and it makes `/?for=...`: the site then opens with that name in the headline, on the sign, in the system and in the WhatsApp message. The name and colour are readable inside the link.

`assets/css/pocket.css` is the shared look of these three pages. Their two languages are inside each page (`?l=en`).

**Type your problem** (in "build your system"). Words are matched to parts by the patterns in `HINTS`; there is no AI service behind it. When nothing matches it says so, and the visitor's sentence still goes into the WhatsApp message. Add new words to `HINTS`.

**Free tools.** KODEA stores nothing.
- Domain search asks the public registries (.com .net .org .store .shop .app). For .ae .com.eg .com.sa it can only ask Google's DNS, so it says "looks available". It needs no key.
- "How do customers see your website?" opens the visitor's site through Microlink's free service, shows it on three phones (the site itself, a WhatsApp chat, a Google result), and gives a score out of six. It needs no key, but the free limit seen on 25 December 2026 was 5 checks a day for each visitor; after that it asks the small Cloudflare Worker in the separate `kodea-check` folder (only if `check_url` in `src/config.json` has its address), and when both are used up it shows a WhatsApp button that carries the link. A site already checked in the same visit is not asked for again. The example before the first check is NOVYX.

**Speed.** Only the first scene is built when the page opens. The others are wrapped in `later()` and built one small job at a time (`chores`), or at once when the visitor comes close (`AHEAD`). Below about 45 frames a second the scene lowers its own sharpness (`lighten()`). If the 3D scene cannot start, the page shows a flat version without it (`.flat`).

**Library and fonts** are part of the site; nothing is fetched from another server to show the page. three.js 0.170.0 (MIT) is in `src/three`, and `build.py` joins it with the extras the page uses into `assets/js/three.js`, an ordinary script, because browsers refuse module files when a page is opened from a folder. The fonts (Alexandria, Inter, JetBrains Mono, Open Font License) are in `assets/fonts` with their licences, declared in `assets/css/fonts.css`. Letters outside Arabic and Latin use the device's own font. Only the free tools and the live order line talk to outside services.

The previous design (`old-home/` and its files) is kept on the original computer only; see `.gitignore`.
