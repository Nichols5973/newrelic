/* eslint-disable */
/* global WebImporter */

/**
 * New Relic sections transformer.
 *
 * beforeTransform: inserts an <hr> section break for every non-first section
 * while the parser targets still exist. Every break carries a temporary
 * data-excat-section-id marker. A styled first section gets a temporary marked
 * <hr> too; it is removed again in afterTransform.
 *
 * Breaks are placed so that the article's direct children keep their order and
 * count (the template uses :nth-child selectors for sections and blocks):
 * - as the first child of the section element, or
 * - when the section element is itself a block instance (the parser replaces
 *   it), as the last child of the previous section element.
 *
 * afterTransform: inserts Section Metadata for each styled section just before
 * the next section's break (or at the end of the last section).
 */

const MARKER = 'data-excat-section-id';

function resolve(root, selectors) {
  const list = Array.isArray(selectors) ? selectors : [selectors];
  for (let i = 0; i < list.length; i += 1) {
    try {
      const el = root.querySelector(list[i]);
      if (el) return el;
    } catch (e) {
      // invalid selector: try the next one
    }
  }
  return null;
}

function isBlockInstance(el, template) {
  const blocks = (template && template.blocks) || [];
  return blocks.some((b) => (b.instances || []).some((sel) => {
    try {
      return el.matches(sel);
    } catch (e) {
      return false;
    }
  }));
}

function makeHr(doc, id) {
  const hr = doc.createElement('hr');
  hr.setAttribute(MARKER, id);
  return hr;
}

export default function transform(hookName, element, payload) {
  const template = payload && payload.template;
  const sections = (template && template.sections) || [];
  if (sections.length < 2) return;
  const doc = (payload && payload.document) || element.ownerDocument;

  if (hookName === 'beforeTransform') {
    // resolve every section before mutating anything
    const els = sections.map((s) => resolve(element, s.selector));

    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = els[i];
      if (!el) continue;
      if (i === 0) {
        // styled first section: temporary marker only, removed in afterTransform
        if (section.style) el.before(makeHr(doc, section.id));
        continue;
      }
      const hr = makeHr(doc, section.id);
      const prev = els[i - 1];
      if (!isBlockInstance(el, template)) {
        el.prepend(hr);
      } else if (prev && !isBlockInstance(prev, template) && !prev.contains(el)) {
        prev.append(hr);
      } else {
        el.before(hr);
      }
    }
  }

  if (hookName === 'afterTransform') {
    const findHr = (id) => element.querySelector(`hr[${MARKER}="${id}"]`);

    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (!section.style) continue;
      const meta = WebImporter.Blocks.createBlock(doc, {
        name: 'Section Metadata',
        cells: { style: section.style },
      });
      const next = sections[i + 1] ? findHr(sections[i + 1].id) : null;
      if (next) {
        next.before(meta);
        continue;
      }
      // last section (or next break missing): after the surviving section element
      const el = resolve(element, section.selector);
      if (el) {
        el.append(meta);
      } else {
        const own = findHr(section.id);
        const container = (own && own.parentElement) || element.querySelector('#main-content > article') || element;
        container.append(meta);
      }
    }

    // first section's temporary break must not open an empty section
    const firstHr = findHr(sections[0].id);
    if (firstHr) firstHr.remove();

    element.querySelectorAll(`[${MARKER}]`).forEach((el) => el.removeAttribute(MARKER));
  }
}
