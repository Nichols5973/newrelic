/* eslint-disable */
/* global WebImporter */

/**
 * Parser for carousel-showcase. Base: carousel.
 * Source: https://newrelic.com/ (s1, home page banner)
 * Selector: .paragraph--type--p09-carousel
 * Model: container of carousel-showcase-item (media_image, media_imageAlt, content_text).
 * One row per slide: [image | title heading + description].
 * The full-bleed backdrop image (.p09-carousel__background) is decorative and is not a slide.
 */
export default function parse(element, { document }) {
  const slides = Array.from(element.querySelectorAll('.p09-carousel-slide-multi'));
  const cells = [];

  slides.forEach((slide) => {
    const card = slide.querySelector('.p09-highlight--banner') || slide;
    const img = card.querySelector('img');
    const title = card.querySelector('.p09-carousel-headline, h1, h2, h3, h4, h5, h6');
    const body = card.querySelector('.p09-carousel-body-text');
    const link = slide.querySelector('a[href]');

    const imageCell = document.createDocumentFragment();
    if (img) {
      imageCell.appendChild(document.createComment(' field:media_image '));
      imageCell.appendChild(img);
    }

    const textCell = document.createDocumentFragment();
    const titleText = title ? title.textContent.replace(/\s+/g, ' ').trim() : '';
    const bodyText = body ? body.textContent.replace(/\s+/g, ' ').trim() : '';
    if (titleText || bodyText) {
      textCell.appendChild(document.createComment(' field:content_text '));
      if (titleText) {
        const h = document.createElement('h3');
        h.textContent = titleText;
        textCell.appendChild(h);
      }
      if (bodyText) {
        const p = document.createElement('p');
        p.textContent = bodyText;
        textCell.appendChild(p);
      }
      if (link && link.textContent.trim()) {
        const p = document.createElement('p');
        const a = document.createElement('a');
        a.href = link.getAttribute('href');
        a.textContent = link.textContent.replace(/\s+/g, ' ').trim();
        p.appendChild(a);
        textCell.appendChild(p);
      }
    }

    cells.push([imageCell, textCell]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'carousel-showcase', cells });
  element.replaceWith(block);
}
