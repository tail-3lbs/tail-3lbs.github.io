// The page layout chooses one group: the main navigation or the list of notes.
const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(
  '[data-arrow-nav] a[href]:not([target])'
));
const current = links.findIndex(link => link.getAttribute('aria-current') === 'page');

function needsArrowKeys(target: EventTarget | null) {
  if (document.querySelector('dialog[open], #note-menu[aria-expanded="true"], #site-menu[aria-expanded="true"]')) return true;
  if (window.getSelection()?.isCollapsed === false) return true;
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.closest(
    'input, textarea, select, video[controls], audio[controls], [role="slider"], [role="textbox"]'
  )) return true;

  // Keep native scrolling available even at either end of a wide table or equation.
  const scroller = target.closest('.table-scroll, .formula');
  return scroller && scroller.scrollWidth > scroller.clientWidth;
}

if (current >= 0 && links.length > 1) {
  const previous = links[(current + links.length - 1) % links.length];
  const next = links[(current + 1) % links.length];
  previous.setAttribute('aria-keyshortcuts', 'ArrowLeft');
  next.setAttribute('aria-keyshortcuts', 'ArrowRight');

  document.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.defaultPrevented || event.repeat || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (needsArrowKeys(event.target)) return;

    event.preventDefault();
    location.assign(event.key === 'ArrowLeft' ? previous.href : next.href);
  });
}

export {};
