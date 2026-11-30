/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-ticker. Base: cards.
 * Source: https://newrelic.com/ (s11, auto-scrolling capability ticker)
 * Selector: .p29-text-carousel
 * Model: container of cards-ticker-item (image, imageAlt, text).
 * One row per item: [icon image | label].
 * The source repeats the 6 items (3x) for the scroll loop; each item is emitted once.
 * The block clones the list at runtime for the seamless loop.
 */
export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const items = Array.from(element.querySelectorAll('.p29-carousel-slide'));
  const seen = new Set();
  const cells = [];

  items.forEach((item) => {
    const img = item.querySelector('img');
    const label = clean((item.querySelector('.p10-icon__headline') || {}).textContent);
    if (!img && !label) return;

    const key = `${img ? clean(img.getAttribute('alt')) || (img.getAttribute('src') || '').split('?')[0] : ''}|${label}`;
    if (seen.has(key)) return;
    seen.add(key);

    const imageCell = document.createDocumentFragment();
    if (img) {
      const src = img.getAttribute('src') || '';
      if (/\.svg$/i.test(src)) img.setAttribute('src', `${src}?`);
      imageCell.appendChild(document.createComment(' field:image '));
      imageCell.appendChild(img);
    }

    const textCell = document.createDocumentFragment();
    if (label) {
      textCell.appendChild(document.createComment(' field:text '));
      const p = document.createElement('p');
      p.textContent = label;
      textCell.appendChild(p);
    }

    cells.push([imageCell, textCell]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-ticker', cells });
  element.replaceWith(block);
}
