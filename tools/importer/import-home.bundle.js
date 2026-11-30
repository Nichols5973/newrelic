/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-home.js
  var import_home_exports = {};
  __export(import_home_exports, {
    default: () => import_home_default
  });

  // tools/importer/parsers/carousel-showcase.js
  function parse(element, { document }) {
    const slides = Array.from(element.querySelectorAll(".p09-carousel-slide-multi"));
    const cells = [];
    slides.forEach((slide) => {
      const card = slide.querySelector(".p09-highlight--banner") || slide;
      const img = card.querySelector("img");
      const title = card.querySelector(".p09-carousel-headline, h1, h2, h3, h4, h5, h6");
      const body = card.querySelector(".p09-carousel-body-text");
      const link = slide.querySelector("a[href]");
      const imageCell = document.createDocumentFragment();
      if (img) {
        imageCell.appendChild(document.createComment(" field:media_image "));
        imageCell.appendChild(img);
      }
      const textCell = document.createDocumentFragment();
      const titleText = title ? title.textContent.replace(/\s+/g, " ").trim() : "";
      const bodyText = body ? body.textContent.replace(/\s+/g, " ").trim() : "";
      if (titleText || bodyText) {
        textCell.appendChild(document.createComment(" field:content_text "));
        if (titleText) {
          const h = document.createElement("h3");
          h.textContent = titleText;
          textCell.appendChild(h);
        }
        if (bodyText) {
          const p = document.createElement("p");
          p.textContent = bodyText;
          textCell.appendChild(p);
        }
        if (link && link.textContent.trim()) {
          const p = document.createElement("p");
          const a = document.createElement("a");
          a.href = link.getAttribute("href");
          a.textContent = link.textContent.replace(/\s+/g, " ").trim();
          p.appendChild(a);
          textCell.appendChild(p);
        }
      }
      cells.push([imageCell, textCell]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "carousel-showcase", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-logo-marquee.js
  function keepSvgAsImage(img) {
    const src = img.getAttribute("src") || "";
    if (/\.svg$/i.test(src)) img.setAttribute("src", `${src}?`);
  }
  function parse2(element, { document }) {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const logos = Array.from(element.querySelectorAll(".p06-v2-logo"));
    const seen = /* @__PURE__ */ new Set();
    const cells = [];
    logos.forEach((logo) => {
      const img = logo.querySelector("img");
      const labelEl = logo.querySelector(".text-code") || logo.querySelector("div > div:not(:has(img))");
      const label = labelEl ? clean(labelEl.textContent) : "";
      if (!img && !label) return;
      const src = img ? (img.getAttribute("src") || "").split("?")[0] : "";
      const key = `${img ? clean(img.getAttribute("alt")) || src : ""}|${label}`;
      if (seen.has(key)) return;
      seen.add(key);
      const imageCell = document.createDocumentFragment();
      if (img) {
        keepSvgAsImage(img);
        imageCell.appendChild(document.createComment(" field:image "));
        imageCell.appendChild(img);
      }
      const textCell = document.createDocumentFragment();
      if (label) {
        textCell.appendChild(document.createComment(" field:text "));
        const p = document.createElement("p");
        p.textContent = label;
        textCell.appendChild(p);
      }
      cells.push([imageCell, textCell]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-logo-marquee", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/tabs-product-video.js
  function parse3(element, { document }) {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const tabs = Array.from(element.querySelectorAll(".js-drawers__tab"));
    const allItems = Array.from(element.querySelectorAll(".r22-item"));
    const cells = [];
    const itemTitle = (item) => clean((item.querySelector(".r22-item__title .title, .r22-item__title") || {}).textContent);
    tabs.forEach((tab, idx) => {
      const label = clean((tab.querySelector(".r22-tabbed-content__title") || tab).textContent);
      const id = (tab.id || "").replace(/^tab-/, "");
      let item = null;
      const panel = id ? element.querySelector(`[id="tabpanel-${id}"]`) : null;
      if (panel) {
        const panelItems = Array.from(panel.querySelectorAll(".r22-item"));
        item = panelItems.find((it) => itemTitle(it) === label) || panelItems[0] || null;
      }
      if (!item) item = allItems.find((it) => itemTitle(it) === label) || null;
      if (!item) {
        const panels = element.querySelectorAll(".js-drawers__panel");
        item = panels[idx] ? panels[idx].querySelector(".r22-item") : null;
      }
      const labelCell = document.createDocumentFragment();
      if (label) {
        labelCell.appendChild(document.createComment(" field:title "));
        labelCell.appendChild(document.createTextNode(label));
      }
      const contentCell = document.createDocumentFragment();
      if (item) {
        const embed = item.querySelector('[class*="wistia_async_"]');
        const match = embed ? (embed.getAttribute("class") || "").match(/wistia_async_([a-z0-9]+)/i) : null;
        if (match) {
          const url = `https://fast.wistia.net/embed/iframe/${match[1]}`;
          const a = document.createElement("a");
          a.href = url;
          a.textContent = url;
          contentCell.appendChild(document.createComment(" field:content_video "));
          contentCell.appendChild(a);
        }
        const title = itemTitle(item);
        if (title) {
          const h = document.createElement("h3");
          h.textContent = title;
          contentCell.appendChild(document.createComment(" field:content_heading "));
          contentCell.appendChild(h);
        }
        const rich = [];
        const pills = Array.from(item.querySelectorAll(".pill")).map((p) => clean(p.textContent)).filter(Boolean);
        if (pills.length) {
          const ul = document.createElement("ul");
          pills.forEach((t) => {
            const li = document.createElement("li");
            li.textContent = t;
            ul.appendChild(li);
          });
          rich.push(ul);
        }
        const body = item.querySelector(".r22-item__body");
        if (body) {
          const paras = Array.from(body.querySelectorAll("p"));
          (paras.length ? paras : [body]).forEach((para) => {
            const t = clean(para.textContent);
            if (!t) return;
            const p = document.createElement("p");
            p.textContent = t;
            rich.push(p);
          });
        }
        const cta = item.querySelector(".r22-item__cta a[href]");
        if (cta && clean(cta.textContent)) {
          const p = document.createElement("p");
          const a = document.createElement("a");
          a.href = cta.getAttribute("href");
          a.textContent = clean(cta.textContent);
          p.appendChild(a);
          rich.push(p);
        }
        if (rich.length) {
          contentCell.appendChild(document.createComment(" field:content_richtext "));
          rich.forEach((n) => contentCell.appendChild(n));
        }
      }
      cells.push([labelCell, contentCell]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "tabs-product-video", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/tabs-image-toggle.js
  function parse4(element, { document }) {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const buttons = Array.from(element.querySelectorAll(".js-comparison-button"));
    const images = Array.from(element.querySelectorAll(".js-comparison-image")).map((wrap) => wrap.querySelector("img")).filter(Boolean);
    const count = Math.max(buttons.length, images.length);
    const cells = [];
    for (let i = 0; i < count; i += 1) {
      const label = buttons[i] ? clean(buttons[i].textContent) : "";
      const img = images[i] || null;
      const labelCell = document.createDocumentFragment();
      if (label) {
        labelCell.appendChild(document.createComment(" field:title "));
        labelCell.appendChild(document.createTextNode(label));
      }
      const imageCell = document.createDocumentFragment();
      if (img) {
        const src = img.getAttribute("src") || "";
        if (/\.svg$/i.test(src)) img.setAttribute("src", `${src}?`);
        imageCell.appendChild(document.createComment(" field:content_image "));
        imageCell.appendChild(img);
      }
      cells.push([labelCell, imageCell]);
    }
    const block = WebImporter.Blocks.createBlock(document, { name: "tabs-image-toggle", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-feature.js
  function parse5(element, { document }) {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const features = Array.from(element.querySelectorAll(".p10-icon"));
    const cells = [];
    features.forEach((feature) => {
      const img = feature.querySelector(".p10-icon__icon img, img");
      const title = clean((feature.querySelector(".p10-icon__headline") || {}).textContent);
      const desc = feature.querySelector(".p10-icon__description");
      const imageCell = document.createDocumentFragment();
      if (img) {
        const src = img.getAttribute("src") || "";
        if (/\.svg$/i.test(src)) img.setAttribute("src", `${src}?`);
        imageCell.appendChild(document.createComment(" field:image "));
        imageCell.appendChild(img);
      }
      const textNodes = [];
      if (title) {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = title;
        p.appendChild(strong);
        textNodes.push(p);
      }
      if (desc) {
        const paras = Array.from(desc.querySelectorAll("p"));
        (paras.length ? paras : [desc]).forEach((para) => {
          const t = clean(para.textContent);
          if (!t) return;
          const p = document.createElement("p");
          p.textContent = t;
          textNodes.push(p);
        });
      }
      const textCell = document.createDocumentFragment();
      if (textNodes.length) {
        textCell.appendChild(document.createComment(" field:text "));
        textNodes.forEach((n) => textCell.appendChild(n));
      }
      cells.push([imageCell, textCell]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-feature", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-resource.js
  function parse6(element, { document }) {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const tiles = Array.from(element.querySelectorAll(".card-tile"));
    const cells = [];
    tiles.forEach((tile) => {
      const link = tile.querySelector("a[href]");
      const href = link ? link.getAttribute("href") : "";
      const img = tile.querySelector("picture img, img");
      const type = clean((tile.querySelector(".card-tile__btn") || {}).textContent);
      const title = clean((tile.querySelector(".card-tile__title") || {}).textContent);
      const desc = clean((tile.querySelector(".card-tile__description") || {}).textContent);
      const tag = clean((tile.querySelector(".pill") || {}).textContent);
      const imageCell = document.createDocumentFragment();
      if (img) {
        const src = img.getAttribute("src") || "";
        if (/\.svg$/i.test(src)) img.setAttribute("src", `${src}?`);
        imageCell.appendChild(document.createComment(" field:image "));
        imageCell.appendChild(img);
      }
      const textNodes = [];
      if (type) {
        const p = document.createElement("p");
        p.textContent = type;
        textNodes.push(p);
      }
      if (title) {
        const h = document.createElement("h3");
        if (href) {
          const a = document.createElement("a");
          a.href = href;
          a.textContent = title;
          h.appendChild(a);
        } else {
          h.textContent = title;
        }
        textNodes.push(h);
      }
      if (desc) {
        const p = document.createElement("p");
        p.textContent = desc;
        textNodes.push(p);
      }
      if (tag) {
        const p = document.createElement("p");
        p.textContent = tag;
        textNodes.push(p);
      }
      const textCell = document.createDocumentFragment();
      if (textNodes.length) {
        textCell.appendChild(document.createComment(" field:text "));
        textNodes.forEach((n) => textCell.appendChild(n));
      }
      cells.push([imageCell, textCell]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-resource", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/hero-cta-banner.js
  function parse7(element, { document }) {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    let bgImg = element.querySelector(":scope > img, :scope > picture img");
    if (!bgImg) {
      const style = element.getAttribute("style") || "";
      const m = style.match(/background(?:-image)?\s*:[^;]*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
      const src = m && m[1] || element.getAttribute("data-bg") || element.getAttribute("data-background-image");
      if (src) {
        bgImg = document.createElement("img");
        bgImg.src = src;
        bgImg.alt = "";
      }
    }
    const lines = Array.from(element.querySelectorAll(".text-hero-xl")).map((s) => clean(s.textContent)).filter(Boolean);
    const subParas = Array.from(element.querySelectorAll(".p02-text__description p")).filter((p) => !p.querySelector(".text-hero-xl") && clean(p.textContent));
    const ctas = Array.from(element.querySelectorAll(".p02-text__cta-wrapper a[href]")).filter((a) => clean(a.textContent));
    const imageCell = document.createDocumentFragment();
    if (bgImg) {
      const src = bgImg.getAttribute("src") || "";
      if (/\.svg$/i.test(src)) bgImg.setAttribute("src", `${src}?`);
      imageCell.appendChild(document.createComment(" field:image "));
      imageCell.appendChild(bgImg);
    }
    const textNodes = [];
    if (lines.length) {
      const h = document.createElement("h2");
      lines.forEach((line, i) => {
        if (i > 0) h.appendChild(document.createElement("br"));
        h.appendChild(document.createTextNode(line));
      });
      textNodes.push(h);
    }
    subParas.forEach((para) => {
      const p = document.createElement("p");
      const parts = [];
      let current = "";
      para.childNodes.forEach((n) => {
        if (n.nodeName === "BR") {
          parts.push(current);
          current = "";
        } else {
          current += ` ${n.textContent}`;
        }
      });
      parts.push(current);
      parts.map(clean).filter(Boolean).forEach((t, i) => {
        if (i > 0) p.appendChild(document.createElement("br"));
        p.appendChild(document.createTextNode(t));
      });
      textNodes.push(p);
    });
    ctas.forEach((cta) => {
      const p = document.createElement("p");
      const a = document.createElement("a");
      a.href = cta.getAttribute("href");
      a.textContent = clean(cta.textContent);
      p.appendChild(a);
      textNodes.push(p);
    });
    const textCell = document.createDocumentFragment();
    if (textNodes.length) {
      textCell.appendChild(document.createComment(" field:text "));
      textNodes.forEach((n) => textCell.appendChild(n));
    }
    const cells = [[imageCell], [textCell]];
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-cta-banner", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-ticker.js
  function parse8(element, { document }) {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const items = Array.from(element.querySelectorAll(".p29-carousel-slide"));
    const seen = /* @__PURE__ */ new Set();
    const cells = [];
    items.forEach((item) => {
      const img = item.querySelector("img");
      const label = clean((item.querySelector(".p10-icon__headline") || {}).textContent);
      if (!img && !label) return;
      const key = `${img ? clean(img.getAttribute("alt")) || (img.getAttribute("src") || "").split("?")[0] : ""}|${label}`;
      if (seen.has(key)) return;
      seen.add(key);
      const imageCell = document.createDocumentFragment();
      if (img) {
        const src = img.getAttribute("src") || "";
        if (/\.svg$/i.test(src)) img.setAttribute("src", `${src}?`);
        imageCell.appendChild(document.createComment(" field:image "));
        imageCell.appendChild(img);
      }
      const textCell = document.createDocumentFragment();
      if (label) {
        textCell.appendChild(document.createComment(" field:text "));
        const p = document.createElement("p");
        p.textContent = label;
        textCell.appendChild(p);
      }
      cells.push([imageCell, textCell]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-ticker", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/newrelic-cleanup.js
  var CHROME_SELECTORS = [
    ".osano-cm-window",
    ".osano-modal-overlay",
    ".page__hat",
    ".page__header",
    ".page__footer",
    "header",
    "footer",
    "a.skip-link",
    "body > iframe",
    "wistia-tag-manager",
    "script",
    "style",
    "noscript"
  ];
  var LATE_CHROME_SELECTORS = [
    '[class*="osano-"]',
    '[id^="osano-"]',
    'a[href="#"][aria-hidden="true"][tabindex="-1"]',
    // 1mind chat assistant launcher and ad/tracking pixels appended at runtime
    'a[href*="1mind.com"]',
    'iframe[src*="1mind.com"]',
    'img[src*="googleadservices.com"]',
    'img[src*="doubleclick.net"]',
    'img[src*="facebook.com/tr"]'
  ];
  function markCallsToAction(root, doc) {
    root.querySelectorAll("#main-content > article .p02-text__cta-wrapper").forEach((wrapper) => {
      if (wrapper.closest("#main-content > article > div.section--bg-image")) return;
      const links = [...wrapper.querySelectorAll("a[href]")];
      if (!links.length) return;
      const paragraphs = links.map((a) => {
        const link = doc.createElement("a");
        link.href = a.getAttribute("href");
        link.textContent = text(a);
        let node = link;
        if (a.classList.contains("btn-primary")) {
          node = doc.createElement("strong");
          node.append(link);
        } else if (a.classList.contains("btn-secondary")) {
          node = doc.createElement("em");
          node.append(link);
        }
        const p = doc.createElement("p");
        p.append(node);
        return p;
      });
      wrapper.replaceWith(...paragraphs);
    });
  }
  function dropDecorativeBackgrounds(root) {
    root.querySelectorAll('[style*="background-image"]').forEach((el) => {
      if (/\/layout\/section\/bg-/.test(el.style.backgroundImage)) el.style.removeProperty("background-image");
    });
  }
  var WIDGET_TEXTS = [
    "How can I help you today",
    // floating chat assistant
    "Storage Preferences",
    // Osano consent dialog
    "We use cookies and other tracking technologies"
    // Osano consent banner
  ];
  function removeAll(root, selectors) {
    selectors.forEach((sel) => {
      root.querySelectorAll(sel).forEach((el) => el.remove());
    });
  }
  function text(el) {
    return (el && el.textContent ? el.textContent : "").replace(/\s+/g, " ").trim();
  }
  function guardAgainstLateWidgets(root) {
    const doc = root.ownerDocument || root;
    const win = doc.defaultView;
    if (!win || !win.MutationObserver || win.excatLateWidgetGuard) return;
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
  function removeNonHintComments(root) {
    const doc = root.ownerDocument || root;
    const walker = doc.createTreeWalker(
      root,
      128
      /* NodeFilter.SHOW_COMMENT */
    );
    const stray = [];
    let node = walker.nextNode();
    while (node) {
      if (!/^\s*field:/.test(node.nodeValue || "")) stray.push(node);
      node = walker.nextNode();
    }
    stray.forEach((c) => c.remove());
  }
  function removeChatWidget(root) {
    const doc = root.ownerDocument || root;
    const walker = doc.createTreeWalker(
      root,
      4
      /* NodeFilter.SHOW_TEXT */
    );
    const hits = [];
    let node = walker.nextNode();
    while (node) {
      if (node.nodeValue && WIDGET_TEXTS.some((t) => node.nodeValue.includes(t))) hits.push(node);
      node = walker.nextNode();
    }
    hits.forEach((hit) => {
      let el = hit.parentElement;
      if (!el || !el.isConnected) return;
      while (el.parentElement && el.parentElement !== root && el.parentElement.tagName !== "BODY" && !el.parentElement.querySelector("#main-content, article")) {
        el = el.parentElement;
      }
      if (!el.querySelector("#main-content, article")) el.remove();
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
    const hero = root.querySelector("#main-content > article > div.view--home_page_banner .column--index-1 .p02-text h2.p02-text__headline");
    if (hero) {
      const lead = Array.from(hero.childNodes).filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join(" ").replace(/\s+/g, " ").trim();
      const firstWord = hero.querySelector(".p02-text__rotating-word:not(.p02-text__rotating-word-phantom)");
      const headline = [lead, text(firstWord)].filter(Boolean).join(" ");
      replaceWith(doc, hero, "h1", headline || text(hero));
    }
    root.querySelectorAll("#main-content > article > div.bg-nr-black.view--section_header .p02-text__description span.text-sub-large").forEach((span) => {
      const block = span.closest("p, div") || span;
      replaceWith(doc, block, "h2", text(span));
    });
    root.querySelectorAll("#main-content > article > div.bg-nr-sky .p02-text__description span.text-sub-medium").forEach((span) => {
      const block = span.closest("p, div") || span;
      replaceWith(doc, block, "h2", text(span));
    });
  }
  function moveViewAllLink(root, doc) {
    root.querySelectorAll('#main-content > article .view-content .js-vanilla-carousel a.slide[href="/resources"]').forEach((slide) => {
      const container = slide.closest(".view-content");
      const p = doc.createElement("p");
      const a = doc.createElement("a");
      a.href = slide.getAttribute("href");
      a.textContent = text(slide) || "View all";
      p.append(a);
      slide.remove();
      if (container) container.after(p);
    });
  }
  function hasAuthorableContent(el) {
    return text(el) !== "" || !!el.querySelector("img, picture, video, iframe, table, hr");
  }
  function transform(hookName, element, payload) {
    const doc = payload && payload.document || element.ownerDocument;
    if (hookName === "beforeTransform") {
      removeAll(element, CHROME_SELECTORS);
      removeAll(element, LATE_CHROME_SELECTORS);
      guardAgainstLateWidgets(element);
      removeChatWidget(element);
      removeNonHintComments(element);
      normaliseHeadings(element, doc);
      moveViewAllLink(element, doc);
      markCallsToAction(element, doc);
    }
    if (hookName === "afterTransform") {
      removeAll(element, LATE_CHROME_SELECTORS);
      removeChatWidget(element);
      removeNonHintComments(element);
      dropDecorativeBackgrounds(element);
      removeAll(element, [".section-divider", ".bottom-arrows", "button.arrow"]);
      element.querySelectorAll("#main-content > div.section, #main-content > article > div.r01-layout, div.hidden").forEach((el) => {
        if (!hasAuthorableContent(el)) el.remove();
      });
      element.querySelectorAll("a").forEach((a) => {
        if (a.querySelector(".button-container")) a.textContent = text(a);
      });
      element.querySelectorAll(".p02-text__eyebrow, .p30-fig-header__title").forEach((el) => {
        const label = text(el);
        if (label) replaceWith(doc, el, "p", label);
        else el.remove();
      });
      element.querySelectorAll("[data-once]").forEach((el) => el.removeAttribute("data-once"));
      if (element.hasAttribute && element.hasAttribute("data-once")) element.removeAttribute("data-once");
    }
  }

  // tools/importer/transformers/newrelic-sections.js
  var MARKER = "data-excat-section-id";
  function resolve(root, selectors) {
    const list = Array.isArray(selectors) ? selectors : [selectors];
    for (let i = 0; i < list.length; i += 1) {
      try {
        const el = root.querySelector(list[i]);
        if (el) return el;
      } catch (e) {
      }
    }
    return null;
  }
  function isBlockInstance(el, template) {
    const blocks = template && template.blocks || [];
    return blocks.some((b) => (b.instances || []).some((sel) => {
      try {
        return el.matches(sel);
      } catch (e) {
        return false;
      }
    }));
  }
  function makeHr(doc, id) {
    const hr = doc.createElement("hr");
    hr.setAttribute(MARKER, id);
    return hr;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && template.sections || [];
    if (sections.length < 2) return;
    const doc = payload && payload.document || element.ownerDocument;
    if (hookName === "beforeTransform") {
      const els = sections.map((s) => resolve(element, s.selector));
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = els[i];
        if (!el) continue;
        if (i === 0) {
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
    if (hookName === "afterTransform") {
      const findHr = (id) => element.querySelector(`hr[${MARKER}="${id}"]`);
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (!section.style) continue;
        const meta = WebImporter.Blocks.createBlock(doc, {
          name: "Section Metadata",
          cells: { style: section.style }
        });
        const next = sections[i + 1] ? findHr(sections[i + 1].id) : null;
        if (next) {
          next.before(meta);
          continue;
        }
        const el = resolve(element, section.selector);
        if (el) {
          el.append(meta);
        } else {
          const own = findHr(section.id);
          const container = own && own.parentElement || element.querySelector("#main-content > article") || element;
          container.append(meta);
        }
      }
      const firstHr = findHr(sections[0].id);
      if (firstHr) firstHr.remove();
      element.querySelectorAll(`[${MARKER}]`).forEach((el) => el.removeAttribute(MARKER));
    }
  }

  // tools/importer/import-home.js
  var PAGE_TEMPLATE = {
    "name": "home",
    "urls": [
      "https://newrelic.com/"
    ],
    "representativeUrl": "https://newrelic.com/",
    "description": "New Relic homepage",
    "blocks": [
      {
        "name": "carousel-showcase",
        "instances": [
          "#main-content > article > div.view--home_page_banner .paragraph--type--p09-carousel",
          ".paragraph--type--p09-carousel"
        ]
      },
      {
        "name": "cards-logo-marquee",
        "instances": [
          "#main-content > article > div.bg-nr-midnight:nth-child(2) .js-p06-logo-carousel",
          ".p06-v2-logo-pool .js-p06-logo-carousel"
        ]
      },
      {
        "name": "tabs-product-video",
        "instances": [
          "#main-content > article > div.r22-tabbed-content .js-drawers",
          ".r22-tabbed-content .js-drawers"
        ]
      },
      {
        "name": "tabs-image-toggle",
        "instances": [
          "#main-content > article > div.section--bg-graph-paper-dark-full .p28-image-comparison",
          ".p28-image-comparison"
        ]
      },
      {
        "name": "cards-feature",
        "instances": [
          "#main-content > article > div.bg-nr-midnight:nth-child(12) .row--columns-3",
          ".r01-layout > .row--columns-3"
        ]
      },
      {
        "name": "cards-resource",
        "instances": [
          "#main-content > article > div:nth-child(13) .view-content > .js-vanilla-carousel",
          ".view-content > .js-vanilla-carousel"
        ]
      },
      {
        "name": "hero-cta-banner",
        "instances": [
          "#main-content > article > div.section--bg-image"
        ]
      },
      {
        "name": "cards-ticker",
        "instances": [
          "#main-content > article > div:nth-child(15) .p29-text-carousel",
          ".p29-text-carousel"
        ]
      }
    ],
    "urlPattern": "/",
    "sections": [
      {
        "id": "s1",
        "name": "Hero: headline with product carousel",
        "selector": [
          "#main-content > article > div.view--home_page_banner"
        ],
        "style": "split",
        "blocks": [
          "carousel-showcase"
        ],
        "defaultContent": [
          "#main-content > article > div.view--home_page_banner .column--index-1 .p02-text"
        ]
      },
      {
        "id": "s2",
        "name": "Trusted by customer logos",
        "selector": [
          "#main-content > article > div.bg-nr-midnight:nth-child(2)"
        ],
        "style": "dark, split",
        "blocks": [
          "cards-logo-marquee"
        ],
        "defaultContent": [
          "#main-content > article > div.bg-nr-midnight:nth-child(2) .p06-v2-logo-pool__caption"
        ]
      },
      {
        "id": "s3",
        "name": "Platform toolkit intro",
        "selector": [
          "#main-content > article > div.bg-nr-black.view--section_header"
        ],
        "style": "dark",
        "blocks": [],
        "defaultContent": [
          "#main-content > article > div.bg-nr-black.view--section_header .p02-text"
        ]
      },
      {
        "id": "s4",
        "name": "Product tabs with video",
        "selector": [
          "#main-content > article > div.r22-tabbed-content"
        ],
        "style": "black",
        "blocks": [
          "tabs-product-video"
        ],
        "defaultContent": []
      },
      {
        "id": "s5",
        "name": "IDC MarketScape banner",
        "selector": [
          "#main-content > article > div.bg-nr-sky"
        ],
        "style": "light-blue",
        "blocks": [],
        "defaultContent": [
          "#main-content > article > div.bg-nr-sky .p02-text"
        ]
      },
      {
        "id": "s6",
        "name": "AI observability intro",
        "selector": [
          "#main-content > article > div.section-wrapper.bg-nr-black"
        ],
        "style": "dark",
        "blocks": [],
        "defaultContent": [
          "#main-content > article > div.section-wrapper.bg-nr-black .p02-text"
        ]
      },
      {
        "id": "s7",
        "name": "With New Relic vs Other Tools image toggle",
        "selector": [
          "#main-content > article > div.section--bg-graph-paper-dark-full"
        ],
        "style": null,
        "blocks": [
          "tabs-image-toggle"
        ],
        "defaultContent": []
      },
      {
        "id": "s8",
        "name": "AI benefits",
        "selector": [
          "#main-content > article > div.bg-nr-midnight:nth-child(12)"
        ],
        "style": "dark",
        "blocks": [
          "cards-feature"
        ],
        "defaultContent": []
      },
      {
        "id": "s9",
        "name": "Observability resources",
        "selector": [
          "#main-content > article > div:nth-child(13)"
        ],
        "style": null,
        "blocks": [
          "cards-resource"
        ],
        "defaultContent": [
          "#main-content > article > div:nth-child(13) .p02-text",
          '#main-content > article > div:nth-child(13) .js-vanilla-carousel a.slide[href="/resources"]'
        ]
      },
      {
        "id": "s10",
        "name": "More ship, less wreck CTA",
        "selector": [
          "#main-content > article > div.section--bg-image"
        ],
        "style": null,
        "blocks": [
          "hero-cta-banner"
        ],
        "defaultContent": []
      },
      {
        "id": "s11",
        "name": "Capabilities ticker",
        "selector": [
          "#main-content > article > div:nth-child(15)"
        ],
        "style": null,
        "blocks": [
          "cards-ticker"
        ],
        "defaultContent": []
      }
    ]
  };
  var parsers = {
    "carousel-showcase": parse,
    "cards-logo-marquee": parse2,
    "tabs-product-video": parse3,
    "tabs-image-toggle": parse4,
    "cards-feature": parse5,
    "cards-resource": parse6,
    "hero-cta-banner": parse7,
    "cards-ticker": parse8
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
      matches.forEach((element) => {
        if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
        pageBlocks.push({ name: blockDef.name, selector, element });
      });
    };
    template.blocks.forEach((blockDef) => {
      const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
      (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
    });
    template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
    return pageBlocks;
  }
  function markPageTargets(payload) {
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_home_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      WebImporter.rules.createMetadata(main, document);
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_home_exports);
})();
