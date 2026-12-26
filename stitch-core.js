'use strict';

// Pure, browser-and-Node-safe layout, crop clamping, seam detection, and settings helpers.
(() => {
  const MIN_VISIBLE_PX = 24;
  const MAX_CANVAS_SIDE = 14000;
  const MAX_CANVAS_PIXELS = 32000000;
  const MIN_GAP_NEG = -600;

  function toInt(value, fallback = 0) {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function sanitizeSettings(raw) {
    const defaults = {
      orientation: 'vertical',
      format: 'png',
      quality: 0.92,
      showSeams: true,
      background: 'transparent',
      zoomMode: 'fit'
    };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
    const orientation = raw.orientation === 'horizontal' ? 'horizontal' : 'vertical';
    const format = raw.format === 'webp' ? 'webp' : 'png';
    const qualityNum = Number(raw.quality);
    const quality = Number.isFinite(qualityNum) ? clamp(qualityNum, 0.5, 1) : 0.92;
    const showSeams = typeof raw.showSeams === 'boolean' ? raw.showSeams : true;
    const background = raw.background === 'white' || raw.background === 'dark' ? raw.background : 'transparent';
    const zoomMode = raw.zoomMode === 'actual' ? 'actual' : 'fit';
    return { orientation, format, quality, showSeams, background, zoomMode };
  }

  function clampCrop(item, orientation = 'vertical') {
    const width = Math.max(1, toInt(item?.width, 1));
    const height = Math.max(1, toInt(item?.height, 1));
    const axis = orientation === 'horizontal' ? width : height;
    const minKeep = Math.min(MIN_VISIBLE_PX, axis);
    const maxTotalCrop = Math.max(0, axis - minKeep);
    let topCrop = clamp(toInt(item?.topCrop, 0), 0, maxTotalCrop);
    let bottomCrop = clamp(toInt(item?.bottomCrop, 0), 0, maxTotalCrop);
    if (topCrop + bottomCrop > maxTotalCrop) {
      bottomCrop = Math.max(0, maxTotalCrop - topCrop);
    }
    return { topCrop, bottomCrop, maxCrop: maxTotalCrop, visibleAxis: axis - topCrop - bottomCrop };
  }

  function computeLayout(items, options = {}) {
    if (!Array.isArray(items) || items.length === 0) {
      return {
        orientation: options.orientation === 'horizontal' ? 'horizontal' : 'vertical',
        rawWidth: 0,
        rawHeight: 0,
        width: 0,
        height: 0,
        exportScale: 1,
        downscaled: false,
        crossSize: 0,
        placements: [],
        seams: []
      };
    }

    const orientation = options.orientation === 'horizontal' ? 'horizontal' : 'vertical';
    const maxSide = Number.isFinite(options.maxSide) && options.maxSide > 0 ? options.maxSide : MAX_CANVAS_SIDE;
    const maxPixels = Number.isFinite(options.maxPixels) && options.maxPixels > 0 ? options.maxPixels : MAX_CANVAS_PIXELS;

    const normalized = items.map(item => {
      const w = Math.max(1, toInt(item.width, 1));
      const h = Math.max(1, toInt(item.height, 1));
      const crop = clampCrop({ width: w, height: h, topCrop: item.topCrop, bottomCrop: item.bottomCrop }, orientation);
      return { id: item.id, width: w, height: h, topCrop: crop.topCrop, bottomCrop: crop.bottomCrop, overlap: toInt(item.overlap, 0) };
    });

    const targetCross = orientation === 'vertical'
      ? Math.max(...normalized.map(it => it.width))
      : Math.max(...normalized.map(it => it.height));

    const rawPlacements = [];
    const rawSeams = [];
    let cursor = 0;

    for (let i = 0; i < normalized.length; i++) {
      const it = normalized[i];
      if (orientation === 'vertical') {
        const scale = targetCross / it.width;
        const sx = 0;
        const sy = it.topCrop;
        const sw = it.width;
        const sh = Math.max(1, it.height - it.topCrop - it.bottomCrop);
        const dw = targetCross;
        const dh = Math.max(1, Math.round(sh * scale));

        let appliedOverlap = 0;
        if (i > 0) {
          const prev = rawPlacements[i - 1];
          const maxOverlap = Math.max(0, Math.min(prev.dh - 1, dh - 1));
          appliedOverlap = clamp(it.overlap, MIN_GAP_NEG, maxOverlap);
          cursor = Math.max(0, cursor - appliedOverlap);
          rawSeams.push({
            index: i,
            prevId: prev.id,
            id: it.id,
            pos: cursor + (appliedOverlap > 0 ? appliedOverlap / 2 : appliedOverlap / 2),
            startPos: cursor,
            endPos: cursor + Math.max(0, appliedOverlap),
            overlap: appliedOverlap
          });
        }

        const dy = cursor;
        rawPlacements.push({ index: i, id: it.id, sx, sy, sw, sh, dx: 0, dy, dw, dh, scale, appliedOverlap, maxOverlap: i > 0 ? Math.max(0, Math.min(rawPlacements[i - 1].dh - 1, dh - 1)) : 0 });
        cursor = dy + dh;
      } else {
        const scale = targetCross / it.height;
        const sx = it.topCrop;
        const sy = 0;
        const sw = Math.max(1, it.width - it.topCrop - it.bottomCrop);
        const sh = it.height;
        const dw = Math.max(1, Math.round(sw * scale));
        const dh = targetCross;

        let appliedOverlap = 0;
        if (i > 0) {
          const prev = rawPlacements[i - 1];
          const maxOverlap = Math.max(0, Math.min(prev.dw - 1, dw - 1));
          appliedOverlap = clamp(it.overlap, MIN_GAP_NEG, maxOverlap);
          cursor = Math.max(0, cursor - appliedOverlap);
          rawSeams.push({
            index: i,
            prevId: prev.id,
            id: it.id,
            pos: cursor + (appliedOverlap > 0 ? appliedOverlap / 2 : appliedOverlap / 2),
            startPos: cursor,
            endPos: cursor + Math.max(0, appliedOverlap),
            overlap: appliedOverlap
          });
        }

        const dx = cursor;
        rawPlacements.push({ index: i, id: it.id, sx, sy, sw, sh, dx, dy: 0, dw, dh, scale, appliedOverlap, maxOverlap: i > 0 ? Math.max(0, Math.min(rawPlacements[i - 1].dw - 1, dw - 1)) : 0 });
        cursor = dx + dw;
      }
    }

    const rawWidth = orientation === 'vertical'
      ? targetCross
      : Math.max(1, ...rawPlacements.map(p => p.dx + p.dw));
    const rawHeight = orientation === 'vertical'
      ? Math.max(1, ...rawPlacements.map(p => p.dy + p.dh))
      : targetCross;

    let exportScale = 1;
    const maxAxis = Math.max(rawWidth, rawHeight);
    if (maxAxis > maxSide) exportScale = Math.min(exportScale, maxSide / maxAxis);
    const totalPixels = rawWidth * rawHeight;
    if (totalPixels > maxPixels) exportScale = Math.min(exportScale, Math.sqrt(maxPixels / totalPixels));

    const downscaled = exportScale < 0.9999;
    const width = Math.max(1, Math.round(rawWidth * exportScale));
    const height = Math.max(1, Math.round(rawHeight * exportScale));

    const placements = rawPlacements.map(p => ({
      ...p,
      dx: p.dx * exportScale,
      dy: p.dy * exportScale,
      dw: p.dw * exportScale,
      dh: p.dh * exportScale
    }));
    const seams = rawSeams.map(s => ({
      ...s,
      pos: s.pos * exportScale,
      startPos: s.startPos * exportScale,
      endPos: s.endPos * exportScale
    }));

    return {
      orientation,
      rawWidth,
      rawHeight,
      width,
      height,
      exportScale,
      downscaled,
      crossSize: targetCross,
      placements,
      seams
    };
  }

  // Convert RGBA ImageData buffer into grayscale strip for fast local seam matching.
  // For horizontal stitching, caller transposes or passes orientation='horizontal'.
  function rgbaToGrayscaleMatrix(rgba, width, height, orientation = 'vertical') {
    if (orientation === 'vertical') {
      const data = new Float32Array(width * height);
      for (let i = 0, p = 0; i < data.length; i++, p += 4) {
        data[i] = rgba[p] * 0.299 + rgba[p + 1] * 0.587 + rgba[p + 2] * 0.114;
      }
      return { cols: width, rows: height, data };
    }
    // Transpose so rows = stitching axis (x), cols = cross axis (y)
    const data = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = (y * width + x) * 4;
        data[x * height + y] = rgba[p] * 0.299 + rgba[p + 1] * 0.587 + rgba[p + 2] * 0.114;
      }
    }
    return { cols: height, rows: width, data };
  }

  // Finds overlap (in strip row units) between the bottom of `prev` and the top of `curr`.
  function findBestOverlap(prev, curr, options = {}) {
    if (!prev || !curr || prev.cols !== curr.cols || prev.cols < 2) {
      return { found: false, overlap: 0, score: Infinity, confidence: 0 };
    }
    const cols = prev.cols;
    const minOverlap = Math.max(6, toInt(options.minOverlap, 10));
    const maxAllowed = Math.floor(Math.min(prev.rows, curr.rows) * 0.72);
    const maxOverlap = Math.min(maxAllowed, toInt(options.maxOverlap, maxAllowed));
    const maxMad = Number.isFinite(options.maxMad) ? options.maxMad : 14;
    const minStd = Number.isFinite(options.minStd) ? options.minStd : 6;

    if (maxOverlap < minOverlap) {
      return { found: false, overlap: 0, score: Infinity, confidence: 0 };
    }

    const colStep = cols > 64 ? 2 : 1;
    function scoreOverlap(ov) {
      const rowStep = ov > 80 ? 2 : 1;
      const startRow = prev.rows - ov;
      let diffSum = 0;
      let sum = 0;
      let sqSum = 0;
      let count = 0;
      for (let r = 0; r < ov; r += rowStep) {
        const pOff = (startRow + r) * cols;
        const cOff = r * cols;
        for (let c = 0; c < cols; c += colStep) {
          const a = prev.data[pOff + c];
          const b = curr.data[cOff + c];
          diffSum += Math.abs(a - b);
          sum += a;
          sqSum += a * a;
          count++;
        }
      }
      if (count === 0) return { mad: Infinity, std: 0 };
      const mean = sum / count;
      const variance = Math.max(0, sqSum / count - mean * mean);
      return { mad: diffSum / count, std: Math.sqrt(variance) };
    }

    let best = { ov: 0, mad: Infinity, std: 0 };
    for (let ov = minOverlap; ov <= maxOverlap; ov += 2) {
      const s = scoreOverlap(ov);
      if (s.std >= minStd && s.mad < best.mad) best = { ov, mad: s.mad, std: s.std };
    }
    if (!Number.isFinite(best.mad)) {
      return { found: false, overlap: 0, score: Infinity, confidence: 0 };
    }
    const refineStart = Math.max(minOverlap, best.ov - 2);
    const refineEnd = Math.min(maxOverlap, best.ov + 2);
    for (let ov = refineStart; ov <= refineEnd; ov++) {
      const s = scoreOverlap(ov);
      if (s.std >= minStd && s.mad < best.mad) best = { ov, mad: s.mad, std: s.std };
    }

    if (best.mad > maxMad) {
      return { found: false, overlap: 0, score: best.mad, confidence: 0 };
    }
    const confidence = clamp(1 - best.mad / (maxMad * 1.4), 0, 1);
    return { found: true, overlap: best.ov, score: Number(best.mad.toFixed(2)), confidence: Number(confidence.toFixed(2)) };
  }

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '0 KB';
    if (n < 1024) return Math.round(n) + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + ' KB';
    return (n / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function buildExportFilename(format = 'png', date = new Date()) {
    const ext = format === 'webp' ? 'webp' : 'png';
    const pad = v => String(v).padStart(2, '0');
    const stamp =
      date.getFullYear() +
      pad(date.getMonth() + 1) +
      pad(date.getDate()) +
      '-' +
      pad(date.getHours()) +
      pad(date.getMinutes());
    return 'stitch-long-' + stamp + '.' + ext;
  }

  function hitTestSeam(layout, posAlongAxis, tolerancePx = 20) {
    if (!layout?.seams?.length) return null;
    let closest = null;
    let bestDist = tolerancePx;
    for (const seam of layout.seams) {
      const dist = Math.abs(posAlongAxis - seam.pos);
      if (dist <= bestDist) {
        bestDist = dist;
        closest = seam;
      }
    }
    return closest;
  }

  const api = {
    MIN_VISIBLE_PX,
    MAX_CANVAS_SIDE,
    MAX_CANVAS_PIXELS,
    MIN_GAP_NEG,
    clamp,
    clampCrop,
    computeLayout,
    rgbaToGrayscaleMatrix,
    findBestOverlap,
    formatBytes,
    buildExportFilename,
    sanitizeSettings,
    hitTestSeam
  };

  if (typeof module !== 'undefined') module.exports = api;
  if (typeof window !== 'undefined') window.StitchCore = api;
})();
