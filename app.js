'use strict';

const el = id => document.getElementById(id);
const core = window.StitchCore;
const STORAGE_KEY_LANG = 'stitch-long.language';
const STORAGE_KEY_SETTINGS = 'stitch-long.settings';
const RELEASE_BADGE = (typeof RELEASE === 'string' ? RELEASE : 'v001') + ' · Beta';

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');

let toastTimer = 0;
let undoAction = null;
let clearConfirmTimer = 0;
let clearConfirming = false;
let dragSourceId = null;
let nextItemId = 1;
let renderFrame = 0;
let lastLayout = null;
let activeImageCount = 0; // Read by site.js canApplyUpdate()

/**
 * Each item:
 * { id, name, source (ImageBitmap | HTMLCanvasElement | HTMLImageElement), thumbUrl, width, height, topCrop, bottomCrop, overlap, objectUrl? }
 */
let items = [];
let selectedId = null;

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return core.sanitizeSettings(null);
    return core.sanitizeSettings(JSON.parse(raw));
  } catch {
    return core.sanitizeSettings(null);
  }
}

let settings = loadSettings();
if (settings.background === 'transparent' && !['png', 'webp'].includes(settings.format)) {
  settings.background = 'white';
}
// Default fresh settings to crisp white for screenshots (unless explicitly changed).
let hasExplicitBg = false;
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_SETTINGS) || 'null');
  hasExplicitBg = Boolean(saved && typeof saved.background === 'string');
} catch {}
if (!hasExplicitBg) settings.background = 'white';

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch {}
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(STORAGE_KEY_LANG)); } catch {}

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function ui() {
  return getUI(currentLang());
}

function formatText(tpl, vars = {}) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (typeof options.onUndo === 'function') {
    undoAction = options.onUndo;
    toastUndo.textContent = ui().undo;
    toastUndo.hidden = false;
  } else {
    undoAction = null;
    toastUndo.hidden = true;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  const duration = options.durationMs ?? (undoAction ? 4500 : 2000);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    undoAction = null;
    toastUndo.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, duration);
}

if (toastUndo) {
  toastUndo.onclick = () => {
    const fn = undoAction;
    undoAction = null;
    toastUndo.hidden = true;
    toast.classList.remove('show');
    clearTimeout(toastTimer);
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
    if (fn) fn();
  };
}

el('version').textContent = RELEASE_BADGE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function translate() {
  const code = currentLang();
  const t = messages[code];
  const u = getUI(code);
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = u.appTitle;

  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  for (const node of document.querySelectorAll('[data-ui]')) node.textContent = u[node.dataset.ui];

  el('exportFormat').setAttribute('aria-label', u.exportFormat);
  el('zoomToggle').textContent = settings.zoomMode === 'actual' ? u.zoomActual : u.zoomFit;
  el('clearAll').textContent = clearConfirming ? u.clearConfirm : u.clearAll;

  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'stitch-long', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  updateOrientationLabels();
  renderThumbList();
  updateInspector();
  renderSeamGuides();
}

function updateOrientationLabels() {
  const u = ui();
  const isHoriz = settings.orientation === 'horizontal';
  el('topCropLabel').textContent = isHoriz ? u.leftCrop : u.topCrop;
  el('bottomCropLabel').textContent = isHoriz ? u.rightCrop : u.bottomCrop;
  el('dirVertical').setAttribute('aria-pressed', String(!isHoriz));
  el('dirHorizontal').setAttribute('aria-pressed', String(isHoriz));
  el('toggleSeams').setAttribute('aria-pressed', String(settings.showSeams));
  el('zoomToggle').setAttribute('aria-pressed', String(settings.zoomMode === 'actual'));
  el('zoomToggle').textContent = settings.zoomMode === 'actual' ? u.zoomActual : u.zoomFit;
  el('previewWrap').classList.toggle('actual', settings.zoomMode === 'actual');
  el('exportFormat').value = settings.format;
  el('bgMode').value = settings.background;
  const qPct = Math.round(settings.quality * 100);
  el('webpQuality').value = String(qPct);
  el('webpQualityVal').textContent = qPct + '%';
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(STORAGE_KEY_LANG, choice);
    else localStorage.removeItem(STORAGE_KEY_LANG);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

// Helpers for creating lightweight thumbnails
function makeThumbDataUrl(source, w, h) {
  const maxDim = 128;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const tw = Math.max(1, Math.round(w * scale));
  const th = Math.max(1, Math.round(h * scale));
  const c = document.createElement('canvas');
  c.width = tw;
  c.height = th;
  const ctx = c.getContext('2d');
  ctx.drawImage(source, 0, 0, tw, th);
  try {
    return c.toDataURL('image/jpeg', 0.72);
  } catch {
    return c.toDataURL('image/png');
  }
}

function getSelectedIndex() {
  return items.findIndex(it => it.id === selectedId);
}

function ensureSelection() {
  if (items.length === 0) {
    selectedId = null;
  } else if (!items.some(it => it.id === selectedId)) {
    selectedId = items[0].id;
  }
  activeImageCount = items.length;
}

function clearResetState() {
  clearConfirming = false;
  clearTimeout(clearConfirmTimer);
  const btn = el('clearAll');
  btn.classList.remove('confirming');
  btn.textContent = ui().clearAll;
}

// Re-clamp crops for all items when orientation changes
function reclampAll() {
  for (const item of items) {
    const clamped = core.clampCrop(item, settings.orientation);
    item.topCrop = clamped.topCrop;
    item.bottomCrop = clamped.bottomCrop;
  }
}

function addLoadedItems(newEntries, toastMessage) {
  if (!newEntries.length) return;
  for (const entry of newEntries) {
    items.push({
      id: nextItemId++,
      name: entry.name || ('image-' + nextItemId + '.png'),
      source: entry.source,
      thumbUrl: entry.thumbUrl || makeThumbDataUrl(entry.source, entry.width, entry.height),
      width: entry.width,
      height: entry.height,
      topCrop: entry.topCrop ?? 0,
      bottomCrop: entry.bottomCrop ?? 0,
      overlap: entry.overlap ?? 0
    });
  }
  if (selectedId === null) selectedId = items[0].id;
  else selectedId = items[items.length - newEntries.length].id;
  ensureSelection();
  clearResetState();
  refreshAll();
  if (toastMessage) showToast(toastMessage);
}

async function decodeFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(Error('decode failed'));
      img.setAttribute('src', url);
    });
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    if (!width || !height) throw Error('empty image');
    // Draw to an owned canvas so we can safely revoke object URL immediately.
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    c.getContext('2d').drawImage(img, 0, 0);
    return { name: file.name, source: c, width, height, thumbUrl: makeThumbDataUrl(c, width, height) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function handleFiles(fileList, sourceKind = 'picker') {
  const u = ui();
  const files = [...(fileList || [])];
  if (!files.length) return;
  const imageFiles = files.filter(f => f && (f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name || '')));
  const skipped = files.length - imageFiles.length;
  if (!imageFiles.length) {
    showToast(u.unsupportedFile);
    return;
  }

  const loaded = [];
  let failed = 0;
  for (const f of imageFiles) {
    try {
      loaded.push(await decodeFile(f));
    } catch {
      failed++;
    }
  }
  if (loaded.length) {
    const key = sourceKind === 'paste' ? u.pasteAdded : u.imagesAdded;
    let msg = formatText(key, { n: loaded.length });
    if (skipped > 0) msg += ' · ' + u.unsupportedFile;
    if (failed > 0) msg += ' · ' + u.readError;
    addLoadedItems(loaded, msg);
  } else {
    showToast(u.readError);
  }
}

function loadDemoScreenshots() {
  const u = ui();
  const samples = window.createSampleScreenshots(currentLang());
  const entries = samples.map(s => ({
    name: s.name,
    source: s.canvas,
    width: s.width,
    height: s.height,
    topCrop: 0,
    bottomCrop: 0,
    overlap: 0,
    thumbUrl: makeThumbDataUrl(s.canvas, s.width, s.height)
  }));
  // Replace only if empty; otherwise append nicely
  if (items.length === 0) {
    settings.orientation = 'vertical';
    saveSettings();
    updateOrientationLabels();
    addLoadedItems(entries, u.demoLoaded);
  } else {
    addLoadedItems(entries, u.demoLoaded);
  }
}

// Rendering helpers
function scheduleRender() {
  if (renderFrame) return;
  renderFrame = requestAnimationFrame(() => {
    renderFrame = 0;
    renderPreview();
  });
}

function refreshAll() {
  ensureSelection();
  const hasItems = items.length > 0;
  el('emptyState').hidden = hasItems;
  el('previewWrap').hidden = !hasItems;
  el('clearAll').hidden = !hasItems;
  el('dragHint').hidden = items.length < 2;
  el('inspector').hidden = !hasItems;
  el('exportBtn').disabled = !hasItems;
  el('itemCount').textContent = String(items.length);

  renderThumbList();
  updateInspector();
  scheduleRender();
}

function makeIconSvg(pathD) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', pathD);
  p.setAttribute('fill', 'none');
  p.setAttribute('stroke', 'currentColor');
  p.setAttribute('stroke-width', '1.9');
  p.setAttribute('stroke-linecap', 'round');
  p.setAttribute('stroke-linejoin', 'round');
  svg.append(p);
  return svg;
}

function renderThumbList() {
  const u = ui();
  const list = el('thumbList');
  list.replaceChildren();
  el('itemCount').textContent = String(items.length);

  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'thumb-empty';
    empty.textContent = u.emptyTitle;
    list.append(empty);
    return;
  }

  const isHoriz = settings.orientation === 'horizontal';
  items.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'thumb-card' + (item.id === selectedId ? ' active' : '');
    card.setAttribute('role', 'listitem');
    card.draggable = true;
    card.dataset.id = String(item.id);
    card.tabIndex = 0;

    card.onclick = ev => {
      if (ev.target.closest('button')) return;
      selectedId = item.id;
      renderThumbList();
      updateInspector();
      renderSeamGuides();
    };
    card.onkeydown = ev => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        selectedId = item.id;
        renderThumbList();
        updateInspector();
        renderSeamGuides();
      }
    };

    card.ondragstart = ev => {
      dragSourceId = item.id;
      card.classList.add('dragging');
      if (ev.dataTransfer) {
        ev.dataTransfer.effectAllowed = 'move';
        ev.dataTransfer.setData('text/plain', String(item.id));
      }
    };
    card.ondragend = () => {
      dragSourceId = null;
      for (const node of list.querySelectorAll('.thumb-card')) {
        node.classList.remove('dragging', 'drop-target');
      }
    };
    card.ondragover = ev => {
      if (dragSourceId === null || dragSourceId === item.id) return;
      ev.preventDefault();
      card.classList.add('drop-target');
    };
    card.ondragleave = () => card.classList.remove('drop-target');
    card.ondrop = ev => {
      ev.preventDefault();
      card.classList.remove('drop-target');
      if (dragSourceId === null || dragSourceId === item.id) return;
      const fromIdx = items.findIndex(it => it.id === dragSourceId);
      const toIdx = items.findIndex(it => it.id === item.id);
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
      const [moved] = items.splice(fromIdx, 1);
      items.splice(toIdx, 0, moved);
      dragSourceId = null;
      refreshAll();
    };

    const img = document.createElement('img');
    img.className = 'thumb-preview';
    img.setAttribute('src', item.thumbUrl);
    img.alt = item.name;
    img.draggable = false;

    const info = document.createElement('div');
    info.className = 'thumb-info';
    const nameRow = document.createElement('div');
    nameRow.className = 'thumb-name-row';
    const idxTag = document.createElement('span');
    idxTag.className = 'thumb-idx mono';
    idxTag.dir = 'ltr';
    idxTag.textContent = '#' + (idx + 1);
    const nameEl = document.createElement('span');
    nameEl.className = 'thumb-name ellipsis';
    nameEl.textContent = item.name;
    nameRow.append(idxTag, nameEl);

    const metaEl = document.createElement('div');
    metaEl.className = 'thumb-meta mono';
    metaEl.dir = 'ltr';
    const sTop = isHoriz ? u.cropSummaryLeft : u.cropSummaryTop;
    const sBot = isHoriz ? u.cropSummaryRight : u.cropSummaryBottom;
    const parts = [item.width + '×' + item.height];
    if (item.topCrop > 0) parts.push(sTop + '−' + item.topCrop);
    if (item.bottomCrop > 0) parts.push(sBot + '−' + item.bottomCrop);
    if (idx > 0 && item.overlap !== 0) parts.push(u.cropSummaryOverlap + ' ' + item.overlap);
    metaEl.textContent = parts.join(' · ');
    info.append(nameRow, metaEl);

    const actions = document.createElement('div');
    actions.className = 'thumb-actions';

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'thumb-btn';
    upBtn.setAttribute('aria-label', u.moveUp + ' ' + item.name);
    upBtn.disabled = idx === 0;
    upBtn.append(makeIconSvg('m6 15 6-6 6 6'));
    upBtn.onclick = ev => {
      ev.stopPropagation();
      if (idx === 0) return;
      [items[idx - 1], items[idx]] = [items[idx], items[idx - 1]];
      refreshAll();
    };

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'thumb-btn';
    downBtn.setAttribute('aria-label', u.moveDown + ' ' + item.name);
    downBtn.disabled = idx === items.length - 1;
    downBtn.append(makeIconSvg('m6 9 6 6 6-6'));
    downBtn.onclick = ev => {
      ev.stopPropagation();
      if (idx >= items.length - 1) return;
      [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
      refreshAll();
    };

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'thumb-btn remove';
    delBtn.setAttribute('aria-label', u.removeItem + ' ' + item.name);
    delBtn.append(makeIconSvg('M6 6l12 12M18 6 6 18'));
    delBtn.onclick = ev => {
      ev.stopPropagation();
      removeItemAt(idx);
    };

    actions.append(upBtn, downBtn, delBtn);
    card.append(img, info, actions);
    list.append(card);
  });
}

function removeItemAt(idx) {
  const removed = items[idx];
  if (!removed) return;
  items.splice(idx, 1);
  if (selectedId === removed.id) {
    selectedId = items[Math.min(idx, items.length - 1)]?.id ?? null;
  }
  refreshAll();
  showToast(formatText(ui().removedToast, { name: removed.name }), {
    onUndo: () => {
      items.splice(Math.min(idx, items.length), 0, removed);
      selectedId = removed.id;
      refreshAll();
      showToast(ui().undoneToast);
    }
  });
}

function updateInspector() {
  const idx = getSelectedIndex();
  const item = items[idx];
  if (!item) {
    el('inspector').hidden = true;
    return;
  }
  el('inspector').hidden = false;
  const isHoriz = settings.orientation === 'horizontal';
  const clamped = core.clampCrop(item, settings.orientation);
  item.topCrop = clamped.topCrop;
  item.bottomCrop = clamped.bottomCrop;

  el('selectedBadge').textContent = '#' + (idx + 1);
  el('selectedName').textContent = item.name;

  const topMax = Math.max(0, clamped.maxCrop - item.bottomCrop);
  const botMax = Math.max(0, clamped.maxCrop - item.topCrop);

  const topSlider = el('topCropRange');
  topSlider.max = String(Math.max(1, clamped.maxCrop));
  topSlider.value = String(item.topCrop);
  topSlider.disabled = clamped.maxCrop <= 0;
  el('topCropVal').textContent = item.topCrop + ' px';
  el('topCropDec').disabled = item.topCrop <= 0;
  el('topCropInc').disabled = item.topCrop >= topMax;

  const botSlider = el('bottomCropRange');
  botSlider.max = String(Math.max(1, clamped.maxCrop));
  botSlider.value = String(item.bottomCrop);
  botSlider.disabled = clamped.maxCrop <= 0;
  el('bottomCropVal').textContent = item.bottomCrop + ' px';
  el('bottomCropDec').disabled = item.bottomCrop <= 0;
  el('bottomCropInc').disabled = item.bottomCrop >= botMax;

  // Overlap controls only apply from #2 onward
  const isFirst = idx === 0;
  el('overlapControls').hidden = isFirst;
  el('overlapAnchorNote').hidden = !isFirst;
  el('autoAlign').disabled = isFirst;
  el('autoAlignAll').disabled = items.length < 2;
  el('applyAll').disabled = items.length < 2;

  if (!isFirst) {
    const prev = items[idx - 1];
    const axisLen = it => isHoriz ? it.width : it.height;
    const prevVis = Math.max(1, axisLen(prev) - prev.topCrop - prev.bottomCrop);
    const currVis = Math.max(1, axisLen(item) - item.topCrop - item.bottomCrop);
    const targetCross = isHoriz
      ? Math.max(...items.map(it => it.height))
      : Math.max(...items.map(it => it.width));
    const prevScaled = Math.round(prevVis * (targetCross / (isHoriz ? prev.height : prev.width)));
    const currScaled = Math.round(currVis * (targetCross / (isHoriz ? item.height : item.width)));
    const maxOv = Math.max(0, Math.min(prevScaled - 1, currScaled - 1, Math.round(Math.min(prevScaled, currScaled) * 0.65)));
    const minOv = -200;
    const ovRange = el('overlapRange');
    ovRange.min = String(minOv);
    ovRange.max = String(Math.max(10, maxOv));
    item.overlap = core.clamp(item.overlap, minOv, maxOv);
    ovRange.value = String(item.overlap);
    el('overlapVal').textContent = item.overlap + ' px';
    el('overlapDec').disabled = item.overlap <= minOv;
    el('overlapInc').disabled = item.overlap >= maxOv;
  } else {
    el('overlapVal').textContent = '—';
  }
}

function setCrop(which, nextValue) {
  const idx = getSelectedIndex();
  const item = items[idx];
  if (!item) return;
  const maxCrop = core.clampCrop(item, settings.orientation).maxCrop;
  if (which === 'top') {
    const limit = Math.max(0, maxCrop - item.bottomCrop);
    item.topCrop = core.clamp(Math.round(nextValue), 0, limit);
  } else {
    const limit = Math.max(0, maxCrop - item.topCrop);
    item.bottomCrop = core.clamp(Math.round(nextValue), 0, limit);
  }
  updateInspector();
  renderThumbList();
  scheduleRender();
}

function setOverlap(nextValue) {
  const idx = getSelectedIndex();
  const item = items[idx];
  if (!item || idx <= 0) return;
  const minOv = Number(el('overlapRange').min) || -200;
  const maxOv = Number(el('overlapRange').max) || 300;
  item.overlap = core.clamp(Math.round(nextValue), minOv, maxOv);
  updateInspector();
  renderThumbList();
  scheduleRender();
}

// Canvas rendering (both preview and clean export share this exact layout math)
function paintToCanvas(canvas, layout) {
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, layout.width, layout.height);

  if (settings.background === 'white') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, layout.width, layout.height);
  } else if (settings.background === 'dark') {
    ctx.fillStyle = '#1f2522';
    ctx.fillRect(0, 0, layout.width, layout.height);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (const p of layout.placements) {
    const item = items[p.index];
    if (!item) continue;
    ctx.drawImage(item.source, p.sx, p.sy, p.sw, p.sh, p.dx, p.dy, p.dw, p.dh);
  }
}

function renderPreview() {
  const canvas = el('previewCanvas');
  if (!items.length) {
    lastLayout = null;
    el('dimReadout').textContent = '0 × 0 px';
    el('scaleNote').hidden = true;
    el('seamLayer').replaceChildren();
    return;
  }

  const layout = core.computeLayout(items, { orientation: settings.orientation });
  lastLayout = layout;
  paintToCanvas(canvas, layout);

  el('dimReadout').textContent = layout.width + ' × ' + layout.height + ' px';
  el('scaleNote').hidden = !layout.downscaled;
  renderSeamGuides();
}

function renderSeamGuides() {
  const layer = el('seamLayer');
  layer.replaceChildren();
  if (!settings.showSeams || !lastLayout || !lastLayout.seams.length) return;
  const isHoriz = lastLayout.orientation === 'horizontal';
  const u = ui();

  for (const seam of lastLayout.seams) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seam-guide ' + (isHoriz ? 'horizontal' : 'vertical') + (seam.id === selectedId ? ' active' : '');
    btn.setAttribute('aria-label', formatText(u.seamLabel, { n: seam.index }));
    if (isHoriz) {
      btn.style.left = ((seam.pos / lastLayout.width) * 100).toFixed(4) + '%';
    } else {
      btn.style.top = ((seam.pos / lastLayout.height) * 100).toFixed(4) + '%';
    }
    const tag = document.createElement('span');
    tag.className = 'seam-tag mono';
    tag.dir = 'ltr';
    tag.textContent = '#' + seam.index + '↔#' + (seam.index + 1) + (seam.overlap ? ' (' + seam.overlap + ')' : '');
    btn.append(tag);
    btn.onclick = () => {
      selectedId = seam.id;
      renderThumbList();
      updateInspector();
      renderSeamGuides();
      el('inspector').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    layer.append(btn);
  }
}

// Local pixel-based seam overlap alignment
function sampleCroppedGrayscale(item, orientation, targetCrossScaled) {
  const crop = core.clampCrop(item, orientation);
  const sx = orientation === 'horizontal' ? crop.topCrop : 0;
  const sy = orientation === 'vertical' ? crop.topCrop : 0;
  const sw = orientation === 'horizontal' ? Math.max(1, item.width - crop.topCrop - crop.bottomCrop) : item.width;
  const sh = orientation === 'vertical' ? Math.max(1, item.height - crop.topCrop - crop.bottomCrop) : item.height;

  // Match on a downsampled strip for fast & noise-resistant SAD matching
  const sampleCross = Math.min(128, Math.max(32, Math.round(targetCrossScaled / 4)));
  const factor = orientation === 'vertical' ? sampleCross / sw : sampleCross / sh;
  const dw = Math.max(2, Math.round(sw * factor));
  const dh = Math.max(2, Math.round(sh * factor));

  const c = document.createElement('canvas');
  c.width = dw;
  c.height = dh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(item.source, sx, sy, sw, sh, 0, 0, dw, dh);
  const imgData = ctx.getImageData(0, 0, dw, dh);
  return {
    matrix: core.rgbaToGrayscaleMatrix(imgData.data, dw, dh, orientation),
    scaleToOutput: (orientation === 'vertical' ? targetCrossScaled / dw : targetCrossScaled / dh)
  };
}

function alignPair(idx) {
  if (idx <= 0 || idx >= items.length) return { found: false, overlap: 0 };
  const orientation = settings.orientation;
  const targetCross = orientation === 'horizontal'
    ? Math.max(...items.map(it => it.height))
    : Math.max(...items.map(it => it.width));
  const prevSample = sampleCroppedGrayscale(items[idx - 1], orientation, targetCross);
  const currSample = sampleCroppedGrayscale(items[idx], orientation, targetCross);
  const match = core.findBestOverlap(prevSample.matrix, currSample.matrix, {
    minOverlap: Math.max(6, Math.round(16 / currSample.scaleToOutput)),
    maxMad: 15,
    minStd: 5
  });
  if (!match.found) return { found: false, overlap: 0 };
  const overlapPx = Math.round(match.overlap * currSample.scaleToOutput);
  return { found: true, overlap: overlapPx, score: match.score };
}

// Wire controls
el('addImages').onclick = () => el('fileInput').click();
el('emptyAdd').onclick = () => el('fileInput').click();
el('fileInput').onchange = async ev => {
  await handleFiles(ev.target.files, 'picker');
  ev.target.value = '';
};
el('loadDemo').onclick = loadDemoScreenshots;
el('emptyDemo').onclick = loadDemoScreenshots;

el('clearAll').onclick = () => {
  if (!items.length) return;
  const u = ui();
  if (!clearConfirming) {
    clearConfirming = true;
    el('clearAll').classList.add('confirming');
    el('clearAll').textContent = u.clearConfirm;
    clearTimeout(clearConfirmTimer);
    clearConfirmTimer = setTimeout(clearResetState, 3500);
    return;
  }
  const backup = [...items];
  const prevSelected = selectedId;
  clearResetState();
  items = [];
  selectedId = null;
  refreshAll();
  showToast(formatText(u.clearedToast, { n: backup.length }), {
    onUndo: () => {
      items = backup;
      selectedId = prevSelected;
      refreshAll();
      showToast(u.undoneToast);
    }
  });
};

el('resetItem').onclick = () => {
  const item = items[getSelectedIndex()];
  if (!item) return;
  item.topCrop = 0;
  item.bottomCrop = 0;
  item.overlap = 0;
  updateInspector();
  renderThumbList();
  scheduleRender();
};

el('topCropRange').oninput = ev => setCrop('top', Number(ev.target.value));
el('topCropDec').onclick = () => {
  const item = items[getSelectedIndex()];
  if (item) setCrop('top', item.topCrop - 2);
};
el('topCropInc').onclick = () => {
  const item = items[getSelectedIndex()];
  if (item) setCrop('top', item.topCrop + 2);
};

el('bottomCropRange').oninput = ev => setCrop('bottom', Number(ev.target.value));
el('bottomCropDec').onclick = () => {
  const item = items[getSelectedIndex()];
  if (item) setCrop('bottom', item.bottomCrop - 2);
};
el('bottomCropInc').onclick = () => {
  const item = items[getSelectedIndex()];
  if (item) setCrop('bottom', item.bottomCrop + 2);
};

el('overlapRange').oninput = ev => setOverlap(Number(ev.target.value));
el('overlapDec').onclick = () => {
  const item = items[getSelectedIndex()];
  if (item) setOverlap(item.overlap - 2);
};
el('overlapInc').onclick = () => {
  const item = items[getSelectedIndex()];
  if (item) setOverlap(item.overlap + 2);
};

el('autoAlign').onclick = () => {
  const idx = getSelectedIndex();
  if (idx <= 0) return;
  const result = alignPair(idx);
  if (result.found) {
    items[idx].overlap = result.overlap;
    updateInspector();
    renderThumbList();
    scheduleRender();
    showToast(formatText(ui().alignedToast, { px: result.overlap }));
  } else {
    showToast(ui().alignNoneToast);
  }
};

el('autoAlignAll').onclick = () => {
  if (items.length < 2) return;
  let aligned = 0;
  for (let i = 1; i < items.length; i++) {
    const res = alignPair(i);
    if (res.found) {
      items[i].overlap = res.overlap;
      aligned++;
    }
  }
  if (aligned > 0) {
    updateInspector();
    renderThumbList();
    scheduleRender();
    showToast(formatText(ui().alignedAllToast, { n: aligned }));
  } else {
    showToast(ui().alignNoneToast);
  }
};

el('applyAll').onclick = () => {
  const idx = getSelectedIndex();
  const sourceItem = items[idx];
  if (!sourceItem || items.length < 2) return;
  const snapshot = items.map(it => ({ id: it.id, topCrop: it.topCrop, bottomCrop: it.bottomCrop }));
  const topVal = sourceItem.topCrop;
  const botVal = sourceItem.bottomCrop;
  const count = items.length;
  items.forEach((it, i) => {
    const nextTop = i === 0 ? 0 : topVal;
    const nextBot = i === count - 1 ? 0 : botVal;
    const clamped = core.clampCrop({ width: it.width, height: it.height, topCrop: nextTop, bottomCrop: nextBot }, settings.orientation);
    it.topCrop = clamped.topCrop;
    it.bottomCrop = clamped.bottomCrop;
  });
  updateInspector();
  renderThumbList();
  scheduleRender();
  showToast(ui().appliedToast, {
    onUndo: () => {
      for (const snap of snapshot) {
        const target = items.find(it => it.id === snap.id);
        if (target) {
          target.topCrop = snap.topCrop;
          target.bottomCrop = snap.bottomCrop;
        }
      }
      updateInspector();
      renderThumbList();
      scheduleRender();
      showToast(ui().undoneToast);
    }
  });
};

el('dirVertical').onclick = () => {
  if (settings.orientation === 'vertical') return;
  settings.orientation = 'vertical';
  saveSettings();
  reclampAll();
  updateOrientationLabels();
  refreshAll();
};

el('dirHorizontal').onclick = () => {
  if (settings.orientation === 'horizontal') return;
  settings.orientation = 'horizontal';
  saveSettings();
  reclampAll();
  updateOrientationLabels();
  refreshAll();
};

el('toggleSeams').onclick = () => {
  settings.showSeams = !settings.showSeams;
  saveSettings();
  updateOrientationLabels();
  renderSeamGuides();
};

el('zoomToggle').onclick = () => {
  settings.zoomMode = settings.zoomMode === 'actual' ? 'fit' : 'actual';
  saveSettings();
  updateOrientationLabels();
};

el('exportFormat').onchange = ev => {
  settings.format = ev.target.value === 'webp' ? 'webp' : 'png';
  saveSettings();
};

el('bgMode').onchange = ev => {
  const val = ev.target.value;
  settings.background = val === 'transparent' || val === 'dark' ? val : 'white';
  saveSettings();
  scheduleRender();
};

el('webpQuality').oninput = ev => {
  const pct = core.clamp(Number(ev.target.value) || 92, 60, 100);
  settings.quality = Number((pct / 100).toFixed(2));
  el('webpQualityVal').textContent = pct + '%';
  saveSettings();
};

// Export clean image without seam guides or watermark
el('exportBtn').onclick = async () => {
  if (!items.length) return;
  const u = ui();
  const btn = el('exportBtn');
  btn.disabled = true;
  try {
    const layout = core.computeLayout(items, { orientation: settings.orientation });
    const outCanvas = document.createElement('canvas');
    paintToCanvas(outCanvas, layout);

    const mime = settings.format === 'webp' ? 'image/webp' : 'image/png';
    const quality = settings.format === 'webp' ? settings.quality : undefined;
    const blob = await new Promise((resolve, reject) => {
      outCanvas.toBlob(b => (b ? resolve(b) : reject(Error('Blob failed'))), mime, quality);
    });
    const actualFormat = blob.type === 'image/webp' ? 'webp' : 'png';
    const filename = core.buildExportFilename(actualFormat, new Date());

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast(formatText(u.exportedToast, { name: filename, size: core.formatBytes(blob.size) }));
  } catch {
    showToast(u.exportFailed);
  } finally {
    btn.disabled = items.length === 0;
  }
};

// R053: Share tool link tucked cleanly at top of Help dialog
el('shareTool').onclick = async () => {
  const shareUrl = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/stitch-long/'
    : location.origin + location.pathname;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
      showToast(ui().shareCopied);
      return;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = shareUrl;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(ui().shareCopied);
  } catch {
    showToast(shareUrl);
  }
};

// Drag-and-drop file import on viewport (ignoring internal card reorder drags)
const dropZone = el('dropZone');
let dragDepth = 0;
function hasFiles(ev) {
  return Boolean(ev.dataTransfer && [...(ev.dataTransfer.types || [])].includes('Files'));
}
dropZone.addEventListener('dragenter', ev => {
  if (!hasFiles(ev)) return;
  ev.preventDefault();
  dragDepth++;
  el('dropOverlay').hidden = false;
});
dropZone.addEventListener('dragover', ev => {
  if (!hasFiles(ev)) return;
  ev.preventDefault();
});
dropZone.addEventListener('dragleave', ev => {
  if (!hasFiles(ev)) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) el('dropOverlay').hidden = true;
});
dropZone.addEventListener('drop', async ev => {
  if (!hasFiles(ev)) return;
  ev.preventDefault();
  dragDepth = 0;
  el('dropOverlay').hidden = true;
  await handleFiles(ev.dataTransfer.files, 'drop');
});

// Clipboard paste support (Ctrl/Cmd+V)
document.addEventListener('paste', async ev => {
  if (dialog.open) return;
  const clipFiles = [...(ev.clipboardData?.items || [])]
    .filter(item => item.kind === 'file' && item.type.startsWith('image/'))
    .map(item => item.getAsFile())
    .filter(Boolean);
  if (clipFiles.length) {
    ev.preventDefault();
    await handleFiles(clipFiles, 'paste');
  }
});

// Initial paint
updateOrientationLabels();
translate();
refreshAll();
