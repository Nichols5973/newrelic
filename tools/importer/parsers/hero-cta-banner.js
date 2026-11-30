/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-cta-banner. Base: hero.
 * Source: https://newrelic.com/ (s10, closing CTA banner)
 * Selector: #main-content > article > div.section--bg-image (the whole section is the block)
 * Model: hero-cta-banner (image, imageAlt, text).
 * Row 1: background image. Row 2: H2 with the two display lines separated by <br>
 * (the block splits on <br> and highlights the first line), subtext paragraph, CTA link.
 */
export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

  // background image: an <img> carried by the section itself, else its CSS background
  let bgImg = element.querySelector(':scope > img, :scope > picture img');
  if (!bgImg) {
    const style = element.getAttribute('style') || '';
    const m = style.match(/background(?:-image)?\s*:[^;]*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
    const src = (m && m[1]) || element.getAttribute('data-bg') || element.getAttribute('data-background-image');
    if (src) {
      bgImg = document.createElement('img');
      bgImg.src = src;
      bgImg.alt = '';
    }
  }

  // display lines: the hero-xl spans, in document order ("More ship", "Less wreck")
  const lines = Array.from(element.querySelectorAll('.text-hero-xl'))
    .map((s) => clean(s.textContent))
    .filter(Boolean);

  // subtext: the paragraph(s) that hold no display line and no CTA
  const subParas = Array.from(element.querySelectorAll('.p02-text__description p'))
    .filter((p) => !p.querySelector('.text-hero-xl') && clean(p.textContent));

  const ctas = Array.from(element.querySelectorAll('.p02-text__cta-wrapper a[href]'))
    .filter((a) => clean(a.textContent));

  const imageCell = document.createDocumentFragment();
  if (bgImg) {
    const src = bgImg.getAttribute('src') || '';
    if (/\.svg$/i.test(src)) bgImg.setAttribute('src', `${src}?`);
    imageCell.appendChild(document.createComment(' field:image '));
    imageCell.appendChild(bgImg);
  }

  const textNodes = [];
  if (lines.length) {
    const h = document.createElement('h2');
    lines.forEach((line, i) => {
      if (i > 0) h.appendChild(document.createElement('br'));
      h.appendChild(document.createTextNode(line));
    });
    textNodes.push(h);
  }
  subParas.forEach((para) => {
    const p = document.createElement('p');
    // keep the authored line break between the two sentences
    const parts = [];
    let current = '';
    para.childNodes.forEach((n) => {
      if (n.nodeName === 'BR') {
        parts.push(current);
        current = '';
      } else {
        current += ` ${n.textContent}`;
      }
    });
    parts.push(current);
    parts.map(clean).filter(Boolean).forEach((t, i) => {
      if (i > 0) p.appendChild(document.createElement('br'));
      p.appendChild(document.createTextNode(t));
    });
    textNodes.push(p);
  });
  ctas.forEach((cta) => {
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = cta.getAttribute('href');
    a.textContent = clean(cta.textContent);
    p.appendChild(a);
    textNodes.push(p);
  });

  const textCell = document.createDocumentFragment();
  if (textNodes.length) {
    textCell.appendChild(document.createComment(' field:text '));
    textNodes.forEach((n) => textCell.appendChild(n));
  }

  const cells = [[imageCell], [textCell]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-cta-banner', cells });
  element.replaceWith(block);
}
