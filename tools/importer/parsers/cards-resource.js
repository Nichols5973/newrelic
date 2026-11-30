/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-resource. Base: cards.
 * Source: https://newrelic.com/ (latest resources carousel)
 * Selector: .view-content > .js-vanilla-carousel
 * Model: container of cards-resource-item (image, imageAlt, text).
 * One row per resource: [illustration | type label (p), linked title (h3), category tag (p)].
 *
 * Keyed on .card-tile only: the trailing "View all" slide (a.slide[href="/resources"]) is
 * not a card. The cleanup transformer moves it out of the carousel before parsing; if it
 * is still present it is ignored here.
 */
export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const tiles = Array.from(element.querySelectorAll('.card-tile'));
  const cells = [];

  tiles.forEach((tile) => {
    const link = tile.querySelector('a[href]');
    const href = link ? link.getAttribute('href') : '';
    const img = tile.querySelector('picture img, img');
    const type = clean((tile.querySelector('.card-tile__btn') || {}).textContent);
    const title = clean((tile.querySelector('.card-tile__title') || {}).textContent);
    const desc = clean((tile.querySelector('.card-tile__description') || {}).textContent);
    const tag = clean((tile.querySelector('.pill') || {}).textContent);

    const imageCell = document.createDocumentFragment();
    if (img) {
      const src = img.getAttribute('src') || '';
      if (/\.svg$/i.test(src)) img.setAttribute('src', `${src}?`);
      imageCell.appendChild(document.createComment(' field:image '));
      imageCell.appendChild(img);
    }

    const textNodes = [];
    if (type) {
      const p = document.createElement('p');
      p.textContent = type;
      textNodes.push(p);
    }
    if (title) {
      const h = document.createElement('h3');
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = title;
        h.appendChild(a);
      } else {
        h.textContent = title;
      }
      textNodes.push(h);
    }
    if (desc) {
      const p = document.createElement('p');
      p.textContent = desc;
      textNodes.push(p);
    }
    if (tag) {
      const p = document.createElement('p');
      p.textContent = tag;
      textNodes.push(p);
    }
    const textCell = document.createDocumentFragment();
    if (textNodes.length) {
      textCell.appendChild(document.createComment(' field:text '));
      textNodes.forEach((n) => textCell.appendChild(n));
    }

    cells.push([imageCell, textCell]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-resource', cells });
  element.replaceWith(block);
}
