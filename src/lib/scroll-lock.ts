/**
 * Stop the page scrolling behind an open overlay (search, the bag, a popup, a
 * lightbox). Returns the function that undoes it.
 *
 * Both `<html>` and `<body>`, not `<body>` alone. On this site `<html>` carries
 * `overflow-x: clip`, which stops `<body>`'s `overflow` propagating to the
 * viewport, so a body-only lock does nothing and the page went on scrolling
 * under the panel. The menu drawer (`Nav.tsx`) already locked both; this is the
 * same rule for everyone else. The Gallery home page's section scroll reads the
 * lock too (`SlideStack`), and steps aside while it is on.
 *
 * Each caller restores exactly what it found, so two overlays open at once
 * unwind in the right order.
 */
export function lockPageScroll(): () => void {
  const html = document.documentElement;
  const body = document.body;
  const previous = { html: html.style.overflow, body: body.style.overflow };

  html.style.overflow = "hidden";
  body.style.overflow = "hidden";

  return () => {
    html.style.overflow = previous.html;
    body.style.overflow = previous.body;
  };
}
