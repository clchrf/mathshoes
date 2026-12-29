// The site's stylesheets arrive without blocking the first screen
// (vite-plugins/bootScreen.ts). Before the site replaces that screen, turn
// them on and wait until they apply, so the site never shows unstyled.
// In development there are none to wait for (styles come with the code).

export function whenStyled(doc: Document = document): Promise<void> {
  const links = Array.from(doc.querySelectorAll<HTMLLinkElement>('link[data-main-css]'));
  return Promise.all(
    links.map(
      (link) =>
        new Promise<void>((done) => {
          link.addEventListener('load', () => done(), { once: true });
          // a stylesheet that cannot load: show the site anyway (the chunk reload handles the rest)
          link.addEventListener('error', () => done(), { once: true });
          link.rel = 'stylesheet';
        }),
    ),
  ).then(() => undefined);
}
