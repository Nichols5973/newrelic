/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-feature. Base: cards.
 * Source: https://newrelic.com/ (3-column icon features)
 * Selector: .r01-layout > .row--columns-3
 * Model: container of cards-feature-item (image, imageAlt, text).
 * One row per feature: [icon image | bold title + description].
 */
export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const features = Array.from(element.querySelectorAll('.p10-icon'));
  const cells = [];

  features.forEach((feature) => {
    const img = feature.querySelector('.p10-icon__icon img, img');
    const title = clean((feature.querySelector('.p10-icon__headline') || {}).textContent);
    const desc = feature.querySelector('.p10-icon__description');

    const imageCell = document.createDocumentFragment();
    if (img) {
      const src = img.getAttribute('src') || '';
      if (/\.svg$/i.test(src)) img.setAttribute('src', `${src}?`);
      imageCell.appendChild(document.createComment(' field:image '));
      imageCell.appendChild(img);
    }

    const textNodes = [];
    if (title) {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = title;
      p.appendChild(strong);
      textNodes.push(p);
    }
    if (desc) {
      const paras = Array.from(desc.querySelectorAll('p'));
      (paras.length ? paras : [desc]).forEach((para) => {
        const t = clean(para.textContent);
        if (!t) return;
        const p = document.createElement('p');
        p.textContent = t;
        textNodes.push(p);
      });
    }
    const textCell = document.createDocumentFragment();
    if (textNodes.length) {
      textCell.appendChild(document.createComment(' field:text '));
      textNodes.forEach((n) => textCell.appendChild(n));
    }

    cells.push([imageCell, textCell]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-feature', cells });
  element.replaceWith(block);
}
