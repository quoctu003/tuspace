import {applySiteSettings} from './site-appearance.js';
import {configureSpaceHub,refreshHubData} from './space-hub.js';
import {configurePersonalOs,resetOsSessionState} from './personal-os.js';
import { state, initialize, refresh, api, mutate, icon, esc, uid, toast, labels, navIcons, contactFor, channelFor, memberName, statusNames, channelNames, date, time, dayKey, downloadJson } from './core.js';
import { shell, views, empty, heading, timerText } from './views.js?v=3d71';
import { configureExtensions, extraViews, aiSettings, loadProfile, loadAdmin } from './extensions.js?v=3d71';
import { getWorkspacePrefs, saveWorkspacePrefs, resetWorkspacePrefs, hydrateWorkspacePrefsFromCloud, renderCustomizerModalHtml } from './workspace-customizer.js';
Object.assign(views, extraViews);
const originalSettings = views.settings;
views.settings = () => originalSettings().replace(/<\/div><\/div>$/, aiSettings() + '</div></div>');
const root = document.querySelector('#root'),
  modalRoot = document.querySelector('#modal-root');
let eventStream = null,
  refreshTimeout = null,
  sending = false,
  focusBeforeModal = null;
let timerEndsAt = null;
const field = (label, name, value = '', type = 'text', extra = '') => `<div class="field"><label for="field-${name}">${label}</label><input id="field-${name}" name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;
const textarea = (label, name, value = '', rows = 4, extra = '') => `<div class="field"><label for="field-${name}">${label}</label><textarea id="field-${name}" name="${name}" rows="${rows}" ${extra}>${esc(value)}</textarea></div>`;
const select = (label, name, options, value) => `<div class="field"><label for="field-${name}">${label}</label><select id="field-${name}" name="${name}">${options.map(([k, n]) => `<option value="${esc(k)}" ${value === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`;
const form = (action, body, submit = 'Lưu thay đổi', extra = '') => `<form data-form="${action}" ${extra}>${body}<p class="error-text" data-form-error role="alert"></p><div class="modal-footer"><button type="button" class="btn outline" data-action="close-modal">Hủy</button><button class="btn primary" type="submit">${submit}</button></div></form>`;
configureSpaceHub({modal,closeModal,render});
configurePersonalOs({modal,closeModal,render});
configureExtensions({
  modal,
  closeModal,
  field,
  textarea,
  render
});
function modal(title, body, wide = false) {
  focusBeforeModal = document.activeElement;
  modalRoot.innerHTML = `<div class="modal-overlay"><section class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><div class="modal-header"><h2>${title}</h2><button class="icon-btn" data-action="close-modal" aria-label="Đóng">${icon('close')}</button></div>${body}</section></div>`;
  setTimeout(() => {
    const el = modalRoot.querySelector('input,textarea,select,.modal');
    el?.focus();
  }, 30);
}
function closeModal() {
  modalRoot.innerHTML = '';
  focusBeforeModal?.focus?.();
}
function confirmAction(title, body, action, id) {
  modal(title, `<p class="modal-body-text">${body}</p><div class="modal-footer"><button class="btn outline" data-action="close-modal">Hủy</button><button class="btn danger" data-action="${action}" data-id="${id || ''}">Xác nhận</button></div>`);
}
function render() {
  if (!state.session?.user) {
    auth();
    return;
  }
  const drafts = (!state.skipDraftRestore && ["profile", "settings", "tools", "music", "admin", "ailab", "drop", "studio", "connect", "lifeos", "brain"].includes(state.renderedRoute) ? [...root.querySelectorAll('input:not([type="password"]):not([type="file"]):not([readonly]),textarea:not([readonly]),select')] : []).filter(el => el.id).map(el => ({
    id: el.id,
    value: el.value,
    checked: el.checked
  }));
  state.skipDraftRestore = false;
  const active = document.activeElement;
  const focusedId = active?.id;
  const selection = active?.selectionStart;
  const scroll = root.querySelector('#page')?.scrollTop || 0;
  const listScroll = root.querySelector('#conversation-scroll')?.scrollTop || 0;
  const chat = root.querySelector('#chat-messages');
  const chatAtBottom = !chat || chat.scrollHeight - chat.scrollTop - chat.clientHeight < 80;
  const chatScroll = chat?.scrollTop;
  const rawRoute = location.hash.slice(1).split('/')[0] || 'overview';
  state.route = rawRoute === 'inbox' ? 'lounge' : rawRoute;
  if (!views[state.route]) state.route = 'overview';
  if (['profile', 'admin'].includes(state.route) && !state.session.isSiteOwner) state.route = 'overview';
  if (!state.selected && state.data?.conversations?.length) state.selected = [...state.data.conversations].sort((a, b) => new Date(b.lastAt) - new Date(a.lastAt))[0].id;
  let viewHtml = '';
  try {
    viewHtml = views[state.route]();
  } catch (err) {
    viewHtml = empty('Đang tự động khôi phục giao diện', esc(err?.message || 'Đã bỏ qua một dữ liệu tạm thời chưa đồng bộ.'), 'refresh', '<button class="btn primary small" data-action="inbox-refresh">Làm mới ngay</button>');
  }
  root.innerHTML = shell(viewHtml);
  applySiteSettings(state.session.settings);
  if (state.renderedRoute === state.route) for (const saved of drafts) {
    const el = document.getElementById(saved.id);
    if (el) {
      el.value = saved.value;
      if (el.type === "checkbox" || el.type === "radio") el.checked = saved.checked;
    }
  }
  state.renderedRoute = state.route;
  document.title = labels[state.route] + ' · ' + (state.session.settings?.productName || 'Tú Space');
  const page = root.querySelector('#page');
  if (page) page.scrollTop = scroll;
  const list = root.querySelector('#conversation-scroll');
  if (list) list.scrollTop = listScroll;
  const messages = root.querySelector('#chat-messages');
  if (messages) messages.scrollTop = chatAtBottom || state.forceChatBottom ? messages.scrollHeight : chatScroll || 0;
  state.forceChatBottom = false;
  if (focusedId) {
    const el = document.getElementById(focusedId);
    el?.focus({
      preventScroll: true
    });
    if (selection != null && el?.setSelectionRange) {
      try {
        el.setSelectionRange(selection, selection);
      } catch {}
    }
  }
}
function auth() {
  const params = new URLSearchParams(location.search);
  const setup = params.get('auth') === 'owner' && state.session?.canSetupOwner;
  const recover = params.get('auth') === 'recover';
  const register = params.get('auth') === 'register' || setup;
  const invite = params.get('invite');
  const settings = state.session?.settings;
  const targetKey = location.hash.slice(1).split('/')[0];
  const targetLabel = targetKey && Object.hasOwn(labels, targetKey) ? labels[targetKey] : '';
  const hashSuffix = targetLabel ? '#' + targetKey : '';
  if(register&&!setup&&settings?.registrationOpen===false){root.innerHTML=`<main class="auth-page"><section class="auth-form-wrap"><h1>Đăng ký đang tạm đóng</h1><p>Chủ website đang tạm ngừng tiếp nhận tài khoản mới.</p><a class="btn primary" href="app.html?auth=login${hashSuffix}">Đăng nhập bằng tài khoản hiện có</a><a class="btn plain" href="/">Về trang chủ</a></section></main>`;applySiteSettings(settings);return;}
  const passField = (label, name, extra = '', showStrength = false) => `<div class="field"><div class="secret-label-row"><label for="field-${name}">${label}</label><button type="button" class="secret-tool-btn" data-action="toggle-auth-pass" data-target="field-${name}">Hiện</button></div><input id="field-${name}" name="${name}" type="password" value="" placeholder="Nhập mật khẩu của bạn" ${extra}>${showStrength ? '<div class="pass-strength" id="auth-pass-strength" hidden><i><b></b></i><span>Tối thiểu 12 ký tự</span></div>' : ''}</div>`;
  const storyPills = `<div class="auth-feature-grid"><div class="auth-feature-pill">${icon('spark')}<div><b>AI Lab &amp; Bộ não số</b><small>Flashcard 3D, phản biện, sơ đồ liên kết</small></div></div><div class="auth-feature-pill">${icon('lock')}<div><b>Két mật AES-256</b><small>Mã hóa riêng tư trực tiếp trên trình duyệt</small></div></div><div class="auth-feature-pill">${icon('chat')}<div><b>Phòng chat &amp; Tú Drop</b><small>Trò chuyện trực tiếp &amp; truyền tệp mã 6 số</small></div></div><div class="auth-feature-pill">${icon('checksquare')}<div><b>Quản lý cá nhân</b><small>Công việc, lịch hẹn, thu chi &amp; công cụ nhanh</small></div></div></div>`;
  const subText = recover ? 'Nhập tên đăng nhập hoặc email, mã khôi phục và mật khẩu mới.' : register ? 'Mỗi tài khoản có không gian dữ liệu riêng biệt.' : targetLabel ? 'Đăng nhập tài khoản để vào ' + esc(targetLabel) + '.' : 'Đăng nhập tài khoản để vào các chức năng bên trong.';
  root.innerHTML = `<main class="auth-page"><section class="auth-story"><a class="brand" href="/"><img class="brand-emblem" src="icon.svg" alt="" width="38" height="38"><span data-site-name>Tú Space</span></a><div><h1>Không gian riêng.<br><span>Gọn gàng mỗi ngày.</span></h1><p>Học tập, làm việc, lưu trữ mật mã và kết nối trực tiếp trong một không gian thống nhất.</p>${storyPills}</div><span class="auth-decor">✳</span><footer>TÚ SPACE · ĐỖ QUỐC TÚ</footer></section><section class="auth-form-wrap"><h2>${setup ? 'Thiết lập chủ website' : recover ? 'Khôi phục mật khẩu' : register ? 'Tạo tài khoản mới' : invite ? 'Tham gia không gian' : 'Đăng nhập'}</h2><p>${subText}</p>${recover ? `<form id="auth-form" data-mode="recover-password">${field('Tên đăng nhập hoặc email', 'identifier', '', 'text', 'required maxlength="200" autocomplete="username"')}${field('Mã khôi phục', 'code', '', 'text', 'required maxlength="64" placeholder="XXXX-XXXX-XXXX" autocomplete="off"')}${passField('Mật khẩu mới (tối thiểu 12 ký tự)', 'newPassword', 'required minlength="12" maxlength="200" autocomplete="new-password"', true)}<p class="error-text" id="auth-error" role="alert"></p><button class="btn primary full-width" type="submit">Đặt lại mật khẩu</button></form><div class="auth-switch"><a href="app.html?auth=login${hashSuffix}">← Quay lại đăng nhập</a></div>` : `<form id="auth-form" data-mode="${setup ? 'site-owner/setup' : register ? 'register' : 'login'}">${register ? field('Họ và tên', 'name', '', 'text', 'required maxlength="100" placeholder="VD: Nguyễn Minh Anh" autocomplete="name"') : ''}${register ? field('Email', 'email', '', 'email', 'required maxlength="200" placeholder="ban@example.com" autocomplete="email"') : field('Tên đăng nhập hoặc email', 'identifier', '', 'text', 'required maxlength="200" placeholder="Nhập tên đăng nhập hoặc email" autocomplete="username"')}${passField('Mật khẩu', 'password', `required maxlength="200" ${register ? 'minlength="12"' : ''} autocomplete="${register ? 'new-password' : 'current-password'}"`, register)}${register && !setup ? field('Tên không gian của bạn', 'shopName', '', 'text', 'required maxlength="100" placeholder="VD: Góc làm việc của Minh"') : ''}${!register && !setup ? '<label class="auth-remember"><input type="checkbox" name="remember" value="true"><span>Ghi nhớ đăng nhập</span></label>' : ''}${register ? '<p class="auth-note">Mật khẩu tối thiểu 12 ký tự. Dữ liệu được tách biệt riêng theo từng tài khoản.</p>' : ''}<p class="error-text" id="auth-error" role="alert"></p><button class="btn primary full-width" type="submit">${register ? 'Tạo tài khoản' : 'Đăng nhập'}</button></form>${!register && !setup ? `<div class="auth-switch" style="margin-top:12px"><a href="app.html?auth=recover${hashSuffix}">Quên mật khẩu? Dùng mã khôi phục</a></div>` : ''}<div class="auth-switch" ${!register && settings?.registrationOpen===false?'hidden':''}>${register ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <a href="app.html?auth=${register ? 'login' : 'register'}${invite ? '&invite=' + encodeURIComponent(invite) : ''}${hashSuffix}">${register ? 'Đăng nhập' : 'Đăng ký'}</a></div>`}${state.session?.canSetupOwner && !setup ? '<div class="auth-note"><a href="app.html?auth=owner">Thiết lập tài khoản chủ website (localhost)</a></div>' : ''}<a class="btn plain full-width" href="/" style="margin-top:14px">← Về trang chủ</a></section></main>`;
  applySiteSettings(settings);
}
function recordForm(record = {}, defaults = {}) {
  const r = {
    kind: 'task',
    title: '',
    body: '',
    status: 'todo',
    tags: '',
    ...defaults,
    ...record
  };
  const kindNames = {
    task: 'công việc',
    note: 'ghi chú',
    event: 'lịch hẹn',
    finance: 'giao dịch',
    habit: 'thói quen',
    bookmark: 'liên kết'
  };
  let body = `<input type="hidden" name="kind" value="${r.kind}">` + field(r.kind === 'finance' ? 'Tên giao dịch' : 'Tiêu đề', 'title', r.title, 'text', 'required maxlength="200"');
  if (r.kind === 'task') body += select('Trạng thái', 'status', [['todo', 'Cần làm'], ['doing', 'Đang thực hiện'], ['done', 'Đã hoàn thành']], r.status);
  if (r.kind === 'finance') body += `<div class="two-fields">${select('Loại giao dịch', 'status', [['income', 'Khoản thu'], ['expense', 'Khoản chi']], r.status === 'income' ? 'income' : 'expense')}${field('Số tiền (VND)', 'amount', r.amount || '', 'number', 'required min="0" max="1000000000000" step="1"')}</div>`;
  if (['task', 'event', 'finance'].includes(r.kind)) body += field(r.kind === 'task' ? 'Hạn hoàn thành' : r.kind === 'event' ? 'Thời gian lịch hẹn' : 'Ngày giao dịch', 'date', r.date ? localDateTime(r.date) : r.kind === 'task' ? '' : localDateTime(new Date()), 'datetime-local', r.kind === 'event' ? 'required' : '');
  body += r.kind === 'bookmark' ? field('Địa chỉ trang web', 'body', r.body, 'url', 'required placeholder="https://..." maxlength="2000"') : textarea(r.kind === 'note' ? 'Nội dung' : 'Ghi chú', 'body', r.body, r.kind === 'note' ? 10 : 3, 'maxlength="20000"');
  if (r.kind !== 'habit') body += field(r.kind === 'finance' ? 'Danh mục' : 'Nhãn', 'tags', r.tags, 'text', 'maxlength="500"');else body += '<input name="tags" type="hidden" value="' + esc(r.tags) + '"><input name="status" type="hidden" value="active">';
  if (!['task', 'finance', 'habit'].includes(r.kind)) body += '<input name="status" type="hidden" value="todo">';
  if (r.id) body += `<button type="button" class="btn danger small" data-action="record-delete" data-id="${r.id}">${icon('trash')}Xóa ${kindNames[r.kind]}</button>`;
  modal((r.id ? 'Chỉnh sửa ' : 'Thêm ') + kindNames[r.kind], form('record', body, r.id ? 'Lưu thay đổi' : 'Tạo mới', `data-id="${r.id || ''}"`), r.kind === 'note');
}
function localDateTime(v) {
  const day = new Date(v);
  return new Date(+day - day.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
async function selectConversation(id) {
  state.selected = id;
  state.mobileChat = true;
  state.forceChatBottom = true;
  const c = state.data.conversations.find(c => c.id === id);
  if (c?.unread) await mutate('conversations/' + id, 'PATCH', {
    unread: 0
  });
  if (state.route !== 'lounge') location.hash = 'lounge';
  render();
}
async function submitComposer() {
  if (sending) return;
  const key = state.selected + state.composerMode;
  const content = (state.drafts[key] || '').trim();
  if (!content) return;
  const c = state.data.conversations.find(c => c.id === state.selected);
  if (!c) return;
  const clientKey = key + ':client';
  state.draftIds ??= {};
  const clientId = state.draftIds[clientKey] || uid();
  state.draftIds[clientKey] = clientId;
  sending = true;
  const button = document.querySelector('#send-button');
  if (button) {
    button.disabled = true;
    button.textContent = 'Đang gửi…';
  }
  try {
    const result = await mutate('messages', 'POST', {
      conversationId: c.id,
      content,
      direction: state.composerMode,
      clientId
    });
    delete state.drafts[key];
    delete state.draftIds[clientKey];
    state.forceChatBottom = true;
    render();
    if (result.status === 'failed') toast(result.error, true);else if (state.composerMode === 'note') toast('Đã lưu ghi chú nội bộ.');
  } finally {
    sending = false;
    const current = document.querySelector('#send-button');
    if (current) current.disabled = false;
  }
}
async function formSubmit(event) {
  const f = event.target;
  if (!(f instanceof HTMLFormElement)) return;
  event.preventDefault();
  const body = Object.fromEntries(new FormData(f));
  const submit = f.querySelector('[type="submit"]');
  if (submit) submit.disabled = true;
  const error = f.querySelector('[data-form-error]') || f.querySelector('#auth-error');
  if (error) error.textContent = '';
  try {
    if (f.id === 'auth-form') {
      if (f.dataset.mode === 'recover-password') {
        await api('recover-password', 'POST', body);
        toast('Đã đặt lại mật khẩu. Hãy đăng nhập với mật khẩu mới.');
        history.replaceState({}, '', location.pathname + '?auth=login' + location.hash);
        auth();
        return;
      }
      if (f.dataset.mode === 'login') body.remember = Boolean(f.querySelector('[name="remember"]')?.checked);
      await api(f.dataset.mode, 'POST', body);
      state.session = await api('session');
      await refresh();
      await loadProfile();
      await loadAdmin();
      const token = new URLSearchParams(location.search).get('invite');
      if (token) {
        const result = await api('join', 'POST', {
          token
        });
        await api('switch', 'POST', {
          shopId: result.shopId
        });
        state.session = await api('session');
        await refresh();
      }
      const hashKey = location.hash.slice(1).split('/')[0];
      history.replaceState({}, '', location.pathname + (Object.hasOwn(labels, hashKey) ? '#' + hashKey : '#overview'));
      render();
      connectEvents();
      await refreshHubData(state.route);
      render();
      return;
    }
    if (f.id === 'composer') {
      await submitComposer();
      return;
    }
    if (f.id === 'shop-settings') {
      body.slaMinutes = Number(body.slaMinutes);
      await mutate('shop', 'PATCH', body);
      state.session = await api('session');
      toast('Đã lưu cài đặt.');
      render();
      return;
    }
    if (f.id === 'ai-form') {
      const input = document.querySelector('#ai-request').value.trim();
      if (!input) throw new Error('Hãy nhập nội dung muốn hỗ trợ.');
      const result = await api('ai', 'POST', {
        prompt: input
      });
      state.quickAiText = result.text;
      const box = document.querySelector('#ai-result');
      if (box) {
        box.innerHTML = `<div class="modal-body-text" style="padding:14px;border:1px solid var(--line);border-radius:10px;background:var(--bg)">${renderRichText(result.text)}</div><div class="page-actions" style="margin-top:10px"><button type="button" class="btn outline small" data-action="ai-quick-copy">${icon('copy')}Sao chép</button><button type="button" class="btn outline small" data-action="ai-quick-note">${icon('note')}Lưu vào Ghi chú</button></div>`;
      }
      return;
    }
    const action = f.dataset.form,
      id = f.dataset.id;
    if (action === 'record') {
      if (body.date) body.date = new Date(body.date).toISOString();else body.date = null;
      if (body.amount !== undefined && body.amount !== '') body.amount = Number(body.amount);else delete body.amount;
      await mutate('records' + (id ? '/' + id : ''), id ? 'PATCH' : 'POST', body);
      toast(id ? 'Đã lưu thay đổi.' : 'Đã thêm vào không gian của bạn.');
    } else if (action === 'contact') {
      await mutate('contacts/' + id, 'PATCH', body);
      toast('Đã cập nhật thông tin khách hàng.');
    } else if (action === 'reminder') {
      await mutate('conversations/' + id, 'PATCH', {
        reminderAt: body.reminderAt ? new Date(body.reminderAt).toISOString() : null
      });
      toast('Đã cập nhật lịch nhắc.');
    } else if (action === 'template') {
      await mutate('templates' + (id ? '/' + id : ''), id ? 'PATCH' : 'POST', body);
      toast('Đã lưu mẫu trả lời.');
    } else if (action === 'channel-new') {
      const c = await mutate('channels', 'POST', body);
      closeModal();
      render();
      if (c.id) await channelEdit(c.id);
      return;
    } else if (action === 'channel') {
      await mutate('channels/' + id, 'PATCH', body);
      toast('Đã lưu cấu hình. Chờ nhận webhook hợp lệ để xác nhận hoạt động.');
    } else if (action === 'invite') {
      ;
      const result = await api('invitations', 'POST', body);
      const url = location.origin + result.path;
      modal('Lời mời đã sẵn sàng', `<p class="small-text muted">Gửi liên kết này cho ${esc(body.email)}. Liên kết hết hạn sau 48 giờ, dùng một lần. Ứng dụng không tự gửi email.</p>${field('Liên kết lời mời', 'invite-link', url, 'text', 'readonly')}<button class="btn primary" data-action="copy-invite">${icon('copy')}Sao chép liên kết</button>`);
      return;
    } else if (action === 'password') {
      await api('password', 'POST', body);
      state.session = await api('session');
      toast('Đã đổi mật khẩu và vô hiệu các phiên cũ.');
    } else if (action === 'recovery-codes') {
      const res = await api('recovery-codes/regenerate', 'POST', body);
      state.session = await api('session');
      render();
      modal('Mã khôi phục tài khoản của bạn', `<p class="small-text muted">Lưu lại các mã này ở nơi an toàn. Mỗi mã chỉ dùng một lần để đặt lại mật khẩu khi quên. Các mã cũ trước đó đã hết hiệu lực.</p><div class="recovery-grid">${res.codes.map(c => `<code>${esc(c)}</code>`).join('')}</div><input type="hidden" id="recovery-codes-text" value="${esc(res.codes.join('\n'))}"><div class="modal-footer"><button type="button" class="btn outline" data-action="copy-recovery-codes">${icon('copy')}Sao chép tất cả</button><button type="button" class="btn primary" data-action="close-modal">Đã lưu xong</button></div>`);
      return;
    } else if (action === 'space') {
      await api('shops', 'POST', body);
      state.session = await api('session');
      await refresh();
      state.selected = null;
      toast('Đã tạo không gian mới.');
      connectEvents();
    }
    closeModal();
    render();
  } catch (e) {
    if (error) error.textContent = e.message;else toast(e.message, true);
  } finally {
    if (submit) submit.disabled = false;
  }
}
async function channelEdit(id) {
  const c = state.data.channels.find(c => c.id === id);
  if (!c) return;
  if(c.type==='website'){modal('Hộp thư website','<p class="modal-body-text">Tin liên hệ từ trang chủ sẽ xuất hiện ở đây. Bật hoặc tắt tại Trang cá nhân & CV.</p>');return;}
  const meta = ['facebook', 'instagram'].includes(c.type);
  const body = `<div class="notice">Các ô bí mật để trống sẽ giữ cấu hình cũ. Token không được trả về trình duyệt sau khi lưu.</div>${field('Tên hiển thị', 'name', c.name, 'text', 'required maxlength="100"')}${c.type !== 'telegram' ? field(c.type === 'zalo' ? 'Zalo OA ID' : c.type === 'facebook' ? 'Facebook Page ID' : c.type === 'tiktok' ? 'TikTok Business ID (open_id)' : 'Instagram Professional Account ID', 'externalId', c.externalId, 'text', 'required maxlength="100"') : ''}${meta ? field('Phiên bản Graph API', 'apiVersion', c.apiVersion || 'v27.0', 'text', 'required placeholder="v27.0"') : ''}${field(c.type === 'telegram' ? 'Telegram Bot Token' : 'Access Token', 'token', '', 'password', 'autocomplete="new-password" maxlength="4000" placeholder="Để trống để giữ nguyên"')}${c.type !== 'telegram' ? field(c.type === 'zalo' ? 'OA Secret Key' : c.type === 'tiktok' ? 'TikTok App / Client Secret' : 'Meta App Secret', 'appSecret', '', 'password', 'autocomplete="new-password" maxlength="1000"') : ''}${!['zalo', 'tiktok'].includes(c.type) ? field(c.type === 'telegram' ? 'Webhook Secret (tự tạo, 16 ký tự trở lên)' : 'Verify Token (tự chọn, 16 ký tự trở lên)', 'verifyToken', '', 'password', 'autocomplete="new-password" maxlength="200"') : ''}${select('Trạng thái kênh', 'status', [['configured', 'Cho phép hoạt động'], ['disabled', 'Tạm tắt']], c.status === 'disabled' ? 'disabled' : 'configured')}<div class="field"><label>Địa chỉ webhook</label><input readonly value="${esc(location.origin + c.webhookPath)}"><small>Cần dùng tên miền HTTPS của máy chủ .NET để nền tảng gọi vào.</small></div>${c.type === 'telegram' ? `<button type="button" class="btn outline small" data-action="telegram-webhook" data-id="${c.id}">Đăng ký webhook Telegram sau khi lưu</button>` : ''}`;
  modal('Kết nối ' + channelNames[c.type], form('channel', body, 'Lưu cấu hình', `data-id="${c.id}"`));
}
function templateForm(id) {
  const t = state.data.templates.find(x => x.id === id) || {};
  modal(t.id ? 'Sửa mẫu trả lời' : 'Tạo mẫu trả lời', form('template', field('Tên mẫu', 'title', t.title, 'text', 'required maxlength="100"') + field('Lệnh tắt', 'shortcut', t.shortcut, 'text', 'maxlength="30" placeholder="Ví dụ: chao"') + textarea('Nội dung', 'content', t.content, 6, 'required maxlength="4000"') + '<p class="small-text muted">Dùng {{ten}} để tự chèn tên khách hàng khi chọn mẫu.</p>', 'Lưu mẫu', `data-id="${t.id || ''}"`));
}
function summary() {
  const c = state.data.conversations.find(c => c.id === state.selected);
  if (!c) return;
  const msgs = state.data.messages.filter(m => m.conversationId === c.id);
  const incoming = msgs.filter(m => m.direction === 'in');
  const outgoing = msgs.filter(m => m.direction === 'out');
  modal('Thông tin nhanh về cuộc trò chuyện', `<p class="small-text muted">Bản trích thông tin từ dữ liệu đã lưu, không phải tóm tắt bằng AI.</p><div class="modal-body-text">Khách: ${esc(contactFor(c).name)}\nKênh: ${channelNames[channelFor(c).type]}\nTrạng thái: ${statusNames[c.status]}\nNgười phụ trách: ${esc(memberName(c.assigneeId))}\n\n${incoming.length} tin đến · ${outgoing.length} tin trả lời · ${msgs.filter(m => m.direction === 'note').length} ghi chú\n\nTin đến gần nhất:\n${esc(incoming.at(-1)?.content || 'Chưa có tin đến')}\n\nPhản hồi gần nhất:\n${esc(outgoing.at(-1)?.content || 'Chưa có phản hồi')}</div>`);
}
function searchModal() {
  modal('Tìm trong không gian của bạn', `<div class="search-input">${icon('search')}<input id="global-search-input" placeholder="Tên khách, công việc, ghi chú, trang chức năng..." aria-label="Từ khóa tìm kiếm"></div><div id="global-search-results" style="margin-top:15px"></div>`);
  renderSearch('');
}
function renderSearch(query) {
  const q = query.trim().toLowerCase();
  const results = [];
  for (const [route, title] of Object.entries(labels)) {
    if (['profile', 'admin'].includes(route) && !state.session?.isSiteOwner) continue;
    if (!q || title.toLowerCase().includes(q)) results.push({
      title,
      sub: 'Mở trang tiện ích',
      route,
      ic: navIcons[route]
    });
  }
  if (q) {
    for (const r of (state.data.records || []).filter(r => (r.title + ' ' + r.body).toLowerCase().includes(q))) {
      const route = {
        task: 'tasks',
        note: 'notes',
        finance: 'finance',
        event: 'calendar',
        habit: 'habits',
        bookmark: 'bookmarks',
        music: 'music',
        chat: 'chatbot',
        focus: 'tools',
        flashdeck: 'ailab',
        whiteboard: 'studio',
        snippet: 'studio',
        lifegit: 'lifeos',
        capsule: 'lifeos',
        mood: 'lifeos',
        decision: 'lifeos',
        vault: 'brain',
        automation: 'brain'
      }[r.kind] || 'overview';
      results.push({
        title: r.title,
        sub: labels[route] || 'Dữ liệu cá nhân',
        record: r.id,
        route,
        ic: navIcons[route] || 'spark'
      });
    }
  }
  const el = document.querySelector('#global-search-results');
  if (el) el.innerHTML = results.slice(0, 12).map(r => `<button class="search-result" data-action="search-open" data-route="${r.route}" ${r.record ? `data-record="${r.record}"` : ''}>${icon(r.ic)}<span>${esc(r.title)}<small>${esc(r.sub)}</small></span></button>`).join('') || empty('Chưa tìm thấy kết quả', 'Thử tìm theo một từ khóa ngắn hơn.', 'search');
}
function notifications() {
  const items = [];
  if (state.session?.isSiteOwner) {
    for (const c of (state.data.conversations || []).filter(x => x.unread > 0)) {
      items.push(`<a class="search-result" href="#lounge" data-action="close-modal">${icon('chat')}<span>Lời nhắn mới từ Trang chủ<small>${esc((c.lastMessage || '').slice(0, 75))}</small></span></a>`);
    }
  }
  if ((state.data.hubCounts?.pendingBookings || 0) > 0) {
    items.push(`<a class="search-result" href="#connect" data-action="close-modal">${icon('calendar')}<span>Lịch hẹn đang chờ xác nhận<small>Có ${state.data.hubCounts.pendingBookings} lịch hẹn trong mục Đặt lịch &amp; Lưu bút</small></span></a>`);
  }
  const now = new Date();
  for (const t of (state.data.records || []).filter(r => r.kind === 'task' && r.status !== 'done' && r.date && new Date(r.date) < now).slice(0, 4)) {
    items.push(`<a class="search-result" href="#tasks" data-action="close-modal">${icon('clock')}<span>Việc quá hạn: ${esc(t.title)}<small>Hạn ${date(t.date)}</small></span></a>`);
  }
  modal('Trung tâm thông báo', items.length ? items.join('') : empty('Mọi thứ đều gọn gàng', 'Bạn chưa có thông báo mới hoặc công việc quá hạn nào.', 'check'));
}
function help() {
  modal('Hướng dẫn nhanh', `<div class="modal-body-text">• AI Lab (#ailab): Tạo thẻ Flashcard 3D, phản biện 4 góc nhìn, luyện phỏng vấn và soát code.\n• Bộ não số (#brain): Sơ đồ liên kết ghi chú, két mã hóa riêng tư AES-256 và báo cáo tuần.\n• Life OS (#lifeos): Lưu cột mốc phát triển, dự phóng tài chính 10 năm và thư gửi tương lai.\n• Kết nối &amp; Tiện ích: Phòng chat (#lounge), truyền tệp mã 6 số (#drop), bảng trắng (#studio), lịch hẹn (#connect) và công cụ nhanh (#tools).\n\nPhím tắt: Ctrl/⌘ + K để tìm nhanh · Esc để đóng hộp thoại · Enter để gửi tin nhắn.</div>`, true);
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast('Đã sao chép.');
  } catch {
    modal('Sao chép nội dung', textarea('Chọn và sao chép', 'copy-text', value, 8, 'readonly'));
  }
}
async function actionHandler(e) {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  if (target.disabled) return;
  const action = target.dataset.action,
    id = target.dataset.id;
  try {
    if (action === 'close-modal') {
      closeModal();
      return;
    }
    if (action === 'menu') {
      document.querySelector('#sidebar').classList.toggle('open');
      return;
    }
    if (action === 'theme') {
      document.body.classList.toggle('dark');
      localStorage.setItem('tuspace-theme', document.body.classList.contains('dark') ? 'dark' : 'light');
      const themeBtn = document.querySelector('.topbar [data-action="theme"]');
      if (themeBtn) themeBtn.innerHTML = icon(document.body.classList.contains('dark') ? 'sun' : 'moon');
      if (state.route === 'brain' || state.route === 'studio') render();
      return;
    }
    if (action === 'ai-quick-copy') {
      if (state.quickAiText) await copy(state.quickAiText);
      return;
    }
    if (action === 'ai-quick-note') {
      if (!state.quickAiText) return;
      await mutate('records', 'POST', {
        kind: 'note',
        title: 'Gợi ý từ Trợ lý AI nhanh',
        body: state.quickAiText,
        status: 'todo',
        tags: 'AI'
      });
      toast('Đã lưu vào Ghi chú của bạn.');
      return;
    }
    if (action === 'select-conversation' || action === 'open-conversation' || action === 'notification-open') {
      closeModal();
      await selectConversation(id);
      return;
    }
    if (action === 'inbox-filter') {
      state.filter = target.dataset.filter;
      state.mobileChat = false;
      render();
      return;
    }
    if (action === 'chat-back') {
      state.mobileChat = false;
      render();
      return;
    }
    if (action === 'customer-toggle') {
      state.customerOpen = !state.customerOpen;
      render();
      return;
    }
    if (action === 'resolve' || action === 'reopen') {
      await mutate('conversations/' + id, 'PATCH', {
        status: action === 'resolve' ? 'resolved' : 'pending',
        unread: 0
      });
      toast(action === 'resolve' ? 'Đã xử lý. Khách nhắn lại sẽ mở hội thoại.' : 'Đã mở lại hội thoại.');
      render();
      return;
    }
    if (action === 'composer-mode') {
      state.composerMode = target.dataset.mode;
      render();
      document.querySelector('#message-draft')?.focus();
      return;
    }
    if (action === 'retry') {
      confirmAction('Gửi lại tin nhắn?', 'Nếu lần gửi trước mất kết nối sau khi nền tảng đã nhận tin, gửi lại có thể tạo tin trùng. Hãy kiểm tra kênh gốc trước khi xác nhận.', 'retry-confirm', id);
      return;
    }
    if (action === 'retry-confirm') {
      await mutate('messages/' + id + '/retry', 'POST', {});
      closeModal();
      render();
      return;
    }
    if (action === 'contact-edit') {
      const p = state.data.contacts.find(p => p.id === id);
      modal('Thông tin khách hàng', form('contact', field('Tên khách hàng', 'name', p.name, 'text', 'required maxlength="100"') + field('Số điện thoại', 'phone', p.phone, 'tel', 'maxlength="40"') + field('Email', 'email', p.email, 'email', 'maxlength="200"') + field('Công ty / thông tin thêm', 'company', p.company, 'text', 'maxlength="100"') + field('Nhãn (ngăn cách bằng dấu phẩy)', 'tags', p.tags, 'text', 'maxlength="300"'), 'Lưu thông tin', `data-id="${id}"`));
      return;
    }
    if (action === 'reminder') {
      const c = state.data.conversations.find(c => c.id === id);
      modal('Đặt lịch theo dõi khách hàng', form('reminder', field('Nhắc lại lúc', 'reminderAt', c.reminderAt ? localDateTime(c.reminderAt) : localDateTime(new Date(Date.now() + 86400000)), 'datetime-local') + '<p class="small-text muted">Lịch nhắc hiện trong tổng quan và thông báo khi bạn mở ứng dụng. Để trống để xóa lịch nhắc.</p>', 'Lưu lịch nhắc', `data-id="${id}"`));
      return;
    }
    if (action === 'pick-template') {
      modal('Chọn một mẫu trả lời', state.data.templates.map(t => `<button class="search-result" data-action="use-template" data-id="${t.id}">${icon('bolt')}<span>${esc(t.title)}<small>${esc(t.content.slice(0, 110))}</small></span></button>`).join('') || empty('Chưa có mẫu trả lời', 'Tạo mẫu tại mục Mẫu trả lời.', 'bolt'));
      return;
    }
    if (action === 'use-template') {
      const t = state.data.templates.find(t => t.id === id);
      const c = state.data.conversations.find(c => c.id === state.selected);
      const key = state.selected + state.composerMode;
      state.drafts[key] = (state.drafts[key] || '') + t.content.replaceAll('{{ten}}', contactFor(c).name);
      closeModal();
      render();
      document.querySelector('#message-draft')?.focus();
      return;
    }
    if (action === 'emoji') {
      modal('Thêm một chút thân thiện', `<div style="display:flex;flex-wrap:wrap;gap:10px">${['😊', '🌿', '💚', '✨', '🙏', '👍', '🎉', '📦', '❤️', '☀️'].map(v => `<button class="btn outline" data-action="insert-emoji" data-emoji="${v}" style="font-size:24px">${v}</button>`).join('')}</div>`);
      return;
    }
    if (action === 'insert-emoji') {
      const key = state.selected + state.composerMode;
      state.drafts[key] = (state.drafts[key] || '') + target.dataset.emoji;
      closeModal();
      render();
      document.querySelector('#message-draft')?.focus();
      return;
    }
    if (action === 'conversation-summary') {
      summary();
      return;
    }
    if (action === 'ai-reply') {
      if (!state.session.aiEnabled) {
        modal('Trợ lý AI chưa được bật', '<p class="modal-body-text">Kết nối khóa Gemini riêng trong Cài đặt để bật tính năng này. Bạn có thể dùng mẫu trả lời trong lúc chờ. Không có nội dung AI giả.</p>');
        return;
      }
      const c = state.data.conversations.find(c => c.id === state.selected);
      const content = state.data.messages.filter(m => m.conversationId === c.id && m.direction !== 'note').slice(-20).map(m => (m.direction === 'in' ? 'Khách' : 'Nhân viên') + ': ' + m.content).join('\n');
      modal('Gợi ý một câu trả lời', form('ai-reply', `<p class="small-text muted">20 tin gần nhất của cuộc trò chuyện này sẽ được gửi tới nhà cung cấp AI đã kết nối. AI chỉ tạo bản nháp để bạn xem và sửa.</p><input type="hidden" name="prompt" value="${esc('Viết một câu trả lời chăm sóc khách hàng bằng tiếng Việt, ngắn gọn, không bịa giá hoặc chính sách. Chỉ trả về nội dung gợi ý. Hội thoại:\n' + content)}">`, 'Tạo bản nháp'));
      return;
    }
    if (action === 'record-new') {
      recordForm({}, {
        kind: target.dataset.kind,
        status: target.dataset.status || 'todo'
      });
      return;
    }
    if (action === 'record-edit') {
      recordForm(state.data.records.find(r => r.id === id));
      return;
    }
    if (action === 'record-delete') {
      confirmAction('Xóa mục này?', 'Mục đã xóa sẽ không còn trong không gian của bạn.', 'record-delete-confirm', id);
      return;
    }
    if (action === 'record-delete-confirm') {
      await mutate('records/' + id, 'DELETE');
      closeModal();
      toast('Đã xóa mục.');
      render();
      return;
    }
    if (action === 'task-done') {
      const r = state.data.records.find(r => r.id === id);
      await mutate('records/' + id, 'PATCH', {
        ...r,
        status: 'done'
      });
      toast('Thêm một việc đã hoàn thành!');
      render();
      return;
    }
    if (action === 'habit-check') {
      const r = state.data.records.find(r => r.id === id);
      const checked = r.tags.split(',').filter(Boolean);
      const today = dayKey();
      const tags = (checked.includes(today) ? checked.filter(k => k !== today) : [...checked, today]).join(',');
      await mutate('records/' + id, 'PATCH', {
        ...r,
        tags
      });
      render();
      return;
    }
    if (action === 'calendar-prev' || action === 'calendar-next') {
      state.calendar = new Date(state.calendar.getFullYear(), state.calendar.getMonth() + (action === 'calendar-prev' ? -1 : 1), 1);
      render();
      return;
    }
    if (action === 'calendar-today') {
      state.calendar = new Date();
      render();
      return;
    }
    if (action === 'calendar-day') {
      recordForm({}, {
        kind: 'event',
        date: new Date(target.dataset.date + 'T09:00').toISOString()
      });
      return;
    }
    if (action === 'file-upload') {
      document.querySelector('#file-upload-input').click();
      return;
    }
    if (action === 'file-download') {
      const f = state.data.files.find(f => f.id === id);
      location.href = '/api/files/' + id;
      return;
    }
    if (action === 'file-delete') {
      confirmAction('Xóa tài liệu?', 'Tệp này sẽ bị xóa khỏi kho tài liệu của bạn.', 'file-delete-confirm', id);
      return;
    }
    if (action === 'file-delete-confirm') {
      await mutate('files/' + id, 'DELETE');
      closeModal();
      render();
      return;
    }
    if (action === 'inbox-refresh') { await refreshLive(); return; }
    if (action === 'channel-new') {
      modal('Thêm kênh kết nối', form('channel-new', select('Nền tảng', 'type', Object.entries(channelNames).filter(([type])=>!['website','unknown'].includes(type)), target.dataset.type||'facebook') + field('Tên kênh', 'name', '', 'text', 'required maxlength="100" placeholder="Ví dụ: Shop của tôi · Facebook"'), 'Thêm kênh'));
      return;
    }
    if (action === 'channel-edit') {
      await channelEdit(id);
      return;
    }
    if(action==='channel-info'){modal('Hộp thư website','<p class="modal-body-text">Đây là kênh liên hệ từ trang chủ. Bạn trả lời ở Hộp thư; khách nhận phản hồi trong phiên chat trên trình duyệt đã dùng. Bật/tắt trong Trang cá nhân & CV.</p>');return;}
    if(action==='channel-check'){target.disabled=true;try{const result=await api('channels/'+id+'/check','POST',{});await refresh();render();modal('Kết quả kiểm tra kết nối',`<div class="modal-body-text">${esc(result.detail)}\n\n${result.accountName?'Tài khoản: '+esc(result.accountName):''}\n${result.accountId?'ID: '+esc(result.accountId):''}\nKiểm tra lúc ${date(result.checkedAt)} ${time(result.checkedAt)}</div>`);}finally{target.disabled=false;}return;}
    if(action==='channel-disconnect'){confirmAction('Ngắt tài khoản này?','Token lưu trên máy chủ sẽ được gỡ; hội thoại đã lưu vẫn được giữ. Nếu cần thu hồi hoàn toàn quyền ứng dụng, thực hiện thêm trên nền tảng.','channel-disconnect-confirm',id);return;}
    if(action==='channel-disconnect-confirm'){await api('channels/'+id+'/disconnect','POST',{});await refresh();closeModal();render();toast('Đã ngắt liên kết và gỡ thông tin bí mật.');return;}
    if (action === 'telegram-webhook') {
      await api('channels/' + id + '/telegram-webhook', 'POST', {});
      toast('Telegram đã chấp nhận địa chỉ webhook.');
      return;
    }
    if (action === 'template-new' || action === 'template-edit') {
      templateForm(id);
      return;
    }
    if (action === 'template-copy') {
      await copy(state.data.templates.find(t => t.id === id).content);
      return;
    }
    if (action === 'template-delete') {
      confirmAction('Xóa mẫu trả lời?', 'Những tin đã gửi bằng mẫu này vẫn được giữ lại.', 'template-delete-confirm', id);
      return;
    }
    if (action === 'template-delete-confirm') {
      await mutate('templates/' + id, 'DELETE');
      closeModal();
      render();
      return;
    }
    if (action === 'invite') {
      modal('Mời người cùng làm việc', form('invite', field('Email người nhận', 'email', '', 'email', 'required maxlength="200"') + '<p class="small-text muted">Người được mời đăng nhập hoặc đăng ký bằng email này, rồi mở liên kết để tham gia. Vai trò mặc định: nhân viên. Không tự gửi email.</p>', 'Tạo liên kết lời mời'));
      return;
    }
    if (action === 'copy-invite') {
      await copy(document.querySelector('#field-invite-link').value);
      return;
    }
    if (action === 'member-toggle') {
      const m = state.data.members.find(m => m.id === id);
      await mutate('members/' + id, 'PATCH', {
        active: !m.active
      });
      toast(m.active ? 'Đã cập nhật quyền truy cập.' : 'Đã khóa quyền truy cập.');
      render();
      return;
    }
    if (action === 'export-personal') {
      location.href = '/api/export';
      return;
    }
    if (action === 'export-inbox') {
      location.href = '/api/export-inbox';
      return;
    }
    if (action === 'change-password') {
      modal('Đổi mật khẩu', form('password', field('Mật khẩu hiện tại', 'currentPassword', '', 'password', 'required autocomplete="current-password"') + field('Mật khẩu mới', 'password', '', 'password', 'required minlength="12" maxlength="200" autocomplete="new-password"'), 'Đổi mật khẩu'));
      return;
    }
    if (action === 'recovery-codes') {
      modal('Tạo 8 mã khôi phục tài khoản', form('recovery-codes', '<p class="small-text muted">Xác nhận mật khẩu hiện tại để tạo bộ 8 mã khôi phục một lần. Bộ mã cũ (nếu có) sẽ bị hủy.</p>' + field('Mật khẩu hiện tại', 'currentPassword', '', 'password', 'required autocomplete="current-password"'), 'Tạo bộ mã mới'));
      return;
    }
    if (action === 'copy-recovery-codes') {
      await copy(document.querySelector('#recovery-codes-text').value);
      return;
    }
    if (action === 'space-new') {
      modal('Tạo thêm một không gian', form('space', field('Tên không gian', 'name', '', 'text', 'required maxlength="100"'), 'Tạo không gian'));
      return;
    }
    if (action === 'logout') {
      await api('logout', 'POST', {});
      eventStream?.close();
      closeModal();
      resetOsSessionState();
      if (state.session) state.session.user = null;
      try {
        const sRes = await fetch('/api/session', { headers: { Accept: 'application/json' } });
        if (sRes.ok) state.session = await sRes.json();
      } catch {}
      state.data = null;
      history.replaceState({}, '', location.pathname + '?auth=login');
      auth();
      toast('Đã đăng xuất.');
      return;
    }
    if (action === 'account') {
      modal('Tài khoản của bạn', `<p class="modal-body-text">${esc(state.session.user.name)}\n${esc(state.session.user.userName || state.session.user.email)}\n\n${'Bạn có thể đổi mật khẩu và chuyển không gian trong Cài đặt.'}</p><div class="modal-footer"><a class="btn outline" href="#settings" data-action="account-settings">Cài đặt tài khoản</a><button class="btn primary" data-action="logout">${'Đăng xuất'}</button></div>`);
      return;
    }
    if (action === 'account-settings') {
      closeModal();
      location.hash = 'settings';
      return;
    }
    if (action === 'global-search') {
      searchModal();
      return;
    }
    if (action === 'search-open') {
      closeModal();
      if (target.dataset.conversation) {
        await selectConversation(target.dataset.conversation);
        return;
      }
      location.hash = target.dataset.route;
      if (target.dataset.record) {
        const r = state.data.records.find(r => r.id === target.dataset.record);
        if (r?.kind === 'chat') {
          state.aiChatId = r.id;
          render();
        } else if (r && r.kind !== 'music' && r.kind !== 'focus') recordForm(r);
      }
      return;
    }
    if (action === 'notifications') {
      notifications();
      return;
    }
    if (action === 'help') {
      help();
      return;
    }
    if (action === 'ws-customizer') {
      modal('🎨 Tùy biến Không gian Làm việc Riêng', renderCustomizerModalHtml(target.dataset.tab || 'widgets'), true);
      return;
    }
    if (action === 'wsc-tab') {
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml(target.dataset.tab || 'widgets');
      return;
    }
    if (action === 'wsc-widget-move') {
      const p = getWorkspacePrefs();
      const order = [...p.widgetOrder];
      const idx = order.indexOf(target.dataset.widget);
      const dir = Number(target.dataset.dir) || 0;
      const nextIdx = idx + dir;
      if (idx >= 0 && nextIdx >= 0 && nextIdx < order.length) {
        [order[idx], order[nextIdx]] = [order[nextIdx], order[idx]];
        saveWorkspacePrefs({ widgetOrder: order });
        render();
        const rootEl = document.querySelector('#wsc-modal-root');
        if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('widgets');
      }
      return;
    }
    if (action === 'wsc-set-wp') {
      saveWorkspacePrefs({ wallpaper: target.dataset.wp || 'default', customBg: '' });
      render();
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('wallpaper');
      toast('Đã đổi hình nền không gian!');
      return;
    }
    if (action === 'wsc-apply-bg-url') {
      const url = String(document.querySelector('#wsc-bg-url')?.value || '').trim();
      if (!/^https:\/\//i.test(url)) throw new Error('Hãy nhập đường dẫn ảnh HTTPS hợp lệ.');
      saveWorkspacePrefs({ customBg: url });
      render();
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('wallpaper');
      toast('Đã áp dụng ảnh nền tùy chọn!');
      return;
    }
    if (action === 'wsc-clear-bg') {
      saveWorkspacePrefs({ customBg: '' });
      render();
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('wallpaper');
      toast('Đã gỡ ảnh nền tùy chọn.');
      return;
    }
    if (action === 'wsc-density') {
      saveWorkspacePrefs({ density: target.dataset.density === 'compact' ? 'compact' : 'comfortable' });
      render();
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('wallpaper');
      return;
    }
    if (action === 'wsc-toggle-app') {
      const appId = target.dataset.app;
      const p = getWorkspacePrefs();
      const set = new Set(p.pinnedApps);
      if (set.has(appId)) {
        if (set.size <= 1) throw new Error('Cần giữ ít nhất 1 ứng dụng trên màn hình chính.');
        set.delete(appId);
      } else {
        set.add(appId);
      }
      saveWorkspacePrefs({ pinnedApps: [...set] });
      render();
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('apps');
      return;
    }
    if (action === 'wsc-shortcut-add') {
      const k = String(document.querySelector('#wsc-new-key')?.value || '').trim().toLowerCase();
      const r = String(document.querySelector('#wsc-new-route')?.value || '').trim();
      if (!/^[a-z0-9]$/.test(k)) throw new Error('Hãy nhập đúng 1 ký tự phím tắt (a-z hoặc 0-9).');
      const p = getWorkspacePrefs();
      saveWorkspacePrefs({ shortcuts: { ...p.shortcuts, [k]: r } });
      render();
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('shortcuts');
      toast(`Đã gán phím tắt Alt + ${k.toUpperCase()}!`);
      return;
    }
    if (action === 'wsc-shortcut-del') {
      const p = getWorkspacePrefs();
      const next = { ...p.shortcuts };
      delete next[target.dataset.key];
      saveWorkspacePrefs({ shortcuts: next });
      render();
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('shortcuts');
      return;
    }
    if (action === 'wsc-switch-space') {
      const shopId = target.dataset.shopId;
      if (shopId && shopId !== state.session.shopId) {
        await api('switch', 'POST', { shopId });
        resetOsSessionState();
        state.session = await api('session');
        await refresh();
        hydrateWorkspacePrefsFromCloud();
        await refreshHubData(state.route, true);
        await loadProfile();
        await loadAdmin();
        state.selected = null;
        state.drafts = {};
        closeModal();
        render();
        connectEvents();
        toast('Đã chuyển sang không gian làm việc đã chọn!');
      }
      return;
    }
    if (action === 'wsc-reset') {
      resetWorkspacePrefs();
      render();
      const curTab = document.querySelector('#wsc-modal-root')?.dataset.wscTab || 'widgets';
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml(curTab);
      toast('Đã khôi phục bố cục mặc định cho không gian này.');
      return;
    }
    if (action === 'space-new') {
      modal('Tạo không gian làm việc riêng', form('space', field('Tên không gian mới', 'name', '', 'text', 'required maxlength="100" placeholder="VD: Góc Học Tập AI, Dự án Blockchain..."') + '<p class="small-text muted">Mỗi không gian có dữ liệu, hình nền, bố cục widget và phím tắt độc lập hoàn toàn.</p>', 'Tạo không gian'));
      return;
    }
    if (action === 'quick-add') {
      modal('Bạn muốn bắt đầu từ đâu?', ['task', 'note', 'event', 'finance', 'habit', 'bookmark'].map((kind, i) => `<button class="search-result" data-action="record-new" data-kind="${kind}">${icon(['checksquare', 'note', 'calendar', 'wallet', 'heart', 'link'][i])}<span>${['Công việc mới', 'Một ghi chú', 'Một lịch hẹn', 'Khoản thu / chi', 'Thói quen mới', 'Lưu liên kết'][i]}</span></button>`).join(''));
      return;
    }
    if (action === 'timer-toggle') {
      if (state.timerRunning) {
        state.timerSeconds = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
        state.timerRunning = false;
        try {
          localStorage.removeItem('tuspace-focus-end');
        } catch {}
      } else {
        if (state.timerSeconds <= 0) state.timerSeconds = 25 * 60;
        timerEndsAt = Date.now() + state.timerSeconds * 1000;
        state.timerRunning = true;
        try {
          localStorage.setItem('tuspace-focus-end', String(timerEndsAt));
        } catch {}
      }
      render();
      return;
    }
    if (action === 'timer-preset') {
      const mins = Number(target.dataset.minutes) || 25;
      state.timerRunning = false;
      state.timerPreset = mins;
      state.timerSeconds = mins * 60;
      timerEndsAt = null;
      try {
        localStorage.removeItem('tuspace-focus-end');
      } catch {}
      render();
      return;
    }
    if (action === 'timer-reset') {
      state.timerRunning = false;
      state.timerSeconds = (state.timerPreset || 25) * 60;
      timerEndsAt = null;
      try {
        localStorage.removeItem('tuspace-focus-end');
      } catch {}
      render();
      return;
    }
    if (action === 'text-clean') {
      const el = document.querySelector('#text-tool');
      el.value = el.value.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
      textCount();
      return;
    }
    if (action === 'text-copy') {
      await copy(document.querySelector('#text-tool').value);
      return;
    }
    if (action === 'text-download') {
      downloadText(document.querySelector('#text-tool').value, 'ghi-chu.txt', 'text/plain;charset=utf-8');
      return;
    }
    if (action === 'json-format') {
      try {
        const el = document.querySelector('#json-tool');
        el.value = JSON.stringify(JSON.parse(el.value), null, 2);
        document.querySelector('#json-status').textContent = 'JSON hợp lệ, đã định dạng.';
      } catch {
        document.querySelector('#json-status').textContent = 'JSON chưa hợp lệ. Kiểm tra dấu ngoặc, dấu phẩy và dấu nháy.';
      }
      return;
    }
    if (action === 'toggle-auth-pass') {
      const inp = document.getElementById(target.dataset.target);
      if (inp) {
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        target.textContent = show ? 'Ẩn' : 'Hiện';
      }
      return;
    }
    if (action === 'seed-starter') {
      target.disabled = true;
      const tmr = new Date(Date.now() + 86400000).toISOString();
      const starters = [
        { kind: 'task', title: 'Hoàn thành 3 việc ưu tiên hôm nay', body: 'Xử lý đầu việc quan trọng nhất trong khung giờ tập trung đầu ngày.', status: 'doing', tags: 'Ưu tiên', date: tmr },
        { kind: 'task', title: 'Thử AI Lab & Bộ não số', body: 'Tạo bộ thẻ học nhanh hoặc liên kết các ghi chú cùng chủ đề.', status: 'todo', tags: 'AI,PersonalOS' },
        { kind: 'task', title: 'Mở không gian làm việc Tú Space', body: 'Đã sẵn sàng quản lý công việc và lưu trữ cá nhân.', status: 'done', tags: 'Khởi đầu' },
        { kind: 'lifegit', title: 'Cột mốc đầu tiên trên Tú Space', body: JSON.stringify({ version: 'v1.0.0', branch: 'mindset', changelog: '+ Bắt đầu theo dõi học tập, công việc và tài chính cá nhân.' }), status: 'done', tags: 'mindset' },
        { kind: 'habit', title: 'Đọc tài liệu / học kỹ năng mới 30 phút', body: 'Duy trì nhịp độ mỗi ngày.', status: 'todo', tags: dayKey() },
        { kind: 'habit', title: 'Uống đủ nước & vận động nhẹ', body: 'Giữ sức khỏe và sự tỉnh táo.', status: 'todo', tags: '' },
        { kind: 'note', title: 'Mẹo dùng nhanh Tú Space', body: '• Nhấn Ctrl + K để tìm nhanh mọi mục.\n• Gắn chung #tag ở Ghi chú để tạo liên kết trên Bộ não số (#brain).\n• Dùng Két AES-256 (#brain) cho thông tin nhạy cảm và Tú Drop (#drop) để chuyển tệp qua mã 6 số.', status: 'todo', tags: 'AI,PersonalOS' }
      ];
      for (const item of starters) await api('records', 'POST', item);
      await refresh();
      render();
      toast('Đã tạo dữ liệu mẫu ban đầu.');
      return;
    }
    if (action === 'task-filter') {
      state.taskFilter = target.dataset.filter || 'all';
      render();
      return;
    }
    if (action === 'note-download') {
      const r = state.data.records.find(x => x.id === id);
      if (r) downloadText((r.title ? r.title + '\r\n\r\n' : '') + (r.body || ''), (r.title || 'ghi-chu').slice(0, 40).replace(/[\\/:*?"<>|]+/g, '-') + '.txt', 'text/plain;charset=utf-8');
      return;
    }
    if (action === 'text-upper') {
      const el = document.querySelector('#text-tool');
      if (el) { el.value = el.value.toUpperCase(); textCount(); }
      return;
    }
    if (action === 'text-titlecase') {
      const el = document.querySelector('#text-tool');
      if (el) { el.value = el.value.toLowerCase().replace(/(^|\s)\S/gu, ch => ch.toUpperCase()); textCount(); }
      return;
    }
    if (action === 'text-b64-enc') {
      const el = document.querySelector('#text-tool');
      if (el) {
        const bytes = new TextEncoder().encode(el.value);
        let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
        el.value = btoa(bin); textCount(); toast('Đã mã hóa sang Base64.');
      }
      return;
    }
    if (action === 'text-b64-dec') {
      const el = document.querySelector('#text-tool');
      if (el) {
        const bin = atob(el.value.trim());
        const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
        el.value = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
        textCount(); toast('Đã giải mã Base64.');
      }
      return;
    }
    if (action === 'note-tag') {
      state.noteTag = target.dataset.tag || 'all';
      render();
      return;
    }
    if (action === 'note-copy') {
      const r = state.data.records.find(x => x.id === id);
      if (r) await copy((r.title ? r.title + '\n\n' : '') + (r.body || ''));
      return;
    }
    if (action === 'bookmark-copy') {
      const r = state.data.records.find(x => x.id === id);
      if (r?.body) await copy(r.body);
      return;
    }
    if (action === 'finance-csv') {
      const all = state.data.records.filter(r => r.kind === 'finance');
      if (!all.length) throw new Error('Chưa có giao dịch thu chi để xuất.');
      const csvCell = v => '"' + (/^[=+@\-\t\r]/.test(String(v ?? '')) ? "'" : '') + String(v ?? '').replaceAll('"', '""') + '"';
      const header = ['Ngày', 'Tên giao dịch', 'Loại', 'Số tiền (VND)', 'Danh mục', 'Ghi chú'];
      const lines = [header, ...all.map(r => [date(r.date || r.createdAt), r.title, r.status === 'income' ? 'Khoản thu' : 'Khoản chi', r.amount || 0, r.tags || 'Khác', r.body || ''])].map(row => row.map(csvCell).join(',')).join('\r\n');
      downloadText('\uFEFF' + lines, 'so-thu-chi-tu-space.csv', 'text/csv;charset=utf-8');
      toast('Đã tải xuống bảng CSV sổ thu chi.');
      return;
    }
    if (action === 'gen-pass-16' || action === 'gen-pass-24') {
      const len = action === 'gen-pass-24' ? 24 : 16;
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=';
      const bytes = new Uint32Array(len);
      crypto.getRandomValues(bytes);
      state.generatedPass = Array.from(bytes, b => chars[b % chars.length]).join('');
      const out = document.querySelector('#gen-pass-output');
      if (out) out.value = state.generatedPass;
      return;
    }
    if (action === 'gen-pass-copy') {
      if (state.generatedPass) await copy(state.generatedPass);
      else toast('Hãy bấm Tạo mật khẩu trước khi sao chép.');
      return;
    }
    if (action === 'json-csv') {
      const input = JSON.parse(document.querySelector('#json-tool').value);
      if (!Array.isArray(input) || !input.length || input.some(r => !r || typeof r !== 'object' || Array.isArray(r))) throw new Error('Cần một mảng JSON chứa các đối tượng.');
      const keys = [...new Set(input.flatMap(r => Object.keys(r)))];
      const csvCell = v => {
        const s = typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v ?? '');
        return '"' + (/^[=+@\-\t\r]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"';
      };
      const csv = [keys, ...input.map(r => keys.map(k => r[k]))].map(row => row.map(csvCell).join(',')).join('\r\n');
      downloadText('\uFEFF' + csv, 'du-lieu.csv', 'text/csv;charset=utf-8');
      return;
    }
  } catch (error) {
    toast(error.message, true);
  }
}
function downloadText(value, name, type) {
  const url = URL.createObjectURL(new Blob([value], {
    type
  }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function textCount() {
  const value = document.querySelector('#text-tool')?.value || '';
  document.querySelector('#text-count').textContent = (value.trim() ? value.trim().split(/\s+/).length : 0) + ' từ · ' + value.length + ' ký tự';
}
document.addEventListener('click', actionHandler);
document.addEventListener('submit', async e => {
  if (e.target.id?.startsWith('ext-') || e.target.id?.startsWith('hub-') || e.target.id?.startsWith('os-') || e.target.id?.startsWith('ailab-') || e.target.id?.startsWith('drop-') || e.target.id?.startsWith('lounge-') || e.target.id?.startsWith('gb-') || e.target.id?.startsWith('bk-') || e.target.id?.startsWith('tool-') || e.target.id?.startsWith('wb-') || e.target.id?.startsWith('split-') || e.target.id?.startsWith('gpa-')) return;
  if (e.target.dataset.form === 'ai-reply') {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    const button = e.target.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const result = await api('ai', 'POST', body);
      state.drafts[state.selected + 'out'] = result.text;
      state.composerMode = 'out';
      closeModal();
      render();
      toast('Đã chèn bản nháp. Hãy xem và sửa trước khi gửi.');
    } catch (error) {
      e.target.querySelector('[data-form-error]').textContent = error.message;
      button.disabled = false;
    }
    return;
  }
  await formSubmit(e);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'message-draft') {
    state.drafts[state.selected + state.composerMode] = el.value;
    delete state.draftIds?.[state.selected + state.composerMode + ':client'];
  }
  if (el.id === 'inbox-search') {
    state.search = el.value;
    if (!e.isComposing) render();
  }
  if (el.id === 'contact-search') {
    state.contactSearch = el.value;
    if (!e.isComposing) render();
  }
  if (el.id === 'record-search') {
    state.recordSearch = el.value;
    if (!e.isComposing) render();
  }
  if (el.id === 'task-search') {
    state.taskSearch = el.value;
    if (!e.isComposing) render();
  }
  if (el.id === 'finance-search') {
    state.financeSearch = el.value;
    if (!e.isComposing) render();
  }
  if (el.id === 'bookmark-search') {
    state.bookmarkSearch = el.value;
    if (!e.isComposing) render();
  }
  if (el.id === 'file-search') {
    state.fileSearch = el.value;
    if (!e.isComposing) render();
  }
  if (el.id === 'global-search-input') renderSearch(el.value);
  if (el.id === 'text-tool') textCount();
  if ((el.id === 'field-password' || el.id === 'field-newPassword') && document.querySelector('#auth-pass-strength')) {
    const box = document.querySelector('#auth-pass-strength');
    const v = el.value || '';
    box.hidden = !v.length;
    let score = 0;
    if (v.length >= 12) score += 50; else score += Math.round(v.length / 12 * 40);
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score += 20;
    if (/\d/.test(v)) score += 15;
    if (/[^A-Za-z0-9]/.test(v)) score += 15;
    score = Math.min(100, score);
    const fill = box.querySelector('b'), txt = box.querySelector('span');
    if (fill) { fill.style.width = score + '%'; fill.style.background = v.length < 12 ? '#f59e0b' : score >= 80 ? '#34d399' : '#38bdf8'; }
    if (txt) txt.textContent = v.length < 12 ? `Cần thêm ${12 - v.length} ký tự nữa (tối thiểu 12)` : score >= 80 ? '✓ Mật khẩu rất mạnh' : '✓ Đủ độ dài hợp lệ';
  }
});
document.addEventListener('compositionend', e => {
  const el = e.target;
  if (['inbox-search', 'contact-search', 'record-search', 'task-search', 'finance-search', 'bookmark-search', 'file-search'].includes(el?.id)) render();
  if (el?.id === 'global-search-input') renderSearch(el.value);
  if (el?.id === 'ws-sticky-note') saveWorkspacePrefs({ stickyNote: el.value || '' });
});
document.addEventListener('dragover', e => {
  const dz = e.target.closest?.('#file-dropzone');
  if (dz) { e.preventDefault(); dz.classList.add('dragover'); }
});
document.addEventListener('dragleave', e => {
  const dz = e.target.closest?.('#file-dropzone');
  if (dz) dz.classList.remove('dragover');
});
document.addEventListener('drop', async e => {
  const dz = e.target.closest?.('#file-dropzone');
  if (!dz) return;
  e.preventDefault();
  dz.classList.remove('dragover');
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  try {
    if (!file.size || file.size > 10 * 1024 * 1024) throw new Error('Tệp cần không rỗng và nhỏ hơn 10 MB.');
    const body = new FormData();
    body.append('file', file);
    await api('files', 'POST', body);
    await refresh();
    toast('Đã tải tệp lên thành công!');
    render();
  } catch (err) {
    toast(err.message, true);
  }
});
document.addEventListener('change', async e => {
  const el = e.target;
  try {
    if (el.dataset?.wscToggleWidget) {
      const wId = el.dataset.wscToggleWidget;
      const p = getWorkspacePrefs();
      const hidden = new Set(p.hiddenWidgets);
      if (el.checked) hidden.delete(wId);
      else hidden.add(wId);
      saveWorkspacePrefs({ hiddenWidgets: [...hidden] });
      render();
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('widgets');
      return;
    }
    if (el.dataset?.wscShortcutRoute) {
      const p = getWorkspacePrefs();
      saveWorkspacePrefs({ shortcuts: { ...p.shortcuts, [el.dataset.wscShortcutRoute]: el.value } });
      render();
      return;
    }
    if (el.id === 'wsc-bg-file') {
      const file = el.files?.[0];
      el.value = '';
      if (!file) return;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024)
        throw new Error('Chọn ảnh JPG/PNG/WebP nhỏ hơn 8 MB.');
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * scale));
      c.height = Math.max(1, Math.round(bmp.height * scale));
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      bmp.close?.();
      const dataUrl = c.toDataURL('image/webp', 0.82);
      saveWorkspacePrefs({ customBg: dataUrl });
      render();
      const rootEl = document.querySelector('#wsc-modal-root');
      if (rootEl) rootEl.outerHTML = renderCustomizerModalHtml('wallpaper');
      toast('Đã lưu ảnh nền riêng cho không gian này!');
      return;
    }
    if (el.id === 'channel-filter') {
      state.channelFilter = el.value;
      render();
    }
    if (el.id === 'assignee-filter') {
      state.assigneeFilter = el.value;
      render();
    }
    if (el.id === 'finance-month') {
      state.financeMonth = el.value;
      render();
    }
    if (el.id === 'finance-type') {
      state.financeType = el.value;
      render();
    }
    if (el.id === 'conversation-status') {
      await mutate('conversations/' + state.selected, 'PATCH', {
        status: el.value
      });
      render();
    }
    if (el.id === 'conversation-assignee') {
      await mutate('conversations/' + state.selected, 'PATCH', {
        assigneeId: el.value || null
      });
      render();
    }
    if (el.id === 'conversation-priority') {
      await mutate('conversations/' + state.selected, 'PATCH', {
        priority: el.value
      });
      render();
    }
    if (el.dataset.taskStatus) {
      const r = state.data.records.find(r => r.id === el.dataset.taskStatus);
      await mutate('records/' + r.id, 'PATCH', {
        ...r,
        status: el.value
      });
      render();
    }
    if (el.id === 'report-period') {
      state.reportDays = Number(el.value);
      render();
    }
    if (el.id === 'space-switch' && el.value !== state.session.shopId) {
      await api('switch', 'POST', {
        shopId: el.value
      });
      resetOsSessionState();
      state.session = await api('session');
      await refresh();
      await refreshHubData(state.route, true);
      await loadProfile();
      await loadAdmin();
      state.selected = null;
      state.drafts = {};
      render();
      connectEvents();
    }
    if (el.id === 'file-upload-input') {
      const file = el.files[0];
      el.value = '';
      if (!file) return;
      if (!file.size || file.size > 10 * 1024 * 1024) throw new Error('Tệp cần không rỗng và nhỏ hơn 10 MB.');
      {
        const body = new FormData();
        body.append('file', file);
        await api('files', 'POST', body);
        await refresh();
      }
      toast('Đã lưu tài liệu.');
      render();
    }
  } catch (error) {
    toast(error.message, true);
    render();
  }
});
document.addEventListener('keydown', async e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && state.session?.user) {
    e.preventDefault();
    searchModal();
  }
  if (e.altKey && !e.ctrlKey && !e.metaKey && state.session?.user && !['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) {
    const k = String(e.key || '').toLowerCase();
    const targetRoute = getWorkspacePrefs().shortcuts?.[k];
    if (targetRoute && views[targetRoute]) {
      e.preventDefault();
      closeModal();
      location.hash = targetRoute;
      return;
    }
  }
  if (e.key === 'Escape') {
    closeModal();
    document.querySelector('#sidebar')?.classList.remove('open');
  }
  if (e.target.id === 'message-draft' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    try {
      await submitComposer();
    } catch (error) {
      toast(error.message, true);
    }
  }
  if (e.key === 'Enter' && e.target.dataset.action === 'calendar-day') e.target.click();
  if (e.key === 'Tab' && modalRoot.firstChild) {
    const focusable = [...modalRoot.querySelectorAll('button,input,textarea,select,a[href]')].filter(el => !el.disabled);
    const first = focusable[0],
      last = focusable.at(-1);
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }
});
window.addEventListener('hashchange', () => {
  state.customerOpen = false;
  state.mobileChat = false;
  closeModal();
  render();
  document.querySelector('#page')?.scrollTo(0, 0);
  if (state.session?.user && ['lounge', 'drop', 'connect'].includes(state.route)) {
    const r = state.route;
    refreshHubData(r).then(() => {
      if (state.route === r) render();
    }).catch(() => {});
  }
});
let liveRefresh = null;
function showLiveStatus(status) {
  state.streamStatus = status;
  const el = document.querySelector('#inbox-live');
  if (el) {
    el.dataset.status = status;
    el.textContent = status === 'live' ? 'Trực tuyến' : status === 'offline' ? 'Mất mạng' : 'Đang kết nối…';
  }
}
async function refreshLive() {
  if (!state.session?.user) return;
  if (liveRefresh) return liveRefresh;
  const user = state.session.user.id, shop = state.session.shopId;
  liveRefresh = (async () => {
    try {
      const data = await api('bootstrap');
      if (state.session?.user?.id !== user || state.session.shopId !== shop) return;
      state.data = data;
      await refreshHubData(state.route);
      if (!modalRoot.firstChild && !['profile', 'settings', 'tools', 'chatbot', 'admin', 'ailab', 'drop', 'studio', 'lifeos', 'brain'].includes(state.route)) render();
      showLiveStatus(eventStream?.readyState === 1 ? 'live' : navigator.onLine === false ? 'offline' : 'reconnecting');
    } catch (error) {
      if (!state.session?.user) { eventStream?.close(); render(); }
      showLiveStatus(navigator.onLine === false ? 'offline' : 'reconnecting');
      throw error;
    } finally { liveRefresh = null; }
  })();
  return liveRefresh;
}
function connectEvents() {
  eventStream?.close();
  clearTimeout(refreshTimeout);
  if (!state.session?.user) return;
  showLiveStatus('connecting');
  const stream = new EventSource('/api/events');
  eventStream = stream;
  stream.onopen = () => {
    if (eventStream !== stream) return;
    showLiveStatus('live');
    // Refresh after subscribing, including every reconnect, to recover any missed notification.
    refreshLive().catch(() => {});
  };
  stream.onmessage = () => {
    if (eventStream !== stream) return;
    clearTimeout(refreshTimeout);
    refreshTimeout = setTimeout(() => { refreshLive().catch(() => {}); }, 250);
  };
  stream.onerror = () => {
    if (eventStream === stream) showLiveStatus(navigator.onLine === false ? 'offline' : 'reconnecting');
  };
}
window.addEventListener('online', () => {
  if (!state.session?.user) return;
  connectEvents();
});
window.addEventListener('offline', () => showLiveStatus('offline'));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state.session?.user) {
    if (!eventStream || eventStream.readyState === 2) connectEvents();
    else refreshLive().catch(() => {});
  }
});
setInterval(() => {
  if (!document.hidden && state.session?.user) refreshLive().catch(() => {});
}, 45000);
try {
  const savedEnd = Number(localStorage.getItem('tuspace-focus-end') || 0);
  if (savedEnd > Date.now()) {
    timerEndsAt = savedEnd;
    state.timerRunning = true;
    state.timerSeconds = Math.ceil((savedEnd - Date.now()) / 1000);
  } else if (savedEnd) localStorage.removeItem('tuspace-focus-end');
} catch {}
setInterval(() => {
  if (!state.timerRunning) return;
  state.timerSeconds = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
  const el = document.querySelector('#focus-timer');
  if (el) el.textContent = timerText();
  if (state.timerSeconds === 0) {
    const doneMins = state.timerPreset || 25;
    state.timerRunning = false;
    try {
      localStorage.removeItem('tuspace-focus-end');
    } catch {}
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx(), osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(660, ctx.currentTime); osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.22);
        gain.gain.setValueAtTime(0.08, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.62);
        setTimeout(() => ctx.close?.().catch(() => {}), 800);
      }
    } catch {}
    toast(`Đã hoàn thành phiên ${doneMins} phút tập trung! Dành một chút thời gian nghỉ nhé.`);
    if (state.session?.user) {
      mutate('records', 'POST', {
        kind: 'focus',
        title: `Phiên tập trung ${doneMins} phút`,
        body: 'Hoàn thành phiên Pomodoro',
        status: 'done',
        date: new Date().toISOString(),
        tags: doneMins + 'p'
      }).then(() => {
        if (state.route === 'tools') render();
      }).catch(() => {});
    } else if (state.route === 'tools') render();
  }
}, 1000);
try {
  document.body.classList.toggle('dark', localStorage.getItem('tuspace-theme') !== 'light');
  await initialize();
  if (state.session?.user) {
    hydrateWorkspacePrefsFromCloud();
    await loadProfile().catch(() => {});
    await loadAdmin().catch(() => {});
  }
  const params = new URLSearchParams(location.search);
  {
    render();
    if (state.session?.user) {
      connectEvents();
      await refreshHubData(state.route).catch(() => {});
    }
    if (state.session.user && params.get('invite')) {
      const result = await api('join', 'POST', {
        token: params.get('invite')
      });
      await api('switch', 'POST', {
        shopId: result.shopId
      });
      state.session = await api('session');
      await refresh();
      history.replaceState({}, '', location.pathname + (Object.hasOwn(labels,location.hash.slice(1))?location.hash:'#overview'));
      render();
      connectEvents();
      toast('Đã tham gia không gian.');
    }
  }
} catch (error) {
  root.innerHTML = empty('Chưa mở được không gian', esc(error.message), 'refresh', '<button class="btn primary" data-action="reload">Thử lại</button>');
  document.addEventListener('click', e => {
    if (e.target.closest('[data-action="reload"]')) location.reload();
  });
}
