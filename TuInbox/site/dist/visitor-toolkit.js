// Visitor Quick Toolkit ("Tiện Ích Nhanh Bỏ Túi — Dùng Ngay Không Cần Đăng Nhập")
// 1) QR Code PNG Generator (URL/Text + Auto-Connect Wi-Fi + vCard -> 1024px PNG Download & Clipboard Copy)
// 2) Smart Group Bill Splitter (Minimum-transfer debt settlement + 1-click Zalo/Messenger summary)
// 3) Instant Local Image Compressor & Format Converter (JPG / PNG / WebP — 100% private in browser)
// 4) University GPA Calculator (10-point <-> 4.0 Letter Grade + Target GPA Advisor)
// 5) Crypto Password Generator + Live Word/Character Counter & Text Cleaner
// 6) Random Decision Picker ("Hôm nay ăn gì?") + Background Pomodoro Focus Timer

import { renderQrCanvas, renderQrImgHtml } from './qr-svg.js';
import { playArcadeTone } from './royal-games.js?v=3d43';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtVnd = n => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0)) + 'đ';
const fmtBytes = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';

const STORAGE_KEY = 'tuspace-visitor-toolkit-v1';

const TABS = [
  ['qr', '📱', 'Tạo QR Ảnh'],
  ['split', '💸', 'Chia Tiền'],
  ['image', '🖼️', 'Nén Ảnh'],
  ['gpa', '🎓', 'Tính GPA'],
  ['text', '🔐', 'Mật Khẩu & Chữ'],
  ['decide', '🎲', 'Quay Số & Giờ']
];

function score10To4(s10) {
  const s = Number(s10) || 0;
  if (s >= 8.5) return [4.0, 'A'];
  if (s >= 8.0) return [3.5, 'B+'];
  if (s >= 7.0) return [3.0, 'B'];
  if (s >= 6.5) return [2.5, 'C+'];
  if (s >= 5.5) return [2.0, 'C'];
  if (s >= 5.0) return [1.5, 'D+'];
  if (s >= 4.0) return [1.0, 'D'];
  return [0.0, 'F'];
}

function settleDebts(members, expenses) {
  const cleanMembers = [...new Set(members.map(m => m.trim()).filter(Boolean))];
  if (!cleanMembers.length) return { total: 0, perHead: 0, transfers: [] };
  const paid = Object.fromEntries(cleanMembers.map(m => [m, 0]));
  let total = 0;
  for (const ex of expenses) {
    const amt = Math.max(0, Number(ex.amount) || 0);
    if (amt > 0 && paid[ex.payer] !== undefined) {
      paid[ex.payer] += amt;
      total += amt;
    }
  }
  const perHead = total / cleanMembers.length;
  const debtors = [], creditors = [];
  for (const m of cleanMembers) {
    const diff = paid[m] - perHead;
    if (diff < -1) debtors.push({ name: m, amt: -diff });
    else if (diff > 1) creditors.push({ name: m, amt: diff });
  }
  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);
  const transfers = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const move = Math.min(debtors[i].amt, creditors[j].amt);
    if (move >= 500) {
      transfers.push({ from: debtors[i].name, to: creditors[j].name, amount: Math.round(move / 100) * 100 });
    }
    debtors[i].amt -= move;
    creditors[j].amt -= move;
    if (debtors[i].amt < 1) i++;
    if (creditors[j].amt < 1) j++;
  }
  return { total, perHead, transfers };
}

function generateSecurePassword(len = 16) {
  const alphabet = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*+?';
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, v => alphabet[v % alphabet.length]).join('');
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
    // 1. QR
    qrMode: 'link', // 'link' | 'wifi' | 'vcard'
    qrText: 'https://tuspace.onrender.com',
    wifiSsid: '',
    wifiPass: '',
    wifiEnc: 'WPA',
    vcardName: '',
    vcardPhone: '',
    qrFg: '#09122c',
    qrBg: '#ffffff',
    // 2. Split bill
    members: ['Tú', 'An', 'Minh'],
    expenses: [
      { id: '1', payer: 'Tú', note: 'Ăn lẩu nướng', amount: 450000 },
      { id: '2', payer: 'An', note: 'Trà sữa & tráng miệng', amount: 150000 }
    ],
    // 3. Image compressor
    imgFmt: 'image/webp',
    imgQuality: 84,
    imgResult: null, // { name, origSize, newSize, savedPct, url }
    imgSourceFile: null,
    // 4. GPA
    courses: [
      { id: '1', name: 'Trí tuệ nhân tạo', credits: 3, score10: 8.8 },
      { id: '2', name: 'Cấu trúc dữ liệu & GT', credits: 4, score10: 8.2 }
    ],
    targetGpa: 3.6,
    remainCredits: 24,
    // 5. Password & Text
    password: generateSecurePassword(16),
    textInput: '',
    // 6. Decision Wheel & Pomodoro
    choicesText: 'Bún bò Huế\nMì Quảng Đà Nẵng\nCơm tấm sườn nướng\nPhở bò tái lăn\nBánh mì thịt nướng',
    pickedChoice: '',
    pomoMins: 25,
    pomoLeft: 25 * 60,
    pomoRunning: false
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (Array.isArray(saved.members) && saved.members.length) st.members = saved.members.slice(0, 20);
      if (Array.isArray(saved.expenses)) st.expenses = saved.expenses.slice(0, 30);
      if (Array.isArray(saved.courses) && saved.courses.length) st.courses = saved.courses.slice(0, 40);
      if (typeof saved.choicesText === 'string' && saved.choicesText.trim()) st.choicesText = saved.choicesText;
      if (typeof saved.qrText === 'string' && saved.qrText) st.qrText = saved.qrText;
    }
  } catch {}

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        members: st.members,
        expenses: st.expenses,
        courses: st.courses,
        choicesText: st.choicesText,
        qrText: st.qrText
      }));
    } catch {}
  }

  function currentQrPayload() {
    if (st.qrMode === 'wifi') {
      const s = (st.wifiSsid || 'Ten_WiFi').replace(/([\\;,:"])/g, '\\$1');
      const p = (st.wifiPass || '').replace(/([\\;,:"])/g, '\\$1');
      const t = p ? st.wifiEnc : 'nopass';
      return `WIFI:T:${t};S:${s};P:${p};;`;
    }
    if (st.qrMode === 'vcard') {
      return `MECARD:N:${st.vcardName || 'Ban'};TEL:${st.vcardPhone || ''};;`;
    }
    return st.qrText || 'https://tuspace.onrender.com';
  }

  async function compressSelectedImage() {
    const file = st.imgSourceFile;
    if (!file) return;
    const bmp = await createImageBitmap(file);
    const maxDim = 2400;
    let w = bmp.width, h = bmp.height;
    if (Math.max(w, h) > maxDim) {
      const ratio = maxDim / Math.max(w, h);
      w = Math.round(w * ratio);
      h = Math.round(h * ratio);
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (st.imgFmt === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const q = Math.max(0.15, Math.min(1, st.imgQuality / 100));
    const blob = await new Promise(res => canvas.toBlob(res, st.imgFmt, q));
    if (!blob) return;
    if (st.imgResult?.url) {
      try { URL.revokeObjectURL(st.imgResult.url); } catch {}
    }
    const ext = st.imgFmt === 'image/png' ? 'png' : st.imgFmt === 'image/jpeg' ? 'jpg' : 'webp';
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'anh-nen';
    const savedPct = Math.round((1 - blob.size / Math.max(1, file.size)) * 100);
    st.imgResult = {
      name: `${baseName}-tuspace.${ext}`,
      origSize: file.size,
      newSize: blob.size,
      savedPct,
      url: URL.createObjectURL(blob)
    };
  }

  const modal = document.createElement('div');
  modal.id = 'visitor-toolkit-modal';
  modal.className = 'jduel-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Tiện ích nhanh Tú Space');
  document.body.append(modal);

  let pomoInterval = 0;
  function ensurePomoInterval() {
    if (pomoInterval) return;
    pomoInterval = setInterval(() => {
      if (!st.pomoRunning) return;
      st.pomoLeft = Math.max(0, st.pomoLeft - 1);
      const disp = modal.querySelector('#vtk-pomo-clock');
      if (disp) {
        const mm = String(Math.floor(st.pomoLeft / 60)).padStart(2, '0');
        const ss = String(st.pomoLeft % 60).padStart(2, '0');
        disp.textContent = `${mm}:${ss}`;
      }
      if (st.pomoLeft === 0) {
        st.pomoRunning = false;
        playArcadeTone('win');
        st.notice = `🔔 Đã hoàn thành ${st.pomoMins} phút tập trung! Nghỉ ngơi vài phút nhé!`;
        if (modal.classList.contains('open')) paint();
      }
    }, 1000);
  }
  ensurePomoInterval();

  function renderPanelBody() {
    if (st.tab === 'qr') {
      const payload = currentQrPayload();
      return `<div class="vtk-panel">
        <div class="rg-pills" style="margin-bottom:10px">
          <button type="button" class="rg-pill ${st.qrMode === 'link' ? 'active' : ''}" data-vtk-qrmode="link">🔗 Link / Văn bản</button>
          <button type="button" class="rg-pill ${st.qrMode === 'wifi' ? 'active' : ''}" data-vtk-qrmode="wifi">📶 Wi-Fi Tự Kết Nối</button>
          <button type="button" class="rg-pill ${st.qrMode === 'vcard' ? 'active' : ''}" data-vtk-qrmode="vcard">👤 Danh Thiếp SĐT</button>
        </div>
        ${st.qrMode === 'link' ? `
          <div class="vtk-field"><label>Liên kết hoặc văn bản cần tạo QR</label><input id="vtk-qr-text" value="${esc(st.qrText)}" maxlength="240" placeholder="https://..."></div>
        ` : st.qrMode === 'wifi' ? `
          <div class="vtk-grid2">
            <div class="vtk-field"><label>Tên mạng Wi-Fi (SSID)</label><input id="vtk-wifi-ssid" value="${esc(st.wifiSsid)}" maxlength="64" placeholder="Ví dụ: Cafe_Tang_2"></div>
            <div class="vtk-field"><label>Mật khẩu Wi-Fi</label><input id="vtk-wifi-pass" value="${esc(st.wifiPass)}" maxlength="64" placeholder="Nhập mật khẩu Wi-Fi..."></div>
          </div>
        ` : `
          <div class="vtk-grid2">
            <div class="vtk-field"><label>Họ tên</label><input id="vtk-vc-name" value="${esc(st.vcardName)}" maxlength="80" placeholder="Nguyễn Văn A"></div>
            <div class="vtk-field"><label>Số điện thoại</label><input id="vtk-vc-phone" value="${esc(st.vcardPhone)}" maxlength="30" placeholder="0905..."></div>
          </div>
        `}
        <div class="vtk-grid2">
          <div class="vtk-field"><label>Màu nét QR</label><input id="vtk-qr-fg" type="color" value="${esc(st.qrFg)}" style="height:38px;padding:3px"></div>
          <div class="vtk-field"><label>Màu nền QR</label><input id="vtk-qr-bg" type="color" value="${esc(st.qrBg)}" style="height:38px;padding:3px"></div>
        </div>
        <div class="vtk-qr-stage">
          <div class="vtk-qr-frame" id="vtk-qr-preview">${renderQrImgHtml(payload, { fg: st.qrFg, bg: st.qrBg, displaySize: 146 })}</div>
          <div style="display:grid;gap:8px;flex:1;min-width:170px">
            <button type="button" class="btn main" data-vtk-act="qr-dl-png">⬇ Tải Ảnh QR .PNG (HD)</button>
            <button type="button" class="btn" data-vtk-act="qr-copy-png">📋 Sao Chép Ảnh Dán Zalo</button>
            <small style="color:#94a3b8;font-size:11.5px">Trên điện thoại cũng có thể nhấn giữ trực tiếp vào ảnh QR để Lưu về máy.</small>
          </div>
        </div>
      </div>`;
    }

    if (st.tab === 'split') {
      const res = settleDebts(st.members, st.expenses);
      return `<div class="vtk-panel">
        <div class="vtk-field">
          <label>Thành viên trong nhóm (cách nhau bằng dấu phẩy)</label>
          <input id="vtk-split-members" value="${esc(st.members.join(', '))}" placeholder="Tú, An, Minh, Lan...">
        </div>
        <form id="vtk-split-form" style="display:grid;grid-template-columns:110px 1fr 120px auto;gap:6px;margin-bottom:10px">
          <select name="payer" style="padding:8px;border-radius:9px;background:#0f172a;color:#fff;border:1px solid rgba(148,163,184,.3)">
            ${st.members.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
          </select>
          <input name="note" required maxlength="80" placeholder="Khoản chi (Lẩu, Cà phê...)" style="padding:8px 10px;border-radius:9px;background:#0f172a;color:#fff;border:1px solid rgba(148,163,184,.3)">
          <input name="amount" type="number" min="1000" step="1000" required placeholder="Số tiền (đ)" style="padding:8px 10px;border-radius:9px;background:#0f172a;color:#fff;border:1px solid rgba(148,163,184,.3)">
          <button type="submit" class="btn main" style="padding:8px 12px">+</button>
        </form>
        <div style="max-height:130px;overflow-y:auto;margin-bottom:10px">
          ${st.expenses.map(ex => `<div class="vtk-list-row">
            <span><b style="color:#fde68a">${esc(ex.payer)}</b> trả: ${esc(ex.note)}</span>
            <span><b>${fmtVnd(ex.amount)}</b> <button type="button" data-vtk-del-exp="${esc(ex.id)}" style="background:none;border:0;color:#fb7185;cursor:pointer;font-weight:800;margin-left:6px">×</button></span>
          </div>`).join('') || '<p style="color:#94a3b8;font-size:12.5px">Chưa có khoản chi nào.</p>'}
        </div>
        <div class="rg-hud-strip" style="margin-bottom:8px">
          <span>Tổng cộng: <b>${fmtVnd(res.total)}</b></span>
          <span>Mỗi người: <b>${fmtVnd(res.perHead)}</b></span>
        </div>
        <div>
          ${res.transfers.map(t => `<div class="vtk-list-row" style="border-color:rgba(52,211,153,.35)">
            <span><b>${esc(t.from)}</b> → chuyển cho <b style="color:#6ee7b7">${esc(t.to)}</b></span>
            <b style="color:#fde68a">${fmtVnd(t.amount)}</b>
          </div>`).join('') || '<p style="color:#6ee7b7;font-size:12.5px;margin:4px 0">✓ Mọi người đã cân bằng chi phí!</p>'}
        </div>
        <div class="jduel-actions" style="margin-top:10px">
          <button type="button" class="btn main" data-vtk-act="split-copy">📋 Sao Chép Gửi Nhóm Zalo</button>
          <button type="button" class="btn" data-vtk-act="split-clear">Xóa Làm Mới</button>
        </div>
      </div>`;
    }

    if (st.tab === 'image') {
      return `<div class="vtk-panel">
        <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 10px">🔒 Ảnh được nén &amp; đổi đuôi <b>100% trực tiếp trên máy bạn</b> (không tải lên máy chủ, riêng tư tuyệt đối, nộp hồ sơ online cực nhanh).</p>
        <label style="display:block;padding:18px;border:1.5px dashed rgba(56,189,248,.5);border-radius:12px;text-align:center;cursor:pointer;background:rgba(56,189,248,.06);margin-bottom:10px">
          <b style="color:#fde68a;display:block;margin-bottom:3px">📷 Nhấn chọn ảnh từ điện thoại / máy tính</b>
          <small style="color:#94a3b8">Hỗ trợ PNG, JPG, WebP mọi kích thước</small>
          <input id="vtk-img-file" type="file" accept="image/*" hidden>
        </label>
        <div class="vtk-grid2">
          <div class="vtk-field">
            <label>Đổi sang định dạng</label>
            <select id="vtk-img-fmt">
              <option value="image/webp" ${st.imgFmt === 'image/webp' ? 'selected' : ''}>WebP (Siêu nhẹ · Khuyên dùng)</option>
              <option value="image/jpeg" ${st.imgFmt === 'image/jpeg' ? 'selected' : ''}>JPEG (.jpg phổ biến)</option>
              <option value="image/png" ${st.imgFmt === 'image/png' ? 'selected' : ''}>PNG (.png nét gốc)</option>
            </select>
          </div>
          <div class="vtk-field">
            <label>Mức chất lượng: <b id="vtk-img-q-lbl" style="color:#fde68a">${st.imgQuality}%</b></label>
            <input id="vtk-img-q" type="range" min="20" max="100" value="${st.imgQuality}">
          </div>
        </div>
        ${st.imgResult ? `<div class="rg-explain" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <b>${esc(st.imgResult.name)}</b><br>
            <small>${fmtBytes(st.imgResult.origSize)} → <b style="color:#6ee7b7">${fmtBytes(st.imgResult.newSize)}</b> (${st.imgResult.savedPct >= 0 ? `Giảm ${st.imgResult.savedPct}%` : 'Đã đổi định dạng'})</small>
          </div>
          <a class="btn main" href="${esc(st.imgResult.url)}" download="${esc(st.imgResult.name)}">⬇ Tải Ảnh Về Máy</a>
        </div>` : ''}
      </div>`;
    }

    if (st.tab === 'gpa') {
      let totCr = 0, sum4 = 0, sum10 = 0;
      for (const c of st.courses) {
        const cr = Math.max(1, Number(c.credits) || 3);
        const [g4] = score10To4(c.score10);
        totCr += cr; sum4 += cr * g4; sum10 += cr * (Number(c.score10) || 0);
      }
      const gpa4 = totCr ? sum4 / totCr : 0;
      const gpa10 = totCr ? sum10 / totCr : 0;
      const rank = gpa4 >= 3.6 ? 'Xuất sắc' : gpa4 >= 3.2 ? 'Giỏi' : gpa4 >= 2.5 ? 'Khá' : 'Trung bình';
      const needed = ((st.targetGpa * (totCr + st.remainCredits)) - sum4) / Math.max(1, st.remainCredits);

      return `<div class="vtk-panel">
        <form id="vtk-gpa-form" style="display:grid;grid-template-columns:1fr 74px 92px auto;gap:6px;margin-bottom:10px">
          <input name="name" required maxlength="80" placeholder="Tên môn học..." style="padding:8px 10px;border-radius:9px;background:#0f172a;color:#fff;border:1px solid rgba(148,163,184,.3)">
          <input name="credits" type="number" min="1" max="15" value="3" required title="Tín chỉ" style="padding:8px;border-radius:9px;background:#0f172a;color:#fff;border:1px solid rgba(148,163,184,.3)">
          <input name="score10" type="number" min="0" max="10" step="0.1" required placeholder="Điểm 10" style="padding:8px;border-radius:9px;background:#0f172a;color:#fff;border:1px solid rgba(148,163,184,.3)">
          <button type="submit" class="btn main" style="padding:8px 12px">+ Môn</button>
        </form>
        <div style="max-height:135px;overflow-y:auto;margin-bottom:10px">
          ${st.courses.map(c => {
            const [g4, letGrade] = score10To4(c.score10);
            return `<div class="vtk-list-row">
              <span><b>${esc(c.name)}</b> <small style="color:#94a3b8">(${c.credits} TC · Hệ 10: ${c.score10})</small></span>
              <span><b style="color:#fde68a">${letGrade} (${g4.toFixed(1)})</b> <button type="button" data-vtk-del-gpa="${esc(c.id)}" style="background:none;border:0;color:#fb7185;cursor:pointer;font-weight:800;margin-left:6px">×</button></span>
            </div>`;
          }).join('')}
        </div>
        <div class="rg-hud-strip">
          <span>GPA Hệ 4: <b>${gpa4.toFixed(2)} / 4.0</b> (${rank})</span>
          <span>Hệ 10: <b>${gpa10.toFixed(2)}</b> (${totCr} TC)</span>
        </div>
        <div class="vtk-grid2" style="margin-top:8px">
          <div class="vtk-field"><label>Mục tiêu GPA 4.0</label><input id="vtk-gpa-target" type="number" step="0.05" min="2" max="4" value="${st.targetGpa}"></div>
          <div class="vtk-field"><label>Tín chỉ còn lại</label><input id="vtk-gpa-rem" type="number" min="1" max="150" value="${st.remainCredits}"></div>
        </div>
        <p style="font-size:12.5px;color:#7dd3fc;margin:2px 0 0">${needed <= 0 ? '🎉 Bạn đã vượt mục tiêu GPA đề ra!' : needed > 4 ? `⚠️ Cần ${needed.toFixed(2)}/4.0 — nên đăng ký học cải thiện thêm môn điểm thấp.` : `🎯 Trong ${st.remainCredits} tín chỉ tới, bạn cần đạt trung bình tối thiểu ${needed.toFixed(2)} / 4.0 để cán mốc ${st.targetGpa}.`}</p>
      </div>`;
    }

    if (st.tab === 'text') {
      const txt = st.textInput || '';
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      const chars = txt.length;
      return `<div class="vtk-panel">
        <div class="vtk-field">
          <label>🔐 Tạo mật khẩu mạnh chuẩn WebCrypto</label>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <input readonly value="${esc(st.password)}" style="flex:1;min-width:180px;font-family:monospace;color:#fde68a;font-weight:700">
            <button type="button" class="btn" data-vtk-pass="12">12 ký tự</button>
            <button type="button" class="btn" data-vtk-pass="16">16 ký tự</button>
            <button type="button" class="btn" data-vtk-pass="24">24 ký tự</button>
            <button type="button" class="btn main" data-vtk-act="copy-pass">📋 Copy</button>
          </div>
        </div>
        <div class="vtk-field" style="margin-top:10px">
          <label>✍️ Đếm từ &amp; Chuẩn hóa văn bản nhanh (<b id="vtk-txt-stat" style="color:#fde68a">${words} từ · ${chars} ký tự</b>)</label>
          <textarea id="vtk-text-area" rows="4" placeholder="Dán văn bản cần đếm từ, dọn khoảng trắng thừa hoặc chuẩn hóa chữ Hoa/thường...">${esc(txt)}</textarea>
        </div>
        <div class="rg-pills">
          <button type="button" class="rg-pill" data-vtk-txt="clean">Gọn khoảng trắng</button>
          <button type="button" class="rg-pill" data-vtk-txt="title">Hoa Đầu Từ</button>
          <button type="button" class="rg-pill" data-vtk-txt="upper">IN HOA</button>
          <button type="button" class="rg-pill" data-vtk-txt="lower">chữ thường</button>
          <button type="button" class="rg-pill active" data-vtk-txt="copy">📋 Sao chép văn bản</button>
        </div>
      </div>`;
    }

    const mm = String(Math.floor(st.pomoLeft / 60)).padStart(2, '0');
    const ss = String(st.pomoLeft % 60).padStart(2, '0');
    return `<div class="vtk-panel">
      <div class="vtk-grid2">
        <div>
          <div class="vtk-field">
            <label>🎲 Bốc thăm ngẫu nhiên (Mỗi dòng 1 lựa chọn)</label>
            <textarea id="vtk-choices" rows="5">${esc(st.choicesText)}</textarea>
          </div>
          ${st.pickedChoice ? `<div class="vtk-result-wheel">🎯 ${esc(st.pickedChoice)}</div>` : ''}
          <button type="button" class="btn main" style="width:100%" data-vtk-act="spin-choice">🎲 Quay Chọn Ngẫu Nhiên</button>
        </div>
        <div style="display:flex;flex-direction:column;justify-content:space-between;padding:12px;border-radius:12px;background:rgba(15,23,42,.65);border:1px solid rgba(148,163,184,.2);text-align:center">
          <div>
            <span class="rg-kicker">⏱ ĐỒNG HỒ POMODORO</span>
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
            <span class="jduel-badge">⚡ TÚ SPACE QUICK TOOLKIT · MIỄN PHÍ KHÔNG CẦN ĐĂNG NHẬP</span>
            <h3>Thanh Tiện Ích Nhanh Bỏ Túi</h3>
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
    const delExp = e.target.closest('[data-vtk-del-exp]');
    if (delExp) {
      st.expenses = st.expenses.filter(x => x.id !== delExp.dataset.vtkDelExp);
      persist();
      paint();
      return;
    }
    const delGpa = e.target.closest('[data-vtk-del-gpa]');
    if (delGpa) {
      st.courses = st.courses.filter(x => x.id !== delGpa.dataset.vtkDelGpa);
      persist();
      paint();
      return;
    }
    const passBtn = e.target.closest('[data-vtk-pass]');
    if (passBtn) {
      st.password = generateSecurePassword(Number(passBtn.dataset.vtkPass) || 16);
      playArcadeTone('tap');
      paint();
      return;
    }
    const txtBtn = e.target.closest('[data-vtk-txt]');
    if (txtBtn) {
      const k = txtBtn.dataset.vtkTxt;
      if (k === 'clean') st.textInput = st.textInput.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      else if (k === 'upper') st.textInput = st.textInput.toUpperCase();
      else if (k === 'lower') st.textInput = st.textInput.toLowerCase();
      else if (k === 'title') st.textInput = st.textInput.toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase());
      else if (k === 'copy') {
        await navigator.clipboard?.writeText(st.textInput || '');
        st.notice = '📋 Đã sao chép văn bản vào bộ nhớ tạm!';
      }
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
        a.download = 'tuspace-qr.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 2000);
      }, 'image/png');
      st.notice = '✅ Đã xuất ảnh mã QR sắc nét (.PNG 1024×1024)!';
      playArcadeTone('chip');
      paint();
    } else if (act === 'qr-copy-png') {
      const canvas = renderQrCanvas(currentQrPayload(), { fg: st.qrFg, bg: st.qrBg, size: 1024, quiet: 4 });
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      if (blob && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        st.notice = '📋 Đã chép ảnh QR — bấm Ctrl+V để dán thẳng vào Zalo / Messenger!';
      } else {
        st.notice = 'Hãy bấm nút Tải Ảnh QR .PNG để lưu về máy!';
      }
      playArcadeTone('chip');
      paint();
    } else if (act === 'split-copy') {
      const res = settleDebts(st.members, st.expenses);
      const summary = `💸 CHIA TIỀN NHÓM (Tú Space)\n• Tổng cộng: ${fmtVnd(res.total)} (${fmtVnd(res.perHead)}/người)\n` +
        (res.transfers.map(t => `👉 ${t.from} chuyển cho ${t.to}: ${fmtVnd(t.amount)}`).join('\n') || '✓ Đã cân bằng!');
      await navigator.clipboard?.writeText(summary);
      st.notice = '📋 Đã sao chép bảng chia tiền — dán vào nhóm Zalo/Messenger ngay nhé!';
      playArcadeTone('chip');
      paint();
    } else if (act === 'split-clear') {
      st.expenses = [];
      persist();
      paint();
    } else if (act === 'copy-pass') {
      await navigator.clipboard?.writeText(st.password);
      st.notice = '📋 Đã sao chép mật khẩu mạnh vào bộ nhớ tạm!';
      playArcadeTone('chip');
      paint();
    } else if (act === 'spin-choice') {
      const items = st.choicesText.split('\n').map(s => s.trim()).filter(Boolean);
      if (!items.length) return;
      st.pickedChoice = items[Math.floor(Math.random() * items.length)];
      playArcadeTone('win');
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
    if (t.id === 'vtk-wifi-ssid') { st.wifiSsid = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-wifi-pass') { st.wifiPass = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-vc-name') { st.vcardName = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-vc-phone') { st.vcardPhone = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-qr-fg') { st.qrFg = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-qr-bg') { st.qrBg = t.value; refreshQrPreviewInPlace(); }
    if (t.id === 'vtk-img-q') {
      st.imgQuality = Number(t.value) || 84;
      const lbl = modal.querySelector('#vtk-img-q-lbl');
      if (lbl) lbl.textContent = st.imgQuality + '%';
    }
    if (t.id === 'vtk-text-area') {
      st.textInput = t.value;
      const w = st.textInput.trim() ? st.textInput.trim().split(/\s+/).length : 0;
      const stat = modal.querySelector('#vtk-txt-stat');
      if (stat) stat.textContent = `${w} từ · ${st.textInput.length} ký tự`;
    }
    if (t.id === 'vtk-choices') {
      st.choicesText = t.value;
      persist();
    }
  });

  modal.addEventListener('change', async e => {
    const t = e.target;
    if (t.id === 'vtk-split-members') {
      st.members = t.value.split(',').map(s => s.trim()).filter(Boolean);
      if (!st.members.length) st.members = ['Bạn'];
      persist();
      paint();
    }
    if (t.id === 'vtk-img-file') {
      const f = t.files?.[0];
      if (f) {
        st.imgSourceFile = f;
        await compressSelectedImage();
        playArcadeTone('chip');
        paint();
      }
    }
    if (t.id === 'vtk-img-fmt' || t.id === 'vtk-img-q') {
      if (t.id === 'vtk-img-fmt') st.imgFmt = t.value;
      if (st.imgSourceFile) {
        await compressSelectedImage();
        paint();
      }
    }
    if (t.id === 'vtk-gpa-target') { st.targetGpa = Number(t.value) || 3.6; paint(); }
    if (t.id === 'vtk-gpa-rem') { st.remainCredits = Number(t.value) || 24; paint(); }
  });

  modal.addEventListener('submit', e => {
    if (e.target.id === 'vtk-split-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      st.expenses.push({
        id: String(Date.now() + Math.random()),
        payer: fd.payer || st.members[0],
        note: String(fd.note || '').trim(),
        amount: Math.max(0, Number(fd.amount) || 0)
      });
      persist();
      playArcadeTone('chip');
      paint();
    }
    if (e.target.id === 'vtk-gpa-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      st.courses.push({
        id: String(Date.now() + Math.random()),
        name: String(fd.name || '').trim(),
        credits: Math.max(1, Number(fd.credits) || 3),
        score10: Math.max(0, Math.min(10, Number(fd.score10) || 0))
      });
      persist();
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
