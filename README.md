# Lab Tajribi

Portfolio of Rusaila Bazlamit. Static site built with Astro, hosted on GitHub Pages, edited through Pages CMS.

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # output in dist/
```

## Where things are

- `src/content/projects/*.md`: one file per project (text plus cover, gallery, videos, facts).
- `src/content/pages/*.md`: About, Research, Artist C.V., Photography, Contact.
- `src/content/site/settings.json`: site name, contact heading, social links.
- `src/assets/`: all images. The build makes the small, fast versions.
- `.pages.yml`: the forms Rusaila sees in the editor.
- `.github/workflows/deploy.yml`: builds and publishes on every push to `main`.
- `scripts/export.mjs`: one-time export from the old WordPress site. `npm run export` reruns it and overwrites `src/content` and the exported images.

## Editing without code

1. Open https://app.pagescms.org and sign in.
2. Pick this repository.
3. Edit a project or add a new one, then save. The site updates in about 2 minutes.

## Moving to lab-tajribi.com later

Add the domain under the repository's Settings, Pages. The build reads the address from GitHub, so no code change is needed.
