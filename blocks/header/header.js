/*
 * Header: promo bar, two-pill navigation bar and click-triggered megamenus.
 * All copy, links and images come from the nav fragment (nav.plain.html); this file only
 * reads that content, wraps it in layout elements and adds behaviour.
 */

// desktop layout (pills + megamenus) from 1200px; below that the menu button opens a drawer
const isDesktop = window.matchMedia('(width >= 1200px)');

/**
 * Fetches the nav fragment: workspace copy first, then the site root (DA / Edge Delivery).
 * Relative image paths are resolved against the fragment URL so they work on any page depth.
 * @returns {Promise<HTMLElement|null>}
 */
async function fetchNav() {
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  const fragment = document.createElement('div');
  fragment.innerHTML = await resp.text();
  fragment.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/)/.test(src)) img.src = new URL(src, resp.url).href;
  });
  fragment.querySelectorAll('picture source').forEach((source) => {
    const srcset = source.getAttribute('srcset');
    if (srcset && !/^(https?:|data:|\/)/.test(srcset)) source.srcset = new URL(srcset, resp.url).href;
  });
  return fragment;
}

function el(tag, className, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  children.filter(Boolean).forEach((child) => node.append(child));
  return node;
}

function srOnly(text) {
  return el('span', 'nav-sr-only', [text]);
}

/** Splits fragment sections into promo bar, brand, megamenus and tools by their content. */
function classifySections(fragment) {
  const sections = [...fragment.children];
  const menus = sections.filter((s) => s.querySelector(':scope > h2'));
  const rest = sections.filter((s) => !menus.includes(s));
  const tools = rest.find((s) => s.querySelector('strong > a, em > a'));
  const brand = rest.find((s) => s !== tools && s.querySelector('a > img'));
  const promo = rest.find((s) => s !== tools && s !== brand);
  return {
    promo, brand, menus, tools,
  };
}

/** Turns <a><strong>Title</strong> description</a> into title/description spans. */
function decorateLink(a) {
  const strong = a.querySelector(':scope > strong');
  if (!strong) return a;
  const title = el('span', 'nav-link-title', [strong.textContent.trim()]);
  strong.remove();
  const description = a.textContent.trim();
  a.textContent = '';
  a.append(title);
  if (description) a.append(el('span', 'nav-link-desc', [description]));
  return a;
}

/** Builds the promo card (image, heading, body) from the nodes before the first group heading. */
function buildPromoCard(nodes) {
  const card = el('div', 'nav-promo-card');
  const body = el('div', 'nav-promo-card-body');
  nodes.forEach((node) => {
    const img = node.querySelector && node.querySelector(':scope > img, :scope > picture');
    if (node.tagName === 'P' && img && node.textContent.trim() === '') {
      img.classList.add('nav-promo-card-image');
      img.setAttribute('loading', 'lazy');
      card.prepend(img);
    } else if (node.tagName === 'H3') {
      node.classList.add('nav-promo-card-title');
      card.append(node);
    } else {
      if (node.tagName === 'P' && node.querySelector(':scope > em:only-child')) node.classList.add('nav-eyebrow');
      if (node.tagName === 'P' && node.querySelector(':scope > strong > a')) {
        node.classList.add('nav-promo-card-cta');
        node.querySelector('a').classList.add('nav-button', 'nav-button-primary');
      }
      if (node.tagName === 'UL') node.classList.add('nav-promo-card-list');
      // plain copy: a lead line when it opens the body, otherwise text under the eyebrow
      if (node.tagName === 'P' && !node.className) node.classList.add(body.children.length ? 'nav-promo-card-text' : 'nav-promo-card-lead');
      body.append(node);
    }
  });
  card.append(body);
  return card;
}

/** Groups the nodes after the promo card: each <h4> starts a group of the following nodes. */
function collectGroups(nodes) {
  const groups = [];
  nodes.forEach((node) => {
    if (node.tagName === 'H4') groups.push({ heading: node, nodes: [] });
    else if (groups.length) groups[groups.length - 1].nodes.push(node);
  });
  return groups;
}

function buildColumn(group, kind) {
  group.heading.classList.add('nav-column-title');
  const column = el('div', `nav-column${kind ? ` nav-column-${kind}` : ''}`, [group.heading]);
  group.nodes.forEach((node) => {
    if (node.tagName === 'UL') {
      node.classList.add(kind === 'tier' ? 'nav-tier-features' : 'nav-links');
      if (kind !== 'tier' && node.children.length > 8) node.classList.add('nav-links-two-col');
      node.querySelectorAll('a').forEach(decorateLink);
    } else if (node.tagName === 'P' && node.querySelector(':scope > a')) {
      node.classList.add('nav-column-cta');
      node.querySelector('a').classList.add('nav-button', 'nav-button-outline');
    } else if (node.tagName === 'P') {
      node.classList.add('nav-column-subtitle');
    }
    column.append(node);
  });
  return column;
}

/** Category layout: a selectable list of group headings that switches the featured grid. */
function buildCategories(title, groups, panelId) {
  const list = el('ul', 'nav-category-list');
  list.setAttribute('role', 'tablist');
  const featured = el('div', 'nav-featured');
  const tabs = [];
  const panes = [];
  const select = (index) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', i === index ? 'true' : 'false');
      tab.tabIndex = i === index ? 0 : -1;
      panes[i].hidden = i !== index;
    });
  };
  groups.forEach((group, i) => {
    const tab = el('button', 'nav-category', [group.heading.textContent.trim()]);
    tab.type = 'button';
    tab.id = `${panelId}-tab-${i}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `${panelId}-pane-${i}`);
    tab.addEventListener('mouseenter', () => { if (isDesktop.matches) select(i); });
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const next = (i + (e.key === 'ArrowDown' ? 1 : -1) + groups.length) % groups.length;
      select(next);
      tabs[next].focus();
    });
    tabs.push(tab);
    list.append(el('li', '', [tab]));

    const pane = buildColumn(group);
    pane.classList.add('nav-featured-pane');
    pane.id = `${panelId}-pane-${i}`;
    pane.setAttribute('role', 'tabpanel');
    pane.setAttribute('aria-labelledby', tab.id);
    pane.querySelector('.nav-links')?.classList.add('nav-links-grid');
    panes.push(pane);
    featured.append(pane);
  });
  select(0);
  title.classList.add('nav-column-title');
  return [el('div', 'nav-column nav-categories', [title, list]), featured];
}

/** Builds one megamenu panel from its fragment section. */
function buildPanel(section, index) {
  const panelId = `nav-panel-${index}`;
  const nodes = [...section.children];
  const label = nodes.shift().textContent.trim();
  const firstGroup = nodes.findIndex((n) => n.tagName === 'H4' || n.tagName === 'H5');
  const promoNodes = firstGroup === -1 ? nodes : nodes.slice(0, firstGroup);
  const rest = firstGroup === -1 ? [] : nodes.slice(firstGroup);

  const inner = el('div', 'nav-panel-inner', [buildPromoCard(promoNodes)]);
  const categoriesTitle = rest.find((n) => n.tagName === 'H5');
  const groups = collectGroups(rest);
  let layout = 'columns';
  if (categoriesTitle) {
    layout = 'categories';
    inner.append(...buildCategories(categoriesTitle, groups, panelId));
  } else {
    const isTier = groups.length && groups.every((g) => g.nodes.some((n) => n.tagName === 'P' && n.querySelector(':scope > a')));
    if (isTier) layout = 'tiers';
    groups.forEach((g) => inner.append(buildColumn(g, isTier ? 'tier' : '')));
    inner.style.setProperty('--nav-columns', groups.length);
  }

  const panel = el('div', `nav-panel nav-panel-${layout}`, [inner]);
  panel.id = panelId;
  panel.hidden = true;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', label);
  return { label, panel };
}

function closePanels(nav, { focusTrigger = false } = {}) {
  nav.querySelectorAll('.nav-drop > button[aria-expanded="true"]').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
    document.getElementById(button.getAttribute('aria-controls')).hidden = true;
    if (focusTrigger) button.focus();
  });
  nav.classList.remove('nav-panel-open');
}

function togglePanel(nav, button) {
  const open = button.getAttribute('aria-expanded') === 'true';
  closePanels(nav);
  if (open) return;
  button.setAttribute('aria-expanded', 'true');
  document.getElementById(button.getAttribute('aria-controls')).hidden = false;
  nav.classList.add('nav-panel-open');
}

function setSearchOpen(nav, open) {
  nav.classList.toggle('nav-search-open', open);
  nav.querySelector('.nav-search-toggle')?.setAttribute('aria-expanded', open ? 'true' : 'false');
  const form = nav.querySelector('.nav-search');
  if (!form) return;
  form.hidden = !open;
  if (open) {
    closePanels(nav);
    form.querySelector('input').focus();
  }
}

function setMenuOpen(nav, open) {
  nav.classList.toggle('nav-menu-open', open);
  document.body.classList.toggle('nav-menu-open', open);
  const button = nav.querySelector('.nav-hamburger button');
  if (button) {
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    button.setAttribute('aria-label', open ? 'Close navigation menu' : 'Main navigation menu');
  }
  if (!open) closePanels(nav);
}

/** Search toggle + form, built from the tools section's search link and its icons. */
function buildSearch(tools) {
  const link = tools?.querySelector('a[href*="search"]');
  if (!link) return {};
  const icon = link.querySelector('img');
  const label = icon?.alt || 'Search';
  const placeholder = link.textContent.trim() || label;
  const closeIcon = [...tools.querySelectorAll('p > img')].find((img) => img !== icon);

  const toggle = el('button', 'nav-search-toggle', [icon.cloneNode(), srOnly(label)]);
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'nav-search');
  toggle.querySelector('img').alt = '';

  const input = document.createElement('input');
  input.type = 'search';
  input.name = 'q';
  input.placeholder = placeholder;
  input.setAttribute('aria-label', placeholder.replace(/\.+$/, ''));
  input.autocomplete = 'off';
  const submit = el('button', 'nav-search-submit', [icon.cloneNode(), srOnly('Search')]);
  submit.type = 'submit';
  submit.querySelector('img').alt = '';
  const close = el('button', 'nav-search-close', [closeIcon ? closeIcon.cloneNode() : '×', srOnly(closeIcon?.alt || 'Close search')]);
  close.type = 'button';
  if (closeIcon) close.querySelector('img').alt = '';

  const form = el('form', 'nav-search', [input, submit, close]);
  form.id = 'nav-search';
  form.setAttribute('role', 'search');
  form.action = link.getAttribute('href');
  form.method = 'get';
  form.hidden = true;
  link.closest('p').remove();
  closeIcon?.closest('p')?.remove();
  return { toggle, form, close };
}

/** Log in icon link and CTA buttons from the tools section. */
function buildTools(tools) {
  const items = [];
  if (!tools) return items;
  [...tools.querySelectorAll(':scope > p')].forEach((p) => {
    const a = p.querySelector('a');
    if (!a) return;
    const img = a.querySelector('img');
    if (img) {
      const text = a.textContent.trim();
      a.textContent = '';
      a.append(img, srOnly(text));
      a.className = 'nav-icon-link';
      a.setAttribute('aria-label', text);
    } else if (p.querySelector('strong > a')) {
      a.className = 'nav-button nav-button-primary';
    } else if (p.querySelector('em > a')) {
      a.className = 'nav-button nav-button-secondary';
    }
    items.push(a);
  });
  return items;
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const fragment = await fetchNav();
  block.textContent = '';
  if (!fragment) return;
  const {
    promo, brand, menus, tools,
  } = classifySections(fragment);

  const wrapper = el('div', 'nav-wrapper');

  if (promo) {
    const bar = el('div', 'nav-promo', [...promo.childNodes]);
    bar.querySelectorAll('p').forEach((p) => {
      const link = p.querySelector('a');
      const text = [...p.childNodes].filter((n) => n !== link).map((n) => n.textContent).join('').trim();
      p.textContent = '';
      p.append(el('span', 'nav-promo-text', [text]));
      if (link) p.append(link);
    });
    wrapper.append(bar);
  }

  const nav = el('nav', '');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main');

  // left pill: brand, menu triggers, search form
  const brandLink = brand?.querySelector('a');
  if (brandLink) {
    brandLink.className = 'nav-brand';
    brandLink.setAttribute('aria-label', brandLink.querySelector('img')?.alt || 'Home');
  }
  const sections = el('ul', 'nav-sections');
  const panels = el('div', 'nav-panels');
  menus.forEach((section, i) => {
    const { label, panel } = buildPanel(section, i);
    const button = el('button', '', [el('span', 'nav-drop-label', [label]), el('span', 'nav-chevron')]);
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', panel.id);
    button.addEventListener('click', () => togglePanel(nav, button));
    const item = el('li', 'nav-drop', [button]);
    sections.append(item);
    panels.append(panel);
  });
  const { toggle, form, close } = buildSearch(tools);
  const mainPill = el('div', 'nav-pill nav-pill-main', [brandLink, sections, form]);

  // menu button for the mobile drawer
  const hamburgerButton = el('button', '', [el('span', 'nav-hamburger-icon')]);
  hamburgerButton.type = 'button';
  hamburgerButton.setAttribute('aria-controls', 'nav');
  hamburgerButton.setAttribute('aria-expanded', 'false');
  hamburgerButton.setAttribute('aria-label', 'Main navigation menu');
  hamburgerButton.addEventListener('click', () => setMenuOpen(nav, !nav.classList.contains('nav-menu-open')));
  const hamburger = el('div', 'nav-hamburger', [hamburgerButton]);

  const toolsPill = el('div', 'nav-pill nav-pill-tools', [toggle, ...buildTools(tools)]);
  nav.append(el('div', 'nav-bar', [mainPill, toolsPill, hamburger]), panels);
  wrapper.append(nav);
  block.append(wrapper);

  toggle?.addEventListener('click', () => setSearchOpen(nav, !nav.classList.contains('nav-search-open')));
  close?.addEventListener('click', () => {
    setSearchOpen(nav, false);
    toggle.focus();
  });

  // close on Escape, click outside, and when crossing the desktop breakpoint
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('nav-search-open')) {
      setSearchOpen(nav, false);
      toggle?.focus();
    } else if (nav.classList.contains('nav-panel-open')) {
      closePanels(nav, { focusTrigger: true });
    } else if (nav.classList.contains('nav-menu-open')) {
      setMenuOpen(nav, false);
      hamburgerButton.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!isDesktop.matches || !nav.classList.contains('nav-panel-open')) return;
    if (!e.target.closest('.nav-drop, .nav-panel')) closePanels(nav);
  });
  isDesktop.addEventListener('change', () => {
    closePanels(nav);
    setMenuOpen(nav, false);
    setSearchOpen(nav, false);
  });
}
