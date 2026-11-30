import { createOptimizedPicture } from '../../scripts/aem.js';

/* Move Universal Editor instrumentation from one element to another. */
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

function updateActiveSlide(block, slideIndex) {
  block.dataset.activeSlide = slideIndex;
  block.querySelectorAll('.carousel-showcase-slide').forEach((slide, idx) => {
    const active = idx === slideIndex;
    slide.setAttribute('aria-hidden', !active);
    slide.classList.toggle('is-active', active);
    slide.querySelectorAll('a').forEach((link) => {
      if (active) link.removeAttribute('tabindex');
      else link.setAttribute('tabindex', '-1');
    });
  });
  block.querySelectorAll('.carousel-showcase-indicator button').forEach((btn, idx) => {
    if (idx === slideIndex) btn.setAttribute('disabled', 'true');
    else btn.removeAttribute('disabled');
  });
}

function showSlide(block, slideIndex, behavior = 'smooth') {
  const slides = block.querySelectorAll('.carousel-showcase-slide');
  if (!slides.length) return;
  let index = slideIndex;
  if (index < 0) index = slides.length - 1;
  if (index >= slides.length) index = 0;
  const track = block.querySelector('.carousel-showcase-slides');
  // The track flows right-to-left (row-reverse), so offsetLeft is not a scroll position.
  // Centre the target slide from rendered boxes; the browser clamps at either end.
  const trackBox = track.getBoundingClientRect();
  const slideBox = slides[index].getBoundingClientRect();
  const delta = (slideBox.left + slideBox.width / 2) - (trackBox.left + trackBox.width / 2);
  track.scrollTo({ top: 0, left: track.scrollLeft + delta, behavior });
  updateActiveSlide(block, index);
}

const AUTOPLAY_DELAY = 5000;

function startAutoplay(block) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let timer;
  let hovered = false;
  let focused = false;
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };
  const start = () => {
    stop();
    if (hovered || focused || document.hidden) return;
    timer = setInterval(() => {
      showSlide(block, parseInt(block.dataset.activeSlide || '0', 10) + 1);
    }, AUTOPLAY_DELAY);
  };
  block.addEventListener('mouseenter', () => { hovered = true; stop(); });
  block.addEventListener('mouseleave', () => { hovered = false; start(); });
  block.addEventListener('focusin', () => { focused = true; stop(); });
  block.addEventListener('focusout', (e) => {
    if (block.contains(e.relatedTarget)) return;
    focused = false;
    start();
  });
  document.addEventListener('visibilitychange', start);
  start();
  return start;
}

function bindEvents(block) {
  let restartAutoplay = () => {};
  const go = (index) => {
    showSlide(block, index);
    restartAutoplay();
  };
  block.querySelectorAll('.carousel-showcase-indicator button').forEach((button, idx) => {
    button.addEventListener('click', () => go(idx));
  });
  block.querySelector('.carousel-showcase-prev')?.addEventListener('click', () => {
    go(parseInt(block.dataset.activeSlide || '0', 10) - 1);
  });
  block.querySelector('.carousel-showcase-next')?.addEventListener('click', () => {
    go(parseInt(block.dataset.activeSlide || '0', 10) + 1);
  });
  restartAutoplay = startAutoplay(block);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        updateActiveSlide(block, parseInt(entry.target.dataset.slideIndex, 10));
      }
    });
  }, { root: block.querySelector('.carousel-showcase-slides'), threshold: 0.6 });
  block.querySelectorAll('.carousel-showcase-slide').forEach((slide) => observer.observe(slide));
}

function createSlide(row, slideIndex, carouselId) {
  const slide = document.createElement('li');
  slide.dataset.slideIndex = slideIndex;
  slide.id = `carousel-showcase-${carouselId}-slide-${slideIndex}`;
  slide.className = 'carousel-showcase-slide';
  moveInstrumentation(row, slide);

  // Classify cells by content rather than position: authors may omit the image or add cells.
  const cells = [...row.children];
  const imageCell = cells.find((cell) => cell.querySelector('picture, img')
    && !cell.textContent.trim());
  const contentCells = cells.filter((cell) => cell !== imageCell && (cell.textContent.trim()
    || cell.querySelector('picture, img')));

  if (imageCell) {
    imageCell.className = 'carousel-showcase-slide-image';
    slide.append(imageCell);
  }
  if (contentCells.length) {
    const content = contentCells[0];
    content.className = 'carousel-showcase-slide-content';
    contentCells.slice(1).forEach((extra) => {
      while (extra.firstChild) content.append(extra.firstChild);
    });
    slide.append(content);
  }

  const heading = slide.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) {
    if (!heading.id) heading.id = `${slide.id}-title`;
    slide.setAttribute('aria-labelledby', heading.id);
  }
  return slide;
}

let carouselId = 0;

export default function decorate(block) {
  carouselId += 1;
  block.id = `carousel-showcase-${carouselId}`;
  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'Carousel');

  const rows = [...block.children].filter((row) => row.textContent.trim()
    || row.querySelector('picture, img'));

  const container = document.createElement('div');
  container.className = 'carousel-showcase-slides-container';
  const track = document.createElement('ul');
  track.className = 'carousel-showcase-slides';
  container.append(track);

  const indicators = document.createElement('ol');
  indicators.className = 'carousel-showcase-indicators';

  rows.forEach((row, idx) => {
    track.append(createSlide(row, idx, carouselId));
    const indicator = document.createElement('li');
    indicator.className = 'carousel-showcase-indicator';
    indicator.innerHTML = `<button type="button" aria-label="Show slide ${idx + 1} of ${rows.length}"></button>`;
    indicators.append(indicator);
  });

  optimizePictures(track);
  block.replaceChildren(container);

  if (rows.length > 1) {
    const controls = document.createElement('div');
    controls.className = 'carousel-showcase-controls';
    // Slides flow right-to-left, so "next" is the left-pointing arrow and comes first.
    controls.innerHTML = `
      <button type="button" class="carousel-showcase-next" aria-label="Next slide"></button>
      <button type="button" class="carousel-showcase-prev" aria-label="Previous slide"></button>
    `;
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Carousel slide controls');
    nav.append(indicators);
    controls.append(nav);
    block.append(controls);
    bindEvents(block);
  }
  updateActiveSlide(block, 0);
}
