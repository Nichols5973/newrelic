import { createOptimizedPicture } from '../../scripts/aem.js';

/* Wistia player options matching the source: muted, looping, chrome-less, cropped to fill. */
const WISTIA_PARAMS = 'autoPlay=true&muted=true&silentAutoPlay=allow&endVideoBehavior=loop'
  + '&playbar=false&playButton=false&smallPlayButton=false&volumeControl=false'
  + '&settingsControl=false&fullscreenButton=false&controlsVisibleOnLoad=false&fitStrategy=cover';

const ARROW_ICON = '<svg viewBox="0 0 72 72" width="64" height="64" aria-hidden="true" focusable="false">'
  + '<circle cx="36" cy="36" r="36" fill="currentColor"/>'
  + '<path d="M47 35.625 38.5 41.625V36.625H27V34.625H38.5V29.625Z" fill="var(--nr-midnight)"/></svg>';

const PROGRESS_RING = '<svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true" focusable="false">'
  + '<circle class="tabs-product-video-progress-track" cx="18" cy="18" r="16" pathLength="100"/>'
  + '<circle class="tabs-product-video-progress-bar" cx="18" cy="18" r="16" pathLength="100"/></svg>';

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
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '1200' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}

function getWistiaId(url) {
  if (!/(^|\.)wistia\.(net|com)$/.test(url.hostname)) return null;
  return url.pathname.match(/\/(?:embed\/iframe|medias|embed\/medias)\/([a-z0-9]+)/i)?.[1] || null;
}

/* Resolve a video link to an embeddable URL; returns null for non-video links. */
function getEmbedUrl(href) {
  let url;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return null;
  }
  const host = url.hostname;
  if (/(^|\.)wistia\.(net|com)$/.test(host)) {
    const id = getWistiaId(url);
    return id ? `https://fast.wistia.net/embed/iframe/${id}?${WISTIA_PARAMS}` : null;
  }
  if (/(^|\.)youtube\.com$/.test(host)) {
    const id = url.searchParams.get('v') || url.pathname.match(/\/embed\/([\w-]+)/)?.[1];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host === 'youtu.be') return `https://www.youtube.com/embed${url.pathname}`;
  if (/(^|\.)vimeo\.com$/.test(host)) {
    const id = url.pathname.match(/(\d+)/)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  if (/\.mp4$/i.test(url.pathname)) return url.href;
  return null;
}

function buildVideo(link, title) {
  const embed = getEmbedUrl(link.href);
  if (!embed) return null;
  const wrapper = document.createElement('div');
  wrapper.className = 'tabs-product-video-player';
  if (/\.mp4$/i.test(embed)) {
    const video = document.createElement('video');
    video.src = embed;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'none';
    wrapper.append(video);
  } else {
    const iframe = document.createElement('iframe');
    // inactive panels stay laid out (equal heights), so their players load only when shown
    iframe.dataset.src = embed;
    iframe.title = title || 'Video';
    iframe.loading = 'lazy';
    iframe.allow = 'autoplay; fullscreen; picture-in-picture';
    iframe.setAttribute('allowfullscreen', '');
    wrapper.append(iframe);
  }
  return wrapper;
}

/* Time the panel's progress ring to the Wistia video length (falls back to the CSS default). */
async function setDuration(panel, href) {
  let id;
  try {
    id = getWistiaId(new URL(href, window.location.href));
  } catch {
    return;
  }
  if (!id) return;
  try {
    const resp = await fetch(`https://fast.wistia.com/embed/medias/${id}.json`);
    if (!resp.ok) return;
    const duration = Number((await resp.json())?.media?.duration);
    if (duration > 0) panel.style.setProperty('--tabs-product-video-duration', `${duration}s`);
  } catch {
    // keep the default duration
  }
}

/* "Lead sentence. Rest of the copy." -> the lead sentence gets its own emphasis hook. */
function decorateLead(p) {
  if (p.children.length) return;
  const match = p.textContent.trim().match(/^(.+?[.!?])\s+(\S[\s\S]*)$/);
  if (!match) return;
  const lead = document.createElement('strong');
  lead.className = 'tabs-product-video-lead';
  const [, leadText, rest] = match;
  lead.textContent = leadText;
  p.textContent = ` ${rest}`;
  p.prepend(lead);
}

/* Split a panel into a media column (video or image) and a details column. */
function decoratePanel(panel, label) {
  const media = document.createElement('div');
  media.className = 'tabs-product-video-media';
  const details = document.createElement('div');
  details.className = 'tabs-product-video-details';

  // keep the authored cells (and their UE instrumentation) inside the details column
  [...panel.children].forEach((cell) => details.append(cell));

  // first video link becomes the player
  const videoLink = [...details.querySelectorAll('a')].find((a) => getEmbedUrl(a.href));
  if (videoLink) {
    const player = buildVideo(videoLink, label);
    const para = videoLink.closest('p');
    const linkOnly = para && details.contains(para)
      && para.textContent.trim() === videoLink.textContent.trim();
    const holder = linkOnly ? para : videoLink;
    media.append(player);
    holder.remove();
    setDuration(panel, videoLink.href);
  } else {
    // fall back to the first picture as the media
    const picture = details.querySelector('picture');
    if (picture) {
      const para = picture.closest('p');
      const pictureOnly = para && para.children.length === 1 && !para.textContent.trim();
      const holder = pictureOnly ? para : picture;
      media.append(holder);
    }
  }

  details.querySelectorAll('ul').forEach((list) => list.classList.add('tabs-product-video-tags'));
  details.querySelectorAll('p:empty').forEach((p) => p.remove());

  details.querySelectorAll('p').forEach((p) => {
    const links = p.querySelectorAll('a');
    if (links.length === 1 && p.textContent.trim() === links[0].textContent.trim()) {
      // a link on its own line is the panel CTA (outlined button on the card)
      p.classList.add('button-wrapper');
      if (!links[0].classList.contains('button')) links[0].classList.add('button', 'secondary');
    } else {
      decorateLead(p);
    }
  });

  const progress = document.createElement('div');
  progress.className = 'tabs-product-video-progress';
  progress.innerHTML = PROGRESS_RING;
  details.append(progress);

  if (media.children.length) panel.append(media);
  panel.append(details);
}

function createArrow(className, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  return button;
}

let tabBlockCnt = 0;

export default function decorate(block) {
  tabBlockCnt += 1;
  const tablist = document.createElement('div');
  tablist.className = 'tabs-product-video-list';
  tablist.setAttribute('role', 'tablist');
  tablist.id = `tabs-product-video-${tabBlockCnt}`;

  const rows = [...block.children].filter((row) => row.textContent.trim()
    || row.querySelector('picture, img'));

  const panels = [];
  const tabs = [];
  // below 900px the products are a swipe carousel (all cards in one scroll track, like the source)
  const desktop = window.matchMedia('(width >= 900px)');
  const track = document.createElement('div');
  track.className = 'tabs-product-video-track';
  let active = 0;

  const updateScrollArrows = () => {
    const max = tablist.scrollWidth - tablist.clientWidth;
    block.classList.toggle('is-scroll-start', tablist.scrollLeft <= 1);
    block.classList.toggle('is-scroll-end', tablist.scrollLeft >= max - 1);
  };

  const loadPlayer = (panel) => {
    const iframe = panel.querySelector('iframe[data-src]');
    if (iframe) {
      iframe.src = iframe.dataset.src;
      iframe.removeAttribute('data-src');
    }
    panel.querySelector('video')?.play().catch(() => {});
  };

  const activate = (index, { focus = false, scroll = true } = {}) => {
    const i = (index + panels.length) % panels.length;
    active = i;
    const carousel = !desktop.matches;
    panels.forEach((p, n) => {
      // in the swipe carousel every card stays visible, so none is hidden from assistive tech
      p.setAttribute('aria-hidden', carousel ? false : n !== i);
      if (n !== i) p.querySelector('video')?.pause();
    });
    loadPlayer(panels[i]);
    if (carousel) {
      // the next card peeks into view, so its player loads too
      if (panels[i + 1]) loadPlayer(panels[i + 1]);
      if (scroll) {
        track.scrollTo({ left: panels[i].offsetLeft - panels[0].offsetLeft, behavior: 'smooth' });
      }
    }
    tabs.forEach((btn, n) => {
      btn.setAttribute('aria-selected', n === i);
      btn.tabIndex = n === i ? 0 : -1;
    });
    const tab = tabs[i];
    // scroll the tab strip only (never the page) so the active tab is visible
    const left = tab.offsetLeft - (tablist.clientWidth - tab.offsetWidth) / 2;
    tablist.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    if (focus) tab.focus({ preventScroll: true });
  };
  const current = () => active;

  rows.forEach((row, i) => {
    const id = `tabpanel-${tabBlockCnt}-tab-${i + 1}`;
    const cells = [...row.children];
    // first cell is the label; a single-cell row gets a generated label
    const labelCell = cells.length > 1 ? cells[0] : null;
    const label = labelCell?.textContent.trim() || `Tab ${i + 1}`;
    if (labelCell) {
      moveInstrumentation(labelCell, null);
      labelCell.remove();
    }

    row.className = 'tabs-product-video-panel';
    row.id = id;
    row.setAttribute('role', 'tabpanel');
    row.setAttribute('aria-labelledby', `tab-${id}`);
    row.setAttribute('aria-hidden', i !== 0);
    decoratePanel(row, label);
    panels.push(row);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tabs-product-video-tab';
    button.id = `tab-${id}`;
    button.textContent = label;
    button.tabIndex = i === 0 ? 0 : -1;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', id);
    button.setAttribute('aria-selected', i === 0);
    tabs.push(button);
    tablist.append(button);
  });

  if (!panels.length) return;

  optimizePictures(block);

  // tab strip with scroll arrows
  const nav = document.createElement('div');
  nav.className = 'tabs-product-video-nav';
  const scrollPrev = createArrow('tabs-product-video-arrow tabs-product-video-arrow-prev', 'Scroll tabs left');
  const scrollNext = createArrow('tabs-product-video-arrow tabs-product-video-arrow-next', 'Scroll tabs right');
  nav.append(scrollPrev, tablist, scrollNext);

  // panels with previous/next product arrows
  const stage = document.createElement('div');
  stage.className = 'tabs-product-video-panels';
  const controls = document.createElement('div');
  controls.className = 'tabs-product-video-controls';
  const prev = createArrow('tabs-product-video-control tabs-product-video-control-prev', 'Previous product');
  const next = createArrow('tabs-product-video-control tabs-product-video-control-next', 'Next product');
  prev.innerHTML = ARROW_ICON;
  next.innerHTML = ARROW_ICON;
  controls.append(prev, next);
  track.append(...panels);
  stage.append(track, controls);

  block.replaceChildren(nav, stage);
  block.classList.add('is-autoplay');
  activate(0, { scroll: false });

  tablist.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) activate(tabs.indexOf(tab));
  });
  tablist.addEventListener('keydown', (e) => {
    const keys = { ArrowLeft: -1, ArrowRight: 1 };
    if (e.key in keys) {
      e.preventDefault();
      activate(current() + keys[e.key], { focus: true });
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      activate(e.key === 'Home' ? 0 : panels.length - 1, { focus: true });
    }
  });
  tablist.addEventListener('scroll', updateScrollArrows, { passive: true });
  scrollPrev.addEventListener('click', () => tablist.scrollBy({ left: -tablist.clientWidth * 0.6, behavior: 'smooth' }));
  scrollNext.addEventListener('click', () => tablist.scrollBy({ left: tablist.clientWidth * 0.6, behavior: 'smooth' }));
  prev.addEventListener('click', () => activate(current() - 1));
  next.addEventListener('click', () => activate(current() + 1));

  // carousel: a swipe makes the card snapped to the start the current one
  let swipeTimer;
  track.addEventListener('scroll', () => {
    if (desktop.matches) return;
    clearTimeout(swipeTimer);
    swipeTimer = setTimeout(() => {
      const start = panels[0].offsetLeft;
      const offsets = panels.map((p) => Math.abs(p.offsetLeft - start - track.scrollLeft));
      const nearest = offsets.indexOf(Math.min(...offsets));
      if (nearest !== active) activate(nearest, { scroll: false });
    }, 100);
  }, { passive: true });
  desktop.addEventListener('change', () => activate(active));

  // autoplay: the progress ring animation advances to the next product when it completes
  block.addEventListener('animationend', (e) => {
    if (e.target.classList.contains('tabs-product-video-progress-bar')) activate(current() + 1);
  });
  // pause the ring while the block is off screen
  new IntersectionObserver(([entry]) => {
    block.classList.toggle('is-paused', !entry.isIntersecting);
  }).observe(block);

  new ResizeObserver(updateScrollArrows).observe(tablist);
  updateScrollArrows();
}
