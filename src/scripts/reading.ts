const menu = document.querySelector<HTMLButtonElement>('#note-menu')!;
const breadcrumb = document.querySelector<HTMLElement>('.reader-path')!;
const index = document.getElementById('note-index')!;
const sections = Array.from(index.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'),
  link => ({ link, heading: document.getElementById(link.hash.slice(1))! }));

menu.hidden = false;
function toggleMenu(open: boolean) {
  menu.setAttribute('aria-expanded', String(open));
  menu.parentElement!.scrollTop = 0;
}
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
index.addEventListener('click', () => toggleMenu(false));
document.addEventListener('click', event => {
  if (!menu.parentElement!.contains(event.target as Node)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggleMenu(false);
    menu.focus();
  }
});

function markSection() {
  const threshold = Math.max(breadcrumb.offsetHeight + menu.offsetHeight + 36, innerHeight * 0.18);
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  let active = sections[0];
  for (const item of sections) {
    if (atEnd || item.heading.getBoundingClientRect().top <= threshold) active = item;
  }
  for (const item of sections) {
    if ((item === active) === item.link.hasAttribute('aria-current')) continue;
    if (item === active) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', () => {
  // The desktop sidebar replaces the mobile menu and must release its arrow keys.
  if (!menu.offsetHeight && menu.getAttribute('aria-expanded') === 'true') toggleMenu(false);
  markSection();
});
markSection();

// Keep a separate position per note and tab. Let the browser handle history
// entries, explicit fragment URLs and reloads without overriding their scroll.
const key = 'reading:' + location.pathname;
window.addEventListener('pagehide', () => {
  try { sessionStorage.setItem(key, String(scrollY)); } catch { /* Storage disabled */ }
});
const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
if (!location.hash && navigation?.type === 'navigate') {
  let y = 0;
  try { y = Number(sessionStorage.getItem(key)); } catch { /* Storage disabled */ }
  if (y > 0) {
    window.scrollTo(0, y);
    document.fonts.ready.then(() => markSection());
  }
}

// Figures keep their intrinsic dimensions while images load, so scrolling
// to a section above or below a figure does not depend on network speed.
const viewer = document.querySelector<HTMLDialogElement>('.viewer')!;
const enlarged = viewer.querySelector('img')!;
for (const image of document.querySelectorAll<HTMLImageElement>('.prose figure img')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', 'Enlarge figure: ' + image.alt);
  image.replaceWith(button);
  button.append(image);
  button.addEventListener('click', () => {
    enlarged.src = image.src;
    enlarged.alt = image.alt;
    viewer.showModal();
  });
}
viewer.addEventListener('click', () => viewer.close());

export {};
