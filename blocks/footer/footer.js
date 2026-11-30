/*
 * Footer: link columns (accordions on mobile), brand row, legal row with language selector.
 * All copy, links and images come from the footer fragment (footer.plain.html); this file
 * only wraps that content in layout elements and adds behaviour.
 */

const isDesktop = window.matchMedia('(width >= 1200px)');

/**
 * Fetches the footer fragment: workspace copy first, then the site root (DA / Edge Delivery).
 * Relative image paths are resolved against the fragment URL.
 * @returns {Promise<HTMLElement|null>}
 */
async function fetchFooter() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return null;
  const fragment = document.createElement('div');
  fragment.innerHTML = await resp.text();
  fragment.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/)/.test(src)) img.src = new URL(src, resp.url).href;
  });
  return fragment;
}

function el(tag, className, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  children.filter(Boolean).forEach((child) => node.append(child));
  return node;
}

/** Link columns: every heading + following list becomes a column (an accordion below desktop). */
function buildColumns(section) {
  const columns = el('div', 'footer-columns');
  [...section.querySelectorAll(':scope > h2, :scope > h3')].forEach((heading, i) => {
    const list = heading.nextElementSibling?.tagName === 'UL' ? heading.nextElementSibling : null;
    const id = `footer-column-${i}`;
    const toggle = el('button', 'footer-column-toggle', [heading.textContent.trim()]);
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', id);
    heading.textContent = '';
    heading.className = 'footer-column-title';
    heading.append(toggle);
    if (list) {
      list.id = id;
      list.className = 'footer-links';
      list.hidden = !isDesktop.matches;
    }
    toggle.addEventListener('click', () => {
      if (isDesktop.matches || !list) return;
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      list.hidden = !open;
    });
    columns.append(el('div', 'footer-column', [heading, list]));
  });
  return columns;
}

/** Brand row: logo, social icons, contact button, copyright. */
function buildBrand(section) {
  const actions = el('div', 'footer-brand-actions');
  let logo = null;
  let copyright = null;
  [...section.children].forEach((node) => {
    if (node.tagName === 'UL') {
      node.className = 'footer-social';
      node.querySelectorAll('a').forEach((a) => {
        const label = a.querySelector('img')?.alt;
        if (label) a.setAttribute('aria-label', label);
        a.querySelector('img')?.setAttribute('alt', '');
      });
      actions.append(node);
    } else if (node.querySelector(':scope > em > a, :scope > strong > a')) {
      const a = node.querySelector('a');
      a.className = 'footer-button';
      actions.append(a);
    } else if (node.querySelector(':scope > a > img')) {
      node.className = 'footer-logo';
      logo = node;
    } else {
      node.className = 'footer-copyright';
      copyright = node;
    }
  });
  return el('div', 'footer-brand', [logo, actions, copyright]);
}

/** Legal row: legal links + language selector (paragraph with icon + list of languages). */
function buildLegal(section) {
  const legal = el('div', 'footer-legal');
  const lists = [...section.querySelectorAll(':scope > ul')];
  const linksList = lists[0];
  if (linksList) {
    linksList.className = 'footer-legal-links';
    legal.append(linksList);
  }
  const current = section.querySelector(':scope > p');
  const options = lists[1];
  if (current && options) {
    const button = el('button', 'footer-locale-toggle', [...current.childNodes]);
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', 'footer-locale-list');
    button.setAttribute('aria-label', `Language: ${button.textContent.trim()}`);
    options.id = 'footer-locale-list';
    options.className = 'footer-locale-list';
    options.hidden = true;
    const setOpen = (open) => {
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      options.hidden = !open;
    };
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(options.hidden);
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.footer-locale')) setOpen(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !options.hidden) {
        setOpen(false);
        button.focus();
      }
    });
    legal.append(el('div', 'footer-locale', [button, options]));
  }
  return legal;
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const fragment = await fetchFooter();
  block.textContent = '';
  if (!fragment) return;
  const sections = [...fragment.children];
  const columnsSection = sections.find((s) => s.querySelector(':scope > h2, :scope > h3'));
  const legalSection = sections.find((s) => s !== columnsSection && s.querySelectorAll(':scope > ul').length > 1);
  const brandSection = sections.find((s) => s !== columnsSection && s !== legalSection);

  const main = el('div', 'footer-main', [
    columnsSection && buildColumns(columnsSection),
    brandSection && buildBrand(brandSection),
  ]);
  block.append(main);
  if (legalSection) block.append(buildLegal(legalSection));

  // desktop shows every column; below it the columns collapse again
  isDesktop.addEventListener('change', () => {
    block.querySelectorAll('.footer-column-toggle').forEach((t) => t.setAttribute('aria-expanded', 'false'));
    block.querySelectorAll('.footer-links').forEach((list) => { list.hidden = !isDesktop.matches; });
  });
}
