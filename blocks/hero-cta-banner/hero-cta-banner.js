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
    const optimized = createOptimizedPicture(img.src, img.alt, false, [
      { media: '(min-width: 900px)', width: '2000' },
      { width: '900' },
    ]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}

/* Split a heading on <br> into display lines so each line can be laid out independently. */
function splitHeadingLines(heading) {
  if (!heading.querySelector('br')) return;
  const lines = [[]];
  [...heading.childNodes].forEach((node) => {
    if (node.nodeName === 'BR') lines.push([]);
    else lines[lines.length - 1].push(node);
  });
  const spans = lines
    .filter((nodes) => nodes.some((n) => n.textContent.trim()))
    .map((nodes) => {
      const span = document.createElement('span');
      span.className = 'hero-cta-banner-line';
      span.append(...nodes);
      return span;
    });
  heading.replaceChildren(...spans);
}

export default function decorate(block) {
  // Rows and cells may arrive in any order; classify by content.
  const cells = [...block.querySelectorAll(':scope > div > div')];
  const bgCell = cells.find((cell) => cell.querySelector('picture, img') && !cell.textContent.trim());
  const contentCells = cells.filter((cell) => cell !== bgCell && cell.textContent.trim());

  const bg = document.createElement('div');
  bg.className = 'hero-cta-banner-background';
  if (bgCell) {
    moveInstrumentation(bgCell, bg);
    bg.append(...bgCell.childNodes);
  }

  const content = document.createElement('div');
  content.className = 'hero-cta-banner-content';
  if (contentCells[0]) moveInstrumentation(contentCells[0], content);
  contentCells.forEach((cell) => content.append(...cell.childNodes));

  const headings = [...content.querySelectorAll('h1, h2, h3, h4, h5, h6')];
  headings.forEach((h) => {
    h.classList.add('hero-cta-banner-title');
    splitHeadingLines(h);
  });
  // multiple headings act as the separate display lines
  if (headings.length > 1) headings.forEach((h) => h.classList.add('hero-cta-banner-line'));
  const lines = content.querySelectorAll('.hero-cta-banner-line');
  if (lines.length) lines[0].classList.add('hero-cta-banner-line-highlight');

  // everything after the last heading (subtext + CTA) shares one row
  const lastHeading = headings[headings.length - 1];
  if (lastHeading) {
    const footer = document.createElement('div');
    footer.className = 'hero-cta-banner-footer';
    let next = lastHeading.nextElementSibling;
    while (next) {
      const following = next.nextElementSibling;
      footer.append(next);
      next = following;
    }
    if (footer.children.length) content.append(footer);

    // a link alone in its paragraph is the banner CTA; buttonize it if authoring didn't
    footer.querySelectorAll('p a[href]').forEach((a) => {
      const p = a.closest('p');
      if (a.classList.contains('button') || p.textContent.trim() !== a.textContent.trim()) return;
      a.classList.add('button', 'primary');
      p.classList.add('button-wrapper');
    });
  }

  optimizePictures(bg);
  block.replaceChildren(...(bg.children.length ? [bg] : []), content);
  if (!bg.children.length) block.classList.add('no-image');
}
