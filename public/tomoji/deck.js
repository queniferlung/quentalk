const stage = document.querySelector('#stage');
const slides = [...stage.querySelectorAll('.slide')];
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const position = document.querySelector('#position');
const progress = document.querySelector('#slide-progress');
const fullscreen = document.querySelector('#fullscreen');
const lastIndex = slides.length - 1;
const firstPost = slides.findIndex(slide => slide.id === 'post-1');
const partTwo = slides.findIndex(slide => slide.id === 'founder-interview');
const phone = matchMedia('(max-width: 750px), (max-width: 950px) and (pointer: coarse)');
let current = -1;
let scrollFrame = 0;

function slideFromURL() {
  const id = location.hash.slice(1);
  const exact = slides.findIndex(slide => slide.id === id);
  if (exact >= 0) return exact;
  const legacy = Number(new URLSearchParams(location.search).get('slide'));
  
  return 0;
}

function nextLabel(index) {
  if (index === 0) return 'Start';
  if (index === lastIndex) return 'Back to overview';
  return 'Next';
}

function updatePosition(index) {
  current = index;
  previous.disabled = index === 0;
  next.textContent = index === lastIndex ? '↺  ' + nextLabel(index) : nextLabel(index) + '  →';
  position.textContent = String(index + 1).padStart(2, '0') + ' / ' + slides.length;
  progress.setAttribute('aria-valuenow', index + 1);
  progress.style.setProperty('--progress', (index + 1) / slides.length);
}

function slideURL(index) {
  const url = new URL(location.href);
  url.searchParams.delete('slide');
  url.hash = slides[index].id;
  return url;
}

function showSlide(index, {focus = true, save = false} = {}) {
  if (index < 0 || index > lastIndex) return;
  const slide = slides[index];
  if (phone.matches) {
    stage.scrollTop += slide.getBoundingClientRect().top - stage.getBoundingClientRect().top;
  } else {
    if (index === current) return;
    if (current >= 0) {
      slides[current].hidden = true;
      slides[current].classList.remove('entering');
    }
    stage.style.setProperty('--slide-offset', index < current ? '-16px' : '16px');
    slide.hidden = false;
    slide.classList.add('entering');
    stage.scrollTop = 0;
  }

  updatePosition(index);
  if (save && location.href !== slideURL(index).href) history.pushState(null, '', slideURL(index));
  if (focus) slide.querySelector('h1, h2').focus({preventScroll: true});
}

function advance() {
  showSlide(current === lastIndex ? 0 : current + 1, {save: true});
}

for (const slide of slides) {
  slide.setAttribute('aria-roledescription', 'slide');
  slide.querySelector('h1, h2').tabIndex = -1;
}
progress.setAttribute('aria-valuemin', 0);
progress.setAttribute('aria-valuemax', slides.length);
progress.hidden = false;
position.hidden = false;
document.body.classList.add('deck-ready');
document.querySelector('.deck-controls').hidden = false;
function setDeckMode() {
  const index = current < 0 ? slideFromURL() : current;
  document.body.classList.toggle('deck-swiping', phone.matches);
  fullscreen.hidden = phone.matches;
  for (const slide of slides) {
    slide.hidden = !phone.matches;
    slide.classList.remove('entering');
  }
  current = -1;
  showSlide(index, {focus: false});
}

setDeckMode();
phone.addEventListener('change', setDeckMode);

stage.addEventListener('scroll', () => {
  if (!phone.matches || scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    if (!phone.matches) return;
    const readingLine = stage.getBoundingClientRect().top + stage.clientHeight * 0.35;
    const index = slides.findLastIndex(slide => slide.getBoundingClientRect().top <= readingLine);
    if (index < 0 || index === current) return;
    updatePosition(index);
    history.replaceState(null, '', slideURL(index));
  });
}, {passive: true});

previous.addEventListener('click', () => showSlide(current - 1, {save: true}));
next.addEventListener('click', advance);

for (const link of document.querySelectorAll('.deck a[href^="#"]')) {
  const index = slides.findIndex(slide => link.hash === '#' + slide.id);
  if (index < 0) continue;
  link.addEventListener('click', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    showSlide(index, {save: true});
  });
}
window.addEventListener('popstate', () => showSlide(slideFromURL()));
window.addEventListener('hashchange', () => showSlide(slideFromURL()));

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      document.getSelection()?.toString() ||
      event.target.closest('button, a, input, textarea, select, [contenteditable]')) return;

  switch (event.key) {
    case 'ArrowRight':
      event.preventDefault();
      showSlide(current + 1, {save: true});
      break;
    case 'ArrowLeft':
      event.preventDefault();
      showSlide(current - 1, {save: true});
      break;
    case 'Home':
      event.preventDefault();
      showSlide(0, {save: true});
      break;
    case 'End':
      event.preventDefault();
      showSlide(lastIndex, {save: true});
      break;
    case ' ':
      if (current < lastIndex && stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 2) {
        event.preventDefault();
        showSlide(current + 1, {save: true});
      }
      break;
  }
});

function setPresentation(active) {
  document.body.classList.toggle('presenting', active);
  const label = active ? 'Exit presentation mode' : 'Enter presentation mode';
  fullscreen.setAttribute('aria-label', label);
  fullscreen.title = label;
}

fullscreen.addEventListener('click', async () => {
  const active = !document.body.classList.contains('presenting');
  setPresentation(active);
  try {
    if (active && document.fullscreenEnabled) await document.documentElement.requestFullscreen();
    if (!active && document.fullscreenElement) await document.exitFullscreen();
  } catch {
    // Embedded browsers can block native full screen. The in-tab layout still works.
  }
});
document.addEventListener('fullscreenchange', () => setPresentation(!!document.fullscreenElement));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.fullscreenElement) setPresentation(false);
});
