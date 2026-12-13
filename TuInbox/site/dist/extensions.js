import {applySiteSettings,normalizeSettings} from './site-appearance.js';
import { advancedProfile, collectAdvancedProfile } from './profile-editor.js';
import { EVENT_THEME_CATALOG } from './event-themes.js';
import { state, api, mutate, esc, renderRichText, icon, toast, uid, date } from './core.js';
import { heading, empty } from './views.js';
let ui,
  knowledge = null,
  chatBusy = false;
const avatarDraft = { bitmap: null, zoom: 1.08, panX: 0, panY: 0, dataUrl: '', cleared: false, dragging: false, startX: 0, startY: 0, basePanX: 0, basePanY: 0 };

function renderAvatarCanvas() {
  const bmp = avatarDraft.bitmap;
  if (!bmp) return '';
  const out = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!out) return '';
  out.width = 512;
  out.height = 512;
  const ctx = out.getContext?.('2d');
  if (!ctx) return '';
  const minSide = Math.min(bmp.width, bmp.height);
  const cropSide = minSide / Math.max(1, Math.min(2.8, avatarDraft.zoom));
  const maxX = Math.max(0, (bmp.width - cropSide) / 2);
  const maxY = Math.max(0, (bmp.height - cropSide) / 2);
  avatarDraft.panX = Math.max(-1, Math.min(1, avatarDraft.panX));
  avatarDraft.panY = Math.max(-1, Math.min(1, avatarDraft.panY));
  const sx = (bmp.width - cropSide) / 2 - avatarDraft.panX * maxX;
  const sy = (bmp.height - cropSide) / 2 - avatarDraft.panY * maxY;
  ctx.clearRect(0, 0, 512, 512);
  ctx.drawImage(bmp, sx, sy, cropSide, cropSide, 0, 0, 512, 512);
  avatarDraft.dataUrl = out.toDataURL('image/webp', 0.9);
  if (!avatarDraft.dataUrl.startsWith('data:image/webp')) avatarDraft.dataUrl = out.toDataURL('image/jpeg', 0.9);
  document.querySelectorAll('[data-avatar-preview-img]').forEach(img => {
    img.src = avatarDraft.dataUrl;
    img.hidden = false;
  });
  document.querySelectorAll('[data-avatar-placeholder]').forEach(el => { el.hidden = true; });
  document.querySelectorAll('[data-avatar-crop-controls]').forEach(el => { el.hidden = false; });
  return avatarDraft.dataUrl;
}

async function stageAvatarFile(file) {
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('Hãy chọn ảnh JPG, PNG hoặc WebP nhỏ hơn 12 MB.');
  }
  if (avatarDraft.bitmap?.close) avatarDraft.bitmap.close();
  const bmp = await createImageBitmap(file);
  avatarDraft.bitmap = bmp;
  avatarDraft.zoom = 1.12;
  avatarDraft.panX = 0;
  avatarDraft.panY = bmp.height > bmp.width * 1.08 ? 0.18 : 0;
  avatarDraft.cleared = false;
  renderAvatarCanvas();
  document.querySelectorAll('[data-avatar-zoom]').forEach(s => { s.value = String(avatarDraft.zoom); });
}

function avatarStudioWidget(p, fileInputId, standaloneForm = false) {
  const activeSrc = avatarDraft.cleared ? '' : (avatarDraft.dataUrl || p.photo || '');
  const initials = (p.name || 'QT').trim().split(/\s+/).slice(-2).map(x => x[0] || '').join('').toUpperCase() || 'QT';
  const body = `<div class="avatar-studio" data-avatar-studio><div class="avatar-studio-stage"><div class="avatar-live-frame" data-avatar-drag-box title="Nhấn giữ và kéo ảnh để căn chỉnh khung mặt"><span class="avatar-live-ring" aria-hidden="true"></span><span class="avatar-live-inner"><span class="avatar-live-initials" data-avatar-placeholder ${activeSrc ? 'hidden' : ''}>${esc(initials)}</span><img data-avatar-preview-img ${activeSrc ? `src="${esc(activeSrc)}"` : 'hidden'} alt="Xem trước ảnh đại diện"><i class="avatar-live-lens" aria-hidden="true"></i></span></div><small class="muted small-text" style="text-align:center">Khung hiển thị thực tế 3D</small></div><div class="avatar-studio-controls"><label class="avatar-dropzone" for="${fileInputId}" data-avatar-drop><strong>📷 Nhấn chọn hoặc kéo-thả ảnh vào đây</strong><small>Hỗ trợ JPG, PNG, WebP · Có thể bấm <code>Ctrl + V</code> để dán ảnh vừa copy</small><input id="${fileInputId}" type="file" accept="image/png,image/jpeg,image/webp" data-avatar-input hidden></label><div class="avatar-crop-bar" data-avatar-crop-controls ${avatarDraft.bitmap ? '' : 'hidden'}><div class="avatar-zoom-row"><label>Thu phóng & kéo ảnh để căn mặt</label><button type="button" class="secret-tool-btn" data-action="avatar-reset-crop">Căn chuẩn lại</button></div><input type="range" min="1" max="2.6" step="0.02" value="${avatarDraft.zoom}" data-avatar-zoom aria-label="Thu phóng ảnh đại diện"></div><div class="avatar-action-row">${standaloneForm ? '<button class="btn primary" type="submit">Lưu ảnh đại diện ngay</button>' : ''}${(activeSrc || p.photo) ? '<button type="button" class="btn outline small" data-action="avatar-clear">Gỡ ảnh đại diện</button>' : ''}<a class="btn plain small" href="/#gioi-thieu" target="_blank" rel="noopener noreferrer">Xem trên Trang chủ ↗</a></div><p class="error-text" data-form-error role="alert"></p></div></div>`;
  return standaloneForm ? `<form id="ext-admin-avatar">${body}</form>` : body;
}
export function configureExtensions(callbacks) {
  ui = callbacks;
}
let activeLocalAudioBlobUrl = '';

export function musicEmbed(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (raw.startsWith('blob:')) {
    return { kind: 'audio', provider: 'Máy của bạn', src: raw, original: '' };
  }
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase().replace(/^m\./, '');
    const pathLower = url.pathname.toLowerCase();

    // 1. Direct Audio Stream / File (.mp3, .m4a, .aac, .ogg, .wav, .flac, radio stream)
    if (/\.(mp3|m4a|aac|ogg|opus|wav|flac)(\?.*)?$/i.test(pathLower) ||
        host.includes('ilovemusic.de') || host.includes('srg-ssr.ch') || host.includes('nightride.fm') || host.includes('somafm.com')) {
      return { kind: 'audio', provider: 'Audio Trực Tiếp', src: url.href, original: url.href };
    }

    // 2. Spotify (track, album, playlist, artist, show, episode + direct fallback for collection/tracks)
    if (host === 'open.spotify.com' || host === 'play.spotify.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0]?.startsWith('intl-')) parts.shift();
      if (['track', 'album', 'playlist', 'artist', 'show', 'episode'].includes(parts[0]) && /^[a-zA-Z0-9]+$/.test(parts[1] || '')) {
        return {
          kind: 'iframe',
          provider: 'Spotify',
          src: `https://open.spotify.com/embed/${parts[0]}/${parts[1]}?utm_source=generator&theme=0`,
          original: `https://open.spotify.com/${parts[0]}/${parts[1]}`
        };
      }
      return { kind: 'external', provider: 'Spotify', src: url.href, original: url.href };
    }

    // 3. YouTube & YouTube Music (watch, youtu.be, shorts, live, embed, playlist)
    if (['youtu.be', 'youtube.com', 'www.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(host)) {
      const parts = url.pathname.split('/').filter(Boolean);
      let id = '';
      if (host === 'youtu.be') id = parts[0] || '';
      else if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
      else if (['shorts', 'live', 'embed', 'v'].includes(parts[0])) id = parts[1] || '';
      const list = url.searchParams.get('list') || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(id)) {
        const qs = new URLSearchParams({ autoplay: '1', playsinline: '1', rel: '0' });
        if (list && /^[a-zA-Z0-9_-]+$/.test(list)) qs.set('list', list);
        return {
          kind: 'iframe',
          provider: host === 'music.youtube.com' ? 'YouTube Music' : 'YouTube',
          src: `https://www.youtube-nocookie.com/embed/${id}?${qs.toString()}`,
          original: url.href
        };
      }
      if (list && /^[a-zA-Z0-9_-]+$/.test(list)) {
        return {
          kind: 'iframe',
          provider: 'YouTube Playlist',
          src: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&autoplay=1&playsinline=1`,
          original: url.href
        };
      }
      return { kind: 'external', provider: 'YouTube', src: url.href, original: url.href };
    }

    // 4. SoundCloud
    if (host === 'soundcloud.com' || host === 'www.soundcloud.com' || host === 'on.soundcloud.com') {
      if (host !== 'on.soundcloud.com' && url.pathname.split('/').filter(Boolean).length >= 2) {
        return {
          kind: 'iframe',
          provider: 'SoundCloud',
          src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.href)}&color=%2338bdf8&auto_play=true&visual=false`,
          original: url.href
        };
      }
      return { kind: 'external', provider: 'SoundCloud', src: url.href, original: url.href };
    }

    // 5. Any other direct HTTPS music link (ZingMP3, Apple Music, NhacCuaTui, etc.)
    const cleanHost = host.replace(/^www\./, '');
    return { kind: 'external', provider: cleanHost, src: url.href, original: url.href };
  } catch {}
  return null;
}

function guessMusicTitle(urlStr, embed) {
  try {
    const u = new URL(/^https?:\/\//i.test(urlStr) ? urlStr : 'https://' + urlStr);
    const file = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    if (/\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(file)) return file.replace(/\.[^.]+$/, '').slice(0, 120);
    if (u.pathname.includes('/collection/tracks')) return 'Spotify · Bài hát đã thích';
  } catch {}
  return `${embed?.provider || 'Nhạc'} · Phát trực tiếp`;
}

const LIVE_AUDIO_CHANNELS = [
  ['🎧 Lofi Chillhop · Làm Việc', 'https://streams.ilovemusic.de/iloveradio17.mp3'],
  ['☕ Chill Beats · Thư Giãn', 'https://streams.ilovemusic.de/iloveradio7.mp3'],
  ['🎹 Piano & Giao Hưởng', 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128'],
  ['🎷 Jazz & Acoustic', 'https://stream.srg-ssr.ch/m/rsj/mp3_128'],
  ['🌌 Synthwave · Tập Trung Code', 'https://stream.nightride.fm/chillsynth.mp3']
];

const DIRECT_PLATFORMS = [
  ['Spotify · Bài hát đã thích', 'https://open.spotify.com/collection/tracks'],
  ['Spotify Web', 'https://open.spotify.com'],
  ['YouTube Music', 'https://music.youtube.com'],
  ['SoundCloud', 'https://soundcloud.com/discover']
];

export function musicView() {
  const rows = state.data.records.filter(r => r.kind === 'music');
  const quickPlayPanel = `<section class="panel music-direct-panel">
    <form id="ext-music-quick" class="music-direct-form">
      <input id="music-quick-url" name="url" type="text" required maxlength="1000" placeholder="Dán trực tiếp link Spotify, YouTube, SoundCloud hoặc .mp3 vào đây rồi nhấn Enter..." aria-label="Liên kết nhạc trực tiếp">
      <input id="music-quick-title" name="title" type="text" maxlength="160" placeholder="Tên gợi nhớ (tùy chọn)" aria-label="Tên bản nhạc">
      <button type="submit" class="btn primary small" data-submit-mode="play">${icon('play')}Phát ngay</button>
      <button type="submit" class="btn outline small" data-submit-mode="save">${icon('plus')}Lưu &amp; Phát</button>
      <label class="btn outline small music-file-btn" for="music-local-file" title="Mở tệp MP3/WAV/M4A có sẵn trong máy">${icon('upload')}File từ máy<input id="music-local-file" type="file" accept="audio/*" hidden></label>
    </form>
    <div class="music-direct-links">
      <span class="small-text muted"><b>Nghe 1 chạm (Audio trực tiếp):</b></span>
      ${LIVE_AUDIO_CHANNELS.map(([title, url]) => `<button type="button" class="btn outline small music-live-pill" data-action="music-direct-stream" data-title="${esc(title)}" data-url="${esc(url)}">${esc(title)}</button>`).join('')}
    </div>
    <div class="music-direct-links" style="margin-top:8px">
      <span class="small-text muted"><b>Mở thẳng nền tảng gốc:</b></span>
      ${DIRECT_PLATFORMS.map(([label, href]) => `<a class="btn plain small music-ext-pill" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`).join('')}
    </div>
  </section>`;

  return `<div class="page-content">${heading('Âm nhạc', 'Dán link nghe ngay lập tức, bật kênh Lofi trực tiếp hoặc mở thẳng trình phát gốc không qua trung gian.')}${quickPlayPanel}${rows.length ? `<div class="channel-grid">${rows.map(r => {
    const embed = musicEmbed(r.body);
    const badgeCls = embed?.provider === 'Spotify' ? 'spotify' : 'youtube';
    const badgeSym = embed?.kind === 'audio' ? '♫' : embed?.provider === 'Spotify' ? '≋' : '▷';
    return `<article class="channel-card"><div class="channel-card-top"><div class="music-symbol ${badgeCls}">${badgeSym}</div><div style="min-width:0;flex:1"><h3 style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.title)}</h3><p>${esc(embed?.provider || 'Liên kết trực tiếp')}</p></div></div><div class="channel-card-footer"><span>${date(r.createdAt)}</span><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${embed?.kind !== 'external' ? `<button type="button" class="btn primary small" data-action="music-play" data-id="${r.id}">${icon('play')}Phát</button>` : ''}${embed?.original ? `<a class="btn outline small" href="${esc(embed.original)}" target="_blank" rel="noopener noreferrer" title="Mở liên kết trực tiếp">${embed.kind === 'external' ? 'Nghe trực tiếp ↗' : 'Mở gốc ↗'}</a>` : ''}<button type="button" class="icon-btn" data-action="music-edit" data-id="${r.id}" aria-label="Sửa mục nhạc" title="Sửa">${icon('edit')}</button><button type="button" class="icon-btn" data-action="ext-delete" data-id="${r.id}" aria-label="Xóa mục nhạc" title="Xóa">${icon('trash')}</button></div></div></article>`;
  }).join('')}</div>` : ''}</div>`;
}

function musicForm(id) {
  const r = state.data.records.find(r => r.id === id) || {};
  ui.modal(r.id ? 'Chỉnh sửa mục nhạc' : 'Lưu liên kết nhạc', `<form id="ext-music" data-id="${r.id || ''}">${ui.field('Tên hiển thị', 'title', r.title || '', 'text', 'required maxlength="200"')}${ui.field('Liên kết trực tiếp (Spotify, YouTube, SoundCloud, MP3...)', 'url', r.body || '', 'url', 'required placeholder="https://open.spotify.com/... hoặc https://youtu.be/..."')}<p class="error-text" data-form-error></p><div class="modal-footer"><button type="button" class="btn outline" data-action="close-modal">Hủy</button>${r.id ? `<button type="button" class="btn danger" data-action="ext-delete" data-id="${r.id}">Xóa mục</button>` : ''}<button class="btn primary" type="submit">Lưu thay đổi</button></div></form>`);
}

function openMusicDock(title, embed, keepBlob = false) {
  if (!embed) throw new Error('Hãy nhập một liên kết nhạc hợp lệ.');
  if (!keepBlob && activeLocalAudioBlobUrl) {
    try { URL.revokeObjectURL(activeLocalAudioBlobUrl); } catch {}
    activeLocalAudioBlobUrl = '';
  }
  if (embed.kind === 'external') {
    window.open(embed.original || embed.src, '_blank', 'noopener,noreferrer');
    toast('Đã mở trực tiếp ' + embed.provider + ' trong tab mới!');
    return;
  }
  const dock = document.querySelector('#music-dock');
  if (!dock) return;
  dock.classList.remove('minimized');
  dock.classList.toggle('audio-mode', embed.kind === 'audio');
  document.body.classList.add('music-playing');
  const tagColor = embed.provider === 'Spotify' ? 'green' : embed.kind === 'audio' ? 'purple' : 'red';
  const openOriginalHtml = embed.original ? `<a class="small-text muted" href="${esc(embed.original)}" target="_blank" rel="noopener noreferrer" style="white-space:nowrap">Mở gốc ↗</a>` : '';
  const bodyHtml = embed.kind === 'audio'
    ? `<div class="music-audio-wrap"><audio id="dock-native-audio" controls autoplay preload="auto" src="${esc(embed.src)}"></audio></div>`
    : `<iframe title="${esc(embed.provider + ' · ' + title)}" src="${esc(embed.src)}" height="${embed.provider === 'SoundCloud' ? '126' : '168'}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  dock.innerHTML = `<div class="music-dock-info"><span class="tag ${tagColor}">${esc(embed.provider)}</span><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1">${esc(title)}</b>${openOriginalHtml}<button class="icon-btn" data-action="music-min" aria-label="Thu gọn hoặc mở rộng trình phát" title="Thu gọn / Mở rộng">${icon('down')}</button><button class="icon-btn" data-action="music-close" aria-label="Đóng trình phát">${icon('close')}</button></div>${bodyHtml}`;
  if (embed.kind === 'audio') {
    const audioEl = dock.querySelector('#dock-native-audio');
    audioEl?.play?.().catch(() => {});
  }
}

function playMusic(id) {
  const r = state.data.records.find(r => r.id === id);
  const embed = r && musicEmbed(r.body);
  if (!embed) throw new Error('Liên kết nhạc chưa hợp lệ.');
  openMusicDock(r.title, embed);
}
function chatRows() {
  return state.data.records.filter(r => r.kind === 'chat').sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}
function currentChat() {
  return chatRows().find(r => r.id === state.aiChatId);
}
function chatData(r = currentChat()) {
  const fallbackMode = defaultChatMode();
  try {
    return r ? JSON.parse(r.body) : {
      mode: fallbackMode,
      messages: []
    };
  } catch {
    return {
      mode: fallbackMode,
      messages: []
    };
  }
}
const DEFAULT_AI_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview', 'gemini-3-pro-preview'];
const CHAT_PERSONAS = [
  ['default', '✦ Đa năng', [
    'Giải đáp kiến thức, toán học hoặc giải thích khái niệm khó dễ hiểu',
    'Viết thuật toán, tối ưu hoặc gỡ lỗi code C# / Python / JS',
    'Dịch thuật song ngữ hoặc soạn email, tin nhắn thật tinh tế',
    'Giới thiệu 6 dự án GitHub & Bộ bài Hoàng gia 6 game của Tú'
  ]],
  ['twin', '👤 Bản sao Đỗ Quốc Tú', [
    'Chào Tú! Triết lý xây dựng sản phẩm công nghệ và AI của bạn là gì?',
    'Kể về kinh nghiệm làm dự án BrainTumor AI 3D U-Net và Smart Contract ERC-20',
    'Định hướng kiến trúc .NET 10, Data Engineering & AI của bạn trong 3 năm tới?',
    'Vì sao bạn thiết kế Tú Space theo phong cách Bộ bài Hoàng gia 3D & Personal OS?'
  ]],
  ['code', '💻 Chuyên gia Code', [
    'Tối ưu và bắt lỗi một đoạn code C# / Python / JavaScript',
    'Giải thích kiến trúc 3D U-Net hoặc Smart Contract ERC-20',
    'Viết truy vấn SQL hiệu năng cao kèm giải thích',
    'Thiết kế REST API bảo mật chuẩn thực tế'
  ]],
  ['write', '✍️ Soạn thảo & Email', [
    'Viết một mẫu trả lời khách hàng khéo léo, chuyên nghiệp',
    'Biên tập lại đoạn văn bản cho súc tích, thuyết phục hơn',
    'Soạn email hợp tác dự án ấn tượng',
    'Viết mô tả dự án nổi bật cho hồ sơ CV'
  ]],
  ['translate', '🌐 Dịch thuật', [
    'Dịch đoạn văn sau sang Tiếng Anh chuyên ngành tự nhiên',
    'Dịch tài liệu kỹ thuật Anh → Việt mượt mà, chuẩn thuật ngữ',
    'Hiệu đính ngữ pháp Tiếng Anh chuyên nghiệp',
    'Giải thích sắc thái từ vựng trong câu'
  ]],
  ['plan', '📊 Kế hoạch & Học tập', [
    'Lập kế hoạch học tập & làm việc tập trung trong 7 ngày',
    'Chia nhỏ một dự án lớn thành các bước Kanban rõ ràng',
    'Tóm tắt các ý cốt lõi từ một tài liệu dài',
    'Gợi ý phương pháp ghi nhớ nhanh kiến thức mới'
  ]]
];
function defaultChatMode() {
  return state.session?.aiEnabled ? 'gemini' : 'knowledge';
}
export function chatbotView() {
  const current = currentChat(),
    data = chatData();
  const mode = state.chatMode || (current ? data.mode : defaultChatMode());
  const persona = state.chatPersona || 'default';
  const personaEntry = CHAT_PERSONAS.find(x => x[0] === persona) || CHAT_PERSONAS[0];
  const activeModel = state.session?.aiModel || 'gemini-3.5-flash-lite';
  const prompts = mode === 'gemini' ? personaEntry[2] : ['Tú Space có những chức năng gì?', 'Ai có thể chỉnh sửa CV?', 'Thêm nhạc Spotify thế nào?', 'Dữ liệu của tôi có riêng tư không?'];
  const personaBar = mode === 'gemini' ? `<div class="assistant-persona-bar" role="tablist" aria-label="Chế độ chuyên gia AI">${CHAT_PERSONAS.map(([id, label]) => `<button type="button" class="assistant-persona-pill ${id === persona ? 'active' : ''}" data-action="chat-persona" data-persona="${id}">${label}</button>`).join('')}</div>` : '';
  return `<div class="assistant-page"><aside class="assistant-history"><div class="assistant-history-head"><b>Hội thoại</b><button class="icon-btn" data-action="chat-new" aria-label="Cuộc trò chuyện mới">${icon('plus')}</button></div>${chatRows().map(r => `<button class="assistant-history-row ${r.id === current?.id ? 'active' : ''}" data-action="chat-open" data-id="${r.id}">${icon('inbox')}<span>${esc(r.title)}</span></button>`).join('') || '<p class="muted small-text" style="padding:16px">Lịch sử sẽ lưu tại đây.</p>'}<div class="assistant-private">${icon('lock')}Riêng tư theo tài khoản.</div></aside><section class="assistant-main"><header class="assistant-toolbar"><button class="icon-btn assistant-mobile-history" data-action="chat-history" aria-label="Lịch sử trò chuyện">${icon('inbox')}</button><div><h2>Trợ lý AI</h2><p>${mode === 'knowledge' ? 'Tra cứu hướng dẫn ứng dụng' : `Model <code>${esc(activeModel)}</code> · <a href="#settings" style="color:var(--green);text-decoration:underline">Đổi model</a>`}</p></div><select id="ext-chat-mode" aria-label="Chế độ trợ lý"><option value="gemini" ${mode === 'gemini' ? 'selected' : ''}>✦ Gemini AI</option><option value="knowledge" ${mode === 'knowledge' ? 'selected' : ''}>Hướng dẫn Tú Space</option></select><button class="icon-btn" data-action="chat-new" aria-label="Trò chuyện mới">${icon('plus')}</button>${current ? `<button class="icon-btn" data-action="ext-delete" data-id="${current.id}" aria-label="Xóa hội thoại">${icon('trash')}</button>` : ''}</header>${personaBar}<div class="assistant-messages" id="assistant-messages">${data.messages.length ? data.messages.map((m, idx) => `<article class="assistant-message ${m.role}"><span class="assistant-role">${m.role === 'user' ? 'BẠN' : data.mode === 'gemini' ? 'TÚ SPACE AI' + (m.model ? ' · ' + esc(m.model) : '') : 'TÚ SPACE'}</span><div>${m.role === 'assistant' ? renderRichText(m.content) : esc(m.content)}</div>${m.role === 'assistant' ? `<div class="assistant-msg-actions">${(m.sources || []).map(s => `<a class="tag green" href="${/^#[a-z]+$/.test(s.url) ? esc(s.url) : '#chatbot'}">${icon('note')}${esc(s.title)}</a>`).join('')}<button type="button" class="btn plain small" data-action="chat-speak" data-index="${idx}">Đọc</button><button type="button" class="btn plain small" data-action="chat-copy" data-index="${idx}">${icon('copy')}Sao chép</button>${idx === data.messages.length - 1 && data.messages[idx - 1]?.role === 'user' ? `<button type="button" class="btn plain small" data-action="chat-retry">${icon('refresh')}Tạo lại</button>` : ''}<button type="button" class="btn plain small" data-action="chat-save-note" data-index="${idx}">${icon('note')}Lưu ghi chú</button></div>` : ''}</article>`).join('') : `<div class="assistant-welcome"><span class="assistant-spark">✳</span><h1>Mình có thể giúp gì?</h1><p>Hỏi đáp mọi chủ đề: lập trình, toán học, khoa học, ngoại ngữ, soạn thảo, đời sống hoặc trò chuyện cùng bản sao số của Tú.</p><div class="assistant-prompts">${prompts.map(p => `<button type="button" data-action="chat-prompt" data-mode="${mode}" data-prompt="${esc(p)}">${esc(p)}</button>`).join('')}</div></div>`}${chatBusy ? '<div class="assistant-thinking"><span class="assistant-dot"></span><span class="assistant-dot"></span><span class="assistant-dot"></span><span>Đang trả lời…</span></div>' : ''}</div><form id="ext-chat"><div class="assistant-composer"><button class="btn outline" type="button" data-action="voice-dictate" data-target="ext-chat-input" title="Nhập giọng nói" aria-label="Đọc giọng nói">${icon('mic')}</button><textarea id="ext-chat-input" name="prompt" rows="2" required maxlength="4000" placeholder="Nhập câu hỏi (Enter để gửi)..." aria-label="Tin nhắn cho trợ lý">${esc(state.chatDraft || '')}</textarea><button class="btn primary" type="submit" ${chatBusy ? 'disabled' : ''} aria-label="Gửi câu hỏi">${icon('send')}</button></div><p class="assistant-help">${mode === 'gemini' ? state.session.aiEnabled ? 'Lịch sử trò chuyện được lưu riêng cho tài khoản của bạn.' : 'Chưa gắn khóa AI riêng — đang dùng bộ tra cứu nội bộ.' : 'Tra cứu nội bộ tại Tú Space.'}</p></form></section></div>`;
}
async function sendChat(prompt) {
  const cleanPrompt = String(prompt || '').trim();
  if (chatBusy || !cleanPrompt) return;
  const current = currentChat();
  const mode = state.chatMode || (current ? chatData(current).mode : defaultChatMode());
  chatBusy = true;
  let record = current;
  let data = chatData(current);
  if (data.messages.length && data.mode !== mode) {
    record = null;
    data = { mode, messages: [] };
  }
  data.mode = mode;
  const history = data.messages.slice(-8).map(m => ({ role: m.role, content: m.content }));
  try {
    ui.render();
    let response;
    if (mode === 'knowledge' || !state.session?.aiEnabled) {
      response = await api('chatbot/knowledge', 'POST', { prompt: cleanPrompt.slice(0, 2000) });
    } else {
      try {
        response = await api('ai', 'POST', {
          prompt: cleanPrompt,
          history,
          persona: state.chatPersona || 'default'
        });
      } catch {
        response = await api('chatbot/knowledge', 'POST', { prompt: cleanPrompt.slice(0, 2000) });
      }
    }
    data.messages.push(
      { role: 'user', content: cleanPrompt },
      {
        role: 'assistant',
        content: response.answer || response.text || 'Mình đã ghi nhận yêu cầu của bạn. Hãy thử diễn đạt chi tiết hơn nhé!',
        model: response.model || (mode === 'gemini' ? state.session?.aiModel : ''),
        sources: response.sources || []
      }
    );
    data.messages = data.messages.slice(-14);
    while (JSON.stringify(data).length > 19000 && data.messages.length > 2) data.messages.splice(0, 2);
    const r = {
      kind: 'chat',
      title: record?.title || cleanPrompt.slice(0, 80),
      body: JSON.stringify(data),
      status: 'todo',
      tags: mode
    };
    record = await mutate('records' + (record ? '/' + record.id : ''), record ? 'PATCH' : 'POST', r);
    state.aiChatId = record.id;
    state.chatDraft = '';
  } finally {
    chatBusy = false;
    ui.render();
    const messages = document.querySelector('#assistant-messages');
    if (messages) messages.scrollTop = messages.scrollHeight;
  }
}
export function profileView() {
  if (!state.session.isSiteOwner) return empty('Khu vực của chủ website', 'Người đăng ký thông thường không có quyền sửa hồ sơ công khai.', 'lock');
  const p = state.publicProfile || {};
  return `<div class="page-content">${heading('Hồ sơ & CV', 'Chỉnh sửa ảnh đại diện, dự án, kỹ năng và hành trình.', '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn outline small" href="#admin">← Quản trị</a><a class="btn outline small" href="/" target="_blank" rel="noopener noreferrer">Trang chủ ↗</a><a class="btn outline small" href="cv.html" target="_blank" rel="noopener noreferrer">CV ↗</a></div>')}<form id="ext-profile"><div class="settings-grid"><section class="panel" style="grid-column:1/-1"><h3>Ảnh đại diện</h3>${avatarStudioWidget(p, 'ext-profile-photo', false)}</section><section class="panel"><h3>Thông tin &amp; Liên kết</h3>${ui.field('Họ tên', 'name', p.name || '', 'text', 'required maxlength="100"')}${ui.field('Định hướng', 'headline', p.headline || '')}${ui.textarea('Giới thiệu', 'bio', p.bio || '', 5)}${ui.field('Địa điểm', 'location', p.location || '')}${ui.field('TikTok (@username hoặc HTTPS)', 'tikTok', p.tikTok || '', 'text', 'placeholder="https://www.tiktok.com/@..."')}${ui.field('Instagram (@username hoặc HTTPS)', 'instagram', p.instagram || '', 'text', 'placeholder="https://www.instagram.com/..."')}${ui.field('Facebook (HTTPS)', 'facebook', p.facebook || '', 'text', 'placeholder="https://www.facebook.com/..."')}${ui.field('Email công khai', 'email', p.email || '', 'email')}${ui.field('GitHub (HTTPS)', 'github', p.github || '', 'text')}${ui.field('LinkedIn (HTTPS)', 'linkedIn', p.linkedIn || '', 'text')}</section><section class="panel"><h3>Nội dung CV</h3>${ui.textarea('Học vấn', 'education', p.education || '', 5)}${ui.textarea('Kinh nghiệm', 'experience', p.experience || '', 6)}${ui.textarea('Kỹ năng tóm tắt', 'skills', p.skills || '', 4)}${ui.textarea('Ghi chú dự án', 'projects', p.projects || '', 6)}<p class="error-text" data-form-error></p><button class="btn primary" type="submit">Lưu hồ sơ</button></section>${advancedProfile(p)}</div></form></div>`;
}
export function aiSettings() {
  const curModel = state.session?.aiModel || 'gemini-3.5-flash-lite';
  const catalog = [...new Set([curModel, ...(state.aiModels || DEFAULT_AI_MODELS)])];
  const sharedBanner = state.session?.sharedAiAvailable && !state.session?.geminiConfigured
    ? '<div class="list-row" style="padding-top:0"><span class="tag green">Đang dùng khóa AI chung</span><small class="muted">Chỉ cần nhập khóa riêng nếu muốn dùng hạn mức độc lập.</small></div>'
    : '';
  return `<section class="panel" style="margin-top:24px;grid-column:1/-1"><div class="panel-head"><h3>Kết nối Gemini của bạn</h3><span class="tag green">${esc(curModel)}</span></div><div class="two-fields"><div style="display:grid;gap:12px;align-content:start">${sharedBanner}${state.session.geminiConfigured ? '<div class="list-row" style="padding-top:0"><span class="tag green">Đã lưu khóa Gemini</span><button type="button" class="secret-tool-btn right" data-action="gemini-disconnect">Ngắt kết nối</button></div>' : ''}<form id="ext-gemini">${ui.field('API key Gemini', 'key', '', 'password', 'required minlength="20" maxlength="500" autocomplete="new-password"')}<p class="error-text" data-form-error></p><button class="btn primary" type="submit">Lưu API key</button></form></div><form id="ext-ai-model" style="display:grid;gap:12px;align-content:start"><div class="field" style="margin:0"><div class="secret-label-row"><label for="field-ai-model">Model AI</label><button type="button" class="secret-tool-btn" data-action="ai-discover-models">Dò model mới</button></div><input id="field-ai-model" name="model" list="ext-ai-model-list" value="${esc(curModel)}" required minlength="3" maxlength="120" placeholder="gemini-2.5-pro, gemini-3.5-flash-lite..."><datalist id="ext-ai-model-list">${catalog.map(m => `<option value="${esc(m)}"></option>`).join('')}</datalist></div><p class="error-text" data-form-error></p><div><button class="btn outline" type="submit">Áp dụng model</button></div></form></div></section>`;
}
export async function loadProfile() {
  if (state.session.isSiteOwner) state.publicProfile = await (await fetch('/api/public/profile')).json();
}
export async function loadAdmin() {
  if (state.session?.isSiteOwner) {
    state.admin = await api('admin/overview');
    if (!state.publicProfile) await loadProfile();
  }
}
function normSocialUrl(val, base) {
  const v = String(val || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v.replace(/^http:\/\//i, 'https://');
  if (v.startsWith('@') && base) {
    const handle = v.slice(1);
    return base + (base.includes('tiktok') ? '@' + handle : handle);
  }
  if (/^[a-z0-9._-]+$/i.test(v) && base && !/\.(com|vn|net|org|io|me|dev|app|gg|co)$/i.test(v)) {
    return base + (base.includes('tiktok') ? '@' + v : v);
  }
  return 'https://' + v.replace(/^\/+/, '');
}
function quickHomeEditorPanel() {
  const p = state.publicProfile || {};
  return `<div class="admin-studio-grid"><section class="panel"><h3>Studio Ảnh đại diện 3D (Thay đổi 1 chạm)</h3><p class="small-text muted">Ảnh tự động lồng vào vòng quỹ đạo 3D phần mở đầu, thẻ Hồ sơ Hologram trên trang chủ và trang CV A4.</p>${avatarStudioWidget(p, 'admin-avatar-file', true)}</section><section class="panel"><h3>Sửa nhanh Thông tin Trang chủ</h3><p class="small-text muted">Cập nhật nhanh tên, khẩu hiệu, dòng chữ chạy tự động và lời giới thiệu ngay tại đây.</p><form id="ext-admin-quick-profile"><div class="two-fields"><div class="field"><label for="admin-qp-name">Họ và tên</label><input id="admin-qp-name" name="name" type="text" required maxlength="100" value="${esc(p.name || 'Đỗ Quốc Tú')}"></div><div class="field"><label for="admin-qp-location">Địa điểm</label><input id="admin-qp-location" name="location" type="text" maxlength="200" value="${esc(p.location || '')}" placeholder="Việt Nam"></div></div><div class="two-fields"><div class="field"><label for="admin-qp-headline">Tiêu đề / Định hướng chính</label><input id="admin-qp-headline" name="headline" type="text" maxlength="300" value="${esc(p.headline || '')}"></div><div class="field"><label for="admin-qp-languages">Ngôn ngữ</label><input id="admin-qp-languages" name="languages" type="text" maxlength="200" value="${esc(p.languages || '')}" placeholder="Tiếng Việt · English"></div></div><div class="field"><label for="admin-qp-roles">Các dòng chữ chạy ở đầu trang (mỗi dòng 1 vai trò)</label><textarea id="admin-qp-roles" name="roles" rows="3" maxlength="1000">${esc(p.roles || '')}</textarea></div><div class="field"><label for="admin-qp-bio">Lời giới thiệu bản thân</label><textarea id="admin-qp-bio" name="bio" rows="3" maxlength="4000">${esc(p.bio || '')}</textarea></div><p class="error-text" data-form-error role="alert"></p><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn primary" type="submit">Lưu nội dung Trang chủ</button><a class="btn outline" href="#profile">Sửa Dự án, Kỹ năng & CV chi tiết →</a></div></form></section></div>`;
}
function socialLinksAdminPanel() {
  const p = state.publicProfile || {};
  const row = (id, label, name, val, ph, type = 'text') => `<div class="field"><label for="admin-social-${id}">${label}</label><input id="admin-social-${id}" name="${name}" type="${type}" value="${esc(val || '')}" placeholder="${esc(ph)}"></div>`;
  return `<section class="panel"><h3>Liên kết Logo Mạng xã hội cuối Trang chủ</h3><p class="small-text muted">Các đường dẫn này gắn trực tiếp vào dải Logo 3D ở cuối trang chủ và CV công khai. Chỉ tài khoản Admin mới xem và chỉnh sửa được mục này.</p><form id="ext-admin-socials"><div class="two-fields">${row('tiktok', 'TikTok cá nhân (@username hoặc HTTPS)', 'tikTok', p.tikTok, 'https://www.tiktok.com/@...')}${row('instagram', 'Instagram cá nhân (@username hoặc HTTPS)', 'instagram', p.instagram, 'https://www.instagram.com/...')}</div><div class="two-fields">${row('facebook', 'Facebook cá nhân (HTTPS)', 'facebook', p.facebook, 'https://www.facebook.com/...')}${row('github', 'GitHub (HTTPS · để trống sẽ ẩn logo)', 'github', p.github, 'https://github.com/...')}</div><div class="two-fields">${row('linkedin', 'LinkedIn (HTTPS · để trống sẽ ẩn logo)', 'linkedIn', p.linkedIn, 'https://www.linkedin.com/in/...')}${row('email', 'Email công khai (để trống sẽ ẩn logo)', 'email', p.email, 'ban@domain.com', 'email')}</div><p class="error-text" data-form-error role="alert"></p><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn primary" type="submit">Lưu liên kết mạng xã hội</button><a class="btn outline" href="/#lien-he" target="_blank" rel="noopener noreferrer">Xem dải Logo trên Trang chủ ↗</a></div></form></section>`;
}
function seasonAdminPanel() {
  const p = state.publicProfile || {};
  const current = p.defaultSeason || 'dong';
  const curEvent = p.eventTheme || 'default';
  const auto = p.autoSeason !== false;
  const seasons = [
    ['xuan', 'Mùa Xuân', '🌸', 'Hoa đào rơi 3D · Hồng phấn & ngọc bích'],
    ['ha', 'Mùa Hạ', '☀️', 'Đom đóm nắng vàng · Xanh đại dương'],
    ['thu', 'Mùa Thu', '🍂', 'Lá phong bay 3D · Cam hổ phách & đỏ thẫm'],
    ['dong', 'Mùa Đông', '❄️', 'Bông tuyết pha lê · Xanh băng & tím ngân hà']
  ];
  return `<section class="panel season-admin-panel"><h3>Giao diện Sự kiện, Lễ hội &amp; Bốn mùa 3D Trang chủ</h3><p class="small-text muted">Linh hoạt chuyển đổi toàn bộ không gian 3D từ đầu trang tới Sảnh 6 Lá Bài &amp; Xúc Xắc 3D cuối trang (ngay trên Mạng xã hội) và Hồ sơ CV ở mọi chế độ lễ hội &amp; bốn mùa chỉ với 1 chạm (60 FPS mượt mà).</p><form id="ext-admin-season"><h4 class="admin-subhead">1. Chủ đề Sự kiện &amp; Lễ hội 3D</h4><div class="event-admin-grid">${EVENT_THEME_CATALOG.map(([key, label, emoji, desc]) => `<label class="event-admin-card ev-${key} ${curEvent === key ? 'active' : ''}" for="admin-event-${key}"><input id="admin-event-${key}" type="radio" name="eventTheme" value="${key}" ${curEvent === key ? 'checked' : ''}><span class="ev-swatch-orb" aria-hidden="true">${emoji}</span><div><b>${label}</b><small>${desc}</small></div></label>`).join('')}</div><h4 class="admin-subhead">2. Bốn mùa Vũ trụ Hoàng Gia (áp dụng khi ở chế độ Mặc định hoặc ngoài ngày lễ)</h4><div class="season-admin-grid">${seasons.map(([key, label, emoji, desc]) => `<label class="season-admin-card ${key} ${current === key ? 'active' : ''}" for="admin-season-${key}"><input id="admin-season-${key}" type="radio" name="defaultSeason" value="${key}" ${current === key ? 'checked' : ''}><span class="season-emoji" aria-hidden="true">${emoji}</span><div><b>${label}</b><small>${desc}</small></div></label>`).join('')}</div><label class="site-checkbox" for="admin-auto-season"><input type="checkbox" id="admin-auto-season" name="autoSeason" ${auto ? 'checked' : ''}>Tự động luân chuyển mượt qua cả bốn mùa trên trang chủ (mỗi 30 giây khi ở giao diện Mặc định)</label><p class="error-text" data-form-error role="alert"></p><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn primary" type="submit">Áp dụng giao diện cho trang chủ</button><a class="btn outline" data-admin-preview-theme href="/?previewTheme=${encodeURIComponent(curEvent)}" target="_blank" rel="noopener noreferrer">Xem thử đầu trang chủ ↗</a><a class="btn outline" data-admin-preview-deck href="/?previewTheme=${encodeURIComponent(curEvent)}#bo-bai" target="_blank" rel="noopener noreferrer">Xem Sảnh 6 Lá Bài &amp; Xúc Xắc 3D ↗</a><a class="btn outline" href="/" target="_blank" rel="noopener noreferrer">Mở trang chủ hiện tại ↗</a></div></form></section>`;
}
function websiteSettingsPanel(value) {
 const s=normalizeSettings(value);
 return `<section class="panel site-settings-panel"><h3>Giao diện & quyền truy cập</h3><p class="small-text muted">Cài đặt chung do chủ website quản lý. Chỉnh CV, ảnh, dự án và bốn mùa tại Trang cá nhân & CV.</p><form id="ext-site-settings"><div class="two-fields">${ui.field('Tên ứng dụng','productName',s.productName,'text','required maxlength="60"')}<div class="field"><label for="site-accent">Màu không gian làm việc</label><select id="site-accent" name="accentTheme">${[['cyan','Neon xanh ngọc'],['violet','Neon tím'],['emerald','Neon lục']].map(([id,label])=>`<option value="${id}" ${s.accentTheme===id?'selected':''}>${label}</option>`).join('')}</select></div></div><div class="field"><label for="site-quality">Hiệu ứng trang chủ</label><select id="site-quality" name="motionQuality"><option value="auto" ${s.motionQuality==='auto'?'selected':''}>Tự điều chỉnh theo thiết bị</option><option value="light" ${s.motionQuality==='light'?'selected':''}>Nhẹ — ít vật thể hơn, giữ nền động</option></select></div>${ui.field('Thông báo công khai (tối đa 300 ký tự)','announcement',s.announcement,'text','maxlength="300"')}<label class="site-checkbox" for="site-registration"><input type="checkbox" id="site-registration" name="registrationOpen" ${s.registrationOpen?'checked':''}>Cho phép người khác đăng ký tài khoản</label><p class="small-text muted">Tắt đăng ký vẫn cho phép các tài khoản hiện có đăng nhập. Tài khoản mới không có quyền quản trị website.</p><p class="error-text" data-form-error role="alert"></p><button class="btn primary" type="submit">Lưu cài đặt website</button></form></section>`;
}
function stripAdminFold(s) {
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

const ADMIN_QUICK_WORLDS = [
  ['default', '', '✨ Vũ Trụ', 'Vũ Trụ Hoàng Gia · Hành Tinh Pha Lê Saturn 3D', 'Giao diện gốc với vành đai pha lê 3D & lõi đa diện'],
  ['noel', '', '🎄 Noel 3D', 'Giáng Sinh An Lành 3D · Cây Thông Tuyết & Tuần Lộc', 'Bão tuyết pha lê 3 lớp, nệm tuyết 3D, hộp quà & bộ bài Noel'],
  ['tet', '', '🧧 Tết 3D', 'Tết Nguyên Đán · Xuân Phú Quý & Pháo Hoa 3D', 'Đèn kéo quân lụa đỏ nút Cát Tường, Múa Lân, đào mai & bộ bài Tết'],
  ['trungthu', '', '🏮 Trung Thu', 'Tết Trung Thu · Đêm Trăng Rằm & Đèn Ông Sao 3D', 'Trăng rằm hố thiên thạch, sóng nước vàng, Cây Đa, Thỏ Ngọc & bộ bài Cung Trăng'],
  ['halloween', '', '🎃 Halloween', 'Halloween · Đêm Hội Huyền Bí & Lâu Đài 3D', 'Bí ngô khắc nổi ánh nến, lửa Ma Trơi 3D, sương tím & bộ bài Gothic'],
  ['default', 'xuan', '🌸 Xuân', 'Bốn Mùa Vũ Trụ · Mùa Xuân Đào Ngọc', 'Cánh hoa anh đào bay 3D & sắc hồng ngọc lục bảo'],
  ['default', 'ha', '☀️ Hạ', 'Bốn Mùa Vũ Trụ · Mùa Hạ Nắng Vàng Đại Dương', 'Đom đóm ánh dương bay lên 3D & sắc xanh ngọc lam'],
  ['default', 'thu', '🍂 Thu', 'Bốn Mùa Vũ Trụ · Mùa Thu Lá Phong Hổ Phách', 'Lá phong đỏ xoay 3D & ánh cam chiều thu'],
  ['default', 'dong', '❄️ Đông', 'Bốn Mùa Vũ Trụ · Mùa Đông Tinh Thể Băng', 'Hoa tuyết 6 cạnh xoay 3D & sắc lam ngân hà'],
  ['auto', '', '🗓️ Tự động lễ', 'Tự Động Theo Ngày Lễ Trong Năm', 'Tự nhận diện Giáng Sinh, Tết, Trung Thu, Halloween theo lịch thực']
];

function buildAdminControlCommands() {
  const p = state.publicProfile || {};
  const curEv = p.eventTheme || 'default';
  const curSea = p.defaultSeason || 'dong';
  const autoSea = p.autoSeason !== false;
  const worldCmds = ADMIN_QUICK_WORLDS.map(([ev, sea, chip, title, sub]) => {
    const active = sea ? (curEv === 'default' && !autoSea && curSea === sea) : (curEv === ev && (!sea && (ev !== 'default' || autoSea)));
    return {
      group: 'Đổi & xuất bản trực tiếp 9 Thế giới 3D & Bốn mùa',
      icon: chip.split(' ')[0],
      title,
      sub,
      badge: active ? 'Đang áp dụng' : 'Áp dụng 1 chạm',
      action: 'admin-cmdk-world',
      ev,
      sea
    };
  });
  const navCmds = [
    ['Quản trị hệ thống (Quyền Admin)', '⚙️', 'Trang Quản Trị Hệ Thống', 'Quản lý tài khoản, giao diện 3D, mạng xã hội & bảo mật', 'Admin', '#admin'],
    ['Quản trị hệ thống (Quyền Admin)', '📝', 'Chỉnh Sửa Hồ Sơ, Dự Án, Kỹ Năng & CV', 'Cập nhật ảnh đại diện 3D, dự án nổi bật và lộ trình sự nghiệp', 'Owner', '#profile'],
    ['Quản trị hệ thống (Quyền Admin)', '🤖', 'Cài Đặt Model Gemini AI & Khóa API', 'Chuyển model AI trực tiếp & quản lý kết nối Gemini', 'AI', '#settings'],
    ['Quản trị hệ thống (Quyền Admin)', '📅', 'Duyệt Lịch Hẹn & Tường Lưu Bút Số', 'Kiểm tra lịch hẹn chờ xác nhận và lời chúc từ khách ghé thăm', 'Connect', '#connect'],
    ['Quản trị hệ thống (Quyền Admin)', '💬', 'Phòng Chat & Tin Nhắn Từ Trang Chủ', 'Trả lời trực tiếp tin nhắn khách gửi từ widget trang chủ', 'Live', '#lounge'],
    ['Quản trị hệ thống (Quyền Admin)', '🌌', 'Mở Xem Trực Tiếp Trang Chủ 3D', 'Kiểm tra ngay không gian 3D & Sảnh 6 Lá Bài ngoài trang chủ', 'Trang chủ ↗', '/'],
    ['Quản trị hệ thống (Quyền Admin)', '📄', 'Mở Xem Hồ Sơ CV Chuyên Nghiệp & Mã QR', 'Xem bản CV công khai đồng bộ chủ đề & danh thiếp .VCF', 'CV ↗', 'cv.html']
  ].map(([group, ic, title, sub, badge, href]) => ({ group, icon: ic, title, sub, badge, action: 'admin-cmdk-goto', href }));
  return [...worldCmds, ...navCmds];
}

function renderAdminControlListHtml(query = '') {
  const q = stripAdminFold(query).trim();
  const cmds = buildAdminControlCommands().filter(c => !q || stripAdminFold(`${c.title} ${c.sub} ${c.group} ${c.badge}`).includes(q));
  if (!cmds.length) return `<p class="muted small-text" style="padding:18px;text-align:center">Không tìm thấy lệnh khớp với “${esc(query)}”.</p>`;
  let lastGroup = '';
  const out = [];
  for (const c of cmds) {
    if (c.group !== lastGroup) {
      lastGroup = c.group;
      out.push(`<div class="admin-cmdk-group">${esc(c.group)}</div>`);
    }
    if (c.action === 'admin-cmdk-world') {
      out.push(`<button type="button" class="admin-cmdk-row ${c.badge === 'Đang áp dụng' ? 'active' : ''}" data-action="admin-cmdk-world" data-ev="${esc(c.ev)}" data-sea="${esc(c.sea)}"><span class="admin-cmdk-ico">${c.icon}</span><span class="admin-cmdk-copy"><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></span><span class="admin-cmdk-badge">${esc(c.badge)}</span></button>`);
    } else {
      const isExt = !c.href.startsWith('#');
      out.push(`<a class="admin-cmdk-row" href="${esc(c.href)}" ${isExt ? 'target="_blank" rel="noopener noreferrer"' : 'data-action="close-modal"'}><span class="admin-cmdk-ico">${c.icon}</span><span class="admin-cmdk-copy"><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></span><span class="admin-cmdk-badge">${esc(c.badge)}</span></a>`);
    }
  }
  return out.join('');
}

function renderAdminControlModalBody(query = '') {
  const p = state.publicProfile || {};
  const curEv = p.eventTheme || 'default';
  const curSea = p.defaultSeason || 'dong';
  const autoSea = p.autoSeason !== false;
  const chips = ADMIN_QUICK_WORLDS.map(([ev, sea, label]) => {
    const active = sea ? (curEv === 'default' && !autoSea && curSea === sea) : (curEv === ev && (!sea && (ev !== 'default' || autoSea)));
    return `<button type="button" class="admin-cmdk-chip ${active ? 'active' : ''}" data-action="admin-cmdk-world" data-ev="${esc(ev)}" data-sea="${esc(sea)}">${label}</button>`;
  }).join('');
  return `<div class="admin-cmdk-wrap" id="admin-cmdk-root"><div class="search-input">${icon('search')}<input id="admin-cmdk-input" value="${esc(query)}" placeholder="Tìm nhanh thế giới 3D (Noel, Tết, Trung Thu, Xuân...), cài đặt quản trị..." autocomplete="off"></div><div class="admin-cmdk-strip" id="admin-cmdk-strip">${chips}</div><div class="admin-cmdk-list" id="admin-cmdk-list">${renderAdminControlListHtml(query)}</div><div class="admin-cmdk-foot"><span>🔒 Khu vực dành riêng cho Admin chủ website · Bấm vào chủ đề bất kỳ để xuất bản ngay ra Trang chủ 3D</span><a class="btn outline small" href="/" target="_blank" rel="noopener noreferrer">Xem Trang chủ 3D ↗</a></div></div>`;
}

async function openAdminControlPanel() {
  if (!state.session?.isSiteOwner) return;
  if (!state.publicProfile) {
    try { await loadProfile(); } catch {}
  }
  ui.modal('🔒 Bảng điều khiển Quản trị · Spotlight 3D', renderAdminControlModalBody(''), true);
  setTimeout(() => document.querySelector('#admin-cmdk-input')?.focus(), 35);
}

let adminMapMode = 'global';
let adminMapRegion = 'VN-HCM';

function renderAdminMapSvg(regions, mode, selCode) {
  const list = Array.isArray(regions) && regions.length ? regions : [
    { code: 'VN-HN', name: 'Hà Nội · Miền Bắc', group: 'vn', x: 770, y: 212, vnX: 168, vnY: 96, count: 0, share: 0 },
    { code: 'VN-DN', name: 'Đà Nẵng · Miền Trung', group: 'vn', x: 778, y: 232, vnX: 206, vnY: 218, count: 0, share: 0 },
    { code: 'VN-HCM', name: 'TP. Hồ Chí Minh · Miền Nam', group: 'vn', x: 772, y: 254, vnX: 184, vnY: 344, count: 0, share: 0 }
  ];
  if (mode === 'vn') {
    const vnNodes = list.filter(r => r.group === 'vn');
    return `<svg class="admin-vis-map-svg vn" viewBox="0 0 380 430" role="img" aria-label="Bản đồ khách truy cập ẩn danh Việt Nam (Chỉ Admin)">
      <path class="admin-map-land" d="M 142 36 L 194 42 L 222 68 L 208 108 L 182 128 L 190 166 L 218 206 L 236 254 L 228 308 L 204 348 L 176 382 L 154 402 L 146 376 L 160 340 L 174 308 L 186 266 L 178 220 L 152 174 L 138 128 L 116 92 L 122 54 Z"/>
      <path class="admin-map-arc" fill="none" d="M 168 96 Q 220 156 206 218 T 184 344"/>
      ${vnNodes.map(r => `<g class="admin-map-node ${r.count > 0 ? 'live' : ''} ${r.code === selCode ? 'sel' : ''}" data-action="admin-map-region" data-code="${esc(r.code)}"><circle class="ring" cx="${r.vnX}" cy="${r.vnY}" r="16"/><circle class="dot" cx="${r.vnX}" cy="${r.vnY}" r="6.5"/><text x="${r.vnX + 14}" y="${r.vnY + 4}">${esc(r.name.split('·')[0].trim())} (${r.count})</text></g>`).join('')}
    </svg>`;
  }
  const hubX = 772, hubY = 236;
  const arcs = list.filter(r => r.count > 0 && r.code !== 'VN-HCM').map(r => {
    const mx = (r.x + hubX) / 2, my = Math.min(r.y, hubY) - Math.max(24, Math.abs(r.x - hubX) * 0.16);
    return `<path class="admin-map-arc" fill="none" d="M ${r.x} ${r.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${hubX} ${hubY}"/>`;
  }).join('');
  return `<svg class="admin-vis-map-svg" viewBox="0 0 1000 440" role="img" aria-label="Bản đồ khách truy cập ẩn danh Toàn cầu (Chỉ Admin)">
    <g class="admin-map-land">
      <path d="M 88 94 L 182 72 L 264 82 L 298 118 L 266 154 L 222 186 L 194 218 L 160 212 L 138 176 L 94 148 Z"/>
      <path d="M 226 244 L 274 248 L 316 292 L 296 352 L 258 408 L 236 392 L 226 322 L 208 276 Z"/>
      <path d="M 454 96 L 522 82 L 574 96 L 566 144 L 516 156 L 468 152 L 452 126 Z"/>
      <path d="M 456 176 L 538 174 L 584 216 L 574 292 L 534 364 L 498 358 L 478 286 L 444 234 Z"/>
      <path d="M 578 82 L 732 76 L 848 104 L 882 152 L 838 202 L 788 232 L 758 262 L 718 242 L 664 226 L 604 188 L 572 146 Z"/>
      <path d="M 744 276 L 798 284 L 828 302 L 774 304 Z"/>
      <path d="M 796 324 L 876 318 L 916 356 L 892 402 L 826 398 L 790 364 Z"/>
    </g>
    ${arcs}
    ${list.map(r => `<g class="admin-map-node ${r.count > 0 ? 'live' : ''} ${r.code === selCode ? 'sel' : ''}" data-action="admin-map-region" data-code="${esc(r.code)}">${r.count > 0 || r.code === selCode ? `<circle class="ring" cx="${r.x}" cy="${r.y}" r="13"/>` : ''}<circle class="dot" cx="${r.x}" cy="${r.y}" r="${r.count > 0 ? 5.8 : 4.2}"/><text x="${r.x}" y="${r.y - 10}" text-anchor="middle">${esc(r.code.replace('VN-', ''))}</text></g>`).join('')}
  </svg>`;
}

function renderAdminTrafficSvg(series) {
  const rows = Array.isArray(series) && series.length ? series : [{ label: 'Hôm nay', count: 0 }];
  const W = 520, H = 150, padL = 12, padR = 12, padT = 16, padB = 24;
  const maxVal = Math.max(4, ...rows.map(d => d.count));
  const stepX = (W - padL - padR) / Math.max(1, rows.length - 1);
  const pts = rows.map((d, i) => ({ ...d, x: padL + i * stepX, y: padT + (H - padT - padB) * (1 - d.count / maxVal), i }));
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L ${pts.at(-1).x.toFixed(1)} ${(H - padB).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(H - padB).toFixed(1)} Z`;
  return `<svg class="admin-vis-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ 14 ngày truy cập (Chỉ Admin)">
    <defs><linearGradient id="admAreaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--green,#65eadb)" stop-opacity=".38"/><stop offset="100%" stop-color="var(--green,#65eadb)" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#admAreaG)"/>
    <path d="${line}" fill="none" stroke="var(--green,#65eadb)" stroke-width="2.2" stroke-linecap="round"/>
    ${pts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" fill="var(--green,#65eadb)"/><title>${esc(p.label)}: ${p.count} lượt</title>${p.i % 2 === 0 || p.i === pts.length - 1 ? `<text x="${p.x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="var(--muted)" font-size="9.5">${esc(p.label)}</text>` : ''}`).join('')}
  </svg>`;
}

function adminVisitorAnalyticsPanel(data) {
  const t = data?.telemetry || {};
  const regions = Array.isArray(t.regions) ? t.regions : [];
  const selReg = regions.find(r => r.code === adminMapRegion) || regions[0] || { code: 'VN-HCM', name: 'TP. Hồ Chí Minh', count: 0, share: 0 };
  const recent = Array.isArray(t.recentVisits) ? t.recentVisits : [];
  const deskPct = Number(t.devices?.desktopPct ?? 100);
  const mobPct = Number(t.devices?.mobilePct ?? 0);
  return `<section class="panel admin-vis-panel" id="admin-visitor-analytics">
    <div class="panel-head" style="flex-wrap:wrap;gap:10px">
      <div>
        <h3>🔒 Giám sát Khách truy cập Ẩn danh &amp; Bản đồ Radar (Độc quyền Admin)</h3>
        <p class="small-text muted" style="margin:4px 0 0">Chỉ tài khoản chủ website mới xem được mục này · Ẩn hoàn toàn khỏi trang công khai · Không lưu IP gốc.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn ${adminMapMode === 'global' ? 'primary' : 'outline'} small" data-action="admin-map-mode" data-mode="global">🌐 Toàn cầu</button>
        <button type="button" class="btn ${adminMapMode === 'vn' ? 'primary' : 'outline'} small" data-action="admin-map-mode" data-mode="vn">🇻🇳 Việt Nam</button>
        <button type="button" class="btn outline small" data-action="admin-telemetry-refresh">↻ Làm mới số liệu</button>
      </div>
    </div>
    <div class="metric-grid" style="margin-top:12px">
      <article class="metric"><span class="metric-label">Đang xem trực tuyến</span><strong>${esc(t.activeNow ?? 1)}</strong><small>Cửa sổ 5 phút</small></article>
      <article class="metric"><span class="metric-label">Tổng lượt ẩn danh</span><strong>${Number(t.totalVisits ?? 0).toLocaleString('vi-VN')}</strong><small>Hôm nay +${Number(t.todayVisits ?? 0)}</small></article>
      <article class="metric"><span class="metric-label">7 ngày gần nhất</span><strong>${Number(t.last7DaysVisits ?? 0).toLocaleString('vi-VN')}</strong><small>Phiên duy nhất/ngày</small></article>
      <article class="metric"><span class="metric-label">Thiết bị truy cập</span><strong>${deskPct}% PC</strong><small>${mobPct}% Di động</small></article>
    </div>
    <div class="admin-vis-grid">
      <div class="admin-vis-box">
        <div class="admin-vis-map-stage">${renderAdminMapSvg(regions, adminMapMode, selReg.code)}</div>
        <div class="admin-vis-regbar">
          <span class="tag green">${esc(selReg.code)}</span>
          <b>${esc(selReg.name)}</b>
          <small class="muted">${selReg.count} lượt ẩn danh (${selReg.share}%)</small>
        </div>
        <div class="admin-vis-rpills">
          ${regions.slice(0, 6).map(r => `<button type="button" class="timer-preset ${r.code === selReg.code ? 'active' : ''}" data-action="admin-map-region" data-code="${esc(r.code)}">${esc(r.name.split('·')[0].trim())} (${r.count})</button>`).join('')}
        </div>
      </div>
      <div class="admin-vis-box">
        <h4 style="margin:0 0 8px;font-size:.9rem">Biểu đồ lưu lượng 14 ngày gần nhất</h4>
        ${renderAdminTrafficSvg(t.dailySeries)}
        <h4 style="margin:14px 0 8px;font-size:.9rem">Phiên truy cập ẩn danh gần đây (${recent.length})</h4>
        <div class="table-wrap" style="max-height:190px;overflow-y:auto">
          <table class="admin-table">
            <thead><tr><th>Mã phiên</th><th>Khu vực</th><th>Thiết bị</th><th>Trình duyệt</th><th>Nguồn</th></tr></thead>
            <tbody>
              ${recent.slice(0, 12).map(v => `<tr><td><code>${esc(v.sessionTag || 'anon')}</code></td><td>${esc(v.regionName || v.regionCode)}</td><td>${v.device === 'mobile' ? '📱 Mobile' : '💻 PC'}</td><td>${esc(v.browser || 'Web')}</td><td>${esc(v.referrer || 'Trực tiếp')}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Chưa có phiên ghi nhận mới.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>`;
}

function observatoryAdminPanel(data) {
  const list = Array.isArray(data?.changelog) ? data.changelog : [];
  const overrides = data?.projectStatusOverrides || {};
  const projects = state.publicProfile?.featuredProjects || [];
  const t = data?.telemetry || {};
  return `<div class="admin-studio-grid">
    <section class="panel">
      <h3>📜 Đăng Nhật ký cập nhật Website</h3>
      <p class="small-text muted">Hiển thị công khai tại mục Giám sát &amp; Nhật ký trên Trang chủ (${Number(t.totalVisits ?? 0).toLocaleString('vi-VN')} lượt truy cập ẩn danh · ${t.activeNow ?? 1} đang xem).</p>
      <form id="ext-admin-changelog">
        <div class="two-fields">
          <div class="field"><label for="admin-cl-ver">Phiên bản</label><input id="admin-cl-ver" name="version" type="text" required maxlength="24" placeholder="v3.8"></div>
          <div class="field"><label for="admin-cl-cat">Phân loại</label><select id="admin-cl-cat" name="category"><option value="feature">Tính năng mới</option><option value="3d">3D &amp; Giao diện</option><option value="security">Bảo mật</option><option value="infra">Hạ tầng</option></select></div>
        </div>
        <div class="field"><label for="admin-cl-title">Tiêu đề cập nhật</label><input id="admin-cl-title" name="title" type="text" required maxlength="140" placeholder="VD: Nâng cấp AI Lab & tối ưu tốc độ tải"></div>
        <div class="field"><label for="admin-cl-sum">Mô tả ngắn</label><textarea id="admin-cl-sum" name="summary" rows="2" required maxlength="600" placeholder="Tóm tắt những điểm thay đổi chính..."></textarea></div>
        <div class="field"><label for="admin-cl-hl">Điểm nổi bật (mỗi dòng 1 ý, tùy chọn)</label><textarea id="admin-cl-hl" name="highlights" rows="2" maxlength="800" placeholder="- Cải thiện tốc độ phản hồi&#10;- Bổ sung tính năng mới"></textarea></div>
        <p class="error-text" data-form-error role="alert"></p>
        <button class="btn primary" type="submit">Đăng nhật ký cập nhật</button>
      </form>
      ${list.length ? `<div style="margin-top:14px;display:grid;gap:8px;max-height:220px;overflow-y:auto">${list.slice(0, 6).map(item => `<div class="list-row"><div><b>${esc(item.version)} · ${esc(item.title)}</b><small>${esc(item.date)} · ${esc(item.category)}</small></div><button type="button" class="btn outline small right" data-action="admin-cl-delete" data-id="${esc(item.id)}">Xóa</button></div>`).join('')}</div>` : ''}
    </section>
    <section class="panel">
      <h3>🟢 Trạng thái Hoạt động các Dự án</h3>
      <p class="small-text muted">Cập nhật trực tiếp trạng thái từng dự án hiển thị tại Trung tâm Giám sát trên Trang chủ 3D.</p>
      <div style="display:grid;gap:10px;margin-top:10px">
        ${projects.map(pr => {
          const cur = overrides[pr.title] || (String(pr.url || '').startsWith('/') ? 'operational' : 'demo');
          return `<div class="list-row" style="gap:10px"><div style="min-width:0;flex:1"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(pr.title)}</b><small>${esc(pr.category || 'Dự án')}</small></div><select data-admin-project-status="${esc(pr.title)}" aria-label="Trạng thái ${esc(pr.title)}" style="max-width:170px"><option value="operational" ${cur === 'operational' ? 'selected' : ''}>🟢 Hoạt động ổn định</option><option value="demo" ${cur === 'demo' ? 'selected' : ''}>🔵 Sẵn sàng chạy thử</option><option value="beta" ${cur === 'beta' ? 'selected' : ''}>🟣 Bản thử nghiệm</option><option value="maintenance" ${cur === 'maintenance' ? 'selected' : ''}>🟡 Đang nâng cấp</option></select></div>`;
        }).join('') || '<p class="small-text muted">Chưa có dự án nào trong hồ sơ.</p>'}
      </div>
      <div style="margin-top:14px"><a class="btn outline small" href="/#he-sinh-thai" target="_blank" rel="noopener noreferrer">Xem Trung tâm Giám sát trên Trang chủ ↗</a></div>
    </section>
  </div>`;
}

export function adminView() {
  if (!state.session.isSiteOwner) return empty('Khu vực quản trị', 'Chỉ chủ website được mở trang này.', 'lock');
  const data = state.admin;
  if (!data) return '<div class="page-content">' + heading('Quản trị Tú Space', 'Tải thông tin hệ thống để bắt đầu.') + '<button class="btn primary" data-action="admin-refresh">Tải thông tin</button></div>';
  const c = data.counts,
    d = data.deployment;
  return `<div class="page-content">${heading('Quản trị', 'Quản lý trang chủ, giao diện, lịch hẹn và tài khoản.', '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary small" type="button" data-action="admin-control-panel">✦ Bảng điều khiển 3D</button><button class="btn outline small" data-action="admin-refresh">' + icon('refresh') + 'Làm mới</button></div>')}<div class="metric-grid">${[['Thành viên', c.accounts], ['Tin chat', c.loungePosts ?? 0], ['Lưu bút', c.guestbookEntries ?? 0], ['Lượt truy cập', data.telemetry?.totalVisits ?? c.pendingBookings ?? 0]].map(([name, count]) => `<article class="metric"><span class="metric-label">${name}</span><strong>${count}</strong></article>`).join('')}</div><div class="admin-checks"><article><b>Môi trường ${esc(d.environment)}</b><p>${d.httpsRequired ? 'Chế độ Production HTTPS.' : 'Chạy cục bộ Development.'}</p></article><article><b>Dữ liệu &amp; Realtime</b><p>SQLite WAL · Đồng bộ SSE</p></article><article><b>Gemini (${esc(d.aiModel || state.session?.aiModel || 'gemini-2.5-flash')})</b><p>${d.geminiConfigured ? 'Đã kết nối · <a href="#settings" style="color:var(--green);text-decoration:underline">Đổi model</a>' : 'Chưa lưu khóa · <a href="#settings" style="color:var(--green);text-decoration:underline">Kết nối</a>'}</p></article></div><div class="view-toolbar" style="flex-wrap:wrap"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn outline small" type="button" data-action="admin-control-panel">✦ Mở Spotlight 3D</button><a class="btn primary small" href="#profile">${icon('edit')}Sửa Hồ sơ &amp; CV</a><a class="btn outline small" href="#connect">${icon('calendar')}Lịch hẹn &amp; Lưu bút</a><a class="btn outline small" href="#lounge">${icon('chat')}Phòng chat</a><a class="btn outline small" href="/#he-sinh-thai" target="_blank" rel="noopener noreferrer">Giám sát ↗</a><a class="btn outline small" href="/" target="_blank" rel="noopener noreferrer">Trang chủ ↗</a><a class="btn outline small" href="cv.html" target="_blank" rel="noopener noreferrer">CV ↗</a></div><a class="btn outline small" href="#settings">${icon('settings')}Cài đặt</a></div>${quickHomeEditorPanel()}${adminVisitorAnalyticsPanel(data)}${seasonAdminPanel()}${observatoryAdminPanel(data)}${socialLinksAdminPanel()}${websiteSettingsPanel(data.settings)}<section class="panel"><h3>Tài khoản (${data.accounts.length})</h3><div class="table-wrap"><table class="admin-table"><thead><tr><th>Tên</th><th>Tài khoản</th><th>Ngày tạo</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${data.accounts.map(u => `<tr><td>${esc(u.name)}${u.isSiteOwner ? ' <span class="tag green">Admin</span>' : ''}</td><td>${esc(u.userName || u.email)}</td><td>${date(u.createdAt)}</td><td><span class="tag ${u.disabled ? 'red' : 'green'}">${u.disabled ? 'Đã khóa' : 'Hoạt động'}</span></td><td>${u.isSiteOwner ? '' : `<button class="btn ${u.disabled ? 'outline' : 'danger'} small" data-action="admin-toggle" data-id="${u.id}" data-disabled="${u.disabled ? 'false' : 'true'}">${u.disabled ? 'Mở' : 'Khóa'}</button>`}</td></tr>`).join('')}</tbody></table></div></section></div>`;
}
export const extraViews = {
  music: musicView,
  chatbot: chatbotView,
  profile: profileView,
  admin: adminView
};
document.addEventListener('click', async e => {
  const button = e.target.closest('[data-action]');
  if (!button) return;
  try {
    if (button.dataset.action === 'admin-control-panel') {
      if (!state.session?.isSiteOwner) return;
      await openAdminControlPanel();
    }
    if (button.dataset.action === 'admin-cmdk-world') {
      if (!state.session?.isSiteOwner) return;
      const ev = button.dataset.ev || 'default';
      const sea = button.dataset.sea || '';
      const curSea = sea || state.publicProfile?.defaultSeason || 'dong';
      const autoSeason = sea ? false : (state.publicProfile?.autoSeason !== false);
      const savedProfile = await api('admin/season', 'PUT', {
        eventTheme: ev,
        defaultSeason: curSea,
        autoSeason
      });
      state.publicProfile = savedProfile;
      const curQuery = document.querySelector('#admin-cmdk-input')?.value || '';
      const rootEl = document.querySelector('#admin-cmdk-root');
      if (rootEl) {
        rootEl.outerHTML = renderAdminControlModalBody(curQuery);
        document.querySelector('#admin-cmdk-input')?.focus();
      }
      if (state.route === 'admin') ui.render();
      toast('Đã áp dụng giao diện 3D mới cho toàn bộ Trang chủ & CV!');
    }
    if (button.dataset.action === 'admin-map-mode') {
      if (!state.session?.isSiteOwner) return;
      adminMapMode = button.dataset.mode === 'vn' ? 'vn' : 'global';
      if (adminMapMode === 'vn' && !adminMapRegion.startsWith('VN')) adminMapRegion = 'VN-HCM';
      ui.render();
    }
    if (button.dataset.action === 'admin-map-region') {
      if (!state.session?.isSiteOwner) return;
      adminMapRegion = button.dataset.code || 'VN-HCM';
      ui.render();
    }
    if (button.dataset.action === 'admin-telemetry-refresh') {
      if (!state.session?.isSiteOwner) return;
      const res = await api('admin/telemetry');
      if (state.admin && res?.telemetry) state.admin.telemetry = res.telemetry;
      ui.render();
      toast('Đã làm mới thống kê & bản đồ khách truy cập ẩn danh!');
    }
    if (button.dataset.action === 'admin-cl-delete') {
      if (!state.session?.isSiteOwner) return;
      await api('admin/changelog/' + encodeURIComponent(button.dataset.id), 'DELETE');
      await loadAdmin();
      ui.render();
      toast('Đã xóa mục nhật ký cập nhật.');
    }
    if (button.dataset.action === 'admin-refresh') {
      await loadAdmin();
      ui.render();
      toast('Đã tải thông tin quản trị.');
    }
    if (button.dataset.action === 'admin-toggle') ui.modal(button.dataset.disabled === 'true' ? 'Khóa tài khoản này?' : 'Mở lại tài khoản?', `<p class="modal-body-text">Thay đổi quyền đăng nhập của tài khoản được chọn.</p><div class="modal-footer"><button class="btn outline" data-action="close-modal">Hủy</button><button class="btn primary" data-action="admin-toggle-confirm" data-id="${button.dataset.id}" data-disabled="${button.dataset.disabled}">Xác nhận</button></div>`);
    if (button.dataset.action === 'admin-toggle-confirm') {
      await api('admin/accounts/' + button.dataset.id, 'PATCH', {
        disabled: button.dataset.disabled === 'true'
      });
      await loadAdmin();
      ui.closeModal();
      ui.render();
      toast('Đã cập nhật tài khoản.');
    }
  } catch (error) {
    toast(error.message, true);
  }
});
document.addEventListener('click', async e => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  try {
    const a = target.dataset.action,
      id = target.dataset.id;
    if (a === 'avatar-reset-crop') {
      avatarDraft.zoom = 1.12;
      avatarDraft.panX = 0;
      avatarDraft.panY = avatarDraft.bitmap && avatarDraft.bitmap.height > avatarDraft.bitmap.width * 1.08 ? 0.18 : 0;
      document.querySelectorAll('[data-avatar-zoom]').forEach(s => { s.value = String(avatarDraft.zoom); });
      renderAvatarCanvas();
    }
    if (a === 'avatar-clear') {
      if (avatarDraft.bitmap?.close) avatarDraft.bitmap.close();
      avatarDraft.bitmap = null;
      avatarDraft.dataUrl = '';
      avatarDraft.cleared = true;
      if (state.route === 'admin') {
        const base = state.publicProfile || await (await fetch('/api/public/profile')).json();
        state.publicProfile = await api('profile', 'PUT', { ...base, photo: '' });
        avatarDraft.cleared = false;
        ui.render();
        toast('Đã gỡ ảnh đại diện khỏi Trang chủ & CV.');
      } else {
        document.querySelectorAll('[data-avatar-preview-img]').forEach(img => { img.removeAttribute('src'); img.hidden = true; });
        document.querySelectorAll('[data-avatar-placeholder]').forEach(el => { el.hidden = false; });
        document.querySelectorAll('[data-avatar-crop-controls]').forEach(el => { el.hidden = true; });
        toast('Đã gỡ ảnh xem trước. Nhấn Lưu để áp dụng.');
      }
    }
    if (a === 'ai-discover-models') {
      target.disabled = true;
      try {
        const res = await api('ai/models');
        state.aiModels = res.models || DEFAULT_AI_MODELS;
        ui.render();
        toast(res.live ? `Đã cập nhật trực tiếp ${state.aiModels.length} model Gemini từ Google!` : 'Đã nạp danh sách model gợi ý. Hãy lưu khóa Gemini để dò trực tiếp từ Google.');
      } finally { target.disabled = false; }
    }
    if (a === 'gemini-disconnect') {
      ui.modal('Ngắt kết nối Gemini?', `<p class="modal-body-text">Tài khoản của bạn sẽ ngừng dùng khóa Gemini đã lưu. Lịch sử trò chuyện được giữ lại.</p><div class="modal-footer"><button class="btn outline" data-action="close-modal">Hủy</button><button class="btn danger" data-action="gemini-disconnect-confirm">Ngắt kết nối</button></div>`);
    }
    if (a === 'gemini-disconnect-confirm') {
      await api('gemini-key', 'DELETE');
      state.session = await api('session');
      ui.closeModal();
      ui.render();
      toast('Đã ngắt kết nối Gemini.');
    }
    if (a === 'music-direct-stream') {
      const url = target.dataset.url, title = target.dataset.title || 'Nhạc trực tiếp';
      const embed = musicEmbed(url);
      openMusicDock(title, embed);
      toast('Đang phát trực tiếp: ' + title);
    }
    if (a === 'music-preset') {
      const url = target.dataset.url, title = target.dataset.title;
      let existing = state.data.records.find(r => r.kind === 'music' && r.body === url);
      if (!existing) {
        existing = await mutate('records', 'POST', { kind: 'music', title, body: url, status: 'todo', tags: 'Audio' });
      }
      ui.render();
      playMusic(existing.id);
      toast('Đang phát: ' + title);
    }
    if (a === 'music-add' || a === 'music-edit') musicForm(id);
    if (a === 'music-play') playMusic(id);
    if (a === 'music-min') {
      document.querySelector('#music-dock')?.classList.toggle('minimized');
    }
    if (a === 'music-close') {
      if (activeLocalAudioBlobUrl) {
        try { URL.revokeObjectURL(activeLocalAudioBlobUrl); } catch {}
        activeLocalAudioBlobUrl = '';
      }
      const dock = document.querySelector('#music-dock');
      if (dock) { dock.innerHTML = ''; dock.classList.remove('minimized', 'audio-mode'); }
      document.body.classList.remove('music-playing');
    }
    if (a === 'chat-history') {
      ui.modal('Lịch sử trợ lý', chatRows().map(r => `<button class="search-result" data-action="chat-open" data-id="${r.id}">${icon('inbox')}<span>${esc(r.title)}</span></button>`).join('') || empty('Chưa có cuộc trò chuyện', 'Gửi câu hỏi đầu tiên để bắt đầu.', 'inbox'));
    }
    if (a === 'chat-new') {
      state.aiChatId = null;
      state.chatDraft = '';
      ui.render();
    }
    if (a === 'chat-open') {
      ui.closeModal();
      state.aiChatId = id;
      state.chatMode = chatData().mode;
      state.chatDraft = '';
      ui.render();
    }
    if (a === 'chat-persona') {
      state.chatPersona = target.dataset.persona || 'default';
      ui.render();
    }
    if (a === 'chat-speak') {
      const msg = chatData().messages[Number(target.dataset.index)];
      if (msg?.content && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const plain = msg.content.replace(/```[\s\S]*?```/g, ' đoạn mã lệnh ').replace(/[*#`_>-]/g, ' ');
        const utt = new SpeechSynthesisUtterance(plain.slice(0, 1000));
        utt.lang = 'vi-VN';
        utt.rate = 1.04;
        window.speechSynthesis.speak(utt);
        toast('Đang đọc phản hồi bằng giọng nói AI…');
      }
    }
    if (a === 'chat-copy') {
      const msg = chatData().messages[Number(target.dataset.index)];
      if (msg?.content && navigator.clipboard) {
        await navigator.clipboard.writeText(msg.content);
        toast('Đã sao chép câu trả lời vào bộ nhớ tạm.');
      }
    }
    if (a === 'chat-retry') {
      const record = currentChat();
      const d = chatData(record);
      if (d.messages.length >= 2 && d.messages.at(-2)?.role === 'user') {
        const lastUserPrompt = d.messages.at(-2).content;
        d.messages.splice(-2, 2);
        if (record) {
          await mutate('records/' + record.id, 'PATCH', {
            kind: 'chat',
            title: record.title,
            body: JSON.stringify(d),
            status: 'todo',
            tags: d.mode || 'gemini'
          });
        }
        await sendChat(lastUserPrompt);
      }
    }
    if (a === 'chat-prompt') {
      state.chatMode = target.dataset.mode || defaultChatMode();
      await sendChat(target.dataset.prompt);
    }
    if (a === 'chat-save-note') {
      const msg = chatData().messages[Number(target.dataset.index)];
      if (!msg) return;
      await mutate('records', 'POST', {
        kind: 'note',
        title: (currentChat()?.title || 'Ghi chú từ Trợ lý').slice(0, 120),
        body: msg.content,
        status: 'todo',
        tags: 'AI'
      });
      toast('Đã lưu câu trả lời vào Ghi chú.');
    }
    if (a === 'ext-delete') {
      ui.modal('Xóa mục này?', `<p class="modal-body-text">Mục này sẽ được xóa khỏi tài khoản của bạn.</p><div class="modal-footer"><button class="btn outline" data-action="close-modal">Hủy</button><button class="btn danger" data-action="ext-delete-confirm" data-id="${id}">Xác nhận xóa</button></div>`);
    }
    if (a === 'ext-delete-confirm') {
      await mutate('records/' + id, 'DELETE');
      if (state.aiChatId === id) state.aiChatId = null;
      ui.closeModal();
      ui.render();
      toast('Đã xóa mục.');
    }
  } catch (error) {
    toast(error.message, true);
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'ext-chat-input') state.chatDraft = e.target.value;
  if (e.target.id === 'admin-cmdk-input' && state.session?.isSiteOwner) {
    const listBox = document.querySelector('#admin-cmdk-list');
    if (listBox) listBox.innerHTML = renderAdminControlListHtml(e.target.value || '');
  }
  if (e.target.matches?.('[data-avatar-zoom]')) {
    avatarDraft.zoom = Number(e.target.value) || 1.12;
    renderAvatarCanvas();
  }
});
document.addEventListener('pointerdown', e => {
  const box = e.target.closest?.('[data-avatar-drag-box]');
  if (!box || !avatarDraft.bitmap) return;
  avatarDraft.dragging = true;
  avatarDraft.startX = e.clientX;
  avatarDraft.startY = e.clientY;
  avatarDraft.basePanX = avatarDraft.panX;
  avatarDraft.basePanY = avatarDraft.panY;
  box.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove', e => {
  if (!avatarDraft.dragging || !avatarDraft.bitmap) return;
  const dx = (e.clientX - avatarDraft.startX) / 95;
  const dy = (e.clientY - avatarDraft.startY) / 95;
  avatarDraft.panX = Math.max(-1, Math.min(1, avatarDraft.basePanX + dx));
  avatarDraft.panY = Math.max(-1, Math.min(1, avatarDraft.basePanY + dy));
  renderAvatarCanvas();
});
document.addEventListener('pointerup', () => { avatarDraft.dragging = false; });
document.addEventListener('pointercancel', () => { avatarDraft.dragging = false; });
document.addEventListener('dragover', e => {
  const drop = e.target.closest?.('[data-avatar-drop]');
  if (!drop) return;
  e.preventDefault();
  drop.classList.add('dragover');
});
document.addEventListener('dragleave', e => {
  e.target.closest?.('[data-avatar-drop]')?.classList.remove('dragover');
});
document.addEventListener('drop', async e => {
  const drop = e.target.closest?.('[data-avatar-drop]');
  if (!drop) return;
  e.preventDefault();
  drop.classList.remove('dragover');
  const file = e.dataTransfer?.files?.[0];
  if (file) {
    try { await stageAvatarFile(file); toast('Đã nạp ảnh! Kéo ảnh để căn khung rồi bấm Lưu.'); }
    catch (err) { toast(err.message, true); }
  }
});
document.addEventListener('paste', async e => {
  if (!state.session?.isSiteOwner || !['admin', 'profile'].includes(state.route)) return;
  if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
  const item = [...(e.clipboardData?.items || [])].find(x => x.type.startsWith('image/'));
  const file = item?.getAsFile?.();
  if (file) {
    e.preventDefault();
    try { await stageAvatarFile(file); toast('Đã dán ảnh từ bộ nhớ tạm! Kéo để căn khung rồi bấm Lưu.'); }
    catch (err) { toast(err.message, true); }
  }
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'ext-chat-input' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    document.querySelector('#ext-chat')?.requestSubmit();
  }
});
document.addEventListener('change', async e => {
  if (e.target.id === 'music-local-file') {
    const file = e.target.files?.[0];
    if (file) {
      if (activeLocalAudioBlobUrl) {
        try { URL.revokeObjectURL(activeLocalAudioBlobUrl); } catch {}
      }
      activeLocalAudioBlobUrl = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '') || 'Tệp nhạc từ máy';
      openMusicDock(cleanName, { kind: 'audio', provider: 'Máy của bạn', src: activeLocalAudioBlobUrl, original: '' }, true);
      toast('Đang phát tệp nhạc: ' + cleanName);
      e.target.value = '';
    }
    return;
  }
  if (e.target.matches?.('[data-avatar-input]')) {
    const file = e.target.files?.[0];
    if (file) {
      try { await stageAvatarFile(file); }
      catch (err) { toast(err.message, true); }
    }
  }
  if (e.target.name === 'defaultSeason' && e.target.closest('#ext-admin-season')) {
    e.target.closest('#ext-admin-season').querySelectorAll('.season-admin-card').forEach(el => el.classList.toggle('active', el.contains(e.target)));
  }
  if (e.target.name === 'eventTheme' && e.target.closest('#ext-admin-season')) {
    const formEl = e.target.closest('#ext-admin-season');
    formEl.querySelectorAll('.event-admin-card').forEach(el => el.classList.toggle('active', el.contains(e.target)));
    const prevLink = formEl.querySelector('[data-admin-preview-theme]');
    const deckLink = formEl.querySelector('[data-admin-preview-deck]');
    const encTheme = encodeURIComponent(e.target.value || 'default');
    if (prevLink) prevLink.href = '/?previewTheme=' + encTheme;
    if (deckLink) deckLink.href = '/?previewTheme=' + encTheme + '#bo-bai';
  }
  if (e.target.matches?.('[data-admin-project-status]') && state.session?.isSiteOwner) {
    const title = e.target.dataset.adminProjectStatus;
    const status = e.target.value;
    try {
      await api('admin/project-status', 'PUT', { title, status });
      if (state.admin) {
        state.admin.projectStatusOverrides ??= {};
        state.admin.projectStatusOverrides[title] = status;
      }
      toast('Đã cập nhật trạng thái dự án trên Trang chủ!');
    } catch (err) {
      toast(err.message, true);
    }
    return;
  }
  if (e.target.id === 'ext-chat-mode') {
    state.chatMode = e.target.value;
    state.aiChatId = null;
    state.chatDraft = '';
    ui.render();
  }
});
document.addEventListener('submit', async e => {
  const f = e.target;
  if (!f.id?.startsWith('ext-')) return;
  e.preventDefault();
  const data = Object.fromEntries(new FormData(f)),
    button = f.querySelector('[type="submit"]'),
    error = f.querySelector('[data-form-error]');
  if (button) button.disabled = true;
  if (error) error.textContent = '';
  try {
    if (f.id === 'ext-admin-changelog') {
      await api('admin/changelog', 'POST', {
        version: data.version,
        category: data.category,
        title: data.title,
        summary: data.summary,
        highlights: data.highlights || ''
      });
      f.reset();
      await loadAdmin();
      ui.render();
      toast('Đã đăng nhật ký cập nhật lên Trang chủ!');
    }
    if (f.id === 'ext-admin-season') {
      const savedProfile = await api('admin/season', 'PUT', {
        defaultSeason: data.defaultSeason || 'dong',
        autoSeason: f.elements.autoSeason.checked,
        eventTheme: data.eventTheme || 'default'
      });
      state.publicProfile = savedProfile;
      ui.render();
      toast('Đã cập nhật giao diện sự kiện & bốn mùa cho trang chủ 3D!');
    }
    if (f.id === 'ext-site-settings') {
      data.registrationOpen=f.elements.registrationOpen.checked;
      const saved=await api('admin/settings','PUT',data);
      state.session.settings=applySiteSettings(saved);
      if(state.admin)state.admin.settings=saved;
      ui.render();toast('Đã lưu cài đặt website. Trang chủ cập nhật khi tải lại.');
    }
    if (f.id === 'ext-music-quick') {
      const rawUrl = String(data.url || '').trim();
      const normUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : 'https://' + rawUrl;
      const embed = musicEmbed(normUrl);
      if (!embed) throw new Error('Liên kết chưa đúng định dạng URL. Hãy dán link Spotify, YouTube, SoundCloud hoặc .mp3.');
      const title = String(data.title || '').trim() || guessMusicTitle(normUrl, embed);
      const mode = e.submitter?.dataset?.submitMode || 'play';
      if (mode === 'save') {
        const saved = await mutate('records', 'POST', {
          kind: 'music',
          title,
          body: normUrl,
          status: 'todo',
          tags: embed.provider
        });
        f.reset();
        ui.render();
        playMusic(saved.id);
        toast('Đã lưu & phát: ' + title);
      } else {
        openMusicDock(title, embed);
        f.reset();
        toast('Đang phát trực tiếp: ' + title);
      }
    }
    if (f.id === 'ext-music') {
      const rawUrl = String(data.url || '').trim();
      const normUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : 'https://' + rawUrl;
      const embed = musicEmbed(normUrl);
      if (!embed) throw new Error('Hãy nhập một liên kết HTTPS hợp lệ.');
      await mutate('records' + (f.dataset.id ? '/' + f.dataset.id : ''), f.dataset.id ? 'PATCH' : 'POST', {
        kind: 'music',
        title: String(data.title || '').trim() || guessMusicTitle(normUrl, embed),
        body: normUrl,
        status: 'todo',
        tags: embed.provider
      });
      ui.closeModal();
      ui.render();
      toast('Đã lưu vào thư viện nhạc.');
    }
    if (f.id === 'ext-chat') await sendChat(data.prompt);
    if (f.id === 'ext-admin-avatar') {
      const fileInput = document.querySelector('#admin-avatar-file')?.files?.[0];
      const nextPhoto = avatarDraft.cleared ? '' : (avatarDraft.dataUrl || (fileInput ? await resizePhoto(fileInput) : state.publicProfile?.photo || ''));
      if (!nextPhoto && !avatarDraft.cleared) throw new Error('Hãy chọn, kéo-thả hoặc dán một bức ảnh trước khi lưu.');
      const base = state.publicProfile || await (await fetch('/api/public/profile')).json();
      state.publicProfile = await api('profile', 'PUT', { ...base, photo: nextPhoto });
      if (state.session) state.session.ownerPhoto = state.publicProfile.photo || '';
      if (avatarDraft.bitmap?.close) avatarDraft.bitmap.close();
      avatarDraft.bitmap = null;
      avatarDraft.dataUrl = '';
      avatarDraft.cleared = false;
      ui.render();
      toast('Đã cập nhật ảnh đại diện trên Trang chủ 3D & CV!');
    }
    if (f.id === 'ext-admin-quick-profile') {
      const base = state.publicProfile || await (await fetch('/api/public/profile')).json();
      const merged = {
        ...base,
        name: String(data.name || '').trim(),
        headline: String(data.headline || '').trim(),
        location: String(data.location || '').trim(),
        languages: String(data.languages || '').trim(),
        roles: String(data.roles || '').trim(),
        bio: String(data.bio || '').trim()
      };
      state.publicProfile = await api('profile', 'PUT', merged);
      ui.render();
      toast('Đã lưu nội dung giới thiệu Trang chủ & CV!');
    }
    if (f.id === 'ext-admin-socials') {
      const base = state.publicProfile || await (await fetch('/api/public/profile')).json();
      const merged = {
        ...base,
        tikTok: normSocialUrl(data.tikTok, 'https://www.tiktok.com/'),
        instagram: normSocialUrl(data.instagram, 'https://www.instagram.com/'),
        facebook: normSocialUrl(data.facebook, 'https://www.facebook.com/'),
        github: normSocialUrl(data.github, 'https://github.com/'),
        linkedIn: normSocialUrl(data.linkedIn, ''),
        email: String(data.email || '').trim()
      };
      state.publicProfile = await api('profile', 'PUT', merged);
      ui.render();
      toast('Đã cập nhật liên kết Logo Mạng xã hội cho Trang chủ & CV!');
    }
    if (f.id === 'ext-profile') {
      data.tikTok = normSocialUrl(data.tikTok, 'https://www.tiktok.com/');
      data.instagram = normSocialUrl(data.instagram, 'https://www.instagram.com/');
      data.facebook = normSocialUrl(data.facebook, 'https://www.facebook.com/');
      data.github = normSocialUrl(data.github, 'https://github.com/');
      data.linkedIn = normSocialUrl(data.linkedIn, '');
      collectAdvancedProfile(f, data);
      const photo = document.querySelector('#ext-profile-photo')?.files?.[0];
      data.photo = avatarDraft.cleared ? '' : (avatarDraft.dataUrl || (photo ? await resizePhoto(photo) : state.publicProfile?.photo || ''));
      state.publicProfile = await api('profile', 'PUT', data);
      if (state.session) state.session.ownerPhoto = state.publicProfile.photo || '';
      if (avatarDraft.bitmap?.close) avatarDraft.bitmap.close();
      avatarDraft.bitmap = null;
      avatarDraft.dataUrl = '';
      avatarDraft.cleared = false;
      toast('Đã cập nhật trang cá nhân, CV và liên kết mạng xã hội!');
      ui.render();
    }
    if (f.id === 'ext-ai-model') {
      const res = await api('ai/model', 'PUT', { model: data.model });
      state.session = await api('session');
      if (state.admin?.deployment) state.admin.deployment.aiModel = res.model;
      toast('Đã chuyển sang Model AI: ' + res.model);
      ui.render();
    }
    if (f.id === 'ext-gemini') {
      await api('gemini-key', 'POST', {
        key: data.key
      });
      state.session = await api('session');
      toast('Đã lưu khóa Gemini ở máy chủ.');
      ui.render();
    }
  } catch (err) {
    if (error) error.textContent = err.message;else toast(err.message, true);
  } finally {
    if (button) button.disabled = false;
  }
});
async function resizePhoto(file) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error('Chọn ảnh JPG/PNG/WebP nhỏ hơn 10 MB.');
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const size = Math.min(image.width, image.height);
  canvas.getContext('2d').drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 512, 512);
  image.close();
  return canvas.toDataURL('image/webp', .86);
}
