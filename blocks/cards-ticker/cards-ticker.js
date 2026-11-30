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

  if (ul.children.length > 1 && !isInEditor()) {
    const clone = ul.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach(({ name }) => {
        if (name.startsWith('data-aue-') || name.startsWith('data-richtext-')) el.removeAttribute(name);
      });
    });
    clone.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
    track.append(clone);
    block.classList.add('is-animated');
  }

  block.replaceChildren(track);
}
