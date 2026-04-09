const fs = require('fs');

const MAX_RECENT_FILES = 8;

function normalizeRecentFiles(files) {
  const deduped = [];
  for (const file of files) {
    if (!file || deduped.includes(file) || !fs.existsSync(file)) {
      continue;
    }
    deduped.push(file);
    if (deduped.length >= MAX_RECENT_FILES) {
      break;
    }
  }
  return deduped;
}

function pushRecentFile(files, nextFile) {
  return normalizeRecentFiles([nextFile, ...files]);
}

module.exports = {
  MAX_RECENT_FILES,
  normalizeRecentFiles,
  pushRecentFile
};
