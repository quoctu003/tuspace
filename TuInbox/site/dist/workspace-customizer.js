// Personal OS Workspace Customizer: Per-user & Per-workspace Widgets Layout, Wallpapers,
// Pinned Apps Dock, Custom Alt+Key Shortcuts & Multi-Workspace Studio.
// Safe in headless DOM tests (no top-level browser-only DOM assumptions).

import { state, api, esc, icon, labels, navIcons } from './core.js';

export const WS_WALLPAPERS = [
  ['default', 'Vũ Trụ Lam', 'linear-gradient(135deg,#071124,#132248 55%,#090d1f)'],
  ['aurora', 'Cực Quang Lục', 'radial-gradient(circle at 20% 20%,#14b8a6 0%,#0f172a 55%,#061320 100%)'],
  ['nebula', 'Tinh Vân Tím', 'radial-gradient(circle at 75% 18%,#9333ea 0%,#1e1042 52%,#08071a 100%)'],
  ['sunset', 'Hoàng Hôn Tokyo', 'radial-gradient(circle at 80% 15%,#f97316 0%,#4c1d4b 52%,#0c0a1d 100%)'],
  ['grid', 'Lưới Kiến Trúc', 'repeating-linear-gradient(0deg,rgba(56,189,248,.12) 0 1px,transparent 1px 28px),repeating-linear-gradient(90deg,rgba(56,189,248,.12) 0 1px,transparent 1px 28px),#060d1c'],
  ['emerald', 'Rừng Đêm Ngọc', 'radial-gradient(circle at 25% 80%,#10b981 0%,#062c2b 52%,#040e14 100%)']
];

export const WS_WIDGET_CATALOG = [
  ['ticker', 'Băng thông số chạy ngang', 'Hiển thị cấp độ RPG, việc mở và trạng thái các phân hệ'],
  ['welcome', 'Bảng chào & Cấp độ Personal OS', 'Thẻ chào mừng, XP RPG và nút truy cập nhanh'],
  ['metrics', '4 Thẻ chỉ số nhanh (KPIs)', 'Cấp độ, công việc hôm nay, lưu trữ và kết nối'],
  ['apps', 'Bàn Ứng dụng đã ghim', 'Lưới ứng dụng Personal OS do bạn tự chọn và sắp xếp'],
  ['focus', 'Đồng hồ & Bấm giờ Tập trung nhanh', 'Xem giờ thực tế và khởi động nhanh phiên Pomodoro'],
  ['agenda', 'Việc cần làm & Lịch sắp tới', '2 cột theo dõi đầu việc ưu tiên và lịch hẹn gần nhất'],
  ['pulse', 'Thói quen · Thu chi · Lối tắt', 'Theo dõi thói quen ngày, thu chi tháng và phím tắt'],
  ['sticky', 'Ghi chú Dán nhanh (Sticky Note)', 'Viết nhanh ý tưởng tức thì, tự động lưu riêng theo không gian']
];

export const WS_APP_CATALOG = [
  ['ailab', 'AI Lab', 'Thẻ học 3D, hội đồng & code'],
  ['brain', 'Bộ não số', 'Sơ đồ ghi chú & két AES-256'],
  ['lifeos', 'Life OS', 'Cột mốc, cấp độ & dự phóng'],
  ['lounge', 'Phòng chat', 'Chat chung & nhắn riêng 1-1'],
  ['drop', 'Tú Drop', 'Truyền tệp & ảnh qua mã 6 số'],
  ['studio', 'Bảng trắng', 'Vẽ sơ đồ PNG & thử HTML/CSS'],
  ['connect', 'Lưu bút & Hẹn', 'Đặt lịch .ICS & viết lưu bút'],
  ['finance', 'Thu chi', 'Ghi thu chi & xuất bảng CSV'],
  ['tools', 'Công cụ', 'VietQR, Ngoại tệ, QR & Dev'],
  ['tasks', 'Công việc', 'Bảng Kanban theo dõi tiến độ'],
  ['calendar', 'Lịch cá nhân', 'Lịch tháng & sự kiện cá nhân'],
  ['notes', 'Ghi chú', 'Kho ghi chú & tài liệu nhanh'],
  ['files', 'Tài liệu', 'Lưu trữ & tải tệp riêng tư'],
  ['habits', 'Thói quen', 'Chuỗi điểm danh 7 ngày'],
  ['music', 'Nghe nhạc', 'Spotify, YouTube & nhạc tập trung'],
  ['chatbot', 'Trợ lý AI', 'Hội thoại Gemini AI 24/7']
];

export const DEFAULT_SHORTCUTS = {
  a: 'ailab',
  b: 'brain',
  l: 'lifeos',
  c: 'lounge',
  d: 'drop',
  s: 'studio',
  n: 'notes',
  t: 'tasks',
  k: 'tools'
};

export function defaultWorkspacePrefs() {
  return {
    wallpaper: 'default',
    customBg: '',
    density: 'comfortable',
    widgetOrder: WS_WIDGET_CATALOG.map(w => w[0]),
    hiddenWidgets: ['focus', 'sticky'],
    pinnedApps: WS_APP_CATALOG.slice(0, 9).map(a => a[0]),
    shortcuts: { ...DEFAULT_SHORTCUTS },
    stickyNote: ''
  };
}

function storageKey() {
  const uid = state.session?.user?.id || 'guest';
  const sid = state.session?.shopId || 'default';
  return `tuspace-ws-prefs-v1:${uid}:${sid}`;
}

export function getWorkspacePrefs() {
  const base = defaultWorkspacePrefs();
  try {
    if (typeof localStorage === 'undefined') return base;
    const raw = localStorage.getItem(storageKey());
    if (!raw) return base;
    const saved = JSON.parse(raw);
    const validWidgets = new Set(WS_WIDGET_CATALOG.map(w => w[0]));
    const order = Array.isArray(saved.widgetOrder)
      ? [...new Set([...saved.widgetOrder.filter(k => validWidgets.has(k)), ...base.widgetOrder])]
      : base.widgetOrder;
    const hidden = Array.isArray(saved.hiddenWidgets)
      ? saved.hiddenWidgets.filter(k => validWidgets.has(k))
      : base.hiddenWidgets;
    const validApps = new Set(WS_APP_CATALOG.map(a => a[0]));
    const pinned = Array.isArray(saved.pinnedApps) && saved.pinnedApps.length
      ? [...new Set(saved.pinnedApps.filter(a => validApps.has(a)))]
      : base.pinnedApps;
    const shortcuts = saved.shortcuts && typeof saved.shortcuts === 'object'
      ? Object.fromEntries(Object.entries(saved.shortcuts).filter(([k, v]) => /^[a-z0-9]$/.test(k) && validApps.has(v)))
      : base.shortcuts;
    const wp = WS_WALLPAPERS.some(x => x[0] === saved.wallpaper) ? saved.wallpaper : 'default';
    const customBg = typeof saved.customBg === 'string' && (/^https:\/\//i.test(saved.customBg) || /^data:image\/(png|jpeg|webp);base64,/i.test(saved.customBg))
      ? saved.customBg
      : '';
    return {
      wallpaper: wp,
      customBg,
      density: saved.density === 'compact' ? 'compact' : 'comfortable',
      widgetOrder: order,
      hiddenWidgets: hidden,
      pinnedApps: pinned,
      shortcuts,
      stickyNote: typeof saved.stickyNote === 'string' ? saved.stickyNote.slice(0, 4000) : ''
    };
  } catch {
    return base;
  }
}

let syncTimer = 0;
function findCloudPrefRecord() {
  return (state.data?.records || []).find(r => r.kind === 'wspref' && r.title === '__workspace_prefs__') || null;
}

function scheduleCloudSync(prefs) {
  if (!state.session?.user || typeof setTimeout === 'undefined') return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      const payload = JSON.stringify(prefs);
      if (payload.length > 118000) return;
      const existing = findCloudPrefRecord();
      const body = { kind: 'wspref', title: '__workspace_prefs__', body: payload, status: 'active', tags: 'sync' };
      const saved = existing
        ? await api(`records/${existing.id}`, 'PATCH', body)
        : await api('records', 'POST', body);
      if (saved && state.data?.records) {
        const idx = state.data.records.findIndex(r => r.id === saved.id);
        if (idx >= 0) state.data.records[idx] = saved;
        else state.data.records.push(saved);
      }
    } catch {}
  }, 650);
}

export function hydrateWorkspacePrefsFromCloud() {
  try {
    const rec = findCloudPrefRecord();
    if (!rec?.body) return false;
    const parsed = JSON.parse(rec.body);
    if (!parsed || typeof parsed !== 'object') return false;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(storageKey(), JSON.stringify(parsed));
    }
    return true;
  } catch {
    return false;
  }
}

export function saveWorkspacePrefs(patch) {
  const next = { ...getWorkspacePrefs(), ...patch };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(storageKey(), JSON.stringify(next));
    }
  } catch {}
  scheduleCloudSync(next);
  return next;
}

export function resetWorkspacePrefs() {
  const fresh = defaultWorkspacePrefs();
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(storageKey());
    }
  } catch {}
  scheduleCloudSync(fresh);
  return fresh;
}

export function workspaceShellAttrs() {
  const p = getWorkspacePrefs();
  const safeBg = p.customBg ? ` style="--ws-custom-bg:url('${esc(p.customBg.replace(/'/g, '%27'))}')"` : '';
  return ` data-ws-wp="${esc(p.wallpaper)}" data-ws-density="${esc(p.density)}"${p.customBg ? ' data-ws-has-img="1"' : ''}${safeBg}`;
}

export function renderCustomizerModalHtml(activeTab = 'widgets') {
  const p = getWorkspacePrefs();
  const shops = state.session?.shops || [];
  const curShopId = state.session?.shopId || '';
  const tab = ['widgets', 'wallpaper', 'apps', 'shortcuts', 'spaces'].includes(activeTab) ? activeTab : 'widgets';

  let body = '';
  if (tab === 'widgets') {
    body = `
      <p class="small-text muted" style="margin:0 0 10px">Bật/tắt và sắp xếp thứ tự hiển thị từng Widget trên màn hình Tổng quan của không gian này.</p>
      <div class="wsc-list">
        ${p.widgetOrder.map((wId, idx) => {
          const meta = WS_WIDGET_CATALOG.find(x => x[0] === wId);
          if (!meta) return '';
          const visible = !p.hiddenWidgets.includes(wId);
          return `<div class="wsc-row ${visible ? '' : 'is-off'}">
            <label class="wsc-check">
              <input type="checkbox" data-wsc-toggle-widget="${esc(wId)}" ${visible ? 'checked' : ''}>
              <span><b>${esc(meta[1])}</b><small>${esc(meta[2])}</small></span>
            </label>
            <div class="wsc-arrows">
              <button type="button" class="icon-btn" data-action="wsc-widget-move" data-widget="${esc(wId)}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Đưa lên">↑</button>
              <button type="button" class="icon-btn" data-action="wsc-widget-move" data-widget="${esc(wId)}" data-dir="1" ${idx === p.widgetOrder.length - 1 ? 'disabled' : ''} aria-label="Đưa xuống">↓</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    `;
  } else if (tab === 'wallpaper') {
    body = `
      <p class="small-text muted" style="margin:0 0 10px">Chọn nền không gian hoặc tải ảnh nền riêng (lưu độc lập cho từng không gian làm việc).</p>
      <div class="wsc-wp-grid">
        ${WS_WALLPAPERS.map(([id, label, bg]) => `
          <button type="button" class="wsc-wp-card ${p.wallpaper === id && !p.customBg ? 'active' : ''}" data-action="wsc-set-wp" data-wp="${esc(id)}">
            <i style="background:${bg}"></i>
            <span>${esc(label)}</span>
          </button>
        `).join('')}
      </div>
      <div class="wsc-custom-bg">
        <div class="field" style="margin:0;flex:1">
          <label for="wsc-bg-url">Ảnh nền tùy chọn (HTTPS URL hoặc tải từ máy)</label>
          <input id="wsc-bg-url" type="url" value="${esc(p.customBg.startsWith('https://') ? p.customBg : '')}" placeholder="https://images.unsplash.com/...">
        </div>
        <button type="button" class="btn outline small" data-action="wsc-apply-bg-url">Áp dụng URL</button>
        <label class="btn outline small" for="wsc-bg-file" style="cursor:pointer">📷 Tải ảnh máy<input id="wsc-bg-file" type="file" accept="image/png,image/jpeg,image/webp" hidden></label>
        ${p.customBg ? '<button type="button" class="btn danger small" data-action="wsc-clear-bg">Gỡ ảnh</button>' : ''}
      </div>
      <div class="wsc-density-row">
        <span>Mật độ bố cục giao diện:</span>
        <div style="display:flex;gap:8px">
          <button type="button" class="btn ${p.density === 'comfortable' ? 'primary' : 'outline'} small" data-action="wsc-density" data-density="comfortable">Thoáng rộng</button>
          <button type="button" class="btn ${p.density === 'compact' ? 'primary' : 'outline'} small" data-action="wsc-density" data-density="compact">Gọn đa nhiệm</button>
        </div>
      </div>
    `;
  } else if (tab === 'apps') {
    body = `
      <p class="small-text muted" style="margin:0 0 10px">Chọn những ứng dụng muốn ghim ngay trên màn hình chính Personal OS (${p.pinnedApps.length}/${WS_APP_CATALOG.length} đang ghim).</p>
      <div class="wsc-apps-grid">
        ${WS_APP_CATALOG.map(([id, title, sub]) => {
          const on = p.pinnedApps.includes(id);
          return `<button type="button" class="wsc-app-chip ${on ? 'active' : ''}" data-action="wsc-toggle-app" data-app="${esc(id)}">
            <span class="wsc-app-ico">${icon(navIcons[id] || 'spark')}</span>
            <span><b>${esc(title)}</b><small>${esc(sub)}</small></span>
            <i class="wsc-pin-mark">${on ? '✓' : '+'}</i>
          </button>`;
        }).join('')}
      </div>
    `;
  } else if (tab === 'shortcuts') {
    const entries = Object.entries(p.shortcuts);
    body = `
      <p class="small-text muted" style="margin:0 0 10px">Nhấn tổ hợp <code>Alt + Phím</code> ở bất kỳ đâu trong không gian làm việc để nhảy tức thì sang ứng dụng tương ứng.</p>
      <div class="wsc-list">
        ${entries.map(([k, route]) => `
          <div class="wsc-row">
            <div style="display:flex;align-items:center;gap:10px">
              <kbd class="wsc-kbd">Alt + ${esc(k.toUpperCase())}</kbd>
              <b>${esc(labels[route] || route)}</b>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <select data-wsc-shortcut-route="${esc(k)}" aria-label="Ứng dụng cho Alt+${esc(k.toUpperCase())}">
                ${WS_APP_CATALOG.map(([aid, title]) => `<option value="${esc(aid)}" ${aid === route ? 'selected' : ''}>${esc(title)}</option>`).join('')}
              </select>
              <button type="button" class="icon-btn" data-action="wsc-shortcut-del" data-key="${esc(k)}" aria-label="Xóa phím tắt">×</button>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="wsc-add-shortcut">
        <input id="wsc-new-key" type="text" maxlength="1" placeholder="Phím (a-z, 1-9)" aria-label="Phím tắt mới">
        <select id="wsc-new-route" aria-label="Chọn ứng dụng">
          ${WS_APP_CATALOG.map(([aid, title]) => `<option value="${esc(aid)}">${esc(title)}</option>`).join('')}
        </select>
        <button type="button" class="btn primary small" data-action="wsc-shortcut-add">+ Gán phím tắt</button>
      </div>
    `;
  } else {
    body = `
      <p class="small-text muted" style="margin:0 0 10px">Mỗi không gian làm việc có dữ liệu, hình nền, bố cục widget và phím tắt độc lập hoàn toàn.</p>
      <div class="wsc-list">
        ${shops.map(s => `
          <div class="wsc-row ${s.id === curShopId ? 'is-active-space' : ''}">
            <div>
              <b>${esc(s.name)} ${s.id === curShopId ? '<span class="tag green">Đang mở</span>' : ''}</b>
              <small>Vai trò: ${esc(s.role === 'owner' ? 'Chủ không gian' : 'Thành viên')}</small>
            </div>
            ${s.id === curShopId ? '' : `<button type="button" class="btn outline small" data-action="wsc-switch-space" data-shop-id="${esc(s.id)}">Chuyển sang</button>`}
          </div>
        `).join('')}
      </div>
      <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn primary small" data-action="space-new">+ Tạo không gian làm việc riêng mới</button>
      </div>
    `;
  }

  return `<div class="wsc-root" id="wsc-modal-root" data-wsc-tab="${esc(tab)}">
    <div class="wsc-tabs" role="tablist">
      <button type="button" class="${tab === 'widgets' ? 'active' : ''}" data-action="wsc-tab" data-tab="widgets">🧩 Widget</button>
      <button type="button" class="${tab === 'wallpaper' ? 'active' : ''}" data-action="wsc-tab" data-tab="wallpaper">🌌 Hình nền</button>
      <button type="button" class="${tab === 'apps' ? 'active' : ''}" data-action="wsc-tab" data-tab="apps">📱 Ứng dụng</button>
      <button type="button" class="${tab === 'shortcuts' ? 'active' : ''}" data-action="wsc-tab" data-tab="shortcuts">⌨️ Phím tắt</button>
      <button type="button" class="${tab === 'spaces' ? 'active' : ''}" data-action="wsc-tab" data-tab="spaces">🪐 Không gian riêng</button>
    </div>
    <div class="wsc-body">${body}</div>
    <div class="wsc-foot">
      <button type="button" class="btn outline small" data-action="wsc-reset">↺ Khôi phục mặc định</button>
      <span class="wsc-sync-note">☁ Tự động đồng bộ đa thiết bị</span>
      <button type="button" class="btn primary small" data-action="close-modal">Xong</button>
    </div>
  </div>`;
}
