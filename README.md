# Farm Defenders website

Source of [farmdefenders.org](https://farmdefenders.org/), the website of **Farm Defenders**, a 3D farm
simulation game set across Africa.

It is a static site written in TypeScript and deployed to GitHub Pages. This version replaces the old
WordPress site. It keeps the same content and adds the following:

- **The original look, now mobile friendly.** The design recreates the old site's theme (see
  [Design](#design)). Below 960 px the fixed layout becomes a single fluid column with a menu button.
  The site works without JavaScript.
- **Accessibility.** The target is WCAG 2.2 AA. The site has a skip link and landmarks, and it can be
  used with the keyboard alone. Text meets AA contrast. The site respects reduced motion, forced colours
  and 320 px reflow. Automated axe-core tests run on every page.
- **Internationalisation.** Translations live in gettext `.po` files. The site is published in English,
  French, Spanish, Portuguese, Swahili and Arabic. Arabic uses a right-to-left layout.
- **Site search.** Each language has its own index and search page. Matching ignores accents and Arabic
  diacritics. Results show highlighted excerpts.
- **Old URLs keep working.** The old WordPress URLs, such as
  `/eng-us/English/…/screen-shots/campaign/` and `/?page_id=142`, redirect to the new pages.

## Contents

- [Quick start](#quick-start)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Editing content](#editing-content)
- [Translations (i18n)](#translations-i18n)
- [Search](#search)
- [Design](#design)
- [Accessibility](#accessibility)
- [Deployment (GitHub Pages)](#deployment-github-pages)
- [Content notes](#content-notes)

## Quick start

You need Node.js 22 or newer (see `.nvmrc`).

```sh
npm install
npm run dev        # http://localhost:8080/ (rebuilds on change; reload the page)
```

To build the production site into `dist/` and preview it the way GitHub Pages serves it:

```sh
npm run build
npm run preview    # http://localhost:8080/
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Builds, serves `dist/` on port 8080 and rebuilds when `src/`, `public/` or `locales/` change. |
| `npm run build` | Writes the production site to `dist/`. Set `SITE_URL` to the public URL (default `https://farmdefenders.org/`). |
| `npm run preview` | Serves `dist/` like GitHub Pages. Use `BASE_PATH=/repo/` to mimic a project site. |
| `npm run typecheck` | Type-checks all TypeScript (`tsc --noEmit`). |
| `npm test` | Runs the unit tests: plural rules, message format, search, legacy URLs and the rendered site. |
| `npm run test:links` | Checks every internal link, image and `#anchor` in `dist/`. Add `-- --external` to also check external links. |
| `npm run test:e2e` | Browser tests with Playwright. They run axe-core accessibility checks on every page in every language (and on small screens with the menu open), check for horizontal overflow at 320 and 1024 px, check that the navigation bar stays on one row from 960 px, and test search (English and Arabic), the lightbox, the carousel in both directions, the language switch, legacy redirects and the 404 page. Install Chromium first with `npx playwright install chromium`. |
| `npm run i18n:extract` | Regenerates `locales/messages.pot` and merges new strings into every `.po` file. |
| `npm run i18n:check` | Validates the `.po` files. Add `-- --strict` to also fail on untranslated strings, or `-- --locale=fr` to check one language. |
| `npm run screenshots` | Takes full-page screenshots of every page at 360 and 1280 px and saves them in `screenshots/`. Add `-- --locales=ar --pages=home --widths=375` to narrow the run. |
| `npm run check` | Runs typecheck, unit tests, the i18n check, the build and the link check in one go. |

## Project structure

```text
.github/workflows/   deploy.yml (GitHub Pages) and ci.yml (pull-request checks)
locales/             messages.pot (template) + <code>.po (translations)
public/              copied as-is into dist/ (images, favicons)
scripts/             build, dev server, preview, i18n tools, link checker, screenshots
src/
  content/           the site's content as typed data (gallery, videos, credits, help links, URLs)
  site/              page templates (pages/*.ts), layout, icons, routing and the site renderer
  i18n/              locales, .po loading, translator, strings used by browser scripts
  lib/               shared by the build and the browser: HTML escaping, plural rules,
                     message format, text normalisation, search engine
  client/            browser code (menu, language menu, slider, lightbox, videos, search, 404)
  styles/main.css    the stylesheet (CSS logical properties only, so RTL needs no extra CSS)
tests/unit/          node:test unit tests
tests/e2e/           Playwright + axe-core browser tests
```

### How the build works

`scripts/build.ts` does four things:

1. Bundles `src/client/main.ts` and `src/styles/main.css` with esbuild. The output files get
   content-hashed names.
2. Copies `public/`.
3. Renders every page of every locale with plain TypeScript template functions. These use the escaping
   `html` tagged template in `src/lib/html.ts`.
4. Writes `search-index.json` for each locale, plus `sitemap.xml`, `robots.txt` and `404.html`.

The pages use relative URLs only, so the same build works at `https://<user>.github.io/<repo>/` and at
the root of a custom domain. `SITE_URL` is used only for the following:

- canonical, `hreflang` and Open Graph URLs;
- the sitemap;
- the `<base href>` of the 404 page.

## Editing content

The content is typed data in `src/content/`, and the page templates are in `src/site/pages/`.

- **Screenshots and photos** are listed in `src/content/gallery.ts`. Each image needs three files in
  `public/images/screens/` (or `photos/`): `<slug>-480.webp`, `<slug>-800.webp` and `<slug>-800.jpg`.
- **Videos** are in `src/content/videos.ts`. Their thumbnails are self-hosted in
  `public/images/videos/<youtube-id>.webp`, which you can get from
  `https://i.ytimg.com/vi/<id>/hqdefault.jpg` cropped to 480×270.
- **Credits** are in `src/content/credits.ts` and **Help Real Farmers** is in `src/content/help.ts`.
- **External URLs**, such as the installer and the totoGEO links, are in `src/content/links.ts`.

Every visible string goes through the translator: `t()` for plain text, `tn()` for plurals and `rich()`
for text with inline links. After changing or adding English text, run `npm run i18n:extract`.

## Translations (i18n)

### The files

- `locales/messages.pot` is the template, generated from the site.
- `locales/<code>.po` holds one language. Any gettext tool can edit it: Poedit, Weblate, Crowdin,
  Lokalise or a text editor.

The English text is the `msgid`. Comments starting with `#.` tell translators where a string appears and
give notes. `msgctxt` separates identical English words that need different translations, such as
"Search" as a button and "Search" as a page title.

### Message syntax

| Syntax | Meaning | Rule for translators |
| --- | --- | --- |
| `{name}` | A value inserted by the site: a number, a product name, a search query | Keep it exactly. You can move it. |
| `<link>…</link>` | Inline markup such as a link | Keep the tags. Translate the text between them. |
| `msgid_plural` | Plural forms | Fill every `msgstr[n]` for the language's `Plural-Forms` rule (Arabic has 6). |

Numbers, dates, file sizes and language names are formatted per locale with `Intl`. For example, the
credits show each translator's languages in the reader's own language, using CLDR names.

### Workflow

1. Change or add English text in the code, then run `npm run i18n:extract`. This updates
   `messages.pot` and adds the new strings to every `.po` file as untranslated. Existing translations
   are kept. Strings that are no longer used move to the end of the file as obsolete `#~` entries.
2. Translate the empty `msgstr` entries.
3. Run `npm run i18n:check -- --strict`.

An untranslated string falls back to English on the site. The build warns about it but does not fail,
so a content change can be deployed before its translations arrive. A malformed translation fails the
check and blocks deployment. That includes a missing placeholder, broken tags or a wrong number of
plural forms.

### Adding a language

1. Add an entry to `src/i18n/locales.ts` with these fields:
   - `code`;
   - the BCP 47 `tag`;
   - `dir` (`ltr` or `rtl`);
   - the endonym `name`;
   - the gettext `pluralForms` rule.
2. Run `npm run i18n:extract`, which creates `locales/<code>.po`.
3. Translate the file and run `npm run i18n:check -- --strict --locale=<code>`.

The pages, the language menu, `hreflang` links, the sitemap, the search index and the localised 404
page then include the new language automatically.

### Right-to-left languages

Set `dir: 'rtl'` on the locale. The layout already handles right-to-left because of the following:

- The stylesheet uses only logical properties (`margin-inline-start`, `inset-inline-end`, …).
- Direction-dependent icons are mirrored.
- The slider, the lightbox arrow keys and the step numbers follow the reading direction.
- Latin-script runs, such as names, product names and versions, are isolated with `<bdi>`.

## Search

`npm run build` writes `search-index.json` for each language. It holds one entry per section, screenshot,
video, credit role and translator. The search page (`/<lang>/search/?q=…`) loads it and ranks matches,
giving title matches more weight than body matches. Matching ignores case and accents. For Arabic it
also ignores harakat, hamza variants and tatweel. Results are announced through a live region. The
search box at the top of the sidebar (above the content on small screens, and left out on the search
page itself) is a plain GET form, so it works without JavaScript.

## Design

The look recreates the original WordPress site, which used the "Chip Zero" theme by TutorialChip:

- **Page:** a dark navy page, the jungle "Farm Defenders" banner and a black navigation bar.
- **Columns:** a 960 px two-column body. The content sits in slate boxes with bevelled borders, under a
  title bar. The sidebar has the search box and the "Play Africa" widget.
- **Details:** an orange quote box, Arial at 13 px, and Trebuchet MS for the slider captions and video
  titles.
- **Images:** the banner, the "Play Africa" picture and the single-player icon come from the old site
  and live in `public/images/theme/`.

Some things are new or differ from the original:

- **Small screens:** below 960 px the layout is a single column and the menu folds behind a button. The
  text is larger (15 px), and buttons and menu items are at least 44 px tall.
- **Contrast:** three colours were adjusted slightly so text meets WCAG AA contrast.

  | Use | Original | Now |
  | --- | --- | --- |
  | Navigation links | `#5b709b` | `#8093b8` |
  | Links on slate | `#8dbad1` | `#8fbbd2` |
  | Quote box | `#db550c` | `#ca4e0b` |

  Links inside paragraphs are underlined, so they don't rely on colour alone.
- **Added:** the language menu at the end of the navigation bar.
- **Removed:** the "Members" widget (login and RSS) and the comment boxes.
- **Slider:** it never moves on its own. The thumbnail strip is for mouse and touch; keyboard and
  screen-reader users get the previous and next buttons and the arrow keys.

All styles are in `src/styles/main.css`, starting with a short block of colour and size variables.

## Accessibility

The target is **WCAG 2.2 AA**:

- **Page structure:** semantic landmarks, one `h1` per page, a skip link, and `lang` and `dir` set on
  every page.
- **Keyboard use:** everything works with the keyboard alone, with visible focus. The mobile menu has
  `aria-expanded` and closes with Escape.
- **Image viewer:** a native `<dialog>` that traps focus, closes with Escape and restores focus when
  closed.
- **Motion:** no autoplaying media and no auto-rotating slides. The slider only moves when the visitor
  uses its buttons. `prefers-reduced-motion` is respected.
- **Videos:** a video loads only when the visitor presses play. Each player is an `<iframe>` with a
  title, using the privacy-enhanced `youtube-nocookie.com` domain.
- **Colour:** text meets AA contrast. A few original colours were adjusted for this (see [Design](#design)). Forced-colours mode is supported.
- **Without JavaScript:** content works. Links to images open the full-size file, and video thumbnails
  link to YouTube.

The `npm run test:e2e` suite runs axe-core on every page in every language, and on small screens with the menu open. It fails on any violation.
Automated checks don't catch everything, so test with a real screen reader before major changes.

## Deployment (GitHub Pages)

Every push to `master` runs `.github/workflows/deploy.yml`. It does the following:

1. Installs the dependencies.
2. Type-checks the code.
3. Runs the unit tests.
4. Validates the `.po` files.
5. Builds the site with the correct `SITE_URL`.
6. Checks the links.
7. Publishes `dist/` to GitHub Pages.

Pull requests run `.github/workflows/ci.yml`, which adds the browser and accessibility tests.

### One-time setup

1. Create an empty repository on GitHub (no README or licence, so the histories don't clash), then
   commit and push:

   ```sh
   git add -A
   git commit -m "New Farm Defenders website"
   git remote add origin git@github.com:<you>/<repo>.git
   git push -u origin master
   ```

   `master` must be the repository's default branch. It is if it's the first branch you push. The
   `github-pages` environment only accepts deployments from the default branch.
2. In the repository, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub
   Actions**. If the first push ran the workflow before you did this, it fails at "Configure GitHub
   Pages". Just re-run it.
3. Push to `master`, or run the workflow by hand from the **Actions** tab. The site appears at
   `https://<you>.github.io/<repo>/`.

### Custom domain (farmdefenders.org)

**Status: not switched yet.** `farmdefenders.org` still points to the old WordPress server; the new site
is served at `https://<you>.github.io/<repo>/`.

Do the steps below together, when you're ready to switch. As soon as the custom domain is set in
step 1, the `github.io` address starts redirecting to `farmdefenders.org`. Until the DNS change in
step 2 takes effect, that means visitors land on the old site. The domain's DNS is in Amazon Route 53,
and its records have a 5-minute TTL, so the switch is quick.

1. Go to **Settings → Pages → Custom domain** and enter `farmdefenders.org`. Do this first, so no one
   else can claim the domain on GitHub Pages once DNS points at GitHub. With Actions-based deployment,
   this setting replaces a `CNAME` file, so the repository has none. To do the same from the command
   line, run:

   ```sh
   gh api -X PUT repos/<you>/<repo>/pages -f cname=farmdefenders.org
   ```

2. In Route 53, change these records:
   - `A` records for the apex `farmdefenders.org`: replace the old server's address with
     `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - optional `AAAA` records: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`,
     `2606:50c0:8003::153`
   - `www`: replace the `A` record with a `CNAME` record pointing to `<you>.github.io`
3. Once GitHub shows the certificate as issued, turn on **Enforce HTTPS**.
4. Re-run the workflow. `configure-pages` then reports the custom domain, and canonical URLs and the
   sitemap use it.

To undo step 1, run:

```sh
echo '{"cname":null}' | gh api -X PUT repos/<you>/<repo>/pages --input -
```

GitHub's [custom-domain documentation](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site)
has current details, including domain verification.

## Content notes

The English text matches the original site. A few things changed because the WordPress site had
features or links that no longer work:

- **Removed:** comments, login and registration, RSS links, and the forum page. The forum page only
  showed a broken `[mingleforum]` shortcode. The forum is still mentioned in the home-page text, but it
  is no longer linked.
- **Dead links:**

  | Link | Problem | Change |
  | --- | --- | --- |
  | Farmer Voice Radio | invalid TLS certificate | name kept, marked "website no longer available" |
  | Adopt a Village (`toadoptavillage.org`) | domain no longer resolves | name kept, marked "website no longer available" |
  | Farmers without Borders (`farmerswithoutborders.org`) | domain no longer resolves | name kept, marked "website no longer available" |
  | "databases" (`totoagriculture.org`) | no longer responds | now points to `totogeo.org` |
  | Grameen Foundation | deep link returned 404 | now points to the home page |
  | Kiva | old search link | now points to Kiva's agriculture category |

- **"Coffee Revolution in Rwanda" video:** the Esri embed no longer exists. The title is kept with a
  note that the video is no longer available.
- **Small fixes:**
  - Typos in the translator list were fixed: "Hindim Marathi", "Ganda,Rwanda" and a malformed
    "Iolanda Scripca" entry.
  - The GMO screenshot uses the caption shown in the gallery ("Exploit modern hybrid seeds…"). The old
    slider used an older caption.
- **Self-hosted images:** all images, including screenshots, focus-group photos and video thumbnails,
  are now stored in `public/images/` as WebP and JPEG. The site no longer depends on the old WordPress
  uploads.
- **Machine-assisted translations:** the French, Spanish, Portuguese, Swahili and Arabic translations
  have not been reviewed by native speakers yet. Please have them reviewed before relying on them. The
  `.po` files work in any gettext tool.
