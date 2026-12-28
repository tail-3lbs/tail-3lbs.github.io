// The phone menu. Article pages have their own header, so the button may be missing.
const button = document.querySelector<HTMLButtonElement>('#site-menu');

if (button) {
  const header = button.closest('header')!;
  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  const toggle = (open: boolean) => button.setAttribute('aria-expanded', String(open));

  button.addEventListener('click', () => toggle(!isOpen()));
  document.addEventListener('click', event => {
    if (!header.contains(event.target as Node)) toggle(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !isOpen()) return;
    toggle(false);
    button.focus();
  });
  // The full navigation replaces the menu on wider screens.
  window.addEventListener('resize', () => { if (!button.offsetHeight) toggle(false); });
}

export {};
