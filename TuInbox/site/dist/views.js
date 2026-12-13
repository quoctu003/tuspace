import { loungeView, aiLabView, dropView, studioView, connectView, superToolsView } from './space-hub.js';
import { lifeOsView, digitalBrainView, computeLifeRpg } from './personal-os.js';
import { state, esc, icon, avatar, labels, navIcons, money, date, time, dayKey, shortTime, memberName } from './core.js';
import { getWorkspacePrefs, workspaceShellAttrs, WS_APP_CATALOG } from './workspace-customizer.js';

const button = (action, text, ic = 'plus', cls = 'primary', attrs = '') => `<button class="btn ${cls}" data-action="${action}" ${attrs}>${icon(ic)}${text}</button>`;
const metric = (title, value, sub, ic) => `<div class="metric"><div class="metric-label">${title}${icon(ic)}</div><strong>${value}</strong><small>${sub}</small></div>`;
export const empty = (title, body, ic = 'spark', action = '') => `<div class="empty">${icon(ic)}<h3>${title}</h3><p>${body}</p>${action}</div>`;
export const heading = (title, sub, actions = '') => `<div class="page-heading"><div><h1>${title}</h1><p>${sub}</p></div><div class="page-actions">${actions}</div></div>`;
const recordAdd = (kind, label = 'Thêm mới') => button('record-new', label, 'plus', 'primary', `data-kind="${kind}"`);
const d = () => state.data;
const filterTasks = () => (d().records || []).filter(r => r.kind === 'task');

export function shell(content) {
  const user = state.session.user;
  const webUnread = state.session.isSiteOwner ? (d().conversations || []).reduce((s, c) => s + (c.unread || 0), 0) : 0;
  const pendingBk = d().hubCounts?.pendingBookings || 0;
  const nav = key => {
    const pill = key === 'lounge' && webUnread ? `<span class="pill-count">${webUnread}</span>`
      : key === 'connect' && pendingBk ? `<span class="pill-count">${pendingBk}</span>` : '';
    return `<a class="nav-item ${state.route === key ? 'active' : ''}" href="#${key}" title="${labels[key]}">${icon(navIcons[key])}<span>${labels[key]}</span>${pill}</a>`;
  };
  const hasNotice = webUnread > 0 || pendingBk > 0;
  return `<div class="app-shell"><aside class="sidebar" id="sidebar"><a class="brand" href="/" title="Về trang chủ Tú Space"><img class="brand-emblem" src="icon.svg" alt="" width="32" height="32"><span data-site-name>${esc(state.session?.settings?.productName || 'Tú Space')}</span></a><div class="space-picker">${icon('building')}<select id="space-switch" aria-label="Chuyển không gian">${state.session.shops.map(s => `<option value="${esc(s.id)}" ${s.id === state.session.shopId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select><button type="button" class="icon-btn" data-action="space-new" title="Tạo không gian làm việc riêng mới" aria-label="Tạo không gian mới" style="flex-shrink:0">${icon('plus')}</button></div><div class="nav-label">KHÔNG GIAN CHÍNH</div>${['overview', 'ailab', 'brain', 'lifeos', 'lounge', 'drop', 'studio', 'connect'].map(nav).join('')}<div class="nav-label">CÁ NHÂN</div>${['tasks', 'calendar', 'notes', 'files', 'finance', 'habits', 'bookmarks', 'tools', 'music', 'chatbot'].map(nav).join('')}<div class="sidebar-bottom">${state.session.isSiteOwner ? '<div class="nav-label">QUẢN TRỊ</div>' + nav('admin') + nav('profile') + `<button class="nav-item" type="button" data-action="admin-control-panel" style="width:100%;border:0;background:transparent;color:inherit;text-align:left" title="Bảng điều khiển Quản trị 3D">${icon('spark')}<span>Bảng điều khiển 3D</span></button>` : ''}${nav('settings')}<button class="nav-item" data-action="help" style="width:100%;border:0;background:transparent;color:inherit;text-align:left">${icon('help')}<span>Hướng dẫn</span></button><div class="personal-card">${avatar(user.name, user.id)}<div><b>${esc(user.name)}</b><small>${state.session.isSiteOwner ? 'Admin Tú Space' : 'Không gian cá nhân'}</small></div><button class="icon-btn" type="button" data-action="account" title="Tài khoản" aria-label="Tài khoản">${icon('dots')}</button><button class="icon-btn sidebar-logout-btn" type="button" data-action="logout" title="Đăng xuất" aria-label="Đăng xuất">${icon('logout')}</button></div></div></aside><div class="main-shell"${workspaceShellAttrs()}><header class="topbar"><div class="breadcrumb"><button class="icon-btn mobile-toggle" data-action="menu" aria-label="Mở menu">${icon('menu')}</button><span>Không gian</span>${icon('chevron')}<b>${labels[state.route] || labels.overview}</b></div><div class="top-actions"><button class="live-status" id="inbox-live" type="button" data-status="${esc(state.streamStatus || 'connecting')}" data-action="inbox-refresh" aria-live="polite" title="Đồng bộ thời gian thực">${state.streamStatus === 'live' ? 'Trực tuyến' : state.streamStatus === 'offline' ? 'Mất mạng' : 'Đang kết nối…'}</button><button class="btn outline small" type="button" data-action="ws-customizer" title="Tự bố trí widget, hình nền, ứng dụng &amp; phím tắt">🎨 Tùy biến</button>${state.session.isSiteOwner ? `<button class="btn outline small admin-cmdk-topbtn" type="button" data-action="admin-control-panel" title="Bảng điều khiển Quản trị 3D (Quyền Admin)">✦ Bảng điều khiển</button>` : ''}<button class="global-search" data-action="global-search">${icon('search')}<span>Tìm nhanh...</span><kbd>⌘ K</kbd></button><button class="icon-btn" data-action="theme" aria-label="Đổi giao diện sáng tối">${icon(document.body.classList.contains('dark') ? 'sun' : 'moon')}</button><button class="icon-btn notification-btn" data-action="notifications" aria-label="Thông báo">${icon('bell')}${hasNotice ? '<span class="dot"></span>' : ''}</button>${avatar(user.name, user.id)}<button class="btn outline small top-logout-btn" type="button" data-action="logout" title="Đăng xuất khỏi không gian">${icon('logout')}<span>Đăng xuất</span></button></div></header><main class="page" id="page">${content}</main></div></div>`;
}

export function overview() {
  const records = d().records || [];
  const rpg = computeLifeRpg(records);
  const tasks = filterTasks();
  const incomplete = tasks.filter(r => r.status !== 'done');
  const upcomingEvents = records.filter(r => r.kind === 'event' && r.date && new Date(r.date) >= new Date()).sort((a, b) => new Date(a.date) - new Date(b.date));
  const habitList = records.filter(r => r.kind === 'habit');
  const curMonth = dayKey().slice(0, 7);
  const finMonth = records.filter(r => r.kind === 'finance' && dayKey(r.date || r.createdAt).slice(0, 7) === curMonth);
  const monthNet = finMonth.reduce((s, r) => s + (r.status === 'income' ? (r.amount || 0) : -(r.amount || 0)), 0);
  const studioCount = records.filter(r => ['flashdeck', 'whiteboard', 'snippet', 'lifegit', 'vault'].includes(r.kind)).length;
  const hc = d().hubCounts || { loungeMessages: 0, activeDrops: 0, guestbookEntries: 0, pendingBookings: 0 };
  const todayLabel = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const isFreshSpace = !records.some(r => ['task', 'note', 'habit', 'event', 'finance', 'bookmark', 'lifegit', 'vault'].includes(r.kind));

  const tickerItems = [
    `<b>LV.${rpg.level}</b> ${esc(rpg.title)} (${rpg.xp} XP)`,
    `<b>${incomplete.length}</b> việc cần làm`,
    `<b>${studioCount}</b> mục đã lưu`,
    `<b>${hc.loungeMessages}</b> tin phòng chat`,
    `<b>AI Lab</b> Flashcard &amp; Code`,
    `<b>Bộ não số</b> Két AES-256`,
    `<b>Tú Drop</b> Truyền PIN 6 số`,
    `<b>Bảng trắng</b> Sơ đồ &amp; UI`
  ];
  const tickerHtml = `<div class="ws-ticker" aria-hidden="true"><div class="ws-ticker-track">${[...tickerItems, ...tickerItems].map(it => `<span>${it}<i>✦</i></span>`).join('')}</div></div>`;

  const prefs = getWorkspacePrefs();
  const shortcutByRoute = {};
  for (const [k, r] of Object.entries(prefs.shortcuts || {})) {
    if (!shortcutByRoute[r]) shortcutByRoute[r] = k.toUpperCase();
  }
  const appEntries = (prefs.pinnedApps || []).map(id => WS_APP_CATALOG.find(x => x[0] === id)).filter(Boolean);
  const nowClock = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const widgets = {
    ticker: tickerHtml,
    welcome: `<div class="welcome-panel"><div><div class="eyebrow">PERSONAL OS · LV.${rpg.level} (${rpg.xp} XP) · ${esc(rpg.title.toUpperCase())}</div><h2>Không gian của bạn</h2><p>Đang có <b>${incomplete.length}</b> việc mở, <b>${studioCount}</b> mục lưu trữ và <b>${hc.loungeMessages}</b> tin nhắn.</p><div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn primary small" href="#ailab">${icon('spark')}AI Lab</a><a class="btn outline small" href="#brain">${icon('brain')}Bộ não số</a><a class="btn outline small" href="#lifeos">${icon('git')}Life OS</a>${isFreshSpace ? `<button type="button" class="btn outline small" data-action="seed-starter">${icon('plus')}Tạo mẫu nhanh</button>` : `<a class="btn outline small" href="#drop">${icon('qr')}Tú Drop</a>`}</div></div><div class="welcome-art">LV.${rpg.level}</div></div>`,
    metrics: `<div class="metric-grid">${metric('Cấp độ', `LV.${rpg.level}`, `${rpg.xp} XP · ${esc(rpg.title)}`, 'git')}${metric('Hôm nay', incomplete.filter(r => r.date && dayKey(r.date) === dayKey()).length, `${incomplete.length} việc mở`, 'checksquare')}${metric('Lưu trữ', studioCount, 'Thẻ, sơ đồ, két mật', 'brain')}${metric('Kết nối', hc.loungeMessages + hc.guestbookEntries, hc.pendingBookings ? `${hc.pendingBookings} lịch chờ duyệt` : 'Chat & lưu bút', 'chat')}</div>`,
    apps: `<div class="module-grid">${appEntries.map(([k, title, sub]) => `<a class="module-link" href="#${k}"><span class="mod-ico">${icon(navIcons[k] || 'spark')}</span><div class="mod-copy"><h3>${title}${shortcutByRoute[k] ? ` <kbd class="mod-kbd">Alt+${esc(shortcutByRoute[k])}</kbd>` : ''}</h3><p>${sub}</p></div></a>`).join('')}</div>`,
    focus: `<section class="panel wsc-focus-widget"><div class="panel-head"><h3>⏱ Đồng hồ &amp; Tập trung nhanh</h3><strong style="font-size:1.25rem;color:var(--green)">${esc(nowClock)}</strong></div><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><span class="small-text muted">Khởi động phiên Pomodoro giữ nhịp tập trung ngay từ màn hình chính.</span><div style="display:flex;gap:8px"><button type="button" class="btn primary small" data-action="timer-toggle">${state.timerRunning ? '⏸ Tạm dừng' : '▶ Bắt đầu ' + (state.timerPreset || 25) + 'p'}</button><a class="btn outline small" href="#tools">Mở Pomodoro</a></div></div></section>`,
    agenda: `<div class="grid-two"><section class="panel"><div class="panel-head"><h3>Việc cần làm</h3><a href="#tasks" class="small-text muted">Tất cả</a></div>${incomplete.slice(0, 4).map(r => `<div class="list-row"><button class="icon-btn" data-action="task-done" data-id="${r.id}" aria-label="Hoàn thành ${esc(r.title)}">${icon('checksquare')}</button><div><b>${esc(r.title)}</b><small>${r.date ? date(r.date) : 'Chưa đặt hạn'}</small></div></div>`).join('') || empty('Chưa có việc', 'Thêm việc cần làm hôm nay.', 'checksquare', recordAdd('task'))}</section><section class="panel"><div class="panel-head"><h3>Lịch sắp tới</h3><a href="#calendar" class="small-text muted">Xem lịch</a></div>${upcomingEvents.slice(0, 4).map(ev => `<div class="list-row"><div><b>${esc(ev.title)}</b><small>${date(ev.date)} · ${time(ev.date)}</small></div><button class="icon-btn right" data-action="record-edit" data-id="${ev.id}" aria-label="Xem lịch hẹn">${icon('edit')}</button></div>`).join('') || empty('Trống lịch', 'Chưa có lịch hẹn sắp tới.', 'calendar', recordAdd('event', 'Thêm lịch'))}</section></div>`,
    pulse: `<div class="pulse-grid"><section class="panel"><div class="panel-head"><h3>Thói quen</h3><a href="#habits" class="small-text muted">7 ngày</a></div>${habitList.slice(0, 3).map(h => {
      const doneToday = (h.tags || '').split(',').includes(dayKey());
      return `<div class="list-row"><div><b>${esc(h.title)}</b><small>${doneToday ? 'Đã xong hôm nay ✓' : 'Chưa đánh dấu'}</small></div><button class="btn ${doneToday ? 'outline' : 'primary'} small right" data-action="habit-check" data-id="${h.id}">${doneToday ? 'Xong' : 'Đánh dấu'}</button></div>`;
    }).join('') || `<p class="small-text muted" style="margin:0 0 12px">Theo dõi thói quen hằng ngày.</p><button class="btn outline small" data-action="record-new" data-kind="habit">${icon('plus')}Tạo thói quen</button>`}</section><section class="panel"><div class="panel-head"><h3>Thu chi tháng</h3><a href="#finance" class="small-text muted">Chi tiết</a></div><strong style="display:block;font-size:1.5rem;color:${monthNet >= 0 ? 'var(--green)' : '#f87171'};margin-bottom:6px">${monthNet >= 0 ? '+' : ''}${money(monthNet)}</strong><p class="small-text muted" style="margin:0 0 14px">${finMonth.length} giao dịch tháng ${curMonth.slice(5)}/${curMonth.slice(0, 4)}</p><button class="btn outline small" data-action="record-new" data-kind="finance">${icon('plus')}Ghi giao dịch</button></section><section class="panel"><div class="panel-head"><h3>Lối tắt &amp; Phím nhanh</h3><button type="button" class="btn plain small" data-action="ws-customizer" data-tab="shortcuts">Tùy chỉnh</button></div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn outline small" href="#lifeos">Cột mốc</a><a class="btn outline small" href="#brain">Két AES-256</a><a class="btn outline small" href="#ailab">Hội đồng AI</a><a class="btn outline small" href="#tools">Công cụ</a></div></section></div>`,
    sticky: `<section class="panel wsc-sticky-widget"><div class="panel-head"><h3>📝 Ghi chú Dán nhanh (Tự lưu theo không gian)</h3><span class="small-text muted">Riêng cho không gian đang mở</span></div><textarea id="ws-sticky-note" rows="3" maxlength="4000" placeholder="Ghi nhanh ý tưởng, mục tiêu hoặc danh sách việc trong ngày...">${esc(prefs.stickyNote || '')}</textarea></section>`
  };

  const orderedHtml = (prefs.widgetOrder || [])
    .filter(k => !(prefs.hiddenWidgets || []).includes(k) && widgets[k])
    .map(k => widgets[k])
    .join('');

  const headActions = `<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn outline small" data-action="ws-customizer">🎨 Tùy biến không gian</button><button type="button" class="btn outline small" data-action="space-new">+ Không gian riêng</button>${button('quick-add', 'Tạo nhanh', 'plus')}</div>`;
  return `<div class="page-content">${heading('Chào ' + esc(state.session.user.name.split(' ').at(-1) || ''), todayLabel, headActions)}${orderedHtml}</div>`;
}

export function tasks() {
  const q = (state.taskSearch || '').trim().toLowerCase();
  const tf = state.taskFilter || 'all';
  const now = new Date();
  const allTasks = filterTasks();
  const doneCount = allTasks.filter(r => r.status === 'done').length;
  const pct = allTasks.length ? Math.round(doneCount / allTasks.length * 100) : 0;
  const rows = allTasks.filter(r => {
    const overdue = r.date && r.status !== 'done' && new Date(r.date) < now;
    const matchFilter = tf === 'all' || (tf === 'overdue' ? overdue : tf === 'active' ? r.status !== 'done' : r.status === tf);
    return matchFilter && (!q || (r.title + ' ' + r.body + ' ' + r.tags).toLowerCase().includes(q));
  });
  return `<div class="page-content">${heading('Công việc', 'Quản lý đầu việc theo trạng thái.', recordAdd('task', 'Thêm việc'))}${allTasks.length ? `<div class="task-progress-banner"><div><b>Tiến độ</b><span class="muted small-text">${doneCount}/${allTasks.length} hoàn tất (${pct}%)</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div></div>` : ''}<div class="view-toolbar" style="flex-wrap:wrap"><div class="search-input">${icon('search')}<input id="task-search" value="${esc(state.taskSearch || '')}" placeholder="Tìm việc hoặc nhãn..." aria-label="Tìm công việc"></div><div class="filter-pills">${[['all', 'Tất cả'], ['active', 'Đang mở'], ['overdue', 'Quá hạn'], ['done', 'Xong']].map(([k, label]) => `<button type="button" class="timer-preset ${tf === k ? 'active' : ''}" data-action="task-filter" data-filter="${k}">${label}</button>`).join('')}</div><span class="muted small-text">${rows.length} mục</span></div><div class="kanban">${[['todo', 'Cần làm'], ['doing', 'Đang làm'], ['done', 'Hoàn thành']].map(([status, name]) => `<section class="kanban-col"><div class="kanban-heading"><span>${name} <span class="pill-count">${rows.filter(r => r.status === status).length}</span></span><button class="icon-btn" data-action="record-new" data-kind="task" data-status="${status}" aria-label="Thêm công việc">${icon('plus')}</button></div>${rows.filter(r => r.status === status).map(r => {
    const overdue = r.date && r.status !== 'done' && new Date(r.date) < now;
    return `<article class="task-card"><div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px"><h3 style="margin:0;flex:1"><button class="btn plain" data-action="record-edit" data-id="${r.id}" style="padding:0;text-align:left;white-space:normal;font-size:inherit">${esc(r.title)}</button></h3>${r.status !== 'done' ? `<button type="button" class="icon-btn" data-action="task-done" data-id="${r.id}" title="Đánh dấu hoàn thành" aria-label="Hoàn thành ${esc(r.title)}">${icon('check')}</button>` : ''}</div>${r.body ? `<p style="margin-top:8px">${esc(r.body)}</p>` : ''}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${r.tags ? `<span class="tag purple">${esc(r.tags)}</span>` : ''}${overdue ? '<span class="tag red">Quá hạn</span>' : ''}</div><footer style="margin-top:14px"><span>${r.date ? date(r.date) : 'Chưa đặt hạn'}</span><select data-task-status="${r.id}" aria-label="Trạng thái ${esc(r.title)}">${[['todo', 'Cần làm'], ['doing', 'Đang làm'], ['done', 'Hoàn thành']].map(([k, n]) => `<option value="${k}" ${r.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select></footer></article>`;
  }).join('') || '<p class="muted small-text" style="padding:15px 5px">Chưa có công việc ở đây.</p>'}</section>`).join('')}</div></div>`;
}

export function notes() {
  const allNotes = (d().records || []).filter(r => r.kind === 'note');
  const noteTags = [...new Set(allNotes.flatMap(r => (r.tags || '').split(',')).map(t => t.trim()).filter(Boolean))].slice(0, 8);
  const tagFilter = state.noteTag || 'all';
  const rows = allNotes.filter(r => (tagFilter === 'all' || (r.tags || '').split(',').map(x => x.trim()).includes(tagFilter)) && (r.title + ' ' + r.body + ' ' + r.tags).toLowerCase().includes((state.recordSearch || '').toLowerCase())).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  return `<div class="page-content">${heading('Ghi chú', 'Lưu nhanh ý tưởng và tài liệu cá nhân.', recordAdd('note', 'Viết ghi chú'))}<div class="view-toolbar" style="flex-wrap:wrap"><div class="search-input">${icon('search')}<input id="record-search" value="${esc(state.recordSearch || '')}" placeholder="Tìm ghi chú..." aria-label="Tìm ghi chú"></div>${noteTags.length ? `<div class="filter-pills"><button type="button" class="timer-preset ${tagFilter === 'all' ? 'active' : ''}" data-action="note-tag" data-tag="all">Tất cả</button>${noteTags.map(tg => `<button type="button" class="timer-preset ${tagFilter === tg ? 'active' : ''}" data-action="note-tag" data-tag="${esc(tg)}">#${esc(tg)}</button>`).join('')}</div>` : ''}<span class="muted small-text">${rows.length} ghi chú</span></div><div class="notes-grid">${rows.map(r => {
    const words = (r.body || '').trim() ? (r.body || '').trim().split(/\s+/).length : 0;
    return `<article class="note-card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">${icon('note')}<div style="display:inline-flex;gap:2px"><button type="button" class="icon-btn" data-action="note-copy" data-id="${r.id}" aria-label="Sao chép ghi chú" title="Sao chép nội dung">${icon('copy')}</button><button type="button" class="icon-btn" data-action="note-download" data-id="${r.id}" aria-label="Tải ghi chú TXT" title="Tải xuống .txt">${icon('download')}</button></div></div><button type="button" class="btn plain" data-action="record-edit" data-id="${r.id}" style="padding:0;text-align:left;white-space:normal;display:block;width:100%"><h3>${esc(r.title)}</h3><p>${esc((r.body || '').slice(0, 260))}</p></button><footer>${r.tags ? `<span class="tag">${esc(r.tags)}</span> · ` : ''}${words} từ · ${date(r.updatedAt || r.createdAt)}</footer></article>`;
  }).join('')}</div>${!rows.length ? empty('Chưa có ghi chú', 'Tạo ghi chú đầu tiên của bạn.', 'note', recordAdd('note')) : ''}</div>`;
}

export function calendar() {
  const month = state.calendar;
  const year = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(year, m, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, m, 1 - offset);
  const events = (d().records || []).filter(r => r.kind === 'event');
  return `<div class="page-content">${heading('Lịch cá nhân', 'Theo dõi lịch trình theo tháng.', recordAdd('event', 'Thêm lịch'))}<section class="panel"><div class="calendar-top"><h3>Tháng ${m + 1}, ${year}</h3><div><button class="icon-btn" data-action="calendar-prev" aria-label="Tháng trước">${icon('back')}</button><button class="btn outline small" data-action="calendar-today">Hôm nay</button><button class="icon-btn" data-action="calendar-next" aria-label="Tháng sau">${icon('chevron')}</button></div></div><div class="calendar-grid">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(n => `<div class="calendar-weekday">${n}</div>`).join('')}${Array.from({ length: 42 }, (_, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const key = dayKey(day);
    return `<div class="calendar-day ${day.getMonth() !== m ? 'faded' : ''} ${key === dayKey() ? 'today' : ''}" data-action="calendar-day" data-date="${key}" role="button" tabindex="0"><span class="date-num">${day.getDate()}</span>${events.filter(r => r.date && dayKey(r.date) === key).map(r => `<button class="calendar-event full-width" data-action="record-edit" data-id="${r.id}" style="border:0;text-align:left">${time(r.date)} ${esc(r.title)}</button>`).join('')}</div>`;
  }).join('')}</div></section><section class="panel" style="margin-top:20px"><div class="panel-head"><h3>Sắp tới</h3><button type="button" class="btn outline small" data-action="record-new" data-kind="event">${icon('plus')}Tạo mới</button></div>${events.filter(r => r.date && new Date(r.date) >= new Date(Date.now() - 86400000)).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 6).map(ev => `<div class="list-row"><div><b>${esc(ev.title)}</b><small>${date(ev.date)} · ${time(ev.date)}${ev.body ? ' — ' + esc(ev.body.slice(0, 80)) : ''}</small></div><button class="btn outline small right" data-action="record-edit" data-id="${ev.id}">${icon('edit')}Sửa</button></div>`).join('') || '<p class="small-text muted" style="margin:0">Chọn một ô ngày trên lịch để thêm sự kiện.</p>'}</section></div>`;
}

export function finance() {
  const all = (d().records || []).filter(r => r.kind === 'finance').sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
  const months = [...new Set([dayKey().slice(0, 7), ...all.map(r => dayKey(r.date || r.createdAt).slice(0, 7))])].sort((a, b) => b.localeCompare(a));
  const month = state.financeMonth || 'all';
  const typeFilter = state.financeType || 'all';
  const fq = (state.financeSearch || '').trim().toLowerCase();
  const monthRows = month === 'all' ? all : all.filter(r => dayKey(r.date || r.createdAt).slice(0, 7) === month);
  const rows = monthRows.filter(r => (typeFilter === 'all' || r.status === typeFilter) && (!fq || (r.title + ' ' + r.body + ' ' + r.tags).toLowerCase().includes(fq)));
  const income = monthRows.filter(i => i.status === 'income').reduce((s, r) => s + (r.amount || 0), 0);
  const expense = monthRows.filter(i => i.status === 'expense').reduce((s, r) => s + (r.amount || 0), 0);
  const cats = {};
  monthRows.filter(r => r.status === 'expense').forEach(r => {
    const k = (r.tags || 'Khác').trim() || 'Khác';
    cats[k] = (cats[k] || 0) + (r.amount || 0);
  });
  const catRows = Object.entries(cats).sort((a, b) => b[1] - a[1]);
  return `<div class="page-content">${heading('Thu chi', 'Theo dõi dòng tiền và danh mục chi tiêu.', `<div style="display:flex;gap:8px;flex-wrap:wrap">${rows.length ? button('finance-csv', 'Xuất CSV', 'download', 'outline') : ''}${recordAdd('finance', 'Ghi giao dịch')}</div>`)}<div class="view-toolbar" style="flex-wrap:wrap"><div class="search-input">${icon('search')}<input id="finance-search" value="${esc(state.financeSearch || '')}" placeholder="Tìm khoản thu chi..." aria-label="Tìm giao dịch"></div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><select id="finance-type" aria-label="Lọc loại giao dịch"><option value="all" ${typeFilter === 'all' ? 'selected' : ''}>Thu &amp; chi</option><option value="income" ${typeFilter === 'income' ? 'selected' : ''}>Khoản thu</option><option value="expense" ${typeFilter === 'expense' ? 'selected' : ''}>Khoản chi</option></select><select id="finance-month" aria-label="Lọc theo tháng"><option value="all" ${month === 'all' ? 'selected' : ''}>Tất cả tháng</option>${months.map(m => `<option value="${m}" ${month === m ? 'selected' : ''}>Tháng ${m.slice(5)}/${m.slice(0, 4)}</option>`).join('')}</select><span class="muted small-text">${rows.length} mục</span></div></div><div class="metric-grid" style="grid-template-columns:repeat(3,1fr)">${metric('Tổng thu', money(income), 'Trong kỳ lọc', 'wallet')}${metric('Tổng chi', money(expense), 'Trong kỳ lọc', 'wallet')}${metric('Cân đối', money(income - expense), 'Thu trừ chi', 'chart')}</div><div class="grid-two"><div class="table-wrap"><table><thead><tr><th>Giao dịch</th><th>Nhóm</th><th>Ngày</th><th>Loại</th><th>Số tiền</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.title)}</b><div class="muted small-text">${esc((r.body || '').slice(0, 60))}</div></td><td>${esc(r.tags || 'Khác')}</td><td class="muted">${date(r.date || r.createdAt)}</td><td><span class="tag ${r.status === 'income' ? 'green' : 'orange'}">${r.status === 'income' ? 'Thu' : 'Chi'}</span></td><td style="color:${r.status === 'income' ? '#34d399' : '#fbbf24'};font-weight:700">${r.status === 'income' ? '+' : '−'}${money(r.amount)}</td><td><button class="icon-btn" data-action="record-edit" data-id="${r.id}" aria-label="Sửa giao dịch">${icon('edit')}</button></td></tr>`).join('')}</tbody></table>${!rows.length ? empty('Chưa có giao dịch', 'Thêm khoản thu hoặc chi đầu tiên.', 'wallet') : ''}</div><section class="panel finance-breakdown"><h3>Chi tiêu theo danh mục</h3>${catRows.length ? catRows.map(([k, v]) => `<div class="progress-row"><div><span>${esc(k)}</span><span class="muted">${money(v)}</span></div><div class="progress-track"><div class="progress-fill" style="width:${expense ? Math.max(4, Math.round(v / expense * 100)) : 0}%"></div></div></div>`).join('') : empty('Chưa có khoản chi', 'Phân bổ chi tiêu hiển thị khi có khoản chi.', 'chart')}</section></div></div>`;
}

export function habits() {
  const rows = (d().records || []).filter(r => r.kind === 'habit');
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - 6 + i);
    return day;
  });
  return `<div class="page-content">${heading('Thói quen', 'Duy trì nhịp độ mỗi ngày.', recordAdd('habit', 'Thêm thói quen'))}${rows.map(r => {
    const tagSet = new Set((r.tags || '').split(',').filter(Boolean));
    const checked = tagSet.has(dayKey());
    let streak = 0;
    for (let k = 0; k < 365; k++) {
      const dd = new Date();
      dd.setDate(dd.getDate() - k);
      if (tagSet.has(dayKey(dd))) streak++;
      else if (k > 0) break;
    }
    return `<article class="habit-row"><div class="habit-title"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:5px"><h3 style="margin:0">${esc(r.title)}</h3>${streak > 0 ? `<span class="tag green">🔥 ${streak} ngày</span>` : `<span class="tag">${tagSet.size} lần</span>`}</div><p>${esc(r.body)}</p></div><div class="habit-week">${days.map(day => `<div class="habit-day ${tagSet.has(dayKey(day)) ? 'done' : ''}"><span>${day.toLocaleDateString('vi-VN', { weekday: 'short' })}</span><span>${tagSet.has(dayKey(day)) ? icon('check') : day.getDate()}</span></div>`).join('')}</div><button class="btn ${checked ? 'outline' : 'primary'} small" data-action="habit-check" data-id="${r.id}">${icon('check')}${checked ? 'Xong' : 'Hôm nay'}</button><button class="icon-btn" data-action="record-edit" data-id="${r.id}" aria-label="Sửa thói quen">${icon('edit')}</button></article>`;
  }).join('') || empty('Chưa có thói quen', 'Thêm thói quen bạn muốn theo dõi hằng ngày.', 'heart', recordAdd('habit'))}</div>`;
}

export function bookmarks() {
  const bq = (state.bookmarkSearch || '').trim().toLowerCase();
  const rows = (d().records || []).filter(r => r.kind === 'bookmark' && (!bq || (r.title + ' ' + r.body + ' ' + r.tags).toLowerCase().includes(bq)));
  return `<div class="page-content">${heading('Liên kết', 'Các trang web và tài liệu đã lưu.', recordAdd('bookmark', 'Lưu liên kết'))}<div class="view-toolbar"><div class="search-input">${icon('search')}<input id="bookmark-search" value="${esc(state.bookmarkSearch || '')}" placeholder="Tìm liên kết..." aria-label="Tìm liên kết"></div><span class="muted small-text">${rows.length} liên kết</span></div>${rows.map(r => `<article class="link-card">${icon('link')}<div style="min-width:0;flex:1"><h3>${esc(r.title)}</h3><p>${esc(r.body)}</p>${r.tags ? `<span class="tag" style="margin-top:7px">${esc(r.tags)}</span>` : ''}</div><div style="display:flex;gap:6px;align-items:center"><button type="button" class="icon-btn" data-action="bookmark-copy" data-id="${r.id}" aria-label="Sao chép liên kết" title="Sao chép URL">${icon('copy')}</button><a class="btn outline small" href="${safeUrl(r.body)}" rel="noopener noreferrer" target="_blank">Mở</a><button class="icon-btn" data-action="record-edit" data-id="${r.id}" aria-label="Sửa liên kết">${icon('edit')}</button></div></article>`).join('') || empty('Chưa có liên kết', 'Lưu trang web bạn thường dùng.', 'link', recordAdd('bookmark'))}</div>`;
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? esc(url.href) : '#';
  } catch {
    return '#';
  }
}

export function files() {
  const fileList = d().files || [];
  const used = d().storageUsedBytes ?? fileList.reduce((s, f) => s + f.size, 0);
  const limit = d().storageLimitBytes ?? state.session.storageLimitBytes ?? 104857600;
  const pct = Math.min(100, Math.round(used / Math.max(1, limit) * 100));
  const fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB';
  const fq = (state.fileSearch || '').trim().toLowerCase();
  const rows = fileList.filter(f => !fq || (f.name || '').toLowerCase().includes(fq));
  return `<div class="page-content">${heading('Tài liệu', 'Lưu trữ tệp riêng tư.', button('file-upload', 'Tải lên', 'upload'))}<input type="file" id="file-upload-input" class="hidden"><div class="file-dropzone" id="file-dropzone" data-action="file-upload" role="button" tabindex="0">${icon('upload')}<div><b>Kéo thả hoặc nhấn chọn tệp từ máy</b><small>Tối đa 10 MB mỗi tệp</small></div></div><div class="notice">${icon('lock')}Kho lưu trữ riêng tư.<div class="quota-bar"><div class="progress-row" style="margin:10px 0 0"><div><span>Dung lượng không gian đã dùng</span><span>${fmtSize(used)} / ${fmtSize(limit)} (${pct}%)</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div></div></div></div>${fileList.length ? `<div class="view-toolbar"><div class="search-input">${icon('search')}<input id="file-search" value="${esc(state.fileSearch || '')}" placeholder="Tìm tài liệu..." aria-label="Tìm tài liệu"></div><span class="muted small-text">${rows.length} tệp</span></div>` : ''}<div class="table-wrap"><table><thead><tr><th>Tên tệp</th><th>Dung lượng</th><th>Ngày tải</th><th></th></tr></thead><tbody>${rows.map(f => `<tr><td><div class="table-person">${icon('note')}<b>${esc(f.name)}</b></div></td><td class="muted">${f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.ceil(f.size / 1024) + ' KB'}</td><td class="muted">${date(f.createdAt)}</td><td>${button('file-download', 'Tải về', 'download', 'outline small', `data-id="${f.id}"`)}${' '}<button class="icon-btn" data-action="file-delete" data-id="${f.id}" aria-label="Xóa tệp">${icon('trash')}</button></td></tr>`).join('')}</tbody></table>${!rows.length ? empty('Chưa có tệp', 'Tải lên tệp tài liệu bạn cần lưu trữ.', 'folder', button('file-upload', 'Chọn tệp', 'upload', 'outline')) : ''}</div></div>`;
}

export function settings() {
  const codesLeft = state.session.recoveryCodesCount ?? 0;
  return `<div class="page-content">${heading('Cài đặt', 'Tài khoản, bảo mật và sao lưu dữ liệu.')}<div class="settings-grid"><section class="panel"><h3>Không gian</h3><form id="shop-settings"><div class="field"><label for="shop-name">Tên không gian</label><input id="shop-name" name="name" value="${esc(d().shop.name)}" required maxlength="100" ${d().role !== 'owner' ? 'disabled' : ''}></div><input type="hidden" name="slaMinutes" value="${d().shop.slaMinutes || 15}">${d().role === 'owner' ? '<button class="btn primary" type="submit">Lưu thay đổi</button>' : ''}</form></section><section class="panel"><h3>Tài khoản &amp; Bảo mật</h3><div class="list-row"><div><b>${esc(state.session.user.name)}</b><small>${esc(state.session.user.userName || state.session.user.email)}</small></div>${button('change-password', 'Đổi mật khẩu', 'lock', 'outline small')}</div><div class="list-row"><div><b>Mã khôi phục</b><small>${codesLeft ? `Còn ${codesLeft} mã khả dụng` : 'Chưa tạo mã dự phòng'}</small></div><button class="btn outline small right" data-action="recovery-codes">${icon('lock')}Tạo mã</button></div><div class="list-row"><div><b>Giao diện sáng / tối</b><small>Đổi màu nền hiển thị</small></div><button class="btn outline small right" data-action="theme">${icon('moon')}Đổi</button></div><div class="list-row"><div><b>Không gian mới</b><small>Tách riêng dữ liệu làm việc</small></div><button class="btn outline small right" data-action="space-new">Tạo mới</button></div><button class="btn outline full-width" data-action="logout" style="margin-top:17px">${icon('logout')}Đăng xuất</button></section><section class="panel"><h3>Sao lưu dữ liệu</h3><p class="small-text muted">Tải toàn bộ dữ liệu cá nhân về máy dưới định dạng JSON.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn outline" data-action="export-personal">${icon('download')}Xuất JSON</button><button class="btn outline" data-action="help">${icon('help')}Hướng dẫn</button></div></section>${d().role === 'owner' ? `<section class="panel" style="grid-column:1/-1"><h3>Hoạt động gần đây</h3>${(d().audits || []).slice(0, 10).map(a => `<div class="audit-row">${esc(a.action)}${a.detail ? ` · <span class="muted">${esc(a.detail.slice(0, 100))}</span>` : ''}<time>${memberName(a.actor)} · ${date(a.createdAt)} ${time(a.createdAt)}</time></div>`).join('') || '<p class="small-text muted">Chưa có hoạt động.</p>'}</section>` : ''}</div></div>`;
}

export function timerText() {
  return Math.floor(state.timerSeconds / 60).toString().padStart(2, '0') + ':' + (state.timerSeconds % 60).toString().padStart(2, '0');
}

export function tools() {
  return superToolsView(timerText);
}

export const views = {
  overview,
  lounge: loungeView,
  ailab: aiLabView,
  brain: digitalBrainView,
  lifeos: lifeOsView,
  drop: dropView,
  studio: studioView,
  connect: connectView,
  tasks,
  calendar,
  notes,
  files,
  finance,
  habits,
  bookmarks,
  settings,
  tools
};
