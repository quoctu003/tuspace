// Visitor Quick Toolkit ("Tiện Ích Thực Tế Bỏ Túi — Dùng Ngay Không Cần Đăng Nhập")
// 1) QR Studio PNG HD: Link/Text + Auto Wi-Fi + Official Napas 247 VietQR Bank Transfer -> 1024px PNG & Copy
// 2) AI Quick Studio: 1-Click Summarize, Translate (VI<->EN/JP/KR), Polite Email Rewrite & Grammar Polish via Gemini
// 3) Smart Image Studio: Compress (WebP/JPG/PNG), Crop (Original / 1:1 Avatar / 3x4 ID) & ID-Safety Watermark
// 4) Voice <-> Text Studio & Auto-Saved Scratchpad (Speech-to-Text VI/EN, Text-to-Speech, Word Count & .TXT Export)
// 5) Global Converter & World Clock: Multi-Currency <-> VND, Everyday Units (cm/in, kg/lb, °C/°F, Gold) & 6 Timezones
// 6) Security & Focus: WebCrypto Password Generator, Local Crack-Time Strength Meter & Pomodoro Focus Timer

import { renderQrCanvas, renderQrImgHtml } from './qr-svg.js';
import { playArcadeTone } from './royal-games.js?v=3d44';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = (n, maxFrac = 2) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: maxFrac }).format(Number(n) || 0);
const fmtBytes = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';

const STORAGE_KEY = 'tuspace-visitor-toolkit-v2';

const TABS = [
  ['qr', '📱', 'QR & VietQR'],
  ['ai', '✨', 'AI Viết & Dịch'],
  ['image', '🖼️', 'Ảnh & Đóng Dấu'],
  ['voice', '🎙️', 'Giọng Nói & Nháp'],
  ['convert', '🌍', 'Tiền Tệ & Giờ'],
  ['sec', '🔐', 'Bảo Mật & Giờ Học']
];

const VIETQR_BANKS = [
  ['970436', 'Vietcombank (VCB)'],
  ['970422', 'MB Bank (Quân Đội)'],
  ['970407', 'Techcombank (TCB)'],
  ['970415', 'VietinBank (CTG)'],
  ['970418', 'BIDV'],
  ['970416', 'ACB'],
  ['970423', 'TPBank'],
  ['970432', 'VPBank'],
  ['970403', 'Sacombank'],
  ['970405', 'Agribank']
];

const FX_RATES_VND = {
  USD: ['🇺🇸 USD (Đô la Mỹ)', 25450],
  EUR: ['🇪🇺 EUR (Euro)', 27600],
  JPY: ['🇯🇵 JPY (Yên Nhật)', 170],
  KRW: ['🇰🇷 KRW (Won Hàn)', 18.4],
  CNY: ['🇨🇳 CNY (Nhân dân tệ)', 3530],
  SGD: ['🇸🇬 SGD (Đô Singapore)', 19050],
  AUD: ['🇦🇺 AUD (Đô Úc)', 16650],
  THB: ['🇹🇭 THB (Baht Thái)', 745]
};

function stripViAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9 .,-]/g, '')
    .trim();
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
  const cleanNote = stripViAccents(note).slice(0, 50);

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

function evaluatePasswordStrength(pw) {
  const s = String(pw || '');
  if (!s) return { label: 'Nhập mật khẩu để kiểm tra', color: '#94a3b8', pct: 0, crack: '—' };
  let pool = 0;
  if (/[a-z]/.test(s)) pool += 26;
  if (/[A-Z]/.test(s)) pool += 26;
  if (/\d/.test(s)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(s)) pool += 32;
  const bits = Math.round(s.length * Math.log2(Math.max(2, pool)));
  const guessesPerSec = 1e10; // Modern GPU cluster offline hash rate
  const secs = Math.pow(2, bits) / guessesPerSec;
  let crack = 'Tức thì (< 1 giây)';
  if (secs >= 31536000 * 1000) crack = 'Hàng thiên niên kỷ';
  else if (secs >= 31536000) crack = `~${Math.round(secs / 31536000)} năm`;
  else if (secs >= 86400) crack = `~${Math.round(secs / 86400)} ngày`;
  else if (secs >= 3600) crack = `~${Math.round(secs / 3600)} giờ`;
  else if (secs >= 60) crack = `~${Math.round(secs / 60)} phút`;
  else if (secs >= 1) crack = `~${Math.round(secs)} giây`;

  if (bits >= 78) return { label: `Rất mạnh (${bits} bit)`, color: '#34d399', pct: 100, crack };
  if (bits >= 56) return { label: `Khá an toàn (${bits} bit)`, color: '#38bdf8', pct: 72, crack };
  if (bits >= 38) return { label: `Trung bình (${bits} bit)`, color: '#fbbf24', pct: 45, crack };
  return { label: `Yếu — dễ bị dò (${bits} bit)`, color: '#fb7185', pct: 20, crack };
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
    qrMode: 'link', // 'link' | 'vietqr' | 'wifi'
    qrText: 'https://tuspace.onrender.com',
    bankBin: '970436',
    bankAcc: '',
    bankAmt: '',
    bankNote: '',
    wifiSsid: '',
    wifiPass: '',
    qrFg: '#09122c',
    qrBg: '#ffffff',
    // 2. AI Quick Studio
    aiInput: '',
    aiTask: 'summary', // 'summary' | 'vi_en' | 'email' | 'polish'
    aiOutput: '',
    aiBusy: false,
    // 3. Smart Image & ID Watermark
    imgFmt: 'image/webp',
    imgQuality: 85,
    imgCrop: 'orig', // 'orig' | 'square' | 'id34' | 'hd1280'
    imgWatermark: '',
    imgSourceFile: null,
    imgResult: null,
    // 4. Voice <-> Text & Scratchpad
    noteText: '',
    voiceLang: 'vi-VN',
    listening: false,
    // 5. Currency, Units & World Clock
    fxCode: 'USD',
    fxAmount: 100,
    fxDir: 'to_vnd', // 'to_vnd' | 'from_vnd'
    unitType: 'len', // 'len' | 'weight' | 'temp' | 'gold'
    unitVal: 10,
    // 6. Security & Pomodoro
    genPass: generateSecurePassword(16),
    checkPass: '',
    pomoMins: 25,
    pomoLeft: 25 * 60,
    pomoRunning: false
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.qrText === 'string' && saved.qrText) st.qrText = saved.qrText;
      if (typeof saved.bankBin === 'string') st.bankBin = saved.bankBin;
      if (typeof saved.bankAcc === 'string') st.bankAcc = saved.bankAcc;
      if (typeof saved.noteText === 'string') st.noteText = saved.noteText;
    }
  } catch {}

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        qrText: st.qrText,
        bankBin: st.bankBin,
        bankAcc: st.bankAcc,
        noteText: st.noteText
      }));
    } catch {}
  }

  function currentQrPayload() {
    if (st.qrMode === 'vietqr') {
      return buildVietQrPayload(st.bankBin, st.bankAcc || '0123456789', st.bankAmt, st.bankNote);
    }
    if (st.qrMode === 'wifi') {
      const s = (st.wifiSsid || 'Ten_WiFi').replace(/([\\;,:"])/g, '\\$1');
      const p = (st.wifiPass || '').replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${p ? 'WPA' : 'nopass'};S:${s};P:${p};;`;
    }
    return st.qrText || 'https://tuspace.onrender.com';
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
      outW = outH = Math.min(1024, side);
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

    // Optional protective diagonal watermark (great for CCCD / ID document protection!)
    const wm = st.imgWatermark.trim();
    if (wm) {
      ctx.save();
      const fontSize = Math.max(16, Math.round(Math.min(outW, outH) * 0.042));
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.lineWidth = Math.max(1.5, fontSize * 0.08);
      ctx.textAlign = 'center';
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate(-Math.PI / 6);
      const stepY = fontSize * 4.2;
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
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'anh-tuspace';
    const savedPct = Math.round((1 - blob.size / Math.max(1, file.size)) * 100);
    st.imgResult = {
      name: `${baseName}-tuspace.${ext}`,
      origSize: file.size,
      newSize: blob.size,
      dims: `${outW}×${outH}`,
      savedPct,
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
      summary: 'Hãy tóm tắt thật súc tích, rõ ràng các ý cốt lõi nhất của nội dung sau bằng gạch đầu dòng ngắn gọn:',
      vi_en: 'Nếu văn bản sau là Tiếng Việt hãy dịch sang Tiếng Anh tự nhiên, chuẩn xác nhất; nếu là ngoại ngữ hãy dịch sang Tiếng Việt mượt mà nhất:',
      email: 'Hãy viết lại nội dung sau thành một email hoặc tin nhắn công việc lịch sự, tinh tế, chuyên nghiệp và thuyết phục:',
      polish: 'Hãy sửa mọi lỗi chính tả, ngữ pháp và biên tập lại đoạn văn sau cho trôi chảy, sáng rõ mà vẫn giữ nguyên ý gốc:'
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
      if (!res.ok) throw new Error(data.error || 'Chưa kết nối được AI');
      st.aiOutput = String(data.text || '').trim();
      playArcadeTone('win');
    } catch (err) {
      st.notice = '⚠️ ' + (err.message || 'Kết nối AI đang bận, hãy thử lại sau vài giây.');
    } finally {
      st.aiBusy = false;
      paint();
    }
  }

  let activeRec = null;
  function toggleSpeechDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      st.notice = 'Trình duyệt này chưa hỗ trợ nhận diện giọng nói trực tiếp (hãy dùng Chrome / Edge / Safari).';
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
      st.notice = '🎙 Đang lắng nghe... Hãy nói vào micro của bạn!';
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
        st.notice = '✓ Đã chuyển giọng nói thành văn bản!';
        paint();
      };
      rec.onerror = () => {
        activeRec = null;
        st.listening = false;
        st.notice = 'Không thu được giọng nói — hãy kiểm tra quyền Micro của trình duyệt.';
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
    if (!st.pomoRunning) return;
    st.pomoLeft = Math.max(0, st.pomoLeft - 1);
    const disp = modal.querySelector('#vtk-pomo-clock');
    if (disp) {
      disp.textContent = `${String(Math.floor(st.pomoLeft / 60)).padStart(2, '0')}:${String(st.pomoLeft % 60).padStart(2, '0')}`;
    }
    if (st.pomoLeft === 0) {
      st.pomoRunning = false;
      playArcadeTone('win');
      st.notice = `🔔 Hoàn thành ${st.pomoMins} phút tập trung sâu! Hãy đứng dậy vươn vai nghỉ ngơi nhé!`;
      if (modal.classList.contains('open')) paint();
    }
  }, 1000);

  function renderWorldClocks() {
    const zones = [
      ['🇻🇳 Việt Nam', 'Asia/Ho_Chi_Minh'],
      ['🇯🇵 Tokyo', 'Asia/Tokyo'],
      ['🇰🇷 Seoul', 'Asia/Seoul'],
      ['🇸🇬 Singapore', 'Asia/Singapore'],
      ['🇬🇧 London', 'Europe/London'],
      ['🇺🇸 New York', 'America/New_York']
    ];
    const now = new Date();
    return zones.map(([lbl, tz]) => {
      let t = '';
      try {
        t = new Intl.DateTimeFormat('vi-VN', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
      } catch { t = '--:--'; }
      return `<div class="vtk-list-row" style="margin:0"><span>${lbl}</span><b style="color:#fde68a;font-variant-numeric:tabular-nums">${t}</b></div>`;
    }).join('');
  }

  function renderConvertedUnit() {
    const v = Number(st.unitVal) || 0;
    if (st.unitType === 'len') {
      return `${fmtNum(v)} cm = <b>${fmtNum(v / 2.54)} inch</b> · ${fmtNum(v)} inch = <b>${fmtNum(v * 2.54)} cm</b> · ${fmtNum(v)} km = <b>${fmtNum(v * 0.621371)} dặm (miles)</b>`;
    }
    if (st.unitType === 'weight') {
      return `${fmtNum(v)} kg = <b>${fmtNum(v * 2.20462)} lb (pound)</b> · ${fmtNum(v)} lb = <b>${fmtNum(v / 2.20462)} kg</b>`;
    }
    if (st.unitType === 'temp') {
      return `${fmtNum(v)} °C = <b>${fmtNum(v * 9 / 5 + 32, 1)} °F</b> · ${fmtNum(v)} °F = <b>${fmtNum((v - 32) * 5 / 9, 1)} °C</b>`;
    }
    return `${fmtNum(v)} lượng (cây) vàng = <b>${fmtNum(v * 10)} chỉ</b> = <b>${fmtNum(v * 37.5, 2)} gram</b> = <b>${fmtNum(v * 1.20565, 3)} troy oz</b>`;
  }

  function renderPanelBody() {
    if (st.tab === 'qr') {
      const payload = currentQrPayload();
      return `<div class="vtk-panel">
        <div class="rg-pills" style="margin-bottom:10px">
          <button type="button" class="rg-pill ${st.qrMode === 'link' ? 'active' : ''}" data-vtk-qrmode="link">🔗 Link / Văn Bản</button>
          <button type="button" class="rg-pill ${st.qrMode === 'vietqr' ? 'active' : ''}" data-vtk-qrmode="vietqr">💳 QR Ngân Hàng (VietQR)</button>
          <button type="button" class="rg-pill ${st.qrMode === 'wifi' ? 'active' : ''}" data-vtk-qrmode="wifi">📶 Wi-Fi Tự Kết Nối</button>
        </div>
        ${st.qrMode === 'link' ? `
          <div class="vtk-field"><label>Liên kết hoặc nội dung mã QR</label><input id="vtk-qr-text" value="${esc(st.qrText)}" maxlength="240" placeholder="https://..."></div>
        ` : st.qrMode === 'vietqr' ? `
          <div class="vtk-grid2">
            <div class="vtk-field">
              <label>Ngân hàng thụ hưởng (Napas 247)</label>
              <select id="vtk-bank-bin">${VIETQR_BANKS.map(([bin, name]) => `<option value="${bin}" ${st.bankBin === bin ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select>
            </div>
            <div class="vtk-field"><label>Số tài khoản nhận</label><input id="vtk-bank-acc" value="${esc(st.bankAcc)}" maxlength="24" placeholder="Nhập số tài khoản..."></div>
          </div>
          <div class="vtk-grid2">
            <div class="vtk-field"><label>Số tiền VNĐ (để trống nếu tùy người chuyển)</label><input id="vtk-bank-amt" type="number" min="0" step="1000" value="${esc(st.bankAmt)}" placeholder="Ví dụ: 150000"></div>
            <div class="vtk-field"><label>Nội dung chuyển khoản</label><input id="vtk-bank-note" value="${esc(st.bankNote)}" maxlength="50" placeholder="Ví dụ: Thanh toan don hang"></div>
          </div>
        ` : `
          <div class="vtk-grid2">
            <div class="vtk-field"><label>Tên mạng Wi-Fi (SSID)</label><input id="vtk-wifi-ssid" value="${esc(st.wifiSsid)}" maxlength="64" placeholder="Ví dụ: Cafe_Tang_2"></div>
            <div class="vtk-field"><label>Mật khẩu Wi-Fi</label><input id="vtk-wifi-pass" value="${esc(st.wifiPass)}" maxlength="64" placeholder="Nhập mật khẩu Wi-Fi..."></div>
          </div>
        `}
        <div class="vtk-grid2">
          <div class="vtk-field"><label>Màu nét QR</label><input id="vtk-qr-fg" type="color" value="${esc(st.qrFg)}" style="height:36px;padding:3px"></div>
          <div class="vtk-field"><label>Màu nền QR</label><input id="vtk-qr-bg" type="color" value="${esc(st.qrBg)}" style="height:36px;padding:3px"></div>
        </div>
        <div class="vtk-qr-stage">
          <div class="vtk-qr-frame" id="vtk-qr-preview">${renderQrImgHtml(payload, { fg: st.qrFg, bg: st.qrBg, displaySize: 146 })}</div>
          <div style="display:grid;gap:8px;flex:1;min-width:170px">
            <button type="button" class="btn main" data-vtk-act="qr-dl-png">⬇ Xuất Ảnh QR .PNG (HD)</button>
            <button type="button" class="btn" data-vtk-act="qr-copy-png">📋 Sao Chép Ảnh Dán Zalo</button>
            <small style="color:#94a3b8;font-size:11.5px">${st.qrMode === 'vietqr' ? 'Chuẩn EMVCo Napas 247 — quét được trên mọi ứng dụng Ngân hàng & MoMo.' : 'Ảnh PNG độ nét cao 1024×1024 — nhấn giữ hoặc tải về dùng ngay.'}</small>
          </div>
        </div>
      </div>`;
    }

    if (st.tab === 'ai') {
      return `<div class="vtk-panel">
        <div class="rg-pills" style="margin-bottom:9px">
          <button type="button" class="rg-pill ${st.aiTask === 'summary' ? 'active' : ''}" data-vtk-aitask="summary">📝 Tóm Tắt Ý Chính</button>
          <button type="button" class="rg-pill ${st.aiTask === 'vi_en' ? 'active' : ''}" data-vtk-aitask="vi_en">🌐 Dịch Việt ↔ Anh</button>
          <button type="button" class="rg-pill ${st.aiTask === 'email' ? 'active' : ''}" data-vtk-aitask="email">💼 Viết Lại Lịch Sự</button>
          <button type="button" class="rg-pill ${st.aiTask === 'polish' ? 'active' : ''}" data-vtk-aitask="polish">✅ Chuẩn Hóa Câu Từ</button>
        </div>
        <div class="vtk-field">
          <label>Dán văn bản, tin nhắn, bài báo hoặc email cần xử lý nhanh</label>
          <textarea id="vtk-ai-input" rows="4" maxlength="4500" placeholder="Nhập hoặc dán nội dung vào đây...">${esc(st.aiInput)}</textarea>
        </div>
        <div class="jduel-actions" style="justify-content:flex-start;margin-bottom:8px">
          <button type="button" class="btn main" data-vtk-act="ai-run" ${st.aiBusy ? 'disabled' : ''}>✦ ${st.aiBusy ? 'Gemini AI đang xử lý...' : 'Thực Hiện Ngay'}</button>
          ${st.aiOutput ? `<button type="button" class="btn" data-vtk-act="ai-copy">📋 Sao Chép Kết Quả</button>` : ''}
        </div>
        ${st.aiOutput ? `<div class="rg-explain" style="white-space:pre-wrap;max-height:190px;overflow-y:auto">${esc(st.aiOutput)}</div>` : ''}
      </div>`;
    }

    if (st.tab === 'image') {
      return `<div class="vtk-panel">
        <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 9px">🔒 Xử lý <b>100% trên trình duyệt của bạn</b> — Nén nhẹ nộp hồ sơ, cắt ảnh thẻ 3×4 / Avatar, hoặc đóng dấu chữ mờ bảo vệ ảnh CCCD/giấy tờ khi gửi online.</p>
        <label style="display:block;padding:15px;border:1.5px dashed rgba(56,189,248,.5);border-radius:12px;text-align:center;cursor:pointer;background:rgba(56,189,248,.06);margin-bottom:10px">
          <b style="color:#fde68a;display:block;margin-bottom:2px">📷 Nhấn chọn ảnh từ điện thoại / máy tính</b>
          <small style="color:#94a3b8">Hỗ trợ PNG, JPG, WebP mọi kích thước</small>
          <input id="vtk-img-file" type="file" accept="image/*" hidden>
        </label>
        <div class="vtk-grid2">
          <div class="vtk-field">
            <label>Định dạng xuất</label>
            <select id="vtk-img-fmt">
              <option value="image/webp" ${st.imgFmt === 'image/webp' ? 'selected' : ''}>WebP (Nhẹ nhất · Giữ nét)</option>
              <option value="image/jpeg" ${st.imgFmt === 'image/jpeg' ? 'selected' : ''}>JPEG (.jpg chuẩn hồ sơ)</option>
              <option value="image/png" ${st.imgFmt === 'image/png' ? 'selected' : ''}>PNG (.png không nén mất mẫu)</option>
            </select>
          </div>
          <div class="vtk-field">
            <label>Khung cắt tỷ lệ</label>
            <select id="vtk-img-crop">
              <option value="orig" ${st.imgCrop === 'orig' ? 'selected' : ''}>Giữ nguyên tỷ lệ gốc</option>
              <option value="square" ${st.imgCrop === 'square' ? 'selected' : ''}>Vuông 1:1 (Ảnh đại diện)</option>
              <option value="id34" ${st.imgCrop === 'id34' ? 'selected' : ''}>Ảnh thẻ 3×4 (Hồ sơ / CV)</option>
              <option value="hd1280" ${st.imgCrop === 'hd1280' ? 'selected' : ''}>Thu gọn chuẩn HD 1280px</option>
            </select>
          </div>
        </div>
        <div class="vtk-grid2">
          <div class="vtk-field">
            <label>Đóng dấu chữ mờ bảo vệ giấy tờ (tùy chọn)</label>
            <input id="vtk-img-wm" value="${esc(st.imgWatermark)}" maxlength="60" placeholder="VD: Chỉ dùng xác thực hồ sơ...">
          </div>
          <div class="vtk-field">
            <label>Chất lượng nén: <b id="vtk-img-q-lbl" style="color:#fde68a">${st.imgQuality}%</b></label>
            <input id="vtk-img-q" type="range" min="20" max="100" value="${st.imgQuality}">
          </div>
        </div>
        ${st.imgResult ? `<div class="rg-explain" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <b>${esc(st.imgResult.name)}</b> <small style="color:#cbd5e1">(${st.imgResult.dims})</small><br>
            <small>${fmtBytes(st.imgResult.origSize)} → <b style="color:#6ee7b7">${fmtBytes(st.imgResult.newSize)}</b> (${st.imgResult.savedPct >= 0 ? `Giảm ${st.imgResult.savedPct}%` : 'Đã xử lý'})</small>
          </div>
          <a class="btn main" href="${esc(st.imgResult.url)}" download="${esc(st.imgResult.name)}">⬇ Tải Ảnh Ngay</a>
        </div>` : ''}
      </div>`;
    }

    if (st.tab === 'voice') {
      const txt = st.noteText || '';
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      return `<div class="vtk-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <button type="button" class="btn ${st.listening ? 'jduel-double-btn' : 'main'}" data-vtk-act="voice-rec">${st.listening ? '⏹ Đang nghe... (Bấm dừng)' : '🎙 Đọc Giọng Nói Ra Chữ'}</button>
            <select id="vtk-voice-lang" style="padding:7px 9px;border-radius:9px;background:#0f172a;color:#fde68a;border:1px solid rgba(148,163,184,.3);font-size:12.5px">
              <option value="vi-VN" ${st.voiceLang === 'vi-VN' ? 'selected' : ''}>🇻🇳 Tiếng Việt</option>
              <option value="en-US" ${st.voiceLang === 'en-US' ? 'selected' : ''}>🇺🇸 Tiếng Anh</option>
            </select>
            <button type="button" class="btn" data-vtk-act="voice-tts">🔊 Nghe Đọc</button>
          </div>
          <small id="vtk-note-stat" style="color:#fde68a;font-weight:700">${words} từ · ${txt.length} ký tự (Tự lưu)</small>
        </div>
        <div class="vtk-field">
          <textarea id="vtk-note-area" rows="5" placeholder="Bấm nút 🎙 để đọc thành văn bản, hoặc gõ ghi chú nhanh tại đây — nội dung tự động lưu trên trình duyệt của bạn để lần sau mở lại vẫn còn nguyên!">${esc(txt)}</textarea>
        </div>
        <div class="rg-pills">
          <button type="button" class="rg-pill" data-vtk-txt="clean">Gọn khoảng trắng</button>
          <button type="button" class="rg-pill" data-vtk-txt="title">Hoa Đầu Từ</button>
          <button type="button" class="rg-pill" data-vtk-txt="upper">IN HOA</button>
          <button type="button" class="rg-pill active" data-vtk-txt="copy">📋 Copy</button>
          <button type="button" class="rg-pill" data-vtk-act="note-dl">⬇ Xuất .TXT</button>
        </div>
      </div>`;
    }

    if (st.tab === 'convert') {
      const [, rate] = FX_RATES_VND[st.fxCode] || FX_RATES_VND.USD;
      const amt = Math.max(0, Number(st.fxAmount) || 0);
      const fxResult = st.fxDir === 'to_vnd'
        ? `${fmtNum(amt)} ${st.fxCode} ≈ ${fmtNum(Math.round(amt * rate), 0)} VNĐ`
        : `${fmtNum(amt, 0)} VNĐ ≈ ${fmtNum(amt / rate, 2)} ${st.fxCode}`;

      return `<div class="vtk-panel">
        <div class="vtk-grid2">
          <div class="vtk-field">
            <label>💱 Quy đổi ngoại tệ nhanh</label>
            <select id="vtk-fx-code">${Object.entries(FX_RATES_VND).map(([code, [lbl]]) => `<option value="${code}" ${st.fxCode === code ? 'selected' : ''}>${lbl}</option>`).join('')}</select>
          </div>
          <div class="vtk-field">
            <label>Số lượng (${st.fxDir === 'to_vnd' ? st.fxCode + ' → VNĐ' : 'VNĐ → ' + st.fxCode}) <button type="button" data-vtk-act="fx-swap" style="background:none;border:0;color:#38bdf8;cursor:pointer;font-weight:700">⇄ Đảo chiều</button></label>
            <input id="vtk-fx-amt" type="number" min="0" step="any" value="${st.fxAmount}">
          </div>
        </div>
        <div class="rg-hud-strip" style="margin-bottom:10px"><span id="vtk-fx-out" style="font-size:14px"><b style="color:#fde68a">${esc(fxResult)}</b></span><small style="color:#94a3b8">Tỷ giá tham khảo thực tế</small></div>
        <div class="vtk-grid2">
          <div class="vtk-field">
            <label>📏 Đổi đơn vị thông dụng</label>
            <select id="vtk-unit-type">
              <option value="len" ${st.unitType === 'len' ? 'selected' : ''}>Chiều dài (cm ↔ inch · km ↔ dặm)</option>
              <option value="weight" ${st.unitType === 'weight' ? 'selected' : ''}>Khối lượng (kg ↔ pound lb)</option>
              <option value="temp" ${st.unitType === 'temp' ? 'selected' : ''}>Nhiệt độ (°C ↔ °F)</option>
              <option value="gold" ${st.unitType === 'gold' ? 'selected' : ''}>Vàng (Lượng/Cây ↔ Chỉ ↔ Gram ↔ Oz)</option>
            </select>
          </div>
          <div class="vtk-field"><label>Giá trị cần đổi</label><input id="vtk-unit-val" type="number" step="any" value="${st.unitVal}"></div>
        </div>
        <p id="vtk-unit-out" style="font-size:12.5px;color:#e2e8f0;margin:0 0 10px">${renderConvertedUnit()}</p>
        <div style="font:700 11.5px/1.2 var(--head);color:#94a3b8;margin-bottom:6px">🕒 GIỜ QUỐC TẾ TRỰC TIẾP:</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${renderWorldClocks()}</div>
      </div>`;
    }

    const strength = evaluatePasswordStrength(st.checkPass || st.genPass);
    const mm = String(Math.floor(st.pomoLeft / 60)).padStart(2, '0');
    const ss = String(st.pomoLeft % 60).padStart(2, '0');
    return `<div class="vtk-panel">
      <div class="vtk-grid2">
        <div>
          <div class="vtk-field">
            <label>🔐 Tạo mật khẩu mạnh chuẩn WebCrypto</label>
            <input readonly value="${esc(st.genPass)}" style="font-family:monospace;color:#fde68a;font-weight:700">
          </div>
          <div class="rg-pills" style="margin-bottom:10px">
            <button type="button" class="rg-pill" data-vtk-pass="12">12 ký tự</button>
            <button type="button" class="rg-pill" data-vtk-pass="16">16 ký tự</button>
            <button type="button" class="rg-pill" data-vtk-pass="24">24 ký tự</button>
            <button type="button" class="rg-pill active" data-vtk-act="copy-pass">📋 Copy</button>
          </div>
          <div class="vtk-field">
            <label>🛡️ Kiểm tra độ an toàn mật khẩu bất kỳ (Cục bộ)</label>
            <input id="vtk-check-pass" type="text" value="${esc(st.checkPass)}" placeholder="Nhập thử mật khẩu để đo thời gian dò...">
          </div>
          <div id="vtk-pass-meter" style="font-size:12px;color:${strength.color}">
            <b>${esc(strength.label)}</b> · Thời gian dò ước tính: <b>${esc(strength.crack)}</b>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;justify-content:space-between;padding:12px;border-radius:12px;background:rgba(15,23,42,.65);border:1px solid rgba(148,163,184,.2);text-align:center">
          <div>
            <span class="rg-kicker">⏱ ĐỒNG HỒ TẬP TRUNG POMODORO</span>
            <div class="rg-pills" style="justify-content:center;margin-top:6px">
              ${[15, 25, 45].map(m => `<button type="button" class="rg-pill ${st.pomoMins === m ? 'active' : ''}" data-vtk-pomo-set="${m}">${m} phút</button>`).join('')}
            </div>
          </div>
          <div id="vtk-pomo-clock" style="font:800 38px/1.2 var(--head);color:#fde68a;margin:12px 0;font-variant-numeric:tabular-nums">${mm}:${ss}</div>
          <div class="jduel-actions">
            <button type="button" class="btn main" data-vtk-act="pomo-toggle">${st.pomoRunning ? '⏸ Tạm Dừng' : '▶ Bắt Đầu'}</button>
            <button type="button" class="btn" data-vtk-act="pomo-reset">↺ Đặt Lại</button>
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
            <span class="jduel-badge">⚡ TÚ SPACE QUICK STUDIO · MIỄN PHÍ KHÔNG CẦN ĐĂNG NHẬP</span>
            <h3>Trung Tâm Tiện Ích Nhanh</h3>
          </div>
          <div class="rgame-head-right">
            <button type="button" class="jduel-close" data-vtk-close aria-label="Đóng">×</button>
          </div>
        </div>
        <div class="vtk-tabs" role="tablist">
          ${TABS.map(([id, ico, lbl]) => `<button type="button" class="vtk-tab ${st.tab === id ? 'active' : ''}" data-vtk-tab="${id}"><b>${ico}</b>${lbl}</button>`).join('')}
        </div>
        ${st.notice ? `<p class="jduel-status is-highlight" style="margin-bottom:9px">${esc(st.notice)}</p>` : ''}
        ${renderPanelBody()}
      </div>
    `;
  }

  function refreshQrPreviewInPlace() {
    const box = modal.querySelector('#vtk-qr-preview');
    if (box) box.innerHTML = renderQrImgHtml(currentQrPayload(), { fg: st.qrFg, bg: st.qrBg, displaySize: 146 });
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
    const aiTaskBtn = e.target.closest('[data-vtk-aitask]');
    if (aiTaskBtn) {
      st.aiTask = aiTaskBtn.dataset.vtkAitask;
      playArcadeTone('tap');
      paint();
      return;
    }
    const passBtn = e.target.closest('[data-vtk-pass]');
    if (passBtn) {
      st.genPass = generateSecurePassword(Number(passBtn.dataset.vtkPass) || 16);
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
      else if (k === 'copy') {
        await navigator.clipboard?.writeText(st.noteText || '');
        st.notice = '📋 Đã sao chép sổ nháp vào bộ nhớ tạm!';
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

    const actBtn = e.target.closest('[data-vtk-act]');
    if (!actBtn) return;
    const act = actBtn.dataset.vtkAct;

    if (act === 'qr-dl-png') {
      const canvas = renderQrCanvas(currentQrPayload(), { fg: st.qrFg, bg: st.qrBg, size: 1024, quiet: 4 });
      canvas.toBlob(blob => {
        if (!blob) return;
        const u = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = u;
        a.download = st.qrMode === 'vietqr' ? 'vietqr-tuspace.png' : 'qr-tuspace.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 2000);
      }, 'image/png');
      st.notice = '✅ Đã tải ảnh QR .PNG sắc nét (1024×1024)!';
      playArcadeTone('chip');
      paint();
    } else if (act === 'qr-copy-png') {
      const canvas = renderQrCanvas(currentQrPayload(), { fg: st.qrFg, bg: st.qrBg, size: 1024, quiet: 4 });
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      if (blob && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        st.notice = '📋 Đã chép ảnh QR — bấm Ctrl+V dán thẳng vào Zalo / Messenger!';
      } else {
        st.notice = 'Hãy bấm Xuất Ảnh QR .PNG để lưu về thiết bị!';
      }
      playArcadeTone('chip');
      paint();
    } else if (act === 'ai-run') {
      await runAiQuickTool();
    } else if (act === 'ai-copy') {
      await navigator.clipboard?.writeText(st.aiOutput || '');
      st.notice = '📋 Đã sao chép kết quả AI!';
      playArcadeTone('chip');
      paint();
    } else if (act === 'voice-rec') {
      toggleSpeechDictation();
    } else if (act === 'voice-tts') {
      if ('speechSynthesis' in window && st.noteText.trim()) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(st.noteText.slice(0, 1200));
        u.lang = st.voiceLang;
        window.speechSynthesis.speak(u);
        st.notice = '🔊 Đang đọc nội dung văn bản...';
        paint();
      }
    } else if (act === 'note-dl') {
      const u = URL.createObjectURL(new Blob([st.noteText || ''], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = u;
      a.download = 'ghi-chu-tuspace.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
    } else if (act === 'fx-swap') {
      st.fxDir = st.fxDir === 'to_vnd' ? 'from_vnd' : 'to_vnd';
      st.fxAmount = st.fxDir === 'to_vnd' ? 100 : 1000000;
      playArcadeTone('tap');
      paint();
    } else if (act === 'copy-pass') {
      await navigator.clipboard?.writeText(st.genPass);
      st.notice = '📋 Đã sao chép mật khẩu mạnh vào bộ nhớ tạm!';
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
    if (t.id === 'vtk-bank-amt') { st.bankAmt = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-bank-note') { st.bankNote = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-wifi-ssid') { st.wifiSsid = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-wifi-pass') { st.wifiPass = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-qr-fg') { st.qrFg = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-qr-bg') { st.qrBg = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-ai-input') st.aiInput = t.value;
    if (t.id === 'vtk-img-wm') st.imgWatermark = t.value;
    if (t.id === 'vtk-img-q') {
      st.imgQuality = Number(t.value) || 85;
      const lbl = modal.querySelector('#vtk-img-q-lbl');
      if (lbl) lbl.textContent = st.imgQuality + '%';
    }
    if (t.id === 'vtk-note-area') {
      st.noteText = t.value;
      persist();
      const w = st.noteText.trim() ? st.noteText.trim().split(/\s+/).length : 0;
      const stat = modal.querySelector('#vtk-note-stat');
      if (stat) stat.textContent = `${w} từ · ${st.noteText.length} ký tự (Tự lưu)`;
    }
    if (t.id === 'vtk-fx-amt') {
      st.fxAmount = Number(t.value) || 0;
      const [, rate] = FX_RATES_VND[st.fxCode] || FX_RATES_VND.USD;
      const out = modal.querySelector('#vtk-fx-out');
      if (out) {
        const res = st.fxDir === 'to_vnd'
          ? `${fmtNum(st.fxAmount)} ${st.fxCode} ≈ ${fmtNum(Math.round(st.fxAmount * rate), 0)} VNĐ`
          : `${fmtNum(st.fxAmount, 0)} VNĐ ≈ ${fmtNum(st.fxAmount / rate, 2)} ${st.fxCode}`;
        out.innerHTML = `<b style="color:#fde68a">${esc(res)}</b>`;
      }
    }
    if (t.id === 'vtk-unit-val') {
      st.unitVal = Number(t.value) || 0;
      const uOut = modal.querySelector('#vtk-unit-out');
      if (uOut) uOut.innerHTML = renderConvertedUnit();
    }
    if (t.id === 'vtk-check-pass') {
      st.checkPass = t.value;
      const meter = modal.querySelector('#vtk-pass-meter');
      if (meter) {
        const s = evaluatePasswordStrength(st.checkPass || st.genPass);
        meter.style.color = s.color;
        meter.innerHTML = `<b>${esc(s.label)}</b> · Thời gian dò ước tính: <b>${esc(s.crack)}</b>`;
      }
    }
  });

  modal.addEventListener('change', async e => {
    const t = e.target;
    if (t.id === 'vtk-bank-bin') { st.bankBin = t.value; persist(); refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-voice-lang') st.voiceLang = t.value;
    if (t.id === 'vtk-fx-code') { st.fxCode = t.value; paint(); }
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
