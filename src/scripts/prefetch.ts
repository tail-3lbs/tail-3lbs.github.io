// Browser hints only. Normal links still work with no JavaScript or cache.
const hinted = new Set<string>();

function prefetch(link: HTMLAnchorElement) {
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (connection?.saveData || connection?.effectiveType?.includes('2g')) return;
  if (link.origin !== location.origin || hinted.has(link.href)) return;

  const hint = document.createElement('link');
  hint.rel = 'prefetch';
  hint.href = link.href;
  document.head.append(hint);
  hinted.add(link.href);
}

// Warm the article HTML from the index or the reader, leaving figures to the reader.
function prefetchNotes() {
  document.querySelectorAll<HTMLAnchorElement>('a[data-note]:not([aria-current])').forEach(prefetch);
}

if (document.readyState === 'complete') prefetchNotes();
else window.addEventListener('load', prefetchNotes, { once: true });

// Pages in the menu and PDFs wait for a hover or focus. PDFs are too large to fetch for everyone.
// A short pause avoids fetching every link the pointer crosses.
for (const link of document.querySelectorAll<HTMLAnchorElement>(
  '.site-nav a:not([target], [aria-current]), a[type="application/pdf"]'
)) {
  let timer: number;
  link.addEventListener('mouseenter', () => {
    timer = window.setTimeout(() => prefetch(link), 100);
  });
  link.addEventListener('mouseleave', () => window.clearTimeout(timer));
  link.addEventListener('focus', () => prefetch(link));
}
