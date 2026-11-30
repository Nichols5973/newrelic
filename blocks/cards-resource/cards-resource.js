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
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}

/*
 * Body cell convention: optional type label paragraph, heading (title, usually linked),
 * optional category tag paragraph. Any piece may be missing.
 */
function decorateBody(body, imageCell) {
  const heading = body.querySelector('h1, h2, h3, h4, h5, h6');
  const children = [...body.children];
  const headingIdx = heading ? children.indexOf(heading) : -1;

  if (heading) heading.classList.add('cards-resource-title');

  if (headingIdx > 0) {
    const type = children[0];
    type.classList.add('cards-resource-type');
    // overlay the type badge on the image when one exists
    if (imageCell) imageCell.append(type);
  }

  const after = headingIdx >= 0 ? children.slice(headingIdx + 1) : [];
  const tag = after.find((el) => el.tagName === 'P' && !el.querySelector('a.button'));
  if (tag) tag.classList.add('cards-resource-tag');
}

function updateButtons(block) {
  const list = block.querySelector('.cards-resource-list');
  const prev = block.querySelector('.cards-resource-prev');
  const next = block.querySelector('.cards-resource-next');
  if (!list || !prev || !next) return;
  prev.disabled = list.scrollLeft <= 1;
  next.disabled = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1;
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-resource-list';

  [...block.children].forEach((row) => {
    if (!row.textContent.trim() && !row.querySelector('picture, img')) return;
    const li = document.createElement('li');
    li.className = 'cards-resource-card';
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);

    let imageCell = null;
    const bodies = [];
    [...li.children].forEach((cell) => {
      if (!imageCell && !cell.textContent.trim() && cell.querySelector('picture, img')) {
        cell.className = 'cards-resource-card-image';
        imageCell = cell;
      } else if (cell.textContent.trim() || cell.querySelector('picture, img')) {
        cell.className = 'cards-resource-card-body';
        bodies.push(cell);
      } else {
        cell.remove();
      }
    });
    bodies.forEach((body) => decorateBody(body, imageCell));
    ul.append(li);
  });

  optimizePictures(ul);
  block.replaceChildren(ul);

  if (ul.children.length > 1) {
    const controls = document.createElement('div');
    controls.className = 'cards-resource-controls';
    controls.innerHTML = `
      <button type="button" class="cards-resource-prev" aria-label="Previous resources"></button>
      <button type="button" class="cards-resource-next" aria-label="Next resources"></button>
    `;
    block.append(controls);
    const step = () => (ul.firstElementChild?.getBoundingClientRect().width || ul.clientWidth);
    controls.querySelector('.cards-resource-prev').addEventListener('click', () => {
      ul.scrollBy({ left: -step(), behavior: 'smooth' });
    });
    controls.querySelector('.cards-resource-next').addEventListener('click', () => {
      ul.scrollBy({ left: step(), behavior: 'smooth' });
    });
    ul.addEventListener('scroll', () => updateButtons(block), { passive: true });
    window.addEventListener('resize', () => updateButtons(block));
    requestAnimationFrame(() => updateButtons(block));
  }
}
