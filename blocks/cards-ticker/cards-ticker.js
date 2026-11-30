import { createOptimizedPicture } from '../../scripts/aem.js';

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
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '96' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}

function isInEditor() {
  return !!document.querySelector('[data-aue-resource]');
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-ticker-list';

  [...block.children].forEach((row) => {
    if (!row.textContent.trim() && !row.querySelector('picture, img')) return;
    const li = document.createElement('li');
    li.className = 'cards-ticker-item';
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((cell) => {
      if (!cell.textContent.trim() && cell.querySelector('picture, img')) {
        cell.className = 'cards-ticker-icon';
      } else if (cell.textContent.trim()) {
        cell.className = 'cards-ticker-label';
      } else {
        cell.remove();
      }
    });
    ul.append(li);
  });

  optimizePictures(ul);

  const track = document.createElement('div');
  track.className = 'cards-ticker-track';
  track.append(ul);

  block.replaceChildren(track);

  if (ul.children.length > 1 && !isInEditor()) {
    const template = ul.cloneNode(true);
    template.setAttribute('aria-hidden', 'true');
    template.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach(({ name }) => {
        if (name.startsWith('data-aue-') || name.startsWith('data-richtext-')) el.removeAttribute(name);
      });
    });
    template.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));

    // The track holds 2k identical lists and animates by -50% (k lists). Each half must be at
    // least as wide as the block, otherwise a gap shows at the right edge on wide screens.
    let repeat = 0;
    const fill = () => {
      const period = ul.getBoundingClientRect().width;
      const needed = period > 0 ? Math.max(1, Math.ceil(block.clientWidth / period)) : 1;
      if (needed === repeat) return;
      repeat = needed;
      track.querySelectorAll('.cards-ticker-list[aria-hidden="true"]').forEach((el) => el.remove());
      for (let i = 1; i < repeat * 2; i += 1) track.append(template.cloneNode(true));
      block.style.setProperty('--cards-ticker-repeat', repeat);
    };

    fill();
    block.classList.add('is-animated');
    if (window.ResizeObserver) {
      const observer = new ResizeObserver(() => fill());
      observer.observe(block);
      observer.observe(ul);
    }
  }
}
