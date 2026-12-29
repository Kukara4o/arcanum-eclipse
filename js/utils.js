/* ==========================================================================
   utils.js — Core math, geometry, formatting, and safe storage utilities
   ========================================================================== */
(function (global) {
  'use strict';

  const A = (global.ARCANUM = global.ARCANUM || {});

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  const distSq = (x1, y1, x2, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
  };
  const angleBetween = (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1);

  const normalizeAngle = (a) => {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  };

  const randRange = (min, max) => min + Math.random() * (max - min);
  const randInt = (min, max) => Math.floor(randRange(min, max + 1));
  const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Deterministic tile hash for consistent visual variation without flicker
  const tileHash = (tx, ty, seed) => {
    let n = (tx * 374761393 + ty * 668265263 + (seed || 0) * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
  };

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const STORAGE_KEY = 'arcanum_eclipse_save_v2';

  const saveToStorage = (data) => {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  };

  const loadFromStorage = () => {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.version !== 2) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  };

  const clearStorage = () => {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // Ignore storage failures in restricted contexts
    }
  };

  A.Utils = {
    clamp,
    lerp,
    dist,
    distSq,
    angleBetween,
    normalizeAngle,
    randRange,
    randInt,
    pickRandom,
    tileHash,
    escapeHtml,
    STORAGE_KEY,
    saveToStorage,
    loadFromStorage,
    clearStorage
  };
})(window);
