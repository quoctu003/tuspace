// Royal Game Art — bespoke inline SVG illustration library for the Royal Deck games.
// Pure vector (no network, no <canvas>, no inline event handlers) so it is CSP-safe and crisp on every phone.

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let _svgUid = 0;
const uid = p => `${p}${++_svgUid}`;

const svg = (vb, inner, cls = '', label = '', fit = 'xMidYMid meet') =>
  `<svg class="${cls}" viewBox="${vb}" role="img" aria-label="${esc(label)}" preserveAspectRatio="${fit}">${inner}</svg>`;

const pin = (n, x, y, ins) =>
  `<g class="det-hotspot-pin${ins ? ' on' : ''}" data-det-clue="${n}" tabindex="0" role="button" aria-label="Vật chứng ${n + 1}">` +
  `<circle class="pin-halo" cx="${x}" cy="${y}" r="17" fill="rgba(251,191,36,.22)" stroke="#fde68a" stroke-width="1.2"/>` +
  `<circle class="pin-core" cx="${x}" cy="${y}" r="11" fill="${ins ? '#16a34a' : '#f59e0b'}" stroke="#fff7d6" stroke-width="1.6"/>` +
  `<text class="pin-n" x="${x}" y="${y + 4.2}" text-anchor="middle" font-size="12" font-weight="800" fill="#1c1306">${ins ? '✓' : n + 1}</text></g>`;

const room = (c1, c2) => {
  const id = uid('gaRm');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
    `<rect width="480" height="210" fill="url(#${id})"/>`;
};

const desk = (x = 0, w = 480, y = 150) => {
  const id = uid('gaWd');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4528"/><stop offset="1" stop-color="#2e1a0c"/></linearGradient></defs>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${210 - y}" fill="url(#${id})"/><rect x="${x}" y="${y}" width="${w}" height="5" fill="#a9703a" opacity=".7"/>`;
};

// ---------- Crime scene panoramas (480×210) with 3 clickable forensic pins ----------
const SCENES = {
  'HS-01': (p) => room('#111b36', '#060a17') +
    // storm window + power pylon
    `<rect x="22" y="20" width="150" height="130" rx="4" fill="#18264a" stroke="#6b4528" stroke-width="6"/>` +
    `<path d="M120 24l-18 44h16l-14 46 34-58h-17l14-32z" fill="#fde047" opacity=".9"/>` +
    `<g stroke="#0a1022" stroke-width="3" fill="none"><path d="M60 150l14-80 14 80M64 118h20M60 96h28M30 78h90"/></g>` +
    `<g stroke="#7dd3fc" stroke-width="1.4" opacity=".55"><path d="M38 28l-8 20M62 24l-8 20M88 30l-8 20M140 28l-8 20M36 90l-8 20M150 100l-8 20"/></g>` +
    `<rect x="154" y="86" width="22" height="9" rx="2" fill="#cbd5e1" stroke="#475569"/><circle cx="165" cy="90.5" r="2" fill="#64748b"/>` +
    desk(150, 330) +
    // candle
    `<ellipse cx="255" cy="152" rx="26" ry="5" fill="#000" opacity=".4"/><rect x="246" y="118" width="18" height="34" rx="3" fill="#f5e6c4"/>` +
    `<circle cx="255" cy="108" r="26" fill="#fbbf24" opacity=".18"/><path d="M255 94c6 8 5 16 0 18-5-2-6-10 0-18z" fill="#fb923c"/><path d="M255 100c3 5 2 9 0 10-3-1-3-5 0-10z" fill="#fef08a"/>` +
    // empty velvet stand
    `<rect x="372" y="124" width="46" height="26" rx="5" fill="#3b0764"/><ellipse cx="395" cy="124" rx="23" ry="7" fill="#7e22ce"/><ellipse cx="395" cy="123" rx="9" ry="3" fill="none" stroke="#a5b4fc" stroke-dasharray="2 2"/>` +
    `<path d="M395 112l7 7-7 7-7-7z" fill="none" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="3 2"/>` +
    pin(0, 255, 82, p.has(0)) + pin(1, 108, 56, p.has(1)) + pin(2, 165, 118, p.has(2)),

  'HS-02': (p) => room('#1d2d4a', '#0c1424') +
    `<rect x="250" y="16" width="200" height="140" rx="5" fill="#cfe7fb" stroke="#e2e8f0" stroke-width="7"/>` +
    `<rect x="250" y="16" width="200" height="140" rx="5" fill="rgba(255,255,255,.55)"/>` +
    `<g fill="#fff" opacity=".9"><circle cx="280" cy="40" r="2.5"/><circle cx="340" cy="70" r="2"/><circle cx="410" cy="36" r="2.5"/><circle cx="380" cy="110" r="2"/><circle cx="300" cy="120" r="2.5"/></g>` +
    `<path d="M285 62l22-8M300 74l34 4M286 92l18 10M330 62v38" stroke="#334155" stroke-width="4" stroke-linecap="round" fill="none" opacity=".75"/>` +
    `<text x="258" y="150" font-size="13" font-weight="800" fill="#1e3a8a">2°C</text>` +
    `<rect x="40" y="70" width="110" height="84" rx="6" fill="#7c2d12"/><g stroke="#fdba74" stroke-width="4"><path d="M54 76v72M72 76v72M90 76v72M108 76v72M126 76v72"/></g><text x="52" y="64" font-size="13" font-weight="800" fill="#fb923c">24°C</text>` +
    `<path d="M62 30c-6 8 6 12 0 22M92 28c-6 8 6 12 0 22M122 30c-6 8 6 12 0 22" stroke="#fb923c" stroke-width="2.5" fill="none" opacity=".6"/>` +
    desk(0, 480, 158) +
    `<rect x="176" y="86" width="40" height="62" rx="6" fill="#0f172a" stroke="#475569" stroke-width="2"/><circle cx="196" cy="108" r="6" fill="#22c55e"/><circle cx="196" cy="108" r="11" fill="#22c55e" opacity=".25"/><rect x="186" y="126" width="20" height="4" rx="2" fill="#64748b"/>` +
    pin(0, 440, 40, p.has(0)) + pin(1, 310, 86, p.has(1)) + pin(2, 196, 70, p.has(2)),

  'HS-03': (p) => room('#3a2a1c', '#170f08') +
    `<rect x="0" y="40" width="480" height="60" fill="#5b3a22" opacity=".35"/><circle cx="60" cy="50" r="30" fill="#fbbf24" opacity=".12"/><circle cx="420" cy="48" r="26" fill="#fbbf24" opacity=".12"/>` +
    desk(0, 480, 150) +
    // left glass (empty, solid ice)
    `<path d="M92 82h66l-8 68h-50z" fill="#e0f2fe" opacity=".35" stroke="#bae6fd" stroke-width="2"/><rect x="108" y="116" width="20" height="18" rx="3" fill="#fff" opacity=".85"/><rect x="128" y="124" width="16" height="16" rx="3" fill="#fff" opacity=".8"/><circle cx="126" cy="100" r="3" fill="#fde047"/>` +
    // right glass (melted purple swirl)
    `<path d="M282 82h66l-8 68h-50z" fill="#e0f2fe" opacity=".35" stroke="#bae6fd" stroke-width="2"/><path d="M296 138c10-10 26-10 44 0l-2 10h-38z" fill="#a855f7" opacity=".75"/><path d="M300 134c14-6 28-6 38 0" stroke="#e9d5ff" stroke-width="2" fill="none"/><circle cx="318" cy="112" r="3" fill="#fde047"/>` +
    // pitcher
    `<path d="M194 66h50l-5 84h-40z" fill="#e0f2fe" opacity=".3" stroke="#bae6fd" stroke-width="2"/><path d="M244 80c20 0 20 30 0 30" fill="none" stroke="#bae6fd" stroke-width="3"/><rect x="198" y="96" width="42" height="48" fill="#facc15" opacity=".25"/>` +
    // phone 20:00
    `<rect x="386" y="118" width="38" height="68" rx="6" fill="#0f172a" stroke="#64748b" stroke-width="2" transform="rotate(-8 405 150)"/><text x="405" y="154" font-size="11" font-weight="800" fill="#7dd3fc" text-anchor="middle" transform="rotate(-8 405 150)">20:00</text>` +
    pin(0, 318, 70, p.has(0)) + pin(1, 219, 50, p.has(1)) + pin(2, 125, 64, p.has(2)),

  'HS-04': (p) => room('#2a1a14', '#120a07') +
    desk(0, 480, 140) +
    // open dictionary
    `<path d="M70 150l90-18 10 8 10-8 90 18-4 20H74z" fill="#7c2d12"/><path d="M80 142l82-16 8 6V78l-8-6-82 14z" fill="#fff7e0"/><path d="M178 132l8-6 82 16-82 14z" fill="#f4e7c5" opacity="0"/><path d="M170 132l8-6 74 14V86l-74-14z" fill="#f7ecd0"/>` +
    `<text x="124" y="100" font-size="26" font-weight="800" fill="#7c2d12" text-anchor="middle" transform="rotate(-6 124 100)">45</text><text x="214" y="102" font-size="26" font-weight="800" fill="#7c2d12" text-anchor="middle" transform="rotate(6 214 102)">46</text>` +
    `<path d="M168 72v62" stroke="#a16207" stroke-width="2"/>` +
    // CCTV monitor
    `<rect x="296" y="30" width="86" height="64" rx="5" fill="#0b1220" stroke="#64748b" stroke-width="3"/><rect x="304" y="38" width="70" height="44" fill="#052e1b"/><text x="339" y="66" font-size="16" font-weight="800" fill="#4ade80" text-anchor="middle">0 NGƯỜI</text><circle cx="312" cy="46" r="2.5" fill="#ef4444"/><rect x="330" y="94" width="18" height="12" fill="#475569"/>` +
    // insurance contract with red seal
    `<rect x="398" y="104" width="64" height="76" rx="3" fill="#fffbeb" transform="rotate(5 430 142)"/><g stroke="#94a3b8" stroke-width="2" transform="rotate(5 430 142)"><path d="M408 120h44M408 130h44M408 140h30"/></g><circle cx="440" cy="162" r="11" fill="#dc2626" opacity=".9" transform="rotate(5 430 142)"/>` +
    pin(0, 168, 60, p.has(0)) + pin(1, 339, 22, p.has(1)) + pin(2, 430, 96, p.has(2)),

  'HS-05': (p) => room('#52627a', '#2b3548') +
    `<g stroke="#9ec5f0" stroke-width="1.4" opacity=".6"><path d="M20 10l-8 22M70 24l-8 22M130 8l-8 22M190 28l-8 22M260 12l-8 22M330 26l-8 22M400 10l-8 22M450 30l-8 22"/></g>` +
    `<rect y="96" width="480" height="114" fill="#3b4558"/><rect y="96" width="480" height="3" fill="#66748b"/><g fill="#7c93b5" opacity=".35"><ellipse cx="90" cy="190" rx="60" ry="7"/><ellipse cx="400" cy="184" rx="52" ry="6"/></g>` +
    // car 1 (wet shadow)
    `<rect x="26" y="126" width="116" height="38" rx="9" fill="#7f1d1d"/><path d="M48 126l14-20h46l14 20z" fill="#991b1b"/><circle cx="56" cy="166" r="11" fill="#0f172a"/><circle cx="114" cy="166" r="11" fill="#0f172a"/><rect x="20" y="168" width="128" height="10" fill="#0f172a" opacity=".55"/>` +
    // car 2 with DRY rectangle beneath
    `<rect x="180" y="130" width="124" height="38" rx="9" fill="#1e3a8a"/><path d="M202 130l14-20h50l14 20z" fill="#1d4ed8"/><rect x="176" y="168" width="132" height="16" fill="#d6c7a8"/><circle cx="210" cy="170" r="11" fill="#0f172a"/><circle cx="272" cy="170" r="11" fill="#0f172a"/>` +
    // car 3
    `<rect x="342" y="126" width="116" height="38" rx="9" fill="#14532d"/><path d="M364 126l14-20h46l14 20z" fill="#166534"/><circle cx="372" cy="166" r="11" fill="#0f172a"/><circle cx="432" cy="166" r="11" fill="#0f172a"/><rect x="336" y="168" width="128" height="10" fill="#0f172a" opacity=".5"/>` +
    `<text x="242" y="200" font-size="11" font-weight="800" fill="#fde68a" text-anchor="middle">gầm xe khô ráo</text>` +
    `<rect x="440" y="40" width="30" height="52" fill="#1f2937" stroke="#94a3b8" stroke-width="2"/><rect x="444" y="62" width="9" height="6" fill="#22c55e"/>` +
    pin(0, 90, 34, p.has(0)) + pin(1, 242, 176, p.has(1)) + pin(2, 455, 30, p.has(2)),

  'HS-06': (p) => room('#2b2230', '#100c14') +
    desk(0, 480, 146) +
    // cassette deck
    `<rect x="40" y="82" width="190" height="70" rx="8" fill="#9ca3af" stroke="#4b5563" stroke-width="3"/><rect x="60" y="92" width="150" height="42" rx="4" fill="#111827"/><circle cx="96" cy="113" r="14" fill="#374151" stroke="#e5e7eb" stroke-width="2"/><circle cx="174" cy="113" r="14" fill="#374151" stroke="#e5e7eb" stroke-width="2"/><g stroke="#e5e7eb" stroke-width="2"><path d="M90 113h12M96 107v12M168 113h12M174 107v12"/></g><text x="135" y="146" font-size="11" font-weight="800" fill="#111827" text-anchor="middle">00:00</text>` +
    // toppled chair
    `<g transform="rotate(78 330 150)"><rect x="300" y="100" width="56" height="10" rx="3" fill="#7c4a24"/><rect x="304" y="110" width="8" height="56" fill="#5b3a22"/><rect x="344" y="110" width="8" height="56" fill="#5b3a22"/><rect x="300" y="74" width="8" height="30" fill="#5b3a22"/><rect x="300" y="72" width="48" height="8" rx="3" fill="#7c4a24"/></g>` +
    // two coffee cups
    `<path d="M392 120h30l-3 26h-24z" fill="#f8fafc"/><path d="M422 126c10 0 10 14 0 14" fill="none" stroke="#f8fafc" stroke-width="3"/><path d="M436 120h30l-3 26h-24z" fill="#f8fafc"/><path d="M466 126c10 0 10 14 0 14" fill="none" stroke="#f8fafc" stroke-width="3"/>` +
    `<g stroke="#fde68a" stroke-width="2" fill="none" opacity=".75"><path d="M406 112c-5-8 5-10 0-18M451 112c-5-8 5-10 0-18"/></g>` +
    pin(0, 135, 70, p.has(0)) + pin(1, 330, 78, p.has(1)) + pin(2, 428, 84, p.has(2)),

  'HS-07': (p) => room('#8da8d6', '#f2e8dc') +
    `<circle cx="64" cy="40" r="18" fill="#fde68a" opacity=".85"/><rect y="124" width="480" height="86" fill="#f8fafc"/><path d="M0 124c80-14 160 6 240-4s160 10 240-2v10H0z" fill="#e6eef8"/>` +
    // mansion
    `<rect x="300" y="52" width="150" height="78" fill="#6b4a3a"/><path d="M290 56l85-34 85 34z" fill="#3f2a22"/><rect x="360" y="86" width="26" height="44" fill="#2a1a14"/><rect x="316" y="76" width="22" height="22" fill="#fde68a"/><rect x="408" y="76" width="22" height="22" fill="#fde68a"/><path d="M352 130h42l6 10h-54z" fill="#e2e8f0"/>` +
    // gate + hollow tree
    `<g stroke="#334155" stroke-width="4"><path d="M10 80v60M30 80v60M50 80v60M70 80v60M10 90h60"/></g><path d="M118 130c-8-10-4-50 6-62 10 10 14 50 6 62z" fill="#5b3a22"/><ellipse cx="124" cy="108" rx="7" ry="11" fill="#1f130a"/><path d="M110 70c-14-6-20-14-20-20M136 70c14-6 20-14 20-20" stroke="#5b3a22" stroke-width="5" fill="none"/>` +
    // inward footprints
    `<g fill="#94a3b8">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${150 + i * 24}" cy="${178 - i * 5}" rx="6.5" ry="3.8" transform="rotate(-10 ${150 + i * 24} ${178 - i * 5})"/>`).join('')}</g>` +
    pin(0, 230, 160, p.has(0)) + pin(1, 400, 160, p.has(1)) + pin(2, 124, 56, p.has(2)),

  'HS-08': (p) => {
    const sid = uid('gaSun');
    return room('#102a43', '#07131f') +
      `<rect x="150" y="14" width="150" height="182" rx="16" fill="#0b1220" stroke="#94a3b8" stroke-width="4"/>` +
      `<defs><linearGradient id="${sid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset=".6" stop-color="#f97316"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient></defs>` +
      `<rect x="160" y="26" width="130" height="140" rx="8" fill="url(#${sid})"/><circle cx="225" cy="104" r="22" fill="#fef08a"/><rect x="160" y="110" width="130" height="56" fill="#1d4ed8" opacity=".85"/><g stroke="#93c5fd" stroke-width="2" fill="none"><path d="M168 122c10-6 20-6 30 0s20 6 30 0 20-6 30 0 20 6 24 0"/><path d="M172 140c10-6 20-6 30 0s20 6 30 0 20-6 30 0"/></g>` +
      `<text x="225" y="186" font-size="12" font-weight="800" fill="#fde68a" text-anchor="middle">17:45</text>` +
      // compass
      `<circle cx="392" cy="106" r="48" fill="#1c1306" stroke="#d4af37" stroke-width="5"/><circle cx="392" cy="106" r="38" fill="#f5e9c4"/><g font-size="11" font-weight="800" fill="#7c2d12" text-anchor="middle"><text x="392" y="78">B</text><text x="392" y="142">N</text><text x="360" y="110">T</text><text x="424" y="110">Đ</text></g><path d="M392 106l26-6-26-6z" fill="#dc2626"/><path d="M392 106l-22 5 22 5z" fill="#334155"/><circle cx="392" cy="106" r="4" fill="#d4af37"/>` +
      `<path d="M40 150l36-22 36 22M52 150l24-14 24 14" stroke="#38bdf8" stroke-width="3" fill="none" opacity=".6"/>` +
      pin(0, 62, 100, p.has(0)) + pin(1, 392, 44, p.has(1)) + pin(2, 225, 44, p.has(2));
  },

  FALLBACK: (p) => room('#241b33', '#0d0a14') +
    desk(0, 480, 150) +
    `<circle cx="96" cy="84" r="34" fill="#fbbf24" opacity=".14"/><path d="M70 150l26-52 26 52z" fill="#b45309"/><path d="M90 98h12v10H90z" fill="#fde68a"/>` +
    `<circle cx="300" cy="112" r="30" fill="rgba(186,230,253,.25)" stroke="#d4af37" stroke-width="5"/><path d="M322 134l34 30" stroke="#d4af37" stroke-width="8" stroke-linecap="round"/>` +
    `<rect x="394" y="96" width="62" height="50" rx="4" fill="#fffbeb" transform="rotate(-6 425 120)"/><g stroke="#94a3b8" stroke-width="2" transform="rotate(-6 425 120)"><path d="M404 112h42M404 122h42M404 132h28"/></g>` +
    pin(0, 96, 66, p.has(0)) + pin(1, 300, 76, p.has(1)) + pin(2, 425, 84, p.has(2))
};

export function renderCrimeSceneSvg(code, inspected = new Set()) {
  const fn = SCENES[code] || SCENES.FALLBACK;
  return svg('0 0 480 210', fn(inspected instanceof Set ? inspected : new Set(inspected)), 'det-scene-svg', `Hiện trường vụ án ${code || ''}`);
}

// ---------- Evidence thumbnails (48×48) ----------
const ICON = {
  candle: '<rect x="19" y="20" width="10" height="20" rx="2" fill="#f5e6c4"/><path d="M24 8c5 6 4 11 0 12-4-1-5-6 0-12z" fill="#fb923c"/><ellipse cx="24" cy="41" rx="12" ry="3" fill="#78350f"/>',
  bolt: '<path d="M28 5L11 28h11l-3 15 18-24H26z" fill="#facc15" stroke="#a16207" stroke-width="1.5"/>',
  latch: '<rect x="9" y="19" width="30" height="12" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="2"/><circle cx="33" cy="25" r="3" fill="#475569"/><rect x="6" y="14" width="8" height="22" rx="2" fill="#64748b"/>',
  fog: '<rect x="8" y="8" width="32" height="32" rx="4" fill="#bfdbfe" opacity=".7" stroke="#e2e8f0" stroke-width="2"/><path d="M14 18c4 3 8-3 12 0s8 3 8 0M14 27c4 3 8-3 12 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  write: '<rect x="8" y="8" width="32" height="32" rx="4" fill="#bfdbfe" opacity=".6"/><path d="M13 31c4-14 7 8 11-6s6 6 11-4" stroke="#1e3a8a" stroke-width="3" fill="none" stroke-linecap="round"/>',
  keycard: '<rect x="6" y="12" width="36" height="24" rx="4" fill="#0f172a" stroke="#64748b" stroke-width="2"/><rect x="10" y="17" width="10" height="8" rx="1.5" fill="#fbbf24"/><circle cx="35" cy="30" r="3" fill="#22c55e"/>',
  ice: '<rect x="9" y="11" width="18" height="18" rx="3" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="2"/><rect x="24" y="22" width="15" height="15" rx="3" fill="#f0f9ff" stroke="#7dd3fc" stroke-width="2"/>',
  pitcher: '<path d="M14 8h20l-3 34H17z" fill="#e0f2fe" opacity=".7" stroke="#7dd3fc" stroke-width="2"/><path d="M34 14c9 0 9 14 0 14" fill="none" stroke="#7dd3fc" stroke-width="3"/>',
  tongs: '<path d="M14 6l10 22 10-22M24 28v14" stroke="#94a3b8" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="18" y="36" width="12" height="9" rx="2" fill="#e0f2fe"/>',
  book: '<path d="M6 12l18 4 18-4v28l-18 4-18-4z" fill="#fff7e0" stroke="#7c2d12" stroke-width="2"/><path d="M24 16v28" stroke="#7c2d12" stroke-width="2"/><text x="14" y="30" font-size="9" font-weight="800" fill="#7c2d12">45</text><text x="28" y="30" font-size="9" font-weight="800" fill="#7c2d12">46</text>',
  camera: '<rect x="6" y="16" width="30" height="20" rx="4" fill="#0f172a" stroke="#64748b" stroke-width="2"/><path d="M36 22l9-5v18l-9-5z" fill="#334155"/><circle cx="21" cy="26" r="6" fill="#38bdf8"/><circle cx="12" cy="20" r="2" fill="#ef4444"/>',
  contract: '<rect x="10" y="6" width="28" height="36" rx="3" fill="#fffbeb" stroke="#94a3b8" stroke-width="2"/><path d="M15 14h18M15 20h18M15 26h10" stroke="#94a3b8" stroke-width="2"/><circle cx="31" cy="34" r="6" fill="#dc2626"/>',
  rain: '<path d="M12 28h24a8 8 0 0 0 1-15.9A11 11 0 0 0 16 11a9 9 0 0 0-4 17z" fill="#94a3b8"/><path d="M16 34l-3 8M25 34l-3 8M34 34l-3 8" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>',
  car: '<rect x="5" y="22" width="38" height="12" rx="4" fill="#1d4ed8"/><path d="M12 22l5-9h14l5 9z" fill="#2563eb"/><circle cx="14" cy="36" r="4.5" fill="#0f172a"/><circle cx="34" cy="36" r="4.5" fill="#0f172a"/>',
  door: '<rect x="12" y="6" width="24" height="36" rx="2" fill="#475569" stroke="#cbd5e1" stroke-width="2"/><circle cx="31" cy="25" r="2.5" fill="#fde68a"/><rect x="16" y="12" width="7" height="5" fill="#22c55e"/>',
  cassette: '<rect x="5" y="12" width="38" height="26" rx="3" fill="#9ca3af" stroke="#4b5563" stroke-width="2"/><circle cx="16" cy="24" r="5" fill="#111827"/><circle cx="32" cy="24" r="5" fill="#111827"/><rect x="14" y="32" width="20" height="4" fill="#374151"/>',
  chair: '<g transform="rotate(68 24 26)"><rect x="12" y="22" width="24" height="5" rx="2" fill="#9a5b2c"/><rect x="14" y="27" width="4" height="14" fill="#5b3a22"/><rect x="30" y="27" width="4" height="14" fill="#5b3a22"/><rect x="13" y="8" width="4" height="14" fill="#5b3a22"/><rect x="13" y="8" width="22" height="4" fill="#9a5b2c"/></g>',
  cups: '<path d="M6 20h16l-2 18H8z" fill="#f8fafc"/><path d="M26 20h16l-2 18H28z" fill="#f1f5f9"/><path d="M13 16c-3-4 3-5 0-9M33 16c-3-4 3-5 0-9" stroke="#fb923c" stroke-width="2" fill="none"/>',
  foot: '<g fill="#64748b"><ellipse cx="14" cy="34" rx="5" ry="3"/><ellipse cx="26" cy="27" rx="5" ry="3"/><ellipse cx="38" cy="19" rx="5" ry="3"/></g><rect x="4" y="38" width="40" height="4" rx="2" fill="#e2e8f0"/>',
  snow: '<g stroke="#bae6fd" stroke-width="3" stroke-linecap="round"><path d="M24 6v36M8 15l32 18M8 33l32-18"/></g>',
  tree: '<path d="M16 42c-5-8-3-26 3-34 6 8 8 26 3 34z" fill="#7c4a24"/><ellipse cx="19" cy="26" rx="4" ry="7" fill="#1f130a"/><path d="M22 14l14-8M20 20l16 2" stroke="#7c4a24" stroke-width="4" fill="none"/>',
  sun: '<circle cx="24" cy="24" r="9" fill="#fbbf24"/><g stroke="#fde68a" stroke-width="3" stroke-linecap="round"><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4"/></g>',
  map: '<path d="M6 10l12-4 12 4 12-4v32l-12 4-12-4-12 4z" fill="#fde68a" stroke="#92400e" stroke-width="2"/><path d="M18 6v32M30 10v32" stroke="#92400e" stroke-width="1.5"/><circle cx="34" cy="22" r="3" fill="#dc2626"/>',
  clock: '<circle cx="24" cy="24" r="17" fill="#fff7e0" stroke="#92400e" stroke-width="3"/><path d="M24 13v12l8 5" stroke="#1c1306" stroke-width="3" fill="none" stroke-linecap="round"/>',
  search: '<circle cx="21" cy="21" r="12" fill="rgba(186,230,253,.35)" stroke="#d4af37" stroke-width="4"/><path d="M30 30l12 12" stroke="#d4af37" stroke-width="6" stroke-linecap="round"/>',
  doc: '<rect x="10" y="6" width="28" height="36" rx="3" fill="#fffbeb" stroke="#94a3b8" stroke-width="2"/><path d="M15 14h18M15 21h18M15 28h12" stroke="#94a3b8" stroke-width="2"/>'
};

const CLUE_ICONS = {
  'HS-01': ['candle', 'bolt', 'latch'], 'HS-02': ['fog', 'write', 'keycard'], 'HS-03': ['ice', 'pitcher', 'tongs'],
  'HS-04': ['book', 'camera', 'contract'], 'HS-05': ['rain', 'car', 'door'], 'HS-06': ['cassette', 'chair', 'cups'],
  'HS-07': ['foot', 'snow', 'tree'], 'HS-08': ['map', 'sun', 'clock']
};

export function renderClueThumbSvg(code, idx = 0) {
  const key = (CLUE_ICONS[code] || ['search', 'clock', 'doc'])[idx % 3];
  return svg('0 0 48 48', ICON[key] || ICON.search, 'det-clue-thumb', 'Vật chứng', 'xMidYMid meet');
}

// ---------- Suspect mugshots (48×48) ----------
export function renderSuspectPortraitSvg(seed = 0) {
  const skins = ['#f3c9a0', '#e0a878', '#f6d3b0', '#cf9468'];
  const hairs = ['#2b1d14', '#6b4528', '#1f2937', '#9a6b3c'];
  const suits = ['#334155', '#7f1d1d', '#14532d', '#312e81'];
  const s = Math.abs(seed) % 4, v = Math.abs(seed) % 3;
  const skin = skins[s], hair = hairs[(s + v) % 4], suit = suits[(s + 2 * v) % 4];
  let acc = '';
  if (v === 0) acc = `<path d="M13 21c0-9 7-12 11-12s11 3 11 12c-4-4-8-5-11-5s-7 1-11 5z" fill="${hair}"/><g fill="none" stroke="#111827" stroke-width="1.6"><circle cx="19" cy="25" r="4"/><circle cx="29" cy="25" r="4"/><path d="M23 25h2"/></g>`;
  else if (v === 1) acc = `<path d="M14 18c0-6 4-12 10-12s10 6 10 12z" fill="#f8fafc"/><rect x="14" y="16" width="20" height="4" rx="1" fill="#e2e8f0"/><path d="M14 22c0-4 4-5 10-5s10 1 10 5c-3-2-6-3-10-3s-7 1-10 3z" fill="${hair}"/>`;
  else acc = `<path d="M13 20c0-8 5-11 11-11s11 3 11 11z" fill="#1f2937"/><rect x="11" y="19" width="26" height="3" rx="1.5" fill="#111827"/><circle cx="24" cy="13" r="2" fill="#fbbf24"/>`;
  return svg('0 0 48 48',
    `<rect width="48" height="48" rx="8" fill="#2a1d15"/><path d="M6 48c0-10 8-14 18-14s18 4 18 14z" fill="${suit}"/><path d="M19 35l5 7 5-7z" fill="#f8fafc"/>` +
    `<rect x="20" y="29" width="8" height="7" rx="2" fill="${skin}"/><ellipse cx="24" cy="23" rx="10.5" ry="12" fill="${skin}"/>${acc}` +
    `<circle cx="20" cy="24" r="1.3" fill="#1c1306"/><circle cx="28" cy="24" r="1.3" fill="#1c1306"/><path d="M20.5 30c2 2 5 2 7 0" stroke="#7c2d12" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    'det-suspect-portrait', 'Chân dung nghi phạm');
}

// ---------- Visual contradiction scenes: tap the impossible detail (480×250) ----------
const VBG = (c1, c2) => {
  const id = uid('gaVb');
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="480" height="250" fill="url(#${id})"/>`;
};
const VFLOOR = (y = 190, c = '#2a170b') => `<rect y="${y}" width="480" height="${250 - y}" fill="${c}"/><rect y="${y}" width="480" height="4" fill="#a9703a" opacity=".55"/>`;

export const VISUAL_DETECTIVE_SCENES = [
  {
    id: 'v1', title: 'Căn Phòng Lúc Nửa Đêm', suspect: 'Chị Hạnh',
    claim: '"Cả khu phố mất điện, tôi ngồi trong bóng tối suốt tối qua nên không biết gì hết."',
    hint: 'Hãy tìm thiết bị nào đó chỉ chạy được khi có điện…',
    deduction: 'Bộ phát Wi-Fi vẫn sáng đèn xanh và ấm đun nước đang bốc hơi — cả hai đều cần điện. Lời khai "mất điện" là bịa đặt.',
    hs: { x: 360, y: 150, r: 52 },
    draw: () => VBG('#0f172a', '#050810') + VFLOOR(196) +
      `<rect x="30" y="30" width="120" height="110" rx="4" fill="#16213f" stroke="#6b4528" stroke-width="6"/><path d="M96 34l-14 34h12l-10 36 26-44h-13l10-26z" fill="#fde047" opacity=".85"/>` +
      `<rect x="190" y="60" width="86" height="70" rx="4" fill="#1c1a2e" stroke="#334155" stroke-width="3"/><path d="M200 120l22-26 18 18 16-22 14 30z" fill="#26324d"/>` +
      `<rect x="296" y="126" width="150" height="14" rx="3" fill="#6b4528"/><rect x="304" y="140" width="6" height="56" fill="#4b2f18"/><rect x="432" y="140" width="6" height="56" fill="#4b2f18"/>` +
      // router
      `<rect x="318" y="108" width="52" height="18" rx="4" fill="#e5e7eb"/><circle cx="330" cy="117" r="3" fill="#22c55e"/><circle cx="340" cy="117" r="3" fill="#22c55e"/><circle cx="350" cy="117" r="3" fill="#38bdf8"/><path d="M360 108l-4-26M350 108l0-30" stroke="#9ca3af" stroke-width="3"/><circle cx="354" cy="117" r="30" fill="#22c55e" opacity=".07"/>` +
      // kettle steaming
      `<path d="M392 124h40l-4-30h-32z" fill="#cbd5e1"/><rect x="396" y="88" width="32" height="8" rx="3" fill="#64748b"/><path d="M432 100c14 0 14 18 0 18" fill="none" stroke="#64748b" stroke-width="4"/><g stroke="#e2e8f0" stroke-width="3" fill="none" opacity=".75" stroke-linecap="round"><path d="M404 80c-6-10 6-12 0-24M418 80c-6-10 6-12 0-24"/></g>` +
      `<path d="M40 196l30-70 30 70z" fill="#b45309" opacity=".35"/><ellipse cx="86" cy="160" rx="8" ry="3" fill="#fde68a" opacity=".5"/>`
  },
  {
    id: 'v2', title: 'Bữa Tối Độc Thân', suspect: 'Anh Quân',
    claim: '"Tối qua tôi ăn tối một mình, tuyệt đối không tiếp ai trong nhà."',
    hint: 'Nhìn kỹ bàn ăn và chiếc mắc áo…',
    deduction: 'Có hai ly rượu, một ly dính vết son đỏ, cùng chiếc áo khoác thứ hai trên mắc — nhà đã có khách.',
    hs: { x: 212, y: 160, r: 56 },
    draw: () => VBG('#3b1f14', '#150a06') + VFLOOR(190, '#3a2314') +
      `<rect x="40" y="40" width="10" height="150" fill="#5b3a22"/><path d="M26 54h38M30 70h30" stroke="#a9703a" stroke-width="5"/><path d="M34 60c-12 16-12 52 0 76h28c10-24 10-60 0-76z" fill="#1e293b"/><path d="M80 66c-12 16-12 46-2 66h24c10-20 10-50 0-66z" fill="#7f1d1d"/>` +
      `<rect x="150" y="140" width="190" height="12" rx="3" fill="#7c4a24"/><rect x="164" y="152" width="8" height="42" fill="#4b2f18"/><rect x="320" y="152" width="8" height="42" fill="#4b2f18"/>` +
      `<ellipse cx="198" cy="140" rx="30" ry="6" fill="#f8fafc"/><ellipse cx="300" cy="140" rx="30" ry="6" fill="#f8fafc"/>` +
      // two wine glasses
      `<path d="M226 90h24l-3 30c-1 6-17 6-18 0z" fill="rgba(254,202,202,.4)" stroke="#fecaca" stroke-width="2"/><path d="M238 122v18M228 140h20" stroke="#fecaca" stroke-width="3"/><path d="M230 96h16l-1 14h-14z" fill="#7f1d1d" opacity=".8"/><path d="M238 90h12" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M272 90h24l-3 30c-1 6-17 6-18 0z" fill="rgba(254,202,202,.4)" stroke="#fecaca" stroke-width="2"/><path d="M284 122v18M274 140h20" stroke="#fecaca" stroke-width="3"/><path d="M276 98h16l-1 12h-14z" fill="#7f1d1d" opacity=".8"/>` +
      `<path d="M362 120c0-34 12-52 36-52s36 18 36 52z" fill="#fde68a" opacity=".12"/><rect x="396" y="84" width="6" height="56" fill="#b45309"/>`
  },
  {
    id: 'v3', title: 'Chuyến Đi Trong Mưa', suspect: 'Cô Mai',
    claim: '"Tôi vừa chạy bộ dưới cơn mưa rào suốt 20 phút mới tới được đây."',
    hint: 'Nhìn đôi giày và chiếc ô của cô ấy…',
    deduction: 'Đôi giày da lộn khô cong, ô gấp gọn còn khô nguyên — không ai chạy dưới mưa rào 20 phút mà không ướt.',
    hs: { x: 232, y: 190, r: 62 },
    draw: () => VBG('#2a3a52', '#101826') + VFLOOR(200, '#37465c') +
      `<g stroke="#a5c8ee" stroke-width="2" opacity=".6"><path d="M30 16l-8 28M80 30l-8 28M140 10l-8 28M210 34l-8 28M290 14l-8 28M360 36l-8 28M430 16l-8 28"/></g>` +
      `<rect x="40" y="50" width="130" height="150" rx="4" fill="#0b1220" stroke="#64748b" stroke-width="5"/><path d="M60 80l14-8M100 90l20-4M80 130l10 10" stroke="#38bdf8" stroke-width="3" opacity=".5"/>` +
      // door mat, dry shoes
      `<rect x="170" y="198" width="130" height="30" rx="4" fill="#78350f"/><path d="M190 214c4-22 20-24 30-12l14 12z" fill="#b08968" stroke="#7c5a3a" stroke-width="2"/><path d="M240 214c4-22 20-24 30-12l14 12z" fill="#b08968" stroke="#7c5a3a" stroke-width="2"/>` +
      // umbrella in stand (dry, folded)
      `<rect x="340" y="150" width="46" height="70" rx="6" fill="#475569"/><path d="M362 54l-14 96h28z" fill="#1d4ed8"/><path d="M362 54v-12" stroke="#94a3b8" stroke-width="4"/><path d="M354 150c0 12 16 12 16 0" fill="none" stroke="#fde68a" stroke-width="3"/>` +
      `<text x="232" y="244" font-size="11" font-weight="800" fill="#fde68a" text-anchor="middle">cửa vào · ngay sau cơn mưa</text>`
  },
  {
    id: 'v4', title: 'Phòng Tranh Khóa Kín', suspect: 'Ông Lực',
    claim: '"Kẻ trộm đập vỡ kính cửa sổ từ bên ngoài để đột nhập vào phòng tranh."',
    hint: 'Mảnh kính vỡ nằm ở đâu thì mới đúng?',
    deduction: 'Nếu kính bị đập từ ngoài vào, mảnh vỡ phải rơi trong phòng. Mảnh kính lại nằm ngoài ban công — cửa được phá từ bên trong để dựng hiện trường giả.',
    hs: { x: 84, y: 212, r: 62 },
    draw: () => VBG('#1f2d46', '#0b1220') +
      `<rect x="150" y="30" width="180" height="130" fill="#0b1626" stroke="#6b4528" stroke-width="7"/><path d="M150 30h90l-40 50 30 20-60 60h-20z" fill="#0b1626"/><path d="M240 30l-30 52 24 16-36 62" stroke="#bae6fd" stroke-width="2" fill="none"/>` +
      `<rect x="0" y="170" width="150" height="80" fill="#2b3a2c"/><rect x="0" y="166" width="150" height="8" fill="#6b7280"/><g fill="#bae6fd" opacity=".85"><path d="M22 214l14-6 8 12-14 8z"/><path d="M60 202l12 6-6 12-12-6z"/><path d="M96 218l16-4 4 14-16 4z"/><path d="M118 198l10 4-4 10-10-4z"/><path d="M40 236l12-2 2 10-12 2z"/></g>` +
      `<rect x="150" y="170" width="330" height="80" fill="#4a2f1d"/><rect x="210" y="190" width="120" height="50" rx="6" fill="#7f1d1d" opacity=".75"/>` +
      `<rect x="374" y="46" width="76" height="96" fill="#1e293b" stroke="#d4af37" stroke-width="6"/><path d="M386 126l22-38 16 24 12-16 14 30z" fill="#f59e0b" opacity=".75"/>`
  },
  {
    id: 'v5', title: 'Chiếc Đồng Hồ Ngừng Chạy', suspect: 'Bà Thủy',
    claim: '"Cú va chạm lúc 21:00 làm đồng hồ quả lắc rơi vỡ xuống đất."',
    hint: 'Quả lắc nặng của đồng hồ đang ở đâu?',
    deduction: 'Quả lắc nặng được tháo ra và treo gọn trên móc cạnh tường — chiếc đồng hồ không "bị rơi" mà được hạ xuống có chủ ý.',
    hs: { x: 344, y: 112, r: 54 },
    draw: () => VBG('#2c2230', '#110c15') + VFLOOR(200, '#3b2616') +
      `<rect x="40" y="26" width="70" height="170" rx="8" fill="#5b3a22" opacity=".25"/>` +
      // fallen clock
      `<g transform="rotate(-72 190 180)"><rect x="150" y="104" width="76" height="100" rx="8" fill="#7c4a24" stroke="#4b2f18" stroke-width="3"/><circle cx="188" cy="136" r="26" fill="#fff7e0" stroke="#92400e" stroke-width="3"/><path d="M188 136v-16M188 136l12 6" stroke="#1c1306" stroke-width="3" stroke-linecap="round"/><rect x="170" y="168" width="36" height="28" rx="3" fill="#2a1a0c"/></g>` +
      `<path d="M120 214l-6 20 18-4M150 226l8 14" stroke="#fde68a" stroke-width="2" opacity=".5"/>` +
      // hook with pendulum weight
      `<rect x="300" y="40" width="88" height="14" rx="3" fill="#6b4528"/><path d="M344 54v22" stroke="#94a3b8" stroke-width="3"/><circle cx="344" cy="104" r="26" fill="#d4af37" stroke="#92400e" stroke-width="3"/><circle cx="344" cy="104" r="12" fill="#f5e9c4" opacity=".6"/>` +
      `<rect x="408" y="60" width="50" height="136" rx="4" fill="#1c2a44" opacity=".55"/>`
  },
  {
    id: 'v6', title: 'Bức Thư Tuyệt Mệnh Giả', suspect: 'Anh Dũng',
    claim: '"Họa sĩ Lâm tự vẽ nốt bức tranh rồi tự kết thúc — mọi thứ đều đúng thói quen của anh ấy."',
    hint: 'Họa sĩ thuận tay trái. Vật dụng nào đặt sai bên?',
    deduction: 'Họa sĩ thuận tay trái nên bút, cọ và khay màu luôn ở bên trái. Cây bút bên tay phải cho thấy hiện trường bị người thuận tay phải sắp đặt lại.',
    hs: { x: 382, y: 176, r: 56 },
    draw: () => VBG('#262031', '#0e0a14') + VFLOOR(206, '#3b2616') +
      `<rect x="40" y="150" width="400" height="14" rx="3" fill="#7c4a24"/><rect x="60" y="164" width="8" height="44" fill="#4b2f18"/><rect x="412" y="164" width="8" height="44" fill="#4b2f18"/>` +
      `<rect x="170" y="70" width="140" height="80" rx="3" fill="#e8dfc9" stroke="#92400e" stroke-width="4"/><path d="M184 128l30-34 24 24 20-26 34 36z" fill="#38bdf8" opacity=".6"/>` +
      // left side: brushes + ashtray + palette (dominant side)
      `<rect x="82" y="108" width="26" height="42" rx="4" fill="#475569"/><g stroke="#d4af37" stroke-width="3"><path d="M90 108l-4-26M96 108l0-30M102 108l5-24"/></g><ellipse cx="136" cy="146" rx="22" ry="6" fill="#64748b"/><path d="M122 144h28" stroke="#e5e7eb" stroke-width="3"/><ellipse cx="140" cy="132" rx="26" ry="12" fill="#f5e9c4" opacity=".9" transform="rotate(-10 140 132)"/><circle cx="130" cy="130" r="3.5" fill="#dc2626"/><circle cx="142" cy="126" r="3.5" fill="#2563eb"/><circle cx="152" cy="132" r="3.5" fill="#16a34a"/>` +
      // right side: pen and cup placed neatly (wrong side)
      `<path d="M368 160l40-14" stroke="#1e3a8a" stroke-width="6" stroke-linecap="round"/><path d="M402 148l8-3" stroke="#d4af37" stroke-width="4" stroke-linecap="round"/><rect x="394" y="120" width="24" height="30" rx="4" fill="#f8fafc"/>` +
      `<text x="240" y="238" font-size="11" font-weight="800" fill="#fde68a" text-anchor="middle">họa sĩ Lâm · thuận tay trái</text>`
  }
];

export function renderVisualSceneCheckSvg(idx, found = false, hint = false, missAt = null) {
  const sc = VISUAL_DETECTIVE_SCENES[idx % VISUAL_DETECTIVE_SCENES.length];
  const h = sc.hs;
  const ring = found
    ? `<circle cx="${h.x}" cy="${h.y}" r="${h.r * 0.74}" fill="rgba(251,191,36,.14)" stroke="#fde047" stroke-width="4" class="spot-found-ring"/><circle cx="${h.x}" cy="${h.y}" r="${h.r * 0.52}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 4"/>`
    : hint ? `<circle cx="${h.x}" cy="${h.y}" r="${h.r}" fill="none" stroke="#38bdf8" stroke-width="3" class="spot-hint-halo"/>` : '';
  const miss = missAt ? `<circle cx="${missAt.x}" cy="${missAt.y}" r="14" fill="none" stroke="#fb7185" stroke-width="3" opacity=".85"/><path d="M${missAt.x - 7} ${missAt.y - 7}l14 14M${missAt.x + 7} ${missAt.y - 7}l-14 14" stroke="#fb7185" stroke-width="3"/>` : '';
  return svg('0 0 480 250', sc.draw() + ring + miss +
    `<circle data-scene-hotspot="1" cx="${h.x}" cy="${h.y}" r="${h.r}" fill="transparent" style="cursor:pointer"/>`,
    'det-scene-svg visual', sc.title, 'xMidYMid meet');
}

// ---------- Bầu Cua Hoàng Gia (96×96 mascots + Thanh Hoa porcelain bowl) ----------
export const BAU_CUA_MASCOTS = [
  { id: 'nai', name: 'Nai', color: '#f59e0b' },
  { id: 'bau', name: 'Bầu', color: '#22c55e' },
  { id: 'ga', name: 'Gà', color: '#ef4444' },
  { id: 'ca', name: 'Cá', color: '#f97316' },
  { id: 'cua', name: 'Cua', color: '#dc2626' },
  { id: 'tom', name: 'Tôm', color: '#14b8a6' }
];

const MASCOT = {
  nai: '<g stroke="#92400e" stroke-width="3" fill="none" stroke-linecap="round"><path d="M34 36c-6-8-4-16-12-20M30 28l-8-2M62 36c6-8 4-16 12-20M66 28l8-2"/></g><ellipse cx="48" cy="56" rx="22" ry="24" fill="#f6b84b" stroke="#92400e" stroke-width="3"/><ellipse cx="48" cy="66" rx="12" ry="9" fill="#fde7b0"/><circle cx="38" cy="50" r="3.4" fill="#2a1503"/><circle cx="58" cy="50" r="3.4" fill="#2a1503"/><ellipse cx="48" cy="62" rx="4.5" ry="3.2" fill="#7c2d12"/><path d="M26 44l-10 4 6 8z" fill="#f6b84b" stroke="#92400e" stroke-width="2.5"/><path d="M70 44l10 4-6 8z" fill="#f6b84b" stroke="#92400e" stroke-width="2.5"/><circle cx="34" cy="62" r="3" fill="#fb7185" opacity=".6"/><circle cx="62" cy="62" r="3" fill="#fb7185" opacity=".6"/>',
  bau: '<path d="M48 8c-3 6 0 10 2 12" stroke="#15803d" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="48" cy="34" rx="16" ry="16" fill="#4ade80" stroke="#166534" stroke-width="3"/><ellipse cx="48" cy="66" rx="24" ry="24" fill="#4ade80" stroke="#166534" stroke-width="3"/><path d="M33 34c6 2 24 2 30 0" stroke="#166534" stroke-width="3" fill="none"/><path d="M30 44l-8-9 14 3M66 44l8-9-14 3" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/><circle cx="48" cy="44" r="4" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/><circle cx="40" cy="62" r="3.2" fill="#052e16"/><circle cx="56" cy="62" r="3.2" fill="#052e16"/><path d="M42 72c4 4 8 4 12 0" stroke="#052e16" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse cx="38" cy="58" rx="4" ry="6" fill="#fff" opacity=".35"/>',
  ga: '<path d="M38 24c-6-10 0-14 4-12 2-8 12-8 14 0 6-4 10 4 6 12z" fill="#dc2626" stroke="#7f1d1d" stroke-width="2.5"/><ellipse cx="48" cy="56" rx="24" ry="26" fill="#fb923c" stroke="#9a3412" stroke-width="3"/><path d="M22 52c-12-6-14-18-6-24 2 10 8 14 14 14zM74 52c12-6 14-18 6-24-2 10-8 14-14 14z" fill="#facc15" stroke="#a16207" stroke-width="2.5"/><circle cx="39" cy="46" r="4" fill="#fff"/><circle cx="57" cy="46" r="4" fill="#fff"/><circle cx="40" cy="46" r="2" fill="#111827"/><circle cx="56" cy="46" r="2" fill="#111827"/><path d="M42 54l6 8 6-8z" fill="#fde047" stroke="#a16207" stroke-width="2"/><path d="M45 64c-2 6 0 10 3 10s5-4 3-10z" fill="#dc2626"/><path d="M34 80l-4 8M62 80l4 8" stroke="#a16207" stroke-width="3" stroke-linecap="round"/>',
  ca: '<path d="M14 54c14-26 40-30 58-12l12-14v44l-12-14c-18 18-44 14-58-4z" fill="#fb923c" stroke="#9a3412" stroke-width="3"/><path d="M30 46c8-6 18-6 26 0" stroke="#fde68a" stroke-width="3" fill="none"/><path d="M26 58c8 6 20 6 28 0" stroke="#fde68a" stroke-width="3" fill="none"/><circle cx="26" cy="50" r="4" fill="#fff"/><circle cx="26" cy="50" r="2" fill="#111827"/><path d="M22 58c-4 2-6 0-6-2" stroke="#9a3412" stroke-width="2" fill="none"/><path d="M8 84c10-6 18-6 26 0s18 6 26 0 18-6 28 0" stroke="#38bdf8" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="12" cy="40" r="3" fill="none" stroke="#bae6fd" stroke-width="2"/><circle cx="18" cy="30" r="2" fill="none" stroke="#bae6fd" stroke-width="2"/>',
  cua: '<g stroke="#991b1b" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M26 66l-14 8M26 74l-10 12M70 66l14 8M70 74l10 12"/></g><path d="M20 50c-14-2-16-22-6-28 2 8 8 12 16 12zM76 50c14-2 16-22 6-28-2 8-8 12-16 12z" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/><ellipse cx="48" cy="60" rx="28" ry="22" fill="#f87171" stroke="#7f1d1d" stroke-width="3"/><path d="M38 40v-10M58 40v-10" stroke="#7f1d1d" stroke-width="3.5"/><circle cx="38" cy="28" r="5" fill="#fff" stroke="#7f1d1d" stroke-width="2"/><circle cx="58" cy="28" r="5" fill="#fff" stroke="#7f1d1d" stroke-width="2"/><circle cx="38" cy="28" r="2.2" fill="#111827"/><circle cx="58" cy="28" r="2.2" fill="#111827"/><path d="M40 62c5 5 11 5 16 0" stroke="#7f1d1d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M36 50l24 0" stroke="#fecaca" stroke-width="3" opacity=".6"/>',
  tom: '<path d="M70 20c14 4 18 22 8 36-6 10-18 14-30 12-14-2-22-12-22-24 0-10 8-18 20-18 6 0 10 4 10 10s-4 8-8 8" fill="none" stroke="#0f766e" stroke-width="12" stroke-linecap="round"/><path d="M70 20c14 4 18 22 8 36-6 10-18 14-30 12-14-2-22-12-22-24 0-10 8-18 20-18 6 0 10 4 10 10s-4 8-8 8" fill="none" stroke="#2dd4bf" stroke-width="7" stroke-linecap="round"/><g stroke="#99f6e4" stroke-width="2.5"><path d="M80 34l-8 4M78 48l-8 2M68 60l-6 2"/></g><path d="M66 16c4-8 10-10 16-8M72 14c6-6 12-6 16-2" stroke="#0f766e" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="66" cy="26" r="4" fill="#fff" stroke="#0f766e" stroke-width="2"/><circle cx="67" cy="26" r="1.8" fill="#111827"/><path d="M18 76l10-8M26 82l10-8M36 84l8-6" stroke="#0f766e" stroke-width="3" stroke-linecap="round"/><path d="M14 40c-6-2-10-8-8-14 6 2 10 6 12 12z" fill="#fde047" stroke="#a16207" stroke-width="2"/>'
};

export function renderBauCuaMascotSvg(id, cls = 'bc-mascot') {
  const m = BAU_CUA_MASCOTS.find(x => x.id === id) || BAU_CUA_MASCOTS[0];
  return svg('0 0 96 96', MASCOT[m.id], cls, m.name);
}

export function renderPorcelainBowlSvg(cls = 'bc-bowl-svg') {
  const pid = uid('gaPor');
  return svg('0 0 200 130',
    `<defs><radialGradient id="${pid}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e8f0ff"/><stop offset="1" stop-color="#a9bbdf"/></radialGradient></defs>` +
    `<ellipse cx="100" cy="118" rx="70" ry="8" fill="#000" opacity=".4"/><path d="M20 70a80 62 0 0 1 160 0z" fill="url(#${pid})" stroke="#1e3a8a" stroke-width="3"/>` +
    `<path d="M32 62c18-26 118-26 136 0" fill="none" stroke="#1d4ed8" stroke-width="3"/><path d="M40 52c20-18 100-18 120 0" fill="none" stroke="#1d4ed8" stroke-width="2" opacity=".5"/>` +
    `<g fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round"><path d="M64 44c8-8 16 4 24-4M104 32c8-8 16 4 24-4M80 56c6-6 12 2 18-2M120 52c6-6 12 2 18-2"/></g>` +
    `<circle cx="100" cy="12" r="10" fill="url(#${pid})" stroke="#1e3a8a" stroke-width="2.5"/><path d="M14 70h172v8c0 6-10 10-24 10H38c-14 0-24-4-24-10z" fill="#d4af37" stroke="#92400e" stroke-width="2.5"/>`,
    cls, 'Bát sứ Thanh Hoa');
}

// ---------- Brain-trap editorial scenes (440×150) ----------
const bg = (c1, c2, w, h, id) => {
  const gid = uid(id || 'gaBg');
  return `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${gid})"/>`;
};
const stars = (n, w, h) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 97 + 31) % w}" cy="${(i * 53 + 17) % (h * 0.6)}" r="${i % 3 ? 1 : 1.7}" fill="#fff" opacity="${0.35 + (i % 4) * 0.15}"/>`).join('');

const BT = {
  road: () => bg('#26324d', '#0e1424', 440, 150, 'btRoad') + stars(16, 440, 150) + `<rect y="104" width="440" height="46" fill="#2a2f3d"/><path d="M0 128h440" stroke="#fde68a" stroke-width="3" stroke-dasharray="22 14"/><rect x="40" y="62" width="86" height="40" rx="6" fill="#dc2626"/><rect x="126" y="76" width="34" height="26" rx="4" fill="#b91c1c"/><circle cx="64" cy="104" r="11" fill="#111827"/><circle cx="140" cy="104" r="11" fill="#111827"/><circle cx="260" cy="76" r="8" fill="#fde68a"/><rect x="254" y="84" width="12" height="20" rx="3" fill="#2563eb"/><circle cx="330" cy="76" r="8" fill="#fde68a"/><rect x="324" y="84" width="12" height="20" rx="3" fill="#2563eb"/><circle cx="396" cy="76" r="8" fill="#fde68a"/><rect x="390" y="84" width="12" height="20" rx="3" fill="#2563eb"/>`,
  calendar: () => bg('#312e81', '#0f0b2e', 440, 150, 'btCal') + stars(18, 440, 150) + `<rect x="150" y="26" width="140" height="104" rx="10" fill="#f8fafc"/><rect x="150" y="26" width="140" height="28" rx="10" fill="#dc2626"/><g fill="#334155" font-size="13" font-weight="800" text-anchor="middle"><text x="220" y="46" fill="#fff">28</text></g><g fill="#94a3b8">${Array.from({ length: 15 }, (_, i) => `<rect x="${162 + (i % 5) * 24}" y="${64 + Math.floor(i / 5) * 20}" width="16" height="12" rx="2"/>`).join('')}</g><circle cx="338" cy="60" r="26" fill="#fde68a" opacity=".9"/><circle cx="348" cy="54" r="22" fill="#312e81"/>`,
  runner: () => bg('#7dd3fc', '#e0f2fe', 440, 150, 'btRun') + `<rect y="112" width="440" height="38" fill="#94a3b8"/><path d="M0 112h440" stroke="#fff" stroke-width="3"/><g><circle cx="240" cy="62" r="10" fill="#f3c9a0"/><path d="M240 72l-6 28M240 76l-16 12M240 76l16 10M234 100l-14 14M234 100l12 14" stroke="#dc2626" stroke-width="6" stroke-linecap="round" fill="none"/></g><g opacity=".85"><circle cx="330" cy="64" r="10" fill="#e0a878"/><path d="M330 74l-6 28M330 78l-16 12M330 78l16 10M324 102l-14 14M324 102l12 14" stroke="#2563eb" stroke-width="6" stroke-linecap="round" fill="none"/></g><text x="342" y="40" font-size="26" font-weight="800" fill="#f59e0b">①</text><text x="252" y="40" font-size="26" font-weight="800" fill="#64748b">②</text>`,
  family: () => bg('#7c2d12', '#3a1608', 440, 150, 'btFam') + `<rect y="120" width="440" height="30" fill="#4b2f18"/><g>${[0, 1, 2, 3, 4].map(i => `<circle cx="${110 + i * 55}" cy="${i === 4 ? 66 : 74}" r="${i === 4 ? 14 : 12}" fill="#f3c9a0"/><path d="M${96 + i * 55} 120c0-24 8-32 14-32s14 8 14 32z" fill="${['#f472b6', '#a78bfa', '#38bdf8', '#34d399', '#fbbf24'][i]}"/>`).join('')}</g><text x="385" y="52" font-size="26" font-weight="800" fill="#fde68a">?</text>`,
  apples: () => bg('#14532d', '#052e16', 440, 150, 'btApp') + `<rect y="118" width="440" height="32" fill="#7c4a24"/><g>${[0, 1, 2].map(i => `<circle cx="${160 + i * 60}" cy="104" r="22" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/><path d="M${160 + i * 60} 82c0-8 6-12 10-12" stroke="#16a34a" stroke-width="4" fill="none"/><ellipse cx="${152 + i * 60}" cy="96" rx="5" ry="8" fill="#fff" opacity=".35"/>`).join('')}</g><path d="M330 90l30-14 12 26-24 8z" fill="#f3c9a0" stroke="#92400e" stroke-width="2"/>`,
  train: () => bg('#334155', '#0f172a', 440, 150, 'btTr') + stars(14, 440, 150) + `<rect y="112" width="440" height="38" fill="#1f2937"/><path d="M0 120h440M0 136h440" stroke="#64748b" stroke-width="3"/><rect x="60" y="62" width="170" height="48" rx="10" fill="#0ea5e9"/><rect x="74" y="72" width="30" height="18" rx="3" fill="#e0f2fe"/><rect x="116" y="72" width="30" height="18" rx="3" fill="#e0f2fe"/><rect x="158" y="72" width="30" height="18" rx="3" fill="#e0f2fe"/><path d="M230 76h30l10 34h-40z" fill="#0284c7"/><circle cx="90" cy="112" r="9" fill="#111827"/><circle cx="200" cy="112" r="9" fill="#111827"/><path d="M110 62l16-18h40l-10 18" fill="#334155"/><path d="M330 90c20 0 40-10 60-6" stroke="#cbd5e1" stroke-width="3" stroke-dasharray="5 5" fill="none" opacity=".5"/><text x="340" y="62" font-size="13" font-weight="800" fill="#bae6fd">gió →</text>`,
  clock: () => bg('#1e1b4b', '#090820', 440, 150, 'btClk') + stars(14, 440, 150) + `<circle cx="220" cy="75" r="52" fill="#fff7e0" stroke="#d4af37" stroke-width="6"/><path d="M220 75v-34M220 75l24 14" stroke="#1c1306" stroke-width="5" stroke-linecap="round"/><g fill="#fb7185">${[0, 1, 2].map(i => `<rect x="${330 + i * 28}" y="88" width="20" height="10" rx="5" transform="rotate(-20 ${340 + i * 28} 93)"/>`).join('')}</g>`,
  scale: () => bg('#115e59', '#042f2e', 440, 150, 'btSc') + `<path d="M220 30v92M180 124h80" stroke="#d4af37" stroke-width="6" stroke-linecap="round"/><path d="M110 56h220" stroke="#d4af37" stroke-width="5"/><path d="M110 56l-30 38h60zM330 56l-30 38h60z" fill="none" stroke="#d4af37" stroke-width="3"/><ellipse cx="110" cy="96" rx="34" ry="8" fill="#f1f5f9"/><ellipse cx="108" cy="82" rx="26" ry="16" fill="#fff"/><ellipse cx="330" cy="96" rx="34" ry="8" fill="#94a3b8"/><rect x="304" y="78" width="52" height="18" rx="3" fill="#64748b"/><text x="330" y="92" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">1 kg</text><text x="110" y="64" font-size="11" font-weight="800" fill="#0f172a" text-anchor="middle">1 kg</text>`,
  match: () => bg('#09090f', '#000', 440, 150, 'btMt') + `<circle cx="220" cy="70" r="70" fill="#fbbf24" opacity=".1"/><rect x="214" y="80" width="12" height="60" rx="3" fill="#d6a56b"/><circle cx="220" cy="76" r="9" fill="#dc2626"/><path d="M220 38c10 14 8 26 0 32-8-6-10-18 0-32z" fill="#fb923c"/><path d="M220 50c5 8 4 14 0 17-4-3-5-9 0-17z" fill="#fef08a"/><rect x="90" y="100" width="22" height="36" rx="3" fill="#f5e6c4"/><rect x="326" y="104" width="34" height="32" rx="6" fill="#92400e"/>`,
  mountain: () => bg('#38bdf8', '#e0f2fe', 440, 150, 'btMo') + `<path d="M60 150l110-96 40 40 50-64 120 120z" fill="#64748b"/><path d="M260 30l-26 36 16-8 10 12 10-14 14 8z" fill="#fff"/><circle cx="90" cy="38" r="16" fill="#fde68a"/>`,
  pond: () => bg('#0e7490', '#164e63', 440, 150, 'btPd') + `<g fill="#22c55e" opacity=".9">${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${60 + i * 62}" cy="${96 + (i % 2) * 14}" rx="${10 + i * 5}" ry="${5 + i * 2}"/>`).join('')}</g><g fill="#f9a8d4"><circle cx="150" cy="88" r="6"/><circle cx="268" cy="104" r="7"/></g><text x="380" y="40" font-size="16" font-weight="800" fill="#bbf7d0">×2</text>`,
  snail: () => bg('#14532d', '#052e16', 440, 150, 'btSn') + `<rect x="300" y="10" width="26" height="140" rx="6" fill="#92400e"/><path d="M300 70h26M300 110h26" stroke="#fde68a" stroke-width="3"/><ellipse cx="176" cy="122" rx="40" ry="10" fill="#a3e635"/><circle cx="176" cy="104" r="22" fill="#f59e0b" stroke="#92400e" stroke-width="4"/><circle cx="176" cy="104" r="10" fill="none" stroke="#92400e" stroke-width="3"/><path d="M212 118c10-4 14-14 12-22M218 100l4-10M226 104l8-8" stroke="#a3e635" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  hole: () => bg('#78350f', '#2b1604', 440, 150, 'btHl') + `<ellipse cx="220" cy="100" rx="80" ry="22" fill="#0b0602"/><ellipse cx="220" cy="92" rx="80" ry="22" fill="#1f1005" stroke="#a16207" stroke-width="3"/><g fill="#a16207"><circle cx="110" cy="70" r="6"/><circle cx="330" cy="76" r="8"/><circle cx="300" cy="58" r="5"/></g><path d="M340 40l26 30-12 8z" fill="#9ca3af"/><path d="M366 70l20 40" stroke="#92400e" stroke-width="5"/>`,
  cross: () => bg('#4c1d95', '#1e1b4b', 440, 150, 'btCr') + stars(12, 440, 150) + `<path d="M220 150v-60l-90-40M220 90l90-40" stroke="#d6a56b" stroke-width="16" stroke-linecap="round" fill="none"/><g><circle cx="130" cy="44" r="16" fill="#fde68a"/><text x="130" y="50" font-size="16" text-anchor="middle" fill="#92400e" font-weight="800">★</text><circle cx="310" cy="44" r="16" fill="#334155"/><text x="310" y="50" font-size="16" text-anchor="middle" fill="#cbd5e1" font-weight="800">✖</text></g>`,
  brain: (i = 0) => { const c = ['#a855f7', '#38bdf8', '#f59e0b', '#22c55e'][i % 4]; return bg('#1f1147', '#0b0620', 440, 150, 'btBr' + (i % 4)) + stars(20, 440, 150) + `<circle cx="220" cy="76" r="62" fill="${c}" opacity=".16"/><path d="M200 36c-24-6-44 12-36 34-14 10-10 32 6 38 4 16 24 20 34 10zM240 36c24-6 44 12 36 34 14 10 10 32-6 38-4 16-24 20-34 10z" fill="${c}" stroke="#fde68a" stroke-width="3"/><path d="M220 36v82" stroke="#fde68a" stroke-width="3"/><circle cx="220" cy="76" r="9" fill="#fff" opacity=".85"/><circle cx="220" cy="76" r="4" fill="#1e1b4b"/>`; }
};

const BT_RULES = [
  [/xe tải|cảnh sát|tuýt còi/i, 'road'], [/tháng|ngày 28|năm dương/i, 'calendar'], [/marathon|vượt qua|thứ nhì/i, 'runner'],
  [/mary|người con gái|bố của/i, 'family'], [/táo|cừu|chuồng/i, 'apples'], [/tàu điện|khói tàu|máy dệt/i, 'train'],
  [/thuốc|tuổi|đi lên theo thời gian|ngủ ít nhất/i, 'clock'], [/bông gòn|1 kg/i, 'scale'], [/diêm|nến|đèn dầu/i, 'match'],
  [/everest|ngọn núi/i, 'mountain'], [/bèo|mặt hồ/i, 'pond'], [/ốc sên|cột cao/i, 'snail'], [/lấy bớt|cái hố|đào/i, 'hole'],
  [/ngã rẽ|tộc nói/i, 'cross']
];

export function renderBrainTrapArtSvg(q = '', idx = 0) {
  let key = null;
  for (const [re, k] of BT_RULES) if (re.test(q)) { key = k; break; }
  const inner = key ? BT[key]() : BT.brain(idx);
  return svg('0 0 440 150', inner, 'rg-art-svg', 'Minh họa câu đố', 'xMidYMid slice');
}

// ---------- Optical illusions with live proof overlays (440×200) ----------
export const OPTICAL_ILLUSIONS = [
  { id: 'lyer', title: 'Hai Mũi Tên Đồng', q: 'Hai mũi tên bằng đồng — thân của mũi tên nào dài hơn?', opts: ['Hai thân dài bằng nhau', 'Mũi tên trên dài hơn', 'Mũi tên dưới dài hơn'], ans: 0, exp: 'Ảo giác Müller-Lyer: hai đầu mũi tên hướng khác nhau đánh lừa mắt, nhưng thước đo cho thấy hai thân dài đúng bằng nhau.' },
  { id: 'ebb', title: 'Hai Viên Ngọc Hổ Phách', q: 'Viên ngọc hổ phách nào có đường kính lớn hơn?', opts: ['Viên bên trái', 'Hai viên bằng nhau', 'Viên bên phải'], ans: 1, exp: 'Ảo giác Ebbinghaus: viên ngọc quanh toàn cánh hoa nhỏ trông to hơn viên quanh cánh hoa lớn, thực ra đường kính bằng nhau.' },
  { id: 'adel', title: 'Bóng Trụ Cẩm Thạch', q: 'Ô A và ô B trên bàn cờ — ô nào sáng màu hơn?', opts: ['Ô A sáng hơn', 'Ô B sáng hơn', 'Hai ô cùng một màu xám'], ans: 2, exp: 'Ảo giác Adelson: bóng đổ khiến não bù sáng cho ô B. Cầu màu nối cho thấy A và B có cùng mã màu xám.' },
  { id: 'her', title: 'Tia Nắng Cung Điện', q: 'Hai tia nắng vàng nằm ngang cắt các nan tỏa — chúng cong hay thẳng?', opts: ['Cả hai đều thẳng tuyệt đối', 'Cong phình ra ngoài', 'Cong thắt vào trong'], ans: 0, exp: 'Ảo giác Hering: các nan tỏa ra làm mắt thấy cong, nhưng thước laser cho thấy hai tia hoàn toàn thẳng.' },
  { id: 'jas', title: 'Hai Cung Vương Miện', q: 'Hai vòng cung vàng xếp chồng — cung nào dài hơn?', opts: ['Cung phía trên', 'Cung phía dưới', 'Hai cung bằng nhau'], ans: 2, exp: 'Ảo giác Jastrow: cung phía dưới trông dài hơn vì vị trí xếp, nhưng khi chồng khít chúng giống hệt nhau.' },
  { id: 'jade', title: 'Tháp Khối Ngọc 3D', q: 'Tháp ngọc có tất cả bao nhiêu khối (kể cả các khối khuất bên dưới)?', opts: ['8 khối', '10 khối', '12 khối'], ans: 1, exp: 'Cột cao 3 + 2 + 1 + 2 + 1 + 1 = 10 khối. Con số nhỏ trên mỗi cột cho thấy cả khối bị che khuất.' }
];

const JADE_H = [[0, 0, 3], [1, 0, 2], [2, 0, 1], [0, 1, 2], [1, 1, 1], [0, 2, 1]];
function jadeSvg(proof) {
  const dx = 26, dy = 15, H = 30;
  let out = '', badges = '';
  const order = [...JADE_H].sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
  for (const [x, y, h] of order) {
    for (let z = 0; z < h; z++) {
      const cx = 220 + (x - y) * dx, cy = 118 + (x + y) * dy - (z + 1) * H;
      out += `<path d="M${cx} ${cy - dy}L${cx + dx} ${cy}L${cx} ${cy + dy}L${cx - dx} ${cy}z" fill="#6ee7b7" stroke="#064e3b" stroke-width="1.6"/>` +
        `<path d="M${cx - dx} ${cy}L${cx} ${cy + dy}V${cy + dy + H}L${cx - dx} ${cy + H}z" fill="#10b981" stroke="#064e3b" stroke-width="1.6"/>` +
        `<path d="M${cx + dx} ${cy}L${cx} ${cy + dy}V${cy + dy + H}L${cx + dx} ${cy + H}z" fill="#047857" stroke="#064e3b" stroke-width="1.6"/>`;
    }
    if (proof) {
      const cx = 220 + (x - y) * dx, cy = 118 + (x + y) * dy - h * H;
      badges += `<circle cx="${cx}" cy="${cy}" r="10" fill="#fde047" stroke="#92400e" stroke-width="2"/><text x="${cx}" y="${cy + 4}" font-size="12" font-weight="800" fill="#1c1306" text-anchor="middle">${h}</text>`;
    }
  }
  return `<rect width="440" height="200" fill="#0c1a2e"/>` + out + badges + (proof ? `<text x="220" y="192" font-size="14" font-weight="800" fill="#fde68a" text-anchor="middle">3+2+1+2+1+1 = 10 khối</text>` : '');
}

export function renderIllusionSvg(id, proof = false) {
  const P = proof;
  const body = {
    lyer: () => `<rect width="440" height="200" fill="#1a1230"/>` +
      `<path d="M90 64h260" stroke="#fde68a" stroke-width="7" stroke-linecap="round"/><path d="M90 64l22-16M90 64l22 16M350 64l-22-16M350 64l-22 16" stroke="#f59e0b" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M90 140h260" stroke="#fde68a" stroke-width="7" stroke-linecap="round"/><path d="M90 140l-22-16M90 140l-22 16M350 140l22-16M350 140l22 16" stroke="#f59e0b" stroke-width="6" stroke-linecap="round"/>` +
      (P ? `<path d="M90 28v150M350 28v150" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="6 4"/><text x="220" y="104" font-size="13" font-weight="800" fill="#7dd3fc" text-anchor="middle">⟷ bằng nhau</text>` : ''),
    ebb: () => `<rect width="440" height="200" fill="#1c1208"/>` +
      `<g fill="#7c3aed" opacity=".85">${Array.from({ length: 6 }, (_, i) => `<circle cx="${110 + 58 * Math.cos(i * Math.PI / 3)}" cy="100" r="22" transform="translate(0 ${58 * Math.sin(i * Math.PI / 3)})"/>`).join('')}</g><circle cx="110" cy="100" r="24" fill="#fbbf24" stroke="#fde68a" stroke-width="3"/>` +
      `<g fill="#0ea5e9" opacity=".85">${Array.from({ length: 8 }, (_, i) => `<circle cx="${330 + 36 * Math.cos(i * Math.PI / 4)}" cy="${100 + 36 * Math.sin(i * Math.PI / 4)}" r="7"/>`).join('')}</g><circle cx="330" cy="100" r="24" fill="#fbbf24" stroke="#fde68a" stroke-width="3"/>` +
      (P ? `<path d="M80 76h280M80 124h280" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="6 4"/>` : ''),
    adel: () => `<rect width="440" height="200" fill="#10141c"/>` +
      Array.from({ length: 16 }, (_, i) => { const r = Math.floor(i / 4), c = i % 4; return `<rect x="${110 + c * 52}" y="${28 + r * 34}" width="52" height="34" fill="${(r + c) % 2 ? '#d9d9d9' : '#4a4a4a'}"/>`; }).join('') +
      `<path d="M262 20l60 20v100l-60 20z" fill="#000" opacity=".28"/><ellipse cx="292" cy="160" rx="42" ry="12" fill="#000" opacity=".35"/>` +
      `<rect x="214" y="62" width="52" height="34" fill="#7a7a7a"/><rect x="162" y="62" width="52" height="34" fill="#b8b8b8"/><rect x="214" y="96" width="52" height="34" fill="#d9d9d9"/><rect x="266" y="130" width="52" height="34" fill="#7a7a7a" opacity="0"/>` +
      `<text x="188" y="84" font-size="16" font-weight="800" fill="#111" text-anchor="middle">A</text><text x="240" y="118" font-size="16" font-weight="800" fill="#111" text-anchor="middle">B</text>` +
      (P ? `<rect x="188" y="76" width="52" height="30" fill="#7a7a7a"/><rect x="164" y="64" width="48" height="30" fill="#7a7a7a" opacity=".0"/><text x="214" y="96" font-size="11" font-weight="800" fill="#fde047" text-anchor="middle">#7A7A7A = #7A7A7A</text>` : ''),
    her: () => `<rect width="440" height="200" fill="#241408"/>` +
      Array.from({ length: 15 }, (_, i) => `<path d="M220 100L${220 + 300 * Math.cos((i / 14) * Math.PI - Math.PI)} ${100 + 300 * Math.sin((i / 14) * Math.PI - Math.PI)}" stroke="#38bdf8" stroke-width="2.2" opacity=".75"/>`).join('') +
      Array.from({ length: 15 }, (_, i) => `<path d="M220 100L${220 + 300 * Math.cos((i / 14) * Math.PI)} ${100 + 300 * Math.sin((i / 14) * Math.PI)}" stroke="#38bdf8" stroke-width="2.2" opacity=".75"/>`).join('') +
      `<path d="M0 74H440M0 126H440" stroke="#fbbf24" stroke-width="6"/>` +
      (P ? `<path d="M0 74H440M0 126H440" stroke="#fff" stroke-width="1.5" stroke-dasharray="5 4"/><text x="220" y="100" font-size="13" font-weight="800" fill="#fde047" text-anchor="middle">thẳng tuyệt đối</text>` : ''),
    jas: () => `<rect width="440" height="200" fill="#14102b"/>` +
      `<path d="M70 96a150 150 0 0 1 300 0l-40 0a110 110 0 0 0-220 0z" fill="#f59e0b" stroke="#fde68a" stroke-width="2"/>` +
      `<path d="M70 160a150 150 0 0 1 300 0l-40 0a110 110 0 0 0-220 0z" fill="#fbbf24" stroke="#fde68a" stroke-width="2" transform="translate(0 0)"/>` +
      (P ? `<path d="M70 28v132M370 28v132M330 28v132M110 28v132" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 4"/><text x="220" y="190" font-size="12" font-weight="800" fill="#7dd3fc" text-anchor="middle">hai cung chồng khít · bằng nhau</text>` : ''),
    jade: () => jadeSvg(P)
  }[id] || (() => '');
  return svg('0 0 440 200', body(), 'illusion-svg' + (P ? ' proof-active' : ''), 'Ảo giác thị giác');
}

// ---------- Rebus art (92×92) ----------
const REBUS_ICONS = {
  sun: '<circle cx="32" cy="32" r="13" fill="#fbbf24"/><g stroke="#fde68a" stroke-width="3" stroke-linecap="round"><path d="M32 7v7M32 50v7M7 32h7M50 32h7M14 14l5 5M45 45l5 5M50 14l-5 5M19 45l-5 5"/></g>',
  rain: '<path d="M18 36h29a10 10 0 0 0 1-19.9A14 14 0 0 0 21 14a11 11 0 0 0-3 22z" fill="#94a3b8"/><g stroke="#38bdf8" stroke-width="3" stroke-linecap="round"><path d="M22 43l-3 9M33 43l-3 9M44 43l-3 9"/></g>',
  fire: '<path d="M33 8c3 10-7 15-5 25 3-3 6-7 6-12 9 7 12 18 6 28-4 6-13 9-20 5-8-5-9-16-3-24 2 4 5 6 8 6-2-9 2-19 8-28z" fill="#f97316"/><path d="M32 31c2 5-3 9-1 14 2-2 4-4 4-7 4 4 5 10 1 14-3 3-8 3-11 0-3-4-2-10 2-14 2-3 3-5 5-7z" fill="#fde047"/>',
  gold: '<polygon points="10,46 20,24 44,24 54,46" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/><polygon points="20,24 25,32 39,32 44,24" fill="#fef08a" opacity=".6"/><path d="M16 15l3 3M48 15l-3 3M32 10v5" stroke="#fde68a" stroke-width="2.5" stroke-linecap="round"/>',
  fish: '<path d="M12 32c10-12 25-13 35-3l9-8v22l-9-8c-10 10-25 9-35-3z" fill="#fb923c" stroke="#fed7aa" stroke-width="2"/><circle cx="22" cy="29" r="2.5" fill="#0f172a"/>',
  wave: '<path d="M6 30c7-8 14-8 21 0s14 8 21 0 10-6 10-6v24H6V30z" fill="#0284c7"/><path d="M6 38c7-7 14-7 21 0s14 7 21 0 10-5 10-5" fill="none" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/>',
  bolt: '<polygon points="36,6 14,35 30,35 26,58 50,27 34,27" fill="#facc15" stroke="#fef9c3" stroke-width="1.8"/>',
  calc: '<rect x="14" y="8" width="36" height="48" rx="6" fill="#334155" stroke="#94a3b8" stroke-width="2"/><rect x="20" y="14" width="24" height="10" rx="2" fill="#bae6fd"/><g fill="#fde68a"><circle cx="23" cy="33" r="3"/><circle cx="32" cy="33" r="3"/><circle cx="41" cy="33" r="3"/><circle cx="23" cy="44" r="3"/><circle cx="32" cy="44" r="3"/><circle cx="41" cy="44" r="3"/></g>',
  cloud: '<path d="M17 44h31a11 11 0 0 0 1-21.9A15 15 0 0 0 20 19a12 12 0 0 0-3 25z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>',
  house: '<polygon points="32,10 8,30 15,30 15,52 49,52 49,30 56,30" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/><polygon points="32,10 8,30 56,30" fill="#f87171"/><rect x="27" y="36" width="10" height="16" rx="1.5" fill="#475569"/>',
  ice: '<polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#38bdf8" fill-opacity=".35" stroke="#bae6fd" stroke-width="2.5"/><path d="M32 8v48M12 20l40 24M52 20L12 44" stroke="#e0f2fe" stroke-width="1.8"/>',
  stone: '<polygon points="12,48 18,22 35,14 50,25 54,48" fill="#64748b" stroke="#cbd5e1" stroke-width="2"/><polyline points="22,26 34,30 42,46" fill="none" stroke="#94a3b8" stroke-width="2"/>',
  egg: '<path d="M32 10c-11 0-19 16-19 28a19 19 0 0 0 38 0c0-12-8-28-19-28z" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>',
  moon: '<path d="M41 12a21 21 0 1 0 11 35A17 17 0 0 1 41 12z" fill="#fde047" stroke="#fef9c3" stroke-width="1.8"/>',
  honey: '<rect x="18" y="20" width="28" height="32" rx="8" fill="#f59e0b" stroke="#fde68a" stroke-width="2"/><rect x="21" y="13" width="22" height="7" rx="3" fill="#78350f"/><path d="M18 31c7 4 21 4 28 0" fill="none" stroke="#fef08a" stroke-width="2.5"/>',
  brain: '<path d="M31 14a11 11 0 0 0-17 10 11 11 0 0 0 1 19 10 10 0 0 0 16 7V14zm2 0v36a10 10 0 0 0 16-7 11 11 0 0 0 1-19 11 11 0 0 0-17-10z" fill="#c084fc" stroke="#f3e8ff" stroke-width="2"/>',
  chip: '<rect x="18" y="18" width="28" height="28" rx="4" fill="#0284c7" stroke="#7dd3fc" stroke-width="2.2"/><rect x="25" y="25" width="14" height="14" rx="2" fill="#fde68a"/><g stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round"><path d="M24 10v8M32 10v8M40 10v8M24 46v8M32 46v8M40 46v8M10 24h8M10 32h8M10 40h8M46 24h8M46 32h8M46 40h8"/></g>',
  salt: '<path d="M23 20h18l4 30H19l4-30z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/><rect x="24" y="12" width="16" height="8" rx="3" fill="#64748b"/><g fill="#fff"><circle cx="26" cy="56" r="2"/><circle cx="32" cy="58" r="2"/><circle cx="38" cy="55" r="2"/></g>',
  eye: '<path d="M6 32c7-12 16-18 26-18s19 6 26 18c-7 12-16 18-26 18S13 44 6 32z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.2"/><circle cx="32" cy="32" r="9" fill="#0284c7"/><circle cx="32" cy="32" r="4" fill="#0f172a"/><circle cx="35" cy="29" r="2" fill="#fff"/>',
  antler: '<path d="M26 48c-6-10-12-18-14-30m14 18-10-6m10-2-6-9M38 48c6-10 12-18 14-30M38 36l10-6M38 34l6-9" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="32" cy="50" rx="8" ry="6" fill="#b45309"/>',
  duck_rain: '<ellipse cx="30" cy="44" rx="19" ry="12" fill="#fde047" stroke="#ca8a04" stroke-width="2"/><circle cx="46" cy="28" r="10" fill="#fde047" stroke="#ca8a04" stroke-width="2"/><path d="M54 28l9 3-9 4z" fill="#f97316"/><circle cx="48" cy="26" r="2" fill="#111827"/><g stroke="#38bdf8" stroke-width="3" stroke-linecap="round"><path d="M10 14l-3 9M22 8l-3 9M34 6l-3 9"/></g>',
  lute: '<ellipse cx="26" cy="42" rx="17" ry="14" fill="#b45309" stroke="#78350f" stroke-width="2.5"/><circle cx="26" cy="42" r="5" fill="#2a1503"/><path d="M36 32L56 10" stroke="#78350f" stroke-width="6" stroke-linecap="round"/><path d="M14 38l36-22M16 44l36-26" stroke="#fde68a" stroke-width="1.2"/><rect x="50" y="6" width="10" height="8" rx="2" fill="#92400e" transform="rotate(-40 55 10)"/>',
  buffalo: '<path d="M10 28c-4-10 2-14 8-12M54 28c4-10-2-14-8-12" stroke="#d6d3d1" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="38" rx="22" ry="17" fill="#57534e" stroke="#292524" stroke-width="2.5"/><ellipse cx="32" cy="46" rx="11" ry="8" fill="#a8a29e"/><circle cx="24" cy="34" r="2.6" fill="#fff"/><circle cx="40" cy="34" r="2.6" fill="#fff"/><circle cx="25" cy="34" r="1.2" fill="#111"/><circle cx="39" cy="34" r="1.2" fill="#111"/><circle cx="28" cy="46" r="1.6" fill="#1c1917"/><circle cx="36" cy="46" r="1.6" fill="#1c1917"/>',
  rooster_glasses: '<path d="M26 14c-4-8 0-10 3-8 2-6 9-6 10 0 4-3 8 3 4 8z" fill="#dc2626"/><ellipse cx="32" cy="38" rx="18" ry="20" fill="#fb923c" stroke="#9a3412" stroke-width="2.5"/><g fill="#e0f2fe" stroke="#111827" stroke-width="2"><circle cx="25" cy="33" r="6"/><circle cx="39" cy="33" r="6"/></g><path d="M31 33h2" stroke="#111827" stroke-width="2"/><circle cx="25" cy="33" r="2" fill="#111"/><circle cx="39" cy="33" r="2" fill="#111"/><path d="M28 42l4 7 4-7z" fill="#fde047" stroke="#a16207" stroke-width="1.5"/>',
  frog_well: '<ellipse cx="32" cy="46" rx="24" ry="10" fill="#78716c" stroke="#44403c" stroke-width="2.5"/><ellipse cx="32" cy="44" rx="18" ry="7" fill="#0f172a"/><circle cx="24" cy="30" r="8" fill="#4ade80" stroke="#166534" stroke-width="2"/><circle cx="40" cy="30" r="8" fill="#4ade80" stroke="#166534" stroke-width="2"/><ellipse cx="32" cy="38" rx="14" ry="9" fill="#4ade80" stroke="#166534" stroke-width="2"/><circle cx="24" cy="29" r="3" fill="#fff"/><circle cx="40" cy="29" r="3" fill="#fff"/><circle cx="24" cy="29" r="1.4" fill="#111"/><circle cx="40" cy="29" r="1.4" fill="#111"/><path d="M26 40c4 3 8 3 12 0" stroke="#166534" stroke-width="2" fill="none"/>',
  two_hands_fish: '<path d="M6 28c8-9 20-10 28-2l8-6v18l-8-6c-8 8-20 7-28-2z" fill="#fb923c" stroke="#9a3412" stroke-width="2"/><circle cx="14" cy="26" r="2" fill="#111"/><path d="M30 46c8-10 18-10 26-2l6-4v14l-6-4c-8 8-18 8-26-2z" fill="#fbbf24" stroke="#92400e" stroke-width="2"/><circle cx="56" cy="46" r="1.8" fill="#111"/><path d="M10 12c6-6 14-4 16 4M50 8c6 2 10 8 8 14" stroke="#f3c9a0" stroke-width="5" fill="none" stroke-linecap="round"/>',
  horse_flower: '<path d="M20 52c-2-16 2-30 14-38l8 6-4 8c8 4 10 16 4 24z" fill="#92400e" stroke="#451a03" stroke-width="2.5"/><path d="M34 14l-4-8 8 4z" fill="#92400e"/><circle cx="38" cy="26" r="2.2" fill="#fff"/><circle cx="38.6" cy="26" r="1" fill="#111"/><path d="M24 22c-8 2-12 10-10 18" stroke="#451a03" stroke-width="5" fill="none" stroke-linecap="round"/><g transform="translate(46 12)"><circle r="3" fill="#fde047"/><g fill="#f472b6"><circle cx="0" cy="-6" r="3.6"/><circle cx="6" cy="0" r="3.6"/><circle cx="0" cy="6" r="3.6"/><circle cx="-6" cy="0" r="3.6"/></g><circle r="3" fill="#fde047"/></g>',
  cat_mouse: '<path d="M10 22l6-12 8 8zM38 22l-6-12-8 8z" fill="#a8a29e"/><ellipse cx="24" cy="32" rx="16" ry="14" fill="#d6d3d1" stroke="#57534e" stroke-width="2.5"/><circle cx="18" cy="30" r="3" fill="#fde047"/><circle cx="30" cy="30" r="3" fill="#fde047"/><path d="M18 30v0M30 30v0" stroke="#111" stroke-width="2"/><path d="M22 38l2 2 2-2" stroke="#7c2d12" stroke-width="2" fill="none"/><ellipse cx="50" cy="48" rx="9" ry="6" fill="#9ca3af" stroke="#4b5563" stroke-width="2"/><circle cx="57" cy="44" r="4" fill="#9ca3af" stroke="#4b5563" stroke-width="2"/><circle cx="58" cy="44" r="1.2" fill="#111"/><path d="M41 50c-8 4-8 8-14 8" stroke="#f9a8d4" stroke-width="2" fill="none"/>',
  bamboo_shoot: '<path d="M32 56V30" stroke="#65a30d" stroke-width="2"/><path d="M24 56c-2-18 2-36 8-44 6 8 10 26 8 44z" fill="#a3e635" stroke="#4d7c0f" stroke-width="2.5"/><g stroke="#4d7c0f" stroke-width="2"><path d="M26 42c4 3 8 3 12 0M27 30c3 3 7 3 10 0"/></g><path d="M12 56h40" stroke="#78350f" stroke-width="5" stroke-linecap="round"/><g stroke="#65a30d" stroke-width="3" stroke-linecap="round"><path d="M48 54c4-10 4-18 4-24M56 54c0-8-2-14-6-18"/></g>'
};

const REBUS_BG = { sun: ['#fde68a', '#f59e0b'], rain: ['#64748b', '#1e293b'], fire: ['#7f1d1d', '#1c0a0a'], gold: ['#78350f', '#1c1306'], fish: ['#0e7490', '#082f49'], wave: ['#0369a1', '#082f49'], default: ['#334155', '#0b1220'] };

export function renderRebusSceneSvg(key) {
  const icon = REBUS_ICONS[key] || REBUS_ICONS.sun;
  const [c1, c2] = REBUS_BG[key] || REBUS_BG.default;
  const rid = uid('gaRb');
  return svg('0 0 92 92',
    `<defs><radialGradient id="${rid}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${c1}" stop-opacity=".55"/><stop offset="1" stop-color="${c2}" stop-opacity=".9"/></radialGradient></defs>` +
    `<rect width="92" height="92" rx="14" fill="url(#${rid})"/><ellipse cx="46" cy="80" rx="26" ry="5" fill="#000" opacity=".35"/><g transform="translate(6 4) scale(1.24)">${icon}</g>`,
    'rebus-scene-svg', key);
}
export const REBUS_KEYS = Object.keys(REBUS_ICONS);

// ---------- Spot-the-difference twin paintings (320×210) ----------
export const SPOT_DIFF_PUZZLES = [
  { title: 'Đêm Phố Cổ Hội An', diffs: [{ x: 255, y: 42, name: 'Mặt trăng' }, { x: 78, y: 74, name: 'Đèn lồng giữa' }, { x: 229, y: 142, name: 'Lá cờ thuyền' }] },
  { title: 'Bàn Cà Phê Sáng Sài Gòn', diffs: [{ x: 108, y: 88, name: 'Khói cà phê' }, { x: 244, y: 52, name: 'Kim đồng hồ' }, { x: 266, y: 104, name: 'Bông hoa' }] },
  { title: 'Góc Làm Việc Đêm Khuya', diffs: [{ x: 70, y: 92, name: 'Ánh đèn bàn' }, { x: 274, y: 147, name: 'Đuôi mèo' }, { x: 163, y: 142, name: 'Bìa sách' }] },
  { title: 'Vịnh Hạ Long Hoàng Hôn', diffs: [{ x: 250, y: 60, name: 'Mặt trời' }, { x: 124, y: 58, name: 'Đàn chim' }, { x: 170, y: 138, name: 'Cánh buồm' }] },
  { title: 'Tiệm Sách Gác Mái', diffs: [{ x: 58, y: 58, name: 'Ngôi sao' }, { x: 173, y: 113, name: 'Gáy sách' }, { x: 261, y: 104, name: 'Ngọn nến' }] },
  { title: 'Chợ Nổi Sáng Miền Tây', diffs: [{ x: 88, y: 66, name: 'Trái treo cây bẹo' }, { x: 162, y: 118, name: 'Nón lá chèo ghe' }, { x: 258, y: 174, name: 'Bông sen trên sông' }] }
];

function spotScene(i, d) {
  const sw = (a, b) => (d ? b : a);
  switch (i % SPOT_DIFF_PUZZLES.length) {
    case 0: return bg('#14123a', '#2a1b3f', 320, 210, 'spA') + stars(10, 320, 100) +
      (d ? '<path d="M262 24a18 18 0 1 0 6 32 14 14 0 0 1-6-32z" fill="#fde68a"/>' : '<circle cx="255" cy="42" r="17" fill="#fde68a"/>') +
      `<rect y="140" width="320" height="70" fill="#0e3a52"/><path d="M0 150c40-8 80 8 120 0s80-8 120 0 60 8 80 0" stroke="#38bdf8" stroke-width="2" fill="none" opacity=".6"/>` +
      `<rect x="24" y="60" width="120" height="82" fill="#7c2d12"/><path d="M14 64l70-30 70 30z" fill="#3f1d0d"/><rect x="40" y="86" width="22" height="30" fill="#fde68a"/><rect x="108" y="86" width="22" height="30" fill="#fde68a"/>` +
      `<g><path d="M78 56v10" stroke="#a16207" stroke-width="2"/><ellipse cx="78" cy="74" rx="11" ry="13" fill="${sw('#ef4444', '#22c55e')}"/><ellipse cx="124" cy="68" rx="9" ry="11" fill="#ef4444"/><ellipse cx="38" cy="72" rx="9" ry="11" fill="#fbbf24"/></g>` +
      `<path d="M190 168h60l-8 14h-44z" fill="#92400e"/><path d="M220 168V132" stroke="#e5e7eb" stroke-width="3"/><path d="M220 134h${sw(22, 12)}v${sw(14, 20)}h-${sw(22, 12)}z" fill="${sw('#ef4444', '#2563eb')}"/>`;
    case 1: return bg('#f6e6c8', '#d9b98a', 320, 210, 'spB') +
      `<rect x="214" y="22" width="60" height="60" rx="30" fill="#fff" stroke="#7c4a24" stroke-width="5"/><path d="M244 52v-20M244 52l${sw('14 10', '-14 8')}" stroke="#1c1306" stroke-width="4" stroke-linecap="round"/>` +
      `<rect x="0" y="130" width="320" height="80" fill="#7c4a24"/><rect y="130" width="320" height="6" fill="#a9703a"/>` +
      `<path d="M80 108h56l-6 30h-44z" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/><path d="M136 114c12 0 12 16 0 16" fill="none" stroke="#94a3b8" stroke-width="3"/><ellipse cx="108" cy="108" rx="28" ry="6" fill="#78350f"/>` +
      (d ? '' : '<g stroke="#9ca3af" stroke-width="3" fill="none" stroke-linecap="round"><path d="M98 98c-6-8 6-10 0-20M116 98c-6-8 6-10 0-20"/></g>') +
      `<path d="M258 140l8-34 8 34z" fill="#166534"/><path d="M250 118l16-8M284 120l-16-10" stroke="#16a34a" stroke-width="4"/><circle cx="266" cy="104" r="9" fill="${sw('#f472b6', '#facc15')}"/>`;
    case 2: return bg('#0f172a', '#1e1b4b', 320, 210, 'spC') +
      `<rect x="0" y="130" width="320" height="80" fill="#3b2616"/><circle cx="70" cy="92" r="34" fill="${sw('#fbbf24', '#38bdf8')}" opacity=".22"/><path d="M52 130l18-44 18 44z" fill="#475569"/><path d="M60 86a14 14 0 0 1 20 0l-4 8h-12z" fill="${sw('#fde68a', '#bae6fd')}"/>` +
      `<rect x="130" y="134" width="66" height="16" rx="3" fill="${sw('#7f1d1d', '#1d4ed8')}"/><rect x="136" y="124" width="54" height="12" rx="3" fill="#166534"/>` +
      `<ellipse cx="236" cy="150" rx="28" ry="18" fill="#f59e0b"/><circle cx="222" cy="136" r="12" fill="#f59e0b"/><path d="M214 128l-2-10 8 6zM230 126l4-10 4 10z" fill="#f59e0b"/><path d="M262 148c${sw('16 -4 18 -16', '12 6 20 14')}" stroke="#f59e0b" stroke-width="8" fill="none" stroke-linecap="round"/>` +
      `<g fill="#fff" opacity=".7"><circle cx="190" cy="40" r="2"/><circle cx="270" cy="30" r="2.5"/><circle cx="120" cy="24" r="1.8"/></g>`;
    case 3: return bg('#fb923c', '#7c2d12', 320, 210, 'spD') +
      `<circle cx="250" cy="60" r="${sw(22, 30)}" fill="#fde047" opacity=".95"/>` +
      `<rect y="120" width="320" height="90" fill="#1d4ed8"/><path d="M0 130c40-8 80 8 120 0s80-8 120 0 60 8 80 0" stroke="#93c5fd" stroke-width="2.5" fill="none"/>` +
      `<path d="M40 130l30-58 30 58zM150 130l24-44 24 44zM230 130l20-30 24 30z" fill="#14532d" opacity=".9"/>` +
      `<g stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"><path d="M96 54q8-8 16 0q8-8 16 0"/>${d ? '' : '<path d="M120 62q6-6 12 0q6-6 12 0"/>'}</g>` +
      `<path d="M120 164h74l-10 14h-54z" fill="#78350f"/><path d="M156 164V112" stroke="#e5e7eb" stroke-width="3"/><path d="M156 114l${sw('32 40', '30 40')}h-${sw('32', '30')}z" fill="${sw('#fef3c7', '#f472b6')}" opacity=".95"/>`;
    case 4: return bg('#2b1d12', '#0f0a06', 320, 210, 'spE') +
      `<g fill="#fde68a" opacity=".8"><circle cx="40" cy="30" r="1.8"/><circle cx="90" cy="46" r="1.4"/><circle cx="130" cy="24" r="1.8"/></g>` +
      (d ? '<path d="M58 44l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z" fill="#fde047"/>' : '<circle cx="58" cy="58" r="10" fill="#fde047"/>') +
      `<rect x="30" y="80" width="260" height="14" fill="#7c4a24"/><rect x="30" y="130" width="260" height="14" fill="#7c4a24"/>` +
      `<g>${[0, 1, 2, 3, 4, 5].map(k => `<rect x="${40 + k * 22}" y="${96 + (k % 2) * 3}" width="18" height="${34 - (k % 2) * 3}" fill="${['#dc2626', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#0891b2'][k]}"/>`).join('')}</g>` +
      `<rect x="164" y="96" width="18" height="34" fill="${sw('#16a34a', '#f472b6')}"/>` +
      `<rect x="250" y="120" width="22" height="26" fill="#f5e6c4"/><path d="M261 92${d ? 'c8 8 6 16 0 18c-6-2-8-10 0-18z' : 'c0 0-2 8 0 14c2-6 0-14 0-14z'}" fill="#fb923c"/>`;
    default: return bg('#fed7aa', '#7dd3fc', 320, 210, 'spF') +
      `<circle cx="272" cy="42" r="18" fill="#fef08a"/><rect y="124" width="320" height="86" fill="#0e7490"/><path d="M0 142c44-8 88 8 132 0s88-8 188 0" stroke="#bae6fd" stroke-width="2.5" fill="none"/>` +
      `<path d="M34 152h112l-16 18H50z" fill="#78350f"/><path d="M88 152V52" stroke="#92400e" stroke-width="3.5"/>` +
      (d ? '<circle cx="88" cy="66" r="11" fill="#16a34a" stroke="#14532d" stroke-width="2"/>' : '<ellipse cx="88" cy="66" rx="9" ry="12" fill="#f59e0b" stroke="#92400e" stroke-width="2"/>') +
      `<circle cx="162" cy="126" r="8" fill="#f3c9a0"/><path d="M150 152c2-14 22-14 24 0z" fill="${sw('#dc2626', '#2563eb')}"/><path d="M144 122l18-14 18 14z" fill="${sw('#fde68a', '#fb923c')}" stroke="#92400e" stroke-width="1.6"/>` +
      `<path d="M128 152h84l-14 16h-56z" fill="#92400e"/>` +
      (d ? '' : '<g transform="translate(258 174)"><ellipse rx="14" ry="5" fill="#22c55e"/><circle cy="-3" r="6" fill="#fbcfe8"/><circle cy="-3" r="2.5" fill="#fde047"/></g>');
  }
}

export function renderSpotDiffPairSvg(puzzleIdx, isRight, found = new Set(), hint = -1, missAt = null) {
  const idx = puzzleIdx % SPOT_DIFF_PUZZLES.length;
  const pz = SPOT_DIFF_PUZZLES[idx];
  const rings = pz.diffs.map((df, i) => {
    const f = found.has(i);
    return (f ? `<circle cx="${df.x}" cy="${df.y}" r="24" fill="rgba(253,224,71,.16)" stroke="#fde047" stroke-width="3.5" class="spot-found-ring"/>` : '') +
      (!f && hint === i ? `<circle cx="${df.x}" cy="${df.y}" r="30" fill="none" stroke="#38bdf8" stroke-width="3" class="spot-hint-halo"/>` : '') +
      `<circle data-spot-diff="${i}" cx="${df.x}" cy="${df.y}" r="28" fill="transparent" style="cursor:pointer"/>`;
  }).join('');
  const miss = missAt && Boolean(missAt.right) === Boolean(isRight)
    ? `<g class="spot-miss-mark"><circle cx="${missAt.x}" cy="${missAt.y}" r="13" fill="rgba(244,63,94,.16)" stroke="#fb7185" stroke-width="2.6"/><path d="M${missAt.x - 6} ${missAt.y - 6}l12 12M${missAt.x + 6} ${missAt.y - 6}l-12 12" stroke="#fda4af" stroke-width="2.6" stroke-linecap="round"/></g>`
    : '';
  return svg('0 0 320 210', spotScene(idx, isRight) + rings + miss, 'spot-svg', isRight ? 'Tranh dị bản' : 'Tranh gốc');
}

// ---------- Gemstones & talismans ----------
export const GEMSTONES = [
  { name: 'Ruby Đỏ', c1: '#fecdd3', c2: '#e11d48', c3: '#4c0519' }, { name: 'Lục Bảo', c1: '#bbf7d0', c2: '#10b981', c3: '#064e3b' },
  { name: 'Lam Ngọc', c1: '#bae6fd', c2: '#2563eb', c3: '#1e3a8a' }, { name: 'Hoàng Ngọc', c1: '#fef9c3', c2: '#eab308', c3: '#713f12' },
  { name: 'Tử Tinh', c1: '#e9d5ff', c2: '#9333ea', c3: '#3b0764' }, { name: 'Ngọc Trai', c1: '#ffffff', c2: '#cbd5e1', c3: '#64748b' }
];
export function renderGemstoneSvg(idx = 0, cls = 'gem-svg') {
  const k = ((idx % 6) + 6) % 6;
  const g = GEMSTONES[k];
  const gid = uid('gaGm');
  return svg('0 0 48 48',
    `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g.c1}"/><stop offset=".55" stop-color="${g.c2}"/><stop offset="1" stop-color="${g.c3}"/></linearGradient></defs>` +
    (k === 5 ? `<circle cx="24" cy="24" r="15" fill="url(#${gid})" stroke="#94a3b8" stroke-width="1.5"/><ellipse cx="19" cy="18" rx="5" ry="3.4" fill="#fff" opacity=".85"/>`
      : `<polygon points="24,5 40,16 34,40 14,40 8,16" fill="url(#${gid})" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/><path d="M8 16h32M24 5l-8 11 8 24 8-24-8-11M14 40l10-24 10 24" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1"/><polygon points="24,5 16,16 32,16" fill="#fff" opacity=".35"/>`),
    cls, g.name);
}

export const TALISMANS = ['☉', '☽', '⚝', '❖', '✦', '❂', '⚜', '☥', '🜂', '🜄', '🜁', '🜃'];
export function renderTalismanSvg(idx = 0, cls = 'talisman-svg') {
  const i = ((idx % 12) + 12) % 12;
  const hue = [48, 210, 280, 160, 330, 24, 190, 100, 12, 230, 300, 70][i];
  const sh = i % 4;
  const shape = sh === 0 ? '<polygon points="24,5 41,15 41,33 24,43 7,33 7,15"/>' : sh === 1 ? '<circle cx="24" cy="24" r="17"/>' : sh === 2 ? '<polygon points="24,4 44,24 24,44 4,24"/>' : '<rect x="8" y="8" width="32" height="32" rx="7"/>';
  const glyph = [
    '<circle cx="24" cy="24" r="6"/><path d="M24 12v5M24 31v5M12 24h5M31 24h5"/>', '<path d="M30 14a11 11 0 1 0 0 20 8 8 0 0 1 0-20z"/>', '<path d="M24 12l3 9 9 .5-7 6 2.5 9L24 31l-7.5 5.5 2.5-9-7-6 9-.5z"/>', '<path d="M24 12l8 12-8 12-8-12z"/>',
    '<path d="M24 11v26M13 24h22"/>', '<circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="3"/>', '<path d="M16 34c0-12 8-12 8-22 0 10 8 10 8 22z"/>', '<path d="M24 13v22M17 20h14M20 35h8"/>',
    '<path d="M24 12l10 18H14z"/>', '<path d="M14 30c4-12 16-12 20 0"/>', '<path d="M14 20c6-6 14-6 20 0M16 28c5-4 11-4 16 0"/>', '<path d="M14 34l10-20 10 20z"/>'
  ][i];
  return svg('0 0 48 48',
    `<g fill="hsl(${hue} 70% 22%)" stroke="hsl(${hue} 85% 68%)" stroke-width="2.2">${shape}</g><g fill="none" stroke="hsl(${hue} 95% 82%)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${glyph}</g><circle cx="24" cy="24" r="21" fill="none" stroke="hsl(${hue} 90% 70%)" stroke-opacity=".28"/>`,
    cls, 'Bùa ký hiệu');
}

// ---------- Trivia banners (460×155) & World Wonders (460×185) ----------
const TB = {
  bridge: () => bg('#1e1b4b', '#0b1020', 460, 155, 'tbBr') + stars(18, 460, 155) + `<rect y="118" width="460" height="37" fill="#0c2a44"/><path d="M40 118c40-86 120-86 190-50 70-36 150-36 190 50" fill="none" stroke="#f59e0b" stroke-width="8" stroke-linecap="round"/><path d="M380 70c14-4 28-12 36-8-4 8-14 12-26 16z" fill="#f59e0b"/><path d="M416 62c8-10 6-22 14-28 0 12 6 20 2 32z" fill="#ef4444"/><g fill="#fb923c" opacity=".9"><path d="M430 36c10-8 6-20 14-26-2 14 4 18-2 30z"/></g><path d="M0 118h460" stroke="#fde68a" stroke-width="3"/><path d="M60 124l8 22M120 124l6 22M200 124l6 22M300 124l8 22M380 124l6 22" stroke="#38bdf8" stroke-width="3" opacity=".6"/>`,
  gate: () => bg('#7dd3fc', '#fde68a', 460, 155, 'tbGt') + `<path d="M0 120l60-70 50 50 70-80 90 100 80-60 110 80v35H0z" fill="#4b6b4a"/><path d="M0 130l80-40 70 40 90-60 110 70 110-40v55H0z" fill="#355a3a"/><rect x="170" y="82" width="120" height="58" fill="#a16207"/><path d="M160 86l70-36 70 36z" fill="#7f1d1d"/><rect x="212" y="102" width="36" height="38" rx="18" fill="#1c0f06"/>`,
  puppet: () => bg('#7f1d1d', '#2b0a0a', 460, 155, 'tbPp') + `<rect x="60" y="30" width="340" height="22" rx="4" fill="#d4af37"/><rect y="96" width="460" height="59" fill="#0e7490"/><path d="M0 108c40-8 80 8 120 0s80-8 120 0 80 8 120 0 70-8 100 0" stroke="#bae6fd" stroke-width="3" fill="none"/><g><circle cx="190" cy="82" r="14" fill="#f3c9a0"/><path d="M178 70c4-10 20-10 24 0z" fill="#111827"/><path d="M174 96h32l-4 30h-24z" fill="#dc2626"/><path d="M190 96v-30" stroke="#92400e" stroke-width="3"/></g><g><circle cx="270" cy="84" r="12" fill="#fde68a"/><path d="M258 98h24l-3 28h-18z" fill="#2563eb"/></g>`,
  scroll: () => bg('#3b2a1a', '#150d06', 460, 155, 'tbSc') + `<rect x="80" y="26" width="300" height="104" rx="6" fill="#f5e6c4"/><rect x="68" y="20" width="14" height="116" rx="7" fill="#92400e"/><rect x="378" y="20" width="14" height="116" rx="7" fill="#92400e"/><g stroke="#7c2d12" stroke-width="3" stroke-linecap="round" fill="none"><path d="M110 56c20-10 30 10 50 0s30 10 50 0 30-10 50 0 30 10 50 0M110 82c20-10 30 10 50 0s30 10 50 0 30-10 50 0 30 10 50 0M110 108c20-10 30 10 50 0s30 10 50 0"/></g><circle cx="350" cy="106" r="9" fill="#dc2626" opacity=".85"/>`,
  venus: () => bg('#1e1b4b', '#050414', 460, 155, 'tbVn') + stars(24, 460, 155) + `<circle cx="230" cy="78" r="46" fill="#fbbf24"/><circle cx="214" cy="64" r="12" fill="#f59e0b" opacity=".6"/><path d="M130 118a110 110 0 0 1 200-60" fill="none" stroke="#fde68a" stroke-width="3" stroke-dasharray="6 5"/><path d="M330 58l-12-2 6 10" fill="#fde68a"/><circle cx="390" cy="46" r="14" fill="#38bdf8"/>`,
  light: () => bg('#0b1220', '#020617', 460, 155, 'tbLi') + stars(10, 460, 155) + `<circle cx="60" cy="78" r="34" fill="#fde047"/><g stroke="#fde68a" stroke-width="3" stroke-linecap="round"><path d="M60 30v10M60 116v10M12 78h10M98 78h10M26 44l7 7M94 112l7 7M94 44l-7 7M26 112l7 7"/></g><path d="M100 78H390" stroke="#fde047" stroke-width="6" stroke-linecap="round" opacity=".55" stroke-dasharray="14 8"/><circle cx="410" cy="78" r="26" fill="#38bdf8"/><path d="M394 70c10-6 20-4 24 6-8 4-18 4-24-6z" fill="#22c55e"/>`,
  metal: () => bg('#334155', '#0f172a', 460, 155, 'tbMt') + `<g fill="#cbd5e1" stroke="#fff" stroke-width="2">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${110 + i * 48}" cy="${60 + (i % 2) * 32}" r="14"/>`).join('')}</g><g stroke="#38bdf8" stroke-width="4" opacity=".8"><path d="M110 60l48 32 48-32 48 32 48-32 48 32"/></g><path d="M80 130h300" stroke="#fde047" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 10"/>`,
  brain: () => BT.brain(0).replace(/440/g, '460').replace(/150/g, '155'),
  stack: () => bg('#0f172a', '#020617', 460, 155, 'tbSk') + `<g>${[0, 1, 2, 3].map(i => `<rect x="170" y="${112 - i * 28}" width="120" height="24" rx="5" fill="${['#38bdf8', '#34d399', '#fbbf24', '#f472b6'][i]}" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>`).join('')}</g><path d="M230 8v34M218 30l12 14 12-14" stroke="#fde68a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M320 120v-90M308 42l12-14 12 14" stroke="#fb7185" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  net: () => bg('#1e1b4b', '#0a0820', 460, 155, 'tbNt') + `<g stroke="#a78bfa" stroke-width="1.8" opacity=".7">${[0, 1, 2].flatMap(a => [0, 1, 2].flatMap(b => [`<path d="M${90 + a * 0} ${40 + a * 38}L${230} ${30 + b * 42}"/>`, `<path d="M230 ${30 + b * 42}L${370} ${40 + a * 38}"/>`])).join('')}</g><g>${[0, 1, 2].map(i => `<circle cx="90" cy="${40 + i * 38}" r="11" fill="#38bdf8"/><circle cx="230" cy="${30 + i * 42}" r="13" fill="#fbbf24"/><circle cx="370" cy="${40 + i * 38}" r="11" fill="#f472b6"/>`).join('')}</g>`,
  tree: () => bg('#052e16', '#022c22', 460, 155, 'tbTr') + `<g stroke="#86efac" stroke-width="3"><path d="M230 26L130 74M230 26L330 74M130 74L80 124M130 74L180 124M330 74L280 124M330 74L380 124"/></g><g fill="#bbf7d0" stroke="#14532d" stroke-width="2"><circle cx="230" cy="26" r="14"/><circle cx="130" cy="74" r="13"/><circle cx="330" cy="74" r="13"/><circle cx="80" cy="124" r="12"/><circle cx="180" cy="124" r="12"/><circle cx="280" cy="124" r="12"/><circle cx="380" cy="124" r="12" fill="#fde047"/></g>`,
  shield: () => bg('#0c4a6e', '#082f49', 460, 155, 'tbSh') + `<path d="M230 14l64 22v42c0 34-26 56-64 70-38-14-64-36-64-70V36z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="4"/><rect x="204" y="68" width="52" height="40" rx="6" fill="#0f172a"/><path d="M214 68v-10a16 16 0 0 1 32 0v10" fill="none" stroke="#fde047" stroke-width="5"/><circle cx="230" cy="88" r="5" fill="#fde047"/>`,
  canal: () => bg('#fde68a', '#f59e0b', 460, 155, 'tbCn') + `<rect y="90" width="460" height="65" fill="#d9a441"/><path d="M0 120c60-30 140 10 230-6s170-20 230 6v35H0z" fill="#0ea5e9"/><path d="M120 120l40-24h100l30 24z" fill="#1e293b"/><rect x="150" y="82" width="20" height="14" fill="#ef4444"/><rect x="172" y="82" width="20" height="14" fill="#3b82f6"/><rect x="194" y="82" width="20" height="14" fill="#fbbf24"/>`,
  dome: () => bg('#7dd3fc', '#fef3c7', 460, 155, 'tbDm') + `<rect x="140" y="104" width="180" height="42" fill="#e7d9bd"/><path d="M170 104a60 60 0 0 1 120 0z" fill="#d6c7a8" stroke="#a8946a" stroke-width="3"/><rect x="226" y="30" width="8" height="18" fill="#b8924a"/><path d="M230 8v22M221 17h18" stroke="#b8924a" stroke-width="3"/><g fill="#a8946a">${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${152 + i * 28}" y="108" width="8" height="38"/>`).join('')}</g>`,
  spiral: () => bg('#3b0764', '#1e1b4b', 460, 155, 'tbSp') + `<path d="M230 78a8 8 0 1 1 8 8 16 16 0 1 1-16-16 26 26 0 1 1 26 26 42 42 0 1 1-42-42 68 68 0 1 1 68 68" fill="none" stroke="#fde047" stroke-width="5" stroke-linecap="round"/><g fill="#fbbf24" opacity=".8" font-size="14" font-weight="800"><text x="350" y="38">1 1 2 3 5 8</text></g>`,
  tri: () => bg('#0f172a', '#1e293b', 460, 155, 'tbTri') + `<path d="M130 124V44l200 80z" fill="rgba(56,189,248,.18)" stroke="#38bdf8" stroke-width="4"/><path d="M130 124h200" stroke="#fde047" stroke-width="4"/><path d="M130 44v80" stroke="#34d399" stroke-width="4"/><path d="M130 112h12v12" stroke="#fff" stroke-width="2" fill="none"/><g font-size="15" font-weight="800"><text x="118" y="88" fill="#34d399" text-anchor="end">6</text><text x="230" y="142" fill="#fde047" text-anchor="middle">8</text><text x="238" y="74" fill="#38bdf8">?</text></g>`,
  dice: () => bg('#14532d', '#052e16', 460, 155, 'tbDc') + `<g>${[[150, 44, 3], [280, 62, 4]].map(([x, y, n]) => `<g transform="rotate(${n * 5} ${x + 30} ${y + 30})"><rect x="${x}" y="${y}" width="60" height="60" rx="12" fill="#fff" stroke="#94a3b8" stroke-width="2"/>${(n === 3 ? [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]] : [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]]).map(([a, b]) => `<circle cx="${x + a * 60}" cy="${y + b * 60}" r="6" fill="#dc2626"/>`).join('')}</g>`).join('')}</g><text x="228" y="140" font-size="22" font-weight="800" fill="#fde68a" text-anchor="middle">3 + 4 = 7</text>`,
  godel: () => bg('#1c1917', '#0c0a09', 460, 155, 'tbGd') + stars(8, 460, 155) + `<rect x="130" y="24" width="200" height="108" rx="6" fill="#f5e6c4"/><g stroke="#7c2d12" stroke-width="3" stroke-linecap="round" fill="none"><path d="M156 52h120M156 74h140M156 96h90"/></g><path d="M300 118c20-20 8-40-14-34" fill="none" stroke="#dc2626" stroke-width="4"/><text x="300" y="60" font-size="34" font-weight="800" fill="#7c2d12">∞</text>`,
  dflt: (c = 0) => { const p = [['#1e3a8a', '#38bdf8'], ['#065f46', '#34d399'], ['#7c2d12', '#fbbf24'], ['#581c87', '#e879f9'], ['#164e63', '#22d3ee']][c % 5]; return bg(p[0], '#050816', 460, 155, 'tbDf' + (c % 5)) + stars(16, 460, 155) + `<circle cx="230" cy="78" r="46" fill="${p[1]}" opacity=".2"/><circle cx="230" cy="78" r="30" fill="none" stroke="${p[1]}" stroke-width="4"/><circle cx="230" cy="78" r="8" fill="${p[1]}"/><path d="M120 78h60M280 78h60M230 24v30M230 102v30" stroke="${p[1]}" stroke-width="3" stroke-linecap="round"/>`; }
};

const TB_RULES = [
  [/cầu rồng|sông hàn|đà nẵng/i, 'bridge'], [/hoa lư|đinh|tiền lê/i, 'gate'], [/rối nước|chú tễu/i, 'puppet'], [/truyện kiều|nguyễn du|lục bát/i, 'scroll'],
  [/sao kim|venus|ngược chiều/i, 'venus'], [/ánh sáng|mặt trời|8 phút/i, 'light'], [/dẫn điện|kim loại/i, 'metal'], [/bộ não|nơ-ron/i, 'brain'],
  [/lifo|ngăn xếp|stack/i, 'stack'], [/transformer|mạng nơ-ron|llm/i, 'net'], [/binary|nhị phân/i, 'tree'], [/https|tls|mã hóa/i, 'shield'],
  [/suez|kênh đào/i, 'canal'], [/vatican|nhỏ nhất thế giới/i, 'dome'], [/fibonacci/i, 'spiral'], [/pythagore|tam giác vuông|cạnh huyền/i, 'tri'],
  [/xúc xắc|xác suất/i, 'dice'], [/gödel|bất toàn/i, 'godel']
];

export function renderTriviaBannerSvg(q = {}) {
  const text = (q.q || '') + ' ' + (q.exp || '');
  let key = null;
  for (const [re, k] of TB_RULES) if (re.test(text)) { key = k; break; }
  const catIdx = ['tech', 'science', 'history', 'culture', 'logic', 'boss'].indexOf(q.cat);
  const inner = key ? TB[key]() : TB.dflt(Math.max(0, catIdx));
  return svg('0 0 460 155', inner, 'rg-art-svg', 'Minh họa câu hỏi', 'xMidYMid slice');
}

const WB = (c1, c2, id, inner) => bg(c1, c2, 460, 185, id) + inner;
const WONDER_ART = {
  turtle: () => WB('#7dd3fc', '#bae6fd', 'wTu', `<rect y="120" width="460" height="65" fill="#14b8a6"/><path d="M0 130c60-10 120 10 200 0s140-10 260 0" stroke="#99f6e4" stroke-width="3" fill="none"/><ellipse cx="230" cy="140" rx="70" ry="14" fill="#4d7c0f"/><rect x="200" y="62" width="60" height="78" fill="#d6c7a8"/><rect x="206" y="40" width="48" height="26" fill="#cbb994"/><path d="M200 62l30-16 30 16zM206 40l24-14 24 14z" fill="#7c4a24"/><rect x="224" y="82" width="12" height="20" fill="#7c4a24"/><path d="M90 150c8-20 24-20 32 0" stroke="#166534" stroke-width="5" fill="none"/>`),
  halong: () => WB('#fb923c', '#7dd3fc', 'wHa', `<circle cx="340" cy="52" r="22" fill="#fde047"/><rect y="118" width="460" height="67" fill="#0e7490"/>${[[60, 80, 50], [150, 60, 62], [250, 86, 48], [360, 70, 56]].map(([x, h, w]) => `<path d="M${x - w / 2} 124l${w * 0.18} -${h}q${w * 0.3} -10 ${w * 0.5} 0l${w * 0.32} ${h}z" fill="#334155"/><path d="M${x - w / 2 + 6} 124l${w * 0.12} -${h - 10}" stroke="#4ade80" stroke-width="4" opacity=".6"/>`).join('')}<path d="M0 140c80-8 140 8 220 0s160-8 240 0" stroke="#bae6fd" stroke-width="3" fill="none"/><path d="M170 156h46l-6 10h-34z" fill="#7f1d1d"/><path d="M193 156V130l22 26z" fill="#fef3c7"/>`),
  onepillar: () => WB('#e0f2fe', '#fef3c7', 'wOn', `<rect y="124" width="460" height="61" fill="#0d9488"/><g fill="#f9a8d4">${[0, 1, 2, 3, 4].map(i => `<circle cx="${70 + i * 80}" cy="${142 + (i % 2) * 12}" r="9"/>`).join('')}</g><g fill="#22c55e">${[0, 1, 2, 3, 4].map(i => `<ellipse cx="${100 + i * 80}" cy="150" rx="22" ry="6" opacity=".8"/>`).join('')}</g><rect x="218" y="96" width="24" height="44" fill="#78350f"/><rect x="190" y="70" width="80" height="30" fill="#b91c1c"/><path d="M178 72l52-30 52 30z" fill="#7f1d1d"/><path d="M178 72q-8 4-12 12M282 72q8 4 12 12" stroke="#7f1d1d" stroke-width="5" fill="none"/>`),
  dragon: () => TB.bridge().replace(/460/g, '460').replace(/155/g, '185') + '',
  terraces: () => WB('#fde68a', '#86efac', 'wTe', `${[0, 1, 2, 3, 4, 5].map(i => `<path d="M0 ${58 + i * 22}c80-${14 + i * 2} 160 ${10} 240 -2s160-10 220 0v${40 - i * 2}H0z" fill="${['#a3e635', '#84cc16', '#65a30d', '#4d7c0f', '#3f6212', '#365314'][i]}"/><path d="M0 ${60 + i * 22}c80-14 160 8 240-2s160-8 220 0" stroke="#fde68a" stroke-width="3" fill="none" opacity=".7"/>`).join('')}<circle cx="380" cy="34" r="20" fill="#fff7ed"/>`),
  gate: () => WB('#fcd34d', '#fb923c', 'wNg', `<rect y="136" width="460" height="49" fill="#a16207"/><rect x="100" y="86" width="260" height="56" fill="#b91c1c"/><rect x="132" y="60" width="196" height="30" fill="#dc2626"/><path d="M92 90l138-50 138 50z" fill="#facc15" stroke="#a16207" stroke-width="3"/><path d="M124 62l106-34 106 34z" fill="#facc15" stroke="#a16207" stroke-width="3"/><g fill="#1c0f06">${[0, 1, 2].map(i => `<rect x="${152 + i * 56}" y="102" width="34" height="40" rx="17"/>`).join('')}</g>`),
  eiffel: () => WB('#7dd3fc', '#fde68a', 'wEi', `<rect y="150" width="460" height="35" fill="#4d7c0f"/><path d="M230 12L200 150h60z" fill="#78350f" stroke="#451a03" stroke-width="3"/><path d="M230 12L214 80h32zM206 112h48M214 80h32" stroke="#d6c7a8" stroke-width="3" fill="none"/><path d="M204 150c10-30 42-30 52 0" fill="#7dd3fc"/><path d="M196 112h68" stroke="#451a03" stroke-width="4"/>`),
  pyramid: () => WB('#fde68a', '#f59e0b', 'wPy', `<circle cx="360" cy="44" r="22" fill="#fff7ed"/><rect y="146" width="460" height="39" fill="#d9a441"/><path d="M60 148L180 44l120 104z" fill="#e6b45a"/><path d="M180 44l120 104h-90z" fill="#c9902f"/><path d="M230 148L300 80l100 68z" fill="#d9a441"/><path d="M300 80l100 68h-60z" fill="#b57a24"/>`),
  fuji: () => WB('#fda4af', '#bae6fd', 'wFu', `<rect y="150" width="460" height="35" fill="#1e3a8a"/><path d="M60 150L220 38l160 112z" fill="#475569"/><path d="M220 38l-40 28 14-6 14 12 14-12 14 6z" fill="#fff"/><path d="M0 150c60-10 120 6 220 0s160-8 240 0" stroke="#bfdbfe" stroke-width="3" fill="none"/><g fill="#f9a8d4">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${50 + i * 70}" cy="${30 + (i % 3) * 18}" r="4"/>`).join('')}</g>`),
  colosseum: () => WB('#fdba74', '#fef3c7', 'wCo', `<rect y="150" width="460" height="35" fill="#a3a38a"/><path d="M60 150V70q170-40 340 0v80z" fill="#d6c7a8" stroke="#a8946a" stroke-width="3"/>${[0, 1, 2].map(r => Array.from({ length: 10 }, (_, i) => `<path d="M${84 + i * 32} ${72 + r * 26}v14a8 8 0 0 0 16 0v-14a8 8 0 0 0-16 0z" fill="#7c6a4a"/>`).join('')).join('')}`)
};
// fix the dynamic colosseum rows (template above keeps code simple): rebuild explicitly
WONDER_ART.colosseum = () => WB('#fdba74', '#fef3c7', 'wCo', `<rect y="150" width="460" height="35" fill="#a3a38a"/><path d="M60 150V70q170-40 340 0v80z" fill="#d6c7a8" stroke="#a8946a" stroke-width="3"/>` +
  [0, 1, 2].map(r => Array.from({ length: 10 }, (_, i) => `<path d="M${84 + i * 32} ${88 + r * 20}v10a8 8 0 0 0 16 0v-10a8 8 0 0 0-16 0z" fill="#7c6a4a"/>`).join('')).join(''));
WONDER_ART.dragon = () => WB('#1e1b4b', '#0b1020', 'wDr', stars(20, 460, 185) + `<rect y="140" width="460" height="45" fill="#0c2a44"/><path d="M30 140c50-110 150-110 215-60 70-50 160-50 190 60" fill="none" stroke="#f59e0b" stroke-width="9" stroke-linecap="round"/><path d="M375 80c18-6 34-16 44-10-6 10-18 16-34 20z" fill="#f59e0b"/><path d="M419 70c10-12 8-26 18-34 0 14 8 24 2 38z" fill="#ef4444"/><path d="M0 140h460" stroke="#fde68a" stroke-width="3"/>`);

export const WONDER_QUIZ = [
  { art: 'turtle', q: 'Công trình nhỏ nằm giữa hồ Hoàn Kiếm (Hà Nội) trong bức tranh này có tên là gì?', opts: ['Tháp Bút', 'Tháp Rùa', 'Chùa Trấn Quốc', 'Cầu Thê Húc'], ans: 1, exp: 'Tháp Rùa là biểu tượng của hồ Hoàn Kiếm, gắn với truyền thuyết rùa vàng trả gươm thần cho vua Lê Lợi.' },
  { art: 'halong', q: 'Vùng vịnh có hàng nghìn đảo đá vôi xanh thẫm trong tranh nằm ở tỉnh nào của Việt Nam?', opts: ['Khánh Hòa', 'Phú Quốc (Kiên Giang)', 'Quảng Ninh', 'Ninh Bình'], ans: 2, exp: 'Vịnh Hạ Long thuộc tỉnh Quảng Ninh, là Di sản Thiên nhiên Thế giới của UNESCO.' },
  { art: 'onepillar', q: 'Ngôi chùa dựng trên một cột đá giữa hồ sen này có tên là gì?', opts: ['Chùa Một Cột', 'Chùa Thiên Mụ', 'Chùa Bái Đính', 'Chùa Hương'], ans: 0, exp: 'Chùa Một Cột (Diên Hựu) ở Hà Nội, xây thời vua Lý Thái Tông, mô phỏng một đóa sen nở trên mặt nước.' },
  { art: 'dragon', q: 'Cây cầu hình rồng phun lửa, phun nước vào cuối tuần nằm ở thành phố nào?', opts: ['Huế', 'Nha Trang', 'Cần Thơ', 'Đà Nẵng'], ans: 3, exp: 'Cầu Rồng ở Đà Nẵng dài khoảng 666 m, khánh thành năm 2013.' },
  { art: 'terraces', q: 'Những thửa ruộng bậc thang vàng óng như trong tranh nổi tiếng ở Mù Cang Chải thuộc tỉnh nào?', opts: ['Hà Giang', 'Yên Bái', 'Lào Cai', 'Sơn La'], ans: 1, exp: 'Mù Cang Chải thuộc tỉnh Yên Bái, nổi tiếng với ruộng bậc thang mùa lúa chín.' },
  { art: 'gate', q: 'Cổng thành uy nghi mái vàng này là cổng chính phía Nam của Hoàng thành thuộc cố đô nào?', opts: ['Hà Nội (Đoan Môn)', 'Hoa Lư', 'Huế (Ngọ Môn)', 'Thăng Long'], ans: 2, exp: 'Ngọ Môn là cổng chính của Kinh thành Huế, kiến trúc triều Nguyễn.' },
  { art: 'eiffel', q: 'Tòa tháp sắt biểu tượng của thủ đô nước Pháp trong tranh có tên là gì?', opts: ['Tháp Pisa', 'Tháp Big Ben', 'Tháp CN', 'Tháp Eiffel'], ans: 3, exp: 'Tháp Eiffel ở Paris được hoàn thành năm 1889 cho Hội chợ Thế giới.' },
  { art: 'pyramid', q: 'Những công trình đá khổng lồ hình tháp tam giác giữa sa mạc trong tranh thuộc quốc gia nào?', opts: ['Ai Cập', 'Mexico', 'Peru', 'Iraq'], ans: 0, exp: 'Kim tự tháp Giza ở Ai Cập là kỳ quan cổ đại duy nhất còn tồn tại gần như nguyên vẹn.' },
  { art: 'fuji', q: 'Ngọn núi lửa đỉnh phủ tuyết, nổi tiếng với hoa anh đào trong tranh là núi nào?', opts: ['Núi Everest', 'Núi Phú Sĩ', 'Núi Kilimanjaro', 'Núi Alps'], ans: 1, exp: 'Núi Phú Sĩ (Fuji) cao 3.776 m, là biểu tượng của nước Nhật.' },
  { art: 'colosseum', q: 'Đấu trường cổ đại nhiều tầng vòm cuốn trong tranh nằm ở thành phố nào?', opts: ['Athens', 'Cairo', 'Rome', 'Istanbul'], ans: 2, exp: 'Đấu trường Colosseum ở Rome (Ý) có sức chứa hàng chục nghìn khán giả thời La Mã.' }
];

export function renderWonderSvg(artKey) {
  const fn = WONDER_ART[artKey] || WONDER_ART.turtle;
  return svg('0 0 460 185', fn(), 'rg-art-svg wonder', 'Tranh kỳ quan', 'xMidYMid slice');
}

// ---------- Painted stage banner (uses a real painting when the file exists, else a rich CSS/SVG gradient) ----------
export const SCENE_IMAGES = { king: true, ace: true, mind: true, detective: true, riddle: true, legend: true };
export function renderStageBanner(kind, caption = '') {
  const img = SCENE_IMAGES[kind] ? `<img src="games/scene-${kind}.webp?v=3d50" alt="" width="760" height="240" decoding="async">` : '';
  return `<div class="rg-scene-backdrop scene-${kind}" aria-hidden="true">${img}<span class="rg-scene-vignette"></span>${caption ? `<b class="rg-scene-caption">${esc(caption)}</b>` : ''}</div>`;
}

// ---------- Royal Seals Trophy Medallions & Gold Vector Confetti Burst ----------
export const ROYAL_SEAL_META = [
  { id: 'king', roman: 'I', title: 'Ấn Chương Kỳ Vương', sub: 'Kỳ đài & Bàn chiến thuật', accent: '#f59e0b', glyph: '<path d="M12 34h24v4H12zm2-4l2-13 6 5 2-9 2 9 6-5 2 13z" fill="currentColor"/>' },
  { id: 'ace', roman: 'II', title: 'Ấn Chương Hoàng Kim', sub: 'Sòng bài & Lễ hội Bầu Cua', accent: '#ef4444', glyph: '<path d="M24 9c6 8 11 12 11 17a6 6 0 0 1-9.5 4.8L28 38h-8l2.5-7.2A6 6 0 0 1 13 26c0-5 5-9 11-17z" fill="currentColor"/>' },
  { id: 'mind', roman: 'III', title: 'Ấn Chương Thấu Thị', sub: 'Bẫy tư duy & Ảo giác', accent: '#a855f7', glyph: '<path d="M8 24c4-8 10-12 16-12s12 4 16 12c-4 8-10 12-16 12S12 32 8 24z" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="5" fill="currentColor"/>' },
  { id: 'detective', roman: 'IV', title: 'Ấn Chương Thám Tử', sub: 'Hồ sơ & Hiện trường mật', accent: '#fb923c', glyph: '<circle cx="21" cy="21" r="9" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M28 28l9 9" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' },
  { id: 'riddle', roman: 'V', title: 'Ấn Chương Mật Mã', sub: 'Tranh mật ngữ & Khóa ngọc', accent: '#38bdf8', glyph: '<polygon points="24,9 37,19 32,37 16,37 11,19" fill="none" stroke="currentColor" stroke-width="2.8"/><circle cx="24" cy="24" r="4.5" fill="currentColor"/>' },
  { id: 'legend', roman: 'VI', title: 'Ấn Chương Đỉnh Tháp', sub: 'Đấu trường tri thức & Kỳ quan', accent: '#eab308', glyph: '<path d="M24 9l4 8.5 9.3 1.2-6.8 6.4 1.7 9.2L24 29.8l-8.2 4.5 1.7-9.2-6.8-6.4 9.3-1.2z" fill="currentColor"/>' }
];

export function renderRoyalSealSvg(cardId, unlocked = false) {
  const m = ROYAL_SEAL_META.find(x => x.id === cardId) || ROYAL_SEAL_META[0];
  const sid = uid('gaSl');
  const c1 = unlocked ? '#fef08a' : '#475569';
  const c2 = unlocked ? m.accent : '#1e293b';
  return svg('0 0 48 48',
    `<defs><radialGradient id="${sid}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs>` +
    `<circle cx="24" cy="24" r="21" fill="url(#${sid})" opacity="${unlocked ? '.26' : '.16'}" stroke="${unlocked ? '#fde68a' : '#475569'}" stroke-width="2"/>` +
    `<circle cx="24" cy="24" r="16.5" fill="none" stroke="${unlocked ? m.accent : '#334155'}" stroke-width="1.4" stroke-dasharray="3 2"/>` +
    `<g style="color:${unlocked ? '#fef08a' : '#64748b'}">${m.glyph}</g>`,
    'royal-seal-svg', m.title);
}

export function renderVictoryBurstSvg() {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8;
    const x1 = (120 + Math.cos(a) * 26).toFixed(1), y1 = (70 + Math.sin(a) * 26).toFixed(1);
    const x2 = (120 + Math.cos(a) * (i % 2 ? 78 : 104)).toFixed(1), y2 = (70 + Math.sin(a) * (i % 2 ? 52 : 66)).toFixed(1);
    const col = ['#fde047', '#38bdf8', '#f472b6', '#34d399'][i % 4];
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${i % 2 ? 2.2 : 3.2}" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="${i % 2 ? 2.6 : 3.8}" fill="${col}"/>`;
  }).join('');
  return `<svg class="rg-win-burst-svg" viewBox="0 0 240 140" aria-hidden="true">${rays}<circle cx="120" cy="70" r="16" fill="none" stroke="#fef08a" stroke-width="2.5"/></svg>`;
}
