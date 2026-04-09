const state = {
  currentFile: null,
  currentSlide: 0,
  totalSlides: 0,
  recentFiles: [],
  alwaysOnTop: true,
  isFullscreen: false
};

const emptyStateEl = document.getElementById('emptyState');
const deckViewEl = document.getElementById('deckView');
const slideCounterEl = document.getElementById('slideCounter');
const fileLabelEl = document.getElementById('fileLabel');
const pinToggleEl = document.getElementById('pinToggle');
const fullscreenButtonEl = document.getElementById('fullscreenButton');
const infoPanelEl = document.getElementById('infoPanel');
const infoToggleEl = document.getElementById('infoToggle');
const moveToggleEl = document.getElementById('moveToggle');
const minimizeToggleEl = document.getElementById('minimizeToggle');
const closeToggleEl = document.getElementById('closeToggle');
const pointerToolButtonEl = document.getElementById('pointerToolButton');
const clearInkButtonEl = document.getElementById('clearInkButton');
const annotationCanvasEl = document.getElementById('annotationCanvas');
const pointerHighlightEl = document.getElementById('pointerHighlight');
const viewerShellEl = document.querySelector('.viewer-shell');
const swatchEls = Array.from(document.querySelectorAll('.swatch'));

const BASE_STAGE_WIDTH = 1600;
const BASE_STAGE_HEIGHT = 900;

const overlayState = {
  info: true
};

const presenterToolsState = {
  toolEnabled: false,
  isDrawing: false,
  color: '#fb923c'
};

const TOOL_COLORS = ['#fb923c', '#38bdf8', '#22c55e', '#f43f5e'];

let annotationContext = null;
let isAltDraggingWindow = false;

function getRememberedSlide(initialState, filePath) {
  return initialState?.lastSlideByFile?.[filePath] || 1;
}

function toFileUrl(filePath) {
  return `file:///${filePath.replace(/\\/g, '/')}`;
}

function basename(filePath) {
  if (!filePath) {
    return 'No lesson loaded';
  }
  return filePath.split(/[/\\]/).pop();
}

function renderTopState() {
  document.title = state.currentFile ? `${basename(state.currentFile)} - Lesson Viewer` : 'Lesson Viewer';
  fileLabelEl.textContent = basename(state.currentFile);
  slideCounterEl.textContent = `${state.currentSlide} / ${state.totalSlides}`;
  pinToggleEl.textContent = 'Always On Top';
  pinToggleEl.classList.toggle('active', state.alwaysOnTop);
  fullscreenButtonEl.classList.toggle('active', state.isFullscreen);
}

function renderOverlayState() {
  infoPanelEl.classList.toggle('hidden', !overlayState.info);
  infoToggleEl.classList.toggle('active', overlayState.info);
}

function renderPresenterToolState() {
  pointerToolButtonEl.classList.toggle('active', presenterToolsState.toolEnabled);
  annotationCanvasEl.classList.toggle('tool-enabled', presenterToolsState.toolEnabled);
  pointerHighlightEl.classList.toggle('visible', presenterToolsState.toolEnabled);
  pointerHighlightEl.style.background = `radial-gradient(circle, ${hexToRgba(presenterToolsState.color, 0.28)} 0%, ${hexToRgba(presenterToolsState.color, 0.18)} 32%, ${hexToRgba(presenterToolsState.color, 0.04)} 62%, ${hexToRgba(presenterToolsState.color, 0)} 74%)`;
  pointerHighlightEl.style.borderColor = hexToRgba(presenterToolsState.color, 0.55);
  pointerHighlightEl.style.boxShadow = `0 0 36px ${hexToRgba(presenterToolsState.color, 0.22)}`;
}

function renderColorState() {
  for (const swatch of swatchEls) {
    swatch.classList.toggle('active', swatch.dataset.color === presenterToolsState.color);
  }
}

function hexToRgba(hex, alpha) {
  const value = hex.replace('#', '');
  const normalized = value.length === 3 ? value.split('').map((char) => char + char).join('') : value;
  const int = Number.parseInt(normalized, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function resizeAnnotationCanvas() {
  const previousCanvas = document.createElement('canvas');
  const previousCssWidth = annotationCanvasEl.clientWidth;
  const previousCssHeight = annotationCanvasEl.clientHeight;
  let hasPreviousInk = false;

  if (annotationCanvasEl.width > 0 && annotationCanvasEl.height > 0) {
    previousCanvas.width = annotationCanvasEl.width;
    previousCanvas.height = annotationCanvasEl.height;
    const previousContext = previousCanvas.getContext('2d');
    previousContext.drawImage(annotationCanvasEl, 0, 0);
    hasPreviousInk = true;
  }

  const rect = viewerShellEl.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  annotationCanvasEl.width = Math.max(1, Math.floor(rect.width * ratio));
  annotationCanvasEl.height = Math.max(1, Math.floor(rect.height * ratio));
  annotationCanvasEl.style.width = `${rect.width}px`;
  annotationCanvasEl.style.height = `${rect.height}px`;
  annotationContext = annotationCanvasEl.getContext('2d');
  annotationContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  annotationContext.lineCap = 'round';
  annotationContext.lineJoin = 'round';
  annotationContext.strokeStyle = presenterToolsState.color;
  annotationContext.lineWidth = 4;

  if (hasPreviousInk && previousCssWidth > 0 && previousCssHeight > 0) {
    annotationContext.drawImage(previousCanvas, 0, 0, previousCssWidth, previousCssHeight);
  }
}

function getCanvasPoint(event) {
  const rect = annotationCanvasEl.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

function clearInk() {
  if (!annotationContext) {
    return;
  }
  annotationContext.clearRect(0, 0, annotationCanvasEl.width, annotationCanvasEl.height);
}

function updateToolColor(color) {
  presenterToolsState.color = color;
  if (annotationContext) {
    annotationContext.strokeStyle = color;
  }
  renderPresenterToolState();
  renderColorState();
}

function cycleToolColor() {
  const currentIndex = TOOL_COLORS.indexOf(presenterToolsState.color);
  const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % TOOL_COLORS.length : 0;
  updateToolColor(TOOL_COLORS[nextIndex]);
}

function updatePointerHighlight(event) {
  if (!presenterToolsState.toolEnabled) {
    return;
  }
  const rect = viewerShellEl.getBoundingClientRect();
  pointerHighlightEl.style.left = `${event.clientX - rect.left}px`;
  pointerHighlightEl.style.top = `${event.clientY - rect.top}px`;
}

async function executeInDeck(script) {
  if (!state.currentFile) {
    return null;
  }

  return deckViewEl.executeJavaScript(script, true);
}

async function updateSlideState(nextState) {
  state.currentSlide = nextState.currentSlide || 0;
  state.totalSlides = nextState.totalSlides || 0;
  renderTopState();

  if (state.currentFile) {
    await window.lessonViewerApp.persistSlideState({
      filePath: state.currentFile,
      currentSlide: state.currentSlide
    });
  }
}

async function syncSlideStateFromDeck() {
  const result = await executeInDeck(`(() => {
    const slides = Array.from(document.querySelectorAll('.slide'));
    return {
      currentSlide: Math.max(1, slides.findIndex(slide => slide.classList.contains('active')) + 1),
      totalSlides: slides.length
    };
  })();`);

  if (result) {
    await updateSlideState(result);
  }
}

async function goToSlide(index) {
  const safeIndex = Math.max(1, index);
  await executeInDeck(`
    (() => {
      const slides = Array.from(document.querySelectorAll('.slide'));
      const current = slides.findIndex(slide => slide.classList.contains('active'));
      const target = Math.min(${safeIndex} - 1, slides.length - 1);
      if (target < 0) return;

      const directionKey = target >= current ? 'ArrowRight' : 'ArrowLeft';
      const stepCount = Math.abs(target - current);
      for (let i = 0; i < stepCount; i += 1) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: directionKey, bubbles: true }));
      }
    })();
  `);

  await syncSlideStateFromDeck();
}

async function stepSlide(direction) {
  const key = direction > 0 ? 'ArrowRight' : 'ArrowLeft';
  await executeInDeck(`document.dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', bubbles: true }));`);
  await syncSlideStateFromDeck();
}

async function reloadDeck() {
  if (!state.currentFile) {
    return;
  }

  const rememberedSlide = state.currentSlide;
  deckViewEl.reload();

  deckViewEl.addEventListener('dom-ready', async function restoreAfterReload() {
    deckViewEl.removeEventListener('dom-ready', restoreAfterReload);
    await injectFixedStageScaling();
    await injectViewerApiFallback();
    if (rememberedSlide > 1) {
      await goToSlide(rememberedSlide);
    } else {
      await syncSlideStateFromDeck();
    }
  });
}

async function openFileFromDialog() {
  const result = await window.lessonViewerApp.openFileDialog();
  await openSelectedFile(result);
}

async function openTrackedFile(filePath) {
  const result = await window.lessonViewerApp.openRecentFile(filePath);
  const initial = await window.lessonViewerApp.getInitialState();
  state.recentFiles = result?.recentFiles || initial.recentFiles || [];
  await loadDeck(filePath, getRememberedSlide(initial, filePath));
}

async function toggleFullscreenMode() {
  const result = await window.lessonViewerApp.toggleFullscreen();
  state.isFullscreen = Boolean(result?.isFullscreen);
  renderTopState();
  await refreshStageScale();
}

async function toggleAlwaysOnTopMode() {
  const result = await window.lessonViewerApp.setAlwaysOnTop(!state.alwaysOnTop);
  state.alwaysOnTop = Boolean(result?.alwaysOnTop);
  renderTopState();
}

function togglePresenterTool() {
  presenterToolsState.toolEnabled = !presenterToolsState.toolEnabled;
  presenterToolsState.isDrawing = false;
  renderPresenterToolState();
}

function toggleInfoPanel() {
  overlayState.info = !overlayState.info;
  renderOverlayState();
}

async function injectViewerApiFallback() {
  await executeInDeck(`
    (() => {
      if (window.lessonViewer) return;
      window.lessonViewer = {
        nextSlide: () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })),
        prevSlide: () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })),
        goToSlide: (index) => {
          const slides = Array.from(document.querySelectorAll('.slide'));
          const current = slides.findIndex(slide => slide.classList.contains('active'));
          const target = Math.max(0, Math.min(index, slides.length - 1));
          const directionKey = target >= current ? 'ArrowRight' : 'ArrowLeft';
          const stepCount = Math.abs(target - current);
          for (let i = 0; i < stepCount; i += 1) {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: directionKey, bubbles: true }));
          }
        },
        getCurrentSlide: () => {
          const slides = Array.from(document.querySelectorAll('.slide'));
          return Math.max(0, slides.findIndex(slide => slide.classList.contains('active')));
        },
        getTotalSlides: () => document.querySelectorAll('.slide').length
      };
    })();
  `);
}

async function injectFixedStageScaling() {
  await executeInDeck(`
    (() => {
      const BASE_WIDTH = ${BASE_STAGE_WIDTH};
      const BASE_HEIGHT = ${BASE_STAGE_HEIGHT};
      const VIEWPORT_ID = 'lesson-viewer-viewport';
      const STAGE_ID = 'lesson-viewer-stage';
      const STYLE_ID = 'lesson-viewer-scale-style';

      if (!document.getElementById(STYLE_ID)) {
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = \`
          html, body {
            margin: 0 !important;
            width: 100% !important;
            height: 100% !important;
            overflow: hidden !important;
            background: #000 !important;
          }
          body > script {
            display: none !important;
          }
          #\${VIEWPORT_ID} {
            position: fixed;
            inset: 0;
            overflow: hidden;
            background: #000;
          }
          #\${STAGE_ID} {
            position: absolute;
            left: 0;
            top: 0;
            width: \${BASE_WIDTH}px;
            height: \${BASE_HEIGHT}px;
            transform-origin: top left;
            will-change: transform;
            overflow: hidden;
            background: #000;
          }
        \`;
        document.head.appendChild(style);
      }

      let viewport = document.getElementById(VIEWPORT_ID);
      let stage = document.getElementById(STAGE_ID);

      if (!viewport || !stage) {
        viewport = document.createElement('div');
        viewport.id = VIEWPORT_ID;
        stage = document.createElement('div');
        stage.id = STAGE_ID;

        const movableNodes = Array.from(document.body.childNodes).filter((node) => {
          return !(node.nodeType === Node.ELEMENT_NODE && node.tagName === 'SCRIPT');
        });

        movableNodes.forEach((node) => stage.appendChild(node));
        viewport.appendChild(stage);
        document.body.appendChild(viewport);
      }

      const updateStageScale = () => {
        const scale = Math.min(window.innerWidth / BASE_WIDTH, window.innerHeight / BASE_HEIGHT);
        const offsetX = Math.max(0, (window.innerWidth - BASE_WIDTH * scale) / 2);
        const offsetY = Math.max(0, (window.innerHeight - BASE_HEIGHT * scale) / 2);
        stage.style.transform = \`translate(\${offsetX}px, \${offsetY}px) scale(\${scale})\`;
      };

      window.lessonViewerUpdateStageScale = updateStageScale;
      updateStageScale();
      window.removeEventListener('resize', updateStageScale);
      window.addEventListener('resize', updateStageScale);
    })();
  `);
}

async function loadDeck(filePath, rememberedSlide = 1) {
  state.currentFile = filePath;
  state.currentSlide = 0;
  state.totalSlides = 0;
  renderTopState();

  emptyStateEl.style.display = 'none';
  deckViewEl.classList.add('visible');
  deckViewEl.src = toFileUrl(filePath);

  await new Promise((resolve) => {
    deckViewEl.addEventListener('dom-ready', async function handleReady() {
      deckViewEl.removeEventListener('dom-ready', handleReady);
      await injectFixedStageScaling();
      await injectViewerApiFallback();
      if (rememberedSlide > 1) {
        await goToSlide(rememberedSlide);
      } else {
        await syncSlideStateFromDeck();
      }
      resolve();
    });
  });

  renderTopState();
}

async function openSelectedFile(result) {
  if (!result?.selectedFile) {
    return;
  }

  state.recentFiles = result.recentFiles || state.recentFiles;
  await loadDeck(result.selectedFile, 1);
}

async function refreshStageScale() {
  await executeInDeck(`
    (() => {
      if (typeof window.lessonViewerUpdateStageScale === 'function') {
        window.lessonViewerUpdateStageScale();
      }
    })();
  `);
}

deckViewEl.addEventListener('ipc-message', async (event) => {
  if (event.channel === 'slide-state') {
    await updateSlideState(event.args[0] || {});
  }
});

window.addEventListener('resize', () => {
  refreshStageScale();
  resizeAnnotationCanvas();
});

document.getElementById('openButton').addEventListener('click', async () => {
  await openFileFromDialog();
});

document.getElementById('prevButton').addEventListener('click', () => stepSlide(-1));
document.getElementById('nextButton').addEventListener('click', () => stepSlide(1));
document.getElementById('reloadButton').addEventListener('click', () => reloadDeck());
document.getElementById('fullscreenButton').addEventListener('click', () => toggleFullscreenMode());

pinToggleEl.addEventListener('click', () => toggleAlwaysOnTopMode());

pointerToolButtonEl.addEventListener('click', () => togglePresenterTool());

clearInkButtonEl.addEventListener('click', () => {
  clearInk();
});

for (const swatch of swatchEls) {
  swatch.addEventListener('click', () => {
    updateToolColor(swatch.dataset.color);
  });
}

infoToggleEl.addEventListener('click', () => toggleInfoPanel());

moveToggleEl.addEventListener('mousedown', async (event) => {
  event.preventDefault();
  await window.lessonViewerApp.startWindowDrag({ screenX: event.screenX, screenY: event.screenY });
  const onMove = (moveEvent) => {
    window.lessonViewerApp.updateWindowDrag({ screenX: moveEvent.screenX, screenY: moveEvent.screenY });
  };
  const onUp = () => {
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    window.lessonViewerApp.endWindowDrag();
  };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp, { once: true });
});

minimizeToggleEl.addEventListener('click', () => {
  window.lessonViewerApp.minimizeWindow();
});

closeToggleEl.addEventListener('click', () => {
  window.lessonViewerApp.closeWindow();
});

document.addEventListener('keydown', async (event) => {
  if (event.ctrlKey && event.key.toLowerCase() === 'o') {
    event.preventDefault();
    await openFileFromDialog();
    return;
  }

  if (event.ctrlKey && event.key.toLowerCase() === 'r') {
    event.preventDefault();
    await reloadDeck();
    return;
  }

  if (event.ctrlKey && event.key === '1') {
    event.preventDefault();
    togglePresenterTool();
    return;
  }

  if (event.ctrlKey && event.key === '2') {
    event.preventDefault();
    clearInk();
    return;
  }

  if (event.ctrlKey && event.key === '3') {
    event.preventDefault();
    cycleToolColor();
    return;
  }

  if (event.ctrlKey && event.key.toLowerCase() === 't') {
    event.preventDefault();
    await toggleAlwaysOnTopMode();
    return;
  }

  if (!event.ctrlKey && !event.altKey && event.key.toLowerCase() === 'i') {
    event.preventDefault();
    toggleInfoPanel();
    return;
  }

  if (!state.currentFile) {
    return;
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    await stepSlide(-1);
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    await stepSlide(1);
  }

  if (event.key.toLowerCase() === 'f') {
    event.preventDefault();
    await toggleFullscreenMode();
  }

  if (event.key === 'Escape' && state.isFullscreen) {
    event.preventDefault();
    await toggleFullscreenMode();
  }
});

window.addEventListener('mousedown', async (event) => {
  if (!event.altKey || event.button !== 0) {
    return;
  }

  isAltDraggingWindow = true;
  await window.lessonViewerApp.startWindowDrag({ screenX: event.screenX, screenY: event.screenY });
});

window.addEventListener('mousemove', (event) => {
  if (!isAltDraggingWindow) {
    return;
  }
  window.lessonViewerApp.updateWindowDrag({ screenX: event.screenX, screenY: event.screenY });
});

window.addEventListener('mouseup', () => {
  if (!isAltDraggingWindow) {
    return;
  }
  isAltDraggingWindow = false;
  window.lessonViewerApp.endWindowDrag();
});

document.addEventListener('dragover', (event) => {
  event.preventDefault();
  document.body.classList.add('dragover');
});

document.addEventListener('dragleave', () => {
  document.body.classList.remove('dragover');
});

document.addEventListener('drop', async (event) => {
  event.preventDefault();
  document.body.classList.remove('dragover');

  const file = event.dataTransfer?.files?.[0];
  if (!file?.path || !/\.html?$/i.test(file.path)) {
    return;
  }

  await openTrackedFile(file.path);
});

viewerShellEl.addEventListener('mousemove', (event) => {
  updatePointerHighlight(event);
});

viewerShellEl.addEventListener('mouseleave', () => {
  if (!presenterToolsState.toolEnabled) {
    return;
  }
  pointerHighlightEl.classList.remove('visible');
});

viewerShellEl.addEventListener('mouseenter', () => {
  if (!presenterToolsState.toolEnabled) {
    return;
  }
  pointerHighlightEl.classList.add('visible');
});

annotationCanvasEl.addEventListener('pointerdown', (event) => {
  if (!presenterToolsState.toolEnabled || !annotationContext) {
    return;
  }

  presenterToolsState.isDrawing = true;
  const point = getCanvasPoint(event);
  annotationContext.beginPath();
  annotationContext.moveTo(point.x, point.y);
  annotationCanvasEl.setPointerCapture(event.pointerId);
});

annotationCanvasEl.addEventListener('pointermove', (event) => {
  updatePointerHighlight(event);

  if (!presenterToolsState.toolEnabled || !presenterToolsState.isDrawing || !annotationContext) {
    return;
  }

  const point = getCanvasPoint(event);
  annotationContext.lineTo(point.x, point.y);
  annotationContext.stroke();
});

annotationCanvasEl.addEventListener('pointerup', (event) => {
  if (!presenterToolsState.toolEnabled) {
    return;
  }
  presenterToolsState.isDrawing = false;
  annotationCanvasEl.releasePointerCapture(event.pointerId);
});

annotationCanvasEl.addEventListener('pointerleave', () => {
  presenterToolsState.isDrawing = false;
});

async function bootstrap() {
  const initial = await window.lessonViewerApp.getInitialState();
  state.recentFiles = initial.recentFiles || [];
  state.alwaysOnTop = Boolean(initial.alwaysOnTop);
  state.isFullscreen = initial.lastMode === 'fullscreen';
  resizeAnnotationCanvas();
  renderTopState();
  renderOverlayState();
  renderPresenterToolState();
  renderColorState();

  const guestPreloadPath = await window.lessonViewerApp.getGuestPreloadPath();
  deckViewEl.setAttribute('preload', `file:///${guestPreloadPath.replace(/\\/g, '/')}`);

  if (initial.lastOpenedFile) {
    await loadDeck(initial.lastOpenedFile, getRememberedSlide(initial, initial.lastOpenedFile));
  }
}

bootstrap();
