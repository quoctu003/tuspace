import {applySiteSettings} from './site-appearance.js';
const paths = {
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  inbox: 'M4 4h16v16H4z M4 13h5l2 3h2l2-3h5',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8',
  check: 'm5 12 4 4L19 6',
  checksquare: 'M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  calendar: 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2',
  note: 'M14 2H4v20h16V8z M14 2v6h6 M8 12h8 M8 16h5',
  folder: 'M3 7V4h6l3 3h9v13H3z',
  wallet: 'M20 8V4H4v16h16V8z M16 10h5v6h-5z',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  chart: 'M3 3v18h18 M7 16v-4 M12 16V8 M17 16V5',
  settings: 'm12 3 2 3 3-1 1 3 3 1-1 3 1 3-3 1-1 3-3-1-2 3-2-3-3 1-1-3-3-1 1-3-1-3 3-1 1-3 3 1z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  search: 'M21 21l-6-6 M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  plus: 'M12 5v14 M5 12h14',
  chevron: 'm9 5 7 7-7 7',
  back: 'm15 5-7 7 7 7',
  down: 'm6 9 6 6 6-6',
  close: 'M6 6l12 12 M18 6 6 18',
  send: 'm22 2-7 20-4-9-9-4z M22 2 11 13',
  smile: 'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M8 14s1 3 4 3 4-3 4-3 M8 8h.01 M16 8h.01',
  bolt: 'm13 2-9 12h7l-1 8 10-12h-7z',
  dots: 'M5 12h.01 M12 12h.01 M19 12h.01',
  filter: 'M4 7h16 M7 12h10 M10 17h4',
  clock: 'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M12 7v5l3 2',
  mail: 'M3 5h18v14H3z M3 5l9 8 9-8',
  phone: 'M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2C10 21 3 14 3 5a2 2 0 0 1 2-2z',
  globe: 'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M3 12h18 M12 3a18 18 0 0 1 0 18 18 18 0 0 1 0-18',
  flag: 'M4 22V3 M4 3c6-4 10 4 16 0v11c-6 4-10-4-16 0',
  user: 'M20 21v-2a7 7 0 0 0-14 0v2 M17 7a5 5 0 1 0-10 0 5 5 0 0 0 10 0',
  logout: 'M9 21H4V3h5 M13 8l5 4-5 4 M8 12h13',
  download: 'M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5',
  upload: 'M12 16V3 m-5 5 5-5 5 5 M4 16v5h16v-5',
  trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  edit: 'm16 3 5 5-12 12-6 1 1-6z M14 5l5 5',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  sun: 'M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1 1 M18 18l1 1 M5 19l1-1 M18 6l1-1',
  help: 'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4 M12 17h.01',
  menu: 'M3 6h18 M3 12h18 M3 18h18',
  copy: 'M9 8h12v13H9z M15 8V3H3v13h6',
  building: 'M4 22V3h16v19 M9 7h1 M14 7h1 M9 11h1 M14 11h1 M10 22v-6h4v6',
  lock: 'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4',
  spark: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
  refresh: 'M20 7a8 8 0 1 0 1 8 M20 3v5h-5',
  paperclip: 'm21 11-9 9a6 6 0 0 1-8-8L14 2a4 4 0 0 1 6 6L10 18a2 2 0 0 1-3-3l9-9',
  play: 'm7 4 14 8-14 8z',
  pause: 'M7 4h3v16H7z M14 4h3v16h-3z',
  music: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  chat: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
  layers: 'm12 2 10 5-10 5L2 7z M2 12l10 5 10-5 M2 17l10 5 10-5',
  qr: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h3v3h-3z M18 18h3v3h-3z M18 14h3v2h-3z M14 18h2v3h-2z',
  git: 'M6 3v12 M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 9a9 9 0 0 1-9 9',
  brain: 'M9.5 2A3.5 3.5 0 0 0 6 5.5c0 .4.07.78.2 1.14A4 4 0 0 0 4 10.2c0 1.4.72 2.63 1.8 3.35A3.5 3.5 0 0 0 9 19h1V2z M14.5 2A3.5 3.5 0 0 1 18 5.5c0 .4-.07.78-.2 1.14A4 4 0 0 1 20 10.2c0 1.4-.72 2.63-1.8 3.35A3.5 3.5 0 0 1 15 19h-1V2z',
  mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z M19 10v2a7 7 0 0 1-14 0v-2 M12 19v3 M8 22h8'
};
export const icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name] || paths.note}"/></svg>`;
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[c]);
export function renderRichText(text) {
  const blocks = [];
  let s = esc(String(text || '').replace(/\r\n/g, '\n')).replace(/```(?:[a-zA-Z0-9_+#.-]+)?\n?([\s\S]*?)```/g, (_, code) => {
    blocks.push(`<pre class="rich-code"><code>${code.replace(/\n$/, '')}</code></pre>`);
    return `\u0000BLOCK${blocks.length - 1}\u0000`;
  });
  s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  const lines = s.split('\n');
  const out = [];
  let inList = false;
  for (const line of lines) {
    const trimmed = line.trim();
    const m = trimmed.match(/^(?:[-*•]|\d+\.)\s+(.*)$/);
    if (m) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${m[1]}</li>`);
    } else {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      if (line.includes('\u0000BLOCK')) out.push(line);
      else if (/^---+$/.test(trimmed)) continue;
      else if (/^#{1,6}\s+/.test(trimmed)) out.push(`<p><strong>${trimmed.replace(/^#{1,6}\s+/, '')}</strong></p>`);
      else out.push(trimmed === '' ? '<br>' : `<p>${line}</p>`);
    }
  }
  if (inList) out.push('</ul>');
  return '<div class="rich-text">' + out.join('').replace(/\u0000BLOCK(\d+)\u0000/g, (_, i) => blocks[Number(i)]) + '</div>';
}
export const uid = () => crypto.randomUUID().replaceAll('-', '');
export const initials = name => (name || '?').trim().split(/\s+/).slice(-2).map(x => x[0]).join('').toUpperCase();
export const money = n => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0
}).format(n || 0);
export const time = d => new Date(d).toLocaleTimeString('vi-VN', {
  hour: '2-digit',
  minute: '2-digit'
});
export const date = d => d ? new Date(d).toLocaleDateString('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
}) : 'Chưa đặt';
export const dayKey = (d = new Date()) => new Date(new Date(d).getTime() - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const shortTime = d => dayKey(d) === dayKey() ? time(d) : new Date(d).toLocaleDateString('vi-VN', {
  day: '2-digit',
  month: '2-digit'
});
export const color = id => ['', 'lavender', 'peach', 'blue', 'rose'][String(id || '').split('').reduce((s, x) => s + x.charCodeAt(0), 0) % 5];
export const badge = type => `<span class="channel-badge ${esc(type)}" title="${channelNames[type] || 'Kênh trực tuyến'}">${{
  facebook: 'f',
  instagram: '◎',
  telegram: '➤',
  tiktok: '♪',
  zalo: 'Zalo',
  website: 't',
  unknown: '?'
}[type] || 't'}</span>`;
const VALID_AVATAR_RE = /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/;
export const avatar = (name, id, type, large = false) => {
  const isOwnerTarget = Boolean(id && ((state.session?.ownerAccountId && id === state.session.ownerAccountId) || (state.session?.isSiteOwner && id === state.session?.user?.id)));
  const rawPhoto = isOwnerTarget ? (state.publicProfile?.photo ?? state.session?.ownerPhoto ?? '') : '';
  const hasPhoto = VALID_AVATAR_RE.test(rawPhoto);
  return `<span class="avatar ${hasPhoto ? 'has-photo' : color(id)} ${large ? 'large' : ''}">${hasPhoto ? `<img class="avatar-img" src="${esc(rawPhoto)}" alt="">` : esc(initials(name))}${type ? badge(type) : ''}</span>`;
};
export const channelNames = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  zalo: 'Zalo OA',
  telegram: 'Telegram',
  tiktok: 'TikTok',
  website: 'Website',
  unknown: 'Chưa xác định'
};
export const statusNames = {
  pending: 'Chờ xử lý',
  active: 'Đang xử lý',
  resolved: 'Đã xử lý'
};
export const statusTag = status => `<span class="tag ${status === 'pending' ? 'orange' : status === 'active' ? 'blue' : 'green'}">${statusNames[status] || esc(status)}</span>`;
export function toast(message, error = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (error ? ' error' : '');
  el.textContent = message;
  document.querySelector('#toasts').append(el);
  setTimeout(() => el.remove(), 5000);
}
export const labels = {
  overview: 'Tổng quan',
  lounge: 'Phòng chat',
  ailab: 'AI Lab',
  brain: 'Bộ não số',
  lifeos: 'Life OS',
  drop: 'Tú Drop',
  studio: 'Bảng trắng',
  connect: 'Lưu bút',
  tasks: 'Công việc',
  calendar: 'Lịch cá nhân',
  notes: 'Ghi chú',
  files: 'Tài liệu',
  finance: 'Thu chi',
  habits: 'Thói quen',
  bookmarks: 'Liên kết',
  tools: 'Công cụ',
  music: 'Âm nhạc',
  chatbot: 'Trợ lý AI',
  settings: 'Cài đặt',
  profile: 'Hồ sơ & CV',
  admin: 'Quản trị'
};
export const navIcons = {
  overview: 'home',
  lounge: 'chat',
  ailab: 'spark',
  brain: 'brain',
  lifeos: 'git',
  drop: 'qr',
  studio: 'layers',
  connect: 'heart',
  tasks: 'checksquare',
  calendar: 'calendar',
  notes: 'note',
  files: 'folder',
  finance: 'wallet',
  habits: 'heart',
  bookmarks: 'link',
  tools: 'bolt',
  music: 'music',
  chatbot: 'spark',
  settings: 'settings',
  profile: 'user',
  admin: 'lock'
};
export const state = {
  data: null,
  session: null,
  route: 'overview',
  selected: null,
  filter: 'all',
  channelFilter: 'all',
  assigneeFilter: 'all',
  search: '',
  taskSearch: '',
  financeMonth: 'all',
  composerMode: 'out',
  drafts: {},
  calendar: new Date(),
  timerSeconds: 25 * 60,
  timerRunning: false
};
export async function initialize() {
  let response;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetch('/api/session', { headers: { Accept: 'application/json' } });
      if (response.ok) break;
    } catch {}
    if (attempt === 0) await new Promise(r => setTimeout(r, 700));
  }
  if (!response?.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('Không kết nối được máy chủ Tú Space. Khởi động ứng dụng hoặc kiểm tra kết nối; dữ liệu mẫu không được nạp thay thế.');
  state.session = await response.json();
  state.session.settings=applySiteSettings(state.session.settings);
  if (state.session.user) await refresh();
}
export async function api(path, method = 'GET', body, _retried = false) {
  const headers = {
    Accept: 'application/json'
  };
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-TOKEN'] = state.session?.csrf || '';
  let response;
  try {
    response = await fetch('/api/' + path, {
      method,
      headers,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
    });
  } catch {
    if (method === 'GET' && !_retried) {
      await new Promise(r => setTimeout(r, 650));
      return api(path, method, body, true);
    }
    throw new Error('Mất kết nối máy chủ. Thay đổi chưa được xác nhận; hãy thử lại khi có mạng.');
  }
  if (!response.ok) {
    if (method === 'GET' && !_retried && [502, 503, 504].includes(response.status)) {
      await new Promise(r => setTimeout(r, 700));
      return api(path, method, body, true);
    }
    let error;
    try {
      error = (await response.json()).error;
    } catch {}
    if (response.status === 400 && method !== 'GET' && !_retried && String(error || '').includes('Phiên xác thực')) {
      try {
        const sRes = await fetch('/api/session', { headers: { Accept: 'application/json' } });
        if (sRes.ok) {
          const sJson = await sRes.json();
          if (state.session && sJson.csrf) state.session.csrf = sJson.csrf;
          return api(path, method, body, true);
        }
      } catch {}
    }
    if (response.status === 401) {
      if (state.session) state.session.user = null;
      throw new Error('Phiên đăng nhập đã hết hạn. Hãy tải lại trang để đăng nhập.');
    }
    throw new Error(error || `Yêu cầu chưa thành công (${response.status}).`);
  }
  if (response.status === 204) return null;
  return response.json();
}
export async function refresh() {
  state.data = await api('bootstrap');
}
export async function mutate(path, method, body) {
  const result = await api(path, method, body);
  await refresh();
  return result;
}
export function contactFor(c) {
  return state.data?.contacts?.find(x => x.id === c?.contactId) || {
    name: 'Khách hàng'
  };
}
export function channelFor(c) {
  return state.data?.channels?.find(x => x.id === c?.channelId) || {
    type: 'unknown',
    name: 'Kênh không còn kết nối'
  };
}
export function memberName(id) {
  return state.data?.members?.find(x => x.userId === id)?.name || 'Chưa phân công';
}
export function downloadJson(data, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json'
  }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
