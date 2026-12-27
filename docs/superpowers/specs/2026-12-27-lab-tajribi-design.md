# Lab Tajribi: WordPress to modern static site

Date: 2026-12-27. Status: draft, waiting for Ali's approval.

## Intent

Rebuild Rusaila Bazlamit's portfolio (https://www.lab-tajribi.com/, WordPress, "Eagle" theme) as a fast modern site on free hosting. Keep the design concept, raise the UI and UX a lot. Rusaila must be able to add and edit projects herself with no code.

## What exists today (measured from the live site)

- 14 projects under `/portfolio/<slug>/`, each about 800 to 1,200 words and 9 to 13 images. No embedded video players were found on the 4 projects sampled. At least one project contains Arabic text.
- 6 categories: animation, art-curation, community-engagement, gaming-technology, interactive-installation, video-art. A project can have more than one.
- Pages: Projects (home), Research, Photography (61 images), About Rusaila, Artist C.V., Contact.
- 10 blog posts exist in WordPress but the Blog page is empty and not in the menu.
- 175 media files in total.
- Look: white background, Roboto, dark grey text, crimson square logo with "LAB TAJRIBI" in English and Arabic, masonry project grid with category filter pills.
- No local copy of the WordPress files was found on drive D. The live site is the only source.
- The server blocks plain command-line downloads (Mod_Security, HTTP 406). A real browser works.

## Goals

1. Every project, page and image from the current site is present on the new one.
2. Same concept: white canvas, crimson accent, filterable project grid, same menu.
3. Clearly more modern and more creative than the Eagle theme (see Design).
4. Rusaila adds a project through a form: title, year, categories, cover, text, gallery. No code, no Git.
5. Hosting and editor cost zero.
6. Old URLs keep working (`/portfolio/<slug>/`, `/about/`, `/research/`, `/photography/`, `/contact/`, `/artist-c-v/`), so existing links and search results do not break.

## Non-goals

- Moving the lab-tajribi.com domain. The new site launches on a free github.io address first. Pointing the domain is a later, separate decision for Ali and Rusaila.
- Shutting down WordPress. It stays up until they decide.
- The blog. The 10 posts are exported and kept in the repo, but no blog section is built unless Ali asks.
- E-commerce, comments, user accounts.

## Anti-goals

- A generic template look. The site must read as hers.
- Motion or effects that slow the page or bury the artwork. The work is the hero.
- Rewriting her words. Text is moved as is.
- Anything Rusaila needs Ali for in order to publish a project.

## Approaches considered

| Option | Editor for Rusaila | Cost | Why not / why |
|---|---|---|---|
| A. Astro + Pages CMS on GitHub Pages | Web form, saves into the repo, site rebuilds in about 2 minutes | Free | **Picked by Ali.** One repo holds site, content and images. Nothing to pay or patch. |
| B. Astro + Sanity | More polished editor, drafts, cropping | Free tier | Content lives in a second service. More setup, one more dependency. |
| C. WordPress kept as hidden editor | Same as today | Current hosting bill stays | Keeps the cost and upkeep we want to leave. |

Also dropped: Next.js on Vercel (heavier than a static portfolio needs, and Vercel's free tier is non-commercial only).

## Design

### Stack (my calls unless marked)

- **Astro** (latest), static output, TypeScript.
- **Tailwind CSS** for styling.
- **Astro content collections**: one Markdown file per project in `src/content/projects/`, with a typed schema (title, year, categories, cover, gallery, summary, optional video URL, optional Arabic flag).
- **Astro image pipeline**: responsive AVIF/WebP, lazy loading, blurred placeholders.
- **View Transitions** for page-to-page animation, where the project thumbnail grows into the project hero.
- **Pages CMS** (Ali's pick): `.pages.yml` in the repo defines the forms. Media uploads go to a folder in the repo.
- **GitHub Pages** hosting, **GitHub Actions** build on every push. A save in Pages CMS is a push, so it triggers the rebuild.
- **Contact form**: a free form service (Web3Forms or Formspree free tier) because a static site cannot send email itself. Falls back to a plain email link.

### Pages

- `/` Projects: intro line, category filter, project grid.
- `/portfolio/<slug>/` Project: full-width hero, title, year, categories, text, gallery with a full-screen lightbox, next and previous project.
- `/photography/` masonry gallery with lightbox.
- `/research/`, `/about/`, `/artist-c-v/`, `/contact/`.
- 404 page.

### Look and feel

- Keep: white canvas, crimson accent taken from the logo, the bilingual logo, the grid plus filter idea, the menu order.
- Push further:
  - Large editorial type for titles, with a proper Arabic typeface paired to the Latin one, and correct right-to-left layout for Arabic passages.
  - A tatreez (Palestinian cross-stitch) motif, drawn as crisp SVG, used sparingly: section dividers, hover states, the 404 page, the loading state. It comes from her own work, so it belongs.
  - Filter that animates the grid instead of reloading it.
  - Project pages that feel like a gallery wall: big images, generous space, quiet captions.
  - Dark mode ("gallery at night"), following the visitor's system setting with a toggle.
  - Respects "reduce motion" settings. Keyboard and screen reader friendly.
- Performance target: Lighthouse 95+ on mobile for performance and accessibility, measured, not assumed.

### Content export

- A script Ali runs himself (bash, Node + Playwright, because the server rejects non-browser clients). It visits each project and page, saves the text as Markdown and downloads the original-size images.
- It is rerunnable and writes only into `src/content/` and `src/assets/`.
- Output is checked against the live site: 14 projects, 6 pages, image counts per page.

### Order of work

1. **Editor test (throwaway)**: a tiny repo with one real project and `.pages.yml`, so Ali sees exactly what Rusaila would see. If it disappoints, we go back to the options table before building anything.
2. Export script, run by Ali.
3. Site build, shown locally.
4. Ali reviews. Changes.
5. Publish to GitHub Pages only after Ali's explicit go and his choice of GitHub account.
6. Hand-over note for Rusaila: how to log in and add a project, one page, with screenshots.

## Calls I made after the reviewer's read (Ali can overrule any)

- **Draft switch**: every project has a "Published" toggle, because a save goes live in about 2 minutes.
- **Grid order**: newest year first, with an optional "pin to top" toggle.
- **Missing fields**: year is taken from the project where it is stated, otherwise left empty. Summary, captions and alt text are optional. Alt text falls back to the project title. Nothing is written on her behalf.
- **Arabic**: treated as it is today, Arabic passages inside English pages, shown right-to-left in an Arabic typeface. No full Arabic version of the site.
- **Blog posts**: not exported into the repo, since the repo is public and the posts are not public today.
- **Image size**: originals are capped at 2400 px on export and by the build, so the repo stays well under GitHub's 1 GB soft limit.
- **Base path**: the site is built with a configurable base, so it works at `<account>.github.io/<repo>/` now and at the root of lab-tajribi.com later. Goal 6 (old URLs) is only fully true after the domain moves.
- **Failed saves**: form fields are lenient (nothing she can type breaks the build), and GitHub emails Ali if a build fails anyway.
- **Video**: the export checks all 14 projects for video, not only the 4 sampled.
- **Editor test (step 1) must prove three things**: Rusaila can log in without a GitHub account (email invite), an uploaded image shows up optimized on the site, and a saved project appears live.

## Open items for Ali

1. **Public repo**: free GitHub Pages needs a public repository. All her text and original images would be publicly downloadable from GitHub, not only viewable on the site. OK?
2. **What Rusaila edits herself**: only projects, or also the Photography gallery and the text pages (About, Research, C.V.)? My proposal: all of them.
3. ~~Which GitHub account owns the repo.~~ Answered 2026-12-27: Ali's own account, for now.
4. **Contact form inbox**: which email address receives messages.
5. **Has Rusaila seen this direction** (tatreez motif, dark mode), or do you review on her behalf?

## Left to the builder

Exact typefaces, spacing scale, motif drawings, grid breakpoints, lightbox implementation, form service choice.
