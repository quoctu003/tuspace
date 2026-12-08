// Visitor Quick Toolkit — Human-Crafted Practical Studio (Zero Login, 100% Client-Side Privacy where applicable)
// 1) QR & VietQR Card Studio: Link/Text, Auto Wi-Fi Card & Official EMVCo Napas 247 Bank Transfer Card (.PNG HD & Copy)
// 2) Writing & Translation Studio: Clean Side-by-Side Summarize, VI<->EN Translate, Polite Email & Proofread
// 3) Image & ID Watermark Studio: Live Preview, Drag-Drop/Paste, WebP/JPG/PNG Compress, 1:1 / 3x4 Crop & CCCD Watermark
// 4) Scratchpad & Voice Studio: Auto-saved Notepad, VI/EN Speech-to-Text, TTS, Strip Accents & Title Case
// 5) Two-Way Converter & World Clock: Live Foreign <-> VND Dual Inputs, Units (cm/in, kg/lb, °C/°F, Gold, m²) & 6 Clocks
// 6) Password & Focus Timer: WebCrypto Password / Memorable Passphrase, Visual Strength Bar & SVG Ring Pomodoro

import { renderQrCanvas, renderQrImgHtml } from './qr-svg.js';
import { playArcadeTone } from './royal-games.js?v=3d64';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = (n, maxFrac = 2) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: maxFrac }).format(Number(n) || 0);
const fmtBytes = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';
let autoLabelSeq = 0;
function linkOrphanLabels(root) {
  root.querySelectorAll('label:not([for])').forEach(label => {
    if (label.querySelector('input,select,textarea')) return;
    const scope = label.parentElement;
    const control = scope && [...scope.querySelectorAll('input,select,textarea')].find(el => !el.closest('label'));
    if (!control) return;
    if (!control.id) control.id = 'vtk-auto-field-' + (++autoLabelSeq);
    label.htmlFor = control.id;
  });
}

const STORAGE_KEY = 'tuspace-visitor-toolkit-v3';

const SVG_ICONS = {
  qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 19h2"/></svg>',
  ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.2L19 10l-5.1 1.8L12 17l-1.9-5.2L5 10l5.1-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m21 15-5-4.5L6 20"/></svg>',
  voice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/></svg>',
  convert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4M3 7h18M7 21l-4-4 4-4M21 17H3"/></svg>',
  sec: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
  dev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="4" x2="10" y2="20"/></svg>',
  dl: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'
};

const TABS = [
  ['qr', 'qr', 'Mã QR & VietQR'],
  ['ai', 'ai', 'Soạn & Dịch'],
  ['image', 'image', 'Ảnh & Đóng dấu'],
  ['voice', 'voice', 'Sổ nháp & Đọc'],
  ['convert', 'convert', 'Quy đổi & Giờ'],
  ['sec', 'sec', 'Bảo mật & Hẹn giờ'],
  ['dev', 'dev', 'Code & Dữ liệu']
];

const VIETQR_BANKS = [
  ['970436', 'Vietcombank', '#047857'],
  ['970422', 'MB Bank', '#1d4ed8'],
  ['970407', 'Techcombank', '#dc2626'],
  ['970415', 'VietinBank', '#0369a1'],
  ['970418', 'BIDV', '#0f766e'],
  ['970416', 'ACB', '#1e40af'],
  ['970423', 'TPBank', '#6d28d9'],
  ['970432', 'VPBank', '#059669'],
  ['970403', 'Sacombank', '#0284c7'],
  ['970405', 'Agribank', '#9f1239']
];

const FX_RATES_VND = {
  USD: ['Đô la Mỹ (USD)', 25450],
  EUR: ['Euro (EUR)', 27600],
  JPY: ['Yên Nhật (JPY)', 170],
  KRW: ['Won Hàn Quốc (KRW)', 18.4],
  CNY: ['Nhân dân tệ (CNY)', 3530],
  SGD: ['Đô Singapore (SGD)', 19050],
  AUD: ['Đô Úc (AUD)', 16650],
  THB: ['Baht Thái (THB)', 745]
};

const QR_PALETTES = [
  ['#0f172a', 'Than chì'],
  ['#047857', 'Ngọc lục'],
  ['#1e3a8a', 'Xanh đậm'],
  ['#881337', 'Đỏ rượu']
];

const PASSPHRASE_WORDS = [
  'BienXanh', 'CaPhe', 'BinhMinh', 'SaoBang', 'NgonHaiDang', 'MayTrang',
  'RungThong', 'SongNgan', 'MuaThu', 'AnhDuong', 'PhuongHoang', 'ThienHa',
  'HoaSen', 'GioMua', 'BanMai', 'NganHa'
];

export function stripViAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function cleanBankText(str) {
  return stripViAccents(str).replace(/[^a-zA-Z0-9 .,-]/g, '').trim();
}

// Official EMVCo / Napas 247 CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF)
function crc16Ccitt(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= (str.charCodeAt(i) & 0xff) << 8;
    for (let b = 0; b < 8; b++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(id, val) {
  const s = String(val ?? '');
  return id + String(s.length).padStart(2, '0') + s;
}

export function buildVietQrPayload(bin, accountNo, amountVnd, note) {
  const cleanAcc = String(accountNo || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
  if (!cleanAcc) return 'https://tuspace.onrender.com';
  const cleanBin = String(bin || '970436').replace(/\D/g, '').slice(0, 6);
  const amt = Math.max(0, Math.floor(Number(amountVnd) || 0));
  const cleanNote = cleanBankText(note).slice(0, 50);

  const benef = tlv('00', cleanBin) + tlv('01', cleanAcc);
  const napas = tlv('00', 'A000000727') + tlv('01', benef) + tlv('02', 'QRIBFTTA');
  let body = tlv('00', '01') + tlv('01', amt > 0 ? '12' : '11') + tlv('38', napas) + tlv('53', '704');
  if (amt > 0) body += tlv('54', String(amt));
  body += tlv('58', 'VN');
  if (cleanNote) body += tlv('62', tlv('08', cleanNote));
  const toSign = body + '6304';
  return toSign + crc16Ccitt(toSign);
}

function generateSecurePassword(len = 16) {
  const alphabet = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*+?';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, v => alphabet[v % alphabet.length]).join('');
}

function generateMemorablePassphrase() {
  const arr = new Uint32Array(4);
  crypto.getRandomValues(arr);
  const w1 = PASSPHRASE_WORDS[arr[0] % PASSPHRASE_WORDS.length];
  let w2 = PASSPHRASE_WORDS[arr[1] % PASSPHRASE_WORDS.length];
  if (w2 === w1) w2 = PASSPHRASE_WORDS[(arr[1] + 3) % PASSPHRASE_WORDS.length];
  const num = String(1000 + (arr[2] % 9000));
  const sym = ['!', '#', '@', '$', '%', '&'][arr[3] % 6];
  return `${w1}-${w2}-${num}${sym}`;
}

function evaluatePasswordStrength(pw) {
  const s = String(pw || '');
  if (!s) return { label: 'Nhập mật khẩu để kiểm tra', color: '#94a3b8', segs: 0, crack: '—' };
  let pool = 0;
  if (/[a-z]/.test(s)) pool += 26;
  if (/[A-Z]/.test(s)) pool += 26;
  if (/\d/.test(s)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(s)) pool += 32;
  const bits = Math.round(s.length * Math.log2(Math.max(2, pool)));
  const secs = Math.pow(2, bits) / 1e10;
  let crack = 'Dưới 1 giây';
  if (secs >= 31536000 * 1000) crack = 'Hàng thế kỷ';
  else if (secs >= 31536000) crack = `~${Math.round(secs / 31536000)} năm`;
  else if (secs >= 86400) crack = `~${Math.round(secs / 86400)} ngày`;
  else if (secs >= 3600) crack = `~${Math.round(secs / 3600)} giờ`;
  else if (secs >= 60) crack = `~${Math.round(secs / 60)} phút`;
  else if (secs >= 1) crack = `~${Math.round(secs)} giây`;

  if (bits >= 78) return { label: `Rất an toàn (${bits} bit)`, color: '#34d399', segs: 4, crack };
  if (bits >= 56) return { label: `Khá mạnh (${bits} bit)`, color: '#38bdf8', segs: 3, crack };
  if (bits >= 38) return { label: `Trung bình (${bits} bit)`, color: '#fbbf24', segs: 2, crack };
  return { label: `Còn yếu (${bits} bit)`, color: '#fb7185', segs: 1, crack };
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function todayStr() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

let openToolkitFn = null;
export function openVisitorToolkit(initialTab = 'qr') {
  openToolkitFn?.(initialTab);
}

export function initVisitorToolkit() {
  if (typeof document === 'undefined' || !document.body) return;
  if (document.getElementById('visitor-toolkit-modal')) return;

  const st = {
    tab: 'qr',
    notice: '',
    // 1. QR & VietQR
    qrMode: 'vietqr', // 'vietqr' | 'link' | 'wifi'
    qrText: 'https://tuspace.onrender.com',
    bankBin: '970436',
    bankAcc: '',
    bankHolder: '',
    bankAmt: '',
    bankNote: '',
    wifiSsid: '',
    wifiPass: '',
    qrFg: '#0f172a',
    qrBg: '#ffffff',
    // 2. Writing & Translation
    aiInput: '',
    aiTask: 'summary', // 'summary' | 'vi_en' | 'email' | 'polish'
    aiOutput: '',
    aiBusy: false,
    // 3. Image & ID Watermark
    imgFmt: 'image/webp',
    imgQuality: 86,
    imgCrop: 'orig', // 'orig' | 'square' | 'id34' | 'hd1280'
    imgWatermark: '',
    imgSourceFile: null,
    imgResult: null,
    // 4. Scratchpad & Voice
    noteText: '',
    voiceLang: 'vi-VN',
    listening: false,
    // 5. Dual Converter & World Clock
    fxCode: 'USD',
    fxForeignAmt: 100,
    fxVndAmt: 2545000,
    unitType: 'len', // 'len' | 'weight' | 'temp' | 'gold' | 'area'
    unitVal: 10,
    // 6. Security & Pomodoro
    genPass: generateSecurePassword(16),
    checkPass: '',
    pomoMins: 25,
    pomoLeft: 25 * 60,
    pomoRunning: false,
    // 7. Dev & Data Studio (100% Client-Side JSON, JWT, Base64, SHA-256, UUID v4)
    devInput: '{"space":"Tú Space","engine":"3D Spatial Web","fps":60,"privacy":"100% Client-Side"}',
    devOutput: '',
    devUuid: typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : '550e8400-e29b-41d4-a716-446655440000'
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.qrText === 'string' && saved.qrText) st.qrText = saved.qrText;
      if (typeof saved.bankBin === 'string') st.bankBin = saved.bankBin;
      if (typeof saved.bankAcc === 'string') st.bankAcc = saved.bankAcc;
      if (typeof saved.bankHolder === 'string') st.bankHolder = saved.bankHolder;
      if (typeof saved.noteText === 'string') st.noteText = saved.noteText;
    }
  } catch {}

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        qrText: st.qrText,
        bankBin: st.bankBin,
        bankAcc: st.bankAcc,
        bankHolder: st.bankHolder,
        noteText: st.noteText
      }));
    } catch {}
  }

  function currentBankMeta() {
    return VIETQR_BANKS.find(b => b[0] === st.bankBin) || VIETQR_BANKS[0];
  }

  function currentQrPayload() {
    if (st.qrMode === 'vietqr') {
      return buildVietQrPayload(st.bankBin, st.bankAcc || '0123456789', st.bankAmt, st.bankNote);
    }
    if (st.qrMode === 'wifi') {
      const s = (st.wifiSsid || 'WiFi_Khach').replace(/([\\;,:"])/g, '\\$1');
      const p = (st.wifiPass || '').replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${p ? 'WPA' : 'nopass'};S:${s};P:${p};;`;
    }
    return st.qrText || 'https://tuspace.onrender.com';
  }

  // Renders a sleek, printable high-DPI Card PNG (Bank VietQR sheet / Wi-Fi sheet / Clean Link QR)
  function renderStyledQrSheetCanvas(rawOnly = false) {
    const payload = currentQrPayload();
    const fg = st.qrMode === 'vietqr' ? '#0f172a' : st.qrFg;
    const qrCanvas = renderQrCanvas(payload, { fg, bg: '#ffffff', size: 760, quiet: 3 });
    if (rawOnly || st.qrMode === 'link') {
      return renderQrCanvas(payload, { fg, bg: st.qrBg, size: 1024, quiet: 4 });
    }

    const W = 920, H = 1160;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    // Outer subtle slate backdrop
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, W, H);

    // Card body
    const cx = 44, cy = 44, cw = W - 88, ch = H - 88;
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    roundRectPath(ctx, cx, cy, cw, ch, 36);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    const [, bankName, bankColor] = currentBankMeta();
    const accent = st.qrMode === 'vietqr' ? bankColor : '#0284c7';

    // Top colored header banner
    ctx.save();
    roundRectPath(ctx, cx, cy, cw, 168, 36);
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(cx, cy, cw, 168);
    ctx.restore();
    ctx.fillStyle = accent;
    ctx.fillRect(cx, cy + 120, cw, 48);

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.qrMode === 'vietqr' ? 'CHUYỂN KHOẢN NHANH NAPAS 247 · VIETQR' : 'QUÉT MÃ KẾT NỐI WI-FI TỰ ĐỘNG', W / 2, cy + 66);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 40px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.qrMode === 'vietqr' ? bankName.toUpperCase() : (st.wifiSsid || 'WiFi_Khach'), W / 2, cy + 124);

    // QR Code centered
    const qrSize = 600;
    const qx = Math.round((W - qrSize) / 2);
    const qy = cy + 206;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    roundRectPath(ctx, qx - 16, qy - 16, qrSize + 32, qrSize + 32, 24);
    ctx.stroke();
    ctx.drawImage(qrCanvas, qx, qy, qrSize, qrSize);

    // Details footer
    let fy = qy + qrSize + 68;
    if (st.qrMode === 'vietqr') {
      const holder = stripViAccents(st.bankHolder).toUpperCase().trim();
      if (holder) {
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 32px system-ui, -apple-system, sans-serif';
        ctx.fillText(holder, W / 2, fy);
        fy += 46;
      }
      ctx.fillStyle = '#334155';
      ctx.font = '700 30px ui-monospace, SFMono-Regular, Consolas, monospace';
      ctx.fillText(`STK: ${st.bankAcc || 'Chưa nhập STK'}`, W / 2, fy);
      fy += 48;

      const amt = Math.max(0, Math.floor(Number(st.bankAmt) || 0));
      if (amt > 0) {
        ctx.fillStyle = accent;
        ctx.font = '800 36px system-ui, -apple-system, sans-serif';
        ctx.fillText(`${fmtNum(amt, 0)} VNĐ`, W / 2, fy);
        fy += 42;
      }
      if (st.bankNote.trim()) {
        ctx.fillStyle = '#64748b';
        ctx.font = '500 23px system-ui, -apple-system, sans-serif';
        ctx.fillText(`Nội dung: ${cleanBankText(st.bankNote).slice(0, 42)}`, W / 2, fy);
      }
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(st.wifiPass ? `Mật khẩu: ${st.wifiPass}` : 'Mạng Wi-Fi mở (Không mật khẩu)', W / 2, fy);
      ctx.fillStyle = '#64748b';
      ctx.font = '500 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('Mở Camera điện thoại hướng vào mã QR để kết nối ngay', W / 2, fy + 44);
    }
    return c;
  }

  async function processImageStudio() {
    const file = st.imgSourceFile;
    if (!file) return;
    const bmp = await createImageBitmap(file);
    let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
    let outW = sw, outH = sh;

    if (st.imgCrop === 'square') {
      const side = Math.min(sw, sh);
      sx = Math.round((sw - side) / 2);
      sy = Math.round((sh - side) / 2);
      sw = sh = side;
      outW = outH = Math.min(1080, side);
    } else if (st.imgCrop === 'id34') {
      const targetRatio = 3 / 4;
      if (sw / sh > targetRatio) {
        const nw = Math.round(sh * targetRatio);
        sx = Math.round((sw - nw) / 2);
        sw = nw;
      } else {
        const nh = Math.round(sw / targetRatio);
        sy = Math.round((sh - nh) / 2);
        sh = nh;
      }
      outW = 900;
      outH = 1200;
    } else if (st.imgCrop === 'hd1280' && Math.max(sw, sh) > 1280) {
      const r = 1280 / Math.max(sw, sh);
      outW = Math.round(sw * r);
      outH = Math.round(sh * r);
    } else if (Math.max(sw, sh) > 2400) {
      const r = 2400 / Math.max(sw, sh);
      outW = Math.round(sw * r);
      outH = Math.round(sh * r);
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (st.imgFmt === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
    }
    ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, outW, outH);
    bmp.close?.();

    const wm = st.imgWatermark.trim();
    if (wm) {
      ctx.save();
      const fontSize = Math.max(15, Math.round(Math.min(outW, outH) * 0.038));
      ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.lineWidth = Math.max(1.5, fontSize * 0.08);
      ctx.textAlign = 'center';
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate(-Math.PI / 6);
      const stepY = fontSize * 3.8;
      for (let yy = -outH; yy <= outH; yy += stepY) {
        ctx.strokeText(wm, 0, yy);
        ctx.fillText(wm, 0, yy);
      }
      ctx.restore();
    }

    const q = Math.max(0.15, Math.min(1, st.imgQuality / 100));
    const blob = await new Promise(res => canvas.toBlob(res, st.imgFmt, q));
    if (!blob) return;
    if (st.imgResult?.url) {
      try { URL.revokeObjectURL(st.imgResult.url); } catch {}
    }
    const ext = st.imgFmt === 'image/png' ? 'png' : st.imgFmt === 'image/jpeg' ? 'jpg' : 'webp';
    const baseName = (file.name || 'anh').replace(/\.[^.]+$/, '') || 'anh-tuspace';
    const savedPct = Math.round((1 - blob.size / Math.max(1, file.size)) * 100);
    st.imgResult = {
      name: `${baseName}-tuspace.${ext}`,
      origSize: file.size,
      newSize: blob.size,
      dims: `${outW}×${outH}`,
      savedPct,
      blob,
      url: URL.createObjectURL(blob)
    };
  }

  async function runAiQuickTool() {
    const raw = st.aiInput.trim();
    if (!raw || st.aiBusy) return;
    st.aiBusy = true;
    st.notice = '';
    paint();
    const taskInstructions = {
      summary: 'Tóm tắt súc tích, rõ ràng các ý quan trọng nhất của nội dung sau bằng gạch đầu dòng ngắn gọn, dễ nắm bắt:',
      vi_en: 'Nếu văn bản sau là Tiếng Việt hãy dịch sang Tiếng Anh tự nhiên, chuẩn xác; nếu là ngoại ngữ hãy dịch sang Tiếng Việt mượt mà, sát nghĩa nhất:',
      email: 'Viết lại nội dung sau thành một email hoặc tin nhắn công việc lịch sự, tinh tế, rõ ràng và chuyên nghiệp:',
      polish: 'Sửa lỗi chính tả, ngữ pháp và biên tập lại đoạn văn sau cho mạch lạc, tự nhiên mà giữ nguyên ý gốc:'
    };
    try {
      let csrf = '';
      try {
        const s = await fetch('/api/session', { headers: { Accept: 'application/json' } });
        if (s.ok) csrf = (await s.json()).csrf || '';
      } catch {}
      const res = await fetch('/api/public/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          prompt: `${taskInstructions[st.aiTask] || taskInstructions.summary}\n\n"""\n${raw.slice(0, 4500)}\n"""`,
          persona: st.aiTask === 'vi_en' ? 'translate' : 'write',
          history: []
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chưa kết nối được máy chủ');
      st.aiOutput = String(data.text || '').trim();
      playArcadeTone('win');
    } catch (err) {
      st.notice = err.message || 'Hệ thống đang bận, vui lòng thử lại sau giây lát.';
    } finally {
      st.aiBusy = false;
      paint();
    }
  }

  let activeRec = null;
  function toggleSpeechDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      st.notice = 'Trình duyệt hiện tại chưa hỗ trợ nhận giọng nói trực tiếp (hãy mở bằng Chrome, Edge hoặc Safari).';
      paint();
      return;
    }
    if (activeRec) {
      try { activeRec.stop(); } catch {}
      activeRec = null;
      st.listening = false;
      paint();
      return;
    }
    try {
      const rec = new SR();
      activeRec = rec;
      rec.lang = st.voiceLang;
      rec.interimResults = false;
      rec.continuous = false;
      st.listening = true;
      st.notice = 'Đang thu giọng nói — mời bạn nói vào micro...';
      paint();
      rec.onresult = ev => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim() || '';
        if (transcript) {
          st.noteText = (st.noteText ? st.noteText.trimEnd() + ' ' : '') + transcript;
          persist();
        }
      };
      rec.onend = () => {
        activeRec = null;
        st.listening = false;
        st.notice = 'Đã chuyển giọng nói thành văn bản.';
        paint();
      };
      rec.onerror = () => {
        activeRec = null;
        st.listening = false;
        st.notice = 'Chưa nhận được âm thanh — hãy kiểm tra quyền Micro trên trình duyệt.';
        paint();
      };
      rec.start();
    } catch {
      activeRec = null;
      st.listening = false;
      paint();
    }
  }

  const modal = document.createElement('div');
  modal.id = 'visitor-toolkit-modal';
  modal.className = 'jduel-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Tiện ích nhanh Tú Space');
  document.body.append(modal);

  setInterval(() => {
    const now = new Date();
    if (modal.classList.contains('open') && st.tab === 'convert') {
      modal.querySelectorAll('[data-vtk-tz]').forEach(el => {
        try {
          el.textContent = new Intl.DateTimeFormat('vi-VN', {
            timeZone: el.dataset.vtkTz,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
          }).format(now);
        } catch {}
      });
    }
    if (!st.pomoRunning) return;
    st.pomoLeft = Math.max(0, st.pomoLeft - 1);
    const disp = modal.querySelector('#vtk-pomo-clock');
    const ring = modal.querySelector('#vtk-pomo-ring');
    if (disp) {
      disp.textContent = `${String(Math.floor(st.pomoLeft / 60)).padStart(2, '0')}:${String(st.pomoLeft % 60).padStart(2, '0')}`;
    }
    if (ring) {
      const total = Math.max(1, st.pomoMins * 60);
      const circum = 2 * Math.PI * 52;
      ring.style.strokeDashoffset = String(circum * (1 - st.pomoLeft / total));
    }
    if (st.pomoLeft === 0) {
      st.pomoRunning = false;
      playArcadeTone('win');
      st.notice = `Đã hoàn thành trọn vẹn ${st.pomoMins} phút tập trung. Hãy nghỉ mắt ít phút nhé!`;
      if (modal.classList.contains('open')) paint();
    }
  }, 1000);

  function renderWorldClocks() {
    const zones = [
      ['Hà Nội', 'UTC+7', 'Asia/Ho_Chi_Minh'],
      ['Tokyo', 'UTC+9', 'Asia/Tokyo'],
      ['Seoul', 'UTC+9', 'Asia/Seoul'],
      ['Singapore', 'UTC+8', 'Asia/Singapore'],
      ['London', 'UTC+0', 'Europe/London'],
      ['New York', 'UTC-5', 'America/New_York']
    ];
    const now = new Date();
    return zones.map(([city, utc, tz]) => {
      let t = '--:--:--';
      let hr = 12;
      try {
        t = new Intl.DateTimeFormat('vi-VN', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
        hr = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(now));
      } catch {}
      const isDay = hr >= 6 && hr < 18;
      return `<div class="vtk-clock-card">
        <div class="vtk-clock-city"><i class="vtk-day-dot ${isDay ? 'day' : 'night'}"></i><span>${city}</span><small>${utc}</small></div>
        <strong data-vtk-tz="${tz}">${t}</strong>
      </div>`;
    }).join('');
  }

  function renderConvertedUnit() {
    const v = Number(st.unitVal) || 0;
    if (st.unitType === 'len') {
      return `<span><b>${fmtNum(v)} cm</b> = ${fmtNum(v / 2.54)} inch</span><span><b>${fmtNum(v)} inch</b> = ${fmtNum(v * 2.54)} cm</span><span><b>${fmtNum(v)} km</b> = ${fmtNum(v * 0.621371)} dặm</span>`;
    }
    if (st.unitType === 'weight') {
      return `<span><b>${fmtNum(v)} kg</b> = ${fmtNum(v * 2.20462)} lb</span><span><b>${fmtNum(v)} lb</b> = ${fmtNum(v / 2.20462)} kg</span><span><b>${fmtNum(v)} kg</b> = ${fmtNum(v * 35.274, 1)} oz</span>`;
    }
    if (st.unitType === 'temp') {
      return `<span><b>${fmtNum(v)} °C</b> = ${fmtNum(v * 9 / 5 + 32, 1)} °F</span><span><b>${fmtNum(v)} °F</b> = ${fmtNum((v - 32) * 5 / 9, 1)} °C</span><span><b>${fmtNum(v)} °C</b> = ${fmtNum(v + 273.15, 1)} K</span>`;
    }
    if (st.unitType === 'area') {
      return `<span><b>${fmtNum(v)} m²</b> = ${fmtNum(v * 10.7639, 1)} ft²</span><span><b>${fmtNum(v)} ft²</b> = ${fmtNum(v / 10.7639, 2)} m²</span>`;
    }
    return `<span><b>${fmtNum(v)} lượng vàng</b> = ${fmtNum(v * 10)} chỉ</span><span>= <b>${fmtNum(v * 37.5, 2)} gram</b></span><span>= <b>${fmtNum(v * 1.20565, 3)} troy oz</b></span>`;
  }

  function renderQrLiveCardInner() {
    const payload = currentQrPayload();
    const [, bankName, bankColor] = currentBankMeta();
    const fg = st.qrMode === 'vietqr' ? '#0f172a' : st.qrFg;
    const bg = st.qrMode === 'vietqr' ? '#ffffff' : st.qrBg;
    const amt = Math.max(0, Math.floor(Number(st.bankAmt) || 0));

    if (st.qrMode === 'vietqr') {
      return `<div class="vqr-card-sheet">
        <div class="vqr-card-head" style="background:${bankColor}">
          <small>NAPAS 247 · VIETQR</small>
          <strong>${esc(bankName)}</strong>
        </div>
        <div class="vqr-card-qr">${renderQrImgHtml(payload, { fg: '#0f172a', bg: '#ffffff', displaySize: 148 })}</div>
        <div class="vqr-card-foot">
          ${st.bankHolder.trim() ? `<div class="vqr-holder">${esc(stripViAccents(st.bankHolder).toUpperCase())}</div>` : ''}
          <div class="vqr-acc">${st.bankAcc.trim() ? `STK: ${esc(st.bankAcc.trim())}` : 'Nhập số tài khoản ở bên trái'}</div>
          ${amt > 0 ? `<div class="vqr-amt" style="color:${bankColor}">${fmtNum(amt, 0)} ₫</div>` : ''}
          ${st.bankNote.trim() ? `<div class="vqr-memo">${esc(cleanBankText(st.bankNote))}</div>` : ''}
        </div>
      </div>`;
    }
    if (st.qrMode === 'wifi') {
      return `<div class="vqr-card-sheet">
        <div class="vqr-card-head" style="background:#0284c7">
          <small>QUÉT ĐỂ VÀO WI-FI</small>
          <strong>${esc(st.wifiSsid || 'WiFi_Khach')}</strong>
        </div>
        <div class="vqr-card-qr">${renderQrImgHtml(payload, { fg: '#0f172a', bg: '#ffffff', displaySize: 148 })}</div>
        <div class="vqr-card-foot">
          <div class="vqr-acc">${st.wifiPass ? `Mật khẩu: ${esc(st.wifiPass)}` : 'Mạng mở không mật khẩu'}</div>
        </div>
      </div>`;
    }
    return `<div class="vqr-card-sheet minimal" style="background:${esc(bg)}">
      <div class="vqr-card-qr" style="padding:14px">${renderQrImgHtml(payload, { fg, bg, displaySize: 162 })}</div>
      <div class="vqr-card-foot"><div class="vqr-memo" style="max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(st.qrText || 'https://tuspace.onrender.com')}</div></div>
    </div>`;
  }

  function renderPanelBody() {
    if (st.tab === 'qr') {
      return `<div class="vtk-panel">
        <div class="vtk-seg-bar">
          <button type="button" class="vtk-seg ${st.qrMode === 'vietqr' ? 'active' : ''}" data-vtk-qrmode="vietqr">Chuyển khoản VietQR</button>
          <button type="button" class="vtk-seg ${st.qrMode === 'wifi' ? 'active' : ''}" data-vtk-qrmode="wifi">Thẻ Wi-Fi tự động</button>
          <button type="button" class="vtk-seg ${st.qrMode === 'link' ? 'active' : ''}" data-vtk-qrmode="link">Liên kết & Văn bản</button>
        </div>

        <div class="vtk-qr-layout">
          <div class="vtk-qr-form">
            ${st.qrMode === 'vietqr' ? `
              <div class="vtk-grid2">
                <div class="vtk-field">
                  <label>Ngân hàng nhận</label>
                  <select id="vtk-bank-bin">${VIETQR_BANKS.map(([bin, name]) => `<option value="${bin}" ${st.bankBin === bin ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select>
                </div>
                <div class="vtk-field">
                  <label>Số tài khoản</label>
                  <input id="vtk-bank-acc" value="${esc(st.bankAcc)}" inputmode="text" maxlength="24" placeholder="VD: 1029384756">
                </div>
              </div>
              <div class="vtk-grid2">
                <div class="vtk-field">
                  <label>Tên chủ tài khoản (tùy chọn)</label>
                  <input id="vtk-bank-holder" value="${esc(st.bankHolder)}" maxlength="40" placeholder="VD: DO QUOC TU">
                </div>
                <div class="vtk-field">
                  <label>Số tiền (VNĐ)</label>
                  <input id="vtk-bank-amt" type="number" min="0" step="1000" value="${esc(st.bankAmt)}" placeholder="Bỏ trống = tùy nhập">
                </div>
              </div>
              <div class="vtk-chip-row">
                <span>Chọn nhanh:</span>
                ${[[50000, '50k'], [100000, '100k'], [200000, '200k'], [500000, '500k'], [0, 'Tùy nhập']].map(([v, lbl]) =>
                  `<button type="button" class="vtk-mini-chip" data-vtk-amt="${v}">${lbl}</button>`
                ).join('')}
              </div>
              <div class="vtk-field" style="margin-top:8px">
                <label>Nội dung chuyển khoản</label>
                <input id="vtk-bank-note" value="${esc(st.bankNote)}" maxlength="50" placeholder="VD: Thanh toan cafe">
              </div>
            ` : st.qrMode === 'wifi' ? `
              <div class="vtk-field">
                <label>Tên mạng Wi-Fi (SSID)</label>
                <input id="vtk-wifi-ssid" value="${esc(st.wifiSsid)}" maxlength="64" placeholder="VD: Studio_Tang_2">
              </div>
              <div class="vtk-field">
                <label>Mật khẩu Wi-Fi (để trống nếu mạng mở)</label>
                <input id="vtk-wifi-pass" value="${esc(st.wifiPass)}" maxlength="64" placeholder="Nhập mật khẩu Wi-Fi...">
              </div>
              <p class="vtk-subtle-note">Khách chỉ cần mở Camera điện thoại hướng vào thẻ bên phải là tự động vào mạng không cần gõ mật khẩu.</p>
            ` : `
              <div class="vtk-field">
                <label>Đường dẫn website hoặc văn bản bất kỳ</label>
                <input id="vtk-qr-text" value="${esc(st.qrText)}" maxlength="240" placeholder="https://...">
              </div>
              <div class="vtk-chip-row" style="margin-top:6px">
                <span>Màu mã QR:</span>
                ${QR_PALETTES.map(([hex, lbl]) => `<button type="button" class="vtk-color-pill ${st.qrFg.toLowerCase() === hex ? 'active' : ''}" data-vtk-qrfg="${hex}"><i style="background:${hex}"></i>${lbl}</button>`).join('')}
                <input id="vtk-qr-fg" aria-label="Chọn màu mã QR" type="color" value="${esc(st.qrFg)}" title="Tùy chọn màu nét" class="vtk-color-dot">
              </div>
            `}
            <div class="vtk-action-row" style="margin-top:12px">
              <button type="button" class="btn main" data-vtk-act="qr-dl-card">${SVG_ICONS.dl}<span>${st.qrMode === 'link' ? 'Tải ảnh QR (.PNG)' : 'Tải thẻ QR (.PNG)'}</span></button>
              <button type="button" class="btn" data-vtk-act="qr-copy-card">${SVG_ICONS.copy}<span>Chép ảnh dán Zalo</span></button>
              ${st.qrMode !== 'link' ? `<button type="button" class="vtk-text-link" data-vtk-act="qr-dl-raw">Chỉ tải QR trần</button>` : ''}
            </div>
          </div>

          <div class="vtk-qr-preview-col" id="vtk-qr-preview">
            ${renderQrLiveCardInner()}
          </div>
        </div>
      </div>`;
    }

    if (st.tab === 'ai') {
      return `<div class="vtk-panel">
        <div class="vtk-seg-bar">
          <button type="button" class="vtk-seg ${st.aiTask === 'summary' ? 'active' : ''}" data-vtk-aitask="summary">Tóm tắt gọn</button>
          <button type="button" class="vtk-seg ${st.aiTask === 'vi_en' ? 'active' : ''}" data-vtk-aitask="vi_en">Dịch Việt ↔ Anh</button>
          <button type="button" class="vtk-seg ${st.aiTask === 'email' ? 'active' : ''}" data-vtk-aitask="email">Viết email lịch sự</button>
          <button type="button" class="vtk-seg ${st.aiTask === 'polish' ? 'active' : ''}" data-vtk-aitask="polish">Sửa lỗi & chuốt câu</button>
        </div>

        <div class="vtk-ai-split">
          <div class="vtk-sheet">
            <div class="vtk-sheet-head">
              <span>Nội dung gốc</span>
              <div style="display:flex;gap:8px">
                <button type="button" class="vtk-text-link" data-vtk-act="ai-paste">Dán nhanh</button>
                ${st.aiInput ? `<button type="button" class="vtk-text-link" data-vtk-act="ai-clear">Xóa</button>` : ''}
              </div>
            </div>
            <textarea id="vtk-ai-input" aria-label="Nội dung gốc" rows="5" maxlength="4500" placeholder="Dán đoạn văn bản, email nháp hoặc nội dung ngoại ngữ cần xử lý...">${esc(st.aiInput)}</textarea>
          </div>

          <div class="vtk-sheet output">
            <div class="vtk-sheet-head">
              <span>Kết quả</span>
              ${st.aiOutput ? `<div style="display:flex;gap:8px">
                <button type="button" class="vtk-text-link" data-vtk-act="ai-use-as-input">Đưa sang sửa tiếp</button>
                <button type="button" class="vtk-text-link" data-vtk-act="ai-copy">Sao chép</button>
              </div>` : '<span>Sẵn sàng</span>'}
            </div>
            <div class="vtk-ai-outbox">${st.aiBusy ? '<span class="vtk-loading-pulse">Đang biên tập nội dung...</span>' : st.aiOutput ? esc(st.aiOutput) : '<span class="vtk-placeholder">Kết quả xử lý sẽ hiển thị rõ ràng tại đây.</span>'}</div>
          </div>
        </div>

        <div class="vtk-action-row" style="margin-top:10px">
          <button type="button" class="btn main" data-vtk-act="ai-run" ${st.aiBusy ? 'disabled' : ''}>${st.aiBusy ? 'Đang xử lý...' : 'Thực hiện ngay'}</button>
          ${st.aiOutput ? `<button type="button" class="btn" data-vtk-act="ai-copy">${SVG_ICONS.copy}<span>Sao chép kết quả</span></button>` : ''}
        </div>
      </div>`;
    }

    if (st.tab === 'image') {
      const today = todayStr();
      return `<div class="vtk-panel">
        <div class="vtk-img-layout">
          <div>
            <label class="vtk-dropzone" id="vtk-img-drop">
              ${SVG_ICONS.image}
              <div>
                <strong>Chọn ảnh, kéo thả hoặc bấm Ctrl+V</strong>
                <small>Xử lý 100% trực tiếp trên máy bạn — an toàn tuyệt đối cho ảnh CCCD & hồ sơ</small>
              </div>
              <input id="vtk-img-file" type="file" accept="image/*" hidden>
            </label>

            <div class="vtk-grid2" style="margin-top:10px">
              <div class="vtk-field">
                <label>Khung cắt tỷ lệ</label>
                <select id="vtk-img-crop">
                  <option value="orig" ${st.imgCrop === 'orig' ? 'selected' : ''}>Giữ nguyên tỷ lệ gốc</option>
                  <option value="square" ${st.imgCrop === 'square' ? 'selected' : ''}>Vuông 1:1 (Avatar)</option>
                  <option value="id34" ${st.imgCrop === 'id34' ? 'selected' : ''}>Ảnh thẻ 3×4 (Hồ sơ / CV)</option>
                  <option value="hd1280" ${st.imgCrop === 'hd1280' ? 'selected' : ''}>Thu gọn chuẩn HD 1280px</option>
                </select>
              </div>
              <div class="vtk-field">
                <label>Định dạng & Mức nén (<b id="vtk-img-q-lbl">${st.imgQuality}%</b>)</label>
                <div style="display:flex;gap:8px;align-items:center">
                  <select id="vtk-img-fmt" style="max-width:112px">
                    <option value="image/webp" ${st.imgFmt === 'image/webp' ? 'selected' : ''}>WebP</option>
                    <option value="image/jpeg" ${st.imgFmt === 'image/jpeg' ? 'selected' : ''}>JPG</option>
                    <option value="image/png" ${st.imgFmt === 'image/png' ? 'selected' : ''}>PNG</option>
                  </select>
                  <input id="vtk-img-q" aria-label="Mức nén ảnh" type="range" min="25" max="100" value="${st.imgQuality}" style="flex:1">
                </div>
              </div>
            </div>

            <div class="vtk-field">
              <label>Đóng dấu chữ mờ bảo vệ ảnh giấy tờ / CCCD</label>
              <input id="vtk-img-wm" value="${esc(st.imgWatermark)}" maxlength="65" placeholder="Nhập dòng chữ đóng dấu chéo lên ảnh (để trống nếu chỉ nén/cắt)...">
            </div>
            <div class="vtk-chip-row">
              <span>Mẫu nhanh:</span>
              <button type="button" class="vtk-mini-chip" data-vtk-wm="Chỉ dùng xác thực hồ sơ ngày ${today}">Xác thực ngày ${today}</button>
              <button type="button" class="vtk-mini-chip" data-vtk-wm="Bản sao nộp hồ sơ — Không dùng vay tín dụng">Chống vay mạo danh</button>
              ${st.imgWatermark ? `<button type="button" class="vtk-mini-chip" data-vtk-wm="">Bỏ đóng dấu</button>` : ''}
            </div>
          </div>

          <div class="vtk-img-preview-box">
            ${st.imgResult ? `
              <img src="${esc(st.imgResult.url)}" alt="Xem trước ảnh đã xử lý" class="vtk-img-thumb">
              <div class="vtk-img-meta">
                <strong>${st.imgResult.dims} · ${fmtBytes(st.imgResult.newSize)}</strong>
                <small>Gốc ${fmtBytes(st.imgResult.origSize)} (${st.imgResult.savedPct > 0 ? `Giảm ${st.imgResult.savedPct}%` : 'Đã cập nhật'})</small>
              </div>
              <div style="display:grid;gap:6px;width:100%">
                <a class="btn main" style="justify-content:center;text-decoration:none" href="${esc(st.imgResult.url)}" download="${esc(st.imgResult.name)}">${SVG_ICONS.dl}<span>Tải ảnh về</span></a>
                <button type="button" class="btn" data-vtk-act="img-copy">${SVG_ICONS.copy}<span>Sao chép ảnh</span></button>
              </div>
            ` : `
              <div class="vtk-img-empty">
                ${SVG_ICONS.image}
                <span>Xem trước trực tiếp ảnh sau khi cắt, nén hoặc đóng dấu tại đây</span>
              </div>
            `}
          </div>
        </div>
      </div>`;
    }

    if (st.tab === 'voice') {
      const txt = st.noteText || '';
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      const readSec = Math.max(1, Math.ceil(words / 3.5));
      return `<div class="vtk-panel">
        <div class="vtk-voice-bar">
          <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">
            <button type="button" class="btn ${st.listening ? 'is-recording' : 'main'}" data-vtk-act="voice-rec">${st.listening ? 'Đang nghe · Bấm để dừng' : 'Đọc giọng nói thành chữ'}</button>
            <select id="vtk-voice-lang" aria-label="Ngôn ngữ giọng nói" class="vtk-compact-select">
              <option value="vi-VN" ${st.voiceLang === 'vi-VN' ? 'selected' : ''}>Tiếng Việt</option>
              <option value="en-US" ${st.voiceLang === 'en-US' ? 'selected' : ''}>English</option>
            </select>
            <button type="button" class="btn" data-vtk-act="voice-tts">Nghe đọc lại</button>
          </div>
          <span id="vtk-note-stat" class="vtk-stat-pill">${words} từ · ${txt.length} ký tự · ~${readSec}s đọc</span>
        </div>

        <div class="vtk-field" style="margin-top:8px">
          <textarea id="vtk-note-area" aria-label="Sổ nháp" rows="6" placeholder="Ghi nhanh ý tưởng, số điện thoại, nháp bài viết hoặc bấm nút thu giọng nói ở trên. Nội dung tự động lưu lại trên trình duyệt này...">${esc(txt)}</textarea>
        </div>

        <div class="vtk-chip-row" style="justify-content:space-between">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="vtk-mini-chip" data-vtk-txt="clean">Xóa khoảng trắng thừa</button>
            <button type="button" class="vtk-mini-chip" data-vtk-txt="title">Viết Hoa Đầu Từ</button>
            <button type="button" class="vtk-mini-chip" data-vtk-txt="ascii">Bỏ dấu Tiếng Việt</button>
            <button type="button" class="vtk-mini-chip" data-vtk-txt="upper">CHỮ IN HOA</button>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="vtk-mini-chip primary" data-vtk-txt="copy">Sao chép</button>
            <button type="button" class="vtk-mini-chip" data-vtk-act="note-dl">Lưu .TXT</button>
          </div>
        </div>
      </div>`;
    }

    if (st.tab === 'convert') {
      const [, rate] = FX_RATES_VND[st.fxCode] || FX_RATES_VND.USD;
      return `<div class="vtk-panel">
        <div class="vtk-chip-row" style="margin-bottom:8px">
          <span>Ngoại tệ:</span>
          ${Object.keys(FX_RATES_VND).map(code =>
            `<button type="button" class="vtk-mini-chip ${st.fxCode === code ? 'primary' : ''}" data-vtk-fxpick="${code}">${code}</button>`
          ).join('')}
        </div>

        <div class="vtk-dual-fx">
          <div class="vtk-fx-box">
            <label>${esc(FX_RATES_VND[st.fxCode]?.[0] || st.fxCode)}</label>
            <input id="vtk-fx-foreign" type="number" min="0" step="any" value="${st.fxForeignAmt}">
          </div>
          <span class="vtk-fx-eq" aria-hidden="true">⇄</span>
          <div class="vtk-fx-box">
            <label>Việt Nam Đồng (VNĐ · 1 ${st.fxCode} ≈ ${fmtNum(rate)} ₫)</label>
            <input id="vtk-fx-vnd" type="number" min="0" step="1000" value="${Math.round(st.fxVndAmt)}">
          </div>
        </div>

        <div class="vtk-grid2" style="margin-top:12px">
          <div class="vtk-field" style="margin:0">
            <label>Đổi đơn vị thực tế</label>
            <select id="vtk-unit-type">
              <option value="len" ${st.unitType === 'len' ? 'selected' : ''}>Chiều dài (cm ↔ inch · km ↔ dặm)</option>
              <option value="weight" ${st.unitType === 'weight' ? 'selected' : ''}>Khối lượng (kg ↔ pound · oz)</option>
              <option value="temp" ${st.unitType === 'temp' ? 'selected' : ''}>Nhiệt độ (°C ↔ °F · Kelvin)</option>
              <option value="gold" ${st.unitType === 'gold' ? 'selected' : ''}>Vàng (Lượng/Cây ↔ Chỉ ↔ Gram ↔ Oz)</option>
              <option value="area" ${st.unitType === 'area' ? 'selected' : ''}>Diện tích (m² ↔ ft²)</option>
            </select>
          </div>
          <div class="vtk-field" style="margin:0">
            <label>Nhập con số cần quy đổi</label>
            <input id="vtk-unit-val" type="number" step="any" value="${st.unitVal}">
          </div>
        </div>
        <div id="vtk-unit-out" class="vtk-unit-strip">${renderConvertedUnit()}</div>

        <div class="vtk-clock-grid">${renderWorldClocks()}</div>
      </div>`;
    }

    if (st.tab === 'dev') {
      return `<div class="vtk-panel">
        <div class="vtk-chip-row" style="margin-bottom:8px">
          <button type="button" class="vtk-mini-chip primary" data-vtk-dev="json-pretty">Chuẩn hóa JSON</button>
          <button type="button" class="vtk-mini-chip" data-vtk-dev="json-min">Nén gọn JSON</button>
          <button type="button" class="vtk-mini-chip" data-vtk-dev="jwt-decode">Giải mã JWT</button>
          <button type="button" class="vtk-mini-chip" data-vtk-dev="b64-enc">Mã hóa Base64</button>
          <button type="button" class="vtk-mini-chip" data-vtk-dev="b64-dec">Giải Base64</button>
          <button type="button" class="vtk-mini-chip" data-vtk-dev="url-enc">URL Encode</button>
          <button type="button" class="vtk-mini-chip" data-vtk-dev="sha256">Băm SHA-256</button>
        </div>
        <div class="vtk-grid2">
          <div class="vtk-sheet">
            <label for="vtk-dev-in">Dữ liệu đầu vào (JSON / JWT / Chuỗi UTF-8 — xử lý 100% trên máy bạn)</label>
            <textarea id="vtk-dev-in" rows="5" spellcheck="false" style="font-family:ui-monospace,Consolas,monospace;font-size:12px" placeholder="Dán JSON, JWT token hoặc chuỗi cần mã hóa...">${esc(st.devInput)}</textarea>
          </div>
          <div class="vtk-sheet">
            <label for="vtk-dev-out">Kết quả xử lý</label>
            <textarea id="vtk-dev-out" rows="5" readonly spellcheck="false" style="font-family:ui-monospace,Consolas,monospace;font-size:12px" placeholder="Kết quả JSON / Payload JWT / Hash SHA-256 sẽ hiển thị tại đây...">${esc(st.devOutput)}</textarea>
          </div>
        </div>
        <div class="vtk-pass-display" style="margin-top:9px">
          <input readonly value="${esc(st.devUuid)}" id="vtk-dev-uuid" aria-label="UUID v4 ngẫu nhiên">
          <button type="button" class="vtk-mini-chip" data-vtk-dev="uuid-new">Tạo UUID v4</button>
          <button type="button" class="vtk-mini-chip" data-vtk-dev="copy-uuid">Chép UUID</button>
          <button type="button" class="vtk-mini-chip primary" data-vtk-dev="copy-out">Chép kết quả</button>
        </div>
      </div>`;
    }

    const strength = evaluatePasswordStrength(st.checkPass || st.genPass);
    const mm = String(Math.floor(st.pomoLeft / 60)).padStart(2, '0');
    const ss = String(st.pomoLeft % 60).padStart(2, '0');
    const total = Math.max(1, st.pomoMins * 60);
    const circum = 2 * Math.PI * 52;
    const offset = circum * (1 - st.pomoLeft / total);

    return `<div class="vtk-panel">
      <div class="vtk-grid2">
        <div>
          <div class="vtk-field">
            <label>Mật khẩu ngẫu nhiên an toàn (WebCrypto)</label>
            <div class="vtk-pass-display">
              <input readonly value="${esc(st.genPass)}" id="vtk-gen-pass-inp">
              <button type="button" class="vtk-mini-chip primary" data-vtk-act="copy-pass">Sao chép</button>
            </div>
          </div>
          <div class="vtk-chip-row" style="margin-bottom:12px">
            <button type="button" class="vtk-mini-chip" data-vtk-pass="12">12 ký tự</button>
            <button type="button" class="vtk-mini-chip" data-vtk-pass="16">16 ký tự</button>
            <button type="button" class="vtk-mini-chip" data-vtk-pass="24">24 ký tự</button>
            <button type="button" class="vtk-mini-chip" data-vtk-pass="phrase">Cụm từ dễ nhớ</button>
          </div>
          <div class="vtk-field">
            <label>Kiểm tra độ mạnh mật khẩu bất kỳ (chỉ đo trên máy bạn)</label>
            <input id="vtk-check-pass" type="text" value="${esc(st.checkPass)}" placeholder="Gõ thử mật khẩu để đo thời gian dò phá...">
          </div>
          <div class="vtk-strength-bars" id="vtk-pass-bars">
            ${[1, 2, 3, 4].map(i => `<i style="background:${i <= strength.segs ? strength.color : 'rgba(148,163,184,.2)'}"></i>`).join('')}
          </div>
          <div id="vtk-pass-meter" style="font-size:12px;color:${strength.color};margin-top:5px">
            <b>${esc(strength.label)}</b> · Ước tính dò phá: <b>${esc(strength.crack)}</b>
          </div>
        </div>

        <div class="vtk-pomo-card">
          <div class="vtk-chip-row" style="justify-content:center">
            ${[[15, '15 phút'], [25, '25 phút'], [45, '45 phút'], [5, 'Nghỉ 5p']].map(([m, lbl]) =>
              `<button type="button" class="vtk-mini-chip ${st.pomoMins === m ? 'primary' : ''}" data-vtk-pomo-set="${m}">${lbl}</button>`
            ).join('')}
          </div>
          <div class="vtk-pomo-ring-wrap">
            <svg viewBox="0 0 120 120" class="vtk-pomo-svg" aria-hidden="true">
              <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(148,163,184,.16)" stroke-width="6"/>
              <circle id="vtk-pomo-ring" cx="60" cy="60" r="52" fill="none" stroke="#f59e0b" stroke-width="6" stroke-linecap="round"
                stroke-dasharray="${circum.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 60 60)"/>
            </svg>
            <div id="vtk-pomo-clock" class="vtk-pomo-time">${mm}:${ss}</div>
          </div>
          <div class="vtk-action-row" style="justify-content:center">
            <button type="button" class="btn main" data-vtk-act="pomo-toggle">${st.pomoRunning ? 'Tạm dừng' : 'Bắt đầu tập trung'}</button>
            <button type="button" class="btn" data-vtk-act="pomo-reset">Đặt lại</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  function paint() {
    modal.innerHTML = `
      <div class="jduel-box vtk-box glass">
        <div class="jduel-head">
          <div>
            <span class="vtk-calm-kicker">Tiện ích thực tế · Không cần tài khoản</span>
            <h3>Trung tâm tiện ích nhanh</h3>
          </div>
          <div class="rgame-head-right">
            <button type="button" class="jduel-close" data-vtk-close aria-label="Đóng">×</button>
          </div>
        </div>
        <div class="vtk-tabs" role="tablist">
          ${TABS.map(([id, iconKey, lbl]) => `<button type="button" class="vtk-tab ${st.tab === id ? 'active' : ''}" data-vtk-tab="${id}"><span class="vtk-tab-ico">${SVG_ICONS[iconKey]}</span><span>${lbl}</span></button>`).join('')}
        </div>
        ${st.notice ? `<p class="vtk-toast-bar">${esc(st.notice)}</p>` : ''}
        ${renderPanelBody()}
      </div>
    `;

    linkOrphanLabels(modal);  }

  function refreshQrPreviewInPlace() {
    const box = modal.querySelector('#vtk-qr-preview');
    if (box) box.innerHTML = renderQrLiveCardInner();
  }

  function exportCanvasPng(canvas, fileName) {
    canvas.toBlob(blob => {
      if (!blob) return;
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 2000);
    }, 'image/png');
  }

  modal.addEventListener('click', async e => {
    if (e.target === modal || e.target.closest('[data-vtk-close]')) {
      modal.classList.remove('open');
      return;
    }
    const tabBtn = e.target.closest('[data-vtk-tab]');
    if (tabBtn) {
      st.tab = tabBtn.dataset.vtkTab;
      st.notice = '';
      playArcadeTone('tap');
      paint();
      return;
    }
    const qrModeBtn = e.target.closest('[data-vtk-qrmode]');
    if (qrModeBtn) {
      st.qrMode = qrModeBtn.dataset.vtkQrmode;
      st.notice = '';
      playArcadeTone('tap');
      paint();
      return;
    }
    const amtChip = e.target.closest('[data-vtk-amt]');
    if (amtChip) {
      const v = Number(amtChip.dataset.vtkAmt) || 0;
      st.bankAmt = v > 0 ? String(v) : '';
      const inp = modal.querySelector('#vtk-bank-amt');
      if (inp) inp.value = st.bankAmt;
      playArcadeTone('tap');
      refreshQrPreviewInPlace();
      return;
    }
    const fgChip = e.target.closest('[data-vtk-qrfg]');
    if (fgChip) {
      st.qrFg = fgChip.dataset.vtkQrfg;
      playArcadeTone('tap');
      paint();
      return;
    }
    const wmChip = e.target.closest('[data-vtk-wm]');
    if (wmChip) {
      st.imgWatermark = wmChip.dataset.vtkWm;
      playArcadeTone('tap');
      if (st.imgSourceFile) await processImageStudio();
      paint();
      return;
    }
    const fxPick = e.target.closest('[data-vtk-fxpick]');
    if (fxPick) {
      st.fxCode = fxPick.dataset.vtkFxpick;
      const [, rate] = FX_RATES_VND[st.fxCode] || FX_RATES_VND.USD;
      st.fxVndAmt = st.fxForeignAmt * rate;
      playArcadeTone('tap');
      paint();
      return;
    }
    const aiTaskBtn = e.target.closest('[data-vtk-aitask]');
    if (aiTaskBtn) {
      st.aiTask = aiTaskBtn.dataset.vtkAitask;
      playArcadeTone('tap');
      paint();
      return;
    }
    const passBtn = e.target.closest('[data-vtk-pass]');
    if (passBtn) {
      const p = passBtn.dataset.vtkPass;
      st.genPass = p === 'phrase' ? generateMemorablePassphrase() : generateSecurePassword(Number(p) || 16);
      playArcadeTone('tap');
      paint();
      return;
    }
    const txtBtn = e.target.closest('[data-vtk-txt]');
    if (txtBtn) {
      const k = txtBtn.dataset.vtkTxt;
      if (k === 'clean') st.noteText = st.noteText.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      else if (k === 'upper') st.noteText = st.noteText.toUpperCase();
      else if (k === 'title') st.noteText = st.noteText.toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase());
      else if (k === 'ascii') st.noteText = stripViAccents(st.noteText);
      else if (k === 'copy') {
        await navigator.clipboard?.writeText(st.noteText || '');
        st.notice = 'Đã sao chép văn bản vào bộ nhớ tạm.';
      }
      persist();
      playArcadeTone('tap');
      paint();
      return;
    }
    const pomoSet = e.target.closest('[data-vtk-pomo-set]');
    if (pomoSet) {
      st.pomoMins = Number(pomoSet.dataset.vtkPomoSet) || 25;
      st.pomoLeft = st.pomoMins * 60;
      st.pomoRunning = false;
      playArcadeTone('tap');
      paint();
      return;
    }

    const devBtn = e.target.closest('[data-vtk-dev]');
    if (devBtn) {
      const op = devBtn.dataset.vtkDev;
      const raw = String(st.devInput || '');
      try {
        if (op === 'json-pretty') {
          st.devOutput = JSON.stringify(JSON.parse(raw), null, 2);
          st.notice = '✓ JSON hợp lệ — đã căn lề chuẩn 2 khoảng trắng.';
        } else if (op === 'json-min') {
          st.devOutput = JSON.stringify(JSON.parse(raw));
          st.notice = `✓ Đã nén gọn JSON (${st.devOutput.length} ký tự).`;
        } else if (op === 'jwt-decode') {
          const parts = raw.trim().split('.');
          if (parts.length < 2) throw new Error('Chuỗi không đúng định dạng JWT (header.payload.signature).');
          const decB64Url = s => {
            const pad = s.replace(/-/g, '+').replace(/_/g, '/');
            const bin = atob(pad + '='.repeat((4 - (pad.length % 4)) % 4));
            return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
          };
          const header = decB64Url(parts[0]);
          const payload = decB64Url(parts[1]);
          const meta = {};
          if (typeof payload.iat === 'number') meta.issuedAt = new Date(payload.iat * 1000).toISOString();
          if (typeof payload.exp === 'number') meta.expiresAt = new Date(payload.exp * 1000).toISOString();
          st.devOutput = JSON.stringify({ header, payload, ...(Object.keys(meta).length ? { timestamps: meta } : {}) }, null, 2);
          st.notice = '✓ Đã giải mã JWT cục bộ an toàn (không gửi lên mạng).';
        } else if (op === 'b64-enc') {
          const bytes = new TextEncoder().encode(raw);
          let bin = '';
          bytes.forEach(b => { bin += String.fromCharCode(b); });
          st.devOutput = btoa(bin);
          st.notice = '✓ Đã mã hóa Base64 (hỗ trợ đầy đủ tiếng Việt UTF-8).';
        } else if (op === 'b64-dec') {
          const bin = atob(raw.trim());
          st.devOutput = new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
          st.notice = '✓ Đã giải mã Base64 sang UTF-8.';
        } else if (op === 'url-enc') {
          st.devOutput = encodeURIComponent(raw);
          st.notice = '✓ Đã mã hóa URL Component.';
        } else if (op === 'sha256') {
          const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
          st.devOutput = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
          st.notice = '✓ Đã tính mã băm SHA-256 (WebCrypto).';
        } else if (op === 'uuid-new') {
          st.devUuid = typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : generateSecurePassword(32);
          st.notice = '✓ Đã sinh UUID v4 mới.';
        } else if (op === 'copy-uuid') {
          await navigator.clipboard?.writeText(st.devUuid);
          st.notice = '✓ Đã sao chép UUID v4.';
        } else if (op === 'copy-out') {
          await navigator.clipboard?.writeText(st.devOutput || '');
          st.notice = '✓ Đã sao chép kết quả Dev Studio.';
        }
      } catch (err) {
        st.devOutput = '⚠ Lỗi dữ liệu: ' + (err?.message || 'Định dạng chưa hợp lệ.');
        st.notice = 'Dữ liệu đầu vào chưa đúng định dạng yêu cầu.';
      }
      playArcadeTone('tap');
      paint();
      return;
    }

    const actBtn = e.target.closest('[data-vtk-act]');
    if (!actBtn) return;
    const act = actBtn.dataset.vtkAct;

    if (act === 'qr-dl-card' || act === 'qr-dl-raw') {
      const canvas = renderStyledQrSheetCanvas(act === 'qr-dl-raw');
      const fn = st.qrMode === 'vietqr' ? 'the-vietqr-tuspace.png' : st.qrMode === 'wifi' ? 'the-wifi-tuspace.png' : 'qr-tuspace.png';
      exportCanvasPng(canvas, fn);
      st.notice = 'Đã tải ảnh .PNG sắc nét về thiết bị.';
      playArcadeTone('chip');
      paint();
    } else if (act === 'qr-copy-card') {
      const canvas = renderStyledQrSheetCanvas(false);
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      if (blob && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        st.notice = 'Đã sao chép thẻ QR — mở Zalo hoặc Messenger bấm Ctrl+V để gửi ngay.';
      } else {
        exportCanvasPng(canvas, 'the-qr-tuspace.png');
        st.notice = 'Đã lưu ảnh thẻ QR .PNG về máy.';
      }
      playArcadeTone('chip');
      paint();
    } else if (act === 'ai-paste') {
      try {
        const clip = await navigator.clipboard.readText();
        if (clip) { st.aiInput = clip; paint(); }
      } catch {
        st.notice = 'Hãy nhấn Ctrl+V trực tiếp vào ô văn bản gốc.';
        paint();
      }
    } else if (act === 'ai-clear') {
      st.aiInput = '';
      st.aiOutput = '';
      paint();
    } else if (act === 'ai-use-as-input') {
      st.aiInput = st.aiOutput;
      st.aiOutput = '';
      paint();
    } else if (act === 'ai-run') {
      await runAiQuickTool();
    } else if (act === 'ai-copy') {
      await navigator.clipboard?.writeText(st.aiOutput || '');
      st.notice = 'Đã sao chép kết quả biên tập.';
      playArcadeTone('chip');
      paint();
    } else if (act === 'img-copy') {
      if (st.imgResult?.blob && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        try {
          const pngCanvas = document.createElement('canvas');
          const bmp = await createImageBitmap(st.imgResult.blob);
          pngCanvas.width = bmp.width;
          pngCanvas.height = bmp.height;
          pngCanvas.getContext('2d').drawImage(bmp, 0, 0);
          bmp.close?.();
          const pngBlob = await new Promise(r => pngCanvas.toBlob(r, 'image/png'));
          if (pngBlob) {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
            st.notice = 'Đã sao chép ảnh đã xử lý vào bộ nhớ tạm.';
            playArcadeTone('chip');
            paint();
          }
        } catch {}
      }
    } else if (act === 'voice-rec') {
      toggleSpeechDictation();
    } else if (act === 'voice-tts') {
      if ('speechSynthesis' in window && st.noteText.trim()) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(st.noteText.slice(0, 1400));
        u.lang = st.voiceLang;
        window.speechSynthesis.speak(u);
        st.notice = 'Đang phát giọng đọc văn bản...';
        paint();
      }
    } else if (act === 'note-dl') {
      const u = URL.createObjectURL(new Blob([st.noteText || ''], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = u;
      a.download = 'ghi-chu-tuspace.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
    } else if (act === 'copy-pass') {
      await navigator.clipboard?.writeText(st.genPass);
      st.notice = 'Đã sao chép mật khẩu vào bộ nhớ tạm.';
      playArcadeTone('chip');
      paint();
    } else if (act === 'pomo-toggle') {
      st.pomoRunning = !st.pomoRunning;
      playArcadeTone('tap');
      paint();
    } else if (act === 'pomo-reset') {
      st.pomoRunning = false;
      st.pomoLeft = st.pomoMins * 60;
      playArcadeTone('tap');
      paint();
    }
  });

  modal.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'vtk-qr-text') { st.qrText = t.value; persist(); refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-bank-acc') { st.bankAcc = t.value; persist(); refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-bank-holder') { st.bankHolder = t.value; persist(); refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-bank-amt') { st.bankAmt = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-bank-note') { st.bankNote = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-wifi-ssid') { st.wifiSsid = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-wifi-pass') { st.wifiPass = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-qr-fg') { st.qrFg = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-ai-input') st.aiInput = t.value;
    if (t.id === 'vtk-dev-in') st.devInput = t.value;
    if (t.id === 'vtk-img-wm') st.imgWatermark = t.value;
    if (t.id === 'vtk-img-q') {
      st.imgQuality = Number(t.value) || 86;
      const lbl = modal.querySelector('#vtk-img-q-lbl');
      if (lbl) lbl.textContent = st.imgQuality + '%';
    }
    if (t.id === 'vtk-note-area') {
      st.noteText = t.value;
      persist();
      const w = st.noteText.trim() ? st.noteText.trim().split(/\s+/).length : 0;
      const sec = Math.max(1, Math.ceil(w / 3.5));
      const stat = modal.querySelector('#vtk-note-stat');
      if (stat) stat.textContent = `${w} từ · ${st.noteText.length} ký tự · ~${sec}s đọc`;
    }
    if (t.id === 'vtk-fx-foreign') {
      st.fxForeignAmt = Math.max(0, Number(t.value) || 0);
      const [, rate] = FX_RATES_VND[st.fxCode] || FX_RATES_VND.USD;
      st.fxVndAmt = st.fxForeignAmt * rate;
      const vndInp = modal.querySelector('#vtk-fx-vnd');
      if (vndInp) vndInp.value = String(Math.round(st.fxVndAmt));
    }
    if (t.id === 'vtk-fx-vnd') {
      st.fxVndAmt = Math.max(0, Number(t.value) || 0);
      const [, rate] = FX_RATES_VND[st.fxCode] || FX_RATES_VND.USD;
      st.fxForeignAmt = Number((st.fxVndAmt / rate).toFixed(2));
      const forInp = modal.querySelector('#vtk-fx-foreign');
      if (forInp) forInp.value = String(st.fxForeignAmt);
    }
    if (t.id === 'vtk-unit-val') {
      st.unitVal = Number(t.value) || 0;
      const uOut = modal.querySelector('#vtk-unit-out');
      if (uOut) uOut.innerHTML = renderConvertedUnit();
    }
    if (t.id === 'vtk-check-pass') {
      st.checkPass = t.value;
      const s = evaluatePasswordStrength(st.checkPass || st.genPass);
      const meter = modal.querySelector('#vtk-pass-meter');
      if (meter) {
        meter.style.color = s.color;
        meter.innerHTML = `<b>${esc(s.label)}</b> · Ước tính dò phá: <b>${esc(s.crack)}</b>`;
      }
      const bars = modal.querySelector('#vtk-pass-bars');
      if (bars) {
        bars.innerHTML = [1, 2, 3, 4].map(i => `<i style="background:${i <= s.segs ? s.color : 'rgba(148,163,184,.2)'}"></i>`).join('');
      }
    }
  });

  modal.addEventListener('change', async e => {
    const t = e.target;
    if (t.id === 'vtk-bank-bin') { st.bankBin = t.value; persist(); refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-voice-lang') st.voiceLang = t.value;
    if (t.id === 'vtk-unit-type') { st.unitType = t.value; paint(); }
    if (t.id === 'vtk-img-file') {
      const f = t.files?.[0];
      if (f) {
        st.imgSourceFile = f;
        await processImageStudio();
        playArcadeTone('chip');
        paint();
      }
    }
    if (t.id === 'vtk-img-fmt' || t.id === 'vtk-img-crop' || t.id === 'vtk-img-q' || t.id === 'vtk-img-wm') {
      if (t.id === 'vtk-img-fmt') st.imgFmt = t.value;
      if (t.id === 'vtk-img-crop') st.imgCrop = t.value;
      if (st.imgSourceFile) {
        await processImageStudio();
        paint();
      }
    }
  });

  // Drag & drop + Clipboard image paste for Image Studio
  modal.addEventListener('dragover', e => {
    if (st.tab === 'image') e.preventDefault();
  });
  modal.addEventListener('drop', async e => {
    if (st.tab !== 'image') return;
    const f = [...(e.dataTransfer?.files || [])].find(x => x.type.startsWith('image/'));
    if (f) {
      e.preventDefault();
      st.imgSourceFile = f;
      await processImageStudio();
      playArcadeTone('chip');
      paint();
    }
  });
  document.addEventListener('paste', async e => {
    if (!modal.classList.contains('open') || st.tab !== 'image') return;
    const item = [...(e.clipboardData?.items || [])].find(x => x.type.startsWith('image/'));
    const f = item?.getAsFile?.();
    if (f) {
      e.preventDefault();
      st.imgSourceFile = f;
      await processImageStudio();
      st.notice = 'Đã nhận ảnh dán từ bộ nhớ tạm.';
      playArcadeTone('chip');
      paint();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) modal.classList.remove('open');
  });

  openToolkitFn = (tab = 'qr') => {
    if (TABS.some(t => t[0] === tab)) st.tab = tab;
    st.notice = '';
    paint();
    modal.classList.add('open');
    playArcadeTone('card');
  };

  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-open-visitor-toolkit]');
    if (trigger) {
      e.preventDefault();
      openToolkitFn(trigger.dataset.openVisitorToolkit || 'qr');
    }
  });
}
