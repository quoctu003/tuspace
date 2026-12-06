// Royal Deck Intellectual & Mystery Tabletop Engines (Human-Crafted Edition — Zero Emoji Clutter, Pure Vector & Tactile UI):
// III) Thánh Điện Tư Duy (Bẫy Tư Duy & Quả Cầu Pha Lê Đọc Tâm Trí 3 Bước Trực Quan)
// IV)  Phòng Hồ Sơ Trinh Thám (Phá Án 60 Giây · Soi Vật Chứng & Biên Bản Lời Khai)
// V)   Bảo Tàng Mật Mã (Đuổi Hình Bắt Chữ Tranh Vẽ Vector + Hỗ Trợ Bàn Phím · Ma Trận Logic 3x3 · Khóa Đồng Cryptex 2 Chiều)
// VI)  Đấu Trường Tri Thức (Tháp 6 Cấp Độ · Biểu Đồ Khảo Sát Trực Quan · Thách Đấu Bạn Bè)

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function dayIndex(mod) {
  const now = new Date();
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  return ((seed * 2654435761) >>> 0) % Math.max(1, mod);
}

function getBestScore(key, def = 0) {
  try {
    const v = Number(localStorage.getItem('tuspace-best-' + key));
    return Number.isFinite(v) && v > 0 ? v : def;
  } catch { return def; }
}
function saveBestScore(key, val) {
  try {
    const prev = getBestScore(key, 0);
    if (val > prev) localStorage.setItem('tuspace-best-' + key, String(val));
  } catch {}
}

export async function copyChallengeLink(gameId, score, label) {
  const pts = Math.max(10, Number(score) || 50);
  const url = `${location.origin}/?duel=${encodeURIComponent(gameId)}-${pts}`;
  const msg = `Thách đấu trên Tú Space (${label}): Mình vừa đạt ${pts} điểm! Thử xem bạn có vượt qua kỷ lục này không: ${url}`;
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(msg);
    return url;
  } catch {
    return url;
  }
}

async function askGeminiJson(prompt) {
  let csrf = '';
  try {
    const s = await fetch('/api/session', { headers: { Accept: 'application/json' } });
    if (s.ok) csrf = (await s.json()).csrf || '';
  } catch {}
  const res = await fetch('/api/public/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: JSON.stringify({ prompt, persona: 'default', history: [] })
  });
  if (!res.ok) throw new Error('Máy chủ đang bận');
  const data = await res.json();
  const raw = String(data.text || '').replace(/```json|```/gi, '').trim();
  const start = raw.indexOf('{'), end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('Định dạng chưa khớp');
  return JSON.parse(raw.slice(start, end + 1));
}

function renderLifePips(current, max = 3) {
  return `<span class="rg-life-group" aria-label="Còn ${current}/${max} lượt">${Array.from({ length: max }, (_, i) =>
    `<i class="rg-life-pip ${i < current ? 'on' : ''}"></i>`
  ).join('')}</span>`;
}

const LOUPE_SVG = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4.5 4.5"/></svg>';

// ============================================================================
// III. THÁNH ĐIỆN TƯ DUY — BẪY TƯ DUY & ĐỌC TÂM TRÍ
// ============================================================================
const BRAIN_TRAPS = [
  { q: 'Một bác tài xế xe tải đi ngược chiều trên con đường một chiều dài 2km, đi ngang qua 4 chiến sĩ cảnh sát giao thông mà không ai tuýt còi phạt. Vì sao?', opts: ['Xe đang chở hàng khẩn cấp', 'Bác tài xế đang đi bộ', 'Trời tối cảnh sát không thấy', 'Biển báo bị che khuất'], ans: 1, exp: 'Bác ấy làm nghề tài xế xe tải nhưng lúc đó đang đi bộ trên vỉa hè chứ không lái xe.' },
  { q: 'Tháng nào trong năm con người thường ngủ ít nhất?', opts: ['Tháng 12 cuối năm', 'Tháng 6 mùa hè ngày dài', 'Tháng 2', 'Tháng 7 mùa thi'], ans: 2, exp: 'Tháng 2 chỉ có 28 (hoặc 29) ngày — ít ngày nhất năm nên tổng số giờ ngủ trong tháng cũng ít nhất.' },
  { q: 'Bạn đang chạy đua marathon và vừa nỗ lực vượt qua người đứng thứ nhì. Ngay lúc đó bạn đang đứng thứ mấy?', opts: ['Thứ nhất', 'Thứ nhì', 'Thứ ba', 'Đồng hạng nhất'], ans: 1, exp: 'Vượt qua người thứ nhì nghĩa là bạn thay thế vào đúng vị trí thứ nhì của họ (phía trước vẫn còn người dẫn đầu).' },
  { q: 'Bố của Mary có 5 người con gái: 1. Nana, 2. Nene, 3. Nini, 4. Nono. Hỏi người con gái thứ 5 tên là gì?', opts: ['Nunu', 'Nyny', 'Mary', 'Nana út'], ans: 2, exp: 'Ngay đầu câu hỏi đã nêu rõ: "Bố của Mary có 5 người con gái" — người thứ 5 chính là Mary.' },
  { q: 'Nếu có 3 quả táo trên bàn và bạn cầm lấy đi 2 quả, hỏi trong tay bạn hiện có bao nhiêu quả táo?', opts: ['1 quả', '2 quả', '3 quả', '0 quả'], ans: 1, exp: 'Chính tay bạn cầm lấy 2 quả nên trong tay bạn có đúng 2 quả táo (trên bàn mới còn lại 1 quả).' },
  { q: 'Một đoàn tàu điện chạy hướng Bắc → Nam với vận tốc 80 km/h, gió thổi mạnh từ Đông sang Tây vận tốc 40 km/h. Khói tàu bay về hướng nào?', opts: ['Hướng Tây', 'Hướng Tây Bắc', 'Hướng Đông Bắc', 'Không có khói'], ans: 3, exp: 'Tàu điện vận hành bằng điện năng chứ không đốt than hay dầu nên hoàn toàn không xả khói.' },
  { q: 'Cái gì luôn đi lên theo thời gian mà chẳng bao giờ đi xuống dù chỉ một chút?', opts: ['Khinh khí cầu', 'Nhiệt độ mùa hè', 'Tuổi của mỗi người', 'Thủy triều'], ans: 2, exp: 'Tuổi tác của con người chỉ tăng dần theo năm tháng chứ không bao giờ giảm xuống.' },
  { q: 'Bác sĩ đưa cho bạn 3 viên thuốc và dặn cứ mỗi 30 phút uống 1 viên. Hỏi mất bao lâu bạn uống hết cả 3 viên?', opts: ['90 phút', '60 phút', '45 phút', '120 phút'], ans: 1, exp: 'Phút 0 uống viên đầu → Phút 30 uống viên thứ hai → Phút 60 uống viên thứ ba. Tổng thời gian chỉ đúng 60 phút.' },
  { q: 'Một bên là 1 kg bông gòn phồng to, một bên là 1 kg sắt đặc. Hỏi bên nào nặng hơn?', opts: ['1 kg sắt nặng hơn', '1 kg bông nặng hơn', 'Hai bên nặng bằng nhau', 'Tùy kích thước túi đựng'], ans: 2, exp: 'Cả hai bên đều có khối lượng chính xác là 1 kg nên nặng hoàn toàn bằng nhau.' },
  { q: 'Trong căn phòng tối không có điện, bạn chỉ có đúng 1 que diêm. Trước mặt có cây nến, đèn dầu và lò sưởi củi. Bạn thắp thứ gì đầu tiên?', opts: ['Cây nến', 'Đèn dầu', 'Lò sưởi củi', 'Que diêm'], ans: 3, exp: 'Muốn châm lửa cho bất kỳ vật nào khác, trước hết bạn phải quẹt cháy que diêm.' },
  { q: 'Một người sống ở tầng 20. Mỗi sáng ông đi thang máy xuống tầng G. Chiều về nếu trời mưa hoặc đi cùng người khác thì ông bấm thẳng lên tầng 20; nếu đi một mình ngày nắng thì ông bấm tầng 14 rồi đi bộ 6 tầng. Vì sao?', opts: ['Ông muốn rèn sức khỏe ngày nắng', 'Ông thấp người chỉ với tới nút 14 (ngày mưa dùng cán ô bấm nút 20)', 'Thang máy giới hạn tầng buổi chiều', 'Bạn ông ở tầng 14'], ans: 1, exp: 'Vì tầm với chỉ tới nút 14; những ngày mưa ông mang theo chiếc ô dài nên dùng mũi ô ấn được nút tầng 20.' },
  { q: 'Hai người cha và hai người con cùng đi câu cá, mỗi người đều câu được đúng 1 con cá mang về. Nhưng trong giỏ chỉ có tổng cộng 3 con cá. Tại sao?', opts: ['Một con để ở giỏ khác', 'Đó là Ông nội – Bố – Con trai (3 người)', 'Một con bị tuột dây', 'Hai người câu chung 1 con'], ans: 1, exp: 'Đoàn đi câu gồm 3 thế hệ: Ông nội và Bố (2 người cha), Bố và Con trai (2 người con).' },
  { q: 'Trước khi đỉnh Everest được con người đo đạc và ghi nhận năm 1852, ngọn núi nào cao nhất Trái Đất?', opts: ['Đỉnh K2', 'Núi Phú Sĩ', 'Đỉnh Kilimanjaro', 'Vẫn là đỉnh Everest'], ans: 3, exp: 'Dù con người đã đo đạc hay chưa thì Everest vẫn luôn là đỉnh núi cao nhất trên Trái Đất.' },
  { q: 'Cái gì bạn có thể giữ bằng bàn tay phải của mình, nhưng tuyệt đối không bao giờ cầm được bằng bàn tay trái?', opts: ['Nước lỏng', 'Bàn tay trái của chính bạn', 'Tia sáng', 'Cơn gió'], ans: 1, exp: 'Bàn tay phải nắm được bàn tay trái, nhưng bàn tay trái không thể tự nắm lấy chính nó.' },
  { q: 'Một nông dân có 17 con cừu. Sau cơn bão, tất cả trừ 9 con bị sổng chuồng chạy mất. Hỏi trong chuồng còn lại mấy con?', opts: ['8 con', '9 con', '17 con', '0 con'], ans: 1, exp: '"Tất cả trừ 9 con" bị chạy mất — nghĩa là 9 con không chạy mất và vẫn còn ở trong chuồng.' },
  { q: 'Từ nào trong từ điển Tiếng Việt luôn luôn được viết "sai"?', opts: ['Từ "nghiêng"', 'Từ "lỗi"', 'Chính là từ "sai"', 'Không có từ nào'], ans: 2, exp: 'Mục từ "sai" trong từ điển đương nhiên luôn được in là chữ "sai".' },
  { q: 'Trong một năm dương lịch, có bao nhiêu tháng có ngày 28?', opts: ['Chỉ 1 tháng (Tháng 2)', '6 tháng', '7 tháng', 'Cả 12 tháng'], ans: 3, exp: 'Tất cả 12 tháng từ tháng 1 đến tháng 12 đều có ngày 28.' },
  { q: 'Nếu 5 cỗ máy dệt mất 5 phút để tạo ra 5 chiếc áo, thì 100 cỗ máy như vậy mất bao lâu để dệt xong 100 chiếc áo?', opts: ['100 phút', '20 phút', '5 phút', '1 phút'], ans: 2, exp: 'Mỗi máy mất 5 phút cho 1 chiếc áo; 100 máy vận hành đồng thời sẽ hoàn thành 100 chiếc áo sau đúng 5 phút.' },
  { q: 'Đám bèo trên mặt hồ cứ sau mỗi ngày lại nở gấp đôi diện tích. Biết sau 48 ngày thì bèo phủ kín mặt hồ. Hỏi mất bao nhiêu ngày để bèo phủ kín một nửa hồ?', opts: ['24 ngày', '36 ngày', '47 ngày', '46 ngày'], ans: 2, exp: 'Vì diện tích nhân đôi mỗi ngày nên ngay trước ngày phủ kín toàn bộ (ngày 48) đúng 1 ngày — tức ngày 47 — bèo đã phủ nửa mặt hồ.' },
  { q: 'Cái gì càng lấy bớt đi thì nó lại càng lớn hơn?', opts: ['Ngọn lửa', 'Cái hố trên mặt đất', 'Đám mây', 'Niềm vui'], ans: 1, exp: 'Đào đất lấy đi càng nhiều thì chiếc hố càng rộng và sâu hơn.' },
  { q: 'Chú ốc sên bò lên cột cao 10 mét: ban ngày bò lên 3 mét, ban đêm ngủ tụt xuống 2 mét. Hỏi đến ngày thứ mấy ốc sên chạm đỉnh cột?', opts: ['Ngày thứ 10', 'Ban ngày thứ 8', 'Ngày thứ 9', 'Ngày thứ 7'], ans: 1, exp: 'Hết ngày đêm thứ 7 ốc sên ở mốc 7m; trong ban ngày thứ 8 nó bò thêm 3m là chạm mốc 10m ngay mà không tụt xuống nữa.' },
  { q: 'Cái gì thuộc về riêng bạn, nhưng mọi người xung quanh lại dùng nó thường xuyên hơn chính bạn?', opts: ['Điện thoại cá nhân', 'Tên gọi của bạn', 'Chìa khóa nhà', 'Mạng Wi-Fi'], ans: 1, exp: 'Tên của bạn thuộc về bạn, nhưng bạn bè và người thân mới là người gọi tên đó hằng ngày.' },
  { q: '[Màn Đặc Biệt] Ngã rẽ có 2 con đường (1 đường tới Kho Báu, 1 đường vào Đầm Lầy), canh giữ bởi người thuộc Tộc Nói Thật hoặc Tộc Nói Dối. Chỉ được hỏi đúng 1 câu Có/Không, câu hỏi nào chắc chắn tìm ra đường Kho Báu?', opts: ['"Ông có phải người Tộc Nói Thật không?"', '"Đường bên trái có dẫn tới Kho Báu không?"', '"Nếu tôi hỏi ông rằng đường bên trái dẫn tới Kho Báu thì ông sẽ trả lời là Có phải không?"', '"Hôm nay trời có nắng không?"'], ans: 2, exp: 'Phép phủ định kép: Nếu đường trái đúng, người Thật trả lời "Có", còn người Dối (buộc phải nói ngược lại câu trả lời "Không" của mình) cũng trả lời "Có".' }
];

const MYSTIC_RUNES = ['🜂', '🜄', '🜁', '🜃', '☉', '☽', '⚝', '☥', '⚜', '❖', '✦', '❂'];

export function mountMindGame(modal, renderShell, playTone, duelTarget = 0) {
  let subMode = 'trap'; // 'trap' | 'reader' | 'create'
  let playMode = 'survival'; // 'survival' | 'blitz' | 'daily'
  let pool = [];
  let customTraps = [];
  try { customTraps = JSON.parse(localStorage.getItem('tuspace-custom-traps') || '[]'); } catch {}

  let cur = null;
  let picked = -1;
  let score = 0;
  let streak = 0;
  let lives = 3;
  let secretUnlocked = false;
  let best = getBestScore('mind', 0);
  let timeLeft = 60;
  let timerId = 0;
  let aiBusy = false;
  let notice = duelTarget > 0 ? `Thách đấu từ bạn bè: Hãy vượt cột mốc ${duelTarget} điểm!` : '';

  let readerStep = 0;
  let helperNum = 42;
  let useHelper = false;
  let targetRune = '❂';
  let runeMap = [];

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = 0; }
  }

  function buildMindReaderBoard() {
    targetRune = MYSTIC_RUNES[Math.floor(Math.random() * MYSTIC_RUNES.length)];
    const decoys = MYSTIC_RUNES.filter(r => r !== targetRune);
    runeMap = [];
    for (let n = 1; n <= 99; n++) {
      const isMagic = n % 9 === 0 && n <= 81;
      runeMap.push([n, isMagic ? targetRune : decoys[Math.floor(Math.random() * decoys.length)]]);
    }
    readerStep = 0;
  }

  function resetPool() {
    const base = [...customTraps, ...BRAIN_TRAPS.slice(0, -1)];
    for (let i = base.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [base[i], base[j]] = [base[j], base[i]];
    }
    pool = base;
  }

  function nextQuestion() {
    picked = -1;
    if (playMode === 'daily') {
      const base = BRAIN_TRAPS.slice(0, -1);
      cur = base[dayIndex(base.length)];
      return;
    }
    if (streak === 5 && !secretUnlocked) {
      secretUnlocked = true;
      cur = BRAIN_TRAPS[BRAIN_TRAPS.length - 1];
      notice = 'Chuỗi 5 câu đúng liên tiếp — Mở khóa Câu đố Nghịch lý Đặc biệt!';
      playTone('win');
      return;
    }
    if (!pool.length) resetPool();
    cur = pool.pop();
  }

  function startMode(nextPlayMode) {
    stopTimer();
    playMode = nextPlayMode;
    score = 0;
    streak = 0;
    lives = 3;
    secretUnlocked = false;
    resetPool();
    nextQuestion();
    if (playMode === 'blitz') {
      timeLeft = 60;
      timerId = setInterval(() => {
        timeLeft = Math.max(0, timeLeft - 1);
        const el = modal.querySelector('[data-rg-timer]');
        if (el) {
          el.textContent = `${timeLeft}s`;
          el.classList.toggle('danger', timeLeft <= 12);
        }
        if (timeLeft === 0) {
          stopTimer();
          picked = 99;
          playTone('lose');
          paint();
        }
      }, 1000);
    }
    paint();
  }

  function chooseOption(idx) {
    if (picked !== -1 || !cur) return;
    picked = idx;
    if (idx === cur.ans) {
      streak++;
      score += 20 + Math.min(40, streak * 5);
      if (playMode === 'blitz') timeLeft = Math.min(90, timeLeft + 3);
      saveBestScore('mind', score);
      best = getBestScore('mind', score);
      playTone(streak >= 3 ? 'combo' : 'win');
    } else {
      streak = 0;
      if (playMode === 'survival') lives = Math.max(0, lives - 1);
      playTone('lose');
    }
    paint();
  }

  async function generateAiTrap() {
    if (aiBusy) return;
    aiBusy = true;
    notice = 'Đang soạn câu hỏi tư duy ngược mới...';
    paint();
    try {
      const obj = await askGeminiJson('Hãy sáng tác 1 câu hỏi đố mẹo tư duy ngược thật thông minh, bất ngờ, tự nhiên bằng tiếng Việt. Trả về ĐÚNG JSON duy nhất: {"q":"...","opts":["A","B","C","D"],"ans":0,"exp":"Giải thích ngắn gọn vì sao bất ngờ"} với ans là 0..3.');
      if (obj?.q && Array.isArray(obj.opts) && obj.opts.length === 4 && Number.isInteger(obj.ans)) {
        cur = { q: String(obj.q), opts: obj.opts.map(String), ans: Math.max(0, Math.min(3, obj.ans)), exp: String(obj.exp || '') };
        picked = -1;
        notice = 'Đã tạo câu hỏi mới thành công.';
        playTone('card');
      }
    } catch {
      notice = 'Đang sử dụng bộ câu hỏi tuyển chọn.';
    } finally {
      aiBusy = false;
      paint();
    }
  }

  function paint() {
    const gameOver = (playMode === 'survival' && lives <= 0) || (playMode === 'blitz' && timeLeft <= 0);
    let bodyHtml = '';

    if (subMode === 'reader') {
      const d1 = Math.floor(helperNum / 10), d2 = helperNum % 10;
      const diffVal = helperNum - (d1 + d2);

      bodyHtml = `<div class="rg-stage-card mind-velvet-table">
        ${readerStep === 0 ? `
          <div class="mind-steps-bar">
            <div class="mind-step-item"><b>1</b><span>Nghĩ 1 số có 2 chữ số (10–99)</span></div>
            <div class="mind-step-item"><b>2</b><span>Trừ đi tổng 2 chữ số của nó</span></div>
            <div class="mind-step-item"><b>3</b><span>Nhớ ký hiệu ở số kết quả</span></div>
          </div>
          <div class="mind-helper-row">
            <button type="button" class="vtk-mini-chip ${useHelper ? 'primary' : ''}" data-mind-toggle-helper="1">${useHelper ? 'Đang bật nháp tính nhanh' : 'Bật thước tính nhẩm nhanh (tùy chọn)'}</button>
            ${useHelper ? `<div class="mind-slider-calc">
              <span>Thử kéo số: <b id="mind-hlp-n">${helperNum}</b> → ${helperNum} − (${d1} + ${d2}) = <strong id="mind-hlp-res">${diffVal}</strong></span>
              <input id="mind-hlp-range" aria-label="Số thử nhẩm" type="range" min="10" max="99" value="${helperNum}">
            </div>` : '<span class="vtk-subtle-note">Ví dụ: Nghĩ số 42 → lấy 42 − (4 + 2) = 36 → tìm ô số 36 bên dưới.</span>'}
          </div>
          <div class="mind-grid">${runeMap.map(([n, sym]) => `<div class="mind-cell ${useHelper && n === diffVal ? 'is-focus' : ''}" data-mind-n="${n}">${n}<b>${sym}</b></div>`).join('')}</div>
          <div class="jduel-actions" style="margin-top:10px">
            <button type="button" class="btn main" data-mind-reveal="1">Giải mã ký hiệu trong đầu tôi</button>
            <button type="button" class="btn" data-mind-reroll="1">Đổi bảng cổ ngữ khác</button>
          </div>
        ` : `
          <div class="crystal-orb-stage">
            <div class="crystal-orb-globe">
              <svg class="crystal-orb-svg" viewBox="0 0 140 140" aria-hidden="true">
                <defs>
                  <radialGradient id="orbCore" cx="38%" cy="32%" r="65%">
                    <stop offset="0%" stop-color="#f5d0fe" stop-opacity=".95"/>
                    <stop offset="38%" stop-color="#a855f7" stop-opacity=".75"/>
                    <stop offset="78%" stop-color="#3b0764" stop-opacity=".94"/>
                    <stop offset="100%" stop-color="#0f0722"/>
                  </radialGradient>
                </defs>
                <ellipse cx="70" cy="126" rx="42" ry="8" fill="rgba(0,0,0,.65)"/>
                <path d="M44 114h52l-6 12H50z" fill="#d97706" stroke="#fde68a" stroke-width="1.5"/>
                <circle cx="70" cy="64" r="52" fill="url(#orbCore)" stroke="#fde68a" stroke-width="2"/>
                <ellipse cx="52" cy="42" rx="16" ry="9" transform="rotate(-28 52 42)" fill="rgba(255,255,255,.45)"/>
              </svg>
              <span class="crystal-orb-rune">${targetRune}</span>
            </div>
            <div class="crystal-orb-title">Ký hiệu bạn đang giữ trong tâm trí là <b>${targetRune}</b></div>
            <p style="font:400 12.5px/1.5 var(--body);color:#e9d5ff;margin:6px auto 0;max-width:460px">Quy luật đại số: Mọi số có 2 chữ số (10a + b) khi trừ đi (a + b) luôn bằng 9×a — nằm trên đường chéo bội số của 9, và cổ ngữ được tráo mới sau mỗi ván.</p>
          </div>
          <div class="jduel-actions">
            <button type="button" class="btn main" data-mind-reroll="1">Thử lại với con số khác</button>
          </div>
        `}
      </div>`;
    } else if (subMode === 'create') {
      bodyHtml = `<form id="mind-custom-form" class="rg-stage-card mind-velvet-table">
        <span class="rg-kicker">Tự tạo câu đố mới</span>
        <div class="vtk-field"><label>Nội dung câu hỏi</label><input name="q" required maxlength="260" placeholder="Ví dụ: Cái gì càng rửa càng bẩn?"></div>
        <div class="vtk-grid2">
          <div class="vtk-field"><label>Đáp án đúng</label><input name="a0" required maxlength="100" placeholder="Nước"></div>
          <div class="vtk-field"><label>Phương án nhiễu 1</label><input name="a1" required maxlength="100" placeholder="Áo trắng"></div>
          <div class="vtk-field"><label>Phương án nhiễu 2</label><input name="a2" required maxlength="100" placeholder="Đôi giày"></div>
          <div class="vtk-field"><label>Phương án nhiễu 3</label><input name="a3" required maxlength="100" placeholder="Chiếc cốc"></div>
        </div>
        <div class="vtk-field"><label>Giải thích đáp án</label><input name="exp" required maxlength="220" placeholder="Khi rửa đồ vật, mọi bụi bẩn đều hòa vào nước."></div>
        <div class="jduel-actions"><button type="submit" class="btn main">Lưu & Chơi thử ngay</button></div>
      </form>`;
    } else if (gameOver) {
      bodyHtml = `<div class="rg-stage-card mind-velvet-table" style="text-align:center">
        <span class="rg-kicker">Hoàn thành lượt chơi</span>
        <h4 style="font:800 22px/1.3 var(--head);color:#fde68a;margin:6px 0">Tổng điểm: ${score} · Kỷ lục: ${best}</h4>
        <p style="color:#e9d5ff;font-size:13.5px;margin:0 0 14px">Thử sức lại để phá kỷ lục hoặc gửi liên kết thách đấu bạn bè.</p>
        <div class="jduel-actions">
          <button type="button" class="btn main" data-mind-restart="1">Chơi ván mới</button>
          <button type="button" class="btn" data-mind-duel="1">Sao chép link thách đấu</button>
        </div>
      </div>`;
    } else if (cur) {
      bodyHtml = `<div class="rg-stage-card mind-velvet-table">
        <div class="tarot-scroll-box">
          <span class="rg-kicker">${playMode === 'daily' ? 'Câu đố hôm nay' : cur.q.startsWith('[Màn Đặc Biệt') ? 'Màn Nghịch Lý Đặc Biệt' : `Chuỗi trả lời đúng: ${streak}`}</span>
          <p class="rg-question">${esc(cur.q)}</p>
        </div>
        <div class="rg-options">
          ${cur.opts.map((opt, idx) => {
            const cls = picked === -1 ? '' : idx === cur.ans ? 'correct' : idx === picked ? 'wrong' : '';
            return `<button type="button" class="rg-opt mind-plaque ${cls}" data-mind-opt="${idx}" ${picked !== -1 ? 'disabled' : ''}>
              <span class="rg-opt-key">${['A', 'B', 'C', 'D'][idx]}</span>
              <span>${esc(opt)}</span>
            </button>`;
          }).join('')}
        </div>
        ${picked !== -1 ? `<div class="rg-explain ${picked === cur.ans ? '' : 'bad'}">
          <b>${picked === cur.ans ? 'Chính xác:' : 'Đáp án thực sự:'}</b> ${esc(cur.exp)}
        </div>` : ''}
      </div>
      <div class="jduel-actions">
        ${picked !== -1 && playMode !== 'daily' ? `<button type="button" class="btn main" data-mind-next="1">Câu tiếp theo →</button>` : ''}
        <button type="button" class="btn" data-mind-ai="1" ${aiBusy ? 'disabled' : ''}>${aiBusy ? 'Đang tạo...' : 'Tạo câu đố mới (AI)'}</button>
        <button type="button" class="btn" data-mind-duel="1">Thách đấu bạn bè</button>
      </div>`;
    }

    renderShell(`
      <div class="rg-subbar">
        <div class="rg-pills">
          <button type="button" class="rg-pill ${subMode === 'trap' && playMode === 'survival' ? 'active' : ''}" data-mind-mode="survival">Sinh tồn</button>
          <button type="button" class="rg-pill ${subMode === 'trap' && playMode === 'blitz' ? 'active' : ''}" data-mind-mode="blitz">Đua 60 giây</button>
          <button type="button" class="rg-pill ${subMode === 'trap' && playMode === 'daily' ? 'active' : ''}" data-mind-mode="daily">Câu đố ngày</button>
          <button type="button" class="rg-pill ${subMode === 'reader' ? 'active' : ''}" data-mind-sub="reader">Quả cầu đọc tâm trí</button>
          <button type="button" class="rg-pill ${subMode === 'create' ? 'active' : ''}" data-mind-sub="create">Tự tạo đố</button>
        </div>
      </div>
      ${subMode === 'trap' ? `<div class="rg-hud-strip">
        <span>Điểm: <b>${score}</b> · Kỷ lục: <b>${best}</b></span>
        ${playMode === 'survival' ? `<span style="display:inline-flex;align-items:center;gap:6px">Lượt còn: ${renderLifePips(lives, 3)}</span>` : ''}
        ${playMode === 'blitz' ? `<span class="rg-timer-badge ${timeLeft <= 12 ? 'danger' : ''}" data-rg-timer>${timeLeft}s</span>` : ''}
      </div>` : ''}
      ${notice ? `<p class="jduel-status is-highlight" style="margin-bottom:9px">${esc(notice)}</p>` : ''}
      ${bodyHtml}
    `, 'Bẫy Tư Duy & Đọc Tâm Trí', 'mind', true, 'Lá bài III · Thánh điện tư duy');

    modal.querySelectorAll('[data-mind-mode]').forEach(b => b.addEventListener('click', () => {
      subMode = 'trap'; notice = ''; playTone('tap'); startMode(b.dataset.mindMode);
    }));
    modal.querySelectorAll('[data-mind-sub]').forEach(b => b.addEventListener('click', () => {
      stopTimer(); subMode = b.dataset.mindSub; notice = '';
      if (subMode === 'reader') buildMindReaderBoard();
      playTone('card'); paint();
    }));
    modal.querySelector('[data-mind-toggle-helper]')?.addEventListener('click', () => {
      useHelper = !useHelper; playTone('tap'); paint();
    });
    modal.querySelector('#mind-hlp-range')?.addEventListener('input', e => {
      helperNum = Number(e.target.value) || 42;
      const a = Math.floor(helperNum / 10), b = helperNum % 10, df = helperNum - (a + b);
      const nEl = modal.querySelector('#mind-hlp-n');
      const rEl = modal.querySelector('#mind-hlp-res');
      if (nEl) nEl.textContent = String(helperNum);
      if (rEl) rEl.textContent = String(df);
      const calcSpan = e.target.previousElementSibling;
      if (calcSpan) calcSpan.innerHTML = `Thử kéo số: <b>${helperNum}</b> → ${helperNum} − (${a} + ${b}) = <strong>${df}</strong>`;
      modal.querySelectorAll('[data-mind-n]').forEach(c => c.classList.toggle('is-focus', Number(c.dataset.mindN) === df));
    });
    modal.querySelectorAll('[data-mind-opt]').forEach(b => b.addEventListener('click', () => chooseOption(Number(b.dataset.mindOpt))));
    modal.querySelector('[data-mind-next]')?.addEventListener('click', () => { notice = ''; playTone('card'); nextQuestion(); paint(); });
    modal.querySelector('[data-mind-restart]')?.addEventListener('click', () => { notice = ''; startMode(playMode); });
    modal.querySelector('[data-mind-ai]')?.addEventListener('click', generateAiTrap);
    modal.querySelector('[data-mind-reveal]')?.addEventListener('click', () => { readerStep = 1; playTone('win'); paint(); });
    modal.querySelector('[data-mind-reroll]')?.addEventListener('click', () => { buildMindReaderBoard(); playTone('card'); paint(); });
    modal.querySelector('[data-mind-duel]')?.addEventListener('click', async () => {
      await copyChallengeLink('mind', Math.max(score, best, 60), 'Bẫy Tư Duy');
      notice = 'Đã sao chép liên kết thách đấu vào bộ nhớ tạm.';
      playTone('chip'); paint();
    });
    modal.querySelector('#mind-custom-form')?.addEventListener('submit', e => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target));
      const rawOpts = [
        { t: String(fd.a0 || '').trim(), ok: true },
        { t: String(fd.a1 || '').trim(), ok: false },
        { t: String(fd.a2 || '').trim(), ok: false },
        { t: String(fd.a3 || '').trim(), ok: false }
      ].sort(() => Math.random() - 0.5);
      const item = {
        q: String(fd.q || '').trim(),
        opts: rawOpts.map(x => x.t),
        ans: rawOpts.findIndex(x => x.ok),
        exp: String(fd.exp || '').trim()
      };
      customTraps.unshift(item);
      try { localStorage.setItem('tuspace-custom-traps', JSON.stringify(customTraps.slice(0, 30))); } catch {}
      subMode = 'trap';
      cur = item;
      picked = -1;
      notice = 'Đã lưu câu đố mới của bạn lên bàn chơi.';
      playTone('win');
      paint();
    });
  }

  buildMindReaderBoard();
  startMode('survival');
  return () => stopTimer();
}

// ============================================================================
// IV. PHÒNG HỒ SƠ TRINH THÁM — PHÁ ÁN NHANH 60 GIÂY
// ============================================================================
const CRIME_CASES = [
  {
    code: 'HS-01', title: 'Biệt Thự Đêm Mưa Bão',
    scene: 'Lúc 23:00 đêm mưa bão làm mất điện toàn khu phố từ 21:30, viên kim cương xanh trong phòng đọc sách bị đánh cắp. Ba người có mặt tại biệt thự khai báo như sau:',
    clues: [
      ['Chân nến sáp', 'Trên bàn đọc sách chỉ có nến sáp vừa mới thắp sáng.'],
      ['Trạm điện khu vực', 'Điện lực xác nhận mất điện toàn tuyến từ 21:30 đến sáng hôm sau.'],
      ['Chốt cửa sổ', 'Cửa sổ phòng đọc sách vẫn cài chốt khóa từ bên trong.']
    ],
    suspects: [
      ['Quản gia Lâm', '"Lúc 22:45 tôi cầm đèn pin đi kiểm tra các cửa sổ tầng trệt."'],
      ['Đầu bếp Hòa', '"Từ 22:30 đến 23:00 tôi đang ủi bộ vest dạ hội bằng bàn ủi điện dưới phòng giặt."'],
      ['Thư ký Mai', '"Tôi ngồi đọc tiểu thuyết bên ánh nến trong phòng riêng từ 22:00."']
    ],
    culprit: 1,
    deduction: 'Mất điện toàn khu phố từ 21:30 nên Đầu bếp Hòa không thể dùng bàn ủi điện lúc 22:30. Lời khai ngoại phạm hoàn toàn mâu thuẫn.'
  },
  {
    code: 'HS-02', title: 'Dòng Chữ Trên Kính Mờ',
    scene: 'Sáng mùa đông 2°C, căn hộ áp mái bị mất cổ vật. Kẻ gian muốn tạo hiện trường giả như có người lạ đột nhập từ ban công bên ngoài.',
    clues: [
      ['Mặt kính ngưng tụ sương', 'Hơi ấm trong phòng gặp lạnh tạo lớp sương mờ dày ở mặt TRONG tấm kính.'],
      ['Nét chữ viết tay', 'Chữ cảnh cáo được vạch rõ nét trực tiếp lên lớp hơi nước mờ mà không nhòe.'],
      ['Ổ khóa từ cửa chính', 'Hệ thống khóa từ không có dấu hiệu cạy phá, chỉ mở được bằng thẻ nội bộ.']
    ],
    suspects: [
      ['Bảo vệ Tuấn', '"Chắc chắn kẻ trộm trèo lên ban công viết chữ dọa ở mặt ngoài kính rồi lẻn vào!"'],
      ['Trợ lý Khoa', '"Đêm qua hệ thống sưởi trong phòng vẫn chạy đều ở mức 24°C."'],
      ['Lao công Lan', '"Tôi dọn phòng xong và quẹt thẻ ra về từ 19:00 tối qua."']
    ],
    culprit: 0,
    deduction: 'Ngoài trời lạnh, trong phòng ấm nên hơi nước chỉ đọng ở mặt TRONG kính. Muốn viết lên lớp hơi nước đó phải đứng từ bên trong phòng — Bảo vệ Tuấn đã dựng hiện trường giả.'
  },
  {
    code: 'HS-03', title: 'Hai Ly Trà Đá Giống Hệt Nhau',
    scene: 'Hai doanh nhân Hùng và Đạt gọi hai ly trà chanh đá giống hệt nhau. Hùng uống cạn sạch ngay lúc vừa mang ra thì bình an vô sự; Đạt vừa nghe điện thoại 20 phút vừa uống từ từ thì trúng độc.',
    clues: [
      ['Phần nước đá tan', 'Độc tố chỉ xuất hiện trong phần nước đá tan ra ở đáy ly của Đạt.'],
      ['Bình pha trà chung', 'Cả hai ly đều rót từ cùng một bình trà hoàn toàn sạch.'],
      ['Khâu bỏ đá viên', 'Phục vụ bàn Vinh là người trực tiếp gắp đá viên vào hai ly.']
    ],
    suspects: [
      ['Bếp trưởng pha chế', '"Tôi pha chung một bình trà lớn cho cả bàn."'],
      ['Phục vụ Vinh', '"Hai vị khách uống cùng bình trà và cùng loại đá, làm sao tôi hạ độc riêng được!"'],
      ['Tài xế riêng', '"Tôi đợi ngoài sảnh suốt bữa hẹn."']
    ],
    culprit: 1,
    deduction: 'Chất độc được đóng băng bên trong ruột viên đá. Hùng uống hết ngay khi đá chưa kịp tan nên thoát nạn, còn Đạt ngồi 20 phút khiến đá chứa độc tan ra.'
  },
  {
    code: 'HS-04', title: 'Tờ Ngân Phiếu Giữa Trang Sách',
    scene: 'Chủ tiệm đồ cổ trình báo bị mất tờ ngân phiếu mệnh giá lớn mà ông khẳng định vừa kẹp "vào giữa trang 45 và trang 46" cuốn từ điển cổ đặt trên bàn.',
    clues: [
      ['Quy chuẩn đóng sách in', 'Mọi cuốn sách chuẩn đều in trang lẻ (45) ở mặt trước bên phải và trang chẵn (46) ở ngay mặt sau của cùng tờ giấy đó.'],
      ['Camera lối vào', 'Không có bất kỳ ai bước vào phòng làm việc suốt buổi sáng.'],
      ['Hồ sơ bảo hiểm', 'Chủ tiệm vừa ký hợp đồng bảo hiểm bồi thường mất cắp ngày hôm trước.']
    ],
    suspects: [
      ['Nhân viên thu ngân', '"Em chỉ trực ở quầy thu ngân tầng trệt."'],
      ['Khách xem hàng', '"Tôi chỉ đứng xem tủ gốm ngoài phòng trưng bày."'],
      ['Chủ tiệm đồ cổ', '"Chính tay tôi kẹp tờ ngân phiếu vào giữa trang 45 và trang 46 tối hôm qua!"']
    ],
    culprit: 2,
    deduction: 'Trang 45 và trang 46 là hai mặt của cùng một tờ giấy nên không thể kẹp bất cứ vật gì vào giữa hai trang đó. Chủ tiệm đã khai gian nhằm trục lợi bảo hiểm.'
  },
  {
    code: 'HS-05', title: 'Khoảng Sân Khô Dưới Gầm Xe',
    scene: 'Lúc 08:00 sáng, chiếc đồng hồ kỷ niệm trong phòng họp biến mất. Ba nhân sự có chìa khóa đều nói mình vừa lái xe tới công ty lúc 07:50.',
    clues: [
      ['Cơn mưa sáng sớm', 'Trời mưa rào lớn liên tục từ 06:30 đến 07:45 sáng.'],
      ['Bãi đỗ xe ngoài trời', 'Riêng khoảng bê tông dưới gầm ô tô của Phó phòng Nam khô ráo hoàn toàn.'],
      ['Lối cầu thang phụ', 'Cửa phụ từ bãi xe lên phòng họp mở khóa bằng thẻ nhân viên.']
    ],
    suspects: [
      ['Trưởng phòng Hà', '"Tôi lái xe tới lúc 07:50 ngay khi mưa vừa ngớt" (gầm xe ướt).'],
      ['Phó phòng Nam', '"Tôi cũng vừa mới lái xe từ nhà tới đỗ vào bãi lúc 07:50 sáng nay thôi!"'],
      ['Kế toán Thảo', '"Tôi đi xe buýt tới cổng công ty lúc 07:52."']
    ],
    culprit: 1,
    deduction: 'Mưa lớn suốt từ 06:30 đến 07:45 — nếu Nam mới đỗ xe lúc 07:50 thì mặt sân dưới gầm xe phải ướt. Gầm xe khô chứng tỏ xe đã đỗ ở đó từ trước cơn mưa.'
  },
  {
    code: 'HS-06', title: 'Cuộn Băng Cassette Tua Sẵn',
    scene: 'Nhà sưu tầm bị đánh ngất trên ghế, trên bàn có máy ghi âm băng cassette. Khi thám tử bấm nút Play, băng phát ngay từ đầu giọng nạn nhân rồi vang lên tiếng va chạm.',
    clues: [
      ['Vị trí cuộn băng từ', 'Cuộn băng đã được tua ngược về đúng vạch đầu tiên (00:00), bấm Play là phát ngay.'],
      ['Dấu vết hiện trường', 'Nạn nhân ngất đi ngay khoảnh khắc tiếng va chạm cuối đoạn băng vang lên.'],
      ['Hai tách cà phê', 'Trên bàn trà có hai tách cà phê còn ấm.']
    ],
    suspects: [
      ['Bác bảo vệ khu phố', '"Tôi đi tuần ngang qua thấy cửa khép hờ nên báo cảnh sát."'],
      ['Đối tác đang nợ tiền', '"Khi tôi ghé qua thì ông ấy đã tự thu âm xong và bất tỉnh rồi!"'],
      ['Nhân viên bưu tá', '"Tôi chỉ bỏ thư ở hòm thư ngoài cổng."']
    ],
    culprit: 1,
    deduction: 'Nếu nạn nhân bất tỉnh ngay cuối đoạn ghi âm thì không thể tự bấm dừng và tua ngược cuộn băng về đầu 00:00. Chính kẻ dựng hiện trường đã tua lại băng.'
  },
  {
    code: 'HS-07', title: '[Hồ Sơ Đặc Biệt] Hàng Dấu Chân Độc Đạo Trên Tuyết',
    scene: 'Sau đêm tuyết rơi dày từ 22:00 đến 04:00 sáng, bức tranh quý trong biệt thự giữa vườn tuyết biến mất. Ngoài sân chỉ có duy nhất một hàng dấu chân hướng mũi giày từ cổng vào nhà, không có dấu chân đi ra.',
    clues: [
      ['Độ sâu vết giày', 'Vết giày lún sâu bất thường và mũi giày đều hướng từ cổng vào bậc thềm.'],
      ['Thời điểm tuyết tạnh', 'Khí tượng xác nhận tuyết ngừng rơi hẳn lúc 04:00 sáng, mặt tuyết phẳng nguyên.'],
      ['Lục soát toàn bộ nhà', 'Kiểm tra kỹ toàn bộ biệt thự lúc 06:00 nhưng bức tranh đã được tuồn ra hốc cây sát cổng.']
    ],
    suspects: [
      ['Vệ sĩ ca sáng (05:30)', '"Lúc 05:30 tôi mới bước từ cổng vào nhà nhận ca!"'],
      ['Khách hẹn buổi sáng', '"Tôi còn chưa bước qua cổng biệt thự."'],
      ['Quản gia ngủ lại trong nhà', '"Tôi ở trong phòng tầng 1 suốt đêm không hề bước ra sân tuyết."']
    ],
    culprit: 2,
    deduction: 'Quản gia ở sẵn trong nhà đã lấy bức tranh lúc 04:30 sáng, đi giật lùi từ nhà ra cổng để giấu tranh (tạo mũi giày hướng vào nhà), rồi bước đè lên chính vết chân đó quay vào.'
  }
];

export function mountDetectiveGame(modal, renderShell, playTone, duelTarget = 0) {
  let mode = '60s';
  let pool = [];
  let cur = null;
  let inspected = new Set();
  let picked = -1;
  let score = 0;
  let streak = 0;
  let badges = 3;
  let best = getBestScore('detective', 0);
  let secretDone = false;
  let timeLeft = 60;
  let timerId = 0;
  let aiBusy = false;
  let hintShown = false;
  let notice = duelTarget > 0 ? `Thách đấu Thám tử: Hãy vượt mốc ${duelTarget} điểm phá án!` : '';

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = 0; }
  }

  function armTimer() {
    stopTimer();
    if (mode !== '60s') return;
    timeLeft = 60;
    timerId = setInterval(() => {
      if (picked !== -1) return;
      timeLeft = Math.max(0, timeLeft - 1);
      const el = modal.querySelector('[data-det-timer]');
      if (el) {
        el.textContent = `${timeLeft}s`;
        el.classList.toggle('danger', timeLeft <= 15);
      }
      if (timeLeft === 0) {
        picked = 99;
        badges = Math.max(0, badges - 1);
        playTone('lose');
        paint();
      }
    }, 1000);
  }

  function resetCases() {
    const base = CRIME_CASES.slice(0, -1).slice();
    for (let i = base.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [base[i], base[j]] = [base[j], base[i]];
    }
    pool = base;
  }

  function loadNextCase() {
    picked = -1;
    inspected = new Set();
    hintShown = false;
    if (mode === 'daily') {
      const reg = CRIME_CASES.slice(0, -1);
      cur = reg[dayIndex(reg.length)];
      stopTimer();
      return;
    }
    if (streak === 4 && !secretDone) {
      secretDone = true;
      cur = CRIME_CASES[CRIME_CASES.length - 1];
      notice = 'Đã mở khóa Hồ sơ Đặc biệt Cấp S!';
      playTone('win');
    } else {
      if (!pool.length) resetCases();
      cur = pool.pop();
    }
    armTimer();
  }

  function startDetective(nextMode) {
    mode = nextMode;
    score = 0;
    streak = 0;
    badges = 3;
    secretDone = false;
    resetCases();
    loadNextCase();
    paint();
  }

  function accuse(idx) {
    if (picked !== -1 || !cur) return;
    picked = idx;
    if (idx === cur.culprit) {
      streak++;
      const speedBonus = mode === '60s' ? Math.round(timeLeft * 0.6) : 15;
      score += 35 + speedBonus + streak * 5;
      saveBestScore('detective', score);
      best = getBestScore('detective', score);
      playTone('win');
    } else {
      streak = 0;
      badges = Math.max(0, badges - 1);
      playTone('lose');
    }
    paint();
  }

  async function generateAiCase() {
    if (aiBusy) return;
    aiBusy = true;
    notice = 'Đang dựng hồ sơ vụ án suy luận mới...';
    paint();
    try {
      const obj = await askGeminiJson('Hãy sáng tác 1 vụ án suy luận logic ngắn 60 giây (không bạo lực, tập trung mâu thuẫn vật lý/thời gian sắc bén) bằng tiếng Việt. Trả về ĐÚNG JSON: {"code":"HS-AI","title":"...","scene":"...","clues":[["Vật chứng 1","Chi tiết"],["Vật chứng 2","Chi tiết"],["Vật chứng 3","Chi tiết"]],"suspects":[["Tên 1","Lời khai 1"],["Tên 2","Lời khai 2"],["Tên 3","Lời khai 3"]],"culprit":1,"deduction":"Giải thích mâu thuẫn phá án"}');
      if (obj?.scene && Array.isArray(obj.clues) && Array.isArray(obj.suspects) && Number.isInteger(obj.culprit)) {
        cur = obj;
        picked = -1;
        inspected = new Set([0, 1, 2]);
        hintShown = false;
        notice = 'Đã mở hồ sơ vụ án mới.';
        armTimer();
        playTone('card');
      }
    } catch {
      notice = 'Đang mở hồ sơ từ kho lưu trữ.';
    } finally {
      aiBusy = false;
      paint();
    }
  }

  function paint() {
    const outOfBadges = mode === 'career' && badges <= 0;
    const totalClues = cur?.clues?.length || 3;
    const openedCount = hintShown || picked !== -1 ? totalClues : inspected.size;

    renderShell(`
      <div class="rg-subbar">
        <div class="rg-pills">
          <button type="button" class="rg-pill ${mode === '60s' ? 'active' : ''}" data-det-mode="60s">Phá án 60 giây</button>
          <button type="button" class="rg-pill ${mode === 'career' ? 'active' : ''}" data-det-mode="career">Chuỗi hồ sơ</button>
          <button type="button" class="rg-pill ${mode === 'daily' ? 'active' : ''}" data-det-mode="daily">Hồ sơ hôm nay</button>
        </div>
      </div>
      <div class="rg-hud-strip">
        <span>Điểm: <b>${score}</b> · Kỷ lục: <b>${best}</b></span>
        ${mode === 'career' ? `<span style="display:inline-flex;align-items:center;gap:6px">Huy hiệu: ${renderLifePips(badges, 3)}</span>` : ''}
        ${mode === '60s' ? `<span class="rg-timer-badge ${timeLeft <= 15 ? 'danger' : ''}" data-det-timer>${timeLeft}s</span>` : `<span>Chuỗi phá án: <b>${streak}</b></span>`}
      </div>
      ${notice ? `<p class="jduel-status is-highlight" style="margin-bottom:8px">${esc(notice)}</p>` : ''}
      ${outOfBadges ? `
        <div class="rg-stage-card noir-desk-table" style="text-align:center">
          <span class="rg-kicker">Khép lại đợt điều tra</span>
          <h4 style="font:800 21px/1.3 var(--head);color:#fde68a;margin:6px 0">Điểm tổng kết: ${score} · Kỷ lục: ${best}</h4>
          <div class="jduel-actions" style="margin-top:12px">
            <button type="button" class="btn main" data-det-restart="1">Nhận loạt hồ sơ mới</button>
            <button type="button" class="btn" data-det-duel="1">Sao chép link thách đấu</button>
          </div>
        </div>
      ` : cur ? `
        <div class="rg-stage-card noir-desk-table">
          <div class="case-dossier-folder">
            <div class="case-dossier-top">
              <span class="case-folder-tab">Hồ sơ ${esc(cur.code || 'HS')} · ${esc(cur.title)}</span>
              <span class="crimson-stamp">${cur.code === 'HS-07' ? 'CẤP S' : 'HỒ SƠ MẬT'}</span>
            </div>
            <p class="case-scene-text">${esc(cur.scene)}</p>
            <div class="det-clue-head">
              <span>Bước 1 — Chạm để lật xem vật chứng (${openedCount}/${totalClues}):</span>
              ${openedCount < totalClues ? `<button type="button" class="vtk-text-link" data-det-hint="1">Lật mở cả 3</button>` : ''}
            </div>
            <div class="det-clues">
              ${(cur.clues || []).map(([head, detail], idx) => {
                const open = inspected.has(idx) || picked !== -1 || hintShown;
                return `<button type="button" class="det-clue det-evidence-card ${open ? 'inspected' : ''}" data-det-clue="${idx}">
                  <i class="det-pin" aria-hidden="true"></i>
                  <strong>${LOUPE_SVG}<span>${esc(head)}</span></strong>
                  <small>${open ? esc(detail) : 'Chạm để kiểm tra chi tiết vật chứng...'}</small>
                </button>`;
              }).join('')}
            </div>
          </div>
          <div class="det-accuse-title">Bước 2 — Chọn người có lời khai mâu thuẫn / thủ phạm:</div>
          <div class="rg-options" style="grid-template-columns:1fr">
            ${(cur.suspects || []).map(([name, quote], idx) => {
              const cls = picked === -1 ? '' : idx === cur.culprit ? 'correct' : idx === picked ? 'wrong' : '';
              return `<button type="button" class="rg-opt suspect-dossier ${cls}" data-det-accuse="${idx}" ${picked !== -1 ? 'disabled' : ''}>
                <span class="rg-opt-key">0${idx + 1}</span>
                <span style="flex:1"><b style="color:#fde68a">${esc(name)}:</b> ${esc(quote)}</span>
                ${picked === -1 ? '<em class="suspect-pick-tag">Kết luận →</em>' : ''}
              </button>`;
            }).join('')}
          </div>
          ${picked !== -1 ? `<div class="rg-explain ${picked === cur.culprit ? '' : 'bad'}">
            <b>${picked === cur.culprit ? 'Kết luận chính xác:' : 'Mấu chốt vụ án:'}</b> ${esc(cur.deduction)}
          </div>` : ''}
        </div>
        <div class="jduel-actions">
          ${picked !== -1 && mode !== 'daily' ? `<button type="button" class="btn main" data-det-next="1">Hồ sơ tiếp theo →</button>` : ''}
          <button type="button" class="btn" data-det-ai="1" ${aiBusy ? 'disabled' : ''}>${aiBusy ? 'Đang dựng án...' : 'Tạo hồ sơ mới (AI)'}</button>
          <button type="button" class="btn" data-det-duel="1">Thách đấu bạn bè</button>
        </div>
      ` : ''}
    `, 'Phá Án Nhanh 60 Giây', 'detective', true, 'Lá bài IV · Phòng hồ sơ trinh thám');

    modal.querySelectorAll('[data-det-mode]').forEach(b => b.addEventListener('click', () => { notice = ''; playTone('tap'); startDetective(b.dataset.detMode); }));
    modal.querySelectorAll('[data-det-clue]').forEach(b => b.addEventListener('click', () => {
      inspected.add(Number(b.dataset.detClue));
      playTone('tile');
      paint();
    }));
    modal.querySelectorAll('[data-det-accuse]').forEach(b => b.addEventListener('click', () => accuse(Number(b.dataset.detAccuse))));
    modal.querySelector('[data-det-hint]')?.addEventListener('click', () => { hintShown = true; playTone('chip'); paint(); });
    modal.querySelector('[data-det-next]')?.addEventListener('click', () => { notice = ''; playTone('card'); loadNextCase(); paint(); });
    modal.querySelector('[data-det-restart]')?.addEventListener('click', () => { notice = ''; startDetective(mode); });
    modal.querySelector('[data-det-ai]')?.addEventListener('click', generateAiCase);
    modal.querySelector('[data-det-duel]')?.addEventListener('click', async () => {
      await copyChallengeLink('detective', Math.max(score, best, 70), 'Phá Án 60 Giây');
      notice = 'Đã sao chép liên kết thách đấu vào bộ nhớ tạm.';
      playTone('chip'); paint();
    });
  }

  startDetective('60s');
  return () => stopTimer();
}

// ============================================================================
// V. BẢO TÀNG MẬT MÃ — ĐUỔI HÌNH BẮT CHỮ VECTOR · MA TRẬN LOGIC · CRYPTEX
// ============================================================================
const ART_SVGS = {
  sun: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="13" fill="#fbbf24"/><g stroke="#fde68a" stroke-width="3" stroke-linecap="round"><path d="M32 7v7M32 50v7M7 32h7M50 32h7M14 14l5 5M45 45l5 5M50 14l-5 5M19 45l-5 5"/></g></svg>',
  rain: '<svg viewBox="0 0 64 64"><path d="M18 36h29a10 10 0 0 0 1-19.9A14 14 0 0 0 21 14a11 11 0 0 0-3 22z" fill="#94a3b8"/><g stroke="#38bdf8" stroke-width="3" stroke-linecap="round"><path d="M22 43l-3 9M33 43l-3 9M44 43l-3 9"/></g></svg>',
  fire: '<svg viewBox="0 0 64 64"><path d="M33 8c3 10-7 15-5 25 3-3 6-7 6-12 9 7 12 18 6 28-4 6-13 9-20 5-8-5-9-16-3-24 2 4 5 6 8 6-2-9 2-19 8-28z" fill="#f97316"/><path d="M32 31c2 5-3 9-1 14 2-2 4-4 4-7 4 4 5 10 1 14-3 3-8 3-11 0-3-4-2-10 2-14 2-3 3-5 5-7z" fill="#fde047"/></svg>',
  gold: '<svg viewBox="0 0 64 64"><polygon points="10,46 20,24 44,24 54,46" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/><polygon points="20,24 25,32 39,32 44,24" fill="#fef08a" opacity=".6"/><path d="M16 15l3 3M48 15l-3 3M32 10v5" stroke="#fde68a" stroke-width="2.5" stroke-linecap="round"/></svg>',
  fish: '<svg viewBox="0 0 64 64"><path d="M12 32c10-12 25-13 35-3l9-8v22l-9-8c-10 10-25 9-35-3z" fill="#fb923c" stroke="#fed7aa" stroke-width="2"/><circle cx="22" cy="29" r="2.5" fill="#0f172a"/></svg>',
  wave: '<svg viewBox="0 0 64 64"><path d="M6 30c7-8 14-8 21 0s14 8 21 0 10-6 10-6v24H6V30z" fill="#0284c7"/><path d="M6 38c7-7 14-7 21 0s14 7 21 0 10-5 10-5" fill="none" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/></svg>',
  bolt: '<svg viewBox="0 0 64 64"><polygon points="36,6 14,35 30,35 26,58 50,27 34,27" fill="#facc15" stroke="#fef9c3" stroke-width="1.8"/></svg>',
  calc: '<svg viewBox="0 0 64 64"><rect x="14" y="8" width="36" height="48" rx="6" fill="#334155" stroke="#94a3b8" stroke-width="2"/><rect x="20" y="14" width="24" height="10" rx="2" fill="#bae6fd"/><g fill="#fde68a"><circle cx="23" cy="33" r="3"/><circle cx="32" cy="33" r="3"/><circle cx="41" cy="33" r="3"/><circle cx="23" cy="44" r="3"/><circle cx="32" cy="44" r="3"/><circle cx="41" cy="44" r="3"/></g></svg>',
  cloud: '<svg viewBox="0 0 64 64"><path d="M17 44h31a11 11 0 0 0 1-21.9A15 15 0 0 0 20 19a12 12 0 0 0-3 25z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/></svg>',
  house: '<svg viewBox="0 0 64 64"><polygon points="32,10 8,30 15,30 15,52 49,52 49,30 56,30" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/><polygon points="32,10 8,30 56,30" fill="#f87171"/><rect x="27" y="36" width="10" height="16" rx="1.5" fill="#475569"/></svg>',
  ice: '<svg viewBox="0 0 64 64"><polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="#38bdf8" fill-opacity=".35" stroke="#bae6fd" stroke-width="2.5"/><path d="M32 8v48M12 20l40 24M52 20L12 44" stroke="#e0f2fe" stroke-width="1.8"/></svg>',
  stone: '<svg viewBox="0 0 64 64"><polygon points="12,48 18,22 35,14 50,25 54,48" fill="#64748b" stroke="#cbd5e1" stroke-width="2"/><polyline points="22,26 34,30 42,46" fill="none" stroke="#94a3b8" stroke-width="2"/></svg>',
  egg: '<svg viewBox="0 0 64 64"><path d="M32 10c-11 0-19 16-19 28a19 19 0 0 0 38 0c0-12-8-28-19-28z" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/></svg>',
  moon: '<svg viewBox="0 0 64 64"><path d="M41 12a21 21 0 1 0 11 35A17 17 0 0 1 41 12z" fill="#fde047" stroke="#fef9c3" stroke-width="1.8"/></svg>',
  honey: '<svg viewBox="0 0 64 64"><rect x="18" y="20" width="28" height="32" rx="8" fill="#f59e0b" stroke="#fde68a" stroke-width="2"/><rect x="21" y="13" width="22" height="7" rx="3" fill="#78350f"/><path d="M18 31c7 4 21 4 28 0" fill="none" stroke="#fef08a" stroke-width="2.5"/></svg>',
  brain: '<svg viewBox="0 0 64 64"><path d="M31 14a11 11 0 0 0-17 10 11 11 0 0 0 1 19 10 10 0 0 0 16 7V14zm2 0v36a10 10 0 0 0 16-7 11 11 0 0 0 1-19 11 11 0 0 0-17-10z" fill="#c084fc" stroke="#f3e8ff" stroke-width="2"/></svg>',
  chip: '<svg viewBox="0 0 64 64"><rect x="18" y="18" width="28" height="28" rx="4" fill="#0284c7" stroke="#7dd3fc" stroke-width="2.2"/><rect x="25" y="25" width="14" height="14" rx="2" fill="#fde68a"/><g stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round"><path d="M24 10v8M32 10v8M40 10v8M24 46v8M32 46v8M40 46v8M10 24h8M10 32h8M10 40h8M46 24h8M46 32h8M46 40h8"/></g></svg>',
  salt: '<svg viewBox="0 0 64 64"><path d="M23 20h18l4 30H19l4-30z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/><rect x="24" y="12" width="16" height="8" rx="3" fill="#64748b"/><g fill="#fff"><circle cx="26" cy="56" r="2"/><circle cx="32" cy="58" r="2"/><circle cx="38" cy="55" r="2"/></g></svg>',
  eye: '<svg viewBox="0 0 64 64"><path d="M6 32c7-12 16-18 26-18s19 6 26 18c-7 12-16 18-26 18S13 44 6 32z" fill="#e0f2fe" stroke="#38bdf8" stroke-width="2.2"/><circle cx="32" cy="32" r="9" fill="#0284c7"/><circle cx="32" cy="32" r="4" fill="#0f172a"/><circle cx="35" cy="29" r="2" fill="#fff"/></svg>',
  antler: '<svg viewBox="0 0 64 64"><path d="M26 48c-6-10-12-18-14-30m14 18-10-6m10-2-6-9M38 48c6-10 12-18 14-30M38 36l10-6M38 34l6-9" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="32" cy="50" rx="8" ry="6" fill="#b45309"/></svg>'
};

const VISUAL_REBUS = [
  { cards: [['sun', 'Nắng gắt'], ['rain', 'Mưa rào']], ans: 'DÃI NẮNG DẦM MƯA', hint: 'Thành ngữ chỉ sự vất vả bươn chải ngoài trời (4 chữ)' },
  { cards: [['fire', 'Ngọn lửa'], ['gold', 'Thỏi vàng']], ans: 'LỬA THỬ VÀNG', hint: 'Gian nan rèn bản lĩnh — 3 chữ mở đầu câu tục ngữ quen thuộc' },
  { cards: [['fish', 'Đàn cá'], ['wave', 'Sóng nước']], ans: 'CÁ GẶP NƯỚC', hint: 'Gặp đúng môi trường thuận lợi để phát huy sở trường (3 chữ)' },
  { cards: [['bolt', 'Điện năng'], ['calc', 'Tính toán'], ['cloud', 'Đám mây']], ans: 'ĐIỆN TOÁN ĐÁM MÂY', hint: 'Công nghệ hạ tầng máy chủ lưu trữ trên Internet (4 chữ)' },
  { cards: [['house', 'Ngôi nhà'], ['ice', 'Khối băng']], ans: 'NHÀ BĂNG', hint: 'Cách gọi xưa của người Việt dùng để chỉ Ngân hàng (2 chữ)' },
  { cards: [['brain', 'Trí não'], ['chip', 'Vi mạch']], ans: 'TRÍ TUỆ NHÂN TẠO', hint: 'Công nghệ cốt lõi của kỷ nguyên số hiện đại (4 chữ)' },
  { cards: [['salt', 'Hạt muối'], ['wave', 'Biển lớn']], ans: 'MUỐI BỎ BIỂN', hint: 'Công sức nhỏ bé giữa việc quá rộng lớn (3 chữ)' },
  { cards: [['egg', 'Quả trứng'], ['stone', 'Tảng đá']], ans: 'TRỨNG CHỌI ĐÁ', hint: 'Tương quan sức mạnh chênh lệch nhau quá lớn (3 chữ)' },
  { cards: [['moon', 'Trăng khuyết'], ['honey', 'Hũ mật']], ans: 'TUẦN TRĂNG MẬT', hint: 'Kỳ nghỉ đầu tiên của đôi vợ chồng mới cưới (3 chữ)' },
  { cards: [['eye', 'Đôi mắt'], ['antler', 'Nai rừng']], ans: 'MẮT NAI', hint: 'Hình ảnh đôi mắt trong veo nổi tiếng trong âm nhạc Việt (2 chữ)' }
];

function renderIqSvg(shapeIdx, rotSteps, filledCenter) {
  const deg = (rotSteps % 4) * 90;
  const shapes = [
    '<polygon points="32,8 54,50 10,50" fill="none" stroke="currentColor" stroke-width="3.2"/>',
    '<rect x="13" y="13" width="38" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="3.2"/>',
    '<polygon points="32,7 55,32 32,57 9,32" fill="none" stroke="currentColor" stroke-width="3.2"/>'
  ];
  const pointer = '<line x1="32" y1="32" x2="32" y2="11" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="11" r="3.2" fill="#38bdf8"/>';
  const core = filledCenter
    ? '<circle cx="32" cy="32" r="6" fill="#fde68a"/>'
    : '<circle cx="32" cy="32" r="6" fill="none" stroke="#fde68a" stroke-width="2.2"/>';
  return `<svg viewBox="0 0 64 64"><g transform="rotate(${deg} 32 32)">${shapes[shapeIdx % 3]}${pointer}</g>${core}</svg>`;
}

function buildIqPuzzle() {
  const rowShapeShift = Math.random() < 0.5 ? 1 : 2;
  const rotDeltaCol = Math.random() < 0.5 ? 1 : 3;
  const rotDeltaRow = 1;
  const baseRot = Math.floor(Math.random() * 4);
  const grid = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const shape = (r * rowShapeShift + c) % 3;
      const rot = (baseRot + r * rotDeltaRow + c * rotDeltaCol) % 4;
      const fill = (r + c) % 2 === 0;
      grid.push({ shape, rot, fill });
    }
  }
  const correct = grid[8];
  const distractors = [
    { shape: (correct.shape + 1) % 3, rot: correct.rot, fill: correct.fill },
    { shape: correct.shape, rot: (correct.rot + 1) % 4, fill: correct.fill },
    { shape: correct.shape, rot: (correct.rot + 2) % 4, fill: !correct.fill }
  ];
  const opts = [correct, ...distractors].map((it, idx) => ({ ...it, isAns: idx === 0 })).sort(() => Math.random() - 0.5);
  return {
    cells: grid.slice(0, 8),
    opts,
    ansIdx: opts.findIndex(o => o.isAns),
    exp: 'Quy luật: Mỗi hàng có đủ 3 hình (Tam giác · Vuông · Thoi), kim chỉ hướng xoay đều 90° theo cột & hàng, tâm Đặc/Rỗng đan xen.'
  };
}

const CIPHER_SYMS = ['☉', '☽', '⚝', '♦', '♠', '♣'];

export function mountRiddleGame(modal, renderShell, playTone, duelTarget = 0) {
  let sub = 'rebus';
  let score = 0;
  let best = getBestScore('riddle', 0);
  let notice = duelTarget > 0 ? `Thách đấu Giải mã: Hãy vượt mốc ${duelTarget} điểm!` : '';

  let rebusIdx = dayIndex(VISUAL_REBUS.length);
  let curRebus = null;
  let letters = [];
  let typed = [];
  let rebusSolved = false;

  let iq = buildIqPuzzle();
  let iqPicked = -1;

  let secretCode = [];
  let cipherSlot = [0, 1, 2, 3];
  let cipherLog = [];
  let cipherWon = false;

  function loadRebus(idx) {
    rebusIdx = ((idx % VISUAL_REBUS.length) + VISUAL_REBUS.length) % VISUAL_REBUS.length;
    curRebus = VISUAL_REBUS[rebusIdx];
    const cleanChars = [...curRebus.ans].filter(ch => ch !== ' ');
    const fillers = [...'ANHCHUONGMVTKLPSĐG'].filter(c => !cleanChars.includes(c)).sort(() => Math.random() - 0.5).slice(0, Math.max(3, 16 - cleanChars.length));
    letters = [...cleanChars, ...fillers].sort(() => Math.random() - 0.5).map(ch => ({ ch, used: false }));
    typed = Array(cleanChars.length).fill(-1);
    rebusSolved = false;
  }

  function checkRebusComplete() {
    const cleanTarget = [...curRebus.ans].filter(ch => ch !== ' ').join('');
    if (typed.every(v => v >= 0)) {
      const attempt = typed.map(i => letters[i].ch).join('');
      if (attempt === cleanTarget) {
        rebusSolved = true;
        score += 35;
        saveBestScore('riddle', score);
        best = getBestScore('riddle', score);
        notice = `Chính xác: "${curRebus.ans}" (+35 điểm).`;
        playTone('win');
      } else {
        notice = 'Chưa khớp đáp án — chạm vào ô chữ hoặc nhấn Backspace để xếp lại.';
        playTone('lose');
      }
    }
  }

  function resetCipher() {
    secretCode = Array.from({ length: 4 }, () => Math.floor(Math.random() * CIPHER_SYMS.length));
    cipherSlot = [0, 1, 2, 3];
    cipherLog = [];
    cipherWon = false;
  }

  function submitCipherGuess() {
    if (cipherWon || cipherLog.length >= 7) return;
    const g = [...cipherSlot];
    const sCopy = [...secretCode];
    const gCopy = [...g];
    let exact = 0, near = 0;
    for (let i = 0; i < 4; i++) {
      if (gCopy[i] === sCopy[i]) { exact++; sCopy[i] = -1; gCopy[i] = -2; }
    }
    for (let i = 0; i < 4; i++) {
      if (gCopy[i] < 0) continue;
      const found = sCopy.indexOf(gCopy[i]);
      if (found >= 0) { near++; sCopy[found] = -1; }
    }
    cipherLog.push({ guess: g, exact, near });
    if (exact === 4) {
      cipherWon = true;
      const pts = 50 + (7 - cipherLog.length) * 10;
      score += pts;
      saveBestScore('riddle', score);
      best = getBestScore('riddle', score);
      notice = `Đã mở khóa trục đồng Cryptex sau ${cipherLog.length} lượt (+${pts} điểm).`;
      playTone('win');
    } else if (cipherLog.length >= 7) {
      notice = `Hết 7 lượt thử. Tổ hợp đúng là: ${secretCode.map(i => CIPHER_SYMS[i]).join(' ')}`;
      playTone('lose');
    } else {
      playTone('chip');
    }
    paint();
  }

  function onKeyDown(e) {
    if (!modal.classList.contains('open') || sub !== 'rebus' || rebusSolved || !curRebus) return;
    if (e.target?.matches?.('input,textarea,select')) return;
    if (e.key === 'Backspace') {
      for (let i = typed.length - 1; i >= 0; i--) {
        if (typed[i] >= 0) {
          letters[typed[i]].used = false;
          typed[i] = -1;
          notice = '';
          playTone('tile');
          paint();
          break;
        }
      }
      return;
    }
    if (e.key.length === 1) {
      const ch = e.key.toUpperCase();
      const emptyPos = typed.indexOf(-1);
      if (emptyPos < 0) return;
      let matchIdx = letters.findIndex(l => !l.used && l.ch === ch);
      if (matchIdx < 0) {
        matchIdx = letters.findIndex(l => !l.used && l.ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace('Đ', 'D') === ch);
      }
      if (matchIdx >= 0) {
        letters[matchIdx].used = true;
        typed[emptyPos] = matchIdx;
        playTone('tap');
        checkRebusComplete();
        paint();
      }
    }
  }
  document.addEventListener('keydown', onKeyDown);

  function renderCipherPins(exact, near) {
    const pins = [];
    for (let i = 0; i < exact; i++) pins.push('<i class="cryptex-pin exact" title="Đúng ký hiệu & đúng trục"></i>');
    for (let i = 0; i < near; i++) pins.push('<i class="cryptex-pin near" title="Đúng ký hiệu nhưng lệch trục"></i>');
    while (pins.length < 4) pins.push('<i class="cryptex-pin empty"></i>');
    return `<span class="cryptex-pin-row">${pins.join('')}</span>`;
  }

  function paint() {
    let stageHtml = '';
    if (sub === 'rebus' && curRebus) {
      let charCursor = 0;
      const slotsHtml = curRebus.ans.split(' ').map(word => {
        const wordTiles = [...word].map(() => {
          const pos = charCursor++;
          const bIdx = typed[pos];
          return `<button type="button" class="rebus-slot ivory-tile-slot ${bIdx >= 0 ? 'filled' : ''}" data-rb-slot="${pos}">${bIdx >= 0 ? esc(letters[bIdx].ch) : ''}</button>`;
        }).join('');
        return `<span class="rebus-word-group">${wordTiles}</span>`;
      }).join('');

      stageHtml = `<div class="rg-stage-card atelier-brass-table">
        <span class="rg-kicker">Tranh mật ngữ ${rebusIdx + 1}/${VISUAL_REBUS.length} · Chạm quân chữ hoặc gõ bàn phím</span>
        <div class="rebus-canvas gallery-wall">
          ${curRebus.cards.map(([svgKey, cap], idx) => `${idx > 0 ? '<span class="rebus-plus">+</span>' : ''}<div class="rebus-card gilded-art-frame"><span class="rebus-art-svg">${ART_SVGS[svgKey] || ART_SVGS.sun}</span><small>${esc(cap)}</small></div>`).join('')}
        </div>
        <p class="rebus-hint-line">Gợi ý: ${esc(curRebus.hint)}</p>
        <div class="rebus-slots">${slotsHtml}</div>
        <div class="rebus-bank">
          ${letters.map((it, idx) => `<button type="button" class="rebus-letter brass-keycap-letter" data-rb-pick="${idx}" ${it.used || rebusSolved ? 'disabled' : ''}>${esc(it.ch)}</button>`).join('')}
        </div>
      </div>
      <div class="jduel-actions">
        ${rebusSolved ? `<button type="button" class="btn main" data-rb-next="1">Bức tranh tiếp theo →</button>` : `
          <button type="button" class="btn" data-rb-hint="1">Mở 1 ô chữ</button>
          <button type="button" class="btn" data-rb-clear="1">Xếp lại</button>
          <button type="button" class="btn" data-rb-next="1">Đổi tranh khác</button>
        `}
        <button type="button" class="btn" data-riddle-duel="1">Thách đấu bạn bè</button>
      </div>`;
    } else if (sub === 'matrix') {
      stageHtml = `<div class="rg-stage-card atelier-brass-table" style="text-align:center">
        <span class="rg-kicker">Ma trận quy luật hình học 3×3</span>
        <div class="iq-matrix">
          ${iq.cells.map(c => `<div class="iq-cell">${renderIqSvg(c.shape, c.rot, c.fill)}</div>`).join('')}
          <div class="iq-cell missing">?</div>
        </div>
        <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 8px">Chọn mảnh ghép hoàn chỉnh quy luật hàng & cột cho ô dấu hỏi:</p>
        <div class="iq-opts">
          ${iq.opts.map((o, idx) => {
            const border = iqPicked === -1 ? '' : idx === iq.ansIdx ? 'border-color:#34d399;background:rgba(16,185,129,.24)' : idx === iqPicked ? 'border-color:#fb7185;background:rgba(244,63,94,.22)' : '';
            return `<button type="button" class="iq-opt" style="${border}" data-iq-pick="${idx}" ${iqPicked !== -1 ? 'disabled' : ''}>${renderIqSvg(o.shape, o.rot, o.fill)}</button>`;
          }).join('')}
        </div>
        ${iqPicked !== -1 ? `<div class="rg-explain ${iqPicked === iq.ansIdx ? '' : 'bad'}" style="text-align:left">${esc(iq.exp)}</div>` : ''}
      </div>
      <div class="jduel-actions">
        <button type="button" class="btn main" data-iq-next="1">Ma trận mới →</button>
        <button type="button" class="btn" data-riddle-duel="1">Thách đấu bạn bè</button>
      </div>`;
    } else {
      stageHtml = `<div class="rg-stage-card atelier-brass-table">
        <span class="rg-kicker">Ổ khóa đồng Cryptex · 4 trục xoay</span>
        <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 8px">Bấm mũi tên trên/dưới mỗi trục để chỉnh ký hiệu. Chốt vàng = đúng vị trí · Chốt bạc = đúng ký hiệu nhưng lệch trục.</p>
        <div class="cryptex-drum-housing">
          ${cipherSlot.map((symIdx, pos) => `<div class="cryptex-col">
            <button type="button" class="cryptex-step" data-cp-step="${pos}:-1" ${cipherWon || cipherLog.length >= 7 ? 'disabled' : ''} aria-label="Xoay lên">▲</button>
            <button type="button" class="cryptex-wheel" data-cp-step="${pos}:1" ${cipherWon || cipherLog.length >= 7 ? 'disabled' : ''}>
              <small>${CIPHER_SYMS[(symIdx + CIPHER_SYMS.length - 1) % CIPHER_SYMS.length]}</small>
              <b>${CIPHER_SYMS[symIdx]}</b>
              <small>${CIPHER_SYMS[(symIdx + 1) % CIPHER_SYMS.length]}</small>
            </button>
            <button type="button" class="cryptex-step" data-cp-step="${pos}:1" ${cipherWon || cipherLog.length >= 7 ? 'disabled' : ''} aria-label="Xoay xuống">▼</button>
          </div>`).join('')}
        </div>
        <div style="max-height:142px;overflow-y:auto;margin-top:8px">
          ${cipherLog.map((row, idx) => `<div class="vtk-list-row">
            <span>Lượt ${idx + 1}: <b style="letter-spacing:6px;font-size:16px;color:#fde68a">${row.guess.map(i => CIPHER_SYMS[i]).join('')}</b></span>
            ${renderCipherPins(row.exact, row.near)}
          </div>`).join('') || '<p style="text-align:center;color:#94a3b8;font-size:12px;margin:4px 0">Chưa có lượt vặn mở khóa nào.</p>'}
        </div>
      </div>
      <div class="jduel-actions">
        ${cipherWon || cipherLog.length >= 7
          ? `<button type="button" class="btn main" data-cp-reset="1">Tạo ổ khóa mới</button>`
          : `<button type="button" class="btn main" data-cp-submit="1">Vặn mở khóa (còn ${7 - cipherLog.length} lượt)</button>`}
        <button type="button" class="btn" data-riddle-duel="1">Thách đấu bạn bè</button>
      </div>`;
    }

    renderShell(`
      <div class="rg-subbar">
        <div class="rg-pills">
          <button type="button" class="rg-pill ${sub === 'rebus' ? 'active' : ''}" data-rd-sub="rebus">Đuổi hình bắt chữ</button>
          <button type="button" class="rg-pill ${sub === 'matrix' ? 'active' : ''}" data-rd-sub="matrix">Ma trận Logic 3×3</button>
          <button type="button" class="rg-pill ${sub === 'cipher' ? 'active' : ''}" data-rd-sub="cipher">Khóa đồng Cryptex</button>
        </div>
      </div>
      <div class="rg-hud-strip">
        <span>Điểm giải mã: <b>${score}</b></span>
        <span>Kỷ lục: <b>${best}</b></span>
      </div>
      ${notice ? `<p class="jduel-status is-highlight" style="margin-bottom:8px">${esc(notice)}</p>` : ''}
      ${stageHtml}
    `, 'Đuổi Hình Bắt Chữ & Khóa Cryptex', 'riddle', true, 'Lá bài V · Bảo tàng mật mã');

    modal.querySelectorAll('[data-rd-sub]').forEach(b => b.addEventListener('click', () => { sub = b.dataset.rdSub; notice = ''; playTone('card'); paint(); }));
    modal.querySelectorAll('[data-rb-pick]').forEach(b => b.addEventListener('click', () => {
      const bankIdx = Number(b.dataset.rbPick);
      const emptySlot = typed.indexOf(-1);
      if (emptySlot < 0 || letters[bankIdx]?.used) return;
      letters[bankIdx].used = true;
      typed[emptySlot] = bankIdx;
      playTone('tap');
      checkRebusComplete();
      paint();
    }));
    modal.querySelectorAll('[data-rb-slot]').forEach(b => b.addEventListener('click', () => {
      if (rebusSolved) return;
      const slotIdx = Number(b.dataset.rbSlot);
      const bankIdx = typed[slotIdx];
      if (bankIdx >= 0) {
        letters[bankIdx].used = false;
        typed[slotIdx] = -1;
        notice = '';
        playTone('tile');
        paint();
      }
    }));
    modal.querySelector('[data-rb-clear]')?.addEventListener('click', () => {
      letters.forEach(l => { l.used = false; });
      typed.fill(-1);
      notice = '';
      playTone('tile');
      paint();
    });
    modal.querySelector('[data-rb-hint]')?.addEventListener('click', () => {
      const targetChars = [...curRebus.ans].filter(ch => ch !== ' ');
      const emptyPos = typed.findIndex((bIdx, pos) => bIdx < 0 || letters[bIdx].ch !== targetChars[pos]);
      if (emptyPos < 0) return;
      if (typed[emptyPos] >= 0) { letters[typed[emptyPos]].used = false; typed[emptyPos] = -1; }
      const needed = targetChars[emptyPos];
      let matchBank = letters.findIndex(l => !l.used && l.ch === needed);
      if (matchBank < 0) {
        const wrongSlot = typed.findIndex((bIdx, p) => p !== emptyPos && bIdx >= 0 && letters[bIdx].ch === needed && letters[bIdx].ch !== targetChars[p]);
        if (wrongSlot >= 0) { matchBank = typed[wrongSlot]; typed[wrongSlot] = -1; }
      }
      if (matchBank >= 0) {
        letters[matchBank].used = true;
        typed[emptyPos] = matchBank;
        playTone('chip');
        checkRebusComplete();
        paint();
      }
    });
    modal.querySelector('[data-rb-next]')?.addEventListener('click', () => { notice = ''; playTone('card'); loadRebus(rebusIdx + 1); paint(); });
    modal.querySelectorAll('[data-iq-pick]').forEach(b => b.addEventListener('click', () => {
      iqPicked = Number(b.dataset.iqPick);
      if (iqPicked === iq.ansIdx) {
        score += 30;
        saveBestScore('riddle', score);
        best = getBestScore('riddle', score);
        notice = 'Tư duy hình học chính xác (+30 điểm).';
        playTone('win');
      } else {
        notice = 'Chưa khớp mảnh ghép — xem giải thích quy luật bên dưới.';
        playTone('lose');
      }
      paint();
    }));
    modal.querySelector('[data-iq-next]')?.addEventListener('click', () => { iq = buildIqPuzzle(); iqPicked = -1; notice = ''; playTone('card'); paint(); });
    modal.querySelectorAll('[data-cp-step]').forEach(b => b.addEventListener('click', () => {
      const [posStr, dirStr] = b.dataset.cpStep.split(':');
      const pos = Number(posStr), dir = Number(dirStr) || 1;
      cipherSlot[pos] = (cipherSlot[pos] + dir + CIPHER_SYMS.length) % CIPHER_SYMS.length;
      playTone('tap');
      paint();
    }));
    modal.querySelector('[data-cp-submit]')?.addEventListener('click', submitCipherGuess);
    modal.querySelector('[data-cp-reset]')?.addEventListener('click', () => { resetCipher(); notice = ''; playTone('card'); paint(); });
    modal.querySelector('[data-riddle-duel]')?.addEventListener('click', async () => {
      await copyChallengeLink('riddle', Math.max(score, best, 60), 'Bảo Tàng Mật Mã');
      notice = 'Đã sao chép liên kết thách đấu vào bộ nhớ tạm.';
      playTone('chip'); paint();
    });
  }

  loadRebus(dayIndex(VISUAL_REBUS.length));
  resetCipher();
  paint();
  return () => document.removeEventListener('keydown', onKeyDown);
}

// ============================================================================
// VI. ĐẤU TRƯỜNG TRI THỨC — THÁP 6 CẤP ĐỘ & BIỂU ĐỒ KHẢO SÁT TRỰC QUAN
// ============================================================================
const TRIVIA_BANK = [
  { cat: 'tech', q: 'Trong khoa học máy tính, cấu trúc dữ liệu nào hoạt động theo nguyên tắc LIFO (Vào sau – Ra trước)?', opts: ['Queue (Hàng đợi)', 'Stack (Ngăn xếp)', 'Linked List', 'Binary Heap'], ans: 1, exp: 'Stack (Ngăn xếp) xử lý phần tử được đưa vào sau cùng trước tiên (Last-In, First-Out).' },
  { cat: 'tech', q: 'Kiến trúc mạng nơ-ron sâu nào là nền tảng cốt lõi đằng sau các mô hình ngôn ngữ lớn (LLM) hiện đại?', opts: ['Transformer (Self-Attention)', 'Perceptron đơn tầng', 'K-Means Clustering', 'Decision Tree'], ans: 0, exp: 'Kiến trúc Transformer (2017) với cơ chế Self-Attention tạo nền tảng cho thế hệ AI tạo sinh.' },
  { cat: 'tech', q: 'Độ phức tạp thời gian trung bình của thuật toán Tìm kiếm nhị phân (Binary Search) trên mảng đã sắp xếp n phần tử là bao nhiêu?', opts: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n²)'], ans: 2, exp: 'Mỗi bước Binary Search chia đôi phạm vi tìm kiếm nên chỉ tốn O(log₂ n) phép so sánh.' },
  { cat: 'tech', q: 'Giao thức HTTPS bảo vệ dữ liệu truyền giữa trình duyệt và máy chủ nhờ tầng mã hóa nào?', opts: ['TLS / SSL', 'FTP', 'ARP', 'DHCP'], ans: 0, exp: 'HTTPS vận hành trên tầng bảo mật TLS (Transport Layer Security) để chống nghe lén và giả mạo.' },
  { cat: 'science', q: 'Hành tinh nào trong Hệ Mặt Trời tự quay quanh trục theo chiều ngược lại (Đông sang Tây) so với Trái Đất?', opts: ['Sao Hỏa', 'Sao Kim (Venus)', 'Sao Mộc', 'Sao Thủy'], ans: 1, exp: 'Sao Kim quay nghịch chiều nên đứng trên Sao Kim sẽ thấy Mặt Trời mọc ở hướng Tây.' },
  { cat: 'science', q: 'Kim loại nào dẫn điện tốt nhất ở điều kiện nhiệt độ phòng?', opts: ['Vàng (Au)', 'Đồng (Cu)', 'Bạc (Ag)', 'Nhôm (Al)'], ans: 2, exp: 'Bạc (Ag) có độ dẫn điện và dẫn nhiệt cao nhất trong các kim loại tự nhiên.' },
  { cat: 'science', q: 'Ánh sáng từ Mặt Trời mất khoảng bao lâu để truyền tới bề mặt Trái Đất (~150 triệu km)?', opts: ['Khoảng 8 giây', 'Khoảng 8 phút 20 giây', 'Khoảng 1 giờ', 'Tức thời 0 giây'], ans: 1, exp: 'Với vận tốc ~300.000 km/s, ánh sáng Mặt Trời cần khoảng 499 giây (~8 phút 19 giây) để tới Trái Đất.' },
  { cat: 'science', q: 'Cơ quan nào trong cơ thể người tiêu thụ khoảng 20% tổng năng lượng dù chỉ chiếm ~2% trọng lượng cơ thể?', opts: ['Tim', 'Bộ não', 'Gan', 'Phổi'], ans: 1, exp: 'Bộ não hoạt động liên tục với khoảng 86 tỷ nơ-ron nên tiêu thụ ~20% năng lượng toàn cơ thể.' },
  { cat: 'history', q: 'Kinh đô Hoa Lư dưới triều Đinh – Tiền Lê thế kỷ X thuộc địa phận tỉnh nào của Việt Nam hiện nay?', opts: ['Thanh Hóa', 'Ninh Bình', 'Phú Thọ', 'Thừa Thiên Huế'], ans: 1, exp: 'Quần thể cố đô Hoa Lư nằm tại tỉnh Ninh Bình ngày nay.' },
  { cat: 'history', q: 'Cây cầu nổi tiếng nào bắc qua sông Hàn tại Đà Nẵng có màn trình diễn phun lửa và phun nước cuối tuần?', opts: ['Cầu Sông Hàn', 'Cầu Rồng', 'Cầu Trần Thị Lý', 'Cầu Thuận Phước'], ans: 1, exp: 'Cầu Rồng khánh thành năm 2013 là biểu tượng kiến trúc hiện đại của thành phố Đà Nẵng.' },
  { cat: 'history', q: 'Tuyến kênh đào nào nối liền Địa Trung Hải với Biển Đỏ, rút ngắn hải trình Á – Âu?', opts: ['Kênh đào Panama', 'Kênh đào Suez', 'Eo biển Gibraltar', 'Eo biển Malacca'], ans: 1, exp: 'Kênh đào Suez đi qua Ai Cập kết nối trực tiếp Địa Trung Hải với Biển Đỏ từ năm 1869.' },
  { cat: 'culture', q: 'Loại hình sân khấu dân gian nào của đồng bằng Bắc Bộ biểu diễn trên mặt nước với nhân vật chú Tễu?', opts: ['Tuồng cổ', 'Múa rối nước', 'Đờn ca tài tử', 'Nhã nhạc cung đình'], ans: 1, exp: 'Múa rối nước là di sản nghệ thuật dân gian đặc sắc gắn liền với văn minh lúa nước Việt Nam.' },
  { cat: 'culture', q: 'Quốc gia có chủ quyền nào nhỏ nhất thế giới về diện tích lãnh thổ (~0,49 km²)?', opts: ['Monaco', 'San Marino', 'Vatican', 'Maldives'], ans: 2, exp: 'Thành quốc Vatican nằm trọn trong lòng thủ đô Rome (Ý) là quốc gia nhỏ nhất thế giới.' },
  { cat: 'culture', q: 'Kiệt tác "Truyện Kiều" của Nguyễn Du được sáng tác theo thể thơ truyền thống nào?', opts: ['Thất ngôn bát cú', 'Song thất lục bát', 'Lục bát', 'Ngũ ngôn'], ans: 2, exp: 'Truyện Kiều gồm 3.254 câu thơ viết hoàn toàn bằng thể thơ Lục bát.' },
  { cat: 'logic', q: 'Số tiếp theo trong dãy Fibonacci kinh điển: 1, 1, 2, 3, 5, 8, 13, 21, ... là số nào?', opts: ['29', '34', '32', '36'], ans: 1, exp: 'Mỗi số bằng tổng hai số liền trước: 13 + 21 = 34.' },
  { cat: 'logic', q: 'Tam giác vuông có hai cạnh góc vuông dài 6 cm và 8 cm thì cạnh huyền dài bao nhiêu?', opts: ['10 cm', '12 cm', '14 cm', '9 cm'], ans: 0, exp: 'Theo định lý Pythagore: √(6² + 8²) = √100 = 10 cm.' },
  { cat: 'logic', q: 'Khi gieo đồng thời 2 con xúc xắc cân đối 6 mặt, tổng số chấm nào có xác suất xuất hiện cao nhất?', opts: ['Tổng bằng 6', 'Tổng bằng 7', 'Tổng bằng 8', 'Tổng bằng 12'], ans: 1, exp: 'Tổng bằng 7 có 6 tổ hợp xảy ra: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) — xác suất 6/36 cao nhất.' },
  { cat: 'boss', q: '[Cấp Độ Huyền Thoại] Nhà toán học nào đã chứng minh Định lý Bất toàn năm 1931 — chỉ ra rằng mọi hệ tiên đề toán học đủ mạnh và nhất quán đều tồn tại những mệnh đề đúng nhưng không thể chứng minh trong chính hệ đó?', opts: ['Alan Turing', 'Kurt Gödel', 'Leonhard Euler', 'John von Neumann'], ans: 1, exp: 'Kurt Gödel công bố hai Định lý Bất toàn năm 1931, làm thay đổi sâu sắc nền tảng toán học và khoa học máy tính.' }
];

const LEGEND_TOPICS = [
  ['all', 'Tổng hợp 5 lĩnh vực'],
  ['tech', 'Công nghệ & AI'],
  ['science', 'Khoa học tự nhiên'],
  ['history', 'Lịch sử & Địa lý'],
  ['culture', 'Văn hóa & Nghệ thuật'],
  ['logic', 'Toán học & Logic']
];

export function mountLegendGame(modal, renderShell, playTone, duelTarget = 0) {
  let mode = 'arena';
  let topic = 'all';
  let pool = [];
  let cur = null;
  let picked = -1;
  let hiddenOpts = new Set();
  let lifelines = { fifty: true, poll: true, sage: true };
  let pollBars = null;
  let lifelineMsg = '';
  let score = 0;
  let level = 1;
  let lives = 3;
  let bossCleared = false;
  let best = getBestScore('legend', 0);
  let timeLeft = 60;
  let timerId = 0;
  let aiBusy = false;
  let notice = duelTarget > 0 ? `Thách đấu Đấu trường: Hãy vượt mốc ${duelTarget} điểm!` : '';

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = 0; }
  }

  function rebuildPool() {
    const base = TRIVIA_BANK.filter(x => x.cat !== 'boss' && (topic === 'all' || x.cat === topic));
    for (let i = base.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [base[i], base[j]] = [base[j], base[i]];
    }
    pool = base;
  }

  function nextArenaQuestion() {
    picked = -1;
    hiddenOpts = new Set();
    lifelineMsg = '';
    pollBars = null;
    if (mode === 'daily') {
      const reg = TRIVIA_BANK.filter(x => x.cat !== 'boss');
      cur = reg[dayIndex(reg.length)];
      return;
    }
    if (level === 6 && !bossCleared) {
      bossCleared = true;
      cur = TRIVIA_BANK.find(x => x.cat === 'boss');
      notice = 'Đã chạm Cấp 6 — Mở khóa Câu hỏi Đỉnh Vinh Quang!';
      playTone('win');
      return;
    }
    if (!pool.length) rebuildPool();
    cur = pool.pop();
  }

  function startArena(nextMode) {
    stopTimer();
    mode = nextMode;
    score = 0;
    level = 1;
    lives = 3;
    bossCleared = false;
    lifelines = { fifty: true, poll: true, sage: true };
    rebuildPool();
    nextArenaQuestion();
    if (mode === 'blitz') {
      timeLeft = 60;
      timerId = setInterval(() => {
        timeLeft = Math.max(0, timeLeft - 1);
        const el = modal.querySelector('[data-lg-timer]');
        if (el) {
          el.textContent = `${timeLeft}s`;
          el.classList.toggle('danger', timeLeft <= 12);
        }
        if (timeLeft === 0) {
          stopTimer();
          picked = 99;
          playTone('lose');
          paint();
        }
      }, 1000);
    }
    paint();
  }

  function pickAnswer(idx) {
    if (picked !== -1 || !cur) return;
    picked = idx;
    if (idx === cur.ans) {
      score += cur.cat === 'boss' ? 100 : 25 + level * 5;
      level++;
      if (mode === 'blitz') timeLeft = Math.min(90, timeLeft + 3);
      saveBestScore('legend', score);
      best = getBestScore('legend', score);
      playTone('win');
    } else {
      if (mode === 'arena') lives = Math.max(0, lives - 1);
      playTone('lose');
    }
    paint();
  }

  async function askAiTrivia() {
    if (aiBusy) return;
    aiBusy = true;
    notice = 'Đang biên soạn câu hỏi mới...';
    paint();
    try {
      const topicName = LEGEND_TOPICS.find(t => t[0] === topic)?.[1] || 'Tổng hợp';
      const obj = await askGeminiJson(`Hãy tạo 1 câu hỏi trắc nghiệm kiến thức chuẩn xác, thú vị thuộc chủ đề "${topicName}" bằng tiếng Việt. Trả về ĐÚNG JSON: {"cat":"tech","q":"...","opts":["A","B","C","D"],"ans":0,"exp":"Giải thích ngắn gọn"} trong đó ans là 0..3.`);
      if (obj?.q && Array.isArray(obj.opts) && obj.opts.length === 4 && Number.isInteger(obj.ans)) {
        cur = { cat: topic, q: String(obj.q), opts: obj.opts.map(String), ans: Math.max(0, Math.min(3, obj.ans)), exp: String(obj.exp || '') };
        picked = -1;
        hiddenOpts = new Set();
        lifelineMsg = '';
        pollBars = null;
        notice = 'Câu hỏi mới đã sẵn sàng.';
        playTone('card');
      }
    } catch {
      notice = 'Đang sử dụng bộ đề tuyển chọn.';
    } finally {
      aiBusy = false;
      paint();
    }
  }

  function paint() {
    const ended = (mode === 'arena' && lives <= 0) || (mode === 'blitz' && timeLeft <= 0);
    const towerSteps = [1, 2, 3, 4, 5, 6].map(st => {
      const done = level > st;
      const curSt = level === st || (st === 6 && level >= 6);
      return `<span class="arena-step ${done ? 'done' : ''} ${curSt ? 'current' : ''}">${st === 6 ? 'Đỉnh VI' : 'Cấp ' + st}</span>`;
    }).join('');

    renderShell(`
      <div class="rg-subbar">
        <div class="rg-pills">
          <button type="button" class="rg-pill ${mode === 'arena' ? 'active' : ''}" data-lg-mode="arena">Chinh phục tháp</button>
          <button type="button" class="rg-pill ${mode === 'blitz' ? 'active' : ''}" data-lg-mode="blitz">Đua 60 giây</button>
          <button type="button" class="rg-pill ${mode === 'daily' ? 'active' : ''}" data-lg-mode="daily">Câu hỏi ngày</button>
        </div>
        <select id="lg-topic-select" aria-label="Chủ đề câu hỏi" class="vtk-compact-select">
          ${LEGEND_TOPICS.map(([k, lbl]) => `<option value="${k}" ${topic === k ? 'selected' : ''}>${lbl}</option>`).join('')}
        </select>
      </div>
      <div class="rg-hud-strip">
        <span>Cấp <b>${level}</b> · Điểm: <b>${score}</b> · Kỷ lục: <b>${best}</b></span>
        ${mode === 'arena' ? `<span style="display:inline-flex;align-items:center;gap:6px">Lượt còn: ${renderLifePips(lives, 3)}</span>` : ''}
        ${mode === 'blitz' ? `<span class="rg-timer-badge ${timeLeft <= 12 ? 'danger' : ''}" data-lg-timer>${timeLeft}s</span>` : ''}
      </div>
      ${mode === 'arena' ? `<div class="arena-tower-bar" aria-label="Tháp cấp độ">${towerSteps}</div>` : ''}
      ${notice ? `<p class="jduel-status is-highlight" style="margin-bottom:8px">${esc(notice)}</p>` : ''}
      ${ended ? `
        <div class="rg-stage-card imperial-arena-table" style="text-align:center">
          <span class="rg-kicker">Tổng kết đấu trường</span>
          <h4 style="font:800 22px/1.3 var(--head);color:#fde68a;margin:6px 0">Đạt Cấp ${level} · ${score} Điểm</h4>
          <div class="jduel-actions" style="margin-top:12px">
            <button type="button" class="btn main" data-lg-restart="1">Thi đấu lại</button>
            <button type="button" class="btn" data-lg-duel="1">Sao chép link thách đấu</button>
          </div>
        </div>
      ` : cur ? `
        <div class="rg-stage-card imperial-arena-table">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <span class="rg-kicker" style="margin:0">${mode === 'daily' ? 'Câu hỏi hôm nay' : `Thử thách Cấp ${level}`}</span>
            <div class="arena-lifelines">
              <button type="button" class="lifeline-medallion" data-lg-life="fifty" ${!lifelines.fifty || picked !== -1 ? 'disabled' : ''}>Loại 2 sai (50:50)</button>
              <button type="button" class="lifeline-medallion" data-lg-life="poll" ${!lifelines.poll || picked !== -1 ? 'disabled' : ''}>Khảo sát</button>
              <button type="button" class="lifeline-medallion" data-lg-life="sage" ${!lifelines.sage || picked !== -1 ? 'disabled' : ''}>Gợi ý chuyên gia</button>
            </div>
          </div>
          <div class="arena-spotlight-q">
            <p class="rg-question" style="margin:0">${esc(cur.q)}</p>
          </div>
          ${pollBars ? `<div class="arena-poll-chart">${pollBars.map((pct, i) => `<div class="arena-poll-row"><b>${['A', 'B', 'C', 'D'][i]}</b><div class="arena-poll-track"><i style="width:${pct}%"></i></div><span>${pct}%</span></div>`).join('')}</div>` : ''}
          ${lifelineMsg ? `<p style="font-size:12.5px;color:#fde68a;margin:0 0 9px;padding:8px 11px;border-radius:10px;background:rgba(245,158,11,.12);border:1px solid rgba(253,224,71,.35)">${esc(lifelineMsg)}</p>` : ''}
          <div class="rg-options">
            ${cur.opts.map((opt, idx) => {
              const elim = hiddenOpts.has(idx);
              const cls = picked === -1 ? (elim ? 'eliminated' : '') : idx === cur.ans ? 'correct' : idx === picked ? 'wrong' : '';
              return `<button type="button" class="rg-opt arena-pod ${cls}" data-lg-opt="${idx}" ${picked !== -1 || elim ? 'disabled' : ''}>
                <span class="rg-opt-key">${['A', 'B', 'C', 'D'][idx]}</span>
                <span>${esc(opt)}</span>
              </button>`;
            }).join('')}
          </div>
          ${picked !== -1 ? `<div class="rg-explain ${picked === cur.ans ? '' : 'bad'}">
            <b>${picked === cur.ans ? 'Chính xác:' : 'Giải thích:'}</b> ${esc(cur.exp)}
          </div>` : ''}
        </div>
        <div class="jduel-actions">
          ${picked !== -1 && mode !== 'daily' ? `<button type="button" class="btn main" data-lg-next="1">Câu tiếp theo →</button>` : ''}
          <button type="button" class="btn" data-lg-ai="1" ${aiBusy ? 'disabled' : ''}>${aiBusy ? 'Đang soạn...' : 'Câu hỏi mới (AI)'}</button>
          <button type="button" class="btn" data-lg-duel="1">Thách đấu bạn bè</button>
        </div>
      ` : ''}
    `, 'Chinh Phục Đỉnh Tri Thức', 'legend', true, 'Lá bài VI · Đấu trường tri thức');

    modal.querySelectorAll('[data-lg-mode]').forEach(b => b.addEventListener('click', () => { notice = ''; playTone('tap'); startArena(b.dataset.lgMode); }));
    modal.querySelector('#lg-topic-select')?.addEventListener('change', e => {
      topic = e.target.value;
      notice = '';
      rebuildPool();
      nextArenaQuestion();
      playTone('tap');
      paint();
    });
    modal.querySelectorAll('[data-lg-opt]').forEach(b => b.addEventListener('click', () => pickAnswer(Number(b.dataset.lgOpt))));
    modal.querySelectorAll('[data-lg-life]').forEach(b => b.addEventListener('click', () => {
      const kind = b.dataset.lgLife;
      if (!lifelines[kind] || !cur || picked !== -1) return;
      lifelines[kind] = false;
      playTone('chip');
      if (kind === 'fifty') {
        const wrongs = [0, 1, 2, 3].filter(i => i !== cur.ans).sort(() => Math.random() - 0.5).slice(0, 2);
        wrongs.forEach(w => hiddenOpts.add(w));
        lifelineMsg = 'Đã loại bỏ 2 phương án không chính xác.';
      } else if (kind === 'poll') {
        const raw = [9, 11, 13, 10];
        raw[cur.ans] = 66;
        hiddenOpts.forEach(h => { raw[h] = 0; });
        const sum = Math.max(1, raw.reduce((a, v) => a + v, 0));
        pollBars = raw.map(v => Math.round((v / sum) * 100));
      } else {
        lifelineMsg = `Gợi ý từ cố vấn: Phương án ${['A', 'B', 'C', 'D'][cur.ans]} ("${cur.opts[cur.ans]}") có độ tin cậy cao nhất.`;
      }
      paint();
    }));
    modal.querySelector('[data-lg-next]')?.addEventListener('click', () => { notice = ''; playTone('card'); nextArenaQuestion(); paint(); });
    modal.querySelector('[data-lg-restart]')?.addEventListener('click', () => { notice = ''; startArena(mode); });
    modal.querySelector('[data-lg-ai]')?.addEventListener('click', askAiTrivia);
    modal.querySelector('[data-lg-duel]')?.addEventListener('click', async () => {
      await copyChallengeLink('legend', Math.max(score, best, 80), 'Đấu Trường Tri Thức');
      notice = 'Đã sao chép liên kết thách đấu vào bộ nhớ tạm.';
      playTone('chip'); paint();
    });
  }

  startArena('arena');
  return () => stopTimer();
}
