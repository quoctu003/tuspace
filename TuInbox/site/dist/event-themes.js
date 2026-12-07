// Multi-Plane 3D Festival & Seasonal Event Stage Engine (Noel · Tết Nguyên Đán · Trung Thu · Halloween · Default Royal Cosmic).
// Pure GPU-composited SVG + 3D CSS parallax planes (zero extra <canvas>, zero <p> inside #bo-bai, zero external requests).
import { resolveEventTheme } from './portfolio-motion.js?v=3d57';

export const EVENT_THEME_CATALOG = [
  ['default', 'Vũ Trụ Hoàng Gia (Mặc định)', '✨', 'Giữ nguyên giao diện gốc · Hành tinh pha lê & Bốn mùa 3D'],
  ['noel', 'Giáng Sinh An Lành 3D', '🎄', 'Tuyết rơi 3D, tuần lộc qua trăng, cây thông, mũ Noel & bộ bài Giáng Sinh'],
  ['tet', 'Tết Nguyên Đán · Xuân Phú Quý 3D', '🧧', 'Pháo hoa 3D, đèn lồng đỏ, Múa Lân, đào mai, bánh chưng & bộ bài Tết'],
  ['trungthu', 'Tết Trung Thu · Đêm Trăng Rằm 3D', '🏮', 'Trăng rằm vàng, đèn trời & đèn ông sao bay 3D, Cây Đa, Thỏ Ngọc & bộ bài Cung Trăng'],
  ['halloween', 'Halloween · Đêm Hội Huyền Bí 3D', '🎃', 'Trăng tím huyền ảo, bí ngô phát sáng, lâu đài cổ tích & bộ bài Huyền Bí'],
  ['auto', 'Tự Động Theo Lịch Sự Kiện & Mùa', '🗓️', 'Tự bật Tết, Trung Thu, Halloween, Noel đúng dịp lễ; ngày thường chạy Bốn mùa']
];

export function getActiveEventTheme() {
  const ds = typeof document !== 'undefined' ? document.documentElement?.dataset?.eventTheme : 'default';
  return ds && ds !== 'default' ? ds : 'default';
}

export function getEventCardArtUrl(cardNum, themeOverride) {
  const n = Math.max(1, Math.min(6, Number(cardNum) || 1));
  const theme = themeOverride ? resolveEventTheme(themeOverride) : getActiveEventTheme();
  if (theme === 'noel') return `cards/noel-${n}.webp?v=3d57`;
  if (theme === 'tet') return `cards/tet-${n}.webp?v=3d57`;
  if (theme === 'trungthu') return `cards/trungthu-${n}.svg?v=3d57`;
  if (theme === 'halloween') return `cards/halloween-${n}.svg?v=3d57`;
  return `cards/card-${n}.webp?v=3d57`;
}

const SANTA_HAT_SVG = `<svg viewBox="0 0 88 66" aria-hidden="true">
  <path d="M12 46 C18 16 44 6 74 22 C62 25 56 34 62 42 Z" fill="#dc2626"/>
  <path d="M16 44 C22 22 44 12 68 23 C58 26 52 33 56 41 Z" fill="#ef4444" opacity=".68"/>
  <circle cx="75" cy="24" r="9.5" fill="#f8fafc"/>
  <circle cx="73" cy="22" r="6" fill="#ffffff"/>
  <rect x="6" y="40" width="58" height="16" rx="8" fill="#f1f5f9"/>
  <rect x="8" y="41" width="54" height="11" rx="5.5" fill="#ffffff"/>
</svg>`;

const SNOW_CAP_SVG = `<svg viewBox="0 0 200 28" preserveAspectRatio="none" aria-hidden="true">
  <path d="M2 22 C8 8 28 4 52 9 C76 14 96 3 126 7 C154 11 178 4 196 15 C199 18 198 25 191 25 C166 24 146 19 124 22 C98 26 78 18 52 23 C28 27 8 26 2 22 Z" fill="#e2effc"/>
  <path d="M5 19 C12 8 30 5 52 9 C76 13 96 4 126 7 C153 10 176 5 193 14 C172 17 150 13 124 17 C96 21 76 14 50 18 C28 22 12 22 5 19 Z" fill="#ffffff"/>
</svg>`;

const TET_NAV_BLOSSOM_SVG = `<svg viewBox="0 0 76 54" aria-hidden="true">
  <path d="M4 46 Q32 24 68 12" stroke="#5c2d16" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <g transform="translate(26,28)">
    <circle cx="0" cy="-8" r="6" fill="#ff8fab"/><circle cx="7.5" cy="-2.5" r="6" fill="#ffb3c6"/>
    <circle cx="4.6" cy="6.5" r="6" fill="#ff8fab"/><circle cx="-4.6" cy="6.5" r="6" fill="#ffb3c6"/>
    <circle cx="-7.5" cy="-2.5" r="6" fill="#ff8fab"/><circle r="3.2" fill="#fde047"/>
  </g>
  <g transform="translate(54,16) scale(.86)">
    <circle cx="0" cy="-8" r="6" fill="#ffd54f"/><circle cx="7.5" cy="-2.5" r="6" fill="#fde047"/>
    <circle cx="4.6" cy="6.5" r="6" fill="#ffd54f"/><circle cx="-4.6" cy="6.5" r="6" fill="#fde047"/>
    <circle cx="-7.5" cy="-2.5" r="6" fill="#ffd54f"/><circle r="3" fill="#dc2626"/>
  </g>
</svg>`;

const TRUNGTHU_NAV_STAR_SVG = `<svg viewBox="0 0 76 54" aria-hidden="true">
  <path d="M4 45 Q30 26 66 15" stroke="#78350f" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g transform="translate(30,24)">
    <polygon points="0,-16 4.4,-5.4 15.8,-5 6.8,2.2 10,13.4 0,7 -10,13.4 -6.8,2.2 -15.8,-5 -4.4,-5.4" fill="#dc2626" stroke="#fde047" stroke-width="1.8"/>
    <circle r="4.8" fill="#fef08a"/>
  </g>
  <circle cx="54" cy="17" r="4.6" fill="#fde047"/><circle cx="62" cy="14" r="3.4" fill="#fb923c"/>
</svg>`;

const HALLOWEEN_NAV_CREST_SVG = `<svg viewBox="0 0 76 54" aria-hidden="true">
  <path d="M5 45 Q32 25 66 14" stroke="#3b0764" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g transform="translate(30,26)">
    <ellipse cx="0" cy="2" rx="14" ry="11" fill="#ea580c" stroke="#7c2d12" stroke-width="1.8"/>
    <path d="M-2 -12 L2 -12 L1 -8 L-1 -8 Z" fill="#15803d"/>
    <polygon points="-6,0 -2,-4 -1,2" fill="#fef08a"/><polygon points="6,0 2,-4 1,2" fill="#fef08a"/>
    <path d="M-7 5 Q0 10 7 5" stroke="#fde047" stroke-width="2" fill="none" stroke-linecap="round"/>
  </g>
  <circle cx="56" cy="16" r="4.2" fill="#c084fc"/><circle cx="56" cy="16" r="2" fill="#fef08a"/>
</svg>`;

const FAB_ICONS = {
  noel: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M12 5l-2.2-1.8M12 5l2.2-1.8M12 19l-2.2 1.8M12 19l2.2 1.8"/></svg>`,
  tet: `<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="3.4"/><circle cx="18.2" cy="9.8" r="3.4"/><circle cx="15.8" cy="17.2" r="3.4"/><circle cx="8.2" cy="17.2" r="3.4"/><circle cx="5.8" cy="9.8" r="3.4"/><circle cx="12" cy="12" r="2.6" fill="#991b1b"/></svg>`,
  trungthu: `<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"/></svg>`,
  halloween: `<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 5c-5 0-9 3.6-9 8.5S7 21 12 21s9-2.6 9-7.5S17 5 12 5zm-3.5 5.5 2 2.5h-3.5l1.5-2.5zm7 0 1.5 2.5h-3.5l2-2.5zm-7.5 5.5c1.5 1.4 6.5 1.4 8 0l.8 1.5c-2.2 1.8-7.4 1.8-9.6 0l.8-1.5z"/><path d="M11 2h2v3h-2z"/></svg>`
};

// Top-corner viewport canopy garlands (positioned above top fade at z-index 57, pointer-events:none)
function renderTopCanopy(theme) {
  if (theme === 'noel') {
    return `
      <div class="ev-corner-garland left">
        <svg viewBox="0 0 250 150">
          <path d="M-12 -8 C46 18 98 52 162 28 C116 68 56 88 -10 116 Z" fill="#0f3d26"/>
          <path d="M-8 -4 C38 20 88 42 138 22 C96 54 46 72 -8 92 Z" fill="#166534"/>
          <g transform="translate(46,44)">
            <path d="M0 0 C-18 -14 -26 6 -6 10 Z M0 0 C18 -14 26 6 6 10 Z" fill="#dc2626"/>
            <path d="M-4 6 L-14 28 L-3 23 L0 8 Z M4 6 L14 28 L3 23 L0 8 Z" fill="#b91c1c"/>
            <circle r="5.5" fill="#fbbf24"/>
          </g>
          <circle class="ev-bulb b1" cx="22" cy="76" r="4.8" fill="#fde047"/>
          <circle class="ev-bulb b2" cx="82" cy="48" r="4.5" fill="#fef08a"/>
          <circle class="ev-bulb b3" cx="124" cy="28" r="4.2" fill="#fb7185"/>
        </svg>
      </div>
      <div class="ev-corner-garland right">
        <svg viewBox="0 0 250 150">
          <g transform="scale(-1,1) translate(-250,0)">
            <path d="M-12 -8 C46 18 98 52 162 28 C116 68 56 88 -10 116 Z" fill="#0f3d26"/>
            <path d="M-8 -4 C38 20 88 42 138 22 C96 54 46 72 -8 92 Z" fill="#166534"/>
            <g transform="translate(46,44)">
              <path d="M0 0 C-18 -14 -26 6 -6 10 Z M0 0 C18 -14 26 6 6 10 Z" fill="#dc2626"/>
              <path d="M-4 6 L-14 28 L-3 23 L0 8 Z M4 6 L14 28 L3 23 L0 8 Z" fill="#b91c1c"/>
              <circle r="5.5" fill="#fbbf24"/>
            </g>
            <circle class="ev-bulb b2" cx="22" cy="76" r="4.8" fill="#fde047"/>
            <circle class="ev-bulb b3" cx="82" cy="48" r="4.5" fill="#fef08a"/>
            <circle class="ev-bulb b1" cx="124" cy="28" r="4.2" fill="#38bdf8"/>
          </g>
        </svg>
      </div>`;
  }
  if (theme === 'tet') {
    return `
      <div class="ev-corner-garland left ev-tet-corner">
        <svg viewBox="0 0 250 220">
          <path d="M-10 18 Q74 34 156 10 M18 26 Q62 62 110 58" stroke="#5c2814" stroke-width="5.5" fill="none" stroke-linecap="round"/>
          <g class="ev-lantern-swing s1" style="transform-origin:42px 26px">
            <line x1="42" y1="26" x2="42" y2="62" stroke="#fde047" stroke-width="2.5"/>
            <rect x="27" y="60" width="30" height="7" rx="3" fill="#f59e0b"/>
            <ellipse cx="42" cy="92" rx="32" ry="28" fill="#dc2626" stroke="#fde047" stroke-width="2.5"/>
            <ellipse cx="42" cy="92" rx="17" ry="27" fill="none" stroke="#fbbf24" stroke-width="1.6"/>
            <circle cx="42" cy="92" r="11" fill="#fde047" opacity=".48"/>
            <rect x="29" y="118" width="26" height="6" rx="3" fill="#f59e0b"/>
            <path d="M36 124 L34 154 M42 124 L42 160 M48 124 L50 154" stroke="#ef4444" stroke-width="2.4"/>
          </g>
          <g fill="#ff8fab">
            <circle cx="92" cy="22" r="8.5"/><circle cx="104" cy="26" r="7.5"/><circle cx="98" cy="24" r="3.2" fill="#fde047"/>
            <circle cx="136" cy="14" r="7.5"/><circle cx="146" cy="18" r="6.5"/><circle cx="141" cy="16" r="2.8" fill="#fde047"/>
          </g>
          <g fill="#fde047">
            <circle cx="104" cy="58" r="7.5"/><circle cx="114" cy="54" r="6.5"/><circle cx="109" cy="56" r="2.8" fill="#dc2626"/>
          </g>
        </svg>
      </div>
      <div class="ev-corner-garland right ev-tet-corner">
        <svg viewBox="0 0 250 240">
          <path d="M260 16 Q182 32 104 12" stroke="#5c2814" stroke-width="5.5" fill="none" stroke-linecap="round"/>
          <g class="ev-lantern-swing s2" style="transform-origin:206px 24px">
            <line x1="206" y1="24" x2="206" y2="52" stroke="#fde047" stroke-width="2.5"/>
            <ellipse cx="206" cy="80" rx="30" ry="25" fill="#dc2626" stroke="#fde047" stroke-width="2.5"/>
            <ellipse cx="206" cy="80" rx="15" ry="24" fill="none" stroke="#fbbf24" stroke-width="1.5"/>
            <line x1="206" y1="106" x2="206" y2="124" stroke="#fde047" stroke-width="2.5"/>
            <g transform="translate(206,158)">
              <polygon points="0,-34 34,0 0,34 -34,0" fill="#b91c1c" stroke="#fde047" stroke-width="2.8"/>
              <polygon points="0,-26 26,0 0,26 -26,0" fill="none" stroke="#fde68a" stroke-width="1.1"/>
              <text x="0" y="7" text-anchor="middle" fill="#fde047" font-family="Georgia,serif" font-weight="700" font-size="20">Tết</text>
            </g>
            <path d="M202 192 L200 218 M206 192 L206 222 M210 192 L212 218" stroke="#fde047" stroke-width="2"/>
          </g>
          <g fill="#ffd54f">
            <circle cx="142" cy="18" r="8"/><circle cx="154" cy="22" r="7"/><circle cx="148" cy="20" r="3" fill="#dc2626"/>
          </g>
        </svg>
      </div>`;
  }
  if (theme === 'trungthu') {
    return `
      <div class="ev-corner-garland left">
        <svg viewBox="0 0 240 200">
          <path d="M-8 16 Q72 32 146 10" stroke="#78350f" stroke-width="4.5" fill="none"/>
          <g class="ev-lantern-swing s1" style="transform-origin:54px 22px">
            <line x1="54" y1="22" x2="54" y2="54" stroke="#fde047" stroke-width="2.2"/>
            <polygon points="54,50 64,78 94,78 70,96 79,125 54,107 29,125 38,96 14,78 44,78" fill="#dc2626" stroke="#fde047" stroke-width="2.8"/>
            <circle cx="54" cy="89" r="12" fill="#fef08a"/>
          </g>
        </svg>
      </div>
      <div class="ev-corner-garland right">
        <svg viewBox="0 0 240 200">
          <path d="M248 16 Q168 32 94 10" stroke="#78350f" stroke-width="4.5" fill="none"/>
          <g class="ev-lantern-swing s2" style="transform-origin:188px 22px">
            <line x1="188" y1="22" x2="188" y2="56" stroke="#fde047" stroke-width="2.2"/>
            <ellipse cx="188" cy="84" rx="28" ry="24" fill="#f97316" stroke="#fde047" stroke-width="2.5"/>
            <circle cx="188" cy="84" r="10" fill="#fef9c3" opacity=".7"/>
          </g>
        </svg>
      </div>`;
  }
  return `
    <div class="ev-corner-garland left">
      <svg viewBox="0 0 220 170">
        <path d="M-10 14 Q62 34 134 10" stroke="#2e1065" stroke-width="4.5" fill="none"/>
        <g class="ev-lantern-swing s1" style="transform-origin:48px 22px">
          <line x1="48" y1="22" x2="48" y2="52" stroke="#c084fc" stroke-width="2"/>
          <polygon points="34,52 62,52 56,92 40,92" fill="#1e1b4b" stroke="#fb923c" stroke-width="2.4"/>
          <circle class="ev-bulb b1" cx="48" cy="72" r="7" fill="#fde047"/>
        </g>
      </svg>
    </div>
    <div class="ev-corner-garland right">
      <svg viewBox="0 0 220 170">
        <path d="M230 14 Q158 34 86 10" stroke="#2e1065" stroke-width="4.5" fill="none"/>
        <g class="ev-lantern-swing s2" style="transform-origin:172px 22px">
          <line x1="172" y1="22" x2="172" y2="54" stroke="#c084fc" stroke-width="2"/>
          <polygon points="158,54 186,54 180,94 164,94" fill="#1e1b4b" stroke="#fb923c" stroke-width="2.4"/>
          <circle class="ev-bulb b2" cx="172" cy="74" r="7" fill="#fb923c"/>
        </g>
      </svg>
    </div>`;
}

// Anchored 3D Amphitheater Diorama inside #bo-bai (frames the 6 Royal Deck cards & centered 3D Destiny Die; zero <p> tags!)
function renderDeckDiorama(theme) {
  if (theme === 'noel') {
    return `
      <div class="ev-diorama-sky">
        <svg viewBox="0 0 360 170">
          <defs>
            <radialGradient id="evNoelMoonGlow" cx="72%" cy="48%" r="48%">
              <stop offset="0%" stop-color="#fffef2" stop-opacity=".98"/>
              <stop offset="36%" stop-color="#fef3c7" stop-opacity=".86"/>
              <stop offset="64%" stop-color="#7dd3fc" stop-opacity=".24"/>
              <stop offset="100%" stop-color="#050e24" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="266" cy="82" r="80" fill="url(#evNoelMoonGlow)"/>
          <circle cx="266" cy="82" r="42" fill="#fffbeb"/>
          <g class="ev-sleigh-flight" fill="#0b1530">
            <path d="M74 102 C88 102 100 97 108 88 L136 88 L141 98 L79 98 Z"/>
            <path d="M68 106 C90 110 128 108 146 101" stroke="#fde68a" stroke-width="2" fill="none"/>
            <circle cx="104" cy="78" r="6.8"/>
            <g transform="translate(166,80) scale(.92)">
              <ellipse cx="14" cy="8" rx="13" ry="6.5"/><path d="M24 4 L31 -6 L35 -4 L28 7 Z"/>
              <path d="M31 -6 L28 -14 M31 -6 L36 -13" stroke="#0b1530" stroke-width="1.8"/>
              <path d="M6 13 L2 23 M11 13 L10 23 M21 13 L23 23 M25 12 L30 21" stroke="#0b1530" stroke-width="2"/>
            </g>
            <g transform="translate(210,71) scale(.88)">
              <ellipse cx="14" cy="8" rx="13" ry="6.5"/><path d="M24 4 L31 -6 L35 -4 L28 7 Z"/>
              <path d="M31 -6 L28 -14 M31 -6 L36 -13" stroke="#0b1530" stroke-width="1.8"/>
              <circle cx="36" cy="-4" r="2.3" fill="#ef4444"/>
            </g>
            <path d="M138 90 Q176 84 220 77" stroke="#fde047" stroke-width="1.2" fill="none" opacity=".8"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-side left">
        <svg viewBox="0 0 240 500">
          <polygon points="78,36 85,54 104,54 89,65 95,83 78,72 61,83 67,65 52,54 71,54" fill="#fde047"/>
          <polygon points="78,72 10,188 148,188" fill="#0f4c2c"/>
          <polygon points="78,138 -6,288 164,288" fill="#14532d"/>
          <polygon points="78,216 -18,402 184,402" fill="#0c3b21"/>
          <path d="M36 162 Q78 180 120 160 M14 248 Q78 274 142 244 M-2 344 Q82 380 166 340" stroke="#fde68a" stroke-width="2.4" fill="none" stroke-dasharray="4 8"/>
          <path d="M26 186 Q78 198 130 186 M6 286 Q78 302 152 286 M-8 398 Q82 416 176 398" stroke="#e2effc" stroke-width="6.5" fill="none" stroke-linecap="round" opacity=".88"/>
          <circle class="ev-bulb b1" cx="58" cy="148" r="6.5" fill="#ef4444"/><circle class="ev-bulb b2" cx="98" cy="170" r="6" fill="#fbbf24"/>
          <circle class="ev-bulb b3" cx="42" cy="236" r="7" fill="#fde047"/><circle class="ev-bulb b1" cx="108" cy="256" r="7" fill="#ef4444"/>
          <circle class="ev-bulb b2" cx="34" cy="336" r="7.5" fill="#38bdf8"/><circle class="ev-bulb b3" cx="94" cy="352" r="8" fill="#fbbf24"/>
          <g transform="translate(8,406)">
            <rect x="0" y="12" width="74" height="66" rx="5" fill="#b45309"/><rect x="30" y="12" width="14" height="66" fill="#dc2626"/>
            <rect x="-3" y="6" width="80" height="14" rx="4" fill="#d97706"/><rect x="30" y="6" width="14" height="14" fill="#ef4444"/>
            <path d="M37 6 C21 -10 13 6 33 8 Z M37 6 C53 -10 61 6 41 8 Z" fill="#ef4444"/>
          </g>
          <g transform="translate(92,424)">
            <rect x="0" y="8" width="56" height="48" rx="4" fill="#dc2626"/><rect x="22" y="8" width="11" height="48" fill="#fde047"/>
            <path d="M27 8 C15 -5 9 7 24 8 Z M27 8 C39 -5 45 7 30 8 Z" fill="#fde047"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-side right">
        <svg viewBox="0 0 240 500">
          <g transform="translate(76,168)">
            <rect x="18" y="64" width="144" height="152" fill="#3b2316"/>
            <polygon points="4,68 90,6 176,68" fill="#e2effc"/>
            <polygon points="14,68 90,16 166,68" fill="#5c341f"/>
            <path d="M4 68 Q90 80 176 68" stroke="#ffffff" stroke-width="9" fill="none" stroke-linecap="round"/>
            <rect class="ev-bulb b2" x="42" y="92" width="30" height="38" rx="4" fill="#fde047"/>
            <rect class="ev-bulb b1" x="102" y="92" width="30" height="38" rx="4" fill="#fbbf24"/>
            <rect class="ev-bulb b3" x="42" y="148" width="30" height="40" rx="4" fill="#fbbf24"/>
            <rect class="ev-bulb b2" x="102" y="148" width="30" height="40" rx="4" fill="#fde047"/>
          </g>
          <g stroke="#5c3a24" stroke-width="6.5" stroke-linecap="round">
            <line x1="22" y1="422" x2="22" y2="472"/><line x1="64" y1="414" x2="64" y2="468"/><line x1="106" y1="408" x2="106" y2="464"/>
            <line x1="12" y1="434" x2="116" y2="418"/><line x1="12" y1="454" x2="116" y2="438"/>
          </g>
          <g class="ev-snowman-bob" transform="translate(174,380)">
            <circle cx="0" cy="56" r="40" fill="#f1f5f9"/>
            <circle cx="0" cy="4" r="28" fill="#ffffff"/>
            <path d="M-24 -10 C-20 -34 20 -34 24 -10 Z" fill="#dc2626"/>
            <rect x="-26" y="-13" width="52" height="9" rx="4.5" fill="#ffffff"/>
            <circle cx="0" cy="-32" r="6.5" fill="#ffffff"/>
            <circle cx="-9" cy="0" r="3" fill="#0f172a"/><circle cx="8" cy="0" r="3" fill="#0f172a"/>
            <polygon points="-2,4 -19,9 -2,12" fill="#f97316"/>
            <path d="M-22 23 Q0 31 22 23" stroke="#dc2626" stroke-width="10" fill="none" stroke-linecap="round"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-floor noel"></div>`;
  }
  if (theme === 'tet') {
    return `
      <div class="ev-diorama-side left">
        <svg viewBox="0 0 240 500">
          <path d="M-12 132 Q48 164 98 144 M-8 214 Q54 230 88 208" stroke="#5c2814" stroke-width="5" fill="none"/>
          <g fill="#fde047">
            <circle cx="46" cy="148" r="9.5"/><circle cx="60" cy="154" r="8.5"/><circle cx="53" cy="151" r="3.2" fill="#dc2626"/>
            <circle cx="88" cy="142" r="8.5"/><circle cx="70" cy="214" r="9.5"/><circle cx="82" cy="208" r="8"/>
          </g>
          <g class="ev-lion-bob" transform="translate(8,274)">
            <ellipse cx="74" cy="62" rx="60" ry="48" fill="#dc2626" stroke="#fde047" stroke-width="3.5"/>
            <path d="M22 46 Q74 16 126 46" stroke="#ffffff" stroke-width="10" fill="none" stroke-linecap="round"/>
            <circle cx="50" cy="52" r="14" fill="#ffffff"/><circle cx="50" cy="52" r="7" fill="#111827"/>
            <circle cx="98" cy="52" r="14" fill="#ffffff"/><circle cx="98" cy="52" r="7" fill="#111827"/>
            <circle cx="74" cy="29" r="8.5" fill="#fde047"/>
            <path d="M36 80 Q74 98 112 80" fill="#7f1d1d" stroke="#fde047" stroke-width="2.8"/>
            <rect x="38" y="94" width="72" height="114" rx="6" fill="#b91c1c" stroke="#fde047" stroke-width="2.8"/>
            <text x="74" y="122" text-anchor="middle" fill="#fef08a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Chúc</text>
            <text x="74" y="144" text-anchor="middle" fill="#fef08a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Mừng</text>
            <text x="74" y="166" text-anchor="middle" fill="#fef08a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Năm</text>
            <text x="74" y="188" text-anchor="middle" fill="#fef08a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Mới</text>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-side right">
        <svg viewBox="0 0 240 500">
          <path d="M56 136 Q156 120 252 74 L252 146 L70 164 Z" fill="#2b1924" stroke="#fde047" stroke-width="2"/>
          <g class="ev-lantern-swing s1" style="transform-origin:114px 160px">
            <line x1="114" y1="160" x2="114" y2="186" stroke="#fde047" stroke-width="2"/>
            <ellipse cx="114" cy="210" rx="25" ry="21" fill="#ef4444" stroke="#fde047" stroke-width="2"/>
          </g>
          <rect x="160" y="206" width="56" height="128" rx="4" fill="#991b1b" stroke="#fde047" stroke-width="2.4"/>
          <text x="188" y="236" text-anchor="middle" fill="#fde68a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Vạn</text>
          <text x="188" y="261" text-anchor="middle" fill="#fde68a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Sự</text>
          <text x="188" y="286" text-anchor="middle" fill="#fde68a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Như</text>
          <text x="188" y="311" text-anchor="middle" fill="#fde68a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Ý</text>
          <g transform="translate(124,394)">
            <circle cx="50" cy="24" r="44" fill="#15803d" stroke="#14532d" stroke-width="3"/>
            <path d="M28 -15 Q40 24 28 63 M50 -20 Q60 24 50 68 M72 -15 Q82 24 72 63" stroke="#052e16" stroke-width="3.2" fill="none"/>
            <polygon points="44,4 64,24 44,44 24,24" fill="#dc2626" stroke="#fde047" stroke-width="1.8"/>
            <text x="44" y="29" text-anchor="middle" fill="#fde047" font-family="Georgia,serif" font-weight="700" font-size="11.5">Tết</text>
          </g>
          <g transform="translate(52,420)">
            <rect x="0" y="0" width="80" height="54" rx="6" fill="#3f6212" stroke="#bef264" stroke-width="2"/>
            <line x1="26" y1="0" x2="26" y2="54" stroke="#fef9c3" stroke-width="2.2"/><line x1="54" y1="0" x2="54" y2="54" stroke="#fef9c3" stroke-width="2.2"/>
            <line x1="0" y1="18" x2="80" y2="18" stroke="#fef9c3" stroke-width="2.2"/><line x1="0" y1="36" x2="80" y2="36" stroke="#fef9c3" stroke-width="2.2"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-floor tet"></div>`;
  }
  if (theme === 'trungthu') {
    return `
      <div class="ev-diorama-sky">
        <svg viewBox="0 0 360 180">
          <defs>
            <radialGradient id="evTtMoon" cx="72%" cy="48%" r="48%">
              <stop offset="0%" stop-color="#fffef0"/><stop offset="44%" stop-color="#fde047" stop-opacity=".92"/>
              <stop offset="72%" stop-color="#f59e0b" stop-opacity=".28"/><stop offset="100%" stop-color="#080e26" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="264" cy="86" r="84" fill="url(#evTtMoon)"/>
          <circle cx="264" cy="86" r="46" fill="#fef9c3"/>
        </svg>
      </div>
      <div class="ev-diorama-side left">
        <svg viewBox="0 0 240 480">
          <path d="M22 474 C28 386 38 308 26 226 M32 318 Q84 268 134 274" stroke="#5c2d16" stroke-width="11" fill="none" stroke-linecap="round"/>
          <circle cx="42" cy="214" r="52" fill="#0f3d2e" opacity=".92"/>
          <circle cx="94" cy="246" r="42" fill="#14532d" opacity=".88"/>
          <g class="ev-lantern-swing s1" style="transform-origin:118px 274px">
            <line x1="118" y1="274" x2="118" y2="306" stroke="#fde047" stroke-width="2.2"/>
            <polygon points="118,302 126,325 151,325 131,340 138,364 118,349 98,364 105,340 85,325 110,325" fill="#dc2626" stroke="#fde047" stroke-width="2.4"/>
            <circle cx="118" cy="335" r="9.5" fill="#fef08a"/>
          </g>
          <g transform="translate(36,418)">
            <ellipse cx="46" cy="36" rx="52" ry="15" fill="#78350f" stroke="#fde047" stroke-width="2"/>
            <rect x="16" y="12" width="28" height="22" rx="6" fill="#d97706" stroke="#fef08a" stroke-width="1.6"/>
            <rect x="48" y="8" width="30" height="26" rx="7" fill="#b45309" stroke="#fef08a" stroke-width="1.6"/>
            <circle cx="30" cy="23" r="4.5" fill="#fef08a"/><circle cx="63" cy="21" r="5" fill="#fef08a"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-side right">
        <svg viewBox="0 0 240 480">
          <g class="ev-lantern-swing s2" style="transform-origin:178px 186px">
            <line x1="178" y1="186" x2="178" y2="218" stroke="#fde047" stroke-width="2"/>
            <ellipse cx="178" cy="242" rx="26" ry="22" fill="#f97316" stroke="#fde047" stroke-width="2.2"/>
            <circle cx="178" cy="242" r="9" fill="#fef9c3" opacity=".82"/>
          </g>
          <g class="ev-rabbit-bob" transform="translate(142,374)">
            <ellipse cx="0" cy="36" rx="36" ry="42" fill="#f8fafc"/>
            <circle cx="-8" cy="-14" r="25" fill="#ffffff"/>
            <ellipse cx="-18" cy="-54" rx="8" ry="26" transform="rotate(-10 -18 -54)" fill="#ffffff" stroke="#fbcfe8" stroke-width="2"/>
            <ellipse cx="4" cy="-56" rx="8" ry="26" transform="rotate(8 4 -56)" fill="#ffffff" stroke="#fbcfe8" stroke-width="2"/>
            <circle cx="-15" cy="-16" r="3.5" fill="#e11d48"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-floor trungthu"></div>`;
  }
  return `
    <div class="ev-diorama-sky">
      <svg viewBox="0 0 360 180">
        <defs>
          <radialGradient id="evHwMoon" cx="72%" cy="48%" r="48%">
            <stop offset="0%" stop-color="#fde68a"/><stop offset="46%" stop-color="#f97316" stop-opacity=".75"/>
            <stop offset="76%" stop-color="#9333ea" stop-opacity=".28"/><stop offset="100%" stop-color="#0d0618" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="264" cy="86" r="82" fill="url(#evHwMoon)"/>
        <circle cx="264" cy="86" r="44" fill="#fed7aa"/>
        <path d="M214 78 C224 68 234 72 240 80 C246 72 256 68 266 78 C255 79 247 84 240 90 C233 84 225 79 214 78 Z" fill="#1e0b36"/>
      </svg>
    </div>
    <div class="ev-diorama-side left">
      <svg viewBox="0 0 240 480">
        <path d="M18 470 C24 378 16 300 44 236 M30 322 Q74 288 108 296" stroke="#2e1065" stroke-width="8" fill="none" stroke-linecap="round"/>
        <g class="ev-lantern-swing s1" style="transform-origin:98px 294px">
          <line x1="98" y1="294" x2="98" y2="322" stroke="#c084fc" stroke-width="2"/>
          <polygon points="86,322 110,322 105,356 91,356" fill="#1e1b4b" stroke="#fb923c" stroke-width="2"/>
          <circle class="ev-bulb b2" cx="98" cy="339" r="5.5" fill="#fde047"/>
        </g>
        <g class="ev-pumpkin-bob" transform="translate(72,402)">
          <ellipse cx="0" cy="24" rx="50" ry="40" fill="#ea580c" stroke="#7c2d12" stroke-width="3"/>
          <rect x="-5" y="-22" width="10" height="12" rx="3" fill="#15803d"/>
          <polygon points="-22,14 -9,0 -4,18" fill="#fef08a"/><polygon points="22,14 9,0 4,18" fill="#fef08a"/>
          <path d="M-26 34 L-12 44 L0 36 L12 44 L26 34 L16 50 L-16 50 Z" fill="#fde047"/>
        </g>
      </svg>
    </div>
    <div class="ev-diorama-side right">
      <svg viewBox="0 0 240 480">
        <path d="M84,468 L84,328 L108,266 L132,328 L132,358 L164,358 L164,248 L194,176 L224,248 L224,468 Z" fill="#170b2c" stroke="#9333ea" stroke-width="2.2"/>
        <rect class="ev-bulb b1" x="187" y="268" width="14" height="24" rx="7" fill="#fde047"/>
        <rect class="ev-bulb b3" x="101" y="346" width="12" height="20" rx="6" fill="#fb923c"/>
        <rect class="ev-bulb b2" x="187" y="336" width="14" height="24" rx="7" fill="#fb923c"/>
      </svg>
    </div>
    <div class="ev-diorama-floor halloween"></div>`;
}

export function applyEventTheme(rawTheme) {
  if (typeof document === 'undefined' || !document.body) return 'default';
  const theme = resolveEventTheme(rawTheme);
  document.documentElement.dataset.eventTheme = theme;

  // 1) Swap 6 Royal Deck 3D Card Artworks + Flip-Back Ghost & Medallion + Snow Caps
  const cards = [...document.querySelectorAll('#bo-bai .rdeck-card')];
  cards.forEach((card, idx) => {
    const artUrl = getEventCardArtUrl(idx + 1, theme);
    card.querySelectorAll('.rdeck-art-img, .rdeck-back-ghost, .rdeck-back-art-medallion img').forEach(img => {
      if (img.getAttribute('src') !== artUrl) img.setAttribute('src', artUrl);
    });
    const floatBox = card.querySelector('.rdeck-float');
    let snowCap = card.querySelector('.rdeck-snow-cap');
    if (theme === 'noel' && floatBox) {
      if (!snowCap) {
        snowCap = document.createElement('i');
        snowCap.className = 'rdeck-snow-cap';
        snowCap.setAttribute('aria-hidden', 'true');
        snowCap.innerHTML = SNOW_CAP_SVG;
        floatBox.append(snowCap);
      }
      snowCap.hidden = false;
    } else if (snowCap) {
      snowCap.hidden = true;
    }
  });

  // 2) Update Destiny Die Golden Magic Rings
  const arena = document.querySelector('#bo-bai .destiny-arena');
  if (arena) {
    let rings = arena.querySelector('.ev-destiny-rings');
    if (theme !== 'default') {
      if (!rings) {
        rings = document.createElement('i');
        rings.className = 'ev-destiny-rings';
        rings.setAttribute('aria-hidden', 'true');
        arena.prepend(rings);
      }
      rings.hidden = false;
    } else if (rings) {
      rings.hidden = true;
    }
  }

  // 3) Update Floating Capsule Navbar Ornaments across all 4 Festival Worlds (Noel / Tết / Trung Thu / Halloween)
  const nav = document.querySelector('nav');
  if (nav) {
    let ornL = nav.querySelector('.ev-nav-ornament.left');
    let ornR = nav.querySelector('.ev-nav-ornament.right');
    const NAV_ORNAMENTS = {
      noel: SANTA_HAT_SVG,
      tet: TET_NAV_BLOSSOM_SVG,
      trungthu: TRUNGTHU_NAV_STAR_SVG,
      halloween: HALLOWEEN_NAV_CREST_SVG
    };
    const svgMarkup = NAV_ORNAMENTS[theme];
    if (svgMarkup) {
      if (!ornL) {
        ornL = document.createElement('i');
        ornL.className = 'ev-nav-ornament left';
        ornL.setAttribute('aria-hidden', 'true');
        nav.append(ornL);
      }
      if (!ornR) {
        ornR = document.createElement('i');
        ornR.className = 'ev-nav-ornament right';
        ornR.setAttribute('aria-hidden', 'true');
        nav.append(ornR);
      }
      ornL.innerHTML = svgMarkup;
      ornR.innerHTML = svgMarkup;
      ornL.hidden = false;
      ornR.hidden = false;
    } else {
      if (ornL) ornL.hidden = true;
      if (ornR) ornR.hidden = true;
    }
  }

  // 4) Update Back-to-Top Santa Hat & AI Copilot Festive Emblem
  const backTop = document.querySelector('#back-top');
  if (backTop) {
    let hat = backTop.querySelector('.ev-backtop-hat');
    if (theme === 'noel') {
      if (!hat) {
        hat = document.createElement('i');
        hat.className = 'ev-backtop-hat';
        hat.setAttribute('aria-hidden', 'true');
        hat.innerHTML = SANTA_HAT_SVG;
        backTop.append(hat);
      }
      hat.hidden = false;
    } else if (hat) {
      hat.hidden = true;
    }
  }

  const fabOrb = document.querySelector('#tuspace-ai-fab .pai-fab-orb');
  if (fabOrb) {
    if (!fabOrb.dataset.origHtml) fabOrb.dataset.origHtml = fabOrb.innerHTML;
    fabOrb.innerHTML = FAB_ICONS[theme] || fabOrb.dataset.origHtml;
  }

  // 5) Mount Top Canopy Garlands (#event-stage-3d) + #bo-bai 3D Amphitheater Diorama (.ev-deck-diorama)
  let stage = document.querySelector('#event-stage-3d');
  const deckSection = document.querySelector('#bo-bai');
  let diorama = deckSection?.querySelector('.ev-deck-diorama');

  if (theme === 'default') {
    if (stage) {
      stage.hidden = true;
      stage.dataset.renderedTheme = 'default';
      stage.innerHTML = '';
    }
    if (diorama) {
      diorama.hidden = true;
      diorama.dataset.renderedTheme = 'default';
      diorama.innerHTML = '';
    }
    return theme;
  }

  if (!stage) {
    stage = document.createElement('div');
    stage.id = 'event-stage-3d';
    stage.setAttribute('aria-hidden', 'true');
    const anchor = document.querySelector('#game-bg');
    if (anchor?.parentNode) anchor.after(stage);
    else document.body.prepend(stage);
  }
  stage.hidden = false;
  if (stage.dataset.renderedTheme !== theme) {
    stage.dataset.renderedTheme = theme;
    stage.innerHTML = renderTopCanopy(theme);
  }

  if (deckSection) {
    if (!diorama) {
      diorama = document.createElement('div');
      diorama.className = 'ev-deck-diorama';
      diorama.setAttribute('aria-hidden', 'true');
      deckSection.prepend(diorama);
    }
    diorama.hidden = false;
    if (diorama.dataset.renderedTheme !== theme) {
      diorama.dataset.renderedTheme = theme;
      diorama.innerHTML = renderDeckDiorama(theme);
    }
  }

  return theme;
}
