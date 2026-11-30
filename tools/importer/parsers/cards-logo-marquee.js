/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-logo-marquee. Base: cards.
 * Source: https://newrelic.com/ (s2, "Trusted by the world's best")
 * Selector: .p06-v2-logo-pool .js-p06-logo-carousel
 * Model: container of cards-logo-marquee-item (image, imageAlt, text).
 * One row per logo: [logo image | industry label].
 * The source repeats the logo set (3x) for the marquee loop; each logo is emitted once.
 * This intentionally emits fewer rows than the source's repeated slides.
 * The block itself clones the list at runtime for the seamless loop.
 */

/** SVG images would become :icon: spans in html2md; keep them as images for the reference field. */
function keepSvgAsImage(img) {
  const src = img.getAttribute('src') || '';
  if (/\.svg$/i.test(src)) img.setAttribute('src', `${src}?`);
}

export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const logos = Array.from(element.querySelectorAll('.p06-v2-logo'));
  const seen = new Set();
  const cells = [];

  logos.forEach((logo) => {
    const img = logo.querySelector('img');
    const labelEl = logo.querySelector('.text-code') || logo.querySelector('div > div:not(:has(img))');
    const label = labelEl ? clean(labelEl.textContent) : '';
    if (!img && !label) return;

    const src = img ? (img.getAttribute('src') || '').split('?')[0] : '';
    const key = `${img ? clean(img.getAttribute('alt')) || src : ''}|${label}`;
    if (seen.has(key)) return;
    seen.add(key);

    const imageCell = document.createDocumentFragment();
    if (img) {
      keepSvgAsImage(img);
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

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-logo-marquee', cells });
  element.replaceWith(block);
}
