// Floating 3D AI Copilot + Direct 2-Way Chat + Tú Drop Receiver + Live Guestbook — Zero page-load network calls.
const STORAGE_KEY = 'tuspace-public-ai-thread-v1';
const VISITOR_KEY = 'tuspace-direct-visitor-v1';

function escHtml(val) {
  return String(val ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function formatRichMd(raw) {
  const blocks = [];
  let text = String(raw || '').replace(/\r\n/g, '\n');
  text = text.replace(/```([a-zA-Z0-9_+#.-]*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const idx = blocks.length;
    const cleanCode = code.replace(/\n$/, '');
    blocks.push(`<pre class="pai-code"><div class="pai-code-head"><span>${escHtml(lang || 'code')}</span><button type="button" class="pai-code-copy" data-pai-copy-code>Chép code</button></div><code>${escHtml(cleanCode)}</code></pre>`);
    return `\u0000CODE${idx}\u0000`;
  });
  const lines = text.split('\n');
  const out = [];
  let listOpen = false;
  const safeLinkHtml = (label, rawUrl) => {
    const cleanUrl = String(rawUrl || '').trim();
    if (!/^(https?:\/\/|\/(?!\/))/i.test(cleanUrl) || /[\s"'<>]/.test(cleanUrl)) return escHtml(label);
    const isExt = /^https?:\/\//i.test(cleanUrl);
    return `<a class="pai-link" href="${escHtml(cleanUrl)}"${isExt ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escHtml(label)} ↗</a>`;
  };
  const inline = s => {
    const links = [];
    let work = String(s || '').replace(/\[([^\]\n]{1,120})\]\(([^)\s]+)\)/g, (_, lbl, href) => {
      const idx = links.length;
      links.push(safeLinkHtml(lbl, href));
      return `\u0000LNK${idx}\u0000`;
    });
    work = work.replace(/(^|[\s(])(https?:\/\/[^\s)<>"']{6,240})/g, (_, pre, href) => {
      const trimmed = href.replace(/[.,;:!?]+$/, '');
      const trail = href.slice(trimmed.length);
      const idx = links.length;
      const shortLbl = trimmed.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
      links.push(safeLinkHtml(shortLbl.length > 42 ? shortLbl.slice(0, 39) + '…' : shortLbl, trimmed));
      return `${pre}\u0000LNK${idx}\u0000${trail}`;
    });
    return escHtml(work)
      .replace(/`([^`\n]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
      .replace(/\u0000LNK(\d+)\u0000/g, (_, i) => links[Number(i)] || '');
  };

  for (const line of lines) {
    const codeMatch = line.trim().match(/^\u0000CODE(\d+)\u0000$/);
    if (codeMatch) {
      if (listOpen) { out.push('</ul>'); listOpen = false; }
      out.push(blocks[Number(codeMatch[1])]);
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed) {
      if (listOpen) { out.push('</ul>'); listOpen = false; }
      continue;
    }
    if (/^---+$/.test(trimmed)) {
      if (listOpen) { out.push('</ul>'); listOpen = false; }
      continue;
    }
    if (/^#{1,6}\s+/.test(trimmed)) {
      if (listOpen) { out.push('</ul>'); listOpen = false; }
      out.push(`<strong class="pai-heading">${inline(trimmed.replace(/^#{1,6}\s+/, ''))}</strong>`);
      continue;
    }
    if (/^[-*•]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      if (!listOpen) { out.push('<ul class="pai-list">'); listOpen = true; }
      out.push(`<li>${inline(trimmed.replace(/^([-*•]|\d+\.)\s+/, ''))}</li>`);
      continue;
    }
    if (listOpen) { out.push('</ul>'); listOpen = false; }
    out.push(`<p>${inline(trimmed).replace(/\u0000CODE(\d+)\u0000/g, (_, i) => blocks[Number(i)])}</p>`);
  }
  if (listOpen) out.push('</ul>');
  return out.join('') || `<p>${escHtml(raw)}</p>`;
}

const PERSONAS = [
  ['default', 'Đa năng'],
  ['twin', 'Bản sao Tú'],
  ['code', 'Code & AI'],
  ['write', 'Soạn thảo'],
  ['translate', 'Dịch thuật']
];

const QUICK_PROMPTS = [
  'Giới thiệu các dự án tiêu biểu của Đỗ Quốc Tú',
  'Viết thuật toán hoặc gỡ lỗi code giúp mình',
  'Dịch thuật & soạn email chuyên nghiệp',
  'Giải đáp kiến thức, toán học hoặc kế hoạch học tập'
];

const TWIN_PROMPTS = [
  '[VI] Giới thiệu nhanh 30 giây về Đỗ Quốc Tú cho nhà tuyển dụng',
  '[VI] Giải thích kiến trúc BrainTumor AI 3D U-Net & Mean Dice 0.8937',
  '[VI] Điểm mạnh nổi bật của Tú ở vị trí Full-Stack / AI / Web3?',
  '[EN] Introduce Do Quoc Tu & top engineering projects (English)',
  '[EN] Why should a tech recruiter hire Tu? Strengths & real impact'
];

export function initPublicAiWidget() {
  if (typeof document === 'undefined' || !document.body || document.body.classList.contains('workspace')) return;
  if (document.getElementById('tuspace-ai-fab')) return;

  let csrfToken = '';
  let directCsrf = '';
  let hubCsrf = '';
  let busy = false;
  let activeTab = 'ai'; // 'ai' | 'direct' | 'drop' | 'guestbook'
  let persona = 'default';
  let messages = [];
  let directMessages = [];
  let directEnabled = true;
  let directPollTimer = 0;
  let guestbookEntries = [];
  let dropClaimed = null;
  let dropNeedPass = false;
  let dropNotice = '';
  let guestMood = '✨';
  let visitorProfile = { name: '', email: '' };

  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) messages = saved.slice(-14);
    const savedVis = JSON.parse(localStorage.getItem(VISITOR_KEY) || '{}');
    if (savedVis?.name) visitorProfile = { name: String(savedVis.name), email: String(savedVis.email || '') };
  } catch {}

  const saveThread = () => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-14))); } catch {}
  };

  const host = document.createElement('aside');
  host.className = 'pai-root';
  host.setAttribute('aria-label', 'Tiện ích nhanh Tú Space');
  host.innerHTML = `
    <button type="button" id="tuspace-ai-fab" class="pai-fab" aria-expanded="false" aria-controls="tuspace-ai-drawer">
      <span class="pai-fab-orb" aria-hidden="true">✦</span>
      <span class="pai-fab-label">Tú Space AI</span>
      <i class="pai-fab-dot" aria-hidden="true"></i>
    </button>
    <div id="tuspace-ai-drawer" class="pai-drawer" hidden role="dialog" aria-label="Trung tâm tiện ích nhanh Tú Space">
      <header class="pai-head">
        <div class="pai-brand">
          <span class="pai-brand-orb" aria-hidden="true">✦</span>
          <div>
            <strong>Tú Space Hub</strong>
            <small data-pai-sub><i aria-hidden="true"></i>Gemini AI · Luôn sẵn sàng 24/7</small>
          </div>
        </div>
        <div class="pai-head-actions">
          <button type="button" class="pai-icon-btn" data-open-cmdk hidden title="Bảng điều khiển Admin &amp; Đổi 9 Thế giới 3D (Ctrl+K)" aria-label="Bảng điều khiển Admin">⌘</button>
          <button type="button" class="pai-icon-btn" data-pai-export title="Tải nội dung trò chuyện (.md)" aria-label="Tải trò chuyện">⬇</button>
          <button type="button" class="pai-icon-btn" data-pai-clear title="Làm mới cuộc trò chuyện" aria-label="Làm mới cuộc trò chuyện">↺</button>
          <button type="button" class="pai-icon-btn" data-pai-close title="Thu gọn" aria-label="Đóng cửa sổ">×</button>
        </div>
      </header>
      <div class="pai-mode-switch" role="tablist" aria-label="Chọn tiện ích">
        <button type="button" class="pai-mode-tab active" data-pai-tab="ai">Trợ lý AI</button>
        <button type="button" class="pai-mode-tab" data-open-visitor-toolkit="qr">Tiện ích</button>
        <button type="button" class="pai-mode-tab" data-pai-tab="direct">Nhắn Tú</button>
        <button type="button" class="pai-mode-tab" data-pai-tab="drop">Tú Drop</button>
        <button type="button" class="pai-mode-tab" data-pai-tab="guestbook">Lưu bút</button>
      </div>
      <div class="pai-personas" id="tuspace-ai-personas" role="tablist" aria-label="Chế độ hỗ trợ">
        ${PERSONAS.map(([id, label]) => `<button type="button" class="pai-persona ${id === persona ? 'active' : ''}" data-pai-persona="${id}">${label}</button>`).join('')}
      </div>
      <div class="pai-direct-meta" id="tuspace-direct-meta" hidden>
        <input type="text" id="tuspace-direct-name" maxlength="80" placeholder="Tên của bạn" value="${escHtml(visitorProfile.name)}">
        <input type="email" id="tuspace-direct-email" maxlength="160" placeholder="Email liên hệ (tùy chọn)" value="${escHtml(visitorProfile.email)}">
      </div>
      <div class="pai-messages" id="tuspace-ai-messages"></div>
      <form id="tuspace-ai-widget-form" class="pai-composer">
        <button type="button" class="pai-mic-btn" id="tuspace-ai-mic" title="Nhập câu hỏi bằng giọng nói" aria-label="Nhập bằng giọng nói"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/></svg></button>
        <textarea id="tuspace-ai-input" rows="1" maxlength="5000" placeholder="Nhập câu hỏi bất kỳ..." aria-label="Nhập nội dung"></textarea>
        <button type="submit" class="pai-send-btn" id="tuspace-ai-send" aria-label="Gửi"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg></button>
      </form>
    </div>
  `;
  document.body.append(host);

  const fab = host.querySelector('#tuspace-ai-fab');
  const drawer = host.querySelector('#tuspace-ai-drawer');
  const subEl = host.querySelector('[data-pai-sub]');
  const personaWrap = host.querySelector('#tuspace-ai-personas');
  const directMetaWrap = host.querySelector('#tuspace-direct-meta');
  const directNameEl = host.querySelector('#tuspace-direct-name');
  const directEmailEl = host.querySelector('#tuspace-direct-email');
  const clearBtnEl = host.querySelector('[data-pai-clear]');
  const msgBox = host.querySelector('#tuspace-ai-messages');
  const formEl = host.querySelector('#tuspace-ai-widget-form');
  const inputEl = host.querySelector('#tuspace-ai-input');
  const sendBtn = host.querySelector('#tuspace-ai-send');

  async function loadPublicHub() {
    try {
      const res = await fetch('/api/public/hub', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const data = await res.json();
      hubCsrf = data.csrf || hubCsrf;
      guestbookEntries = Array.isArray(data.guestbook) ? data.guestbook : [];
      if ((activeTab === 'guestbook' || activeTab === 'drop') && !drawer.hidden) renderMessages();
    } catch {}
  }

  function syncTabUi() {
    tabError = '';
    const isAi = activeTab === 'ai';
    const isDirect = activeTab === 'direct';
    const isGuest = activeTab === 'guestbook';
    const isDrop = activeTab === 'drop';
    host.querySelectorAll('[data-pai-tab]').forEach(b => b.classList.toggle('active', b.dataset.paiTab === activeTab));
    personaWrap.hidden = !isAi;
    directMetaWrap.hidden = !(isDirect || isGuest);
    directEmailEl.hidden = isGuest;
    clearBtnEl.hidden = !isAi;
    formEl.hidden = isDrop;
    subEl.innerHTML = isAi
      ? '<i aria-hidden="true"></i>Gemini AI · Luôn sẵn sàng 24/7'
      : isDirect
      ? '<i aria-hidden="true"></i>Gửi thẳng vào Phòng Chat của Đỗ Quốc Tú'
      : isDrop
      ? '<i aria-hidden="true"></i>Nhận ảnh gốc & tệp nhanh qua Mã PIN 6 số'
      : '<i aria-hidden="true"></i>Bức tường Lưu bút kỷ niệm công khai';
    inputEl.placeholder = isAi
      ? 'Hỏi bất kỳ điều gì...'
      : isDirect
      ? 'Viết lời nhắn gửi trực tiếp cho Tú...'
      : 'Viết lời chúc gắn lên Bức tường Lưu bút...';
    renderMessages();
  }

  function renderMessages() {
    if (activeTab === 'drop') {
      msgBox.innerHTML = `
        <div class="pai-welcome">
          <div class="pai-welcome-badge">📥 TÚ DROP · NHẬN NHANH</div>
          <h4>Nhập Mã PIN 6 Số</h4>
          <p>Nhận tệp, ảnh giữ nguyên 100% độ nét gốc hoặc đoạn văn bản truyền từ không gian Tú Space mà không cần đăng nhập.</p>
          <form id="pai-drop-form" class="pai-mini-form">
            <input type="text" name="pin" inputmode="numeric" maxlength="9" required placeholder="Nhập 6 chữ số PIN..." class="pai-pin-box">
            ${dropNeedPass ? `<input type="password" name="password" required placeholder="Nhập mật khẩu mở khóa..." class="pai-pin-pass">` : ''}
            <button type="submit" class="pai-action-btn">Mở Gói Tú Drop Ngay</button>
          </form>
          ${dropNotice ? `<p class="pai-mini-err">${escHtml(dropNotice)}</p>` : ''}
          ${dropClaimed ? `<div class="pai-drop-res">
            <strong>✓ ${escHtml(dropClaimed.title)}</strong>
            ${dropClaimed.textContent ? `<pre class="pai-code"><code>${escHtml(dropClaimed.textContent)}</code></pre>` : ''}
            ${dropClaimed.downloadUrl ? `<a class="pai-action-btn" href="${escHtml(dropClaimed.downloadUrl)}" download="${escHtml(dropClaimed.fileName)}">⬇ Tải ${escHtml(dropClaimed.fileName)}</a>` : ''}
          </div>` : ''}
        </div>
      `;
      return;
    }

    if (activeTab === 'guestbook') {
      const MOODS = [['✨', 'Tuyệt'], ['🚀', 'Ngưỡng mộ'], ['💡', 'Ấn tượng'], ['❤️', 'Thích'], ['🔥', 'Đỉnh']];
      const moodBar = `<div style="display:flex;gap:5px;flex-wrap:nowrap;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none">${MOODS.map(([em, lb]) => `<button type="button" class="pai-persona ${guestMood === em ? 'active' : ''}" style="flex-shrink:0" data-pai-mood="${em}">${em} ${lb}</button>`).join('')}</div>`;
      const errBanner = tabError ? `<p class="pai-mini-err">${escHtml(tabError)}</p>` : '';
      if (!guestbookEntries.length) {
        msgBox.innerHTML = `${errBanner}${moodBar}<div class="pai-welcome"><div class="pai-welcome-badge">✍ LƯU BÚT SỐ</div><h4>Gửi lời chúc đầu tiên!</h4><p>Chọn biểu cảm, điền tên của bạn ở trên và nhập lời chúc bên dưới để gắn thẻ kỷ niệm lên Tú Space.</p></div>`;
      } else {
        msgBox.innerHTML = errBanner + moodBar + guestbookEntries.slice(0, 15).map(g => `
          <article class="pai-msg assistant">
            <div class="pai-bubble">
              <strong class="pai-heading">${escHtml(g.mood || '✨')} ${escHtml(g.authorName)} <small style="font-weight:400;opacity:.75">· ${escHtml(g.badge || 'Bạn ghé thăm')}</small></strong>
              <p>${escHtml(g.message)}</p>
            </div>
          </article>
        `).join('');
      }
      return;
    }

    if (activeTab === 'direct') {
      if (!directEnabled) {
        msgBox.innerHTML = `<div class="pai-welcome"><div class="pai-welcome-badge">💬 NHẮN TRỰC TIẾP</div><h4>Đang tạm nghỉ</h4><p>Bạn hãy kết nối qua các biểu tượng mạng xã hội ở cuối trang nhé!</p></div>`;
        return;
      }
      const errBanner = tabError ? `<p class="pai-mini-err">${escHtml(tabError)}</p>` : '';
      if (!directMessages.length) {
        msgBox.innerHTML = `${errBanner}
          <div class="pai-welcome">
            <div class="pai-welcome-badge">💬 CHAT 2 CHIỀU TRỰC TIẾP</div>
            <h4>Nhắn tin trực tiếp cho Đỗ Quốc Tú</h4>
            <p>Tin nhắn hiển thị ngay trong Phòng Chat của Tú. Khi Tú trả lời, phản hồi sẽ xuất hiện trực tiếp tại đây!</p>
          </div>
        `;
      } else {
        msgBox.innerHTML = errBanner + directMessages.map(m => `
          <article class="pai-msg ${m.direction === 'in' ? 'user' : 'assistant'}">
            <div class="pai-bubble"><p>${escHtml(m.content)}</p></div>
            <div class="pai-meta"><span>${m.direction === 'in' ? 'Bạn đã gửi' : 'Đỗ Quốc Tú phản hồi'}</span></div>
          </article>
        `).join('');
      }
      msgBox.scrollTop = msgBox.scrollHeight;
      return;
    }

    if (!messages.length) {
      const isTwin = persona === 'twin';
      const promptList = isTwin ? TWIN_PROMPTS : QUICK_PROMPTS;
      msgBox.innerHTML = `
        <div class="pai-welcome">
          <div class="pai-welcome-badge">${isTwin ? '👤 TÚ AI DIGITAL TWIN · SONG NGỮ VI / EN' : '✦ TÚ SPACE AI · ĐA NĂNG'}</div>
          <h4>${isTwin ? 'Chào bạn! Mình là Bản sao AI của Đỗ Quốc Tú' : 'Xin chào! Bạn muốn hỏi điều gì?'}</h4>
          <p>${isTwin ? 'Mình có thể giới thiệu bản thân, giải thích sâu kiến trúc 6 dự án và trả lời câu hỏi của nhà tuyển dụng bằng cả <b>Tiếng Việt &amp; English</b>.' : 'Hỏi tự do mọi chủ đề: lập trình, toán học, ngoại ngữ, học tập, đời sống hoặc tìm hiểu về Đỗ Quốc Tú &amp; Tú Space.'}</p>
          <div class="pai-chips">
            ${promptList.map(q => `<button type="button" class="pai-chip" data-pai-prompt="${escHtml(q)}">${escHtml(q)}</button>`).join('')}
          </div>
        </div>
      `;
    } else {
      msgBox.innerHTML = messages.map((m, idx) => `
        <article class="pai-msg ${m.role === 'user' ? 'user' : 'assistant'}">
          <div class="pai-bubble">${m.role === 'user' ? `<p>${escHtml(m.content)}</p>` : formatRichMd(m.content)}</div>
          ${m.role === 'assistant' ? `<div class="pai-meta"><span>${escHtml(m.model || 'Gemini AI')}</span><button type="button" class="pai-copy-btn" data-pai-speak="${idx}">Nghe đọc</button><button type="button" class="pai-copy-btn" data-pai-copy="${idx}">Sao chép</button></div>` : ''}
        </article>
      `).join('') + (busy ? `<div class="pai-typing" aria-live="polite"><span></span><span></span><span></span><small>Đang suy luận…</small></div>` : '');
    }
    msgBox.scrollTop = (activeTab === 'ai' && !messages.length) ? 0 : msgBox.scrollHeight;
  }

  async function loadDirectThread() {
    try {
      const res = await fetch('/api/public/chat', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;
      const data = await res.json();
      directCsrf = data.csrf || directCsrf;
      directEnabled = data.enabled !== false;
      const next = Array.isArray(data.messages) ? data.messages : [];
      if (JSON.stringify(next) !== JSON.stringify(directMessages)) {
        directMessages = next;
        if (activeTab === 'direct' && !drawer.hidden) renderMessages();
      }
    } catch {}
  }

  function manageDirectPoll() {
    if (directPollTimer) { clearInterval(directPollTimer); directPollTimer = 0; }
    if (!drawer.hidden && activeTab === 'direct' && typeof window !== 'undefined') {
      directPollTimer = window.setInterval(() => {
        if (!document.hidden && !drawer.hidden && activeTab === 'direct') loadDirectThread();
      }, 5000);
    }
  }

  function toggleOpen(open) {
    const next = typeof open === 'boolean' ? open : drawer.hidden;
    drawer.hidden = !next;
    fab.setAttribute('aria-expanded', String(next));
    host.classList.toggle('open', next);
    if (next) {
      if (activeTab === 'direct') loadDirectThread();
      if (activeTab === 'guestbook' || activeTab === 'drop') loadPublicHub();
      syncTabUi();
      setTimeout(() => inputEl?.focus(), 60);
    }
    manageDirectPoll();
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('click', e => {
      const twinTrigger = e.target.closest?.('[data-open-digital-twin]');
      if (twinTrigger) {
        e.preventDefault();
        activeTab = 'ai';
        persona = 'twin';
        host.querySelectorAll('[data-pai-persona]').forEach(b => b.classList.toggle('active', b.dataset.paiPersona === 'twin'));
        toggleOpen(true);
      }
    });
  }

  let tabError = '';
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('tuspace:auth-changed', () => {
      csrfToken = '';
      hubCsrf = '';
      directCsrf = '';
    });
  }

  async function ensureCsrf() {
    if (csrfToken) return csrfToken;
    try {
      const res = await fetch('/api/session', { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const data = await res.json();
        csrfToken = data.csrf || '';
      }
    } catch {}
    return csrfToken;
  }

  async function sendGuestbook(rawText) {
    const message = String(rawText || '').trim();
    if (!message || busy) return;
    const authorName = (directNameEl.value || '').trim() || 'Bạn ghé thăm';
    visitorProfile.name = authorName;
    try { localStorage.setItem(VISITOR_KEY, JSON.stringify(visitorProfile)); } catch {}
    busy = true;
    sendBtn.disabled = true;
    tabError = '';
    try {
      if (!hubCsrf) await loadPublicHub();
      const postGb = () => fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': hubCsrf },
        body: JSON.stringify({ authorName, badge: 'Khách ghé thăm', mood: guestMood || '✨', accent: 'cyan', message })
      });
      let res = await postGb();
      if (res.status === 400) {
        hubCsrf = '';
        await loadPublicHub();
        res = await postGb();
      }
      if (res.ok) {
        inputEl.value = '';
        inputEl.style.height = 'auto';
        await loadPublicHub();
      } else {
        const err = await res.json().catch(() => ({}));
        tabError = err.error || 'Chưa gửi được lưu bút. Hãy thử lại sau ít giây.';
      }
    } catch {
      tabError = 'Mất kết nối máy chủ. Hãy thử lại khi có mạng.';
    } finally {
      busy = false;
      sendBtn.disabled = false;
      renderMessages();
    }
  }

  async function sendDirectMessage(rawText) {
    const content = String(rawText || '').trim();
    if (!content || busy) return;
    const name = (directNameEl.value || '').trim() || 'Khách ghé thăm Tú Space';
    const rawEmail = (directEmailEl.value || '').trim();
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : 'khach@tuspace.vn';
    visitorProfile = { name, email: rawEmail };
    try { localStorage.setItem(VISITOR_KEY, JSON.stringify(visitorProfile)); } catch {}

    busy = true;
    sendBtn.disabled = true;
    tabError = '';
    try {
      if (!directCsrf) await loadDirectThread();
      const clientId = 'web-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      const postDm = () => fetch('/api/public/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': directCsrf },
        body: JSON.stringify({ name, email, content, clientId, website: '' })
      });
      let res = await postDm();
      if (res.status === 400 || res.status === 401) {
        directCsrf = '';
        await loadDirectThread();
        res = await postDm();
      }
      if (res.ok) {
        inputEl.value = '';
        inputEl.style.height = 'auto';
      } else {
        const err = await res.json().catch(() => ({}));
        tabError = err.error || 'Chưa gửi được tin nhắn. Hãy thử lại sau ít giây.';
      }
      await loadDirectThread();
    } catch {
      tabError = 'Mất kết nối máy chủ. Hãy thử lại khi có mạng.';
    } finally {
      busy = false;
      sendBtn.disabled = false;
      renderMessages();
      inputEl?.focus();
    }
  }

  async function askQuestion(rawPrompt) {
    const prompt = String(rawPrompt || '').trim();
    if (!prompt || busy) return;
    busy = true;
    sendBtn.disabled = true;
    const history = messages.slice(-8).map(m => ({ role: m.role, content: m.content }));
    messages.push({ role: 'user', content: prompt });
    inputEl.value = '';
    inputEl.style.height = 'auto';
    renderMessages();

    try {
      let token = await ensureCsrf();
      let res = await fetch('/api/public/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': token },
        body: JSON.stringify({ prompt, history, persona })
      });
      if (res.status === 400) {
        csrfToken = '';
        token = await ensureCsrf();
        res = await fetch('/api/public/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': token },
          body: JSON.stringify({ prompt, history, persona })
        });
      }
      const data = await res.json().catch(() => null);
      if (res.ok && (data?.text || data?.answer)) {
        messages.push({ role: 'assistant', content: data.text || data.answer, model: data.model || 'Gemini AI' });
      } else if (res.status === 429) {
        messages.push({
          role: 'assistant',
          content: 'Bạn đang gửi câu hỏi khá nhanh. Hãy nghỉ vài giây rồi gửi tiếp câu hỏi nhé!',
          model: 'Tú Space AI'
        });
      } else {
        messages.push({
          role: 'assistant',
          content: data?.error || 'Hiện đường truyền đang bận nhẹ, bạn hãy thử gửi lại câu hỏi sau vài giây nhé!',
          model: 'Tú Space AI'
        });
      }
    } catch {
      messages.push({
        role: 'assistant',
        content: 'Thiết bị của bạn tạm thời mất kết nối tới máy chủ. Hãy kiểm tra mạng hoặc tải lại trang rồi thử lại nhé!',
        model: 'Offline Guard'
      });
    } finally {
      busy = false;
      sendBtn.disabled = false;
      saveThread();
      renderMessages();
      inputEl?.focus();
    }
  }

  fab.addEventListener('click', () => toggleOpen());
  host.addEventListener('click', async e => {
    const closeBtn = e.target.closest('[data-pai-close]');
    if (closeBtn) { toggleOpen(false); return; }
    const tabBtn = e.target.closest('[data-pai-tab]');
    if (e.target.closest('[data-open-visitor-toolkit],[data-open-cmdk]')) {
      toggleOpen(false);
      return;
    }
    const moodBtn = e.target.closest('[data-pai-mood]');
    if (moodBtn) {
      guestMood = moodBtn.dataset.paiMood || '✨';
      renderMessages();
      return;
    }
    if (e.target.closest('[data-pai-export]')) {
      if (!messages.length) return;
      const md = '# Hội thoại Tú Space AI\n\n' + messages.map(m => `### ${m.role === 'user' ? 'Bạn' : 'Tú Space AI'}\n${m.content}\n`).join('\n---\n\n');
      const u = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = u;
      a.download = 'hoi-thoai-tuspace-ai.md';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
      return;
    }
    const copyCodeBtn = e.target.closest('[data-pai-copy-code]');
    if (copyCodeBtn) {
      const codeEl = copyCodeBtn.closest('pre')?.querySelector('code');
      if (codeEl && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(codeEl.textContent || '');
        copyCodeBtn.textContent = 'Đã chép ✓';
        setTimeout(() => { copyCodeBtn.textContent = 'Chép code'; }, 1400);
      }
      return;
    }
    if (tabBtn) {
      activeTab = tabBtn.dataset.paiTab || 'ai';
      dropNotice = '';
      if (activeTab === 'direct') await loadDirectThread();
      if (activeTab === 'guestbook' || activeTab === 'drop') await loadPublicHub();
      syncTabUi();
      manageDirectPoll();
      return;
    }
    const clearBtn = e.target.closest('[data-pai-clear]');
    if (clearBtn) {
      messages = [];
      saveThread();
      renderMessages();
      return;
    }
    const personaBtn = e.target.closest('[data-pai-persona]');
    if (personaBtn) {
      persona = personaBtn.dataset.paiPersona || 'default';
      host.querySelectorAll('.pai-persona').forEach(b => b.classList.toggle('active', b === personaBtn));
      subEl.innerHTML = persona === 'twin'
        ? '<i aria-hidden="true"></i>AI Digital Twin · Đỗ Quốc Tú'
        : '<i aria-hidden="true"></i>Gemini AI · Luôn sẵn sàng 24/7';
      if (activeTab === 'ai') renderMessages();
      return;
    }
    const chipBtn = e.target.closest('[data-pai-prompt]');
    if (chipBtn) {
      if (chipBtn.dataset.paiPrompt.includes('Chào Tú')) {
        persona = 'twin';
        host.querySelectorAll('.pai-persona').forEach(b => b.classList.toggle('active', b.dataset.paiPersona === 'twin'));
      }
      await askQuestion(chipBtn.dataset.paiPrompt);
      return;
    }
    const speakBtn = e.target.closest('[data-pai-speak]');
    if (speakBtn && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const msg = messages[Number(speakBtn.dataset.paiSpeak)];
      if (msg?.content) {
        window.speechSynthesis.cancel();
        const plain = msg.content.replace(/```[\s\S]*?```/g, ' đoạn mã lệnh ').replace(/[*#`_>-]/g, ' ');
        const utt = new SpeechSynthesisUtterance(plain.slice(0, 900));
        utt.lang = 'vi-VN';
        utt.rate = 1.04;
        window.speechSynthesis.speak(utt);
      }
      return;
    }
    const micBtn = e.target.closest('#tuspace-ai-mic');
    if (micBtn && typeof window !== 'undefined') {
      if (micBtn._activeRec) {
        try { micBtn._activeRec.stop(); } catch {}
        micBtn._activeRec = null;
        micBtn.classList.remove('listening');
        return;
      }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        messages.push({ role: 'assistant', content: 'Trình duyệt hiện tại chưa bật nhận diện giọng nói. Hãy thử trên Chrome hoặc Edge nhé!', model: 'AI Voice' });
        renderMessages();
        return;
      }
      const rec = new SR();
      micBtn._activeRec = rec;
      rec.lang = 'vi-VN';
      rec.interimResults = false;
      micBtn.classList.add('listening');
      rec.onresult = ev => {
        const spoken = String(ev.results?.[0]?.[0]?.transcript || '').trim();
        if (!spoken) return;
        const low = spoken.toLowerCase();
        if (low.includes('tung xúc xắc') || low.includes('đổ xúc xắc')) {
          document.querySelector('[data-roll-destiny]')?.click();
          document.getElementById('bo-bai')?.scrollIntoView({ behavior: 'smooth' });
          messages.push({ role: 'user', content: '🎙 ' + spoken }, { role: 'assistant', content: '🎲 Đã kích hoạt Xúc Xắc Định Mệnh 3D trên trang chủ cho bạn!', model: 'AI Voice Control' });
          renderMessages();
          return;
        }
        if (low.includes('mở cv') || low.includes('xem cv')) {
          location.href = 'cv.html';
          return;
        }
        if (low.includes('dự án')) document.getElementById('du-an')?.scrollIntoView({ behavior: 'smooth' });
        else if (low.includes('kỹ năng')) document.getElementById('ky-nang')?.scrollIntoView({ behavior: 'smooth' });
        else if (low.includes('bộ bài') || low.includes('joker')) document.getElementById('bo-bai')?.scrollIntoView({ behavior: 'smooth' });
        inputEl.value = spoken;
        formEl.requestSubmit();
      };
      rec.onend = () => { micBtn._activeRec = null; micBtn.classList.remove('listening'); };
      rec.onerror = () => { micBtn._activeRec = null; micBtn.classList.remove('listening'); };
      try { rec.start(); } catch { micBtn._activeRec = null; micBtn.classList.remove('listening'); }
      return;
    }
    const copyBtn = e.target.closest('[data-pai-copy]');
    if (copyBtn) {
      const msg = messages[Number(copyBtn.dataset.paiCopy)];
      if (msg?.content && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(msg.content);
          const prev = copyBtn.textContent;
          copyBtn.textContent = 'Đã chép ✓';
          setTimeout(() => { copyBtn.textContent = prev; }, 1400);
        } catch {}
      }
    }
  });

  host.addEventListener('submit', async e => {
    if (e.target.id === 'pai-drop-form') {
      e.preventDefault();
      dropNotice = '';
      const fd = Object.fromEntries(new FormData(e.target));
      if (!hubCsrf) await loadPublicHub();
      try {
        const postClaim = () => fetch('/api/drop/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': hubCsrf },
          body: JSON.stringify({ pin: fd.pin, password: fd.password || '' })
        });
        let res = await postClaim();
        const firstData = await res.clone().json().catch(() => ({}));
        if (res.status === 400 && String(firstData.error || '').includes('Phiên xác thực')) {
          hubCsrf = '';
          await loadPublicHub();
          res = await postClaim();
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { dropNotice = data.error || 'Mã PIN chưa đúng hoặc đã hết hạn.'; dropClaimed = null; }
        else if (data.requiresPassword) { dropNeedPass = true; dropNotice = 'Gói này có mật khẩu bảo vệ.'; }
        else { dropNeedPass = false; dropClaimed = data; }
      } catch { dropNotice = 'Chưa kết nối được máy chủ.'; }
      renderMessages();
    }
  });

  inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(110, inputEl.scrollHeight) + 'px';
  });

  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      formEl.requestSubmit();
    }
  });

  formEl.addEventListener('submit', async e => {
    e.preventDefault();
    if (activeTab === 'direct') await sendDirectMessage(inputEl.value);
    else if (activeTab === 'guestbook') await sendGuestbook(inputEl.value);
    else await askQuestion(inputEl.value);
  });
}

initPublicAiWidget();
