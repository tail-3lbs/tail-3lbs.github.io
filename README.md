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
| `src/pages/rf.astro` | RF Inverse Rendering |
| `src/pages/3dgs.astro` | Publications and interactive projects |
| `src/pages/math.astro` | [Mathematics at Johns Hopkins](https://tail-3lbs.github.io/math/), coursework, reports and word cloud |
| `src/topics.ts` | Shared navigation and About timeline entries, including dates and links |
| `src/layouts/Layout.astro` | Shared navigation, favicon and document metadata |
| `src/styles/global.css` | Shared typography, colors and responsive navigation. Page-specific styles live in each page’s Astro file. |
| `src/components/` | Shared links and arrow icon |
| `src/scripts/prefetch.ts` | Navigation and PDF prefetch hints |
| `public/cv/Jiaqi-Liu-CV.pdf` | Public CV. Replace this file to update the PDF while keeping the same URL. |
| `public/math/` | Three course reports (PDF) and the redacted transcript (PNG) |
| `public/about.html` | Redirect for older links to About |
| `public/images/` | Profile image and 960 px wide WebP previews for the paper and projects |
| `public/images/hku-lion/` | Looping video preview and its first-frame poster |
| `local-media/` | Original PNGs, lion recording and still, organized by project and excluded from Git and the site build |

Add new public pages to `public/sitemap.xml`. The [HKU Lion demos](https://github.com/tail-3lbs/3dgs-demos) and [RL for LLMs](https://tail-3lbs.github.io/llm-rl-related/) are hosted separately.

### Updating Mathematics

Maintain `/math/` in this repository. Edit the `courses` array in chronological
order. The page calculates the course count and splits the list into columns.
For a new report, put the PDF in `public/math/` and add its filename and a
unique anchor ID to `reports`. Keep existing URLs stable when replacing files.
Everything in `public/` is published directly. Check the redactions before
replacing the transcript and keep unredacted copies outside the repository.

## Links and loading

Use root-relative paths for internal pages. They open in the same tab.
Use `Link.astro` with a full HTTPS URL for other sites and separately hosted demos,
or set a MIME type for documents. These links open in a new tab. Text links
show an arrow. Image and video previews share the destination of the adjacent text link.

The browser gets a prefetch hint for an internal navigation item on focus or after
100 ms of hover. After page load, only same-origin links marked
`type="application/pdf"` on that page get document hints (the CV on About and
three reports on Mathematics). The transcript image loads on click. Hints are
deduplicated and skipped when the browser reports data saving or a 2G connection.
Actual cache reuse depends on the browser and response headers.

## Build and publish

```sh
npm run build
npm run preview
```

Preview serves the generated `dist/` directory. Check the navigation on desktop
and mobile, open the CV on About, and test the transcript and reports on
Mathematics. To check prefetching, leave the browser cache enabled in the
Network panel and compare requests before and after opening a PDF.

GitHub Pages uses [GitHub Actions](.github/workflows/pages.yml) to build and
deploy on pushes to `main` or manual dispatch. Verify the live pages after the
workflow completes.
