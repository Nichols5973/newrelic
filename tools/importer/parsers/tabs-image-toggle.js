/* eslint-disable */
/* global WebImporter */

/**
 * Parser for tabs-image-toggle. Base: tabs.
 * Source: https://newrelic.com/ (graph-paper section, "With New Relic" / "Other Tools")
 * Selector: .p28-image-comparison
 * Model: container of tabs-image-toggle-item (title | content_image[+Alt]).
 * One row per toggle option: [button label | image]. Buttons and images pair by document order.
 */
export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const buttons = Array.from(element.querySelectorAll('.js-comparison-button'));
  const images = Array.from(element.querySelectorAll('.js-comparison-image'))
    .map((wrap) => wrap.querySelector('img'))
    .filter(Boolean);
  const count = Math.max(buttons.length, images.length);
  const cells = [];

  for (let i = 0; i < count; i += 1) {
    const label = buttons[i] ? clean(buttons[i].textContent) : '';
    const img = images[i] || null;

    const labelCell = document.createDocumentFragment();
    if (label) {
      labelCell.appendChild(document.createComment(' field:title '));
      labelCell.appendChild(document.createTextNode(label));
    }

    const imageCell = document.createDocumentFragment();
    if (img) {
      const src = img.getAttribute('src') || '';
      if (/\.svg$/i.test(src)) img.setAttribute('src', `${src}?`);
      imageCell.appendChild(document.createComment(' field:content_image '));
      imageCell.appendChild(img);
    }

    cells.push([labelCell, imageCell]);
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'tabs-image-toggle', cells });
  element.replaceWith(block);
}
