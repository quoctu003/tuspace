// Royal Deck Arcade — Ultra-Realistic Physical Tabletop Edition:
// 1) A♠ Cờ Caro 5 Ô (Carved Walnut Wood Goban + 3D Glossy Obsidian & Ivory Pearl Stones)
// 2) K♠ Dò Mìn (Brushed Steel Tactical Console + 7-Segment LED + 3D Bevel Keycaps & Vector Naval Mines)
// 3) Q♥ Lật Hình Tốc Độ (Velvet Tabletop + Ivory Linen Collector Cards with Bespoke Royal Crest SVGs)
// 4) J♦ Cao Hay Thấp (Emerald Casino Felt + Authentic Multi-Pip 52 French Playing Cards + 3D Clay Chips)
// Pure GPU-composited HTML/CSS/SVG + Procedural Web Audio Foley Acoustics (zero extra <canvas>, zero network calls).

import {
  mountMindGame,
  mountDetectiveGame,
  mountRiddleGame,
  mountLegendGame,
  copyChallengeLink
} from './royal-mind-games.js?v=3d54';
import {
  BAU_CUA_MASCOTS,
  ROYAL_SEAL_META,
  renderBauCuaMascotSvg,
  renderPorcelainBowlSvg,
  renderRoyalSealSvg,
  renderStageBanner,
  renderVictoryBurstSvg,
  esc
} from './royal-game-art.js?v=3d54';
import { getEventCardArtUrl } from './event-themes.js?v=3d54';

export const SUIT_SVG = {
  spade: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C8.6 6.5 3.5 10.3 3.5 14.6c0 2.8 2.1 4.7 4.6 4.7 1.5 0 2.6-.6 3.3-1.8-.2 2-.9 3.6-2.4 5h6c-1.5-1.4-2.2-3-2.4-5 .7 1.2 1.8 1.8 3.3 1.8 2.5 0 4.6-1.9 4.6-4.7C20.5 10.3 15.4 6.5 12 2z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21.5C10 19.7 3.2 14.2 3.2 8.4 3.2 5.2 5.8 2.8 8.9 2.8c1.9 0 3.4 1 3.1 2.4-.3-1.4 1.2-2.4 3.1-2.4 3.1 0 5.7 2.4 5.7 5.6 0 5.8-6.8 11.3-8.8 13.1z"/></svg>',
  diamond: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8c2.3 4.5 5.5 7.9 8.9 10.2-3.4 2.3-6.6 5.7-8.9 10.2-2.3-4.5-5.5-7.9-8.9-10.2C6.5 9.7 9.7 6.3 12 1.8z"/></svg>',
  club: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5a4.1 4.1 0 0 0-4.1 4.1c0 1.4.6 2.5 1.6 3.3a4.1 4.1 0 1 0-2.1 7.5c1.3 0 2.5-.6 3.2-1.7-.2 1.9-.9 3.6-2.4 5.3h7.6c-1.5-1.7-2.2-3.4-2.4-5.3.7 1.1 1.9 1.7 3.2 1.7a4.1 4.1 0 1 0-2.1-7.5c1-.8 1.6-1.9 1.6-3.3A4.1 4.1 0 0 0 12 2.5z"/></svg>'
};

// Authentic traditional French playing card pip coordinates [x%, y%, inverted?]
const PIP_LAYOUTS = {
  2: [[50, 21, 0], [50, 79, 1]],
  3: [[50, 19, 0], [50, 50, 0], [50, 81, 1]],
  4: [[34, 21, 0], [66, 21, 0], [34, 79, 1], [66, 79, 1]],
  5: [[34, 21, 0], [66, 21, 0], [50, 50, 0], [34, 79, 1], [66, 79, 1]],
  6: [[34, 20, 0], [66, 20, 0], [34, 50, 0], [66, 50, 0], [34, 80, 1], [66, 80, 1]],
  7: [[34, 20, 0], [66, 20, 0], [50, 35, 0], [34, 50, 0], [66, 50, 0], [34, 80, 1], [66, 80, 1]],
  8: [[34, 20, 0], [66, 20, 0], [50, 35, 0], [34, 50, 0], [66, 50, 0], [50, 65, 1], [34, 80, 1], [66, 80, 1]],
  9: [[34, 19, 0], [66, 19, 0], [34, 39, 0], [66, 39, 0], [50, 50, 0], [34, 61, 1], [66, 61, 1], [34, 81, 1], [66, 81, 1]],
  10: [[34, 19, 0], [66, 19, 0], [50, 31, 0], [34, 40, 0], [66, 40, 0], [34, 60, 1], [66, 60, 1], [50, 69, 1], [34, 81, 1], [66, 81, 1]]
};

const COURT_CREST_SVG = {
  J: '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" opacity=".18" d="M20 4l13 7v14c0 7-6 11-13 13C13 36 7 32 7 25V11l13-7z"/><path fill="currentColor" d="M20 8l3.5 7 7.5 1-5.5 5.2 1.4 7.6L20 25l-6.9 3.8 1.4-7.6L9 16l7.5-1L20 8z"/></svg>',
  Q: '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" opacity=".18" d="M20 4c8.8 0 16 7.2 16 16s-7.2 16-16 16S4 28.8 4 20 11.2 4 20 4z"/><path fill="currentColor" d="M10 27l2.5-12 5 5 2.5-7 2.5 7 5-5L30 27H10zm1 2.5h18V32H11v-2.5z"/></svg>',
  K: '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" opacity=".18" d="M8 8h24v24H8z"/><path fill="currentColor" d="M19 5h2v4h3v2h-3v3l5 4 4-5 2 11H8l2-11 4 5 5-4v-3h-3V9h3V5zm-9 25h20v3H10v-3z"/></svg>'
};

// Shared Realistic Ivory Linen French Playing Card Renderer (used by both Hi-Lo & Joker 21)
export function renderRealPlayingCard(c, opts = {}) {
  const { hidden = false, size = 'md', dealIdx = 0, extraCls = '', tiltDeg = 0 } = opts;
  const styleParts = [];
  if (dealIdx > 0) styleParts.push(`animation-delay:${dealIdx * 65}ms`);
  if (tiltDeg) styleParts.push(`--card-tilt:${tiltDeg}deg`);
  const styleAttr = styleParts.length ? `style="${styleParts.join(';')}"` : '';

  if (!c && !hidden) {
    return `<div class="real-pcard ${size} empty ${extraCls}"><span>—</span></div>`;
  }
  if (hidden) {
    return `<div class="real-pcard ${size} is-back ${extraCls}" ${styleAttr} aria-label="Lá bài úp">
      <div class="rpcard-back-pattern"><span class="rpcard-back-medallion">♠♥♦♣</span></div>
    </div>`;
  }

  const pipSvg = SUIT_SVG[c.key] || SUIT_SVG.spade;
  const num = Number(c.rank);
  let centerBody = '';

  if (c.rank === 'A') {
    centerBody = `<div class="rpcard-ace-center"><span class="rpcard-ace-pip">${pipSvg}</span></div>`;
  } else if (['J', 'Q', 'K'].includes(c.rank)) {
    const label = c.rank === 'K' ? 'KING' : c.rank === 'Q' ? 'QUEEN' : 'JACK';
    centerBody = `<div class="rpcard-court">
      <span class="rpcard-court-suit top">${pipSvg}</span>
      <span class="rpcard-court-emblem">${COURT_CREST_SVG[c.rank]}</span>
      <strong class="rpcard-court-title">${label}</strong>
      <span class="rpcard-court-suit bot">${pipSvg}</span>
    </div>`;
  } else if (PIP_LAYOUTS[num]) {
    centerBody = `<div class="rpcard-pips">${PIP_LAYOUTS[num].map(([x, y, inv]) =>
      `<i class="rpcard-pip ${inv ? 'inv' : ''}" style="left:${x}%;top:${y}%">${pipSvg}</i>`
    ).join('')}</div>`;
  } else {
    centerBody = `<div class="rpcard-ace-center"><span class="rpcard-ace-pip">${pipSvg}</span></div>`;
  }

  return `<div class="real-pcard ${size} ${c.red ? 'is-red' : 'is-black'} ${extraCls}" ${styleAttr}>
    <span class="rpcard-idx top"><b>${c.rank}</b><i>${pipSvg}</i></span>
    ${centerBody}
    <span class="rpcard-idx bot"><b>${c.rank}</b><i>${pipSvg}</i></span>
  </div>`;
}

const GAME_TABS = [
  ['king', 'Lá I', 1],
  ['ace', 'Lá II', 2],
  ['mind', 'Lá III', 3],
  ['detective', 'Lá IV', 4],
  ['riddle', 'Lá V', 5],
  ['legend', 'Lá VI', 6]
];

export const CARD_ART_MAP = {
  king: 1, caro: 1, drop4: 1, memory: 1, mines: 1,
  ace: 2, joker21: 2, hilo: 2, baucua: 2,
  mind: 3,
  detective: 4,
  riddle: 5,
  legend: 6
};

let rgAutoLabelSeq = 0;
function linkOrphanLabels(root) {
  root.querySelectorAll('label:not([for])').forEach(label => {
    if (label.querySelector('input,select,textarea')) return;
    const scope = label.parentElement;
    const control = scope && [...scope.querySelectorAll('input,select,textarea')].find(el => !el.closest('label'));
    if (!control) return;
    if (!control.id) control.id = 'rg-auto-field-' + (++rgAutoLabelSeq);
    label.htmlFor = control.id;
  });
}

export function renderCardMini(id) {
  const n = CARD_ART_MAP[id] || 1;
  return `<span class="rgame-card-crest" aria-hidden="true"><img src="${getEventCardArtUrl(n)}" alt="" width="39" height="60" decoding="async"></span>`;
}

export function renderTrophyIconSvg() {
  return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>';
}

const SEALS_KEY = 'tuspace-royal-seals-v1';
export function recordRoyalSeal(cardId) {
  try {
    const raw = JSON.parse(localStorage.getItem(SEALS_KEY) || '{}') || {};
    raw[cardId] = (Number(raw[cardId]) || 0) + 1;
    localStorage.setItem(SEALS_KEY, JSON.stringify(raw));
    if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent('tuspace:seals-updated'));
    }
  } catch {}
}

export function getRoyalSealsSummary() {
  let explicit = {};
  let j21 = null;
  try { explicit = JSON.parse(localStorage.getItem(SEALS_KEY) || '{}') || {}; } catch {}
  try { j21 = JSON.parse(localStorage.getItem('tuspace-joker21-score') || 'null'); } catch {}
  const caroW = getBest('caro-wins', 0), d4W = getBest('drop4-wins', 0), memS = getBest('memory-score', 0), mine8 = getBest('mines-8', 0);
  const bcC = getBest('baucua-chips', 200), hlC = getBest('hilo-chips', 100), j21W = Number(j21?.wins) || 0;
  const mindS = getBest('mind', 0), detS = getBest('detective', 0), ridS = getBest('riddle', 0), legS = getBest('legend', 0);

  const items = ROYAL_SEAL_META.map(m => {
    let unlocked = Boolean(explicit[m.id]);
    let record = 'Chưa mở khóa';
    if (m.id === 'king') {
      if (caroW > 0 || d4W > 0 || memS > 0 || mine8 > 0) unlocked = true;
      const parts = [];
      if (caroW) parts.push(`Caro ${caroW} thắng`);
      if (d4W) parts.push(`Thả đồng ${d4W} thắng`);
      if (memS) parts.push(`Lật tranh ${memS}đ`);
      if (mine8) parts.push(`Gỡ mìn ${mine8}s`);
      if (parts.length) record = parts.join(' · ');
      else if (unlocked) record = 'Đã chinh phục';
    } else if (m.id === 'ace') {
      if (j21W > 0 || bcC > 200 || hlC > 100) unlocked = true;
      const bestChips = Math.max(Number(j21?.chips) || 200, bcC, hlC);
      if (unlocked) record = `${j21W ? `Xì Dách ${j21W} thắng · ` : ''}Đỉnh ${bestChips} phỉnh`;
    } else if (m.id === 'mind') {
      if (mindS > 0) unlocked = true;
      if (mindS > 0) record = `Kỷ lục ${mindS} điểm`; else if (unlocked) record = 'Đã giải mã';
    } else if (m.id === 'detective') {
      if (detS > 0) unlocked = true;
      if (detS > 0) record = `Kỷ lục ${detS} điểm`; else if (unlocked) record = 'Đã phá án';
    } else if (m.id === 'riddle') {
      if (ridS > 0) unlocked = true;
      if (ridS > 0) record = `Kỷ lục ${ridS} điểm`; else if (unlocked) record = 'Đã mở khóa';
    } else if (m.id === 'legend') {
      if (legS > 0) unlocked = true;
      if (legS > 0) record = `Kỷ lục ${legS} điểm`; else if (unlocked) record = 'Đã đăng quang';
    }
    return { ...m, unlocked, record };
  });
  return { count: items.filter(x => x.unlocked).length, total: items.length, items };
}

export function triggerVictoryBurst(modal) {
  if (!modal) return;
  const box = modal.querySelector('.jduel-box');
  if (!box) return;
  box.querySelector('.rg-win-burst')?.remove();
  const el = document.createElement('div');
  el.className = 'rg-win-burst';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = renderVictoryBurstSvg();
  box.append(el);
  setTimeout(() => el.remove(), 1150);
}

export function renderSpeakerSvg(muted) {
  return muted
    ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
    : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
}

// ============================================================================
// PROCEDURAL PHYSICAL FOLEY AUDIO ENGINE (Wood, Linen Card, Clay Chip, Steel, Dice)
// ============================================================================
let audioCtx = null;
let noiseBuf = null;
let sfxMuted = false;
try { sfxMuted = localStorage.getItem('tuspace-arcade-mute') === '1'; } catch {}

function ensureAudio() {
  if (sfxMuted || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  if (!noiseBuf) {
    const len = Math.floor(audioCtx.sampleRate * 0.6);
    noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  return audioCtx;
}

function triggerNoiseBurst(ctx, t0, dur, filterType, freq, q, peakGain) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const flt = ctx.createBiquadFilter();
  flt.type = filterType;
  flt.frequency.setValueAtTime(freq, t0);
  flt.Q.setValueAtTime(q, t0);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peakGain, t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.01);
}

function triggerBodyTone(ctx, t0, dur, type, fStart, fEnd, peakGain) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fStart, t0);
  if (fEnd !== fStart) osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t0 + dur);
  g.gain.setValueAtTime(peakGain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.01);
}

export function isArcadeMuted() {
  return sfxMuted;
}
export function toggleArcadeMute() {
  sfxMuted = !sfxMuted;
  try { localStorage.setItem('tuspace-arcade-mute', sfxMuted ? '1' : '0'); } catch {}
  if (!sfxMuted) playTone('chip');
  return sfxMuted;
}
export function playArcadeTone(kind) {
  playTone(kind);
}

function playTone(kind) {
  try {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'stone') {
      // Polished stone clacking onto solid walnut Goban wood
      triggerNoiseBurst(ctx, now, 0.026, 'bandpass', 2150, 3.8, 0.16);
      triggerBodyTone(ctx, now, 0.055, 'triangle', 320, 138, 0.12);
      triggerBodyTone(ctx, now + 0.018, 0.028, 'sine', 920, 610, 0.035);
    } else if (kind === 'card' || kind === 'flip') {
      // Linen card paper sliding & snapping on baize casino felt
      triggerNoiseBurst(ctx, now, 0.062, 'bandpass', 2650, 1.5, 0.11);
      triggerBodyTone(ctx, now + 0.01, 0.042, 'triangle', 580, 260, 0.045);
    } else if (kind === 'chip') {
      // Clay/ceramic casino poker chips clinking together
      triggerBodyTone(ctx, now, 0.075, 'sine', 2680, 2640, 0.055);
      triggerBodyTone(ctx, now, 0.065, 'sine', 4120, 4080, 0.04);
      triggerNoiseBurst(ctx, now, 0.016, 'highpass', 3200, 1.2, 0.06);
      triggerBodyTone(ctx, now + 0.026, 0.055, 'sine', 2940, 2900, 0.03);
    } else if (kind === 'tile' || kind === 'tap') {
      // Tactile steel switch click
      triggerNoiseBurst(ctx, now, 0.018, 'bandpass', 3100, 3.0, 0.09);
      triggerBodyTone(ctx, now, 0.038, 'triangle', 260, 120, 0.07);
    } else if (kind === 'flag') {
      // Mechanical pin latch
      triggerBodyTone(ctx, now, 0.04, 'triangle', 740, 980, 0.06);
      triggerBodyTone(ctx, now + 0.035, 0.045, 'triangle', 1180, 1420, 0.055);
    } else if (kind === 'dice') {
      // Toss whoosh + 3 staggered tabletop bounces synced with 1.36s parabolic arc
      triggerNoiseBurst(ctx, now, 0.09, 'bandpass', 900, 1.1, 0.05);
      [0.96, 1.16, 1.27].forEach((offset, i) => {
        const g = 0.13 * Math.pow(0.58, i);
        triggerNoiseBurst(ctx, now + offset, 0.025, 'bandpass', 1950 + i * 240, 3.2, g);
        triggerBodyTone(ctx, now + offset, 0.048, 'triangle', 290 + i * 40, 130, g * 0.85);
      });
    } else if (kind === 'boom') {
      // Deep naval mine detonation + sub shockwave
      triggerNoiseBurst(ctx, now, 0.46, 'lowpass', 480, 0.9, 0.24);
      triggerBodyTone(ctx, now, 0.42, 'sawtooth', 110, 28, 0.14);
    } else if (kind === 'combo') {
      triggerBodyTone(ctx, now, 0.16, 'triangle', 587.3, 587.3, 0.065);
      triggerBodyTone(ctx, now + 0.065, 0.22, 'triangle', 880, 880, 0.07);
    } else if (kind === 'drop') {
      // Heavy milled brass disc sliding down wooden slot + bottom rail clack & micro-bounce
      triggerNoiseBurst(ctx, now, 0.05, 'bandpass', 1400, 1.8, 0.055);
      triggerNoiseBurst(ctx, now + 0.13, 0.024, 'bandpass', 2250, 3.4, 0.15);
      triggerBodyTone(ctx, now + 0.13, 0.06, 'triangle', 340, 145, 0.12);
      triggerBodyTone(ctx, now + 0.195, 0.035, 'sine', 1680, 1520, 0.045);
    } else if (kind === 'shaker') {
      // Porcelain bowl rattling over three wooden dice
      for (let i = 0; i < 7; i++) {
        triggerNoiseBurst(ctx, now + i * 0.075, 0.05, 'bandpass', 2300 + (i % 3) * 380, 2.2, 0.09);
        triggerBodyTone(ctx, now + i * 0.075 + 0.01, 0.045, 'triangle', 420 + (i % 2) * 120, 190, 0.06);
      }
    } else if (kind === 'stamp') {
      // Rubber stamp thud on paper
      triggerNoiseBurst(ctx, now, 0.05, 'lowpass', 700, 0.8, 0.16);
      triggerBodyTone(ctx, now, 0.11, 'sine', 150, 62, 0.16);
    } else if (kind === 'sparkle') {
      [1318.5, 1760, 2093].forEach((f, i) => triggerBodyTone(ctx, now + i * 0.055, 0.2, 'sine', f, f, 0.045));
    } else if (kind === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        triggerBodyTone(ctx, now + idx * 0.075, 0.34, 'triangle', f, f, 0.07);
      });
    } else if (kind === 'lose') {
      triggerBodyTone(ctx, now, 0.22, 'sawtooth', 235, 130, 0.055);
      triggerBodyTone(ctx, now + 0.12, 0.26, 'triangle', 165, 88, 0.06);
    }
  } catch {}
}

function getBest(key, fallback = 0) {
  try {
    const v = Number(localStorage.getItem('tuspace-best-' + key));
    return Number.isFinite(v) && v > 0 ? v : fallback;
  } catch { return fallback; }
}
function setBest(key, val) {
  try { localStorage.setItem('tuspace-best-' + key, String(val)); } catch {}
}

let activeCleanup = null;
let onSwitchToJoker21 = null;

export function updateModalHtml(modal, html, resetScroll = false) {
  const prevBox = !resetScroll ? modal.querySelector('.jduel-box') : null;
  const prevTop = prevBox ? prevBox.scrollTop : 0;
  const prevMind = !resetScroll ? (modal.querySelector('.mind-grid')?.scrollTop || 0) : 0;
  const prevCipher = !resetScroll ? (modal.querySelector('[data-cryptex-log]')?.scrollTop || 0) : 0;
  modal.innerHTML = html;
  if (!resetScroll) {
    const box = modal.querySelector('.jduel-box');
    if (box && prevTop > 0) box.scrollTop = prevTop;
    const mg = modal.querySelector('.mind-grid');
    if (mg && prevMind > 0) mg.scrollTop = prevMind;
    const cl = modal.querySelector('[data-cryptex-log]');
    if (cl && prevCipher > 0) cl.scrollTop = prevCipher;
  }
}

export function renderArcadeTabs(currentId) {
  const mappedId = ({ drop4: 'king', memory: 'king', mines: 'king', hilo: 'ace', baucua: 'ace' })[currentId] || currentId;
  const seals = getRoyalSealsSummary();
  const unlockedSet = new Set(seals.items.filter(i => i.unlocked).map(i => i.id));
  return `<div class="rgame-tabs" role="tablist" aria-label="Chọn lá bài">${GAME_TABS.map(([id, label, cardN]) =>
    `<button type="button" class="rgame-tab ${id === mappedId ? 'active' : ''} ${unlockedSet.has(id) ? 'is-sealed' : ''}" data-rgame-switch="${id}"><img src="${getEventCardArtUrl(cardN)}" alt="" class="rgame-tab-thumb"><span>${label}</span></button>`
  ).join('')}</div>`;
}

export function renderKingSubbar(active) {
  const items = [['king', 'Cờ Caro cẩm thạch'], ['drop4', 'Cờ thả đồng vàng'], ['memory', 'Lật tranh báu vật'], ['mines', 'Dò thủy lôi thép']];
  return `<div class="rg-subbar king-games-bar"><div class="rg-pills">${items.map(([id, label]) =>
    `<button type="button" class="rg-pill ${id === active ? 'active' : ''}" ${id === active ? '' : `data-rgame-switch="${id}"`}>${label}</button>`).join('')}</div></div>`;
}

function caroBowls(board, active) {
  const b = board.filter(v => v === 1).length, w = board.filter(v => v === 2).length;
  return `<div class="caro-bowls-bar" aria-label="Hai bát đựng quân cờ">
    <span class="caro-bowl black ${active === 1 ? 'active' : ''}"><i class="stone-mini black"></i><span>Quân Đen · đã đặt <b>${b}</b></span></span>
    <span class="caro-bowl white ${active === 2 ? 'active' : ''}"><i class="stone-mini white"></i><span>Quân Trắng · đã đặt <b>${w}</b></span></span>
  </div>`;
}

export function closeRoyalArcade() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
  document.getElementById('royal-arcade-modal')?.classList.remove('open');
}

export function openRoyalGameModal(gameId, switchJokerCb, duelTarget = 0) {
  if (typeof switchJokerCb === 'function') onSwitchToJoker21 = switchJokerCb;
  if (gameId === 'ace' || gameId === 'joker21') {
    closeRoyalArcade();
    onSwitchToJoker21?.(duelTarget);
    return;
  }
  document.getElementById('joker-duel-modal')?.classList.remove('open');

  let modal = document.getElementById('royal-arcade-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'royal-arcade-modal';
    modal.className = 'jduel-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    document.body.append(modal);
    modal.addEventListener('click', e => {
      if (e.target === modal) closeRoyalArcade();
    });
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeRoyalArcade();
      });
    }
  }

  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
  modal.classList.add('open');
  let firstShellPaint = true;

  const renderGenericShell = (innerHtml, titleText, activeTabId, wide = false, kickerText = 'TÚ SPACE ARCANA') => {
    modal.setAttribute('aria-label', titleText);
    updateModalHtml(modal, `
      <div class="jduel-box rgame-box ${wide ? 'wide' : ''} theme-${activeTabId} glass">
        ${renderArcadeTabs(activeTabId)}
        <div class="jduel-head">
          <div class="rgame-head-brand">
            ${renderCardMini(activeTabId)}
            <div>
              <span class="jduel-badge">${kickerText}</span>
              <h3>${titleText}</h3>
            </div>
          </div>
          <div class="rgame-head-right">
            <button type="button" class="jduel-close rgame-trophy-btn" data-rgame-trophies title="Ấn Chương Hoàng Gia" aria-label="Ấn Chương Hoàng Gia">${renderTrophyIconSvg()}</button>
            <button type="button" class="jduel-close" data-rgame-mute aria-label="Bật tắt âm thanh">${renderSpeakerSvg(sfxMuted)}</button>
            <button type="button" class="jduel-close" data-rgame-close aria-label="Đóng">×</button>
          </div>
        </div>
        ${innerHtml}
      </div>
    `, firstShellPaint);
    firstShellPaint = false;
    linkOrphanLabels(modal);
    bindModalShell(modal, activeTabId);
  };

  if (gameId === 'trophies') activeCleanup = mountTrophyHall(modal, renderGenericShell);
  else if (gameId === 'king' || gameId === 'caro') activeCleanup = mountCaro(modal, duelTarget);
  else if (gameId === 'drop4') activeCleanup = mountDrop4(modal);
  else if (gameId === 'baucua') activeCleanup = mountBauCua(modal);
  else if (gameId === 'hilo') activeCleanup = mountHiLo(modal);
  else if (gameId === 'mind') activeCleanup = mountMindGame(modal, renderGenericShell, playTone, duelTarget, recordRoyalSeal, triggerVictoryBurst);
  else if (gameId === 'detective') activeCleanup = mountDetectiveGame(modal, renderGenericShell, playTone, duelTarget, recordRoyalSeal, triggerVictoryBurst);
  else if (gameId === 'riddle') activeCleanup = mountRiddleGame(modal, renderGenericShell, playTone, duelTarget, recordRoyalSeal, triggerVictoryBurst);
  else if (gameId === 'legend') activeCleanup = mountLegendGame(modal, renderGenericShell, playTone, duelTarget, recordRoyalSeal, triggerVictoryBurst);
  else if (gameId === 'mines') activeCleanup = mountMines(modal);
  else if (gameId === 'memory') activeCleanup = mountMemory(modal);
  else activeCleanup = mountCaro(modal, duelTarget);
}

function mountTrophyHall(modal, renderShell) {
  const sum = getRoyalSealsSummary();
  const pct = Math.round((sum.count / Math.max(1, sum.total)) * 100);
  renderShell(`
    <div class="rg-stage-card royal-trophy-hall">
      <div class="trophy-hall-head">
        <div>
          <span class="rg-kicker">Bộ sưu tập chiến tích cá nhân</span>
          <h4 class="trophy-hall-title">Đã khai mở ${sum.count}/${sum.total} Ấn Chương Hoàng Gia</h4>
        </div>
        <b class="trophy-hall-pct">${pct}%</b>
      </div>
      <div class="trophy-progress-bar"><i style="width:${pct}%"></i></div>
      <div class="royal-seals-grid">
        ${sum.items.map(it => `<div class="royal-seal-card ${it.unlocked ? 'unlocked' : 'locked'}">
          <div class="royal-seal-emblem">${renderRoyalSealSvg(it.id, it.unlocked)}</div>
          <div class="royal-seal-meta">
            <span class="royal-seal-roman">Lá ${it.roman} · ${it.unlocked ? 'ĐÃ CHINH PHỤC' : 'ĐANG ẤP Ủ'}</span>
            <strong>${esc(it.title)}</strong>
            <small>${esc(it.record)}</small>
          </div>
          <button type="button" class="btn ${it.unlocked ? '' : 'main'} royal-seal-play" data-rgame-switch="${it.id}">Mở lá ${it.roman}</button>
        </div>`).join('')}
      </div>
    </div>
  `, 'Điện Ấn Chương Hoàng Gia', 'trophies', true, 'TÚ SPACE · BẢNG CHIẾN TÍCH 6 LÁ BÀI');
  return null;
}

function bindModalShell(modal, currentId) {
  modal.querySelector('[data-rgame-close]')?.addEventListener('click', closeRoyalArcade);
  modal.querySelector('[data-rgame-trophies]')?.addEventListener('click', () => {
    playTone('sparkle');
    openRoyalGameModal('trophies', onSwitchToJoker21);
  });
  modal.querySelector('[data-rgame-mute]')?.addEventListener('click', e => {
    toggleArcadeMute();
    e.currentTarget.innerHTML = renderSpeakerSvg(sfxMuted);
  });
  modal.querySelectorAll('[data-rgame-switch]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.rgameSwitch;
      if (next && next !== currentId) {
        playTone('card');
        openRoyalGameModal(next, onSwitchToJoker21);
      }
    });
  });
}

// ============================================================================
// 1. A♠ CỜ CARO 5 Ô — CARVED WALNUT WOOD GOBAN & 3D OBSIDIAN/PEARL STONES
// ============================================================================
const HOSHI_POINTS = new Set(['3,3', '3,7', '5,5', '7,3', '7,7']);

function mountCaro(modal, duelTarget = 0) {
  const N = 11;
  let board = Array(N * N).fill(0); // 0 empty, 1 Black, 2 White
  let history = [];
  let winCells = new Set();
  let lastIdx = -1;
  let freshIdx = -1;
  let hintIdx = -1;
  let finished = false;
  let aiThinking = false;
  let hardMode = true;
  let twoPlayer = false;
  let dailyMode = false;
  let puzzleIdx = new Date().getDate() % 5;
  let turn = 1; // for 2-player mode
  let playerWins = getBest('caro-wins', 0);
  let aiWins = 0;
  let aiTimer = 0;
  let firstPaint = true;
  let status = duelTarget > 0
    ? `Thách đấu Vua Bàn Cờ: Đánh bại AI Cao Thủ hoặc phá mốc ${duelTarget} điểm!`
    : 'Quân Đen đi trước — Nối 5 quân liên tiếp trên mặt bàn gỗ để chiến thắng!';

  const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

  function findWinLine(who) {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (board[r * N + c] !== who) continue;
        for (const [dr, dc] of DIRS) {
          const prevR = r - dr, prevC = c - dc;
          if (prevR >= 0 && prevR < N && prevC >= 0 && prevC < N && board[prevR * N + prevC] === who) continue;
          const cells = [r * N + c];
          let nr = r + dr, nc = c + dc;
          while (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr * N + nc] === who) {
            cells.push(nr * N + nc);
            nr += dr; nc += dc;
          }
          if (cells.length >= 5) return cells;
        }
      }
    }
    return null;
  }

  function scorePoint(r, c, who) {
    let total = 0;
    for (const [dr, dc] of DIRS) {
      let count = 1, openEnds = 0;
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr * N + nc] === who) { count++; nr += dr; nc += dc; }
      if (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr * N + nc] === 0) openEnds++;
      nr = r - dr; nc = c - dc;
      while (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr * N + nc] === who) { count++; nr -= dr; nc -= dc; }
      if (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr * N + nc] === 0) openEnds++;

      if (count >= 5) total += 1000000;
      else if (count === 4 && openEnds === 2) total += 120000;
      else if (count === 4 && openEnds === 1) total += 18000;
      else if (count === 3 && openEnds === 2) total += 9500;
      else if (count === 3 && openEnds === 1) total += 900;
      else if (count === 2 && openEnds === 2) total += 360;
      else if (count === 2 && openEnds === 1) total += 60;
      else if (openEnds > 0) total += 12;
    }
    return total;
  }

  function pickAiMove() {
    const center = Math.floor(N / 2);
    if (history.length === 0) return center * N + center;
    let bestIdx = -1, bestVal = -1;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const idx = r * N + c;
        if (board[idx] !== 0) continue;
        let near = false;
        for (let rr = Math.max(0, r - 2); rr <= Math.min(N - 1, r + 2) && !near; rr++) {
          for (let cc = Math.max(0, c - 2); cc <= Math.min(N - 1, c + 2); cc++) {
            if (board[rr * N + cc] !== 0) { near = true; break; }
          }
        }
        if (!near) continue;
        const atk = scorePoint(r, c, 2);
        const def = scorePoint(r, c, 1);
        const distBias = (N - (Math.abs(r - center) + Math.abs(c - center))) * 6;
        const noise = hardMode ? Math.random() * 14 : Math.random() * 1600;
        const weightDef = hardMode ? 1.08 : 0.72;
        const score = (atk >= 1000000 ? 2000000 : 0) + (def >= 1000000 ? 1500000 : 0) + atk + def * weightDef + distBias + noise;
        if (score > bestVal) { bestVal = score; bestIdx = idx; }
      }
    }
    return bestIdx >= 0 ? bestIdx : board.findIndex(v => v === 0);
  }

  // 5 Mathematically verified Gomoku Double-Open-Four (Song Tứ) tactical forks on 11x11 Goban
  const CARO_PUZZLES = [
    { name: 'Song Tứ Chính Tâm', b: [[5,3],[5,4],[5,6],[4,5],[6,5],[7,5]], w: [[4,3],[4,4],[6,4],[6,6],[7,4],[3,6]], key: [5,5], msg: 'Thế 1 · Song Tứ Chính Tâm: Quân Đen đi 1 nước mở 2 đường Tứ Mở không thể cản!' },
    { name: 'Xuyên Tâm Phá Vây', b: [[3,3],[4,4],[6,6],[5,4],[5,6],[5,7]], w: [[3,5],[4,5],[6,5],[7,5],[4,6],[6,4]], key: [5,5], msg: 'Thế 2 · Xuyên Tâm Phá Vây: Vừa chặn nước Ngũ của Trắng vừa tung Song Tứ chéo-ngang!' },
    { name: 'Bẫy Cánh Phượng', b: [[6,4],[5,5],[3,7],[3,6],[5,6],[6,6]], w: [[4,4],[4,5],[4,7],[4,8],[5,4],[6,5]], key: [4,6], msg: 'Thế 3 · Bẫy Cánh Phượng: Hóa giải đòn sát cục Hàng 5 và phản công Song Tứ Cột 7!' },
    { name: 'Tứ Trục Lệch Pha', b: [[6,3],[6,5],[6,6],[4,2],[5,3],[7,5]], w: [[4,4],[5,4],[7,4],[8,4],[5,5],[5,6]], key: [6,4], msg: 'Thế 4 · Tứ Trục Lệch Pha: Khóa đứng Cột 5 của Trắng đồng thời mở Song Tứ chéo!' },
    { name: 'Song Kiếm Hợp Bích', b: [[4,4],[6,6],[7,7],[3,7],[4,6],[6,4]], w: [[5,3],[5,4],[5,6],[5,7],[4,5],[6,5]], key: [5,5], msg: 'Thế 5 · Song Kiếm Hợp Bích: Chặn chính diện Hàng 6, bung hai đường chéo Tứ Mở!' }
  ];

  function loadDailyEndgame(nextIdx = puzzleIdx) {
    if (aiTimer) clearTimeout(aiTimer);
    puzzleIdx = ((nextIdx % CARO_PUZZLES.length) + CARO_PUZZLES.length) % CARO_PUZZLES.length;
    board = Array(N * N).fill(0);
    history = [];
    winCells = new Set();
    lastIdx = -1;
    freshIdx = -1;
    hintIdx = -1;
    finished = false;
    aiThinking = false;
    twoPlayer = false;
    dailyMode = true;
    const p = CARO_PUZZLES[puzzleIdx];
    p.b.forEach(([r, c]) => { board[r * N + c] = 1; });
    p.w.forEach(([r, c]) => { board[r * N + c] = 2; });
    status = p.msg;
    paint();
  }

  function resetRound() {
    if (aiTimer) clearTimeout(aiTimer);
    board = Array(N * N).fill(0);
    history = [];
    winCells = new Set();
    lastIdx = -1;
    freshIdx = -1;
    hintIdx = -1;
    finished = false;
    aiThinking = false;
    dailyMode = false;
    turn = 1;
    status = twoPlayer
      ? 'Chế độ 2 Người: Lượt Quân Đen đi trước!'
      : 'Quân Đen đi trước — Nối 5 quân liên tiếp trên mặt bàn gỗ để chiến thắng!';
    paint();
  }

  function suggestPlayerMove() {
    if (finished || aiThinking) return;
    let bestCell = -1, bestVal = -1;
    const center = Math.floor(N / 2);
    if (!board.some(v => v !== 0)) bestCell = center * N + center;
    else {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const idx = r * N + c;
          if (board[idx] !== 0) continue;
          const val = scorePoint(r, c, 1) * 1.15 + scorePoint(r, c, 2);
          if (val > bestVal) { bestVal = val; bestCell = idx; }
        }
      }
    }
    hintIdx = bestCell;
    if (hintIdx >= 0) {
      const r = Math.floor(hintIdx / N) + 1, c = (hintIdx % N) + 1;
      status = `Gợi ý chiến thuật: Đánh vào giao điểm Hàng ${r} – Cột ${c} (đang sáng viền vàng)!`;
      playTone('chip');
      paint();
    }
  }

  function undoMove() {
    if (aiThinking || finished || history.length === 0) return;
    const steps = history.length >= 2 ? 2 : 1;
    for (let i = 0; i < steps; i++) {
      const m = history.pop();
      if (m != null) board[m] = 0;
    }
    lastIdx = history.length ? history[history.length - 1] : -1;
    freshIdx = -1;
    status = 'Đã rút lại nước vừa đi — Tới lượt Quân Đen của bạn!';
    playTone('tile');
    paint();
  }

  function handleCellClick(idx) {
    if (finished || aiThinking || board[idx] !== 0) return;
    hintIdx = -1;
    if (twoPlayer) {
      board[idx] = turn;
      history.push(idx);
      lastIdx = idx;
      freshIdx = idx;
      playTone('stone');
      const wLine = findWinLine(turn);
      if (wLine) {
        finished = true;
        winCells = new Set(wLine);
        status = `Quân ${turn === 1 ? 'Đen' : 'Trắng'} nối đủ 5 quân giành chiến thắng!`;
        playTone('win');
      } else if (!board.includes(0)) {
        finished = true;
        status = 'Hòa cờ — Mặt bàn gỗ đã kín quân!';
      } else {
        turn = turn === 1 ? 2 : 1;
        status = `Tới lượt Quân ${turn === 1 ? 'Đen ' : 'Trắng '}!`;
      }
      paint();
      return;
    }
    board[idx] = 1;
    history.push(idx);
    lastIdx = idx;
    freshIdx = idx;
    playTone('stone');

    const pWin = findWinLine(1);
    if (pWin) {
      finished = true;
      winCells = new Set(pWin);
      playerWins++;
      setBest('caro-wins', playerWins);
      recordRoyalSeal('king');
      status = dailyMode
        ? `Phá thế tuyệt diệu! Bạn đã giải thành công "${CARO_PUZZLES[puzzleIdx].name}"!`
        : 'Tuyệt kỹ! 5 quân Đen nối liền mạch chiến thắng Tú AI!';
      playTone('win');
      paint();
      triggerVictoryBurst(modal);
      return;
    }
    if (!board.includes(0)) {
      finished = true;
      status = 'Hòa cờ — Mặt bàn gỗ đã kín quân!';
      paint();
      return;
    }

    aiThinking = true;
    status = 'Tú AI đang ngắm thế cờ...';
    paint();

    aiTimer = setTimeout(() => {
      aiThinking = false;
      const aiIdx = pickAiMove();
      if (aiIdx >= 0) {
        board[aiIdx] = 2;
        history.push(aiIdx);
        lastIdx = aiIdx;
        freshIdx = aiIdx;
        playTone('stone');
        const aWin = findWinLine(2);
        if (aWin) {
          finished = true;
          winCells = new Set(aWin);
          aiWins++;
          status = 'Tú AI đã khép 5 quân Trắng! Bấm Ván mới để tái đấu!';
          playTone('lose');
        } else if (!board.includes(0)) {
          finished = true;
          status = 'Hòa cờ — Thế trận ngang tài ngang sức!';
        } else {
          status = 'Tới lượt bạn (Quân Đen) — Chặn hai đầu hoặc tạo nước đôi!';
        }
      }
      paint();
    }, 240);
  }

  function paint() {
    modal.setAttribute('aria-label', 'THE KING · Vua Bàn Cờ');
    updateModalHtml(modal, `
      <div class="jduel-box rgame-box glass">
        ${renderArcadeTabs('king')}
        <div class="jduel-head">
          <div class="rgame-head-brand">
            ${renderCardMini('king')}
            <div>
              <span class="jduel-badge">Lá bài I · Kỳ đài chiến thuật</span>
              <h3>Cờ Caro Đá Cẩm Thạch 11×11</h3>
            </div>
          </div>
          <div class="rgame-head-right">
            <span class="jduel-streak"><i class="stone-mini black"></i> <b>${playerWins}</b> – <b>${aiWins}</b> <i class="stone-mini white"></i></span>
            <button type="button" class="jduel-close rgame-trophy-btn" data-rgame-trophies title="Ấn Chương Hoàng Gia" aria-label="Ấn Chương Hoàng Gia">${renderTrophyIconSvg()}</button>
            <button type="button" class="jduel-close" data-rgame-mute aria-label="Bật tắt âm thanh">${renderSpeakerSvg(sfxMuted)}</button>
            <button type="button" class="jduel-close" data-rgame-close aria-label="Đóng">×</button>
          </div>
        </div>
        ${renderStageBanner('king', 'Phòng cờ gỗ óc chó')}
        ${renderKingSubbar('king')}
        <div class="rg-subbar">
          <div class="rg-pills">
            <button type="button" class="rg-pill ${!twoPlayer && !dailyMode ? 'active' : ''}" data-king-vs-ai="1">Đấu với máy</button>
            <button type="button" class="rg-pill ${twoPlayer ? 'active' : ''}" data-king-2p="1">2 người chơi</button>
            <button type="button" class="rg-pill ${dailyMode ? 'active' : ''}" data-king-daily="1">Thế cờ hôm nay</button>
          </div>
        </div>
        ${dailyMode ? `<div class="rg-subbar" style="margin-top:-4px"><div class="rg-pills">${CARO_PUZZLES.map((pz, idx) =>
          `<button type="button" class="rg-pill ${idx === puzzleIdx ? 'active' : ''}" data-caro-puzzle="${idx}">Thế ${idx + 1}</button>`
        ).join('')}</div></div>` : ''}

        <div class="jduel-status ${finished && winCells.size ? 'is-highlight' : ''}">${status}</div>

        ${caroBowls(board, finished ? 0 : twoPlayer ? turn : (aiThinking ? 2 : 1))}
        <div class="caro-board-wrap">
          <div class="caro-wood-frame">
            <div class="caro-grid" role="grid" aria-label="Bàn cờ gỗ Caro 11x11">
              ${board.map((v, i) => {
                const r = Math.floor(i / N), c = i % N;
                const edgeCls = [
                  r === 0 ? 'edge-t' : '',
                  r === N - 1 ? 'edge-b' : '',
                  c === 0 ? 'edge-l' : '',
                  c === N - 1 ? 'edge-r' : ''
                ].filter(Boolean).join(' ');
                const isHoshi = HOSHI_POINTS.has(`${r},${c}`);
                const cls = v === 1 ? 'x' : v === 2 ? 'o' : '';
                const hintStyle = i === hintIdx ? 'style="box-shadow:inset 0 0 0 2.5px #fbbf24;background:rgba(251,191,36,.28);border-radius:50%"' : '';
                const stoneHtml = v === 1
                  ? `<span class="caro-stone black ${i === freshIdx ? 'just-placed' : ''}"></span>`
                  : v === 2
                    ? `<span class="caro-stone white ${i === freshIdx ? 'just-placed' : ''}"></span>`
                    : (isHoshi ? '<i class="caro-hoshi" aria-hidden="true"></i>' : '');
                return `<button type="button" class="caro-cell ${edgeCls} ${cls} ${i === lastIdx ? 'is-last' : ''} ${winCells.has(i) ? 'is-win' : ''}" ${hintStyle} data-caro-idx="${i}" aria-label="Giao điểm ${r + 1}-${c + 1}">${stoneHtml}</button>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="jduel-actions">
          ${!twoPlayer && !dailyMode ? `<button type="button" class="btn ${hardMode ? 'main' : ''}" data-caro-mode>${hardMode ? 'Mức khó: Cao thủ' : 'Mức khó: Thư giãn'}</button>` : ''}
          <button type="button" class="btn" data-caro-hint ${finished || aiThinking ? 'disabled' : ''}>Gợi ý nước đi</button>
          <button type="button" class="btn" data-caro-undo ${history.length === 0 || aiThinking || finished ? 'disabled' : ''}>Đi lại</button>
          <button type="button" class="btn ${finished ? 'main' : ''}" data-caro-reset>${dailyMode ? 'Bày lại thế cờ' : 'Ván mới'}</button>
          ${dailyMode && finished && winCells.size ? `<button type="button" class="btn main" data-caro-next-puzzle="1">Thế tiếp theo →</button>` : ''}
          <button type="button" class="btn" data-caro-duel>Thách đấu</button>
        </div>
      </div>
    `, firstPaint);
    firstPaint = false;
    bindModalShell(modal, 'king');
    modal.querySelectorAll('[data-caro-idx]').forEach(el => {
      el.addEventListener('click', () => handleCellClick(Number(el.dataset.caroIdx)));
    });
    modal.querySelector('[data-caro-mode]')?.addEventListener('click', () => {
      hardMode = !hardMode;
      playTone('tile');
      resetRound();
    });
    modal.querySelector('[data-king-vs-ai]')?.addEventListener('click', () => { twoPlayer = false; playTone('tap'); resetRound(); });
    modal.querySelector('[data-king-2p]')?.addEventListener('click', () => { twoPlayer = true; playTone('tap'); resetRound(); });
    modal.querySelector('[data-king-daily]')?.addEventListener('click', () => { playTone('card'); loadDailyEndgame(puzzleIdx); });
    modal.querySelectorAll('[data-caro-puzzle]').forEach(el => {
      el.addEventListener('click', () => { playTone('card'); loadDailyEndgame(Number(el.dataset.caroPuzzle)); });
    });
    modal.querySelector('[data-caro-next-puzzle]')?.addEventListener('click', () => { playTone('card'); loadDailyEndgame(puzzleIdx + 1); });
    modal.querySelector('[data-caro-hint]')?.addEventListener('click', suggestPlayerMove);
    modal.querySelector('[data-caro-undo]')?.addEventListener('click', undoMove);
    modal.querySelector('[data-caro-reset]')?.addEventListener('click', () => {
      playTone('tile');
      if (dailyMode) loadDailyEndgame(puzzleIdx); else resetRound();
    });
    modal.querySelector('[data-caro-duel]')?.addEventListener('click', async () => {
      await copyChallengeLink('king', Math.max(50, playerWins * 25), 'THE KING · Vua Bàn Cờ');
      status = 'Đã sao chép Link Thách Đấu Cờ gửi bạn bè qua Zalo / Messenger!';
      playTone('chip');
      paint();
    });
  }

  paint();
  return () => { if (aiTimer) clearTimeout(aiTimer); };
}

// ============================================================================
// 2. K♠ DÒ MÌN — BRUSHED STEEL TACTICAL CONSOLE, LED DISPLAY & VECTOR MINES
// ============================================================================
const SVG_NAVAL_MINE = `<svg class="mine-svg" viewBox="0 0 32 32" aria-hidden="true">
  <defs>
    <radialGradient id="mgBody" cx="35%" cy="32%" r="65%">
      <stop offset="0%" stop-color="#64748b"/><stop offset="48%" stop-color="#1e293b"/><stop offset="100%" stop-color="#020617"/>
    </radialGradient>
  </defs>
  <g stroke="#475569" stroke-width="2.4" stroke-linecap="round">
    <line x1="16" y1="2" x2="16" y2="30"/><line x1="2" y1="16" x2="30" y2="16"/>
    <line x1="6" y1="6" x2="26" y2="26"/><line x1="26" y1="6" x2="6" y2="26"/>
  </g>
  <circle cx="16" cy="16" r="9.5" fill="url(#mgBody)" stroke="#94a3b8" stroke-width="1"/>
  <circle cx="13" cy="13" r="2.6" fill="#fff" opacity=".45"/>
  <circle cx="16" cy="16" r="2.6" fill="#ef4444"/>
</svg>`;

const SVG_TACTICAL_FLAG = `<svg class="flag-svg" viewBox="0 0 32 32" aria-hidden="true">
  <path d="M9 27h14" stroke="#94a3b8" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M12 6v20" stroke="#e2e8f0" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M13 6.5L26 11.5 13 17V6.5z" fill="#ef4444" stroke="#fca5a5" stroke-width=".8"/>
</svg>`;

function mountMines(modal) {
  let size = 8, bombTotal = 10;
  let mines = [], open = [], flagged = [], adj = [];
  let newlyOpened = new Set();
  let started = false, finished = false, won = false, boomIdx = -1;
  let flagMode = false;
  let elapsed = 0, clock = 0;
  let firstPaint = true;

  const bestKey = () => `mines-${size}`;
  const pad3 = n => String(Math.max(0, Math.min(999, n))).padStart(3, '0');

  function neighbors(idx) {
    const r = Math.floor(idx / size), c = idx % size, out = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push(nr * size + nc);
      }
    }
    return out;
  }

  function initGrid() {
    if (clock) { clearInterval(clock); clock = 0; }
    const total = size * size;
    mines = Array(total).fill(false);
    open = Array(total).fill(false);
    flagged = Array(total).fill(false);
    adj = Array(total).fill(0);
    newlyOpened = new Set();
    started = false;
    finished = false;
    won = false;
    boomIdx = -1;
    elapsed = 0;
    paint();
  }

  function placeBombs(safeIdx) {
    const safeZone = new Set([safeIdx, ...neighbors(safeIdx)]);
    const candidates = [];
    for (let i = 0; i < size * size; i++) {
      if (!safeZone.has(i)) candidates.push(i);
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    for (let k = 0; k < bombTotal && k < candidates.length; k++) mines[candidates[k]] = true;
    for (let i = 0; i < size * size; i++) {
      if (!mines[i]) adj[i] = neighbors(i).filter(n => mines[n]).length;
    }
  }

  function floodReveal(startIdx) {
    const stack = [startIdx];
    while (stack.length) {
      const cur = stack.pop();
      if (open[cur] || flagged[cur]) continue;
      open[cur] = true;
      newlyOpened.add(cur);
      if (mines[cur]) {
        boomIdx = cur;
        finished = true;
        won = false;
        if (clock) { clearInterval(clock); clock = 0; }
        playTone('boom');
        return;
      }
      if (adj[cur] === 0) {
        for (const nb of neighbors(cur)) {
          if (!open[nb] && !flagged[nb] && !mines[nb]) stack.push(nb);
        }
      }
    }
  }

  function checkVictory() {
    if (finished) return;
    const safeCount = size * size - bombTotal;
    const openedSafe = open.filter((v, i) => v && !mines[i]).length;
    if (openedSafe === safeCount) {
      finished = true;
      won = true;
      if (clock) { clearInterval(clock); clock = 0; }
      mines.forEach((m, i) => { if (m) flagged[i] = true; });
      const prev = getBest(bestKey(), 0);
      if (!prev || elapsed < prev) setBest(bestKey(), elapsed);
      recordRoyalSeal('king');
      playTone('win');
      setTimeout(() => triggerVictoryBurst(modal), 30);
    }
  }

  function toggleFlag(idx) {
    if (finished || open[idx]) return;
    newlyOpened.clear();
    flagged[idx] = !flagged[idx];
    playTone('flag');
    paint();
  }

  function clickCell(idx) {
    if (finished) return;
    newlyOpened.clear();
    if (open[idx]) {
      if (adj[idx] > 0) {
        const nbs = neighbors(idx);
        const fCount = nbs.filter(n => flagged[n]).length;
        if (fCount === adj[idx]) {
          let changed = false;
          for (const n of nbs) {
            if (finished) break;
            if (!open[n] && !flagged[n]) { floodReveal(n); changed = true; }
          }
          if (changed) {
            if (!finished) { playTone('tile'); checkVictory(); }
            paint();
          }
        }
      }
      return;
    }
    if (flagMode) { toggleFlag(idx); return; }
    if (flagged[idx]) return;

    if (!started) {
      started = true;
      placeBombs(idx);
      clock = setInterval(() => {
        elapsed++;
        const el = modal.querySelector('[data-mines-timer]');
        if (el) el.textContent = pad3(elapsed);
      }, 1000);
    }
    floodReveal(idx);
    if (!finished) {
      playTone('tile');
      checkVictory();
    }
    paint();
  }

  function paint() {
    modal.setAttribute('aria-label', 'Dò Mìn Hoàng Gia');
    const remBombs = Math.max(0, bombTotal - flagged.filter(Boolean).length);
    const best = getBest(bestKey(), 0);
    const FACE = {
      win: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5" fill="#16a34a" stroke="#bbf7d0"/><path d="M7 10h3M14 10h3M8 14.5c2.5 3 5.5 3 8 0" /></svg>',
      boom: '<svg viewBox="0 0 24 24" width="22" height="22" fill="#ef4444" stroke="#fde68a" stroke-width="1.4"><path d="M12 2l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z"/></svg>',
      flag: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"><path d="M7 21V4"/><path d="M7 5l11 4-11 5z" fill="#ef4444" stroke="#fca5a5"/></svg>',
      play: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5" fill="#f59e0b" stroke="#fde68a"/><path d="M8 10h.01M16 10h.01M8.5 15c2 2 5 2 7 0"/></svg>'
    };
    const faceIcon = finished ? (won ? FACE.win : FACE.boom) : (flagMode ? FACE.flag : FACE.play);
    const status = !started
      ? 'Bấm bất kỳ ô thép nào để dò sóng — Ô đầu tiên luôn an toàn 100%!'
      : finished
        ? (won ? `Gỡ sạch bãi mìn trong ${elapsed}s! Chuẩn xác tuyệt đối!` : 'Kích nổ thủy lôi! Bấm mặt đồng hồ giữa hoặc Ván mới để gỡ lại!')
        : (flagMode ? 'Chế độ Cắm Cờ — Chạm vào ô nghi có mìn để khóa chốt an toàn!' : 'Chạm để mở nắp ô (nhấn giữ hoặc chuột phải để cắm cờ)');

    updateModalHtml(modal, `
      <div class="jduel-box rgame-box glass ${boomIdx >= 0 ? 'rgame-shake' : ''}">
        ${renderArcadeTabs('mines')}
        <div class="jduel-head">
          <div class="rgame-head-brand">
            ${renderCardMini('king')}
            <div>
              <span class="jduel-badge">Lá bài I · Bàn điều khiển gỡ mìn thép</span>
              <h3>Bãi Thủy Lôi Chiến Thuật ${size}×${size}</h3>
            </div>
          </div>
          <div class="rgame-head-right">
            ${best ? `<span class="jduel-streak">Kỷ lục: <b>${best}s</b></span>` : ''}
            <button type="button" class="jduel-close rgame-trophy-btn" data-rgame-trophies title="Ấn Chương Hoàng Gia" aria-label="Ấn Chương Hoàng Gia">${renderTrophyIconSvg()}</button>
            <button type="button" class="jduel-close" data-rgame-mute aria-label="Âm thanh">${renderSpeakerSvg(sfxMuted)}</button>
            <button type="button" class="jduel-close" data-rgame-close aria-label="Đóng">×</button>
          </div>
        </div>

        ${renderStageBanner('king', 'Bàn điều khiển thủy lôi')}
        ${renderKingSubbar('mines')}
        <div class="jduel-status ${won ? 'is-highlight' : ''}">${status}</div>

        <div class="mines-board-wrap">
          <div class="mines-chassis">
            <div class="mines-led-bar">
              <div class="mines-led-screen" title="Số mìn còn lại">${pad3(remBombs)}</div>
              <button type="button" class="mines-reset-bevel" data-mines-face aria-label="Ván mới">${faceIcon}</button>
              <div class="mines-led-screen" data-mines-timer title="Thời gian (giây)">${pad3(elapsed)}</div>
            </div>
            <div class="mines-grid" style="--msize:${size}" role="grid" aria-label="Bàn Dò Mìn">
              ${open.map((isOpen, i) => {
                let inner = '', cls = '';
                if (isOpen) {
                  if (mines[i]) { inner = SVG_NAVAL_MINE; cls = 'open boom'; }
                  else {
                    inner = adj[i] > 0 ? `<b>${adj[i]}</b>` : '';
                    cls = `open n${adj[i]} ${newlyOpened.has(i) ? 'just-opened' : ''}`;
                  }
                } else if (finished && mines[i]) {
                  inner = flagged[i] ? SVG_TACTICAL_FLAG : SVG_NAVAL_MINE;
                  cls = flagged[i] ? 'flagged defused' : 'open mine-reveal';
                } else if (finished && flagged[i] && !mines[i]) {
                  inner = '<span class="wrong-x">✕</span>';
                  cls = 'open wrong-flag';
                } else if (flagged[i]) {
                  inner = SVG_TACTICAL_FLAG;
                  cls = 'flagged';
                }
                return `<button type="button" class="mines-cell ${cls}" data-mine-idx="${i}" aria-label="Ô ${i + 1}">${inner}</button>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="jduel-actions">
          <button type="button" class="btn ${flagMode ? 'main' : ''}" data-mines-flagmode>${flagMode ? 'Đang bật: Cắm cờ' : 'Đang bật: Mở ô'}</button>
          <button type="button" class="btn" data-mines-size>${size === 8 ? 'Nâng 10×10 (16 mìn)' : 'Hạ 8×8 (10 mìn)'}</button>
          <button type="button" class="btn ${finished ? 'main' : ''}" data-mines-reset>Ván mới</button>
          <button type="button" class="btn" data-mines-duel>Thách đấu</button>
        </div>
      </div>
    `, firstPaint);
    firstPaint = false;
    bindModalShell(modal, 'mines');
    modal.querySelectorAll('[data-mine-idx]').forEach(el => {
      const idx = Number(el.dataset.mineIdx);
      let holdTimer = 0, held = false;
      el.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'touch') return;
        held = false;
        holdTimer = window.setTimeout(() => {
          held = true;
          try { navigator.vibrate?.(15); } catch {}
          toggleFlag(idx);
        }, 420);
      });
      const clearHold = () => { if (holdTimer) { clearTimeout(holdTimer); holdTimer = 0; } };
      el.addEventListener('pointerup', clearHold);
      el.addEventListener('pointercancel', clearHold);
      el.addEventListener('pointermove', clearHold);
      el.addEventListener('click', e => {
        if (held) { e.preventDefault(); held = false; return; }
        clickCell(idx);
      });
      el.addEventListener('contextmenu', e => { e.preventDefault(); toggleFlag(idx); });
    });
    modal.querySelector('[data-mines-flagmode]')?.addEventListener('click', () => {
      flagMode = !flagMode;
      playTone('flag');
      paint();
    });
    modal.querySelector('[data-mines-size]')?.addEventListener('click', () => {
      if (size === 8) { size = 10; bombTotal = 16; } else { size = 8; bombTotal = 10; }
      playTone('tile');
      initGrid();
    });
    modal.querySelector('[data-mines-face]')?.addEventListener('click', () => { playTone('tile'); initGrid(); });
    modal.querySelector('[data-mines-reset]')?.addEventListener('click', () => { playTone('tile'); initGrid(); });
    modal.querySelector('[data-mines-duel]')?.addEventListener('click', async () => { await copyChallengeLink('king', 80, 'Dò Thủy Lôi Thép'); playTone('chip'); });
  }

  initGrid();
  return () => { if (clock) clearInterval(clock); };
}

// ============================================================================
// 3. Q♥ LẬT HÌNH TỐC ĐỘ — VELVET CASINO MAT & EMBOSSED IVORY ROYAL CARDS
// ============================================================================
const MEMORY_DECK_EMBLEMS = [
  { id: 'a1', img: 'cards/card-1.webp', name: 'Vua bàn cờ' },
  { id: 'a2', img: 'cards/card-2.webp', name: 'Bàn bài hoàng gia' },
  { id: 'a3', img: 'cards/card-3.webp', name: 'Thánh điện tư duy' },
  { id: 'a4', img: 'cards/card-4.webp', name: 'Kính lúp thám tử' },
  { id: 'a5', img: 'cards/card-5.webp', name: 'Mật mã cổ' },
  { id: 'a6', img: 'cards/card-6.webp', name: 'Đấu trường vinh quang' },
  { id: 'crown', code: 'K', color: '#b45309', svg: '<svg viewBox="0 0 36 36"><path fill="#f59e0b" stroke="#92400e" stroke-width="1.2" d="M5 26L8 11l6.5 6L18 8l3.5 9L28 11l3 15H5zm1 3h24v2.8H6V29z"/><circle cx="18" cy="6.5" r="2" fill="#fbbf24"/><circle cx="7.5" cy="9.5" r="1.7" fill="#fbbf24"/><circle cx="28.5" cy="9.5" r="1.7" fill="#fbbf24"/></svg>' },
  { id: 'chalice', code: 'C', color: '#a16207', svg: '<svg viewBox="0 0 36 36"><path fill="#eab308" stroke="#854d0e" stroke-width="1.2" d="M10 6h16v5c0 5-3.5 8.5-8 9v6h5v3H13v-3h5v-6c-4.5-.5-8-4-8-9V6z"/></svg>' }
];

function mountMemory(modal) {
  const MAX_TIME = 45;
  let cards = [];
  let flipped = [];
  let matched = new Set();
  let peeking = true;
  let lockBoard = false;
  let finished = false;
  let raceMode = false; // default: relaxed, no clock
  let combo = 0, score = 0, moves = 0, timeLeft = MAX_TIME;
  let peekTimer = 0, flipBackTimer = 0, tickTimer = 0;
  let firstPaint = true;

  function clearTimers() {
    if (peekTimer) { clearTimeout(peekTimer); peekTimer = 0; }
    if (flipBackTimer) { clearTimeout(flipBackTimer); flipBackTimer = 0; }
    if (tickTimer) { clearInterval(tickTimer); tickTimer = 0; }
  }

  function startRound() {
    clearTimers();
    cards = [...MEMORY_DECK_EMBLEMS, ...MEMORY_DECK_EMBLEMS];
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    flipped = [];
    matched = new Set();
    peeking = true;
    lockBoard = false;
    finished = false;
    combo = 0;
    score = 0;
    moves = 0;
    timeLeft = MAX_TIME;
    paint();

    peekTimer = setTimeout(() => {
      peeking = false;
      playTone('card');
      modal.querySelectorAll('.mem-card').forEach(el => el.classList.remove('is-open'));
      const st = modal.querySelector('[data-mem-status]');
      if (st) st.textContent = raceMode ? 'Bắt đầu! Ghép đủ 8 đôi tranh trước khi hết 45 giây!' : 'Bắt đầu! Thong thả lật từng đôi tranh báu vật giống nhau — không áp lực thời gian.';
      if (raceMode) {
        tickTimer = setInterval(() => {
          if (finished) return;
          timeLeft = Math.max(0, timeLeft - 1);
          syncHud();
          if (timeLeft === 0) {
            finished = true;
            clearTimers();
            playTone('lose');
            paint();
          }
        }, 1000);
      }
    }, 1650);
  }

  function syncHud() {
    const tEl = modal.querySelector('[data-mem-time]');
    const bar = modal.querySelector('[data-mem-bar]');
    if (tEl) tEl.textContent = timeLeft + 's';
    if (bar) {
      bar.style.width = Math.round((timeLeft / MAX_TIME) * 100) + '%';
      bar.classList.toggle('danger', timeLeft <= 10);
    }
  }

  function pickCard(idx) {
    if (peeking || lockBoard || finished || matched.has(idx) || flipped.includes(idx)) return;
    flipped.push(idx);
    playTone('card');
    const cardEl = modal.querySelector(`[data-mem-idx="${idx}"]`);
    cardEl?.classList.add('is-open');

    if (flipped.length === 2) {
      moves++;
      const mvEl = modal.querySelector('[data-mem-moves]');
      if (mvEl) mvEl.textContent = String(moves);
      const [a, b] = flipped;
      if (cards[a].id === cards[b].id) {
        matched.add(a);
        matched.add(b);
        flipped = [];
        combo++;
        score += 100 * combo;
        if (raceMode) timeLeft = Math.min(MAX_TIME, timeLeft + 2);
        modal.querySelector(`[data-mem-idx="${a}"]`)?.classList.add('is-matched');
        modal.querySelector(`[data-mem-idx="${b}"]`)?.classList.add('is-matched');

        if (matched.size === cards.length) {
          finished = true;
          score += raceMode ? timeLeft * 15 : Math.max(0, 260 - moves * 8);
          const prev = getBest('memory-score', 0);
          if (score > prev) setBest('memory-score', score);
          recordRoyalSeal('king');
          clearTimers();
          playTone('win');
          paint();
          triggerVictoryBurst(modal);
          return;
        }
        playTone('combo');
        const st = modal.querySelector('[data-mem-status]');
        if (st) st.textContent = combo > 1 ? `COMBO x${combo}! +${100 * combo} điểm${raceMode ? ' & thưởng +2 giây' : ''}!` : 'Khớp hoàn hảo! Tiếp tục giữ nhịp lật tranh!';
        const scEl = modal.querySelector('[data-mem-score]');
        if (scEl) scEl.textContent = String(score);
        const cbEl = modal.querySelector('[data-mem-combo]');
        if (cbEl) { cbEl.textContent = combo >= 2 ? ` · combo x${combo}` : ''; }
        syncHud();
      } else {
        combo = 0;
        const cbEl = modal.querySelector('[data-mem-combo]');
        if (cbEl) cbEl.textContent = '';
        lockBoard = true;
        const st = modal.querySelector('[data-mem-status]');
        if (st) st.textContent = 'Chưa trùng tranh — nhớ kỹ vị trí hai lá vừa mở nhé!';
        flipBackTimer = setTimeout(() => {
          playTone('card');
          modal.querySelector(`[data-mem-idx="${a}"]`)?.classList.remove('is-open');
          modal.querySelector(`[data-mem-idx="${b}"]`)?.classList.remove('is-open');
          flipped = [];
          lockBoard = false;
        }, 640);
      }
    }
  }

  function paint() {
    modal.setAttribute('aria-label', 'Lật Tranh Báu Vật');
    const best = getBest('memory-score', 0);
    const won = finished && matched.size === cards.length;
    const status = peeking
      ? 'Nhìn kỹ 1,6 giây — Ghi nhớ vị trí 8 cặp tranh báu vật!'
      : finished
        ? (won ? `Trí nhớ siêu phàm! Tổng điểm: ${score} sau ${moves} lượt lật.` : `Hết giờ! Bạn đã ghép được ${matched.size / 2}/8 đôi tranh (${score} điểm).`)
        : (raceMode ? 'Đua tốc độ: ghép đủ 8 đôi trước khi hết giờ!' : 'Lật từng đôi tranh giống nhau trên mặt thảm nhung — thong thả, không giới hạn thời gian.');

    updateModalHtml(modal, `
      <div class="jduel-box rgame-box glass">
        ${renderArcadeTabs('memory')}
        <div class="jduel-head">
          <div class="rgame-head-brand">
            ${renderCardMini('king')}
            <div>
              <span class="jduel-badge">Lá bài I · Thảm nhung báu vật</span>
              <h3>Lật Tranh Báu Vật 3D</h3>
            </div>
          </div>
          <div class="rgame-head-right">
            <span class="jduel-streak">Điểm <b data-mem-score>${score}</b><span data-mem-combo>${combo >= 2 ? ` · combo x${combo}` : ''}</span> · Lượt <b data-mem-moves>${moves}</b>${raceMode ? ` · <b data-mem-time>${timeLeft}s</b>` : ''}${best ? ` · Kỷ lục <b>${best}</b>` : ''}</span>
            <button type="button" class="jduel-close rgame-trophy-btn" data-rgame-trophies title="Ấn Chương Hoàng Gia" aria-label="Ấn Chương Hoàng Gia">${renderTrophyIconSvg()}</button>
            <button type="button" class="jduel-close" data-rgame-mute aria-label="Bật tắt âm thanh">${renderSpeakerSvg(sfxMuted)}</button>
            <button type="button" class="jduel-close" data-rgame-close aria-label="Đóng">×</button>
          </div>
        </div>
        ${renderStageBanner('king', 'Báu vật hoàng gia')}
        ${renderKingSubbar('memory')}
        ${raceMode ? `<div class="mem-timer-track"><i data-mem-bar style="width:${Math.round((timeLeft / MAX_TIME) * 100)}%" class="${timeLeft <= 10 ? 'danger' : ''}"></i></div>` : ''}
        <div class="jduel-status ${won ? 'is-highlight' : ''}" data-mem-status>${status}</div>

        <div class="mem-velvet-table">
          <div class="mem-grid" role="grid" aria-label="Bàn Lật Tranh 16 lá">
            ${cards.map((em, i) => {
              const isOpen = peeking || matched.has(i) || flipped.includes(i);
              const face = em.img
                ? `<img class="mem-art-img" src="${em.img}?v=3d50" alt="${esc(em.name)}" width="120" height="184" decoding="async">`
                : `<small class="mem-corner top">${em.code}</small><span class="mem-emblem">${em.svg}</span><small class="mem-corner bot">${em.code}</small>`;
              return `<button type="button" class="mem-card ${isOpen ? 'is-open' : ''} ${matched.has(i) ? 'is-matched' : ''}" data-mem-idx="${i}" aria-label="Lá ${i + 1}">
                <span class="mem-card-inner">
                  <span class="mem-face mem-down"><i class="mem-filigree">♦</i></span>
                  <span class="mem-face mem-up ${em.img ? 'has-art' : ''}" style="--em-col:${em.color || '#92400e'}">${face}</span>
                </span>
              </button>`;
            }).join('')}
          </div>
        </div>

        <div class="jduel-actions">
          <button type="button" class="btn ${finished ? 'main' : ''}" data-mem-reset>Xào bài & chia ván mới</button>
          <button type="button" class="btn ${raceMode ? 'main' : ''}" data-mem-mode>${raceMode ? 'Đang bật: Đua tốc độ 45s' : 'Đang bật: Thư giãn (không giờ)'}</button>
        </div>
      </div>
    `, firstPaint);
    firstPaint = false;
    bindModalShell(modal, 'memory');
    modal.querySelectorAll('[data-mem-idx]').forEach(el => {
      el.addEventListener('click', () => pickCard(Number(el.dataset.memIdx)));
    });
    modal.querySelector('[data-mem-reset]')?.addEventListener('click', () => { playTone('card'); startRound(); });
    modal.querySelector('[data-mem-mode]')?.addEventListener('click', () => { raceMode = !raceMode; playTone('tap'); startRound(); });
  }

  startRound();
  return clearTimers;
}

// ============================================================================
// 4. J♦ CAO HAY THẤP — CASINO FELT, REAL 52 FRENCH CARDS & 3D CLAY POKER CHIPS
// ============================================================================
function mountHiLo(modal) {
  const RANKS = [
    ['2', 2], ['3', 3], ['4', 4], ['5', 5], ['6', 6], ['7', 7],
    ['8', 8], ['9', 9], ['10', 10], ['J', 11], ['Q', 12], ['K', 13], ['A', 14]
  ];
  const SUITS = [
    ['♠', 'spade', false],
    ['♥', 'heart', true],
    ['♦', 'diamond', true],
    ['♣', 'club', false]
  ];

  let pile = [];
  let prevCard = null;
  let currentCard = null;
  let chips = 100;
  let wager = 25;
  let streak = 0;
  let firstPaint = true;
  let status = 'Thứ tự chuẩn bài Tây: 2 nhỏ nhất → 10 → J → Q → K → A lớn nhất!';

  function freshPile() {
    const deck = [];
    for (const [sym, key, red] of SUITS) {
      for (const [rank, val] of RANKS) deck.push({ rank, val, sym, key, red });
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function startSession() {
    pile = freshPile();
    prevCard = null;
    currentCard = pile.pop();
    chips = 100;
    wager = 25;
    streak = 0;
    status = 'Thứ tự chuẩn bài Tây: 2 nhỏ nhất → 10 → J → Q → K → A lớn nhất. Đặt phỉnh & đoán lá kế tiếp!';
    paint();
  }

  function guess(dir) {
    if (chips <= 0) return;
    if (pile.length < 4) pile = freshPile().filter(c => !(c.rank === currentCard.rank && c.sym === currentCard.sym));
    const bet = Math.min(chips, wager);
    const next = pile.pop();
    const old = currentCard;
    prevCard = old;
    currentCard = next;
    playTone('card');

    if (next.val === old.val) {
      status = `Lật ra ${next.rank}${next.sym} bằng điểm ${old.rank}${old.sym} — Hòa phỉnh, bảo toàn Chuỗi x${streak}!`;
    } else if ((dir === 'hi' && next.val > old.val) || (dir === 'lo' && next.val < old.val)) {
      streak++;
      const gain = bet + Math.floor(bet * 0.25 * (streak - 1));
      chips += gain;
      const best = getBest('hilo-chips', 100);
      if (chips > best) setBest('hilo-chips', chips);
      recordRoyalSeal('ace');
      status = `Đoán trúng (${old.rank}${old.sym} → ${next.rank}${next.sym})! Thắng +${gain} Phỉnh · Chuỗi x${streak}!`;
      setTimeout(() => playTone(streak >= 3 ? 'win' : 'chip'), 70);
      if (streak >= 3) setTimeout(() => triggerVictoryBurst(modal), 40);
    } else {
      chips = Math.max(0, chips - bet);
      streak = 0;
      if (chips === 0) {
        status = `Lật ra ${next.rank}${next.sym} (so với ${old.rank}${old.sym}) — Hết sạch phỉnh! Bấm Cấp lại 100 Phỉnh để gỡ lại!`;
      } else {
        if (wager > chips) wager = Math.min(chips, 10);
        status = `Lật ra ${next.rank}${next.sym} (so với ${old.rank}${old.sym}) — Mất ${bet} Phỉnh, bắt đầu chuỗi mới!`;
      }
      setTimeout(() => playTone('lose'), 70);
    }
    paint();
  }

  function paint() {
    modal.setAttribute('aria-label', 'Cao Hay Thấp');
    const best = getBest('hilo-chips', 100);
    const higherCnt = pile.filter(c => c.val > currentCard.val).length;
    const lowerCnt = pile.filter(c => c.val < currentCard.val).length;
    const tot = Math.max(1, pile.length);
    const hiPct = Math.round((higherCnt / tot) * 100);
    const loPct = Math.round((lowerCnt / tot) * 100);

    const chipDefs = [
      [10, 'blue', '10'],
      [25, 'green', '25'],
      [50, 'red', '50']
    ].filter(([v]) => v <= chips || v === 10);

    updateModalHtml(modal, `
      <div class="jduel-box rgame-box glass">
        ${renderArcadeTabs('ace')}
        <div class="jduel-head">
          <div class="rgame-head-brand">
            ${renderCardMini('ace')}
            <div>
              <span class="jduel-badge">Lá bài II · Bàn bài hoàng gia</span>
              <h3>Cao Hay Thấp · Chuỗi 52 Lá</h3>
            </div>
          </div>
          <div class="rgame-head-right">
            <span class="jduel-streak">Phỉnh: <b>${chips}</b> · Chuỗi: <b>${streak}</b> · Kỷ lục: <b>${best}</b></span>
            <button type="button" class="jduel-close rgame-trophy-btn" data-rgame-trophies title="Ấn Chương Hoàng Gia" aria-label="Ấn Chương Hoàng Gia">${renderTrophyIconSvg()}</button>
            <button type="button" class="jduel-close" data-rgame-mute aria-label="Bật tắt âm thanh">${renderSpeakerSvg(sfxMuted)}</button>
            <button type="button" class="jduel-close" data-rgame-close aria-label="Đóng">×</button>
          </div>
        </div>
        ${renderStageBanner('ace', 'Bàn bài hoàng gia')}
        <div class="rg-subbar">
          <div class="rg-pills">
            <button type="button" class="rg-pill" data-rgame-switch="ace">Xì Dách 21 &amp; Ngũ Linh</button>
            <button type="button" class="rg-pill" data-rgame-switch="baucua">Bầu Cua Hoàng Gia</button>
            <button type="button" class="rg-pill active">Cao Hay Thấp 52 Lá</button>
          </div>
        </div>

        <div class="jduel-status ${streak >= 2 ? 'is-highlight' : ''}">${status}</div>

        <div class="casino-felt-table hilo-stage">
          <div class="hilo-slot">
            <span class="hilo-slot-lbl">LÁ VỪA QUA</span>
            ${renderRealPlayingCard(prevCard, { size: 'lg', extraCls: prevCard ? 'discard-tilt' : '' })}
          </div>
          <div class="hilo-slot current">
            <span class="hilo-slot-lbl">LÁ ĐANG MỞ (${currentCard.val}/14)</span>
            ${renderRealPlayingCard(currentCard, { size: 'lg', extraCls: 'deal-slide spotlight' })}
          </div>
          <div class="hilo-slot">
            <span class="hilo-slot-lbl">CHỒNG BÀI (${pile.length})</span>
            <div class="card-shoe-stack">
              ${renderRealPlayingCard(null, { hidden: true, size: 'lg' })}
            </div>
          </div>
        </div>

        <div class="hilo-rank-strip" aria-label="Thứ tự quân bài từ nhỏ đến lớn">${RANKS.map(([r, v]) => `<span class="hilo-rank ${v === currentCard.val ? 'now' : v < currentCard.val ? 'lo' : 'hi'}">${r}</span>`).join('')}</div>
        ${chips > 0 ? `
          <div class="hilo-bets" role="group" aria-label="Chọn phỉnh cược">
            ${chipDefs.map(([v, color, lbl]) =>
              `<button type="button" class="casino-chip ${color} ${wager === v ? 'active' : ''}" data-hilo-bet="${v}"><span>${Math.min(chips, v)}</span></button>`
            ).join('')}
            <button type="button" class="casino-chip gold ${wager === chips ? 'active' : ''}" data-hilo-bet="${chips}"><span>ALL IN<small>${chips}</small></span></button>
          </div>
          <div class="jduel-actions">
            <button type="button" class="btn main hilo-guess-btn" data-hilo-dir="hi">▲ Cao Hơn <small>(${hiPct}%)</small></button>
            <button type="button" class="btn main hilo-guess-btn lo" data-hilo-dir="lo">▼ Thấp Hơn <small>(${loPct}%)</small></button>
            <button type="button" class="btn" data-hilo-reset title="Làm mới 100 Phỉnh">↻ Xào Lại</button>
          </div>
        ` : `
          <div class="jduel-actions">
            <button type="button" class="btn main" data-hilo-reset>↻ Cấp Lại 100 Phỉnh · Chơi Tiếp</button>
          </div>
        `}
      </div>
    `, firstPaint);
    firstPaint = false;
    bindModalShell(modal, 'hilo');
    modal.querySelectorAll('[data-hilo-bet]').forEach(btn => {
      btn.addEventListener('click', () => {
        wager = Math.max(1, Math.min(chips, Number(btn.dataset.hiloBet) || 10));
        playTone('chip');
        paint();
      });
    });
    modal.querySelectorAll('[data-hilo-dir]').forEach(btn => {
      btn.addEventListener('click', () => guess(btn.dataset.hiloDir));
    });
    modal.querySelector('[data-hilo-reset]')?.addEventListener('click', () => { playTone('card'); startSession(); });
  }

  startSession();
  return null;
}

// ============================================================================
// 5. 10♣ CỜ THẢ 4 HÀNG — CARVED MAHOGANY & BRASS GRAVITY RACK (7x6 CONNECT-4)
// ============================================================================
function mountDrop4(modal) {
  const COLS = 7;
  const ROWS = 6;
  let board = Array(COLS * ROWS).fill(0); // 0 empty, 1 Player (Gold Brass), 2 AI (Ruby Jade)
  let history = [];
  let winCells = new Set();
  let lastIdx = -1;
  let freshDrop = null; // { idx, rows }
  let finished = false;
  let aiThinking = false;
  let hardMode = true;
  let twoPlayer = false;
  let turn = 1;
  let aiTimer = 0;
  let playerWins = getBest('drop4-wins', 0);
  let aiWins = 0;
  let firstPaint = true;
  let status = 'Chạm vào cột bất kỳ để thả Đồng Vàng rơi xuống — Nối 4 đồng thẳng hàng để thắng!';

  const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

  function lowestOpenRow(b, col) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (b[r * COLS + col] === 0) return r;
    }
    return -1;
  }

  function findWin4(b, who) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (b[r * COLS + c] !== who) continue;
        for (const [dr, dc] of DIRS) {
          const cells = [r * COLS + c];
          for (let k = 1; k < 4; k++) {
            const nr = r + dr * k, nc = c + dc * k;
            if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || b[nr * COLS + nc] !== who) break;
            cells.push(nr * COLS + nc);
          }
          if (cells.length === 4) return new Set(cells);
        }
      }
    }
    return null;
  }

  function scoreWindow(w, me, opp) {
    let m = 0, o = 0, e = 0;
    for (let i = 0; i < 4; i++) {
      if (w[i] === me) m++;
      else if (w[i] === opp) o++;
      else e++;
    }
    if (m === 4) return 10000;
    if (o === 4) return -10000;
    if (m === 3 && e === 1) return 28;
    if (m === 2 && e === 2) return 7;
    if (o === 3 && e === 1) return -34;
    if (o === 2 && e === 2) return -6;
    return 0;
  }

  function evaluateBoard(b) {
    let score = 0;
    for (let r = 0; r < ROWS; r++) {
      const mid = b[r * COLS + 3];
      if (mid === 2) score += 6;
      else if (mid === 1) score -= 5;
    }
    const win = [0, 0, 0, 0];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        for (let k = 0; k < 4; k++) win[k] = b[r * COLS + c + k];
        score += scoreWindow(win, 2, 1);
      }
    }
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r <= ROWS - 4; r++) {
        for (let k = 0; k < 4; k++) win[k] = b[(r + k) * COLS + c];
        score += scoreWindow(win, 2, 1);
      }
    }
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        for (let k = 0; k < 4; k++) win[k] = b[(r + k) * COLS + c + k];
        score += scoreWindow(win, 2, 1);
      }
      for (let c = 3; c < COLS; c++) {
        for (let k = 0; k < 4; k++) win[k] = b[(r + k) * COLS + c - k];
        score += scoreWindow(win, 2, 1);
      }
    }
    return score;
  }

  const COL_ORDER = [3, 2, 4, 1, 5, 0, 6];

  function minimax(b, depth, alpha, beta, maximizing) {
    if (findWin4(b, 2)) return 90000 + depth * 100;
    if (findWin4(b, 1)) return -90000 - depth * 100;
    const valid = COL_ORDER.filter(c => b[c] === 0);
    if (!valid.length) return 0;
    if (depth === 0) return evaluateBoard(b);

    if (maximizing) {
      let best = -Infinity;
      for (const c of valid) {
        const r = lowestOpenRow(b, c);
        b[r * COLS + c] = 2;
        const val = minimax(b, depth - 1, alpha, beta, false);
        b[r * COLS + c] = 0;
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const c of valid) {
        const r = lowestOpenRow(b, c);
        b[r * COLS + c] = 1;
        const val = minimax(b, depth - 1, alpha, beta, true);
        b[r * COLS + c] = 0;
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (alpha >= beta) break;
      }
      return best;
    }
  }

  function pickAiCol() {
    const valid = COL_ORDER.filter(c => board[c] === 0);
    if (!valid.length) return -1;

    // 1. Immediate win
    for (const c of valid) {
      const r = lowestOpenRow(board, c);
      board[r * COLS + c] = 2;
      const w = findWin4(board, 2);
      board[r * COLS + c] = 0;
      if (w) return c;
    }
    // 2. Immediate block
    for (const c of valid) {
      const r = lowestOpenRow(board, c);
      board[r * COLS + c] = 1;
      const w = findWin4(board, 1);
      board[r * COLS + c] = 0;
      if (w) return c;
    }

    const depth = hardMode ? 4 : 2;
    const copy = board.slice();
    let bestScore = -Infinity;
    let bestCols = [valid[0]];
    for (const c of valid) {
      const r = lowestOpenRow(copy, c);
      copy[r * COLS + c] = 2;
      const sc = minimax(copy, depth - 1, -Infinity, Infinity, false);
      copy[r * COLS + c] = 0;
      if (sc > bestScore) {
        bestScore = sc;
        bestCols = [c];
      } else if (Math.abs(sc - bestScore) <= (hardMode ? 1 : 8)) {
        bestCols.push(c);
      }
    }
    return bestCols[Math.floor(Math.random() * bestCols.length)];
  }

  function dropInCol(col) {
    if (finished || aiThinking) return;
    const r = lowestOpenRow(board, col);
    if (r < 0) return;
    const idx = r * COLS + col;
    const who = twoPlayer ? turn : 1;
    board[idx] = who;
    history.push(idx);
    lastIdx = idx;
    freshDrop = { idx, rows: r + 1 };
    playTone('drop');

    const w = findWin4(board, who);
    if (w) {
      winCells = w;
      finished = true;
      if (twoPlayer) {
        status = `Đồng ${who === 1 ? 'Vàng' : 'Hồng Ngọc'} đã nối đủ 4 — chiến thắng thuộc về người chơi ${who}!`;
      } else {
        playerWins++;
        setBest('drop4-wins', playerWins);
        recordRoyalSeal('king');
        status = 'Tuyệt đỉnh! Bạn đã nối liền 4 Đồng Vàng chiến thắng Tú AI!';
      }
      setTimeout(() => playTone('win'), 110);
      paint();
      triggerVictoryBurst(modal);
      return;
    }
    if (history.length >= COLS * ROWS) {
      finished = true;
      status = 'Đầy khay 42 đồng — Ván đấu cân tài ngang sức!';
      paint();
      return;
    }
    if (twoPlayer) {
      turn = turn === 1 ? 2 : 1;
      status = `Tới lượt người chơi ${turn} (đồng ${turn === 1 ? 'Vàng' : 'Hồng Ngọc'}) — chạm cột để thả!`;
      paint();
      return;
    }

    aiThinking = true;
    status = 'Tú AI đang ngắm rãnh thả đồng Hồng Ngọc...';
    paint();

    aiTimer = setTimeout(() => {
      aiTimer = 0;
      const ac = pickAiCol();
      aiThinking = false;
      if (ac >= 0) {
        const ar = lowestOpenRow(board, ac);
        const aidx = ar * COLS + ac;
        board[aidx] = 2;
        history.push(aidx);
        lastIdx = aidx;
        freshDrop = { idx: aidx, rows: ar + 1 };
        playTone('drop');
        const aw = findWin4(board, 2);
        if (aw) {
          winCells = aw;
          finished = true;
          aiWins++;
          status = 'Tú AI đã khép đủ 4 đồng Hồng Ngọc! Bấm Ván mới để phục thù!';
          setTimeout(() => playTone('lose'), 110);
        } else if (history.length >= COLS * ROWS) {
          finished = true;
          status = 'Đầy khay 42 đồng — Hòa kịch tính!';
        } else {
          status = `Tú AI vừa thả cột ${ac + 1} — Tới lượt bạn chọn cột!`;
        }
      }
      paint();
    }, 260);
  }

  function undoPair() {
    if (aiThinking) return;
    if (twoPlayer) {
      if (!history.length) return;
      const m = history.pop();
      if (m != null) board[m] = 0;
      turn = turn === 1 ? 2 : 1;
      winCells = new Set();
      finished = false;
      freshDrop = null;
      lastIdx = history.length ? history[history.length - 1] : -1;
      status = `Đã rút lại nước vừa thả — tới lượt người chơi ${turn}.`;
      playTone('tap');
      paint();
      return;
    }
    if (history.length < 2) return;
    const a = history.pop();
    const p = history.pop();
    if (a != null) board[a] = 0;
    if (p != null) board[p] = 0;
    winCells = new Set();
    finished = false;
    freshDrop = null;
    lastIdx = history.length ? history[history.length - 1] : -1;
    status = 'Đã rút lại nước đi vừa rồi — Hãy chọn rãnh thả mới!';
    playTone('tap');
    paint();
  }

  function resetGame() {
    if (aiTimer) { clearTimeout(aiTimer); aiTimer = 0; }
    board.fill(0);
    history = [];
    winCells = new Set();
    lastIdx = -1;
    freshDrop = null;
    finished = false;
    aiThinking = false;
    turn = 1;
    status = twoPlayer
      ? 'Chế độ 2 người: Đồng Vàng đi trước — chạm cột để thả, nối 4 đồng thẳng hàng để thắng!'
      : 'Chạm vào cột bất kỳ để thả Đồng Vàng rơi xuống — Nối 4 đồng thẳng hàng để thắng!';
    playTone('card');
    paint();
  }

  function paint() {
    modal.setAttribute('aria-label', 'Cờ Thả 4 Hàng');
    const previewCls = (twoPlayer ? turn : 1) === 1 ? 'gold' : 'ruby';
    const colChutes = Array.from({ length: COLS }, (_, c) => {
      const full = board[c] !== 0 || finished || aiThinking;
      return `<button type="button" class="d4-chute" data-d4-col="${c}" ${full ? 'disabled' : ''} aria-label="Thả cột ${c + 1}"><span>▼</span><i class="d4-chute-coin ${previewCls}" aria-hidden="true"></i></button>`;
    }).join('');

    const cellsHtml = board.map((v, idx) => {
      const c = idx % COLS;
      const isWin = winCells.has(idx);
      const isLast = idx === lastIdx && !finished;
      const isFresh = freshDrop && freshDrop.idx === idx;
      const dropStyle = isFresh ? `style="--drop-rows:${freshDrop.rows}"` : '';
      const coin = v === 1
        ? `<i class="d4-coin gold ${isFresh ? 'is-dropping' : ''}" ${dropStyle}><b>♣</b></i>`
        : v === 2
          ? `<i class="d4-coin ruby ${isFresh ? 'is-dropping' : ''}" ${dropStyle}><b>♦</b></i>`
          : '';
      return `<button type="button" class="d4-slot ${v ? 'filled' : ''} ${isWin ? 'is-win' : ''} ${isLast ? 'is-last' : ''}" data-d4-col="${c}" aria-label="Cột ${c + 1}">${coin}</button>`;
    }).join('');

    updateModalHtml(modal, `
      <div class="jduel-box rgame-box glass">
        ${renderArcadeTabs('king')}
        <div class="jduel-head">
          <div class="rgame-head-brand">
            ${renderCardMini('king')}
            <div>
              <span class="jduel-badge">Lá bài I · Khung trọng lực 7×6</span>
              <h3>Cờ Thả Đồng Vàng 4 Hàng</h3>
            </div>
          </div>
          <div class="rgame-head-right">
            <span class="jduel-streak"><i class="d4-mini gold"></i> <b>${twoPlayer ? '—' : playerWins}</b> – <b>${twoPlayer ? '—' : aiWins}</b> <i class="d4-mini ruby"></i></span>
            <button type="button" class="jduel-close rgame-trophy-btn" data-rgame-trophies title="Ấn Chương Hoàng Gia" aria-label="Ấn Chương Hoàng Gia">${renderTrophyIconSvg()}</button>
            <button type="button" class="jduel-close" data-rgame-mute aria-label="Bật tắt âm thanh">${renderSpeakerSvg(sfxMuted)}</button>
            <button type="button" class="jduel-close" data-rgame-close aria-label="Đóng">×</button>
          </div>
        </div>
        ${renderStageBanner('king', 'Phòng cờ gỗ óc chó')}
        ${renderKingSubbar('drop4')}
        <div class="rg-subbar">
          <div class="rg-pills">
            <button type="button" class="rg-pill ${!twoPlayer ? 'active' : ''}" data-d4-vs-ai="1">Đấu với máy</button>
            <button type="button" class="rg-pill ${twoPlayer ? 'active' : ''}" data-d4-2p="1">2 người chơi</button>
          </div>
        </div>
        <div class="jduel-status ${winCells.size ? 'is-highlight' : ''}">${status}</div>
        <div class="d4-board-wrap">
          <div class="d4-mahogany-rack">
            <div class="d4-chute-row" aria-hidden="false">${colChutes}</div>
            <div class="d4-grid" role="grid" aria-label="Khung 7 cột 6 hàng">${cellsHtml}</div>
            <div class="d4-brass-base" aria-hidden="true"><span>ROYAL GRAVITY FOUR · 7×6</span></div>
          </div>
        </div>
        <div class="jduel-actions">
          <button type="button" class="btn main" data-d4-reset>Ván mới</button>
          <button type="button" class="btn" data-d4-undo ${history.length < (twoPlayer ? 1 : 2) || aiThinking ? 'disabled' : ''}>Đi lại</button>
          ${twoPlayer ? '' : `<button type="button" class="btn" data-d4-diff>Mức khó: ${hardMode ? 'Cao thủ' : 'Chuẩn'}</button>`}
        </div>
      </div>
    `, firstPaint);
    firstPaint = false;
    freshDrop = null;
    bindModalShell(modal, 'drop4');
    modal.querySelectorAll('[data-d4-col]').forEach(el => {
      el.addEventListener('click', () => dropInCol(Number(el.dataset.d4Col)));
    });
    modal.querySelector('[data-d4-vs-ai]')?.addEventListener('click', () => { twoPlayer = false; playTone('tap'); resetGame(); });
    modal.querySelector('[data-d4-2p]')?.addEventListener('click', () => { twoPlayer = true; playTone('tap'); resetGame(); });
    modal.querySelector('[data-d4-reset]')?.addEventListener('click', resetGame);
    modal.querySelector('[data-d4-undo]')?.addEventListener('click', undoPair);
    modal.querySelector('[data-d4-diff]')?.addEventListener('click', () => {
      hardMode = !hardMode;
      playTone('tap');
      status = `Đã chuyển sang chế độ AI ${hardMode ? 'Cao Thủ (đọc trước 4 nước)' : 'Chuẩn'}!`;
      paint();
    });
  }

  paint();
  return () => { if (aiTimer) clearTimeout(aiTimer); };
}

// ============================================================================
// 6. BẦU CUA HOÀNG GIA — LACQUERED MASCOT MAT, THANH HOA PORCELAIN BOWL & 3 MASCOT DICE
// ============================================================================
function mountBauCua(modal) {
  const CHIPS = [10, 25, 50, 100];
  const chipKey = 'tuspace-baucua-chips';
  let chips = 200;
  try { const v = Number(localStorage.getItem(chipKey)); if (Number.isFinite(v) && v > 0) chips = Math.floor(v); } catch {}
  let sel = 25;
  let bets = {};
  BAU_CUA_MASCOTS.forEach(m => { bets[m.id] = 0; });
  let lastBets = null;
  let settledBets = null;
  let phase = 'bet'; // 'bet' | 'shaking' | 'result'
  let dice = [null, null, null];
  let wins = new Set();
  let counts = {};
  let status = 'Chọn phỉnh rồi chạm vào linh vật để đặt cược — rồi xóc đĩa mở bát!';
  let rollTimer = 0;
  let firstPaint = true;
  let rollHistory = [];
  try {
    const sh = JSON.parse(sessionStorage.getItem('tuspace-baucua-history') || '[]');
    if (Array.isArray(sh)) rollHistory = sh.slice(0, 5);
  } catch {}

  const total = () => Object.values(bets).reduce((a, b) => a + b, 0);
  const save = () => { try { localStorage.setItem(chipKey, String(chips)); } catch {} };
  const newRound = () => { BAU_CUA_MASCOTS.forEach(m => { bets[m.id] = 0; }); settledBets = null; dice = [null, null, null]; wins = new Set(); counts = {}; phase = 'bet'; };

  function place(id) {
    if (phase === 'shaking') return;
    if (phase === 'result') newRound();
    const amt = Math.min(sel, chips);
    if (amt <= 0) return;
    bets[id] += amt; chips -= amt;
    status = `Đã đặt ${bets[id]} phỉnh lên ${BAU_CUA_MASCOTS.find(m => m.id === id).name}. Tổng cược ${total()}.`;
    playTone('chip'); save(); paint();
  }
  function clearBets() {
    if (phase !== 'bet') return;
    chips += total(); BAU_CUA_MASCOTS.forEach(m => { bets[m.id] = 0; });
    status = 'Đã dọn bàn — hoàn lại toàn bộ phỉnh đặt cược.'; playTone('tile'); save(); paint();
  }
  function rebet() {
    if (phase === 'shaking' || !lastBets) return;
    if (phase === 'result') newRound(); else { chips += total(); BAU_CUA_MASCOTS.forEach(m => { bets[m.id] = 0; }); }
    for (const m of BAU_CUA_MASCOTS) {
      const a = Math.min(lastBets[m.id] || 0, chips);
      bets[m.id] = a; chips -= a;
    }
    status = `Đã đặt lại cược cũ — tổng ${total()} phỉnh.`; playTone('chip'); save(); paint();
  }
  function roll() {
    if (total() === 0 || phase === 'shaking') return;
    lastBets = { ...bets };
    phase = 'shaking';
    dice = [0, 1, 2].map(() => BAU_CUA_MASCOTS[Math.floor(Math.random() * 6)].id);
    status = 'Đang xóc đĩa... chờ nhà cái mở bát!';
    playTone('shaker'); paint();
    rollTimer = setTimeout(() => {
      rollTimer = 0;
      phase = 'result';
      counts = {};
      dice.forEach(d => { counts[d] = (counts[d] || 0) + 1; });
      let gain = 0;
      wins = new Set();
      for (const m of BAU_CUA_MASCOTS) {
        const b = bets[m.id];
        if (!b) continue;
        const c = counts[m.id] || 0;
        if (c > 0) { chips += b + b * c; gain += b * c; wins.add(m.id); } else gain -= b;
      }
      settledBets = { ...bets };
      BAU_CUA_MASCOTS.forEach(m => { bets[m.id] = 0; });
      rollHistory = [dice.slice(), ...rollHistory].slice(0, 5);
      try { sessionStorage.setItem('tuspace-baucua-history', JSON.stringify(rollHistory)); } catch {}
      const names = [...new Set(dice)].map(d => BAU_CUA_MASCOTS.find(m => m.id === d).name).join(' · ');
      status = gain > 0 ? `Mở bát: ${names}! Bạn thắng +${gain} phỉnh!` : gain === 0 ? `Mở bát: ${names}. Hòa vốn!` : `Mở bát: ${names}. Nhà cái thắng — bạn mất ${-gain} phỉnh.`;
      if (chips <= 0) { chips = 200; status += ' Hết phỉnh — nhà cái cấp lại 200 phỉnh.'; }
      const bestC = getBest('baucua-chips', 200);
      if (chips > bestC) setBest('baucua-chips', chips);
      if (gain > 0) recordRoyalSeal('ace');
      save(); playTone(gain > 0 ? 'win' : gain < 0 ? 'lose' : 'chip'); paint();
      if (gain > 0) triggerVictoryBurst(modal);
    }, 620);
  }

  function paint() {
    modal.setAttribute('aria-label', 'Bầu Cua Hoàng Gia');
    const best = getBest('baucua-chips', 200);
    const open = phase === 'result';
    updateModalHtml(modal, `
      <div class="jduel-box rgame-box glass">
        ${renderArcadeTabs('baucua')}
        <div class="jduel-head">
          <div class="rgame-head-brand">
            ${renderCardMini('ace')}
            <div>
              <span class="jduel-badge">Lá bài II · Lễ hội bầu cua</span>
              <h3>Bầu Cua Hoàng Gia</h3>
            </div>
          </div>
          <div class="rgame-head-right">
            <span class="jduel-streak">Phỉnh: <b>${chips}</b> · Kỷ lục: <b>${best}</b></span>
            <button type="button" class="jduel-close rgame-trophy-btn" data-rgame-trophies title="Ấn Chương Hoàng Gia" aria-label="Ấn Chương Hoàng Gia">${renderTrophyIconSvg()}</button>
            <button type="button" class="jduel-close" data-rgame-mute aria-label="Bật tắt âm thanh">${renderSpeakerSvg(sfxMuted)}</button>
            <button type="button" class="jduel-close" data-rgame-close aria-label="Đóng">×</button>
          </div>
        </div>
        ${renderStageBanner('ace', 'Sòng bài hoàng gia')}
        <div class="rg-subbar">
          <div class="rg-pills">
            <button type="button" class="rg-pill" data-rgame-switch="ace">Xì Dách 21 &amp; Ngũ Linh</button>
            <button type="button" class="rg-pill active">Bầu Cua Hoàng Gia</button>
            <button type="button" class="rg-pill" data-rgame-switch="hilo">Cao Hay Thấp 52 Lá</button>
          </div>
        </div>
        <div class="jduel-status ${open && /thắng/.test(status) ? 'is-highlight' : open && /mất/.test(status) ? 'is-bad' : ''}" data-bc-status>${status}</div>

        <div class="bc-dish ${phase}">
          <div class="bc-dice">${dice.map(d => d ? `<span class="bc-die">${renderBauCuaMascotSvg(d, 'bc-die-svg')}</span>` : '<span class="bc-die empty"></span>').join('')}</div>
          <div class="bc-bowl ${phase === 'shaking' ? 'is-shaking' : open ? 'is-lifted' : ''}">${renderPorcelainBowlSvg()}</div>
        </div>

        ${rollHistory.length ? `<div class="bc-history-strip" aria-label="Lịch sử mở bát gần nhất">
          <span class="bc-history-lbl">Cầu gần nhất:</span>
          <div class="bc-history-list">${rollHistory.map((r, ri) => `<span class="bc-history-item ${ri === 0 ? 'latest' : ''}" title="Ván ${ri === 0 ? 'vừa mở' : 'trước'}">${r.map(id => renderBauCuaMascotSvg(id, 'bc-hist-ico')).join('')}</span>`).join('')}</div>
        </div>` : ''}

        <div class="baucua-board" role="group" aria-label="Chiếu bầu cua">
          ${BAU_CUA_MASCOTS.map(m => {
            const shownBet = open ? (settledBets?.[m.id] || 0) : bets[m.id];
            return `<button type="button" class="baucua-tile ${wins.has(m.id) ? 'is-win' : ''}" data-bc-bet="${m.id}" style="--bc-col:${m.color}" ${phase === 'shaking' ? 'disabled' : ''}>
              ${renderBauCuaMascotSvg(m.id)}
              <span class="bc-name">${m.name}</span>
              ${shownBet ? `<span class="bc-bet-badge ${open ? 'settled' : ''}">${shownBet}</span>` : ''}
              ${open && counts[m.id] ? `<b class="bc-hit">×${counts[m.id]}</b>` : ''}
            </button>`;
          }).join('')}
        </div>

        <div class="hilo-bets" role="group" aria-label="Chọn phỉnh">
          ${CHIPS.filter(v => v <= Math.max(chips, 10)).map((v, i) => `<button type="button" class="casino-chip ${['blue', 'green', 'red', 'gold'][CHIPS.indexOf(v)]} ${sel === v ? 'active' : ''}" data-bc-chip="${v}"><span>${v}</span></button>`).join('')}
        </div>
        <div class="jduel-actions">
          <button type="button" class="btn ${open ? '' : 'main'}" data-bc-roll ${total() === 0 || phase === 'shaking' ? 'disabled' : ''}>Xóc đĩa &amp; mở bát!</button>
          ${open && lastBets ? `<button type="button" class="btn main" data-bc-quick-reroll>Đặt lại &amp; Xóc ngay!</button>` : ''}
          <button type="button" class="btn ${open && lastBets ? '' : ''}" data-bc-rebet ${!lastBets || phase === 'shaking' ? 'disabled' : ''}>Đặt lại cược cũ</button>
          <button type="button" class="btn" data-bc-clear ${phase !== 'bet' || total() === 0 ? 'disabled' : ''}>Xóa bàn</button>
        </div>
      </div>
    `, firstPaint);
    firstPaint = false;
    bindModalShell(modal, 'baucua');
    modal.querySelectorAll('[data-bc-bet]').forEach(el => el.addEventListener('click', () => place(el.dataset.bcBet)));
    modal.querySelectorAll('[data-bc-chip]').forEach(el => el.addEventListener('click', () => { sel = Number(el.dataset.bcChip) || 25; playTone('chip'); paint(); }));
    modal.querySelector('[data-bc-roll]')?.addEventListener('click', roll);
    modal.querySelector('[data-bc-rebet]')?.addEventListener('click', rebet);
    modal.querySelector('[data-bc-quick-reroll]')?.addEventListener('click', () => {
      rebet();
      if (total() > 0) roll();
    });
    modal.querySelector('[data-bc-clear]')?.addEventListener('click', clearBets);
  }

  paint();
  return () => { if (rollTimer) clearTimeout(rollTimer); };
}
