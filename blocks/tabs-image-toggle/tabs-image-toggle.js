import { createOptimizedPicture } from '../../scripts/aem.js';

function moveInstrumentation(from, to) {
  if (!from) return;
  [...from.attributes].forEach(({ name, value }) => {
    if (name.startsWith('data-aue-') || name.startsWith('data-richtext-')) {
      if (to) to.setAttribute(name, value);
      from.removeAttribute(name);
    }
  });
}

function optimizePictures(root) {
  root.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '1600' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}

let toggleCnt = 0;

export default function decorate(block) {
  toggleCnt += 1;
  const panels = document.createElement('div');
  panels.className = 'tabs-image-toggle-panels';

  const tablist = document.createElement('div');
  tablist.className = 'tabs-image-toggle-list';
  tablist.setAttribute('role', 'tablist');

  const rows = [...block.children].filter((row) => row.textContent.trim()
    || row.querySelector('picture, img'));

  rows.forEach((row, i) => {
    const id = `tabs-image-toggle-${toggleCnt}-panel-${i + 1}`;
    const cells = [...row.children];
    // label = first cell that has text and no image; content = the rest
    const labelCell = cells.find((cell) => cell.textContent.trim() && !cell.querySelector('picture, img'));
    const img = row.querySelector('img');
    const label = labelCell?.textContent.trim() || img?.alt || `Option ${i + 1}`;
    if (labelCell && cells.length > 1) {
      moveInstrumentation(labelCell, null);
      labelCell.remove();
    }

    row.className = 'tabs-image-toggle-panel';
    row.id = id;
    row.setAttribute('role', 'tabpanel');
    row.setAttribute('aria-labelledby', `tab-${id}`);
    row.setAttribute('aria-hidden', i !== 0);
    panels.append(row);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tabs-image-toggle-tab';
    button.id = `tab-${id}`;
    button.textContent = label;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', id);
    button.setAttribute('aria-selected', i === 0);
    button.addEventListener('click', () => {
      panels.querySelectorAll('.tabs-image-toggle-panel').forEach((p) => p.setAttribute('aria-hidden', p !== row));
      tablist.querySelectorAll('[role=tab]').forEach((btn) => btn.setAttribute('aria-selected', btn === button));
    });
    tablist.append(button);
  });

  optimizePictures(panels);
  block.replaceChildren(panels);
  if (rows.length > 1) block.append(tablist);
}
