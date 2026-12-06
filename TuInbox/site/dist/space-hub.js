import { renderQrSvg, renderQrCanvas, renderQrImgHtml } from './qr-svg.js';
import { state, api, mutate, esc, renderRichText, icon, avatar, toast, money, date, time, shortTime, dayKey, downloadJson } from './core.js';

let ui = null;
let loungeLoaded = false, loungeBusy = false;
let dropLoaded = false;
let hubLoaded = false;

export const hubState = {
  // 1. Lounge
  loungeMode: 'room', // 'room' | 'dm' | 'visitor'
  activeRoom: 'general',
  activeDmUser: '',
  activeVisitorConv: '',
  loungeKind: 'text',
  loungeDrafts: {},
  rooms: [
    { id: 'general', name: 'Sảnh chung Tú Space', icon: '💬', desc: 'Trò chuyện, làm quen và chia sẻ cảm hứng mỗi ngày' },
    { id: 'ai-lab', name: 'Góc AI & Nghiên cứu', icon: '🧠', desc: 'Thảo luận Deep Learning, Gemini AI, Prompt & thuật toán' },
    { id: 'code-share', name: 'Chia sẻ Code & Đồ án', icon: '💻', desc: 'Gửi đoạn code, hỏi đáp kỹ thuật .NET, Web, Blockchain' },
    { id: 'chill', name: 'Góc Âm nhạc & Đời sống', icon: '🎧', desc: 'Gợi ý nhạc Lofi, sách hay và chuyện phiếm bạn bè' }
  ],
  members: [],
  messages: [],
  visitorThreads: [],

  // 2. AI Lab
  aiTab: 'study', // 'study' | 'council' | 'interview' | 'planner' | 'decks' | 'code' | 'writer'
  aiBusy: false,
  studyPack: null,
  studyProvider: '',
  cardIndex: 0,
  cardFlipped: false,
  masteredCards: {},
  quizAnswers: {},
  codeResult: '',
  codeLang: 'csharp',
  writerTemplate: 'email',
  writerResult: '',
  councilData: null,
  ivTrack: 'dotnet-backend',
  ivQuestion: 'Trong ASP.NET Core 10 kết hợp SQLite/PostgreSQL, làm thế nào để ngăn chặn Race Condition khi hai request đồng thời cùng cập nhật trạng thái một bản ghi quan trọng mà không gây nghẽn toàn cục?',
  ivHint: 'Trình bày Optimistic Concurrency / Atomic ExecuteUpdate với điều kiện WHERE trạng thái, kết hợp WAL mode.',
  ivEval: null,
  plannerResult: '',
  regexPattern: '\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b',
  regexFlags: 'gi',
  regexSample: 'Liên hệ hợp tác: quoctu@tuspace.vn hoặc dev.ai@github.com ngay hôm nay!',
  uuidOutput: '',
  shaOutput: '',

  // 3. Tú Drop
  myDrops: [],
  dropResult: null,
  claimedDrop: null,
  dropPasswordPrompt: null,
  stagedDropFile: null,

  // 4. Creative Studio (Whiteboard + Playground)
  studioTab: 'board', // 'board' | 'playground'
  wbTool: 'pen', // 'pen' | 'rect' | 'circle' | 'arrow' | 'text' | 'sticky' | 'eraser'
  wbColor: '#38bdf8',
  wbSize: 3,
  wbItems: [],
  wbBoardId: '',
  wbBoardTitle: 'Sơ đồ kiến trúc mới',
  pgMode: 'ui', // 'ui' | 'markdown'
  pgTitle: 'Thẻ Kính 3D Neon',
  pgSnippetId: '',
  pgHtml: `<div class="demo-card">\n  <span class="badge">✦ TÚ SPACE STUDIO</span>\n  <h2>Thiết kế Giao diện Tức thời</h2>\n  <p>Chỉnh sửa HTML & CSS bên trái để xem kết quả cập nhật trực tiếp 0 độ trễ.</p>\n  <button class="cta">Khám phá ngay →</button>\n</div>`,
  pgCss: `.demo-card {\n  padding: 28px;\n  border-radius: 22px;\n  background: linear-gradient(145deg, rgba(16,24,48,.92), rgba(30,18,60,.88));\n  border: 1px solid rgba(110,231,255,.35);\n  color: #f8fafc;\n  font-family: system-ui, sans-serif;\n  box-shadow: 0 18px 40px rgba(0,0,0,.35);\n}\n.badge {\n  display: inline-block;\n  padding: 5px 12px;\n  border-radius: 99px;\n  background: rgba(56,189,248,.16);\n  color: #6ee7ff;\n  font-size: 12px;\n  font-weight: 700;\n}\nh2 { margin: 14px 0 8px; font-size: 22px; }\np { color: #cbd5e1; line-height: 1.6; margin: 0 0 18px; }\n.cta {\n  padding: 10px 18px;\n  border-radius: 12px;\n  border: 0;\n  background: linear-gradient(135deg, #38bdf8, #818cf8);\n  color: #061024;\n  font-weight: 700;\n  cursor: pointer;\n}`,
  pgMd: `# Ghi chú Kiến trúc Hệ thống\n\n- **Backend:** ASP.NET Core 10 + Entity Framework Core + SQLite WAL\n- **Realtime:** Server-Sent Events (SSE) độ trễ thấp\n- **AI Core:** Google Gemini đa mô hình + Bộ xử lý cục bộ dự phòng\n\n\`\`\`csharp\nvar greeting = "Xin chào từ Tú Space Studio!";\n\`\`\``,

  // 5. Connect (Guestbook + Smart Booking)
  connectTab: 'guestbook', // 'guestbook' | 'booking'
  guestbook: [],
  busySlots: [],
  bookings: [],
  lastBookedIcs: '',
  lastBookedTitle: '',
  gbMood: '✨',
  gbAccent: 'gold',

  // 6. All-in-One Toolkit
  toolTab: 'all', // 'all' | 'split' | 'gpa' | 'image' | 'qr' | 'dev' | 'focus'
  splitMembers: ['Tú', 'Minh', 'Lan'],
  splitExpenses: [
    { id: 'e1', title: 'Lẩu nướng tối thứ 7', payer: 'Tú', amount: 690000 },
    { id: 'e2', title: 'Trà sữa & Tráng miệng', payer: 'Minh', amount: 180000 }
  ],
  gpaCourses: [
    { id: 'c1', name: 'Trí tuệ nhân tạo & Học sâu', credits: 3, score10: 9.0 },
    { id: 'c2', name: 'Phát triển Ứng dụng Web .NET', credits: 4, score10: 8.8 },
    { id: 'c3', name: 'Cấu trúc dữ liệu & Giải thuật', credits: 3, score10: 8.4 }
  ],
  gpaTarget: 3.6,
  gpaRemainCredits: 15,
  qrText: 'https://github.com/quoctu003',
  qrFg: '#0c132b',
  qrBg: '#ffffff',
  imgInfo: null,
  diffLeft: 'function tinhTong(ds) {\n  let s = 0;\n  for (let i = 0; i < ds.length; i++) s += ds[i];\n  return s;\n}',
  diffRight: 'function tinhTong(ds = []) {\n  return ds.reduce((sum, x) => sum + Number(x || 0), 0);\n}',
  diffOutput: '',
  jwtDecoded: ''
};

export function configureSpaceHub(callbacks) {
  ui = callbacks;
  try {
    const params = new URLSearchParams(location.search);
    const dropPin = params.get('drop');
    if (dropPin && /^\d{6}$/.test(dropPin)) {
      setTimeout(() => {
        if (state.session?.user) {
          location.hash = '#drop';
          setTimeout(() => {
            const inp = document.querySelector('#drop-claim-pin');
            if (inp) { inp.value = dropPin; document.querySelector('#drop-claim-form')?.requestSubmit(); }
          }, 180);
        }
      }, 150);
    }
  } catch {}
}

export async function refreshHubData(route = state.route, force = false) {
  if (!state.session?.user) return;
  try {
    if ((route === 'lounge' || force) && !loungeBusy) {
      loungeBusy = true;
      try {
        const data = await api('lounge/bootstrap');
        if (data?.rooms) hubState.rooms = data.rooms;
        hubState.members = data?.members || [];
        hubState.messages = data?.messages || [];
        hubState.visitorThreads = data?.visitorThreads || [];
        loungeLoaded = true;
      } finally { loungeBusy = false; }
    }
    if (route === 'drop' || force) {
      hubState.myDrops = await api('drop/mine');
      dropLoaded = true;
    }
    if (route === 'connect' || route === 'admin' || force) {
      const [pub, bks] = await Promise.all([
        fetch('/api/public/hub').then(r => r.ok ? r.json() : { guestbook: [], busySlots: [] }).catch(() => ({ guestbook: [], busySlots: [] })),
        api('bookings').catch(() => [])
      ]);
      hubState.guestbook = pub.guestbook || [];
      hubState.busySlots = pub.busySlots || [];
      hubState.bookings = Array.isArray(bks) ? bks : [];
      hubLoaded = true;
    }
  } catch {}
}

function hubHeading(title, sub, actions = '') {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${sub}</p></div><div class="page-actions">${actions}</div></div>`;
}

function fmtBytes(n) {
  const v = Number(n) || 0;
  if (v >= 1048576) return (v / 1048576).toFixed(2) + ' MB';
  if (v >= 1024) return Math.ceil(v / 1024) + ' KB';
  return v + ' B';
}

function downloadBlob(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// 1. PHÒNG CHAT NỘI BỘ & TIN NHẮN TRỰC TIẾP (#lounge)
// ============================================================================
export function loungeView() {
  if (!loungeLoaded && state.session?.user && typeof window !== 'undefined') {
    loungeLoaded = true;
    refreshHubData('lounge', true).then(() => { if (state.route === 'lounge') ui?.render(); });
  }
  const me = state.session?.user || { id: '', name: 'Bạn' };
  const isOwner = !!state.session?.isSiteOwner;
  const otherMembers = hubState.members.filter(m => m.id !== me.id);
  const visitorUnread = hubState.visitorThreads.reduce((s, v) => s + (v.unread || 0), 0);

  let activeTitle = '', activeSub = '', activeKey = '', filteredMsgs = [];
  if (hubState.loungeMode === 'dm' && hubState.activeDmUser) {
    const peer = hubState.members.find(m => m.id === hubState.activeDmUser) || { id: hubState.activeDmUser, name: 'Thành viên' };
    const pair = [me.id, peer.id].sort();
    activeKey = `dm:${pair[0]}:${pair[1]}`;
    activeTitle = esc(peer.name);
    activeSub = peer.online ? 'Đang trực tuyến · Nhắn riêng 1-1' : 'Trò chuyện riêng 1-1';
    filteredMsgs = hubState.messages.filter(m => m.room === activeKey);
  } else if (hubState.loungeMode === 'visitor' && isOwner) {
    const curVis = hubState.visitorThreads.find(v => v.id === hubState.activeVisitorConv) || hubState.visitorThreads[0];
    if (curVis) hubState.activeVisitorConv = curVis.id;
    activeKey = 'visitor:' + (curVis?.id || 'none');
    activeTitle = curVis ? esc(curVis.visitorName) : 'Tin nhắn trang chủ';
    activeSub = curVis ? esc(curVis.visitorEmail || 'Khách ghé thăm') : 'Tin nhắn gửi từ trang chủ';
  } else {
    hubState.loungeMode = 'room';
    const room = hubState.rooms.find(r => r.id === hubState.activeRoom) || hubState.rooms[0];
    hubState.activeRoom = room.id;
    activeKey = room.id;
    activeTitle = `${room.icon} ${esc(room.name)}`;
    activeSub = esc(room.desc);
    filteredMsgs = hubState.messages.filter(m => m.room === room.id);
  }

  const pinnedMsgs = hubState.loungeMode === 'room' ? filteredMsgs.filter(m => m.pinned) : [];
  const draftVal = hubState.loungeDrafts[activeKey] || '';
  const curVisThread = hubState.loungeMode === 'visitor' ? hubState.visitorThreads.find(v => v.id === hubState.activeVisitorConv) : null;

  return `<div class="page-content hub-lounge-wrap">
    ${hubHeading('Phòng chat', 'Trò chuyện nhóm, nhắn riêng 1-1 và chia sẻ code trực tiếp.', `<button class="btn outline small" data-action="hub-lounge-refresh">${icon('refresh')}Làm mới</button>`)}
    <div class="hub-lounge-grid">
      <aside class="panel hub-lounge-side">
        <div class="hub-side-group">
          <div class="hub-side-label">PHÒNG CHUNG</div>
          ${hubState.rooms.map(r => {
            const count = hubState.messages.filter(m => m.room === r.id).length;
            const active = hubState.loungeMode === 'room' && hubState.activeRoom === r.id;
            return `<button type="button" class="hub-room-btn ${active ? 'active' : ''}" data-action="lounge-pick-room" data-room="${esc(r.id)}"><span class="hub-room-ic">${r.icon}</span><div class="hub-room-meta"><b>${esc(r.name)}</b><small>${count} tin nhắn</small></div></button>`;
          }).join('')}
        </div>
        <div class="hub-side-group">
          <div class="hub-side-label">NHẮN RIÊNG (${otherMembers.length})</div>
          ${otherMembers.length ? otherMembers.map(m => {
            const pair = [me.id, m.id].sort();
            const dmRoom = `dm:${pair[0]}:${pair[1]}`;
            const last = hubState.messages.filter(x => x.room === dmRoom).at(-1);
            const active = hubState.loungeMode === 'dm' && hubState.activeDmUser === m.id;
            return `<button type="button" class="hub-room-btn ${active ? 'active' : ''}" data-action="lounge-pick-dm" data-user="${esc(m.id)}"><span class="hub-presence-wrap">${avatar(m.name, m.id)}<i class="hub-dot ${m.online ? 'on' : ''}"></i></span><div class="hub-room-meta"><b>${esc(m.name)}${m.isSiteOwner ? ' <span class="tag green">Admin</span>' : ''}</b><small>${last ? esc(last.content.slice(0, 34)) : (m.online ? 'Trực tuyến' : 'Nhắn riêng')}</small></div></button>`;
          }).join('') : `<p class="small-text muted" style="padding:8px 10px;margin:0">Chưa có thành viên khác.</p>`}
        </div>
        ${isOwner ? `<div class="hub-side-group">
          <div class="hub-side-label">KHÁCH TRANG CHỦ ${visitorUnread ? `<span class="pill-count">${visitorUnread}</span>` : ''}</div>
          ${hubState.visitorThreads.length ? hubState.visitorThreads.map(v => {
            const active = hubState.loungeMode === 'visitor' && hubState.activeVisitorConv === v.id;
            return `<button type="button" class="hub-room-btn ${active ? 'active' : ''}" data-action="lounge-pick-visitor" data-id="${esc(v.id)}">${avatar(v.visitorName, v.id)}<div class="hub-room-meta"><b>${esc(v.visitorName)}</b><small>${esc((v.lastMessage || '').slice(0, 36))}</small></div>${v.unread ? `<span class="unread-count">${v.unread}</span>` : ''}</button>`;
          }).join('') : `<p class="small-text muted" style="padding:8px 10px;margin:0">Chưa có tin nhắn mới.</p>`}
        </div>` : ''}
      </aside>

      <section class="panel hub-lounge-stage">
        <header class="hub-stage-head">
          <div>
            <h3>${activeTitle}</h3>
            <small class="muted">${activeSub}</small>
          </div>
          <span class="tag green">Trực tiếp</span>
        </header>

        ${pinnedMsgs.length ? `<div class="hub-pinned-bar"><span><b>Ghim:</b> ${esc(pinnedMsgs.at(-1).content.slice(0, 140))}</span></div>` : ''}

        <div class="hub-messages-box" id="lounge-scroll">
          ${hubState.loungeMode === 'visitor' ? (
            curVisThread ? (curVisThread.messages.map(m => `
              <div class="hub-msg ${m.direction === 'out' ? 'mine' : ''}">
                ${avatar(m.direction === 'out' ? me.name : curVisThread.visitorName, m.direction === 'out' ? me.id : curVisThread.id)}
                <div class="hub-msg-body">
                  <div class="hub-msg-meta"><b>${esc(m.direction === 'out' ? me.name + ' (Admin)' : curVisThread.visitorName)}</b><time>${shortTime(m.createdAt)}</time></div>
                  <div class="hub-msg-bubble">${renderRichText(m.content)}</div>
                </div>
              </div>`).join('') || `<p class="chat-system">Chưa có tin nhắn.</p>`)
            : `<div class="empty">${icon('inbox')}<h3>Chưa có tin nhắn</h3><p>Tin nhắn khách gửi từ trang chủ sẽ hiển thị ở đây.</p></div>`
          ) : (
            filteredMsgs.length ? filteredMsgs.map(m => {
              const mine = m.senderId === me.id;
              const reactions = m.reactions || {};
              return `<div class="hub-msg ${mine ? 'mine' : ''} ${m.pinned ? 'is-pinned' : ''}">
                ${avatar(m.senderName, m.senderId)}
                <div class="hub-msg-body">
                  <div class="hub-msg-meta">
                    <b>${esc(m.senderName)}</b>
                    ${m.pinned ? '<span class="tag orange">Ghim</span>' : ''}
                    <time>${shortTime(m.createdAt)}</time>
                    <div class="hub-msg-tools">
                      ${['🔥', '❤️', '👍', '🚀'].map(em => `<button type="button" class="hub-react-quick" data-action="lounge-react" data-id="${esc(m.id)}" data-emoji="${em}" title="Thả ${em}">${em}</button>`).join('')}
                      ${isOwner && hubState.loungeMode === 'room' ? `<button type="button" class="hub-react-quick" data-action="lounge-pin" data-id="${esc(m.id)}" title="${m.pinned ? 'Bỏ ghim' : 'Ghim'}">📌</button>` : ''}
                      ${(mine || isOwner) ? `<button type="button" class="hub-react-quick danger" data-action="lounge-delete" data-id="${esc(m.id)}" title="Xóa">✕</button>` : ''}
                    </div>
                  </div>
                  <div class="hub-msg-bubble ${m.kind === 'code' ? 'code-mode' : ''}">
                    ${m.kind === 'code' ? `<pre class="rich-code"><code>${esc(m.content)}</code></pre><button type="button" class="secret-tool-btn" data-action="hub-copy-raw" data-raw="${esc(m.content)}">Sao chép code</button>` : renderRichText(m.content)}
                  </div>
                  ${Object.keys(reactions).length ? `<div class="hub-reaction-pills">${Object.entries(reactions).map(([em, users]) => `<button type="button" class="hub-react-pill ${users.includes(me.id) ? 'on' : ''}" data-action="lounge-react" data-id="${esc(m.id)}" data-emoji="${esc(em)}">${esc(em)} <span>${users.length}</span></button>`).join('')}</div>` : ''}
                </div>
              </div>`;
            }).join('') : `<div class="empty">${icon('spark')}<h3>Chưa có tin nhắn</h3><p>Gửi tin nhắn đầu tiên vào phòng này.</p></div>`
          )}
        </div>

        ${(hubState.loungeMode !== 'visitor' || curVisThread) ? `<form id="lounge-composer" class="hub-lounge-composer" data-key="${esc(activeKey)}">
          ${hubState.loungeMode !== 'visitor' ? `<div class="hub-composer-bar">
            <div class="filter-pills">
              <button type="button" class="timer-preset ${hubState.loungeKind === 'text' ? 'active' : ''}" data-action="lounge-kind" data-kind="text">Văn bản</button>
              <button type="button" class="timer-preset ${hubState.loungeKind === 'code' ? 'active' : ''}" data-action="lounge-kind" data-kind="code">&lt;/&gt; Code</button>
            </div>
            <div class="hub-emoji-strip">${['👋', '✨', '🔥', '🚀', '💡', '🎉'].map(e => `<button type="button" class="hub-react-quick" data-action="lounge-insert-emoji" data-emoji="${e}">${e}</button>`).join('')}</div>
          </div>` : ''}
          <div class="hub-composer-row">
            <textarea id="lounge-input" rows="${hubState.loungeKind === 'code' ? '4' : '2'}" maxlength="4000" placeholder="${hubState.loungeKind === 'code' ? 'Dán đoạn code...' : 'Nhập tin nhắn (Enter để gửi)...'}" required>${esc(draftVal)}</textarea>
            <button type="submit" class="btn primary">${icon('send')}Gửi</button>
          </div>
        </form>` : ''}
      </section>
    </div>
  </div>`;
}

// ============================================================================
// 2. PHÒNG LAB AI · HỌC TẬP, FLASHCARD 3D, QUIZ & CODE REVIEW (#ailab)
// ============================================================================
const STUDY_SAMPLES = [
  ['3D U-Net MRI', '3D U-Net là kiến trúc mạng nơ-ron tích chập 3 chiều chuyên dụng cho phân đoạn ảnh y khoa thể tích như MRI não.\nEncoder (Nhánh thu hẹp): Trích xuất đặc trưng không gian 3D qua các khối tích chập 3x3x3 và Max Pooling.\nDecoder (Nhánh mở rộng): Khôi phục độ phân giải không gian bằng Up-convolution kết hợp Skip Connections để giữ chi tiết biên khối u.\nHàm mất mát Dice Loss: Tối ưu trực tiếp độ chồng lấp giữa vùng dự đoán và nhãn thực tế, khắc phục mất cân bằng lớp nghiêm trọng.\nỨng dụng thực tế: Phân tách đồng thời lõi u hoại tử, vùng phù nề và vùng u ngấm thuốc trên tập dữ liệu BraTS.'],
  ['Smart Contract ERC-20', 'ERC-20 là tiêu chuẩn giao diện cho các Token có thể thay thế (Fungible Tokens) trên chuỗi khối Ethereum.\nHàm balanceOf(address): Trả về số dư token hiện tại của một địa chỉ ví.\nCơ chế approve & transferFrom: Cho phép hợp đồng thông minh thứ ba (như sàn DEX) chi tiêu một hạn mức token được chủ ví ủy quyền.\nLỗi Reentrancy: Xảy ra khi hợp đồng gửi tài sản ra ngoài trước khi cập nhật số dư nội bộ; phòng chống bằng quy tắc Checks-Effects-Interactions.\nTối ưu phí Gas: Sử dụng biến immutable, đóng gói struct chặt chẽ và dùng custom errors thay cho chuỗi require dài.']
];

export function aiLabView() {
  const decks = (state.data?.records || []).filter(r => r.kind === 'flashdeck').sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  const tab = hubState.aiTab;
  const pack = hubState.studyPack;
  const cards = pack?.flashcards || [];
  const quiz = pack?.quiz || [];
  const curCard = cards[Math.min(hubState.cardIndex, Math.max(0, cards.length - 1))];
  const masteredCount = cards.filter((_, idx) => hubState.masteredCards[idx]).length;

  let scored = 0, answeredCount = 0;
  quiz.forEach((q, idx) => {
    if (hubState.quizAnswers[idx] !== undefined) {
      answeredCount++;
      if (hubState.quizAnswers[idx] === q.answerIndex) scored++;
    }
  });

  return `<div class="page-content">
    ${hubHeading('AI Lab', 'Học liệu, hội đồng AI, phỏng vấn và soát code.', `<div class="filter-pills">
      <button type="button" class="timer-preset ${tab === 'study' ? 'active' : ''}" data-action="ailab-tab" data-tab="study">Thẻ học</button>
      <button type="button" class="timer-preset ${tab === 'council' ? 'active' : ''}" data-action="ailab-tab" data-tab="council">Hội đồng</button>
      <button type="button" class="timer-preset ${tab === 'interview' ? 'active' : ''}" data-action="ailab-tab" data-tab="interview">Phỏng vấn</button>
      <button type="button" class="timer-preset ${tab === 'planner' ? 'active' : ''}" data-action="ailab-tab" data-tab="planner">Lịch ngày</button>
      <button type="button" class="timer-preset ${tab === 'code' ? 'active' : ''}" data-action="ailab-tab" data-tab="code">Soát code</button>
      <button type="button" class="timer-preset ${tab === 'writer' ? 'active' : ''}" data-action="ailab-tab" data-tab="writer">Soạn văn</button>
      <button type="button" class="timer-preset ${tab === 'decks' ? 'active' : ''}" data-action="ailab-tab" data-tab="decks">Đã lưu (${decks.length})</button>
    </div>`)}

    ${tab === 'study' ? `
      <section class="panel">
        <div class="panel-head">
          <h3>Tạo thẻ ghi nhớ &amp; trắc nghiệm</h3>
          <label class="btn outline small" style="cursor:pointer">${icon('upload')}Tải tệp<input type="file" id="ailab-file-input" accept=".txt,.md,.csv,.json,.cs,.py,.js" hidden></label>
        </div>
        <div class="music-preset-pills" style="margin-bottom:12px">
          ${STUDY_SAMPLES.map(([t], i) => `<button type="button" class="btn outline small" data-action="ailab-sample" data-idx="${i}">Mẫu: ${esc(t)}</button>`).join('')}
        </div>
        <form id="ailab-study-form">
          <div class="field"><label for="ailab-title">Chủ đề</label><input id="ailab-title" name="title" maxlength="150" placeholder="VD: Học sâu chương 3"></div>
          <div class="field"><label for="ailab-content">Nội dung tài liệu</label><textarea id="ailab-content" name="content" rows="5" maxlength="16000" required placeholder="Dán ghi chú hoặc nội dung bài học..."></textarea></div>
          <button type="submit" class="btn primary" ${hubState.aiBusy ? 'disabled' : ''}>${icon('spark')}${hubState.aiBusy ? 'Đang tạo…' : 'Tạo học liệu'}</button>
        </form>
      </section>

      ${pack ? `<div class="hub-study-results" style="margin-top:20px">
        <section class="panel">
          <div class="panel-head">
            <div><span class="tag green">${esc(hubState.studyProvider || 'Tú Space AI')}</span><h3 style="margin:6px 0 0">${esc(pack.title || 'Bộ học liệu')}</h3></div>
            <button type="button" class="btn primary small" data-action="ailab-save-deck">${icon('folder')}Lưu bộ thẻ</button>
          </div>
          <p style="line-height:1.65">${esc(pack.summary || '')}</p>
          ${(pack.keyPoints || []).length ? `<div class="hub-keypoints">${pack.keyPoints.map(kp => `<div class="hub-kp-item">• ${esc(kp)}</div>`).join('')}</div>` : ''}
        </section>

        <div class="grid-two" style="margin-top:20px">
          <section class="panel">
            <div class="panel-head">
              <h3>Flashcard 3D (${Math.min(hubState.cardIndex + 1, cards.length)}/${cards.length})</h3>
              <span class="tag purple">Thuộc ${masteredCount}/${cards.length}</span>
            </div>
            ${curCard ? `
              <div class="hub-flashcard-stage" data-action="ailab-flip-card" role="button" tabindex="0" aria-label="Nhấn để lật thẻ Flashcard">
                <div class="hub-flashcard ${hubState.cardFlipped ? 'flipped' : ''}">
                  <div class="hub-fc-face front">
                    <span class="tag">${esc(curCard.tag || 'Khái niệm')}</span>
                    <h4>${esc(curCard.front)}</h4>
                    <small class="muted">Nhấn để xem đáp án</small>
                  </div>
                  <div class="hub-fc-face back">
                    <span class="tag green">Đáp án</span>
                    <p>${esc(curCard.back)}</p>
                    <small class="muted">Nhấn để quay lại</small>
                  </div>
                </div>
              </div>
              <div class="hub-fc-controls">
                <button type="button" class="btn outline small" data-action="ailab-prev-card" ${hubState.cardIndex <= 0 ? 'disabled' : ''}>← Trước</button>
                <button type="button" class="btn ${hubState.masteredCards[hubState.cardIndex] ? 'primary' : 'outline'} small" data-action="ailab-master-card">${hubState.masteredCards[hubState.cardIndex] ? '✓ Đã thuộc' : 'Đánh dấu thuộc'}</button>
                <button type="button" class="btn outline small" data-action="ailab-next-card" ${hubState.cardIndex >= cards.length - 1 ? 'disabled' : ''}>Tiếp →</button>
              </div>
            ` : '<p class="muted">Chưa có thẻ.</p>'}
          </section>

          <section class="panel">
            <div class="panel-head">
              <h3>Trắc nghiệm nhanh</h3>
              <span class="tag ${scored === quiz.length && quiz.length ? 'green' : 'orange'}">${scored}/${quiz.length}</span>
            </div>
            <div class="hub-quiz-list">
              ${quiz.map((q, qIdx) => {
                const picked = hubState.quizAnswers[qIdx];
                return `<div class="hub-quiz-item">
                  <b>${esc(q.question)}</b>
                  <div class="hub-quiz-opts">
                    ${(q.options || []).map((opt, oIdx) => {
                      let cls = '';
                      if (picked !== undefined) {
                        if (oIdx === q.answerIndex) cls = 'correct';
                        else if (oIdx === picked) cls = 'wrong';
                      }
                      return `<button type="button" class="hub-quiz-opt ${cls}" data-action="ailab-quiz-pick" data-q="${qIdx}" data-o="${oIdx}" ${picked !== undefined ? 'disabled' : ''}><span>${['A', 'B', 'C', 'D'][oIdx] || '•'}.</span> ${esc(opt)}</button>`;
                    }).join('')}
                  </div>
                  ${picked !== undefined ? `<p class="hub-quiz-exp">${picked === q.answerIndex ? 'Chính xác. ' : 'Giải thích: '}${esc(q.explanation || '')}</p>` : ''}
                </div>`;
              }).join('')}
            </div>
            ${answeredCount > 0 ? `<button type="button" class="btn outline small" style="margin-top:12px" data-action="ailab-quiz-reset">${icon('refresh')}Làm lại</button>` : ''}
          </section>
        </div>
      </div>` : ''}
    ` : tab === 'decks' ? `
      <div class="notes-grid">
        ${decks.map(d => {
          let meta = { flashcards: [], quiz: [] };
          try { meta = JSON.parse(d.body); } catch {}
          return `<article class="note-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <span class="tag purple">${(meta.flashcards || []).length} thẻ · ${(meta.quiz || []).length} câu</span>
              <button type="button" class="icon-btn" data-action="ailab-delete-deck" data-id="${esc(d.id)}" aria-label="Xóa bộ thẻ">${icon('trash')}</button>
            </div>
            <h3>${esc(d.title)}</h3>
            <p>${esc((meta.summary || '').slice(0, 180))}</p>
            <footer style="display:flex;justify-content:space-between;align-items:center;margin-top:14px">
              <span>${date(d.updatedAt)}</span>
              <button type="button" class="btn primary small" data-action="ailab-open-deck" data-id="${esc(d.id)}">Ôn tập →</button>
            </footer>
          </article>`;
        }).join('') || `<div class="empty" style="grid-column:1/-1">${icon('folder')}<h3>Chưa có bộ thẻ đã lưu</h3><p>Các bộ học liệu bạn lưu sẽ hiển thị tại đây.</p></div>`}
      </div>
    ` : tab === 'code' ? `
      <div class="grid-two">
        <section class="panel">
          <h3>Soát lỗi &amp; tối ưu code</h3>
          <form id="ailab-code-form">
            <div class="field"><label for="ailab-lang">Ngôn ngữ</label><select id="ailab-lang" name="language">${[['csharp', 'C# / .NET 10'], ['python', 'Python / PyTorch'], ['javascript', 'JavaScript / TypeScript'], ['solidity', 'Solidity'], ['cpp', 'C / C++'], ['sql', 'SQL']].map(([k, n]) => `<option value="${k}" ${hubState.codeLang === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
            <div class="field"><label for="ailab-code-input">Đoạn code</label><textarea id="ailab-code-input" name="content" rows="10" maxlength="16000" required spellcheck="false" placeholder="Dán hàm hoặc class cần kiểm tra..."></textarea></div>
            <button type="submit" class="btn primary" ${hubState.aiBusy ? 'disabled' : ''}>${icon('spark')}${hubState.aiBusy ? 'Đang phân tích…' : 'Phân tích code'}</button>
          </form>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Kết quả</h3>${hubState.codeResult ? `<button type="button" class="btn outline small" data-action="hub-copy-raw" data-raw="${esc(hubState.codeResult)}">${icon('copy')}Sao chép</button>` : ''}</div>
          ${hubState.codeResult ? renderRichText(hubState.codeResult) : `<div class="empty">${icon('bolt')}<h3>Chưa có kết quả</h3><p>Nhập code bên trái để kiểm tra hiệu năng và lỗi tiềm ẩn.</p></div>`}
        </section>
      </div>
    ` : tab === 'council' ? `
      <section class="panel">
        <div class="panel-head">
          <h3>Hội đồng 4 góc nhìn</h3>
          <button type="button" class="btn outline small" data-action="voice-dictate" data-target="council-input">${icon('mic')}Giọng nói</button>
        </div>
        <form id="ailab-council-form">
          <div class="field"><label for="council-input">Vấn đề hoặc quyết định cần phân tích</label><textarea id="council-input" name="content" rows="4" required maxlength="8000" placeholder="VD: Nên đi sâu hướng AI Y khoa hay Backend .NET phân tán?"></textarea></div>
          <button type="submit" class="btn primary" ${hubState.aiBusy ? 'disabled' : ''}>${icon('spark')}${hubState.aiBusy ? 'Đang thảo luận…' : 'Phân tích đa chiều'}</button>
        </form>
      </section>
      ${hubState.councilData ? `<div style="margin-top:20px">
        <div class="grid-two">
          ${(hubState.councilData.advisors || []).map(adv => `<article class="panel" style="border-color:rgba(56,189,248,.28)">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px"><b>${esc(adv.role)}</b><span class="tag purple">${esc(adv.stance || 'Góc nhìn')}</span></div>
            <p style="margin:0;line-height:1.62">${esc(adv.analysis)}</p>
          </article>`).join('')}
        </div>
        <section class="panel" style="margin-top:18px;border-color:rgba(245,208,118,.5)">
          <span class="tag orange">PHÁN QUYẾT TỔNG HỢP</span>
          <h3 style="margin:10px 0 8px">${esc(hubState.councilData.verdict || '')}</h3>
          ${(hubState.councilData.actionSteps || []).length ? `<div class="hub-keypoints">${hubState.councilData.actionSteps.map((st, idx) => `<div class="hub-kp-item"><b>Bước ${idx + 1}:</b> ${esc(st)}</div>`).join('')}</div>` : ''}
        </section>
      </div>` : ''}
    ` : tab === 'interview' ? `
      <div class="grid-two">
        <section class="panel">
          <div class="panel-head"><h3>Luyện phỏng vấn kỹ thuật</h3><button type="button" class="btn outline small" data-action="iv-new-question" ${hubState.aiBusy ? 'disabled' : ''}>${icon('refresh')}Đổi câu hỏi</button></div>
          <div class="field"><label for="iv-track-select">Vị trí</label><select id="iv-track-select">
            <option value="dotnet-backend" ${hubState.ivTrack === 'dotnet-backend' ? 'selected' : ''}>Backend .NET 10</option>
            <option value="ai-ml" ${hubState.ivTrack === 'ai-ml' ? 'selected' : ''}>AI &amp; Deep Learning</option>
            <option value="data-eng" ${hubState.ivTrack === 'data-eng' ? 'selected' : ''}>Data Engineering</option>
            <option value="fullstack" ${hubState.ivTrack === 'fullstack' ? 'selected' : ''}>Full-Stack Web</option>
          </select></div>
          <div class="notice" style="margin:12px 0">
            <b>Câu hỏi:</b>
            <p style="margin:6px 0 6px;line-height:1.6">${esc(hubState.ivQuestion)}</p>
            <small class="muted">Gợi ý: ${esc(hubState.ivHint)}</small>
          </div>
          <form id="ailab-interview-form">
            <div class="field">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><label for="iv-answer-input" style="margin:0">Câu trả lời</label><button type="button" class="secret-tool-btn" data-action="voice-dictate" data-target="iv-answer-input">Nhập giọng nói</button></div>
              <textarea id="iv-answer-input" name="answer" rows="6" required maxlength="8000" placeholder="Trình bày hướng giải quyết của bạn..."></textarea>
            </div>
            <button type="submit" class="btn primary full-width" ${hubState.aiBusy ? 'disabled' : ''}>${icon('check')}${hubState.aiBusy ? 'Đang chấm…' : 'Chấm điểm'}</button>
          </form>
        </section>
        <section class="panel">
          <h3>Đánh giá</h3>
          ${hubState.ivEval ? `
            <div class="metric" style="margin-bottom:14px"><div class="metric-label">ĐIỂM SỐ</div><strong style="color:var(--green);font-size:2rem">${Number(hubState.ivEval.score) || 80} / 100</strong><small>${esc(hubState.ivEval.grade || '')}</small></div>
            <div class="hub-kp-item" style="margin-bottom:10px"><b>Điểm tốt:</b> ${esc(hubState.ivEval.strengths || '')}</div>
            <div class="hub-kp-item" style="margin-bottom:10px;border-color:rgba(251,191,36,.35)"><b>Cần bổ sung:</b> ${esc(hubState.ivEval.improvements || '')}</div>
            <div class="notice"><b>Đáp án tham khảo:</b><p style="margin:6px 0 0;line-height:1.6">${esc(hubState.ivEval.modelAnswer || '')}</p></div>
          ` : `<div class="empty">${icon('user')}<h3>Chưa nộp bài</h3><p>Trả lời câu hỏi bên trái để nhận điểm và gợi ý cải thiện.</p></div>`}
        </section>
      </div>
    ` : tab === 'planner' ? `
      <div class="grid-two">
        <section class="panel">
          <h3>Lập lịch làm việc hôm nay</h3>
          <form id="ailab-planner-form">
            <div class="field"><label for="planner-extra">Ưu tiên hoặc khung giờ bận (tùy chọn)</label><textarea id="planner-extra" name="extra" rows="4" maxlength="3000" placeholder="VD: 15h họp nhóm, sáng tập trung code..."></textarea></div>
            <button type="submit" class="btn primary full-width" ${hubState.aiBusy ? 'disabled' : ''}>${icon('calendar')}${hubState.aiBusy ? 'Đang xếp lịch…' : 'Lập lịch ngày'}</button>
          </form>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Lịch đề xuất</h3>${hubState.plannerResult ? `<button type="button" class="btn outline small" data-action="planner-save-note">${icon('note')}Lưu ghi chú</button>` : ''}</div>
          ${hubState.plannerResult ? renderRichText(hubState.plannerResult) : `<div class="empty">${icon('clock')}<h3>Chưa có lịch</h3><p>Tự động sắp xếp từ danh sách công việc và thói quen của bạn.</p></div>`}
        </section>
      </div>
    ` : `
      <div class="grid-two">
        <section class="panel">
          <h3>Soạn thảo nhanh</h3>
          <form id="ailab-writer-form">
            <div class="field"><label for="ailab-tpl">Mẫu văn bản</label><select id="ailab-tpl" name="template">
              <option value="email" ${hubState.writerTemplate === 'email' ? 'selected' : ''}>Email công việc</option>
              <option value="cv" ${hubState.writerTemplate === 'cv' ? 'selected' : ''}>Mô tả dự án CV (STAR)</option>
              <option value="explain" ${hubState.writerTemplate === 'explain' ? 'selected' : ''}>Giải thích khái niệm dễ hiểu</option>
              <option value="prompt" ${hubState.writerTemplate === 'prompt' ? 'selected' : ''}>Tối ưu câu lệnh Prompt</option>
            </select></div>
            <div class="field"><label for="ailab-writer-input">Ý chính</label><textarea id="ailab-writer-input" name="content" rows="8" maxlength="12000" required placeholder="Nhập các ý chính cần diễn đạt..."></textarea></div>
            <button type="submit" class="btn primary" ${hubState.aiBusy ? 'disabled' : ''}>${icon('spark')}${hubState.aiBusy ? 'Đang viết…' : 'Hoàn thiện'}</button>
          </form>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Bản hoàn chỉnh</h3>${hubState.writerResult ? `<div style="display:flex;gap:6px"><button type="button" class="btn outline small" data-action="ailab-writer-note">${icon('note')}Lưu ghi chú</button><button type="button" class="btn outline small" data-action="hub-copy-raw" data-raw="${esc(hubState.writerResult)}">${icon('copy')}Sao chép</button></div>` : ''}</div>
          ${hubState.writerResult ? renderRichText(hubState.writerResult) : `<div class="empty">${icon('edit')}<h3>Chưa có nội dung</h3><p>Chọn mẫu và nhập vài gạch đầu dòng bên trái.</p></div>`}
        </section>
      </div>
    `}
  </div>`;
}

// ============================================================================
// 3. TÚ DROP · TRẠM TRUYỀN FILE, ẢNH GỐC & CLIPBOARD QUA PIN 6 SỐ & QR (#drop)
// ============================================================================
export function dropView() {
  if (!dropLoaded && state.session?.user && typeof window !== 'undefined') {
    dropLoaded = true;
    refreshHubData('drop', true).then(() => { if (state.route === 'drop') ui?.render(); });
  }
  const created = hubState.dropResult;
  const claimed = hubState.claimedDrop;
  const origin = typeof location !== 'undefined' ? location.origin : '';
  const shareUrl = created ? `${origin}/app.html?drop=${created.pin}` : '';

  return `<div class="page-content">
    ${hubHeading('Tú Drop', 'Chuyển ảnh gốc, tệp và văn bản giữa các thiết bị qua mã 6 số.', `<button class="btn outline small" data-action="drop-refresh">${icon('refresh')}Làm mới</button>`)}

    <div class="grid-two">
      <section class="panel">
        <div class="panel-head"><h3>Gửi tệp hoặc văn bản</h3><span class="tag green">Giữ nguyên chất lượng</span></div>
        <form id="drop-create-form">
          <div class="field"><label for="drop-title">Tiêu đề (tùy chọn)</label><input id="drop-title" name="title" maxlength="140" placeholder="VD: Ảnh chụp / Báo cáo"></div>
          <label class="file-dropzone hub-dropzone" for="drop-file-input" id="drop-file-zone">
            ${icon('upload')}
            <div>
              <b id="drop-file-label">${hubState.stagedDropFile ? `✓ Đã chọn: ${esc(hubState.stagedDropFile.name)} (${fmtBytes(hubState.stagedDropFile.size)})` : 'Kéo thả ảnh / tệp vào đây (tối đa 11 MB)'}</b>
              <small>Không nén ảnh · Hoặc chỉ nhập văn bản bên dưới</small>
            </div>
            <input id="drop-file-input" name="file" type="file" hidden>
          </label>
          <div class="field" style="margin-top:12px"><label for="drop-text">Văn bản / Link / Code</label><textarea id="drop-text" name="textContent" rows="3" maxlength="60000" placeholder="Dán liên kết hoặc văn bản cần chuyển..."></textarea></div>
          <div class="two-fields">
            <div class="field"><label for="drop-ttl">Hết hạn sau</label><select id="drop-ttl" name="ttlMinutes">
              <option value="15">15 phút</option>
              <option value="60" selected>1 giờ</option>
              <option value="360">6 giờ</option>
              <option value="1440">24 giờ</option>
            </select></div>
            <div class="field"><label for="drop-pass">Mật khẩu (tùy chọn)</label><input id="drop-pass" name="password" type="password" maxlength="100" placeholder="Bỏ trống nếu mở nhanh"></div>
          </div>
          <label class="site-checkbox" style="margin-bottom:14px"><input type="checkbox" name="burnAfterRead" value="true">Tự hủy sau 1 lần nhận</label>
          <button type="submit" class="btn primary full-width">${icon('bolt')}Tạo mã PIN &amp; QR</button>
        </form>

        ${created ? `<div class="hub-drop-ticket">
          <div class="hub-drop-qr">${renderQrImgHtml(shareUrl, { displaySize: 148, fg: '#09122c', bg: '#ffffff' })}</div>
          <div class="hub-drop-pin-box">
            <span class="tag green">Sẵn sàng</span>
            <div class="hub-pin-digits">${esc(created.pin.slice(0, 3))} · ${esc(created.pin.slice(3))}</div>
            <p class="small-text muted" style="margin:4px 0 10px">Nhập mã này hoặc quét QR ở thiết bị nhận.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn primary small" data-action="hub-copy-raw" data-raw="${esc(created.pin)}">${icon('copy')}Copy PIN</button>
              <button type="button" class="btn outline small" data-action="hub-copy-raw" data-raw="${esc(shareUrl)}">${icon('link')}Copy Link</button>
              <button type="button" class="btn outline small" data-action="drop-qr-png" data-url="${esc(shareUrl)}" data-pin="${esc(created.pin)}">${icon('download')}Tải ảnh QR</button>
            </div>
          </div>
        </div>` : ''}
      </section>

      <section class="panel">
        <div class="panel-head"><h3>Nhận bằng mã 6 số</h3><span class="tag purple">Nhanh</span></div>
        <form id="drop-claim-form">
          <div class="field">
            <label for="drop-claim-pin">Mã PIN 6 số</label>
            <input id="drop-claim-pin" name="pin" inputmode="numeric" maxlength="9" required placeholder="482916" class="hub-pin-input">
          </div>
          ${hubState.dropPasswordPrompt ? `<div class="field"><label for="drop-claim-pass">Mật khẩu mở gói "${esc(hubState.dropPasswordPrompt.title)}"</label><input id="drop-claim-pass" name="password" type="password" required placeholder="Nhập mật khẩu..."></div>` : ''}
          <button type="submit" class="btn primary full-width">${icon('download')}Mở gói</button>
        </form>

        ${claimed ? `<div class="hub-claimed-box">
          <div class="panel-head">
            <div><span class="tag green">Đã mở</span><h4 style="margin:6px 0 0">${esc(claimed.title)}</h4><small class="muted">Từ ${esc(claimed.creatorName)}${claimed.burnAfterRead ? ' · Tự hủy sau lần nhận này' : ''}</small></div>
          </div>
          ${claimed.textContent ? `<div style="margin-top:12px"><pre class="rich-code" style="max-height:220px;overflow:auto"><code>${esc(claimed.textContent)}</code></pre><button type="button" class="btn outline small" data-action="hub-copy-raw" data-raw="${esc(claimed.textContent)}">${icon('copy')}Sao chép</button></div>` : ''}
          ${claimed.downloadUrl ? `<div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:14px;background:rgba(56,189,248,.1);border:1px solid rgba(56,189,248,.28)"><div><b>${esc(claimed.fileName)}</b><div class="small-text muted">${fmtBytes(claimed.fileSize)} · Bản gốc</div></div><a class="btn primary small" href="${esc(claimed.downloadUrl)}" download="${esc(claimed.fileName)}">${icon('download')}Tải về</a></div>` : ''}
        </div>` : `<div class="empty" style="margin-top:18px">${icon('bolt')}<h3>Nhập mã để nhận</h3><p>Gõ 6 chữ số từ thiết bị gửi để tải tệp hoặc sao chép văn bản.</p></div>`}
      </section>
    </div>

    <section class="panel" style="margin-top:20px">
      <div class="panel-head"><h3>Đang chia sẻ (${hubState.myDrops.length})</h3></div>
      ${hubState.myDrops.length ? `<div class="table-wrap"><table><thead><tr><th>Mã PIN</th><th>Nội dung</th><th>Bảo vệ</th><th>Hết hạn</th><th>Lượt nhận</th><th></th></tr></thead><tbody>
        ${hubState.myDrops.map(d => `<tr>
          <td><strong class="hub-pin-badge">${esc(d.pin)}</strong></td>
          <td><b>${esc(d.title)}</b><div class="small-text muted">${d.hasFile ? `${esc(d.fileName)} (${fmtBytes(d.fileSize)})` : ''}${d.hasFile && d.hasText ? ' · ' : ''}${d.hasText ? esc(d.textPreview) : ''}</div></td>
          <td>${d.hasPassword ? '<span class="tag purple">Mật khẩu</span> ' : ''}${d.burnAfterRead ? '<span class="tag orange">Tự hủy</span>' : '<span class="tag">Thường</span>'}</td>
          <td class="muted">${time(d.expiresAt)} · ${date(d.expiresAt)}</td>
          <td>${d.downloadCount}</td>
          <td style="text-align:right">
            <button type="button" class="btn outline small" data-action="drop-show-qr" data-pin="${esc(d.pin)}" data-title="${esc(d.title)}">QR</button>
            <button type="button" class="icon-btn" data-action="drop-delete" data-id="${esc(d.id)}" aria-label="Thu hồi">${icon('trash')}</button>
          </td>
        </tr>`).join('')}
      </tbody></table></div>` : `<p class="small-text muted" style="margin:0">Chưa có gói nào đang mở.</p>`}
    </section>
  </div>`;
}

// ============================================================================
// 4. STUDIO SÁNG TẠO · BẢNG TRẮNG KIẾN TRÚC & LIVE UI PLAYGROUND (#studio)
// ============================================================================
export function studioView() {
  const boards = (state.data?.records || []).filter(r => r.kind === 'whiteboard').sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  const snippets = (state.data?.records || []).filter(r => r.kind === 'snippet').sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  const tab = hubState.studioTab;

  if (typeof window !== 'undefined') {
    setTimeout(() => {
      if (state.route === 'studio') {
        if (hubState.studioTab === 'board') initWhiteboardCanvas();
        else updatePlaygroundPreview();
      }
    }, 20);
  }

  return `<div class="page-content">
    ${hubHeading('Bảng trắng & Live Code', 'Vẽ sơ đồ xuất PNG và chạy thử giao diện HTML/CSS/Markdown trực tiếp.', `<div class="filter-pills">
      <button type="button" class="timer-preset ${tab === 'board' ? 'active' : ''}" data-action="studio-tab" data-tab="board">Bảng trắng (${boards.length})</button>
      <button type="button" class="timer-preset ${tab === 'playground' ? 'active' : ''}" data-action="studio-tab" data-tab="playground">Live Code (${snippets.length})</button>
    </div>`)}

    ${tab === 'board' ? `
      <section class="panel hub-wb-panel">
        <div class="hub-wb-toolbar">
          <div class="filter-pills">
            ${[
              ['pen', 'Bút vẽ'],
              ['rect', 'Khối hộp'],
              ['circle', 'Hình tròn'],
              ['arrow', 'Mũi tên'],
              ['sticky', 'Giấy nhớ'],
              ['text', 'Chữ'],
              ['eraser', 'Tẩy']
            ].map(([k, label]) => `<button type="button" class="timer-preset ${hubState.wbTool === k ? 'active' : ''}" data-action="wb-tool" data-tool="${k}">${label}</button>`).join('')}
          </div>
          <div class="hub-wb-colors">
            ${['#38bdf8', '#a855f7', '#34d399', '#fbbf24', '#fb7185', '#f8fafc'].map(c => `<button type="button" class="hub-color-dot ${hubState.wbColor === c ? 'active' : ''}" style="background:${c}" data-action="wb-color" data-color="${c}" aria-label="Màu ${c}"></button>`).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-left:auto">
            <input id="wb-title-input" value="${esc(hubState.wbBoardTitle)}" maxlength="120" placeholder="Tên sơ đồ..." style="width:190px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--text)">
            <button type="button" class="btn outline small" data-action="wb-undo">Hoàn tác</button>
            <button type="button" class="btn outline small" data-action="wb-clear">Xóa</button>
            <button type="button" class="btn outline small" data-action="wb-export-png">${icon('download')}PNG</button>
            <button type="button" class="btn primary small" data-action="wb-save">${icon('check')}Lưu</button>
          </div>
        </div>
        <div class="hub-wb-canvas-wrap">
          <canvas id="hub-wb-canvas" width="1120" height="540"></canvas>
        </div>
        ${boards.length ? `<div class="hub-saved-strip"><b>Đã lưu:</b> ${boards.map(b => `<span class="hub-saved-chip"><button type="button" class="btn plain small" data-action="wb-open" data-id="${esc(b.id)}">${esc(b.title)}</button><button type="button" class="icon-btn" data-action="wb-delete" data-id="${esc(b.id)}" aria-label="Xóa sơ đồ">×</button></span>`).join('')}</div>` : ''}
      </section>
    ` : `
      <section class="panel">
        <div class="hub-wb-toolbar" style="margin-bottom:14px">
          <div class="filter-pills">
            <button type="button" class="timer-preset ${hubState.pgMode === 'ui' ? 'active' : ''}" data-action="pg-mode" data-mode="ui">HTML + CSS</button>
            <button type="button" class="timer-preset ${hubState.pgMode === 'markdown' ? 'active' : ''}" data-action="pg-mode" data-mode="markdown">Markdown</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-left:auto">
            <input id="pg-title-input" value="${esc(hubState.pgTitle)}" maxlength="120" placeholder="Tên bản lưu..." style="width:200px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--text)">
            <button type="button" class="btn outline small" data-action="pg-new">+ Mới</button>
            <button type="button" class="btn primary small" data-action="pg-save">${icon('folder')}Lưu</button>
          </div>
        </div>
        <div class="grid-two">
          <div>
            ${hubState.pgMode === 'ui' ? `
              <div class="field"><label for="pg-html-input">HTML / SVG</label><textarea id="pg-html-input" rows="8" spellcheck="false" class="hub-code-area">${esc(hubState.pgHtml)}</textarea></div>
              <div class="field"><label for="pg-css-input">CSS</label><textarea id="pg-css-input" rows="9" spellcheck="false" class="hub-code-area">${esc(hubState.pgCss)}</textarea></div>
            ` : `
              <div class="field"><label for="pg-md-input">Markdown</label><textarea id="pg-md-input" rows="17" spellcheck="false" class="hub-code-area">${esc(hubState.pgMd)}</textarea></div>
            `}
          </div>
          <div>
            <label style="display:block;font-weight:600;margin-bottom:8px;font-size:.88rem">Xem trước</label>
            <div id="pg-live-host" class="hub-pg-preview"></div>
          </div>
        </div>
        ${snippets.length ? `<div class="hub-saved-strip" style="margin-top:14px"><b>Đã lưu:</b> ${snippets.map(s => `<span class="hub-saved-chip"><button type="button" class="btn plain small" data-action="pg-open" data-id="${esc(s.id)}">${esc(s.title)}</button><button type="button" class="icon-btn" data-action="pg-delete" data-id="${esc(s.id)}" aria-label="Xóa snippet">×</button></span>`).join('')}</div>` : ''}
      </section>
    `}
  </div>`;
}

// ============================================================================
// 5. CỔNG ĐẶT LỊCH HẸN THÔNG MINH & BỨC TƯỜNG LƯU BÚT SỐ (#connect)
// ============================================================================
const TOPIC_LABELS = {
  project: 'Hợp tác dự án',
  tech: 'Trao đổi kỹ thuật',
  study: 'Học tập / Nghiên cứu',
  career: 'Cơ hội nghề nghiệp'
};

export function connectView() {
  if (!hubLoaded && state.session?.user && typeof window !== 'undefined') {
    hubLoaded = true;
    refreshHubData('connect', true).then(() => { if (state.route === 'connect') ui?.render(); });
  }
  const tab = hubState.connectTab;
  const isOwner = !!state.session?.isSiteOwner;
  const me = state.session?.user || { name: '', email: '' };
  const defaultSlot = new Date(Date.now() + 86400000);
  defaultSlot.setHours(10, 0, 0, 0);
  const defaultLocalIso = new Date(defaultSlot.getTime() - defaultSlot.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  return `<div class="page-content">
    ${hubHeading('Lịch hẹn & Lưu bút', 'Gửi lời nhắn kỷ niệm hoặc đặt lịch hẹn đồng bộ trực tiếp.', `<div class="filter-pills">
      <button type="button" class="timer-preset ${tab === 'guestbook' ? 'active' : ''}" data-action="connect-tab" data-tab="guestbook">Lưu bút (${hubState.guestbook.length})</button>
      <button type="button" class="timer-preset ${tab === 'booking' ? 'active' : ''}" data-action="connect-tab" data-tab="booking">Lịch hẹn (${hubState.bookings.length})</button>
    </div>`)}

    ${tab === 'guestbook' ? `
      <div class="hub-gb-layout">
        <section class="panel hub-gb-form-card">
          <h3>Viết lưu bút</h3>
          <form id="hub-guestbook-form">
            <div class="two-fields">
              <div class="field"><label for="gb-name">Tên của bạn</label><input id="gb-name" name="authorName" required maxlength="80" value="${esc(me.name || '')}" placeholder="VD: Minh Anh"></div>
              <div class="field"><label for="gb-badge">Vai trò</label><input id="gb-badge" name="badge" maxlength="40" placeholder="VD: Bạn học / Dev"></div>
            </div>
            <div class="field">
              <label>Biểu tượng &amp; Màu thẻ</label>
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <div class="filter-pills">${['✨', '🚀', '💎', '🔥', '🌸', '🎯'].map(m => `<button type="button" class="timer-preset ${hubState.gbMood === m ? 'active' : ''}" data-action="gb-mood" data-mood="${m}">${m}</button>`).join('')}</div>
                <div class="filter-pills">${[['gold', 'Vàng'], ['cyan', 'Ngọc'], ['violet', 'Tím'], ['emerald', 'Lục'], ['rose', 'Hồng']].map(([a, lbl]) => `<button type="button" class="timer-preset ${hubState.gbAccent === a ? 'active' : ''}" data-action="gb-accent" data-accent="${a}">${lbl}</button>`).join('')}</div>
              </div>
            </div>
            <div class="field"><label for="gb-msg">Lời nhắn</label><textarea id="gb-msg" name="message" rows="4" required maxlength="600" placeholder="Viết lời chúc hoặc kỷ niệm..."></textarea></div>
            <div class="field"><label for="gb-sig">Chữ ký (tùy chọn)</label><input id="gb-sig" name="signature" maxlength="60" placeholder="VD: — Minh Anh —"></div>
            <button type="submit" class="btn primary full-width">${icon('spark')}Gửi lưu bút</button>
          </form>
        </section>

        <div class="hub-gb-wall">
          ${hubState.guestbook.length ? hubState.guestbook.map(g => `
            <article class="hub-gb-card accent-${esc(g.accent || 'gold')} ${g.pinned ? 'pinned' : ''}">
              <header>
                <span class="hub-gb-mood">${esc(g.mood || '✨')}</span>
                <div>
                  <b>${esc(g.authorName)}</b>
                  <small>${esc(g.badge || 'Khách')} · ${date(g.createdAt)}</small>
                </div>
                ${g.pinned ? '<span class="tag orange" style="margin-left:auto">Ghim</span>' : ''}
              </header>
              <p>${esc(g.message)}</p>
              ${g.signature ? `<div class="hub-gb-sig">${esc(g.signature)}</div>` : ''}
              <footer>
                <button type="button" class="hub-like-btn" data-action="gb-like" data-id="${esc(g.id)}">❤️ <span>${g.likes || 0}</span></button>
                <div style="display:flex;gap:6px">
                  ${isOwner ? `<button type="button" class="btn outline small" data-action="gb-pin" data-id="${esc(g.id)}" data-pinned="${g.pinned ? 'false' : 'true'}">${g.pinned ? 'Bỏ ghim' : 'Ghim'}</button>` : ''}
                  ${(isOwner || (me.id && g.authorId === me.id)) ? `<button type="button" class="icon-btn" data-action="gb-delete" data-id="${esc(g.id)}" aria-label="Xóa lưu bút">${icon('trash')}</button>` : ''}
                </div>
              </footer>
            </article>
          `).join('') : `<div class="empty" style="grid-column:1/-1">${icon('heart')}<h3>Chưa có lưu bút</h3><p>Hãy để lại lời nhắn đầu tiên.</p></div>`}
        </div>
      </div>
    ` : `
      <div class="grid-two">
        <section class="panel">
          <h3>Đặt lịch hẹn</h3>
          <form id="hub-booking-form">
            <div class="two-fields">
              <div class="field"><label for="bk-name">Họ tên</label><input id="bk-name" name="guestName" required maxlength="100" value="${esc(me.name || '')}"></div>
              <div class="field"><label for="bk-email">Email</label><input id="bk-email" name="guestEmail" type="email" required maxlength="200" value="${esc(me.email || '')}" placeholder="ban@email.com"></div>
            </div>
            <div class="two-fields">
              <div class="field"><label for="bk-topic">Chủ đề</label><select id="bk-topic" name="topic">${Object.entries(TOPIC_LABELS).map(([k, lbl]) => `<option value="${k}">${lbl}</option>`).join('')}</select></div>
              <div class="field"><label for="bk-mode">Hình thức</label><select id="bk-mode" name="meetMode"><option value="online">Online (Meet / Zoom)</option><option value="coffee">Gặp trực tiếp</option></select></div>
            </div>
            <div class="two-fields">
              <div class="field"><label for="bk-start">Thời gian</label><input id="bk-start" name="slotStart" type="datetime-local" required value="${defaultLocalIso}"></div>
              <div class="field"><label for="bk-dur">Thời lượng</label><select id="bk-dur" name="durationMinutes"><option value="30" selected>30 phút</option><option value="45">45 phút</option><option value="60">60 phút</option></select></div>
            </div>
            <div class="field"><label for="bk-title">Tiêu đề</label><input id="bk-title" name="title" required maxlength="160" placeholder="VD: Trao đổi dự án Web AI"></div>
            <div class="field"><label for="bk-note">Ghi chú (tùy chọn)</label><textarea id="bk-note" name="note" rows="3" maxlength="1000" placeholder="Nội dung tóm tắt..."></textarea></div>
            <button type="submit" class="btn primary full-width">${icon('calendar')}Đặt lịch hẹn</button>
          </form>
          ${hubState.lastBookedIcs ? `<div class="notice" style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:10px"><span>✓ Đã đặt lịch <b>${esc(hubState.lastBookedTitle)}</b></span><button type="button" class="btn outline small" data-action="bk-download-last-ics">${icon('download')}Tải .ICS</button></div>` : ''}
        </section>

        <section class="panel">
          <div class="panel-head"><h3>${isOwner ? 'Danh sách lịch hẹn' : 'Lịch hẹn của bạn'}</h3><button type="button" class="btn outline small" data-action="bk-refresh">${icon('refresh')}Làm mới</button></div>
          ${hubState.bookings.length ? `<div class="hub-bk-list">${hubState.bookings.map(b => `
            <article class="hub-bk-card">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
                <div>
                  <span class="tag ${b.status === 'approved' ? 'green' : b.status === 'declined' ? 'red' : 'orange'}">${b.status === 'approved' ? 'Đã duyệt' : b.status === 'declined' ? 'Từ chối' : 'Chờ duyệt'}</span>
                  <span class="tag">${esc(TOPIC_LABELS[b.topic] || b.topic)}</span>
                  <h4 style="margin:8px 0 4px">${esc(b.title)}</h4>
                  <small class="muted">${date(b.slotStart)} · ${time(b.slotStart)} (${b.durationMinutes}p) · ${b.meetMode === 'coffee' ? 'Trực tiếp' : 'Online'}</small>
                  <div class="small-text muted">${esc(b.guestName)} (${esc(b.guestEmail)})</div>
                </div>
                <button type="button" class="btn outline small" data-action="bk-ics" data-id="${esc(b.id)}">.ICS</button>
              </div>
              ${b.note ? `<p class="small-text" style="margin:8px 0 0">${esc(b.note)}</p>` : ''}
              ${b.ownerReply ? `<div class="hub-owner-reply"><b>Phản hồi:</b> ${esc(b.ownerReply)}</div>` : ''}
              ${isOwner ? `<div class="hub-bk-admin-bar">
                <input id="bk-reply-${esc(b.id)}" value="${esc(b.ownerReply || '')}" maxlength="500" placeholder="Lời nhắn hoặc link họp...">
                <button type="button" class="btn primary small" data-action="bk-status" data-id="${esc(b.id)}" data-status="approved">Duyệt</button>
                <button type="button" class="btn outline small" data-action="bk-status" data-id="${esc(b.id)}" data-status="declined">Từ chối</button>
                <button type="button" class="icon-btn" data-action="bk-delete" data-id="${esc(b.id)}" aria-label="Xóa lịch hẹn">${icon('trash')}</button>
              </div>` : `<div style="margin-top:8px;text-align:right"><button type="button" class="btn plain small" data-action="bk-delete" data-id="${esc(b.id)}">Hủy hẹn</button></div>`}
            </article>
          `).join('')}</div>` : `<div class="empty">${icon('calendar')}<h3>Chưa có lịch hẹn</h3><p>Các cuộc hẹn đã đặt sẽ hiển thị ở đây.</p></div>`}
        </section>
      </div>
    `}
  </div>`;
}

// ============================================================================
// 6. TRẠM CÔNG CỤ ĐA NĂNG "ALL-IN-ONE" (#tools)
// ============================================================================
function computeSplitSettlements(members, expenses) {
  const cleanMembers = [...new Set(members.map(m => m.trim()).filter(Boolean))];
  if (cleanMembers.length < 2) return { total: 0, perHead: 0, transfers: [] };
  const total = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const perHead = total / cleanMembers.length;
  const paid = Object.fromEntries(cleanMembers.map(m => [m, 0]));
  for (const e of expenses) {
    if (paid[e.payer] !== undefined) paid[e.payer] += Number(e.amount) || 0;
  }
  const debtors = [], creditors = [];
  for (const m of cleanMembers) {
    const net = paid[m] - perHead;
    if (net < -1) debtors.push({ name: m, amt: -net });
    else if (net > 1) creditors.push({ name: m, amt: net });
  }
  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);
  const transfers = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const move = Math.min(debtors[i].amt, creditors[j].amt);
    if (move >= 100) transfers.push({ from: debtors[i].name, to: creditors[j].name, amount: Math.round(move) });
    debtors[i].amt -= move;
    creditors[j].amt -= move;
    if (debtors[i].amt < 1) i++;
    if (creditors[j].amt < 1) j++;
  }
  return { total, perHead: Math.round(perHead), transfers };
}

function score10ToGpa4(s) {
  const v = Number(s) || 0;
  if (v >= 8.5) return [4.0, 'A'];
  if (v >= 8.0) return [3.5, 'B+'];
  if (v >= 7.0) return [3.0, 'B'];
  if (v >= 6.5) return [2.5, 'C+'];
  if (v >= 5.5) return [2.0, 'C'];
  if (v >= 5.0) return [1.5, 'D+'];
  if (v >= 4.0) return [1.0, 'D'];
  return [0.0, 'F'];
}

export function superToolsView(timerTextFn) {
  const focusRows = (state.data?.records || []).filter(r => r.kind === 'focus').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const preset = state.timerPreset || 25;
  const tab = hubState.toolTab;
  const show = key => tab === 'all' || tab === key;

  const split = computeSplitSettlements(hubState.splitMembers, hubState.splitExpenses);

  let totalCredits = 0, weighted4 = 0, weighted10 = 0;
  for (const c of hubState.gpaCourses) {
    const cr = Math.max(0, Number(c.credits) || 0);
    const [g4] = score10ToGpa4(c.score10);
    totalCredits += cr;
    weighted4 += cr * g4;
    weighted10 += cr * (Number(c.score10) || 0);
  }
  const gpa4 = totalCredits ? (weighted4 / totalCredits) : 0;
  const gpa10 = totalCredits ? (weighted10 / totalCredits) : 0;
  const rank = gpa4 >= 3.6 ? 'Xuất sắc 🏆' : gpa4 >= 3.2 ? 'Giỏi 🌟' : gpa4 >= 2.5 ? 'Khá 👍' : gpa4 >= 2.0 ? 'Trung bình' : 'Cần cố gắng';
  const remCr = Math.max(1, Number(hubState.gpaRemainCredits) || 15);
  const neededGpa4 = ((Number(hubState.gpaTarget) || 3.6) * (totalCredits + remCr) - weighted4) / remCr;

  return `<div class="page-content">
    ${hubHeading('Công cụ', 'Tính toán nhanh, xử lý ảnh, mã QR và tiện ích lập trình.', `<div class="filter-pills">
      ${[
        ['all', 'Tất cả'],
        ['split', 'Chia tiền'],
        ['gpa', 'GPA'],
        ['image', 'Nén ảnh'],
        ['qr', 'Mã QR'],
        ['dev', 'Dev'],
        ['focus', 'Pomodoro']
      ].map(([k, lbl]) => `<button type="button" class="timer-preset ${tab === k ? 'active' : ''}" data-action="tool-tab" data-tab="${k}">${lbl}</button>`).join('')}
    </div>`)}

    <div class="tool-grid">
      ${show('split') ? `<section class="panel" style="grid-column:1/-1">
        <div class="panel-head">
          <h3>Chia tiền nhóm</h3>
          <button type="button" class="btn outline small" data-action="split-copy">${icon('copy')}Sao chép kết quả</button>
        </div>
        <div class="grid-two">
          <div>
            <div class="field"><label for="split-members-inp">Thành viên (cách bằng dấu phẩy)</label><input id="split-members-inp" value="${esc(hubState.splitMembers.join(', '))}" placeholder="VD: Tú, Minh, Lan"></div>
            <form id="split-add-form" class="hub-inline-form">
              <input name="title" required maxlength="80" placeholder="Khoản chi">
              <select name="payer">${hubState.splitMembers.map(m => `<option value="${esc(m)}">${esc(m)} trả</option>`).join('')}</select>
              <input name="amount" type="number" min="1000" step="1000" required placeholder="Số tiền (VNĐ)">
              <button type="submit" class="btn primary small">+ Thêm</button>
            </form>
            <div style="margin-top:10px">
              ${hubState.splitExpenses.map(e => `<div class="list-row" style="padding:8px 0"><div><b>${esc(e.title)}</b> <small class="muted">· ${esc(e.payer)} chi</small></div><div style="display:flex;align-items:center;gap:8px"><b>${money(e.amount)}</b><button type="button" class="icon-btn" data-action="split-del" data-id="${esc(e.id)}" aria-label="Xóa khoản chi">×</button></div></div>`).join('')}
            </div>
          </div>
          <div class="hub-split-summary">
            <div class="two-fields" style="margin-bottom:12px">
              <div class="metric" style="padding:14px"><span>Tổng chi</span><strong>${money(split.total)}</strong></div>
              <div class="metric" style="padding:14px"><span>Mỗi người</span><strong>${money(split.perHead)}</strong></div>
            </div>
            <b>Chuyển khoản tối ưu (${split.transfers.length} lượt):</b>
            <div style="margin-top:10px">
              ${split.transfers.length ? split.transfers.map(tr => `<div class="hub-transfer-row"><b>${esc(tr.from)}</b> <span>→</span> <b>${esc(tr.to)}</b> <strong style="margin-left:auto;color:var(--green)">${money(tr.amount)}</strong></div>`).join('') : '<p class="small-text muted">Đã cân bằng.</p>'}
            </div>
          </div>
        </div>
      </section>` : ''}

      ${show('gpa') ? `<section class="panel" style="grid-column:1/-1">
        <div class="panel-head">
          <h3>Tính GPA đại học</h3>
          <span class="tag green">${rank}</span>
        </div>
        <div class="grid-two">
          <div>
            <form id="gpa-add-form" class="hub-inline-form">
              <input name="name" required maxlength="100" placeholder="Tên môn học...">
              <input name="credits" type="number" min="1" max="15" value="3" required style="max-width:82px" title="Số tín chỉ">
              <input name="score10" type="number" min="0" max="10" step="0.1" required placeholder="Điểm hệ 10" style="max-width:115px">
              <button type="submit" class="btn primary small">+ Môn</button>
            </form>
            <div style="margin-top:10px;max-height:240px;overflow:auto">
              ${hubState.gpaCourses.map(c => {
                const [g4, letter] = score10ToGpa4(c.score10);
                return `<div class="list-row" style="padding:8px 0"><div><b>${esc(c.name)}</b><small class="muted">${c.credits} TC · Hệ 10: ${c.score10}</small></div><div style="display:flex;align-items:center;gap:8px"><span class="tag purple">${letter} (${g4.toFixed(1)})</span><button type="button" class="icon-btn" data-action="gpa-del" data-id="${esc(c.id)}">×</button></div></div>`;
              }).join('')}
            </div>
          </div>
          <div>
            <div class="two-fields" style="margin-bottom:12px">
              <div class="metric" style="padding:14px"><span>GPA Hệ 4.0 (${totalCredits} TC)</span><strong>${gpa4.toFixed(2)} / 4.0</strong></div>
              <div class="metric" style="padding:14px"><span>Hệ 10</span><strong>${gpa10.toFixed(2)} / 10</strong></div>
            </div>
            <div class="two-fields">
              <div class="field"><label for="gpa-target">Mục tiêu GPA 4.0</label><input id="gpa-target" type="number" step="0.05" min="2" max="4" value="${hubState.gpaTarget}"></div>
              <div class="field"><label for="gpa-rem">Tín chỉ còn lại</label><input id="gpa-rem" type="number" min="1" max="150" value="${hubState.gpaRemainCredits}"></div>
            </div>
            <div class="notice" id="gpa-goal-box" style="margin-top:6px">${neededGpa4 <= 0 ? 'Đã đạt mục tiêu.' : neededGpa4 > 4 ? `Cần trung bình <b>${neededGpa4.toFixed(2)}/4.0</b> (cần học cải thiện thêm).` : `Trong <b>${remCr} tín chỉ</b> tới, cần đạt tối thiểu <b>${neededGpa4.toFixed(2)} / 4.0</b> để đạt mốc <b>${hubState.gpaTarget}</b>.`}</div>
          </div>
        </div>
      </section>` : ''}

      ${show('image') ? `<section class="panel">
        <div class="panel-head"><h3>Nén &amp; đổi đuôi ảnh</h3><span class="tag green">Cục bộ</span></div>
        <label class="file-dropzone" for="tool-img-input" style="padding:16px">
          ${icon('upload')}
          <div><b>Chọn ảnh từ máy</b><small>PNG, JPG, WebP</small></div>
          <input id="tool-img-input" type="file" accept="image/*" hidden>
        </label>
        <div class="two-fields" style="margin-top:12px">
          <div class="field"><label for="tool-img-fmt">Định dạng</label><select id="tool-img-fmt"><option value="image/webp">WebP</option><option value="image/jpeg">JPEG (.jpg)</option><option value="image/png">PNG (.png)</option></select></div>
          <div class="field"><label for="tool-img-q">Chất lượng (<span id="tool-img-q-val">86</span>%)</label><input id="tool-img-q" type="range" min="20" max="100" value="86"></div>
        </div>
        ${hubState.imgInfo ? `<div class="notice" style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:10px"><div><b>${esc(hubState.imgInfo.outName)}</b><div class="small-text muted">${fmtBytes(hubState.imgInfo.origSize)} → <b>${fmtBytes(hubState.imgInfo.newSize)}</b> (${hubState.imgInfo.savedPct}%)</div></div><a class="btn primary small" href="${esc(hubState.imgInfo.url)}" download="${esc(hubState.imgInfo.outName)}">${icon('download')}Tải về</a></div>` : ''}
      </section>` : ''}

      ${show('qr') ? `<section class="panel">
        <div class="panel-head"><h3>Tạo mã QR</h3><span class="tag green">PNG · HD</span></div>
        <div class="field"><label for="qr-studio-text">Nội dung hoặc liên kết</label><input id="qr-studio-text" value="${esc(hubState.qrText)}" maxlength="240" placeholder="https://..."></div>
        <div class="two-fields">
          <div class="field"><label for="qr-fg">Màu nét</label><input id="qr-fg" type="color" value="${esc(hubState.qrFg)}" style="height:40px;padding:4px"></div>
          <div class="field"><label for="qr-bg">Màu nền</label><input id="qr-bg" type="color" value="${esc(hubState.qrBg)}" style="height:40px;padding:4px"></div>
        </div>
        <div style="display:flex;align-items:center;gap:16px;margin-top:8px;flex-wrap:wrap">
          <div id="qr-studio-preview" class="hub-qr-box">${renderQrImgHtml(hubState.qrText, { fg: hubState.qrFg, bg: hubState.qrBg, displaySize: 136 })}</div>
          <div style="display:grid;gap:8px;flex:1;min-width:150px">
            <button type="button" class="btn primary small" data-action="qr-download-png">${icon('download')}Tải ảnh .PNG</button>
            <button type="button" class="btn outline small" data-action="qr-copy-png">${icon('copy')}Sao chép ảnh</button>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn plain small" data-action="qr-wifi-preset">Mẫu Wi-Fi</button>
              <button type="button" class="btn plain small" data-action="qr-download-svg">Tải .SVG</button>
            </div>
          </div>
        </div>
      </section>` : ''}

      ${show('focus') ? `<section class="panel">
        <div class="panel-head"><h3>Đồng hồ Pomodoro</h3><span class="tag">${preset} PHÚT</span></div>
        <div class="timer-presets">${[[15, '15 phút'], [25, '25 phút'], [45, '45 phút'], [5, 'Nghỉ 5p']].map(([m, label]) => `<button type="button" class="timer-preset ${preset === m ? 'active' : ''}" data-action="timer-preset" data-minutes="${m}">${label}</button>`).join('')}</div>
        <div class="timer" id="focus-timer">${timerTextFn()}</div>
        <div class="timer-controls">
          <button class="btn primary" data-action="timer-toggle">${icon(state.timerRunning ? 'pause' : 'play')}${state.timerRunning ? 'Tạm dừng' : 'Bắt đầu'}</button>
          <button class="btn outline" data-action="timer-reset">${icon('refresh')}Đặt lại</button>
        </div>
        <p class="small-text muted" style="margin:14px 0 0;text-align:center" id="timer-status">${state.timerRunning ? 'Đang chạy.' : 'Giữ nguyên thời gian khi chuyển trang.'}</p>
        ${focusRows.length ? `<div style="margin-top:14px;border-top:1px solid var(--line);padding-top:10px"><small class="muted">${focusRows.length} phiên hoàn thành</small>${focusRows.slice(0, 3).map(r => `<div class="list-row" style="padding:6px 0"><span>${esc(r.title)}</span><small class="right">${shortTime(r.date || r.createdAt)}</small></div>`).join('')}</div>` : ''}
      </section>` : ''}

      ${show('dev') ? `<section class="panel">
        <h3>JSON · CSV · JWT</h3>
        <textarea id="json-tool" rows="6" placeholder='{"duAn": "Tú Space"} hoặc chuỗi JWT eyJ...' aria-label="JSON hoặc JWT" spellcheck="false"></textarea>
        <p id="json-status" class="muted small-text" style="margin-top:10px">Xử lý trực tiếp trên trình duyệt.</p>
        <div class="page-actions" style="flex-wrap:wrap">
          <button class="btn outline small" data-action="json-format">${icon('note')}Định dạng JSON</button>
          <button class="btn outline small" data-action="json-csv">${icon('download')}Xuất CSV</button>
          <button class="btn outline small" data-action="jwt-decode">${icon('lock')}Giải mã JWT</button>
        </div>
      </section>

      <section class="panel" style="grid-column:1/-1">
        <div class="panel-head"><h3>So sánh văn bản / code</h3><button type="button" class="btn primary small" data-action="run-diff">So sánh</button></div>
        <div class="grid-two">
          <div class="field"><label for="diff-left">Bản gốc (A)</label><textarea id="diff-left" rows="5" spellcheck="false" class="hub-code-area">${esc(hubState.diffLeft)}</textarea></div>
          <div class="field"><label for="diff-right">Bản mới (B)</label><textarea id="diff-right" rows="5" spellcheck="false" class="hub-code-area">${esc(hubState.diffRight)}</textarea></div>
        </div>
        ${hubState.diffOutput ? `<div class="hub-diff-box">${hubState.diffOutput}</div>` : ''}
      </section>

      <section class="panel">
        <h3>Văn bản &amp; Base64</h3>
        <textarea id="text-tool" rows="5" placeholder="Nhập văn bản cần chuẩn hóa hoặc Base64..." aria-label="Văn bản cần xử lý"></textarea>
        <div class="stats-inline"><span id="text-count">0 từ · 0 ký tự</span></div>
        <div class="page-actions" style="flex-wrap:wrap">
          <button class="btn outline small" data-action="text-clean">Gọn khoảng trắng</button>
          <button class="btn outline small" data-action="text-upper">IN HOA</button>
          <button class="btn outline small" data-action="text-titlecase">Hoa Đầu Từ</button>
          <button class="btn outline small" data-action="text-b64-enc">Base64 Hóa</button>
          <button class="btn outline small" data-action="text-b64-dec">Giải Base64</button>
          <button class="btn outline small" data-action="text-copy">${icon('copy')}Sao chép</button>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h3>Mật khẩu · UUID &amp; SHA-256</h3><span class="tag green">WebCrypto</span></div>
        <div class="webhook-copy-row" style="margin-bottom:10px">
          <input id="gen-pass-output" readonly value="${esc(state.generatedPass || hubState.uuidOutput || 'Nhấn nút để tạo khóa hoặc UUID')}" aria-label="Mật khẩu hoặc UUID">
          <button class="btn outline small" data-action="gen-pass-16">Pass 16</button>
          <button class="btn primary small" data-action="gen-pass-24">Pass 24</button>
          <button class="btn outline small" data-action="gen-uuid">UUID v4</button>
          <button class="btn outline small" data-action="gen-pass-copy">${icon('copy')}</button>
        </div>
        <div class="webhook-copy-row">
          <input id="sha-input" placeholder="Chuỗi cần băm SHA-256..." maxlength="2000">
          <button type="button" class="btn outline small" data-action="run-sha256">SHA-256</button>
        </div>
        ${hubState.shaOutput ? `<code style="display:block;margin-top:8px;padding:8px;border-radius:8px;background:var(--bg);word-break:break-all;font-size:.78rem">${esc(hubState.shaOutput)}</code>` : ''}
      </section>

      <section class="panel" style="grid-column:1/-1">
        <div class="panel-head"><h3>Kiểm thử Regex</h3><span class="tag purple">Trực tiếp</span></div>
        <div class="two-fields">
          <div class="field"><label for="rx-pattern">Biểu thức</label><input id="rx-pattern" value="${esc(hubState.regexPattern)}" spellcheck="false" class="hub-code-area"></div>
          <div class="field"><label for="rx-flags">Cờ (g, i, m, u)</label><input id="rx-flags" value="${esc(hubState.regexFlags)}" maxlength="6" class="hub-code-area"></div>
        </div>
        <div class="field"><label for="rx-sample">Chuỗi kiểm thử</label><textarea id="rx-sample" rows="2" spellcheck="false">${esc(hubState.regexSample)}</textarea></div>
        <div class="notice" id="rx-result-box">${renderRegexNoticeHtml()}</div>
      </section>` : ''}
    </div>
  </div>`;
}

function renderRegexNoticeHtml() {
  try {
    const re = new RegExp(hubState.regexPattern, hubState.regexFlags.includes('g') ? hubState.regexFlags : hubState.regexFlags + 'g');
    const matches = [...hubState.regexSample.matchAll(re)].map(m => m[0]);
    return matches.length
      ? `✓ Khớp <b>${matches.length}</b> kết quả: ${matches.slice(0, 10).map(m => `<span class="tag green">${esc(m)}</span>`).join(' ')}`
      : 'Chưa có kết quả khớp.';
  } catch (err) {
    return `<span style="color:#fca5a5">✕ Lỗi Regex: ${esc(err.message)}</span>`;
  }
}

function updateGpaGoalInPlace() {
  const box = document.querySelector('#gpa-goal-box');
  if (!box) return;
  let totalCredits = 0, weighted4 = 0;
  for (const c of hubState.gpaCourses) {
    const cr = Math.max(0, Number(c.credits) || 0);
    const [g4] = score10ToGpa4(c.score10);
    totalCredits += cr;
    weighted4 += cr * g4;
  }
  const remCr = Math.max(1, Number(hubState.gpaRemainCredits) || 15);
  const neededGpa4 = ((Number(hubState.gpaTarget) || 3.6) * (totalCredits + remCr) - weighted4) / remCr;
  box.innerHTML = neededGpa4 <= 0
    ? 'Đã đạt mục tiêu.'
    : neededGpa4 > 4
    ? `Cần trung bình <b>${neededGpa4.toFixed(2)}/4.0</b> (cần học cải thiện thêm).`
    : `Trong <b>${remCr} tín chỉ</b> tới, cần đạt tối thiểu <b>${neededGpa4.toFixed(2)} / 4.0</b> để đạt mốc <b>${hubState.gpaTarget}</b>.`;
}

// ============================================================================
// WHITEBOARD CANVAS & LIVE PLAYGROUND RUNTIME
// ============================================================================
let wbDrawing = false, wbStart = null, wbCurrentStroke = null;

function drawWhiteboard() {
  const canvas = document.querySelector('#hub-wb-canvas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const isLight = typeof document !== 'undefined' && document.body && !document.body.classList.contains('dark');
  ctx.fillStyle = isLight ? '#f8fafc' : '#090f24';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle architectural dot grid
  ctx.fillStyle = isLight ? 'rgba(71, 85, 105, 0.2)' : 'rgba(148, 163, 184, 0.16)';
  for (let x = 24; x < canvas.width; x += 28) {
    for (let y = 24; y < canvas.height; y += 28) {
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  const allItems = wbCurrentStroke ? [...hubState.wbItems, wbCurrentStroke] : hubState.wbItems;
  for (const it of allItems) {
    ctx.save();
    const rawCol = it.color || '#38bdf8';
    const ink = isLight && rawCol.toLowerCase() === '#f8fafc' ? '#0f172a' : rawCol;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = it.size || 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (it.type === 'pen' && it.points?.length > 1) {
      ctx.beginPath();
      ctx.moveTo(it.points[0][0], it.points[0][1]);
      for (let i = 1; i < it.points.length; i++) ctx.lineTo(it.points[i][0], it.points[i][1]);
      ctx.stroke();
    } else if (it.type === 'rect') {
      ctx.fillStyle = ink + '1f';
      ctx.beginPath();
      ctx.roundRect?.(it.x, it.y, it.w, it.h, 10) || ctx.rect(it.x, it.y, it.w, it.h);
      ctx.fill();
      ctx.stroke();
    } else if (it.type === 'circle') {
      const rx = Math.abs(it.w) / 2, ry = Math.abs(it.h) / 2;
      ctx.fillStyle = ink + '1f';
      ctx.beginPath();
      ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (it.type === 'arrow') {
      const angle = Math.atan2(it.y2 - it.y1, it.x2 - it.x1);
      ctx.beginPath();
      ctx.moveTo(it.x1, it.y1);
      ctx.lineTo(it.x2, it.y2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(it.x2, it.y2);
      ctx.lineTo(it.x2 - 14 * Math.cos(angle - Math.PI / 6), it.y2 - 14 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(it.x2 - 14 * Math.cos(angle + Math.PI / 6), it.y2 - 14 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    } else if (it.type === 'sticky') {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.92)';
      ctx.beginPath();
      ctx.roundRect?.(it.x, it.y, 175, 96, 10) || ctx.rect(it.x, it.y, 175, 96);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 14px system-ui, sans-serif';
      const words = String(it.text || 'Ghi chú').split(' ');
      let line = '', yy = it.y + 26;
      for (const w of words) {
        if ((line + w).length > 22) { ctx.fillText(line, it.x + 12, yy); line = w + ' '; yy += 20; }
        else line += w + ' ';
      }
      if (line) ctx.fillText(line, it.x + 12, yy);
    } else if (it.type === 'text') {
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.fillText(String(it.text || ''), it.x, it.y);
    }
    ctx.restore();
  }
}

function initWhiteboardCanvas() {
  const canvas = document.querySelector('#hub-wb-canvas');
  if (!canvas || canvas.dataset.bound === '1') { drawWhiteboard(); return; }
  canvas.dataset.bound = '1';
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    return [
      Math.round((e.clientX - r.left) * (canvas.width / Math.max(1, r.width))),
      Math.round((e.clientY - r.top) * (canvas.height / Math.max(1, r.height)))
    ];
  };
  const eraseAt = (x, y) => {
    const before = hubState.wbItems.length;
    hubState.wbItems = hubState.wbItems.filter(it => {
      if (it.type === 'pen' && it.points?.length) {
        return !it.points.some(([px, py]) => Math.hypot(px - x, py - y) <= 18);
      }
      if (it.type === 'arrow') {
        const mx = (it.x1 + it.x2) / 2, my = (it.y1 + it.y2) / 2;
        return Math.hypot(it.x1 - x, it.y1 - y) > 20 && Math.hypot(it.x2 - x, it.y2 - y) > 20 && Math.hypot(mx - x, my - y) > 22;
      }
      if (it.type === 'sticky') {
        return !(x >= it.x && x <= it.x + 175 && y >= it.y && y <= it.y + 96);
      }
      if (it.type === 'text') {
        return !(x >= it.x - 10 && x <= it.x + 180 && y >= it.y - 24 && y <= it.y + 10);
      }
      const rx = Math.min(it.x, it.x + (it.w || 0)) - 10, rw = Math.abs(it.w || 0) + 20;
      const ry = Math.min(it.y, it.y + (it.h || 0)) - 10, rh = Math.abs(it.h || 0) + 20;
      return !(x >= rx && x <= rx + rw && y >= ry && y <= ry + rh);
    });
    if (hubState.wbItems.length !== before) drawWhiteboard();
  };
  canvas.addEventListener('pointerdown', e => {
    const [x, y] = pos(e);
    if (hubState.wbTool === 'sticky' || hubState.wbTool === 'text') {
      const label = hubState.wbTool === 'sticky' ? 'Nội dung giấy nhớ Sticky:' : 'Nội dung nhãn chữ:';
      ui.modal('Thêm ghi chú lên Bảng trắng', `<form id="wb-text-modal-form" data-x="${x}" data-y="${y}" data-type="${hubState.wbTool}"><div class="field"><label>${label}</label><input name="text" required maxlength="120" placeholder="Nhập nội dung..."></div><div class="modal-footer"><button type="button" class="btn outline" data-action="close-modal">Hủy</button><button type="submit" class="btn primary">Đặt lên bảng</button></div></form>`);
      return;
    }
    wbDrawing = true;
    wbStart = [x, y];
    canvas.setPointerCapture?.(e.pointerId);
    if (hubState.wbTool === 'eraser') { wbCurrentStroke = null; eraseAt(x, y); return; }
    if (hubState.wbTool === 'pen') wbCurrentStroke = { type: 'pen', color: hubState.wbColor, size: hubState.wbSize, points: [[x, y]] };
    else if (hubState.wbTool === 'arrow') wbCurrentStroke = { type: 'arrow', color: hubState.wbColor, size: hubState.wbSize, x1: x, y1: y, x2: x, y2: y };
    else wbCurrentStroke = { type: hubState.wbTool, color: hubState.wbColor, size: hubState.wbSize, x, y, w: 0, h: 0 };
  });
  canvas.addEventListener('pointermove', e => {
    if (!wbDrawing) return;
    const [x, y] = pos(e);
    if (hubState.wbTool === 'eraser') { eraseAt(x, y); return; }
    if (!wbCurrentStroke) return;
    if (wbCurrentStroke.type === 'pen') wbCurrentStroke.points.push([x, y]);
    else if (wbCurrentStroke.type === 'arrow') { wbCurrentStroke.x2 = x; wbCurrentStroke.y2 = y; }
    else { wbCurrentStroke.w = x - wbStart[0]; wbCurrentStroke.h = y - wbStart[1]; }
    drawWhiteboard();
  });
  const finish = () => {
    if (!wbDrawing) return;
    wbDrawing = false;
    if (wbCurrentStroke) {
      hubState.wbItems.push(wbCurrentStroke);
      wbCurrentStroke = null;
      drawWhiteboard();
    }
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  drawWhiteboard();
}

const FORBIDDEN_PREVIEW_TAGS = new Set([
  'SCRIPT', 'IFRAME', 'FRAME', 'FRAMESET', 'OBJECT', 'EMBED', 'APPLET',
  'META', 'BASE', 'LINK', 'FORM', 'NOSCRIPT', 'TEMPLATE'
]);

function sanitizePreviewCss(rawCss) {
  return String(rawCss || '')
    .replace(/<\/?style/gi, '')
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/expression\s*\(/gi, 'noop(')
    .replace(/url\s*\(\s*(['"]?)\s*(?!data:image\/|#)/gi, 'url($1about:blank#');
}

function sanitizePreviewHtml(raw) {
  const src = String(raw || '');
  if (typeof DOMParser === 'undefined') {
    return src
      .replace(/<(script|iframe|object|embed|meta|base|link|form)\b[\s\S]*?>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(javascript|vbscript|data)\s*:/gi, '');
  }
  const doc = new DOMParser().parseFromString(`<body>${src}</body>`, 'text/html');
  const walk = root => {
    for (const child of [...root.children]) {
      if (FORBIDDEN_PREVIEW_TAGS.has(child.tagName)) {
        child.remove();
        continue;
      }
      for (const attr of [...child.attributes]) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim();
        if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction' || name === 'data-action') {
          child.removeAttribute(attr.name);
          continue;
        }
        if (name === 'href' || name === 'src' || name === 'xlink:href') {
          const ok = name === 'src'
            ? (/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(val) || /^https:\/\//i.test(val))
            : (/^(https:\/\/|mailto:|#)/i.test(val));
          if (!ok) child.removeAttribute(attr.name);
          else if (name === 'href' && /^https:\/\//i.test(val)) {
            child.setAttribute('target', '_blank');
            child.setAttribute('rel', 'noopener noreferrer');
          }
        } else if (name === 'style') {
          child.setAttribute('style', sanitizePreviewCss(val));
        }
      }
      if (child.tagName === 'STYLE') {
        child.textContent = sanitizePreviewCss(child.textContent);
      } else {
        walk(child);
      }
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

function updatePlaygroundPreview() {
  const host = document.querySelector('#pg-live-host');
  if (!host) return;
  if (!host.dataset.isolated) {
    host.dataset.isolated = '1';
    host.addEventListener('click', ev => ev.stopPropagation());
  }
  if (hubState.pgMode === 'markdown') {
    host.innerHTML = `<div class="hub-md-rendered">${renderRichText(hubState.pgMd)}</div>`;
    return;
  }
  const safeCss = sanitizePreviewCss(hubState.pgCss);
  const safeHtml = sanitizePreviewHtml(hubState.pgHtml);
  if (!host.attachShadow) {
    host.innerHTML = `<style>${safeCss}</style>${safeHtml}`;
    return;
  }
  const shadow = host.shadowRoot || host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>:host{display:block;padding:18px;min-height:320px;box-sizing:border-box}${safeCss}</style>${safeHtml}`;
}

function computeLineDiff(left, right) {
  const a = String(left || '').split('\n');
  const b = String(right || '').split('\n');
  const max = Math.max(a.length, b.length);
  const out = [];
  for (let i = 0; i < max; i++) {
    const la = a[i], lb = b[i];
    if (la === lb) out.push(`<div class="diff-line same"><span>${i + 1}</span><code>  ${esc(la ?? '')}</code></div>`);
    else {
      if (la !== undefined) out.push(`<div class="diff-line del"><span>-${i + 1}</span><code>- ${esc(la)}</code></div>`);
      if (lb !== undefined) out.push(`<div class="diff-line add"><span>+${i + 1}</span><code>+ ${esc(lb)}</code></div>`);
    }
  }
  return out.join('');
}

// ============================================================================
// GLOBAL INTERACTION HANDLERS FOR ALL 6 SPACE HUB SUITES
// ============================================================================
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
document.addEventListener('click', async e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const a = btn.dataset.action;
  const id = btn.dataset.id;

  try {
    if (a === 'hub-copy-raw') {
      await navigator.clipboard?.writeText(btn.dataset.raw || '');
      toast('Đã sao chép vào bộ nhớ tạm!');
      return;
    }

    // --- 1. Lounge actions ---
    if (a === 'hub-lounge-refresh') { await refreshHubData('lounge', true); ui?.render(); toast('Đã cập nhật phòng trò chuyện.'); return; }
    if (a === 'lounge-pick-room') { hubState.loungeMode = 'room'; hubState.activeRoom = btn.dataset.room; ui?.render(); return; }
    if (a === 'lounge-pick-dm') { hubState.loungeMode = 'dm'; hubState.activeDmUser = btn.dataset.user; ui?.render(); return; }
    if (a === 'lounge-pick-visitor') { hubState.loungeMode = 'visitor'; hubState.activeVisitorConv = id; ui?.render(); return; }
    if (a === 'lounge-kind') { hubState.loungeKind = btn.dataset.kind || 'text'; ui?.render(); return; }
    if (a === 'lounge-insert-emoji') {
      const inp = document.querySelector('#lounge-input');
      if (inp) { inp.value += btn.dataset.emoji || ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); }
      return;
    }
    if (a === 'lounge-react') {
      const updated = await api(`lounge/messages/${id}/react`, 'POST', { emoji: btn.dataset.emoji });
      hubState.messages = hubState.messages.map(m => m.id === id ? updated : m);
      ui?.render();
      return;
    }
    if (a === 'lounge-pin') {
      const updated = await api(`lounge/messages/${id}/pin`, 'POST', {});
      hubState.messages = hubState.messages.map(m => m.id === id ? updated : m);
      ui?.render();
      toast(updated.pinned ? 'Đã ghim thông báo lên đầu phòng!' : 'Đã bỏ ghim tin nhắn.');
      return;
    }
    if (a === 'lounge-delete') {
      await api(`lounge/messages/${id}`, 'DELETE');
      hubState.messages = hubState.messages.filter(m => m.id !== id);
      ui?.render();
      toast('Đã xóa tin nhắn.');
      return;
    }

    // --- 2. AI Lab actions ---
    if (a === 'ailab-tab') { hubState.aiTab = btn.dataset.tab; ui?.render(); return; }
    if (a === 'ailab-sample') {
      const sample = STUDY_SAMPLES[Number(btn.dataset.idx)];
      if (sample) {
        const t = document.querySelector('#ailab-title'), c = document.querySelector('#ailab-content');
        if (t) t.value = sample[0];
        if (c) c.value = sample[1];
      }
      return;
    }
    if (a === 'ailab-flip-card') { hubState.cardFlipped = !hubState.cardFlipped; ui?.render(); return; }
    if (a === 'ailab-prev-card') { hubState.cardIndex = Math.max(0, hubState.cardIndex - 1); hubState.cardFlipped = false; ui?.render(); return; }
    if (a === 'ailab-next-card') { hubState.cardIndex++; hubState.cardFlipped = false; ui?.render(); return; }
    if (a === 'ailab-master-card') { hubState.masteredCards[hubState.cardIndex] = !hubState.masteredCards[hubState.cardIndex]; ui?.render(); return; }
    if (a === 'ailab-quiz-pick') { hubState.quizAnswers[Number(btn.dataset.q)] = Number(btn.dataset.o); ui?.render(); return; }
    if (a === 'ailab-quiz-reset') { hubState.quizAnswers = {}; ui?.render(); return; }
    if (a === 'ailab-save-deck' && hubState.studyPack) {
      await mutate('records', 'POST', {
        kind: 'flashdeck',
        title: (hubState.studyPack.title || 'Bộ thẻ học tập AI').slice(0, 180),
        body: JSON.stringify(hubState.studyPack),
        status: 'todo',
        tags: 'AI Lab'
      });
      toast('Đã lưu bộ Flashcard & Quiz vào Kho học liệu của bạn!');
      ui?.render();
      return;
    }
    if (a === 'ailab-open-deck') {
      const rec = (state.data?.records || []).find(r => r.id === id);
      if (rec) {
        hubState.studyPack = JSON.parse(rec.body);
        hubState.cardIndex = 0;
        hubState.cardFlipped = false;
        hubState.masteredCards = {};
        hubState.quizAnswers = {};
        hubState.aiTab = 'study';
        state.skipDraftRestore = true;
        ui?.render();
      }
      return;
    }
    if (a === 'ailab-delete-deck') {
      await mutate('records/' + id, 'DELETE');
      ui?.render();
      toast('Đã xóa bộ học liệu.');
      return;
    }
    if (a === 'ailab-writer-note' && hubState.writerResult) {
      await mutate('records', 'POST', { kind: 'note', title: 'Bản thảo từ AI Lab', body: hubState.writerResult, status: 'todo', tags: 'AI Lab' });
      toast('Đã lưu vào Ghi chú cá nhân!');
      return;
    }

    // --- 3. Tú Drop actions ---
    if (a === 'drop-refresh') { await refreshHubData('drop', true); ui?.render(); toast('Đã cập nhật Tú Drop.'); return; }
    if (a === 'drop-show-qr') {
      const pin = btn.dataset.pin;
      const url = `${location.origin}/app.html?drop=${pin}`;
      ui?.modal(`Mã QR Tú Drop · PIN ${pin}`, `<div style="text-align:center;padding:10px">${renderQrSvg(url, { size: 220 })}<div class="hub-pin-digits" style="margin-top:12px">${esc(pin.slice(0, 3))} · ${esc(pin.slice(3))}</div><p class="small-text muted">${esc(btn.dataset.title || '')}</p></div>`);
      return;
    }
    if (a === 'drop-delete') {
      await api('drop/' + id, 'DELETE');
      hubState.myDrops = hubState.myDrops.filter(d => d.id !== id);
      if (hubState.dropResult?.id === id) hubState.dropResult = null;
      ui?.render();
      toast('Đã thu hồi và xóa gói Tú Drop.');
      return;
    }

    // --- 4. Studio actions ---
    if (a === 'studio-tab') { hubState.studioTab = btn.dataset.tab; ui?.render(); return; }
    if (a === 'wb-tool') { hubState.wbTool = btn.dataset.tool; ui?.render(); return; }
    if (a === 'wb-color') { hubState.wbColor = btn.dataset.color; ui?.render(); return; }
    if (a === 'wb-undo') { hubState.wbItems.pop(); drawWhiteboard(); return; }
    if (a === 'wb-clear') { hubState.wbItems = []; hubState.wbBoardId = ''; drawWhiteboard(); return; }
    if (a === 'wb-export-png') {
      const canvas = document.querySelector('#hub-wb-canvas');
      if (canvas) {
        const aEl = document.createElement('a');
        aEl.href = canvas.toDataURL('image/png');
        aEl.download = (hubState.wbBoardTitle || 'so-do-tu-space') + '.png';
        aEl.click();
        toast('Đã xuất ảnh sơ đồ PNG sắc nét!');
      }
      return;
    }
    if (a === 'wb-save') {
      const title = document.querySelector('#wb-title-input')?.value?.trim() || 'Sơ đồ kiến trúc';
      hubState.wbBoardTitle = title;
      const payload = { kind: 'whiteboard', title, body: JSON.stringify(hubState.wbItems), status: 'todo', tags: 'Whiteboard' };
      const saved = hubState.wbBoardId
        ? await mutate('records/' + hubState.wbBoardId, 'PATCH', payload)
        : await mutate('records', 'POST', payload);
      hubState.wbBoardId = saved.id;
      ui?.render();
      toast('Đã lưu bảng trắng vào tài khoản!');
      return;
    }
    if (a === 'wb-open') {
      const rec = (state.data?.records || []).find(r => r.id === id);
      if (rec) {
        hubState.wbBoardId = rec.id;
        hubState.wbBoardTitle = rec.title;
        try { hubState.wbItems = JSON.parse(rec.body) || []; } catch { hubState.wbItems = []; }
        state.skipDraftRestore = true;
        ui?.render();
      }
      return;
    }
    if (a === 'wb-delete') { await mutate('records/' + id, 'DELETE'); if (hubState.wbBoardId === id) hubState.wbBoardId = ''; ui?.render(); toast('Đã xóa sơ đồ.'); return; }

    if (a === 'pg-mode') { hubState.pgMode = btn.dataset.mode; ui?.render(); return; }
    if (a === 'pg-new') { hubState.pgSnippetId = ''; hubState.pgTitle = 'Snippet mới'; state.skipDraftRestore = true; ui?.render(); return; }
    if (a === 'pg-save') {
      const title = document.querySelector('#pg-title-input')?.value?.trim() || 'Live Snippet';
      hubState.pgTitle = title;
      const bodyObj = { mode: hubState.pgMode, html: hubState.pgHtml, css: hubState.pgCss, md: hubState.pgMd };
      const payload = { kind: 'snippet', title, body: JSON.stringify(bodyObj), status: 'todo', tags: hubState.pgMode };
      const saved = hubState.pgSnippetId
        ? await mutate('records/' + hubState.pgSnippetId, 'PATCH', payload)
        : await mutate('records', 'POST', payload);
      hubState.pgSnippetId = saved.id;
      ui?.render();
      toast('Đã lưu vào Kho Snippet cá nhân!');
      return;
    }
    if (a === 'pg-open') {
      const rec = (state.data?.records || []).find(r => r.id === id);
      if (rec) {
        hubState.pgSnippetId = rec.id;
        hubState.pgTitle = rec.title;
        try {
          const parsed = JSON.parse(rec.body);
          hubState.pgMode = parsed.mode || 'ui';
          if (parsed.html !== undefined) hubState.pgHtml = parsed.html;
          if (parsed.css !== undefined) hubState.pgCss = parsed.css;
          if (parsed.md !== undefined) hubState.pgMd = parsed.md;
        } catch {}
        state.skipDraftRestore = true;
        ui?.render();
      }
      return;
    }
    if (a === 'pg-delete') { await mutate('records/' + id, 'DELETE'); if (hubState.pgSnippetId === id) hubState.pgSnippetId = ''; ui?.render(); toast('Đã xóa Snippet.'); return; }

    // --- 5. Connect (Guestbook + Smart Booking) actions ---
    if (a === 'connect-tab') { hubState.connectTab = btn.dataset.tab; ui?.render(); return; }
    if (a === 'gb-mood') { hubState.gbMood = btn.dataset.mood; ui?.render(); return; }
    if (a === 'gb-accent') { hubState.gbAccent = btn.dataset.accent; ui?.render(); return; }
    if (a === 'gb-like') {
      const res = await api(`guestbook/${id}/like`, 'POST', {});
      hubState.guestbook = hubState.guestbook.map(g => g.id === id ? { ...g, likes: res.likes } : g);
      ui?.render();
      return;
    }
    if (a === 'gb-pin') {
      const next = btn.dataset.pinned === 'true';
      await api(`guestbook/${id}`, 'PATCH', { pinned: next });
      await refreshHubData('connect', true);
      ui?.render();
      toast(next ? 'Đã ghim lưu bút lên đầu trang!' : 'Đã bỏ ghim lưu bút.');
      return;
    }
    if (a === 'gb-delete') {
      await api(`guestbook/${id}`, 'DELETE');
      hubState.guestbook = hubState.guestbook.filter(g => g.id !== id);
      ui?.render();
      toast('Đã xóa thẻ lưu bút.');
      return;
    }
    if (a === 'bk-refresh') { await refreshHubData('connect', true); ui?.render(); toast('Đã làm mới danh sách lịch hẹn.'); return; }
    if (a === 'bk-download-last-ics' && hubState.lastBookedIcs) {
      downloadBlob('lich-hen-tu-space.ics', hubState.lastBookedIcs, 'text/calendar;charset=utf-8');
      return;
    }
    if (a === 'bk-ics') {
      const bk = hubState.bookings.find(b => b.id === id);
      if (bk?.ics) downloadBlob(`lich-hen-${bk.id.slice(0, 6)}.ics`, bk.ics, 'text/calendar;charset=utf-8');
      return;
    }
    if (a === 'bk-status') {
      const replyVal = document.querySelector(`#bk-reply-${id}`)?.value || '';
      await api(`bookings/${id}`, 'PATCH', { status: btn.dataset.status, ownerReply: replyVal });
      await refreshHubData('connect', true);
      const freshBoot = await api('bootstrap');
      state.data = freshBoot;
      ui?.render();
      toast(btn.dataset.status === 'approved' ? 'Đã duyệt lịch hẹn & tự động thêm vào Lịch cá nhân của bạn!' : 'Đã cập nhật trạng thái lịch hẹn.');
      return;
    }
    if (a === 'bk-delete') {
      await api(`bookings/${id}`, 'DELETE');
      hubState.bookings = hubState.bookings.filter(b => b.id !== id);
      ui?.render();
      toast('Đã xóa lịch hẹn.');
      return;
    }

    // --- 6. All-in-One Toolkit actions ---
    if (a === 'tool-tab') { hubState.toolTab = btn.dataset.tab; ui?.render(); return; }
    if (a === 'split-del') { hubState.splitExpenses = hubState.splitExpenses.filter(x => x.id !== id); ui?.render(); return; }
    if (a === 'split-copy') {
      const s = computeSplitSettlements(hubState.splitMembers, hubState.splitExpenses);
      const text = `💸 TỔNG KẾT CHIA TIỀN NHÓM (Tú Space)\n• Tổng chi: ${money(s.total)} (${money(s.perHead)}/người)\n` +
        (s.transfers.map(t => `→ ${t.from} chuyển cho ${t.to}: ${money(t.amount)}`).join('\n') || '• Đã cân bằng!');
      await navigator.clipboard?.writeText(text);
      toast('Đã sao chép bảng chia tiền tối ưu!');
      return;
    }
    if (a === 'gpa-del') { hubState.gpaCourses = hubState.gpaCourses.filter(c => c.id !== id); ui?.render(); return; }
    if (a === 'qr-download-png' || a === 'drop-qr-png') {
      const qrContent = a === 'drop-qr-png' ? (btn.dataset.url || '') : hubState.qrText;
      const qrFg = a === 'drop-qr-png' ? '#09122c' : hubState.qrFg;
      const qrBg = a === 'drop-qr-png' ? '#ffffff' : hubState.qrBg;
      const fileName = a === 'drop-qr-png' ? `tu-drop-${btn.dataset.pin || 'qr'}.png` : 'tu-space-qr.png';
      const canvas = renderQrCanvas(qrContent, { fg: qrFg, bg: qrBg, size: 1024, quiet: 4 });
      canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }, 'image/png');
      toast('Đã xuất ảnh mã QR sắc nét (.PNG)!');
      return;
    }
    if (a === 'qr-copy-png') {
      const canvas = renderQrCanvas(hubState.qrText, { fg: hubState.qrFg, bg: hubState.qrBg, size: 1024, quiet: 4 });
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      if (blob && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        toast('Đã chép ảnh QR vào bộ nhớ tạm — bấm Ctrl+V để dán ngay!');
      } else {
        const url = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = url;
        link.download = 'tu-space-qr.png';
        link.click();
        toast('Đã tải ảnh QR .PNG về máy!');
      }
      return;
    }
    if (a === 'qr-download-svg') {
      const svg = renderQrSvg(hubState.qrText, { fg: hubState.qrFg, bg: hubState.qrBg, size: 512 });
      downloadBlob('tu-space-qr.svg', svg, 'image/svg+xml;charset=utf-8');
      toast('Đã tải tệp Vector QR .SVG!');
      return;
    }
    if (a === 'qr-wifi-preset') {
      hubState.qrText = 'WIFI:T:WPA;S:Ten_WiFi_Cua_Ban;P:MatKhau123456;;';
      state.skipDraftRestore = true;
      ui?.render();
      return;
    }
    if (a === 'jwt-decode') {
      const raw = document.querySelector('#json-tool')?.value?.trim() || '';
      const parts = raw.split('.');
      if (parts.length < 2) throw new Error('Hãy dán một chuỗi JWT hợp lệ có dạng header.payload.signature');
      const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
      const out = { header: dec(parts[0]), payload: dec(parts[1]) };
      document.querySelector('#json-tool').value = JSON.stringify(out, null, 2);
      const st = document.querySelector('#json-status');
      if (st) st.textContent = '✓ Đã giải mã Header & Payload JWT cục bộ an toàn!';
      return;
    }
    if (a === 'run-diff') {
      hubState.diffLeft = document.querySelector('#diff-left')?.value || '';
      hubState.diffRight = document.querySelector('#diff-right')?.value || '';
      hubState.diffOutput = computeLineDiff(hubState.diffLeft, hubState.diffRight);
      ui?.render();
      return;
    }
    if (a === 'gen-uuid') {
      const idVal = crypto.randomUUID();
      state.generatedPass = idVal;
      hubState.uuidOutput = idVal;
      const out = document.querySelector('#gen-pass-output');
      if (out) out.value = idVal;
      toast('Đã tạo định danh UUID v4 mới!');
      return;
    }
    if (a === 'run-sha256') {
      const raw = document.querySelector('#sha-input')?.value || '';
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      hubState.shaOutput = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
      ui?.render();
      return;
    }
    if (a === 'voice-dictate') {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { toast('Trình duyệt hiện tại chưa bật nhận diện giọng nói Web Speech API.', true); return; }
      const targetEl = document.getElementById(btn.dataset.target || '');
      if (!targetEl) return;
      const rec = new SR();
      rec.lang = 'vi-VN';
      rec.interimResults = false;
      toast('🎙 Đang lắng nghe... Hãy nói nội dung của bạn!');
      rec.onresult = ev => {
        const spoken = ev.results?.[0]?.[0]?.transcript || '';
        if (spoken) {
          targetEl.value = (targetEl.value ? targetEl.value + ' ' : '') + spoken;
          targetEl.dispatchEvent(new Event('input', { bubbles: true }));
          toast('✓ Đã chuyển giọng nói thành văn bản!');
        }
      };
      rec.onerror = () => toast('Không thu được giọng nói. Kiểm tra quyền Micro của trình duyệt.', true);
      rec.start();
      return;
    }
    if (a === 'iv-new-question') {
      const trackSel = document.querySelector('#iv-track-select')?.value || hubState.ivTrack;
      hubState.ivTrack = trackSel;
      hubState.aiBusy = true;
      ui?.render();
      try {
        const res = await api('ailab/generate', 'POST', { mode: 'interview', step: 'question', track: trackSel, content: trackSel });
        hubState.ivQuestion = res.data?.question || hubState.ivQuestion;
        hubState.ivHint = res.data?.hint || '';
        hubState.ivEval = null;
      } finally {
        hubState.aiBusy = false;
        ui?.render();
      }
      return;
    }
    if (a === 'planner-save-note' && hubState.plannerResult) {
      await mutate('records', 'POST', { kind: 'note', title: 'Lịch trình AI Daily Planner ' + dayKey(), body: hubState.plannerResult, status: 'todo', tags: 'Planner' });
      toast('Đã lưu lịch trình ngày vào Ghi chú!');
      return;
    }
  } catch (err) {
    toast(err.message || 'Chưa thực hiện được thao tác.', true);
  }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'lounge-input') {
    const key = t.closest('#lounge-composer')?.dataset.key;
    if (key) hubState.loungeDrafts[key] = t.value;
  }
  if (t.id === 'pg-html-input') { hubState.pgHtml = t.value; updatePlaygroundPreview(); }
  if (t.id === 'pg-css-input') { hubState.pgCss = t.value; updatePlaygroundPreview(); }
  if (t.id === 'pg-md-input') { hubState.pgMd = t.value; updatePlaygroundPreview(); }
  if (t.id === 'split-members-inp') {
    hubState.splitMembers = t.value.split(',').map(x => x.trim()).filter(Boolean);
    const payerSel = document.querySelector('#split-add-form select[name="payer"]');
    if (payerSel) {
      const prev = payerSel.value;
      payerSel.innerHTML = hubState.splitMembers.map(m => `<option value="${esc(m)}" ${m === prev ? 'selected' : ''}>${esc(m)} trả</option>`).join('');
    }
    const sumEl = document.querySelector('.hub-split-summary');
    if (sumEl) {
      const sp = computeSplitSettlements(hubState.splitMembers, hubState.splitExpenses);
      sumEl.innerHTML = `<div class="two-fields" style="margin-bottom:12px"><div class="metric" style="padding:14px"><span>Tổng chi</span><strong>${money(sp.total)}</strong></div><div class="metric" style="padding:14px"><span>Mỗi người</span><strong>${money(sp.perHead)}</strong></div></div><b>Chuyển khoản tối ưu (${sp.transfers.length} lượt):</b><div style="margin-top:10px">${sp.transfers.length ? sp.transfers.map(tr => `<div class="hub-transfer-row"><b>${esc(tr.from)}</b> <span>→</span> <b>${esc(tr.to)}</b> <strong style="margin-left:auto;color:var(--green)">${money(tr.amount)}</strong></div>`).join('') : '<p class="small-text muted">Đã cân bằng.</p>'}</div>`;
    }
  }
  if (t.id === 'gpa-target') { hubState.gpaTarget = Number(t.value) || 3.6; updateGpaGoalInPlace(); }
  if (t.id === 'gpa-rem') { hubState.gpaRemainCredits = Number(t.value) || 15; updateGpaGoalInPlace(); }
  if (t.id === 'qr-studio-text' || t.id === 'qr-fg' || t.id === 'qr-bg') {
    if (t.id === 'qr-studio-text') hubState.qrText = t.value;
    if (t.id === 'qr-fg') hubState.qrFg = t.value;
    if (t.id === 'qr-bg') hubState.qrBg = t.value;
    const box = document.querySelector('#qr-studio-preview');
    if (box) box.innerHTML = renderQrImgHtml(hubState.qrText, { fg: hubState.qrFg, bg: hubState.qrBg, displaySize: 136 });
  }
  if (t.id === 'tool-img-q') {
    const lbl = document.querySelector('#tool-img-q-val');
    if (lbl) lbl.textContent = t.value;
  }
  if (t.id === 'rx-pattern' || t.id === 'rx-flags' || t.id === 'rx-sample') {
    if (t.id === 'rx-pattern') hubState.regexPattern = t.value;
    if (t.id === 'rx-flags') hubState.regexFlags = t.value;
    if (t.id === 'rx-sample') hubState.regexSample = t.value;
    const rxBox = document.querySelector('#rx-result-box');
    if (rxBox) rxBox.innerHTML = renderRegexNoticeHtml();
  }
  if (t.id === 'iv-track-select') {
    hubState.ivTrack = t.value;
  }
});

document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'ailab-file-input') {
    const f = t.files?.[0];
    if (f) {
      const txt = await f.text();
      const titleEl = document.querySelector('#ailab-title');
      const contentEl = document.querySelector('#ailab-content');
      if (titleEl && !titleEl.value) titleEl.value = f.name.replace(/\.[^.]+$/, '');
      if (contentEl) contentEl.value = txt.slice(0, 15500);
      toast('Đã nạp nội dung tệp ' + f.name);
    }
  }
  if (t.id === 'drop-file-input') {
    const f = t.files?.[0];
    hubState.stagedDropFile = f || null;
    const lbl = document.querySelector('#drop-file-label');
    if (lbl && f) lbl.textContent = `✓ Đã chọn: ${f.name} (${fmtBytes(f.size)})`;
  }
  if (t.id === 'tool-img-input' || t.id === 'tool-img-fmt' || t.id === 'tool-img-q') {
    const fileInput = document.querySelector('#tool-img-input');
    const file = fileInput?.files?.[0];
    if (!file || typeof createImageBitmap !== 'function') return;
    try {
      const bmp = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      canvas.getContext('2d').drawImage(bmp, 0, 0);
      bmp.close?.();
      const fmt = document.querySelector('#tool-img-fmt')?.value || 'image/webp';
      const q = (Number(document.querySelector('#tool-img-q')?.value) || 86) / 100;
      const blob = await new Promise(res => canvas.toBlob(res, fmt, q));
      if (blob) {
        if (hubState.imgInfo?.url) URL.revokeObjectURL(hubState.imgInfo.url);
        const ext = fmt === 'image/png' ? 'png' : fmt === 'image/jpeg' ? 'jpg' : 'webp';
        const savedPct = Math.round((1 - blob.size / Math.max(1, file.size)) * 100);
        hubState.imgInfo = {
          origSize: file.size,
          newSize: blob.size,
          savedPct: savedPct >= 0 ? `Giảm ${savedPct}` : `Tăng ${Math.abs(savedPct)}`,
          outName: file.name.replace(/\.[^.]+$/, '') + '-tuspace.' + ext,
          url: URL.createObjectURL(blob)
        };
        ui?.render();
      }
    } catch (err) {
      toast('Chưa xử lý được ảnh này: ' + err.message, true);
    }
  }
});

document.addEventListener('keydown', e => {
  if (e.target.id === 'lounge-input' && e.key === 'Enter' && !e.shiftKey && !e.isComposing && hubState.loungeKind !== 'code') {
    e.preventDefault();
    document.querySelector('#lounge-composer')?.requestSubmit();
  }
});

document.addEventListener('submit', async e => {
  const f = e.target;
  try {
    if (f.id === 'wb-text-modal-form') {
      e.preventDefault();
      const txt = f.elements.text.value.trim();
      if (txt) {
        hubState.wbItems.push({
          type: f.dataset.type,
          x: Number(f.dataset.x),
          y: Number(f.dataset.y),
          color: hubState.wbColor,
          text: txt
        });
      }
      ui?.closeModal();
      drawWhiteboard();
      return;
    }

    if (f.id === 'lounge-composer') {
      e.preventDefault();
      const inp = document.querySelector('#lounge-input');
      const content = inp?.value?.trim() || '';
      if (!content) return;
      const key = f.dataset.key || '';
      if (hubState.loungeMode === 'visitor') {
        await api('lounge/visitor-reply', 'POST', { conversationId: hubState.activeVisitorConv, content });
        hubState.loungeDrafts[key] = '';
        await refreshHubData('lounge', true);
        ui?.render();
        toast('Đã gửi phản hồi trực tiếp tới khách trên Trang chủ!');
      } else {
        const payload = hubState.loungeMode === 'dm'
          ? { recipientId: hubState.activeDmUser, content, kind: hubState.loungeKind }
          : { room: hubState.activeRoom, content, kind: hubState.loungeKind };
        const post = await api('lounge/messages', 'POST', payload);
        hubState.messages.push(post);
        hubState.loungeDrafts[key] = '';
        ui?.render();
        const box = document.querySelector('#lounge-scroll');
        if (box) box.scrollTop = box.scrollHeight;
      }
      return;
    }

    if (f.id === 'ailab-study-form') {
      e.preventDefault();
      hubState.aiBusy = true;
      ui?.render();
      try {
        const fd = Object.fromEntries(new FormData(f));
        const res = await api('ailab/generate', 'POST', { mode: 'study', title: fd.title, content: fd.content });
        hubState.studyPack = res.pack;
        hubState.studyProvider = `${res.provider} · ${res.model}`;
        hubState.cardIndex = 0;
        hubState.cardFlipped = false;
        hubState.masteredCards = {};
        hubState.quizAnswers = {};
        toast('Đã tạo xong bộ Flashcards 3D & Đề trắc nghiệm!');
      } finally {
        hubState.aiBusy = false;
        ui?.render();
      }
      return;
    }

    if (f.id === 'ailab-code-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      hubState.codeLang = fd.language;
      hubState.aiBusy = true;
      ui?.render();
      try {
        const res = await api('ailab/generate', 'POST', { mode: 'codereview', language: fd.language, content: fd.content });
        hubState.codeResult = res.result;
      } finally {
        hubState.aiBusy = false;
        ui?.render();
      }
      return;
    }

    if (f.id === 'ailab-writer-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      hubState.writerTemplate = fd.template;
      hubState.aiBusy = true;
      ui?.render();
      try {
        const res = await api('ailab/generate', 'POST', { mode: 'writer', template: fd.template, content: fd.content });
        hubState.writerResult = res.result;
      } finally {
        hubState.aiBusy = false;
        ui?.render();
      }
      return;
    }

    if (f.id === 'ailab-council-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      hubState.aiBusy = true;
      ui?.render();
      try {
        const res = await api('ailab/generate', 'POST', { mode: 'council', content: fd.content });
        hubState.councilData = res.council;
        toast('Hội đồng 4 chuyên gia AI đã đưa ra phán quyết!');
      } finally {
        hubState.aiBusy = false;
        ui?.render();
      }
      return;
    }

    if (f.id === 'ailab-interview-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      hubState.aiBusy = true;
      ui?.render();
      try {
        const res = await api('ailab/generate', 'POST', {
          mode: 'interview',
          step: 'evaluate',
          track: hubState.ivTrack,
          question: hubState.ivQuestion,
          content: fd.answer
        });
        hubState.ivEval = res.data;
        toast('Đã chấm điểm câu trả lời phỏng vấn!');
      } finally {
        hubState.aiBusy = false;
        ui?.render();
      }
      return;
    }

    if (f.id === 'ailab-planner-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      const recs = state.data?.records || [];
      const openTasks = recs.filter(r => r.kind === 'task' && r.status !== 'done').slice(0, 10).map(r => `- Công việc: ${r.title}`).join('\n');
      const habits = recs.filter(r => r.kind === 'habit').slice(0, 6).map(r => `- Thói quen: ${r.title}`).join('\n');
      const context = [openTasks, habits, fd.extra ? `- Ghi chú ưu tiên: ${fd.extra}` : ''].filter(Boolean).join('\n') || 'Lập lịch trình học tập sâu, rèn luyện kỹ năng AI/.NET và cân bằng sức khỏe hôm nay.';
      hubState.aiBusy = true;
      ui?.render();
      try {
        const res = await api('ailab/generate', 'POST', { mode: 'planner', content: context });
        hubState.plannerResult = res.result;
        toast('Đã thiết kế xong Lịch trình Time-Blocking hôm nay!');
      } finally {
        hubState.aiBusy = false;
        ui?.render();
      }
      return;
    }

    if (f.id === 'drop-create-form') {
      e.preventDefault();
      const btn = f.querySelector('[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        const formData = new FormData(f);
        if (hubState.stagedDropFile && !formData.get('file')?.size) formData.set('file', hubState.stagedDropFile);
        const res = await fetch('/api/drop', {
          method: 'POST',
          headers: { 'X-CSRF-TOKEN': state.session.csrf },
          body: formData
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Chưa tạo được gói Tú Drop.');
        hubState.dropResult = data;
        hubState.stagedDropFile = null;
        await refreshHubData('drop', true);
        ui?.render();
        toast('Đã tạo Mã PIN ' + data.pin + ' thành công!');
      } finally {
        if (btn) btn.disabled = false;
      }
      return;
    }

    if (f.id === 'drop-claim-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      const res = await api('drop/claim', 'POST', { pin: fd.pin, password: fd.password || '' });
      if (res.requiresPassword) {
        hubState.dropPasswordPrompt = res;
        hubState.claimedDrop = null;
        ui?.render();
        toast('Gói này được bảo vệ bằng mật khẩu — hãy nhập mật khẩu để mở.');
      } else {
        hubState.dropPasswordPrompt = null;
        hubState.claimedDrop = res;
        await refreshHubData('drop', true);
        ui?.render();
        toast('Đã mở gói Tú Drop thành công!');
      }
      return;
    }

    if (f.id === 'hub-guestbook-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      fd.mood = hubState.gbMood;
      fd.accent = hubState.gbAccent;
      await api('guestbook', 'POST', fd);
      f.reset();
      state.skipDraftRestore = true;
      await refreshHubData('connect', true);
      ui?.render();
      toast('Đã gắn thẻ lên tường Lưu bút!');
      return;
    }

    if (f.id === 'hub-booking-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      fd.durationMinutes = Number(fd.durationMinutes) || 30;
      fd.slotStart = new Date(fd.slotStart).toISOString();
      const res = await api('bookings', 'POST', fd);
      hubState.lastBookedIcs = res.ics || '';
      hubState.lastBookedTitle = fd.title;
      state.skipDraftRestore = true;
      await refreshHubData('connect', true);
      ui?.render();
      toast('Đã đặt lịch hẹn thành công!');
      return;
    }

    if (f.id === 'split-add-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      const splitInp = document.querySelector('#split-members-inp');
      if (splitInp) hubState.splitMembers = splitInp.value.split(',').map(x => x.trim()).filter(Boolean);
      hubState.splitExpenses.push({ id: 'e' + Date.now(), title: fd.title, payer: fd.payer, amount: Number(fd.amount) || 0 });
      ui?.render();
      return;
    }

    if (f.id === 'gpa-add-form') {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      hubState.gpaCourses.push({ id: 'c' + Date.now(), name: fd.name, credits: Number(fd.credits) || 3, score10: Number(fd.score10) || 0 });
      ui?.render();
      return;
    }
  } catch (err) {
    toast(err.message || 'Chưa xử lý được yêu cầu.', true);
  }
});
}
