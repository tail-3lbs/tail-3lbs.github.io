# Jiaqi Liu

Personal research website at [tail-3lbs.github.io](https://tail-3lbs.github.io/).
Astro builds the pages as static HTML using TypeScript and CSS.

## Local development

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open the address printed by Astro. The development server watches source changes.
Press Ctrl+C in the terminal to stop the development server.

## Editing the site

| File | Content |
| --- | --- |
| `src/pages/index.astro` | Introduction and profile image |
| `src/pages/about.astro` | Timeline and links to the CV, Google Scholar and GitHub |
| `public/cv/Jiaqi-Liu-CV.pdf` | Public CV. Replace this file to update the PDF while keeping the same URL. |
| `src/topics.ts` | Dates, links, timeline descriptions and placement |
| `src/pages/rf.astro` | RF Inverse Rendering |
| `src/pages/3dgs.astro` | Publications and interactive projects |
| `src/Layout.astro` | Shared navigation, favicon and document metadata |
| `src/style.css` | Typography, colors and responsive layout |
| `public/images/` | Profile image and 960 px wide WebP previews for the paper and projects |
| `public/images/hku-lion/` | Looping video preview and its first-frame poster |
| `local-media/` | Original PNGs, lion recording and still, organized by project and excluded from Git and the site build |

Add new public pages to `public/sitemap.xml`. The [HKU Lion demos](https://github.com/tail-3lbs/3dgs-demos), [RL for LLMs](https://tail-3lbs.github.io/llm-rl-related/) and Math Memory are hosted separately.

## Build and publish

```sh
npm run build
npm run preview
```

The build output is in `dist/`. GitHub Pages uses [GitHub Actions](.github/workflows/pages.yml) to build and deploy on pushes to `main` or manual dispatch.
