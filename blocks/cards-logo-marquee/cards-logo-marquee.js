import { createOptimizedPicture } from '../../scripts/aem.js';

// Source scrolls one set of logos (1536px) in 37.555s.
const SCROLL_SPEED = 1536 / 37.555;

function moveInstrumentation(from, to) {
  if (!from || !to) return;
  [...from.attributes].forEach(({ name, value }) => {
    if (name.startsWith('data-aue-') || name.startsWith('data-richtext-')) {
      to.setAttribute(name, value);
      from.removeAttribute(name);
    }
  });
}

function optimizePictures(root) {
  root.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '400' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}

function isInEditor() {
  return !!document.querySelector('[data-aue-resource]');
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-logo-marquee-list';

  [...block.children].forEach((row) => {
    if (!row.textContent.trim() && !row.querySelector('picture, img')) return;
    const li = document.createElement('li');
    li.className = 'cards-logo-marquee-card';
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((cell) => {
      if (!cell.textContent.trim() && cell.querySelector('picture, img')) {
        cell.className = 'cards-logo-marquee-card-image';
      } else if (cell.textContent.trim()) {
        cell.className = 'cards-logo-marquee-card-body';
      } else {
        cell.remove();
      }
    });
    ul.append(li);
  });

  optimizePictures(ul);

  const track = document.createElement('div');
  track.className = 'cards-logo-marquee-track';
  track.append(ul);

  // Authors enter each logo once; hidden clones make the scroll loop seamless.
  // Two clones (three sets, like the source) keep wide viewports filled.
  // Skip the clones in Universal Editor so authors only see editable items.
  if (ul.children.length > 1 && !isInEditor()) {
    const clone = ul.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('[data-aue-resource], [data-aue-prop], [data-aue-type]').forEach((el) => {
      [...el.attributes].forEach(({ name }) => {
        if (name.startsWith('data-aue-') || name.startsWith('data-richtext-')) el.removeAttribute(name);
      });
    });
    clone.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
    track.append(clone, clone.cloneNode(true));
    block.classList.add('is-animated');

    // Scroll exactly one set at the source's constant speed, whatever the logo count or card width.
    const setDuration = () => {
      const { width } = ul.getBoundingClientRect();
      if (!width) return;
      block.style.setProperty('--cards-logo-marquee-distance', `-${width.toFixed(3)}px`);
      block.style.setProperty('--cards-logo-marquee-duration', `${(width / SCROLL_SPEED).toFixed(3)}s`);
    };
    if (window.ResizeObserver) new ResizeObserver(setDuration).observe(ul);
  }

  block.replaceChildren(track);
}
