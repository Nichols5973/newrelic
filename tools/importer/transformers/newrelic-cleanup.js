/* eslint-disable */
/* global WebImporter */

/**
 * New Relic cleanup transformer.
 *
 * beforeTransform: removes site chrome and widgets, normalises headings and
 * moves the resource carousel "View all" slide out of the carousel so the
 * cards-resource parser does not turn it into a card.
 *
 * afterTransform: removes decorative dividers, empty spacers and leftover
 * carousel controls, and flattens button-style links to plain text links.
 * HTML comments are never removed here (XWalk field hints).
 */

const CHROME_SELECTORS = [
  '.osano-cm-window',
  '.osano-modal-overlay',
  '.page__hat',
  '.page__header',
  '.page__footer',
  'header',
  'footer',
  'a.skip-link',
  'body > iframe',
  'wistia-tag-manager',
  'script',
  'style',
  'noscript',
];

// Osano consent manager (rendered at runtime, possibly after the first cleanup pass) and the
// hidden "___" anti-bot link at the top of the body.
const LATE_CHROME_SELECTORS = [
  '[class*="osano-"]',
  '[id^="osano-"]',
  'a[href="#"][aria-hidden="true"][tabindex="-1"]',
  // 1mind chat assistant launcher and ad/tracking pixels appended at runtime
  'a[href*="1mind.com"]',
  'iframe[src*="1mind.com"]',
  'img[src*="googleadservices.com"]',
  'img[src*="doubleclick.net"]',
  'img[src*="facebook.com/tr"]',
];

/**
 * Default-content calls to action: the source's green pill (btn-primary) becomes a primary
 * button (<strong>), the outlined pill (btn-secondary) a secondary one (<em>), each in its own
 * paragraph so EDS decorates it as a button. CTAs inside blocks are left to their parsers.
 */
function markCallsToAction(root, doc) {
  root.querySelectorAll('#main-content > article .p02-text__cta-wrapper').forEach((wrapper) => {
    if (wrapper.closest('#main-content > article > div.section--bg-image')) return; // hero-cta-banner
    const links = [...wrapper.querySelectorAll('a[href]')];
    if (!links.length) return;
    const paragraphs = links.map((a) => {
      const link = doc.createElement('a');
      link.href = a.getAttribute('href');
      link.textContent = text(a);
      let node = link;
      if (a.classList.contains('btn-primary')) {
        node = doc.createElement('strong');
        node.append(link);
      } else if (a.classList.contains('btn-secondary')) {
        node = doc.createElement('em');
        node.append(link);
      }
      const p = doc.createElement('p');
      p.append(node);
      return p;
    });
    wrapper.replaceWith(...paragraphs);
  });
}

/** Decorative section textures (graph paper etc.) are inline backgrounds, not content images. */
function dropDecorativeBackgrounds(root) {
  root.querySelectorAll('[style*="background-image"]').forEach((el) => {
    if (/\/layout\/section\/bg-/.test(el.style.backgroundImage)) el.style.removeProperty('background-image');
  });
}

// Runtime widgets with no stable markup, matched by their text.
const WIDGET_TEXTS = [
  'How can I help you today', // floating chat assistant
  'Storage Preferences', // Osano consent dialog
  'We use cookies and other tracking technologies', // Osano consent banner
];

function removeAll(root, selectors) {
  selectors.forEach((sel) => {
    root.querySelectorAll(sel).forEach((el) => el.remove());
  });
}

function text(el) {
  return (el && el.textContent ? el.textContent : '').replace(/\s+/g, ' ').trim();
}

/**
 * The live Osano script re-inserts its consent window into <body> shortly after it is removed,
 * which is before the importer serialises the page. Keep removing it while the import runs.
 */
function guardAgainstLateWidgets(root) {
  const doc = root.ownerDocument || root;
  const win = doc.defaultView;
  if (!win || !win.MutationObserver || win.excatLateWidgetGuard) return;
  // Osano appends its window directly to <body>: watch only body's own children (cheap; the
  // importer rewrites the page subtree heavily), and stop after a bounded number of removals so
  // a widget that keeps re-inserting itself can't loop forever.
  const host = doc.body || root;
  let removals = 0;
  const observer = new win.MutationObserver((mutations) => {
    mutations.forEach((m) => m.addedNodes.forEach((n) => {
      if (n.nodeType === 1 && n.matches('[class*="osano-"], [id^="osano-"], iframe, a[href*="1mind.com"], img[src*="googleadservices.com"]')) {
        n.remove();
        removals += 1;
      }
    }));
    if (removals > 20) observer.disconnect();
  });
  observer.observe(host, { childList: true });
  win.excatLateWidgetGuard = observer;
}

/** Comments other than XWalk field hints (e.g. lit-html `<!--?lit$…-->` markers) break md2jcr. */
function removeNonHintComments(root) {
  const doc = root.ownerDocument || root;
  const walker = doc.createTreeWalker(root, 128 /* NodeFilter.SHOW_COMMENT */);
  const stray = [];
  let node = walker.nextNode();
  while (node) {
    if (!/^\s*field:/.test(node.nodeValue || '')) stray.push(node);
    node = walker.nextNode();
  }
  stray.forEach((c) => c.remove());
}

/** Runtime widgets (chat assistant, consent dialog): matched by their text. */
function removeChatWidget(root) {
  const doc = root.ownerDocument || root;
  const walker = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  const hits = [];
  let node = walker.nextNode();
  while (node) {
    if (node.nodeValue && WIDGET_TEXTS.some((t) => node.nodeValue.includes(t))) hits.push(node);
    node = walker.nextNode();
  }
  hits.forEach((hit) => {
    let el = hit.parentElement;
    if (!el || !el.isConnected) return;
    // climb to the outermost ancestor that does not hold the page content
    while (
      el.parentElement
      && el.parentElement !== root
      && el.parentElement.tagName !== 'BODY'
      && !el.parentElement.querySelector('#main-content, article')
    ) {
      el = el.parentElement;
    }
    if (!el.querySelector('#main-content, article')) el.remove();
  });
}

function replaceWith(doc, el, tagName, content) {
  const n = doc.createElement(tagName);
  if (el.id) n.id = el.id;
  n.textContent = content;
  el.replaceWith(n);
  return n;
}

function normaliseHeadings(root, doc) {
  // s1: rotating headline -> single H1 "Observability that thinks"
  const hero = root.querySelector('#main-content > article > div.view--home_page_banner .column--index-1 .p02-text h2.p02-text__headline');
  if (hero) {
    const lead = Array.from(hero.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => n.nodeValue)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    const firstWord = hero.querySelector('.p02-text__rotating-word:not(.p02-text__rotating-word-phantom)');
    const headline = [lead, text(firstWord)].filter(Boolean).join(' ');
    replaceWith(doc, hero, 'h1', headline || text(hero));
  }

  // s3: plain-text headline -> H2
  root.querySelectorAll('#main-content > article > div.bg-nr-black.view--section_header .p02-text__description span.text-sub-large').forEach((span) => {
    const block = span.closest('p, div') || span;
    replaceWith(doc, block, 'h2', text(span));
  });

  // s5: plain-text headline -> H2
  root.querySelectorAll('#main-content > article > div.bg-nr-sky .p02-text__description span.text-sub-medium').forEach((span) => {
    const block = span.closest('p, div') || span;
    replaceWith(doc, block, 'h2', text(span));
  });
}

/** s9: the last carousel slide is a "View all" link; make it default content after the block. */
function moveViewAllLink(root, doc) {
  root.querySelectorAll('#main-content > article .view-content .js-vanilla-carousel a.slide[href="/resources"]').forEach((slide) => {
    const container = slide.closest('.view-content');
    const p = doc.createElement('p');
    const a = doc.createElement('a');
    a.href = slide.getAttribute('href');
    a.textContent = text(slide) || 'View all';
    p.append(a);
    slide.remove();
    if (container) container.after(p);
  });
}

function hasAuthorableContent(el) {
  return text(el) !== '' || !!el.querySelector('img, picture, video, iframe, table, hr');
}

export default function transform(hookName, element, payload) {
  const doc = (payload && payload.document) || element.ownerDocument;

  if (hookName === 'beforeTransform') {
    removeAll(element, CHROME_SELECTORS);
    removeAll(element, LATE_CHROME_SELECTORS);
    guardAgainstLateWidgets(element);
    removeChatWidget(element);
    removeNonHintComments(element);
    normaliseHeadings(element, doc);
    moveViewAllLink(element, doc);
    markCallsToAction(element, doc);
  }

  if (hookName === 'afterTransform') {
    // runtime widgets that were not in the DOM yet when beforeTransform ran
    removeAll(element, LATE_CHROME_SELECTORS);
    removeChatWidget(element);
    removeNonHintComments(element);
    dropDecorativeBackgrounds(element);

    // decorative green/blue divider strips and carousel arrow controls
    removeAll(element, ['.section-divider', '.bottom-arrows', 'button.arrow']);

    // empty spacer sections (pre-article hidden section, empty r01-layout rows)
    element.querySelectorAll('#main-content > div.section, #main-content > article > div.r01-layout, div.hidden').forEach((el) => {
      if (!hasAuthorableContent(el)) el.remove();
    });

    // button-style links: <a><div><div><span>Label</span></div></div></a> -> <a>Label</a>
    element.querySelectorAll('a').forEach((a) => {
      if (a.querySelector('.button-container')) a.textContent = text(a);
    });

    // eyebrows and figure labels are text-only divs -> paragraphs
    element.querySelectorAll('.p02-text__eyebrow, .p30-fig-header__title').forEach((el) => {
      const label = text(el);
      if (label) replaceWith(doc, el, 'p', label);
      else el.remove();
    });

    element.querySelectorAll('[data-once]').forEach((el) => el.removeAttribute('data-once'));
    if (element.hasAttribute && element.hasAttribute('data-once')) element.removeAttribute('data-once');
  }
}
