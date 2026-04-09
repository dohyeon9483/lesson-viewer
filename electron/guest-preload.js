const { ipcRenderer } = require('electron');

function getSlideState() {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const activeIndex = slides.findIndex((slide) => slide.classList.contains('active'));
  const total = slides.length;

  return {
    currentSlide: activeIndex >= 0 ? activeIndex + 1 : total > 0 ? 1 : 0,
    totalSlides: total
  };
}

function emitSlideState() {
  ipcRenderer.sendToHost('slide-state', getSlideState());
}

window.addEventListener('DOMContentLoaded', () => {
  const observer = new MutationObserver(() => emitSlideState());
  observer.observe(document.documentElement, {
    attributes: true,
    childList: true,
    subtree: true,
    attributeFilter: ['class']
  });

  window.addEventListener('keydown', () => {
    window.setTimeout(emitSlideState, 0);
  });

  document.addEventListener('click', () => {
    window.setTimeout(emitSlideState, 0);
  });

  emitSlideState();
});
