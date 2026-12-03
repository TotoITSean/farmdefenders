/**
 * Mobile menu toggle and language menu behaviour.
 *
 * Without JavaScript the menu is always expanded and the language menu is a
 * plain <details> element, so everything stays usable.
 */
/** Below this width the menu collapses behind the toggle (matches main.css). */
const MOBILE_QUERY = '(max-width: 59.99rem)';

export function initMenu(): void {
  const toggle = document.querySelector<HTMLButtonElement>('.menu-toggle');
  const menu = document.getElementById('site-menu');
  if (!toggle || !menu) return;
  const mobile = window.matchMedia(MOBILE_QUERY);

  // The button keeps its "Menu" label; aria-expanded (and the icon) convey the state.
  const setOpen = (open: boolean, focusToggle = false) => {
    toggle.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('menu-open', open);
    if (!open && focusToggle) toggle.focus();
  };

  toggle.hidden = false;
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true' && mobile.matches) {
      setOpen(false, true);
    }
  });

  // Close the menu when the layout switches to desktop.
  mobile.addEventListener('change', () => setOpen(false));
}

export function initLanguageMenu(): void {
  const menus = document.querySelectorAll<HTMLDetailsElement>('details.lang-menu');
  menus.forEach((menu) => {
    const summary = menu.querySelector('summary');
    document.addEventListener('click', (event) => {
      if (menu.open && !menu.contains(event.target as Node)) menu.open = false;
    });
    menu.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.open) {
        event.stopPropagation();
        menu.open = false;
        summary?.focus();
      }
    });
    menu.addEventListener('focusout', (event) => {
      const next = event.relatedTarget as Node | null;
      if (menu.open && next && !menu.contains(next)) menu.open = false;
    });
  });
}
