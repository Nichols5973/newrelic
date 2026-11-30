/* eslint-disable */
/* global WebImporter */

/**
 * Parser for tabs-product-video. Base: tabs.
 * Source: https://newrelic.com/ (s4, product tour)
 * Selector: .r22-tabbed-content .js-drawers
 * Model: container of tabs-product-video-item
 *   (title | content_video, content_heading[+Type], content_image[+Alt], content_richtext).
 * One row per tab: [tab label | video link, heading, tag list + description + CTA].
 *
 * Source markup holds each product slide 7 times (one desktop panel per tab plus a
 * mobile drawer per tab that repeats all 6 slides), so items are keyed on the tab
 * buttons and each tab's content is read from its own desktop panel (#tabpanel-<id>).
 * The Wistia player is built at runtime; the media id comes from the
 * `wistia_async_<id>` class and is emitted as https://fast.wistia.net/embed/iframe/<id>.
 */
export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const tabs = Array.from(element.querySelectorAll('.js-drawers__tab'));
  const allItems = Array.from(element.querySelectorAll('.r22-item'));
  const cells = [];

  const itemTitle = (item) => clean((item.querySelector('.r22-item__title .title, .r22-item__title') || {}).textContent);

  tabs.forEach((tab, idx) => {
    const label = clean((tab.querySelector('.r22-tabbed-content__title') || tab).textContent);
    const id = (tab.id || '').replace(/^tab-/, '');

    // content for this tab: its desktop panel, else the drawer slide whose title matches
    let item = null;
    const panel = id ? element.querySelector(`[id="tabpanel-${id}"]`) : null;
    if (panel) {
      const panelItems = Array.from(panel.querySelectorAll('.r22-item'));
      item = panelItems.find((it) => itemTitle(it) === label) || panelItems[0] || null;
    }
    if (!item) item = allItems.find((it) => itemTitle(it) === label) || null;
    if (!item) {
      const panels = element.querySelectorAll('.js-drawers__panel');
      item = panels[idx] ? panels[idx].querySelector('.r22-item') : null;
    }

    const labelCell = document.createDocumentFragment();
    if (label) {
      labelCell.appendChild(document.createComment(' field:title '));
      labelCell.appendChild(document.createTextNode(label));
    }

    const contentCell = document.createDocumentFragment();
    if (item) {
      // video
      const embed = item.querySelector('[class*="wistia_async_"]');
      const match = embed ? (embed.getAttribute('class') || '').match(/wistia_async_([a-z0-9]+)/i) : null;
      if (match) {
        const url = `https://fast.wistia.net/embed/iframe/${match[1]}`;
        const a = document.createElement('a');
        a.href = url;
        a.textContent = url;
        contentCell.appendChild(document.createComment(' field:content_video '));
        contentCell.appendChild(a);
      }

      // heading
      const title = itemTitle(item);
      if (title) {
        const h = document.createElement('h3');
        h.textContent = title;
        contentCell.appendChild(document.createComment(' field:content_heading '));
        contentCell.appendChild(h);
      }

      // tag list, description and CTA
      const rich = [];
      const pills = Array.from(item.querySelectorAll('.pill')).map((p) => clean(p.textContent)).filter(Boolean);
      if (pills.length) {
        const ul = document.createElement('ul');
        pills.forEach((t) => {
          const li = document.createElement('li');
          li.textContent = t;
          ul.appendChild(li);
        });
        rich.push(ul);
      }
      const body = item.querySelector('.r22-item__body');
      if (body) {
        const paras = Array.from(body.querySelectorAll('p'));
        (paras.length ? paras : [body]).forEach((para) => {
          const t = clean(para.textContent);
          if (!t) return;
          const p = document.createElement('p');
          p.textContent = t;
          rich.push(p);
        });
      }
      const cta = item.querySelector('.r22-item__cta a[href]');
      if (cta && clean(cta.textContent)) {
        const p = document.createElement('p');
        const a = document.createElement('a');
        a.href = cta.getAttribute('href');
        a.textContent = clean(cta.textContent);
        p.appendChild(a);
        rich.push(p);
      }
      if (rich.length) {
        contentCell.appendChild(document.createComment(' field:content_richtext '));
        rich.forEach((n) => contentCell.appendChild(n));
      }
    }

    cells.push([labelCell, contentCell]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'tabs-product-video', cells });
  element.replaceWith(block);
}
