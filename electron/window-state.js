const fs = require('fs');
const path = require('path');

const DEFAULT_STATE = {
  bounds: { width: 1280, height: 860 },
  alwaysOnTop: true,
  lastMode: 'floating',
  lastOpenedFile: null,
  recentFiles: [],
  lastSlideByFile: {}
};

function ensureDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function readState(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      bounds: {
        ...DEFAULT_STATE.bounds,
        ...(parsed.bounds || {})
      },
      lastSlideByFile: {
        ...DEFAULT_STATE.lastSlideByFile,
        ...(parsed.lastSlideByFile || {})
      }
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function writeState(filePath, state) {
  ensureDir(filePath);
  fs.writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf8');
}

module.exports = {
  DEFAULT_STATE,
  readState,
  writeState
};
