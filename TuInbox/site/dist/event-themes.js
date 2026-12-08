// Multi-Plane 3D Festival & Seasonal Event Stage Engine (Noel · Tết Nguyên Đán · Trung Thu · Halloween · Default Royal Cosmic).
// Pure GPU-composited SVG + 3D CSS parallax planes (zero extra <canvas>, zero <p> inside #bo-bai, zero external requests).
import { resolveEventTheme } from './portfolio-motion.js?v=3d66';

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
  if (theme === 'noel') return `cards/noel-${n}.webp?v=3d66`;
  if (theme === 'tet') return `cards/tet-${n}.webp?v=3d66`;
  if (theme === 'trungthu') return `cards/trungthu-${n}.webp?v=3d66`;
  if (theme === 'halloween') return `cards/halloween-${n}.webp?v=3d66`;
  return `cards/card-${n}.webp?v=3d66`;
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

// Top-corner viewport canopy garlands (positioned above top fade at z-index 57, pointer-events:none, multi-stop 3D shaded)
function renderTopCanopy(theme) {
  if (theme === 'noel') {
    return `
      <div class="ev-corner-garland left">
        <svg viewBox="0 0 250 155">
          <defs>
            <linearGradient id="evCanPineL" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#34d399"/><stop offset="48%" stop-color="#15803d"/><stop offset="100%" stop-color="#052e16"/>
            </linearGradient>
            <radialGradient id="evCanBulbL"><stop offset="0%" stop-color="#ffffff"/><stop offset="42%" stop-color="#fde047" stop-opacity=".85"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
            <linearGradient id="evCanBowL" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fb7185"/><stop offset="48%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/>
            </linearGradient>
          </defs>
          <path d="M-12 -8 C46 18 98 52 166 28 C118 70 58 90 -10 118 Z" fill="#052e16"/>
          <path d="M-8 -4 C38 20 88 42 142 22 C98 56 48 74 -8 94 Z" fill="url(#evCanPineL)"/>
          <path d="M-4 6 C32 22 76 34 126 20 C94 34 52 44 -4 52 Z" fill="#f8fafc" opacity=".82"/>
          <g transform="translate(48,46)">
            <path d="M0 0 C-20 -15 -28 7 -6 11 Z M0 0 C20 -15 28 7 6 11 Z" fill="url(#evCanBowL)" stroke="#fecdd3" stroke-width=".8"/>
            <path d="M-4 6 L-15 30 L-3 24 L0 8 Z M4 6 L15 30 L3 24 L0 8 Z" fill="#991b1b"/>
            <circle r="6" fill="#fde047" stroke="#b45309" stroke-width="1"/>
          </g>
          <circle cx="24" cy="78" r="13" fill="url(#evCanBulbL)"/><circle class="ev-bulb b1" cx="24" cy="78" r="4.8" fill="#fef08a"/>
          <circle cx="84" cy="48" r="12" fill="url(#evCanBulbL)"/><circle class="ev-bulb b2" cx="84" cy="48" r="4.5" fill="#fffbeb"/>
          <circle cx="126" cy="28" r="11" fill="url(#evCanBulbL)"/><circle class="ev-bulb b3" cx="126" cy="28" r="4.2" fill="#fb7185"/>
        </svg>
      </div>
      <div class="ev-corner-garland right">
        <svg viewBox="0 0 250 155">
          <defs>
            <linearGradient id="evCanPineR" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#34d399"/><stop offset="48%" stop-color="#15803d"/><stop offset="100%" stop-color="#052e16"/>
            </linearGradient>
            <radialGradient id="evCanBulbR"><stop offset="0%" stop-color="#ffffff"/><stop offset="42%" stop-color="#fde047" stop-opacity=".85"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
            <linearGradient id="evCanBowR" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fb7185"/><stop offset="48%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/>
            </linearGradient>
          </defs>
          <g transform="scale(-1,1) translate(-250,0)">
            <path d="M-12 -8 C46 18 98 52 166 28 C118 70 58 90 -10 118 Z" fill="#052e16"/>
            <path d="M-8 -4 C38 20 88 42 142 22 C98 56 48 74 -8 94 Z" fill="url(#evCanPineR)"/>
            <path d="M-4 6 C32 22 76 34 126 20 C94 34 52 44 -4 52 Z" fill="#f8fafc" opacity=".82"/>
            <g transform="translate(48,46)">
              <path d="M0 0 C-20 -15 -28 7 -6 11 Z M0 0 C20 -15 28 7 6 11 Z" fill="url(#evCanBowR)" stroke="#fecdd3" stroke-width=".8"/>
              <path d="M-4 6 L-15 30 L-3 24 L0 8 Z M4 6 L15 30 L3 24 L0 8 Z" fill="#991b1b"/>
              <circle r="6" fill="#fde047" stroke="#b45309" stroke-width="1"/>
            </g>
            <circle cx="24" cy="78" r="13" fill="url(#evCanBulbR)"/><circle class="ev-bulb b2" cx="24" cy="78" r="4.8" fill="#fef08a"/>
            <circle cx="84" cy="48" r="12" fill="url(#evCanBulbR)"/><circle class="ev-bulb b3" cx="84" cy="48" r="4.5" fill="#fffbeb"/>
            <circle cx="126" cy="28" r="11" fill="url(#evCanBulbR)"/><circle class="ev-bulb b1" cx="126" cy="28" r="4.2" fill="#38bdf8"/>
          </g>
        </svg>
      </div>`;
  }
  if (theme === 'tet') {
    return `
      <div class="ev-corner-garland left ev-tet-corner">
        <svg viewBox="0 0 250 220">
          <defs>
            <radialGradient id="evCanTetSilkL" cx="46%" cy="42%" r="58%">
              <stop offset="0%" stop-color="#fffbeb"/><stop offset="34%" stop-color="#fbbf24"/><stop offset="72%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/>
            </radialGradient>
          </defs>
          <path d="M-10 18 Q74 34 156 10 M18 26 Q62 62 110 58" stroke="#451a03" stroke-width="6" fill="none" stroke-linecap="round"/>
          <g class="ev-lantern-swing s1" style="transform-origin:42px 26px">
            <line x1="42" y1="26" x2="42" y2="62" stroke="#fde047" stroke-width="2.5"/>
            <rect x="27" y="59" width="30" height="8" rx="3" fill="#b45309" stroke="#fde047" stroke-width="1.2"/>
            <ellipse cx="42" cy="92" rx="33" ry="28" fill="url(#evCanTetSilkL)" stroke="#fde047" stroke-width="2.4"/>
            <ellipse cx="42" cy="92" rx="17" ry="27" fill="none" stroke="#fef08a" stroke-width="1.4" opacity=".82"/>
            <rect x="29" y="118" width="26" height="7" rx="3" fill="#b45309" stroke="#fde047" stroke-width="1.2"/>
            <path d="M36 125 L34 156 M42 125 L42 162 M48 125 L50 156" stroke="#ef4444" stroke-width="2.5"/>
          </g>
          <g fill="#ff8fab">
            <circle cx="92" cy="22" r="8.5"/><circle cx="104" cy="26" r="7.5"/><circle cx="98" cy="15" r="7.5"/><circle cx="98" cy="22" r="3.4" fill="#fde047"/>
            <circle cx="136" cy="14" r="7.5"/><circle cx="146" cy="18" r="6.5"/><circle cx="141" cy="16" r="2.8" fill="#fde047"/>
          </g>
          <g fill="#fde047">
            <circle cx="104" cy="58" r="7.5"/><circle cx="114" cy="54" r="6.5"/><circle cx="109" cy="49" r="6.5"/><circle cx="109" cy="55" r="2.8" fill="#dc2626"/>
          </g>
        </svg>
      </div>
      <div class="ev-corner-garland right ev-tet-corner">
        <svg viewBox="0 0 250 240">
          <defs>
            <radialGradient id="evCanTetSilkR" cx="46%" cy="42%" r="58%">
              <stop offset="0%" stop-color="#fffbeb"/><stop offset="34%" stop-color="#fbbf24"/><stop offset="72%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/>
            </radialGradient>
          </defs>
          <path d="M260 16 Q182 32 104 12" stroke="#451a03" stroke-width="6" fill="none" stroke-linecap="round"/>
          <g class="ev-lantern-swing s2" style="transform-origin:206px 24px">
            <line x1="206" y1="24" x2="206" y2="52" stroke="#fde047" stroke-width="2.5"/>
            <rect x="192" y="50" width="28" height="7" rx="3" fill="#b45309" stroke="#fde047" stroke-width="1.2"/>
            <ellipse cx="206" cy="80" rx="31" ry="25" fill="url(#evCanTetSilkR)" stroke="#fde047" stroke-width="2.4"/>
            <ellipse cx="206" cy="80" rx="15" ry="24" fill="none" stroke="#fef08a" stroke-width="1.4" opacity=".82"/>
            <line x1="206" y1="106" x2="206" y2="124" stroke="#fde047" stroke-width="2.5"/>
            <g transform="translate(206,158)">
              <polygon points="0,-34 34,0 0,34 -34,0" fill="#991b1b" stroke="#fde047" stroke-width="2.8"/>
              <polygon points="0,-26 26,0 0,26 -26,0" fill="none" stroke="#fde68a" stroke-width="1.1"/>
              <text x="0" y="7" text-anchor="middle" fill="#fef08a" font-family="Georgia,serif" font-weight="700" font-size="20">Tết</text>
            </g>
            <path d="M202 192 L200 218 M206 192 L206 222 M210 192 L212 218" stroke="#fde047" stroke-width="2"/>
          </g>
          <g fill="#ffd54f">
            <circle cx="142" cy="18" r="8"/><circle cx="154" cy="22" r="7"/><circle cx="148" cy="12" r="7"/><circle cx="148" cy="19" r="3" fill="#dc2626"/>
          </g>
        </svg>
      </div>`;
  }
  if (theme === 'trungthu') {
    return `
      <div class="ev-corner-garland left">
        <svg viewBox="0 0 240 205">
          <defs>
            <radialGradient id="evCanTtStar" cx="50%" cy="48%" r="55%">
              <stop offset="0%" stop-color="#fffef0"/><stop offset="32%" stop-color="#fde047"/><stop offset="70%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/>
            </radialGradient>
          </defs>
          <path d="M-8 16 Q72 32 148 10" stroke="#5c341f" stroke-width="5" fill="none" stroke-linecap="round"/>
          <g fill="#fde047">
            <circle cx="106" cy="20" r="4.5"/><circle cx="114" cy="17" r="4"/><circle cx="122" cy="21" r="3.5"/>
          </g>
          <g class="ev-lantern-swing s1" style="transform-origin:54px 22px">
            <line x1="54" y1="22" x2="54" y2="52" stroke="#fde047" stroke-width="2.2"/>
            <circle cx="54" cy="89" r="44" fill="#fbbf24" opacity=".18"/>
            <polygon points="54,48 64,78 96,78 70,96 80,127 54,108 28,127 38,96 12,78 44,78" fill="url(#evCanTtStar)" stroke="#fde047" stroke-width="2.6"/>
            <circle cx="54" cy="90" r="15" fill="none" stroke="#fef08a" stroke-width="1.4"/>
            <path d="M51 112 v26 M57 112 v26" stroke="#ef4444" stroke-width="2.2"/>
          </g>
        </svg>
      </div>
      <div class="ev-corner-garland right">
        <svg viewBox="0 0 240 205">
          <defs>
            <radialGradient id="evCanTtSilk" cx="48%" cy="44%" r="56%">
              <stop offset="0%" stop-color="#fffef0"/><stop offset="38%" stop-color="#fde047"/><stop offset="76%" stop-color="#f97316"/><stop offset="100%" stop-color="#9a3412"/>
            </radialGradient>
          </defs>
          <path d="M248 16 Q168 32 92 10" stroke="#5c341f" stroke-width="5" fill="none" stroke-linecap="round"/>
          <g class="ev-lantern-swing s2" style="transform-origin:188px 22px">
            <line x1="188" y1="22" x2="188" y2="56" stroke="#fde047" stroke-width="2.2"/>
            <rect x="175" y="54" width="26" height="6" rx="2.5" fill="#b45309" stroke="#fde047" stroke-width="1.1"/>
            <ellipse cx="188" cy="84" rx="29" ry="24" fill="url(#evCanTtSilk)" stroke="#fde047" stroke-width="2.4"/>
            <ellipse cx="188" cy="84" rx="14" ry="23" fill="none" stroke="#fef9c3" stroke-width="1.3" opacity=".8"/>
            <rect x="176" y="106" width="24" height="6" rx="2.5" fill="#b45309" stroke="#fde047" stroke-width="1.1"/>
            <path d="M184 112 v24 M188 112 v28 M192 112 v24" stroke="#f97316" stroke-width="2.2"/>
          </g>
        </svg>
      </div>`;
  }
  return `
    <div class="ev-corner-garland left">
      <svg viewBox="0 0 220 175">
        <defs>
          <radialGradient id="evCanHwGlowL"><stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="#fde047"/><stop offset="78%" stop-color="#f97316" stop-opacity=".4"/><stop offset="100%" stop-color="#9333ea" stop-opacity="0"/></radialGradient>
        </defs>
        <path d="M-10 14 Q62 34 138 10 M30 22 Q68 46 102 38" stroke="#3b0764" stroke-width="5" fill="none" stroke-linecap="round"/>
        <g class="ev-lantern-swing s1" style="transform-origin:48px 22px">
          <line x1="48" y1="22" x2="48" y2="50" stroke="#c084fc" stroke-width="2.2"/>
          <polygon points="40,44 56,44 64,54 32,54" fill="#312e81" stroke="#fb923c" stroke-width="1.8"/>
          <polygon points="34,54 62,54 56,94 40,94" fill="#1e1b4b" stroke="#fb923c" stroke-width="2.4"/>
          <circle class="ev-bulb b1" cx="48" cy="73" r="16" fill="url(#evCanHwGlowL)"/>
        </g>
      </svg>
    </div>
    <div class="ev-corner-garland right">
      <svg viewBox="0 0 220 175">
        <defs>
          <radialGradient id="evCanHwGlowR"><stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="#fb923c"/><stop offset="78%" stop-color="#c084fc" stop-opacity=".42"/><stop offset="100%" stop-color="#581c87" stop-opacity="0"/></radialGradient>
        </defs>
        <path d="M230 14 Q158 34 82 10 M190 22 Q152 46 118 38" stroke="#3b0764" stroke-width="5" fill="none" stroke-linecap="round"/>
        <g class="ev-lantern-swing s2" style="transform-origin:172px 22px">
          <line x1="172" y1="22" x2="172" y2="52" stroke="#c084fc" stroke-width="2.2"/>
          <polygon points="164,46 180,46 188,56 156,56" fill="#312e81" stroke="#fb923c" stroke-width="1.8"/>
          <polygon points="158,56 186,56 180,96 164,96" fill="#1e1b4b" stroke="#fb923c" stroke-width="2.4"/>
          <circle class="ev-bulb b2" cx="172" cy="75" r="16" fill="url(#evCanHwGlowR)"/>
        </g>
      </svg>
    </div>`;
}

// Anchored 3D Amphitheater Diorama inside #bo-bai (physically-shaded multi-stop gradients, zero CSS filter blur, zero <p> tags!)
function renderDeckDiorama(theme) {
  if (theme === 'noel') {
    return `
      <div class="ev-diorama-sky">
        <svg viewBox="0 0 360 170">
          <defs>
            <radialGradient id="evNoelMoonGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fffef5" stop-opacity=".98"/>
              <stop offset="36%" stop-color="#fef3c7" stop-opacity=".82"/>
              <stop offset="68%" stop-color="#7dd3fc" stop-opacity=".22"/>
              <stop offset="100%" stop-color="#050e24" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="evNoelMoonDisc" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stop-color="#ffffff"/><stop offset="65%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#fde68a"/>
            </radialGradient>
          </defs>
          <circle cx="266" cy="82" r="82" fill="url(#evNoelMoonGlow)"/>
          <circle cx="266" cy="82" r="42" fill="url(#evNoelMoonDisc)"/>
          <circle cx="252" cy="74" r="8" fill="#f59e0b" opacity=".12"/>
          <circle cx="278" cy="92" r="11" fill="#f59e0b" opacity=".1"/>
          <g class="ev-sleigh-flight" fill="#09132c">
            <path d="M74 102 C88 102 100 97 108 88 L136 88 L141 98 L79 98 Z"/>
            <path d="M68 106 C90 110 128 108 146 101" stroke="#fde68a" stroke-width="2" fill="none"/>
            <circle cx="104" cy="78" r="6.8"/>
            <g transform="translate(166,80) scale(.92)">
              <ellipse cx="14" cy="8" rx="13" ry="6.5"/><path d="M24 4 L31 -6 L35 -4 L28 7 Z"/>
              <path d="M31 -6 L28 -14 M31 -6 L36 -13" stroke="#09132c" stroke-width="1.8"/>
              <path d="M6 13 L2 23 M11 13 L10 23 M21 13 L23 23 M25 12 L30 21" stroke="#09132c" stroke-width="2"/>
            </g>
            <g transform="translate(210,71) scale(.88)">
              <ellipse cx="14" cy="8" rx="13" ry="6.5"/><path d="M24 4 L31 -6 L35 -4 L28 7 Z"/>
              <path d="M31 -6 L28 -14 M31 -6 L36 -13" stroke="#09132c" stroke-width="1.8"/>
              <circle cx="36" cy="-4" r="2.6" fill="#ef4444"/>
            </g>
            <path d="M138 90 Q176 84 220 77" stroke="#fde047" stroke-width="1.2" fill="none" opacity=".82"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-side left">
        <svg viewBox="0 0 240 500">
          <defs>
            <linearGradient id="evPineTier1" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stop-color="#34d399"/><stop offset="45%" stop-color="#059669"/><stop offset="100%" stop-color="#064e3b"/>
            </linearGradient>
            <linearGradient id="evPineTier2" x1="12%" y1="0%" x2="88%" y2="100%">
              <stop offset="0%" stop-color="#10b981"/><stop offset="52%" stop-color="#047857"/><stop offset="100%" stop-color="#022c22"/>
            </linearGradient>
            <linearGradient id="evGiftGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fbbf24"/><stop offset="55%" stop-color="#d97706"/><stop offset="100%" stop-color="#78350f"/>
            </linearGradient>
            <linearGradient id="evGiftRed" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#f43f5e"/><stop offset="55%" stop-color="#be123c"/><stop offset="100%" stop-color="#4c0519"/>
            </linearGradient>
            <radialGradient id="evWarmBloom"><stop offset="0%" stop-color="#fffbeb" stop-opacity=".95"/><stop offset="45%" stop-color="#fde047" stop-opacity=".45"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
          </defs>
          <ellipse cx="82" cy="476" rx="92" ry="18" fill="#020617" opacity=".48"/>
          <rect x="68" y="388" width="22" height="44" rx="4" fill="#451a03"/>
          <polygon points="78,210 -18,404 184,404" fill="url(#evPineTier2)"/>
          <path d="M-12 402 C18 388 46 412 78 398 C112 412 146 388 180 402 L172 414 C138 404 112 420 78 408 C44 420 18 404 -6 414 Z" fill="#f1f5f9"/>
          <polygon points="78,134 -6,290 164,290" fill="url(#evPineTier1)"/>
          <path d="M-2 288 C26 276 52 298 78 286 C106 298 134 276 160 288 L152 298 C128 290 104 304 78 295 C50 304 24 290 4 298 Z" fill="#f8fafc"/>
          <polygon points="78,68 10,188 148,188" fill="url(#evPineTier2)"/>
          <path d="M14 186 C36 176 58 194 78 184 C98 194 122 176 144 186 L138 195 C118 188 98 199 78 192 C58 199 36 188 20 195 Z" fill="#ffffff"/>
          <circle cx="78" cy="58" r="26" fill="url(#evWarmBloom)"/>
          <polygon points="78,34 85,52 104,52 89,63 95,81 78,70 61,81 67,63 52,52 71,52" fill="#fef08a" stroke="#f59e0b" stroke-width="1.5"/>
          <path d="M36 162 Q78 180 120 160 M14 248 Q78 274 142 244 M-2 344 Q82 380 166 340" stroke="#fde68a" stroke-width="2.2" fill="none" stroke-dasharray="3 7"/>
          <circle cx="58" cy="148" r="14" fill="url(#evWarmBloom)"/><circle class="ev-bulb b1" cx="58" cy="148" r="5.8" fill="#fb7185"/>
          <circle cx="98" cy="170" r="14" fill="url(#evWarmBloom)"/><circle class="ev-bulb b2" cx="98" cy="170" r="5.5" fill="#fef08a"/>
          <circle cx="42" cy="236" r="15" fill="url(#evWarmBloom)"/><circle class="ev-bulb b3" cx="42" cy="236" r="6.2" fill="#fde047"/>
          <circle cx="108" cy="256" r="15" fill="url(#evWarmBloom)"/><circle class="ev-bulb b1" cx="108" cy="256" r="6.2" fill="#f43f5e"/>
          <circle cx="34" cy="336" r="16" fill="url(#evWarmBloom)"/><circle class="ev-bulb b2" cx="34" cy="336" r="6.8" fill="#7dd3fc"/>
          <circle cx="94" cy="352" r="16" fill="url(#evWarmBloom)"/><circle class="ev-bulb b3" cx="94" cy="352" r="7" fill="#fef08a"/>
          <g transform="translate(8,406)">
            <rect x="0" y="12" width="74" height="64" rx="6" fill="url(#evGiftGold)" stroke="#fef3c7" stroke-width="1.2"/>
            <rect x="30" y="12" width="14" height="64" fill="#be123c"/>
            <rect x="-3" y="6" width="80" height="14" rx="4" fill="#f59e0b" stroke="#fef3c7" stroke-width="1"/>
            <rect x="30" y="6" width="14" height="14" fill="#e11d48"/>
            <path d="M37 6 C21 -10 13 6 33 8 Z M37 6 C53 -10 61 6 41 8 Z" fill="#f43f5e" stroke="#fecdd3" stroke-width=".8"/>
          </g>
          <g transform="translate(92,424)">
            <rect x="0" y="8" width="56" height="48" rx="5" fill="url(#evGiftRed)" stroke="#fecdd3" stroke-width="1.1"/>
            <rect x="22" y="8" width="11" height="48" fill="#fbbf24"/>
            <path d="M27 8 C15 -5 9 7 24 8 Z M27 8 C39 -5 45 7 30 8 Z" fill="#fde047"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-side right">
        <svg viewBox="0 0 240 500">
          <defs>
            <radialGradient id="evSnowBall" cx="34%" cy="28%" r="70%">
              <stop offset="0%" stop-color="#ffffff"/><stop offset="62%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#94a3b8"/>
            </radialGradient>
            <linearGradient id="evCabinWood" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#5c341f"/><stop offset="55%" stop-color="#3b2113"/><stop offset="100%" stop-color="#1f1008"/>
            </linearGradient>
            <radialGradient id="evWinGlow"><stop offset="0%" stop-color="#fffef0"/><stop offset="55%" stop-color="#fde047"/><stop offset="100%" stop-color="#d97706"/></radialGradient>
          </defs>
          <ellipse cx="148" cy="478" rx="88" ry="18" fill="#020617" opacity=".46"/>
          <g transform="translate(72,166)">
            <rect x="128" y="14" width="22" height="44" rx="3" fill="#475569"/>
            <ellipse cx="139" cy="14" rx="13" ry="4.5" fill="#f8fafc"/>
            <rect x="18" y="64" width="144" height="154" rx="4" fill="url(#evCabinWood)" stroke="#78350f" stroke-width="1.5"/>
            <line x1="18" y1="96" x2="162" y2="96" stroke="#29150b" stroke-width="2"/><line x1="18" y1="128" x2="162" y2="128" stroke="#29150b" stroke-width="2"/><line x1="18" y1="162" x2="162" y2="162" stroke="#29150b" stroke-width="2"/>
            <polygon points="2,68 90,6 178,68" fill="#e2effc"/>
            <polygon points="12,68 90,15 168,68" fill="#452312"/>
            <path d="M2 68 C34 80 62 66 90 75 C118 66 146 80 178 68" stroke="#ffffff" stroke-width="10" fill="none" stroke-linecap="round"/>
            <rect class="ev-bulb b2" x="40" y="90" width="32" height="40" rx="5" fill="url(#evWinGlow)" stroke="#78350f" stroke-width="2.2"/>
            <path d="M56 90 v40 M40 110 h32" stroke="#5c341f" stroke-width="2"/>
            <rect class="ev-bulb b1" x="102" y="90" width="32" height="40" rx="5" fill="url(#evWinGlow)" stroke="#78350f" stroke-width="2.2"/>
            <path d="M118 90 v40 M102 110 h32" stroke="#5c341f" stroke-width="2"/>
            <rect class="ev-bulb b3" x="40" y="148" width="32" height="42" rx="5" fill="url(#evWinGlow)" stroke="#78350f" stroke-width="2.2"/>
            <rect class="ev-bulb b2" x="102" y="148" width="32" height="42" rx="5" fill="url(#evWinGlow)" stroke="#78350f" stroke-width="2.2"/>
          </g>
          <g stroke="#4a2c18" stroke-width="6.5" stroke-linecap="round">
            <line x1="22" y1="422" x2="22" y2="472"/><line x1="64" y1="414" x2="64" y2="468"/><line x1="106" y1="408" x2="106" y2="464"/>
            <line x1="12" y1="434" x2="116" y2="418"/><line x1="12" y1="454" x2="116" y2="438"/>
          </g>
          <path d="M12 431 L116 415" stroke="#f8fafc" stroke-width="3.5" stroke-linecap="round"/>
          <g class="ev-snowman-bob" transform="translate(174,380)">
            <ellipse cx="0" cy="96" rx="44" ry="11" fill="#020617" opacity=".38"/>
            <circle cx="0" cy="56" r="40" fill="url(#evSnowBall)"/>
            <circle cx="0" cy="44" r="3.2" fill="#1e293b"/><circle cx="0" cy="58" r="3.2" fill="#1e293b"/><circle cx="0" cy="72" r="3.2" fill="#1e293b"/>
            <circle cx="0" cy="4" r="28" fill="url(#evSnowBall)"/>
            <path d="M-24 -10 C-20 -35 20 -35 24 -10 Z" fill="#dc2626"/>
            <rect x="-26" y="-13" width="52" height="9" rx="4.5" fill="#f8fafc"/>
            <circle cx="0" cy="-33" r="6.8" fill="#ffffff"/>
            <circle cx="-9" cy="0" r="3.2" fill="#0f172a"/><circle cx="-10" cy="-1" r="1.1" fill="#ffffff"/>
            <circle cx="8" cy="0" r="3.2" fill="#0f172a"/><circle cx="7" cy="-1" r="1.1" fill="#ffffff"/>
            <polygon points="-2,4 -21,9 -2,12" fill="#ea580c"/>
            <path d="M-22 23 Q0 31 22 23" stroke="#be123c" stroke-width="10" fill="none" stroke-linecap="round"/>
            <path d="M10 26 L16 50" stroke="#dc2626" stroke-width="8.5" stroke-linecap="round"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-floor noel"></div>`;
  }
  if (theme === 'tet') {
    return `
      <div class="ev-diorama-side left">
        <svg viewBox="0 0 240 500">
          <defs>
            <radialGradient id="evLionHead" cx="38%" cy="30%" r="68%">
              <stop offset="0%" stop-color="#ff4d4f"/><stop offset="55%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/>
            </radialGradient>
            <linearGradient id="evScrollSilk" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#dc2626"/><stop offset="50%" stop-color="#991b1b"/><stop offset="100%" stop-color="#5c0a0a"/>
            </linearGradient>
          </defs>
          <path d="M-12 132 Q48 164 104 140 M-8 214 Q54 230 92 204" stroke="#451a03" stroke-width="5.5" fill="none" stroke-linecap="round"/>
          <g fill="#fde047">
            <circle cx="44" cy="146" r="8"/><circle cx="55" cy="142" r="7.5"/><circle cx="55" cy="153" r="7.5"/><circle cx="44" cy="155" r="7.5"/><circle cx="50" cy="149" r="3.4" fill="#b91c1c"/>
            <circle cx="92" cy="140" r="7.5"/><circle cx="102" cy="144" r="7"/><circle cx="97" cy="142" r="3" fill="#b91c1c"/>
            <circle cx="70" cy="212" r="8.5"/><circle cx="81" cy="208" r="8"/><circle cx="76" cy="210" r="3.2" fill="#b91c1c"/>
          </g>
          <g class="ev-lion-bob" transform="translate(8,274)">
            <ellipse cx="74" cy="212" rx="62" ry="12" fill="#090204" opacity=".48"/>
            <ellipse cx="74" cy="62" rx="62" ry="49" fill="url(#evLionHead)" stroke="#fde047" stroke-width="3.2"/>
            <path d="M18 48 Q46 22 74 34 Q102 22 130 48" stroke="#ffffff" stroke-width="11" fill="none" stroke-linecap="round"/>
            <polygon points="74,4 66,26 82,26" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.5"/>
            <circle cx="50" cy="52" r="15" fill="#ffffff" stroke="#fde047" stroke-width="2"/><circle cx="50" cy="52" r="7.5" fill="#0f172a"/><circle cx="47" cy="49" r="2.5" fill="#ffffff"/>
            <circle cx="98" cy="52" r="15" fill="#ffffff" stroke="#fde047" stroke-width="2"/><circle cx="98" cy="52" r="7.5" fill="#0f172a"/><circle cx="95" cy="49" r="2.5" fill="#ffffff"/>
            <circle cx="74" cy="30" r="8.5" fill="#fef08a" stroke="#d97706" stroke-width="2"/>
            <path d="M32 80 Q74 100 116 80" fill="#450a0a" stroke="#fde047" stroke-width="2.8"/>
            <path d="M30 84 Q74 96 118 84" stroke="#f8fafc" stroke-width="4.5" fill="none" stroke-dasharray="6 5"/>
            <rect x="32" y="92" width="84" height="7" rx="3.5" fill="#f59e0b"/>
            <rect x="38" y="97" width="72" height="110" rx="4" fill="url(#evScrollSilk)" stroke="#fde047" stroke-width="2.4"/>
            <rect x="32" y="205" width="84" height="7" rx="3.5" fill="#f59e0b"/>
            <text x="74" y="123" text-anchor="middle" fill="#fef08a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Chúc</text>
            <text x="74" y="145" text-anchor="middle" fill="#fef08a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Mừng</text>
            <text x="74" y="167" text-anchor="middle" fill="#fef08a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Năm</text>
            <text x="74" y="189" text-anchor="middle" fill="#fef08a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Mới</text>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-side right">
        <svg viewBox="0 0 240 500">
          <defs>
            <radialGradient id="evMelon" cx="35%" cy="30%" r="68%">
              <stop offset="0%" stop-color="#4ade80"/><stop offset="48%" stop-color="#15803d"/><stop offset="100%" stop-color="#052e16"/>
            </radialGradient>
            <linearGradient id="evChungLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#65a30d"/><stop offset="55%" stop-color="#3f6212"/><stop offset="100%" stop-color="#1a2e05"/>
            </linearGradient>
            <radialGradient id="evTetLant" cx="50%" cy="46%" r="58%">
              <stop offset="0%" stop-color="#fef08a"/><stop offset="42%" stop-color="#ef4444"/><stop offset="100%" stop-color="#991b1b"/>
            </radialGradient>
          </defs>
          <ellipse cx="136" cy="478" rx="92" ry="15" fill="#090204" opacity=".48"/>
          <path d="M52 138 Q152 118 252 68 L252 148 L68 166 Z" fill="#291218" stroke="#fbbf24" stroke-width="2.2"/>
          <path d="M64 148 Q154 130 248 88" stroke="#78350f" stroke-width="4" fill="none" stroke-dasharray="10 6"/>
          <g class="ev-lantern-swing s1" style="transform-origin:114px 160px">
            <line x1="114" y1="160" x2="114" y2="186" stroke="#fde047" stroke-width="2.2"/>
            <rect x="102" y="185" width="24" height="5" rx="2" fill="#f59e0b"/>
            <ellipse cx="114" cy="210" rx="26" ry="21" fill="url(#evTetLant)" stroke="#fde047" stroke-width="2"/>
            <rect x="103" y="229" width="22" height="5" rx="2" fill="#f59e0b"/>
            <path d="M110 234 v18 M114 234 v22 M118 234 v18" stroke="#ef4444" stroke-width="2"/>
          </g>
          <rect x="156" y="202" width="64" height="6" rx="3" fill="#f59e0b"/>
          <rect x="160" y="207" width="56" height="126" rx="3" fill="url(#evScrollSilk)" stroke="#fde047" stroke-width="2.2"/>
          <rect x="156" y="331" width="64" height="6" rx="3" fill="#f59e0b"/>
          <text x="188" y="236" text-anchor="middle" fill="#fde68a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Vạn</text>
          <text x="188" y="261" text-anchor="middle" fill="#fde68a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Sự</text>
          <text x="188" y="286" text-anchor="middle" fill="#fde68a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Như</text>
          <text x="188" y="311" text-anchor="middle" fill="#fde68a" font-family="Georgia,serif" font-weight="700" font-size="13.5">Ý</text>
          <g transform="translate(124,394)">
            <circle cx="50" cy="24" r="44" fill="url(#evMelon)" stroke="#14532d" stroke-width="2.5"/>
            <path d="M28 -15 Q40 24 28 63 M50 -20 Q60 24 50 68 M72 -15 Q82 24 72 63" stroke="#052e16" stroke-width="3.2" fill="none"/>
            <path d="M48 -20 C50 -29 58 -31 62 -26" stroke="#4d7c0f" stroke-width="3" fill="none" stroke-linecap="round"/>
            <polygon points="44,4 64,24 44,44 24,24" fill="#dc2626" stroke="#fde047" stroke-width="1.8"/>
            <text x="44" y="29" text-anchor="middle" fill="#fde047" font-family="Georgia,serif" font-weight="700" font-size="11.5">Tết</text>
          </g>
          <g transform="translate(48,418)">
            <rect x="0" y="0" width="84" height="56" rx="7" fill="url(#evChungLeaf)" stroke="#a3e635" stroke-width="1.8"/>
            <line x1="27" y1="0" x2="27" y2="56" stroke="#fef9c3" stroke-width="2.4"/><line x1="56" y1="0" x2="56" y2="56" stroke="#fef9c3" stroke-width="2.4"/>
            <line x1="0" y1="19" x2="84" y2="19" stroke="#fef9c3" stroke-width="2.4"/><line x1="0" y1="38" x2="84" y2="38" stroke="#fef9c3" stroke-width="2.4"/>
            <polygon points="42,17 53,28 42,39 31,28" fill="#dc2626" stroke="#fde047" stroke-width="1.2"/>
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
            <radialGradient id="evTtMoon" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fffef5"/><stop offset="44%" stop-color="#fde047" stop-opacity=".9"/>
              <stop offset="72%" stop-color="#f59e0b" stop-opacity=".26"/><stop offset="100%" stop-color="#080e26" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="evTtDisc" cx="36%" cy="32%" r="68%">
              <stop offset="0%" stop-color="#ffffff"/><stop offset="58%" stop-color="#fef08a"/><stop offset="100%" stop-color="#f59e0b"/>
            </radialGradient>
          </defs>
          <circle cx="264" cy="86" r="84" fill="url(#evTtMoon)"/>
          <circle cx="264" cy="86" r="46" fill="url(#evTtDisc)"/>
          <circle cx="250" cy="76" r="10" fill="#d97706" opacity=".14"/>
          <circle cx="278" cy="96" r="13" fill="#d97706" opacity=".11"/>
        </svg>
      </div>
      <div class="ev-diorama-side left">
        <svg viewBox="0 0 240 480">
          <defs>
            <radialGradient id="evBanyanLeaf" cx="65%" cy="30%" r="72%">
              <stop offset="0%" stop-color="#34d399"/><stop offset="48%" stop-color="#065f46"/><stop offset="100%" stop-color="#022c22"/>
            </radialGradient>
            <linearGradient id="evBanyanBark" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#29150b"/><stop offset="55%" stop-color="#5c341f"/><stop offset="100%" stop-color="#78350f"/>
            </linearGradient>
            <radialGradient id="evStarCore"><stop offset="0%" stop-color="#fffbeb"/><stop offset="52%" stop-color="#ef4444"/><stop offset="100%" stop-color="#991b1b"/></radialGradient>
            <linearGradient id="evCakeCrust" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fbbf24"/><stop offset="52%" stop-color="#d97706"/><stop offset="100%" stop-color="#78350f"/>
            </linearGradient>
          </defs>
          <ellipse cx="76" cy="466" rx="76" ry="13" fill="#020617" opacity=".46"/>
          <path d="M12 472 C22 418 28 352 24 232 L44 232 C44 348 52 416 64 472 Z" fill="url(#evBanyanBark)"/>
          <path d="M36 306 Q86 262 142 272" stroke="url(#evBanyanBark)" stroke-width="11" fill="none" stroke-linecap="round"/>
          <path d="M56 286 v44 M78 278 v36" stroke="#452312" stroke-width="2.2" opacity=".75"/>
          <circle cx="34" cy="216" r="56" fill="url(#evBanyanLeaf)"/>
          <circle cx="92" cy="236" r="46" fill="url(#evBanyanLeaf)"/>
          <circle cx="62" cy="186" r="42" fill="url(#evBanyanLeaf)"/>
          <g class="ev-lantern-swing s1" style="transform-origin:126px 272px">
            <line x1="126" y1="272" x2="126" y2="306" stroke="#fde047" stroke-width="2.2"/>
            <circle cx="126" cy="336" r="24" fill="#fde047" opacity=".22"/>
            <polygon points="126,300 135,325 162,325 140,341 148,367 126,351 104,367 112,341 90,325 117,325" fill="url(#evStarCore)" stroke="#fde047" stroke-width="2.4"/>
            <circle cx="126" cy="336" r="10" fill="#fffbeb"/>
            <path d="M123 364 v18 M129 364 v18" stroke="#ef4444" stroke-width="2"/>
          </g>
          <g transform="translate(28,414)">
            <ellipse cx="54" cy="38" rx="58" ry="15" fill="#451a03" stroke="#fbbf24" stroke-width="2"/>
            <ellipse cx="54" cy="35" rx="50" ry="11" fill="#78350f"/>
            <rect x="18" y="14" width="32" height="22" rx="7" fill="url(#evCakeCrust)" stroke="#fef08a" stroke-width="1.5"/>
            <circle cx="34" cy="25" r="6" fill="none" stroke="#fef3c7" stroke-width="1.3"/><circle cx="34" cy="25" r="2.2" fill="#fef3c7"/>
            <rect x="54" y="9" width="34" height="26" rx="8" fill="url(#evCakeCrust)" stroke="#fef08a" stroke-width="1.5"/>
            <circle cx="71" cy="22" r="7" fill="none" stroke="#fef3c7" stroke-width="1.3"/><circle cx="71" cy="22" r="2.5" fill="#fef3c7"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-side right">
        <svg viewBox="0 0 240 480">
          <defs>
            <radialGradient id="evRabbitFur" cx="35%" cy="28%" r="72%">
              <stop offset="0%" stop-color="#ffffff"/><stop offset="64%" stop-color="#f1f5f9"/><stop offset="100%" stop-color="#cbd5e1"/>
            </radialGradient>
            <radialGradient id="evSilkLant" cx="50%" cy="45%" r="58%">
              <stop offset="0%" stop-color="#fffbeb"/><stop offset="46%" stop-color="#fb923c"/><stop offset="100%" stop-color="#c2410c"/>
            </radialGradient>
          </defs>
          <ellipse cx="146" cy="466" rx="64" ry="13" fill="#020617" opacity=".44"/>
          <g class="ev-lantern-swing s2" style="transform-origin:178px 182px">
            <line x1="178" y1="182" x2="178" y2="216" stroke="#fde047" stroke-width="2"/>
            <rect x="166" y="215" width="24" height="5" rx="2" fill="#f59e0b"/>
            <ellipse cx="178" cy="240" rx="27" ry="22" fill="url(#evSilkLant)" stroke="#fde047" stroke-width="2.2"/>
            <ellipse cx="178" cy="240" rx="14" ry="21" fill="none" stroke="#fef08a" stroke-width="1.2" opacity=".7"/>
            <path d="M174 263 v18 M178 263 v22 M182 263 v18" stroke="#fb923c" stroke-width="2"/>
          </g>
          <g class="ev-rabbit-bob" transform="translate(142,374)">
            <ellipse cx="16" cy="56" rx="14" ry="13" fill="url(#evRabbitFur)"/>
            <ellipse cx="0" cy="36" rx="35" ry="41" fill="url(#evRabbitFur)"/>
            <ellipse cx="-24" cy="70" rx="14" ry="7" fill="#f8fafc"/>
            <g transform="rotate(-12 -18 -52)">
              <ellipse cx="-18" cy="-52" rx="9" ry="27" fill="url(#evRabbitFur)"/>
              <ellipse cx="-18" cy="-50" rx="4.8" ry="19" fill="#fda4af" opacity=".68"/>
            </g>
            <g transform="rotate(9 4 -54)">
              <ellipse cx="4" cy="-54" rx="9" ry="27" fill="url(#evRabbitFur)"/>
              <ellipse cx="4" cy="-52" rx="4.8" ry="19" fill="#fda4af" opacity=".68"/>
            </g>
            <circle cx="-8" cy="-14" r="25" fill="url(#evRabbitFur)"/>
            <circle cx="-16" cy="-16" r="4.2" fill="#be123c"/><circle cx="-17.2" cy="-17.4" r="1.4" fill="#ffffff"/>
            <circle cx="-22" cy="-7" r="4.5" fill="#fda4af" opacity=".5"/>
            <ellipse cx="-29" cy="-11" rx="2.4" ry="1.8" fill="#fb7185"/>
            <path d="M-24 12 Q-8 20 8 12" stroke="#dc2626" stroke-width="4.5" fill="none" stroke-linecap="round"/>
            <circle cx="-8" cy="17" r="4.2" fill="#fbbf24"/>
          </g>
        </svg>
      </div>
      <div class="ev-diorama-floor trungthu"></div>`;
  }
  return `
    <div class="ev-diorama-sky">
      <svg viewBox="0 0 360 180">
        <defs>
          <radialGradient id="evHwMoon" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fef3c7"/><stop offset="46%" stop-color="#f97316" stop-opacity=".75"/>
            <stop offset="76%" stop-color="#9333ea" stop-opacity=".28"/><stop offset="100%" stop-color="#0d0618" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="evHwDisc" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stop-color="#fffbeb"/><stop offset="58%" stop-color="#fdba74"/><stop offset="100%" stop-color="#ea580c"/>
          </radialGradient>
        </defs>
        <circle cx="264" cy="86" r="82" fill="url(#evHwMoon)"/>
        <circle cx="264" cy="86" r="44" fill="url(#evHwDisc)"/>
        <path d="M214 78 C224 68 234 72 240 80 C246 72 256 68 266 78 C255 79 247 84 240 90 C233 84 225 79 214 78 Z" fill="#1e0b36"/>
      </svg>
    </div>
    <div class="ev-diorama-side left">
      <svg viewBox="0 0 240 480">
        <defs>
          <radialGradient id="evPumpRind" cx="36%" cy="28%" r="72%">
            <stop offset="0%" stop-color="#fdba74"/><stop offset="46%" stop-color="#ea580c"/><stop offset="88%" stop-color="#9a3412"/><stop offset="100%" stop-color="#431407"/>
          </radialGradient>
          <radialGradient id="evCandleFire"><stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#fef08a"/><stop offset="100%" stop-color="#f97316"/></radialGradient>
        </defs>
        <ellipse cx="76" cy="468" rx="74" ry="13" fill="#07020e" opacity=".54"/>
        <path d="M18 470 C24 378 16 296 44 232 M30 318 Q74 282 108 292" stroke="#2e1065" stroke-width="8.5" fill="none" stroke-linecap="round"/>
        <g class="ev-lantern-swing s1" style="transform-origin:98px 292px">
          <line x1="98" y1="292" x2="98" y2="320" stroke="#c084fc" stroke-width="2"/>
          <polygon points="85,320 111,320 106,356 90,356" fill="#1e1b4b" stroke="#fb923c" stroke-width="2.2"/>
          <circle class="ev-bulb b2" cx="98" cy="338" r="7" fill="url(#evCandleFire)"/>
        </g>
        <g class="ev-pumpkin-bob" transform="translate(72,402)">
          <path d="M-6 -14 C-8 -28 4 -34 12 -28 L7 -14 Z" fill="#3f6212" stroke="#1a2e05" stroke-width="1.5"/>
          <ellipse cx="0" cy="24" rx="52" ry="40" fill="url(#evPumpRind)" stroke="#7c2d12" stroke-width="2.2"/>
          <ellipse cx="0" cy="24" rx="34" ry="39" fill="none" stroke="#7c2d12" stroke-width="1.8" opacity=".62"/>
          <ellipse cx="0" cy="24" rx="16" ry="39" fill="none" stroke="#9a3412" stroke-width="1.6" opacity=".55"/>
          <polygon points="-24,15 -10,-1 -4,19" fill="url(#evCandleFire)" stroke="#9a3412" stroke-width="1.4"/>
          <polygon points="24,15 10,-1 4,19" fill="url(#evCandleFire)" stroke="#9a3412" stroke-width="1.4"/>
          <polygon points="0,16 -5,25 5,25" fill="url(#evCandleFire)"/>
          <path d="M-28 33 L-14 43 L-4 35 L0 44 L4 35 L14 43 L28 33 L18 51 L-18 51 Z" fill="url(#evCandleFire)" stroke="#9a3412" stroke-width="1.3"/>
        </g>
      </svg>
    </div>
    <div class="ev-diorama-side right">
      <svg viewBox="0 0 240 480">
        <defs>
          <linearGradient id="evCastleStone" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#3b1d64"/><stop offset="48%" stop-color="#1e0b38"/><stop offset="100%" stop-color="#0b0416"/>
          </linearGradient>
        </defs>
        <ellipse cx="158" cy="468" rx="78" ry="13" fill="#07020e" opacity=".54"/>
        <path d="M78,468 L78,326 L104,260 L130,326 L130,354 L158,354 L158,242 L192,162 L226,242 L226,468 Z" fill="url(#evCastleStone)" stroke="#7e22ce" stroke-width="2"/>
        <polygon points="104,254 96,274 112,274" fill="#581c87"/><polygon points="192,156 183,180 201,180" fill="#581c87"/>
        <path d="M185 258 a9 9 0 0 1 14 0 v20 h-14 z" class="ev-bulb b1" fill="#fef08a"/>
        <path d="M98 340 a7 7 0 0 1 12 0 v16 h-12 z" class="ev-bulb b3" fill="#fb923c"/>
        <path d="M185 328 a9 9 0 0 1 14 0 v22 h-14 z" class="ev-bulb b2" fill="#fdba74"/>
        <path d="M140 468 v-44 a14 14 0 0 1 28 0 v44 z" fill="#090312" stroke="#6b21a8" stroke-width="1.6"/>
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
      if (img.getAttribute('src') !== artUrl) {
        if (img.classList.contains('rdeck-art-img')) img.loading = 'eager';
        img.setAttribute('src', artUrl);
      }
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
