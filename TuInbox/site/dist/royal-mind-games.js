// Royal Deck Intellectual & Mystery Engines:
// 3) THE MIND (Ψ Brain Trap Lateral Riddles + Mathematical Mind Reader + Community & AI Generator)
// 4) THE DETECTIVE (🔍 Detective 60s Crime Scene Files + Clue Loupe + S-Rank Secret Case + AI Case Gen)
// 5) THE RIDDLE (❂ Visual Rebus Catchphrase + 3x3 SVG Raven IQ Matrix + 4-Rune Astrolabe Cipher Lock)
// 6) THE LEGEND (👑 Multi-Domain Trivia Arena + 3 Lifelines + Custom Topic + Secret Boss + Friend Duel)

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
  const url = `${location.origin}/?duel=${encodeURIComponent(gameId)}-${Math.max(10, Number(score) || 50)}`;
  const msg = `⚔️ Thách đấu trên Tú Space (${label}): Mình vừa đạt ${Math.max(10, Number(score) || 50)} điểm! Đố bạn vượt qua kỷ lục này: ${url}`;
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
  if (!res.ok) throw new Error('Máy chủ AI đang bận');
  const data = await res.json();
  const raw = String(data.text || '').replace(/```json|```/gi, '').trim();
  const start = raw.indexOf('{'), end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('Định dạng dữ liệu chưa khớp');
  return JSON.parse(raw.slice(start, end + 1));
}

// ============================================================================
// 3. THE MIND — CÂU HỎI MẸO (BRAIN TRAP) & ẢO THUẬT ĐỌC SUY NGHĨ (MIND READER)
// ============================================================================
const BRAIN_TRAPS = [
  { q: 'Một bác tài xế xe tải đi ngược chiều trên con đường một chiều dài 2km, đi ngang qua 4 chiến sĩ cảnh sát giao thông mà không ai tuýt còi phạt. Vì sao?', opts: ['Xe đang chở hàng khẩn cấp', 'Bác tài xế đang đi bộ', 'Trời tối cảnh sát không thấy', 'Biển báo bị che khuất'], ans: 1, exp: 'Bác ấy là tài xế xe tải nhưng lúc đó đang ĐI BỘ trên vỉa hè chứ không lái xe!' },
  { q: 'Tháng nào trong năm con người thường ngủ ít nhất?', opts: ['Tháng 12 chạy deadline', 'Tháng 6 mùa hè ngày dài', 'Tháng 2', 'Tháng 7 mùa thi'], ans: 2, exp: 'Tháng 2 chỉ có 28 (hoặc 29) ngày — ít ngày nhất nên tổng giờ ngủ trong tháng cũng ít nhất!' },
  { q: 'Bạn đang chạy đua marathon và vừa nỗ lực vượt qua người đứng thứ nhì. Ngay lúc đó bạn đang đứng thứ mấy?', opts: ['Thứ nhất', 'Thứ nhì', 'Thứ ba', 'Đồng hạng nhất'], ans: 1, exp: 'Vượt qua người thứ nhì nghĩa là bạn chiếm vị trí THỨ NHÌ của họ (phía trước vẫn còn người thứ nhất)!' },
  { q: 'Bố của Mary có 5 người con gái: 1. Nana, 2. Nene, 3. Nini, 4. Nono. Hỏi người con gái thứ 5 tên là gì?', opts: ['Nunu', 'Nyny', 'Mary', 'Nana út'], ans: 2, exp: 'Ngay đầu câu hỏi đã nói rõ: "Bố của MARY có 5 người con gái" — người thứ 5 chính là Mary!' },
  { q: 'Nếu có 3 quả táo trên bàn và bạn cầm lấy đi 2 quả, hỏi trong tay bạn hiện có bao nhiêu quả táo?', opts: ['1 quả', '2 quả', '3 quả', '0 quả'], ans: 1, exp: 'Bạn tự tay lấy đi 2 quả nên bạn đang sở hữu đúng 2 quả táo (trên bàn mới còn 1 quả)!' },
  { q: 'Một đoàn tàu điện chạy hướng Bắc → Nam với vận tốc 80 km/h, gió thổi mạnh từ Đông sang Tây vận tốc 40 km/h. Khói tàu bay về hướng nào?', opts: ['Hướng Tây', 'Hướng Tây Bắc', 'Hướng Đông Bắc', 'Không có khói'], ans: 3, exp: 'Tàu ĐIỆN chạy bằng điện chứ không đốt than/dầu nên hoàn toàn không có khói!' },
  { q: 'Cái gì luôn đi lên mà chẳng bao giờ đi xuống dù chỉ một milimet?', opts: ['Khinh khí cầu', 'Nhiệt độ mùa hè', 'Tuổi của bạn', 'Thủy triều'], ans: 2, exp: 'Tuổi tác của mỗi người chỉ tăng lên theo thời gian chứ không bao giờ giảm xuống!' },
  { q: ' Bác sĩ đưa cho bạn 3 viên thuốc và dặn cứ mỗi 30 phút uống 1 viên. Hỏi mất bao lâu bạn uống hết cả 3 viên?', opts: ['90 phút', '60 phút', '45 phút', '120 phút'], ans: 1, exp: 'Phút 0 uống viên 1 → Phút 30 uống viên 2 → Phút 60 uống viên 3. Tổng cộng chỉ mất đúng 60 phút!' },
  { q: 'Một bên là 1 kg bông gòn phồng to, một bên là 1 kg sắt đặc. Nếu thả rơi trúng chân trần thì bên nào... nặng hơn?', opts: ['1 kg sắt nặng hơn', '1 kg bông nặng hơn', 'Hai bên nặng bằng nhau', 'Tùy độ cao thả'], ans: 2, exp: 'Đau hơn thì là sắt, nhưng câu hỏi hỏi bên nào NẶNG HƠN: 1 kg bông và 1 kg sắt đều nặng đúng 1 kg!' },
  { q: 'Trong một căn phòng tối om không có điện, bạn chỉ có đúng 1 que diêm. Trước mặt có cây nến, bếp dầu và lò sưởi củi. Bạn thắp cái gì ĐẦU TIÊN?', opts: ['Cây nến', 'Bếp dầu', 'Lò sưởi củi', 'Que diêm'], ans: 3, exp: 'Muốn thắp bất kỳ thứ gì khác thì bạn buộc phải quẹt cháy QUE DIÊM đầu tiên!' },
  { q: 'Một người đàn ông sống ở tầng 20. Mỗi sáng đi làm ông đi thang máy xuống tầng G. Chiều về nếu trời mưa hoặc đi cùng người khác thì ông bấm thẳng lên tầng 20; nếu đi một mình ngày nắng thì ông bấm tầng 14 rồi đi bộ 6 tầng. Vì sao?', opts: ['Ông muốn tập thể dục ngày nắng', 'Ông thấp người chỉ với tới nút 14 (trời mưa dùng cán ô bấm nút 20)', 'Thang máy tiết kiệm điện buổi chiều', 'Bạn ông sống ở tầng 14'], ans: 1, exp: 'Ông có vóc dáng thấp bé nên tay chỉ với tới nút 14; ngày mưa ông có cây dù dài để chọc nút 20, hoặc nhờ người đi cùng bấm giúp!' },
  { q: 'Hai người cha và hai người con cùng đi câu cá, mỗi người đều câu được đúng 1 con cá mang về, không con nào bị thả lại. Nhưng trong giỏ chỉ có tổng cộng 3 con cá. Tại sao?', opts: ['Một con cá nằm ở xô khác', 'Đó là Ông nội – Bố – Con trai (3 người)', 'Một con bị mèo ăn', 'Hai người câu chung 1 con'], ans: 1, exp: 'Chỉ có 3 người đi câu: Ông nội và Bố (2 người cha), Bố và Con trai (2 người con)!' },
  { q: 'Trước khi đỉnh Everest được con người khám phá và đo đạc vào năm 1852, ngọn núi nào cao nhất Trái Đất?', opts: ['Đỉnh K2', 'Núi Phú Sĩ', 'Đỉnh Kilimanjaro', 'Vẫn là đỉnh Everest'], ans: 3, exp: 'Dù con người đã phát hiện ra hay chưa thì đỉnh Everest vẫn sừng sững là ngọn núi cao nhất Trái Đất!' },
  { q: 'Cái gì bạn có thể giữ bằng bàn tay phải của mình, nhưng tuyệt đối không bao giờ cầm được bằng bàn tay trái?', opts: ['Nước lỏng', 'Bàn tay trái của chính bạn', 'Tia sáng', 'Cơn gió'], ans: 1, exp: 'Bàn tay phải của bạn có thể nắm lấy bàn tay trái, nhưng bàn tay trái không thể tự nắm lấy chính nó!' },
  { q: 'Một nông dân có 17 con cừu. Sau cơn bão, tất cả trừ 9 con bị sổng chuồng chạy mất. Hỏi ông còn lại mấy con cừu trong chuồng?', opts: ['8 con', '9 con', '17 con', '0 con'], ans: 1, exp: '"Tất cả TRỪ 9 con" bị chạy mất — tức là 9 con không chạy mất và vẫn còn ở lại trong chuồng!' },
  { q: 'Từ nào trong từ điển Tiếng Việt luôn luôn được viết "sai"?', opts: ['Từ "nghiêng"', 'Từ "lỗi"', 'Chính là từ "sai"', 'Không có từ nào'], ans: 2, exp: 'Trong từ điển, mục từ "sai" đương nhiên luôn được viết chính xác là chữ "s-a-i"!' },
  { q: 'Có bao nhiêu tháng trong năm có ngày 28?', opts: ['Chỉ 1 tháng (Tháng 2)', '6 tháng', '7 tháng', 'Cả 12 tháng'], ans: 3, exp: 'Tháng nào trong năm từ tháng 1 đến tháng 12 cũng đều đi qua ngày 28 (chỉ tháng 2 mới dừng ở ngày 28/29)!' },
  { q: 'Nếu 5 cỗ máy dệt mất 5 phút để tạo ra 5 chiếc áo, thì 100 cỗ máy như vậy mất bao nhiêu phút để tạo ra 100 chiếc áo?', opts: ['100 phút', '20 phút', '5 phút', '1 phút'], ans: 2, exp: 'Mỗi cỗ máy mất 5 phút để dệt xong 1 chiếc áo. Khi 100 máy chạy song song cùng lúc, sau đúng 5 phút sẽ xong cả 100 chiếc áo!' },
  { q: 'Trên mặt hồ có một đám bèo tây cứ mỗi ngày lại nở gấp đôi diện tích. Biết sau 48 ngày thì bèo phủ kín cả mặt hồ. Hỏi mất bao nhiêu ngày để bèo phủ kín MỘT NỬA mặt hồ?', opts: ['24 ngày', '36 ngày', '47 ngày', '46 ngày'], ans: 2, exp: 'Vì mỗi ngày diện tích tăng gấp đôi nên trước ngày phủ kín toàn bộ (ngày 48) đúng 1 ngày — tức ngày thứ 47 — bèo đã phủ một nửa hồ!' },
  { q: 'Cái gì càng lấy bớt đi thì nó lại càng to lớn hơn?', opts: ['Ngọn lửa', 'Cái hố đào trên đất', 'Đám mây', 'Niềm vui'], ans: 1, exp: 'Cái hố: bạn càng xúc bớt đất đá lấy đi bao nhiêu thì cái hố càng rộng và sâu hơn bấy nhiêu!' },
  { q: 'Một con ốc sên bò lên cột điện cao 10 mét. Ban ngày nó bò lên được 3 mét, ban đêm ngủ quên bị tụt xuống 2 mét. Hỏi sáng ngày thứ mấy nó chạm đỉnh cột 10 mét?', opts: ['Ngày thứ 10', 'Chiều ngày thứ 8', 'Ngày thứ 9', 'Ngày thứ 7'], ans: 1, exp: 'Sau 7 ngày đêm ốc sên ở độ cao 7m. Trong ban ngày thứ 8, nó bò thêm 3m nữa là chạm ngay mốc 10m mà không bị tụt xuống nữa!' },
  { q: 'Ai là người có thể đi xuyên qua tường gạch mà không hề làm nứt vỡ viên gạch nào?', opts: ['Ảo thuật gia', 'Bóng tối', 'Người đi qua cánh cửa trên tường', 'Cơn gió'], ans: 2, exp: 'Cánh cửa nằm ngay trên bức tường — ai bước qua cửa cũng là đi xuyên qua tường một cách hợp lệ!' },
  { q: 'Cái gì thuộc quyền sở hữu của riêng bạn, nhưng những người xung quanh lại dùng nó thường xuyên hơn chính bạn?', opts: ['Điện thoại của bạn', 'Tên của bạn', 'Chiếc xe máy', 'Wi-Fi nhà bạn'], ans: 1, exp: 'Tên gọi của bạn thuộc về bạn, nhưng bạn bè và người thân mới là người gọi tên đó mỗi ngày nhiều hơn bạn!' },
  { q: '[MÀN BÍ ẨN · SECRET BOSS] Trên đảo có 2 bộ tộc: Tộc Thật Thà (luôn nói thật) và Tộc Nói Dối (luôn nói dối). Bạn gặp ngã rẽ 2 đường (1 đường tới Kho Báu, 1 đường vào Đầm Lầy) và chỉ được hỏi người gác cổng ĐÚNG 1 CÂU Có/Không. Câu hỏi nào chắc chắn tìm ra đường tới Kho Báu?', opts: ['"Ông có phải người Tộc Thật Thà không?"', '"Đường bên trái có dẫn tới Kho Báu không?"', '"Nếu tôi hỏi ông rằng đường bên trái dẫn tới Kho Báu thì ông sẽ trả lời là Có phải không?"', '"Hai cộng hai bằng bốn phải không?"'], ans: 2, exp: 'Đỉnh cao logic học (Double Negation): Nếu đường trái đúng, người Thật nói "Có", người Dối (nói dối về câu trả lời "Không" của mình) cũng buộc phải nói "Có"! Nhờ phép lồng câu hỏi, lời nói dối tự triệt tiêu hai lần!' }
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
  let notice = duelTarget > 0 ? `⚔️ Thách đấu từ bạn bè: Hãy vượt qua mốc ${duelTarget} điểm!` : '';

  // Mind Reader state
  let readerStep = 0; // 0 intro/grid, 1 revealed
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
      // Every two-digit number AB minus (A+B) = 9*A, which is ALWAYS a multiple of 9 (9, 18, 27, ..., 81)!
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
      const regular = BRAIN_TRAPS.slice(0, -1);
      cur = regular[dayIndex(regular.length)];
      return;
    }
    if (streak === 5 && !secretUnlocked) {
      secretUnlocked = true;
      cur = BRAIN_TRAPS[BRAIN_TRAPS.length - 1];
      notice = '🔓 ĐÃ MỞ KHÓA MÀN ẨN HUYỀN THOẠI (SECRET PARADOX BOSS)!';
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
        const badge = modal.querySelector('[data-rg-timer]');
        if (badge) {
          badge.textContent = `⏱ ${timeLeft}s`;
          badge.classList.toggle('danger', timeLeft <= 12);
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
      const gain = 20 + Math.min(40, streak * 5);
      score += gain;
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
    notice = '✦ Gemini AI đang sáng tác một câu đố mẹo xoắn não mới cho bạn...';
    paint();
    try {
      const obj = await askGeminiJson('Hãy sáng tác 1 câu hỏi đố mẹo tư duy ngược (Brain Trap) thật thông minh, bất ngờ, hài hước bằng tiếng Việt. Trả về ĐÚNG JSON duy nhất theo mẫu: {"q":"...","opts":["A","B","C","D"],"ans":0,"exp":"Giải thích ngắn gọn vì sao bất ngờ"} trong đó ans là chỉ số 0..3 của đáp án đúng.');
      if (obj?.q && Array.isArray(obj.opts) && obj.opts.length === 4 && Number.isInteger(obj.ans)) {
        cur = { q: String(obj.q), opts: obj.opts.map(String), ans: Math.max(0, Math.min(3, obj.ans)), exp: String(obj.exp || '') };
        picked = -1;
        notice = '✦ Đã nạp câu đố mẹo mới tinh từ Gemini AI!';
        playTone('card');
      }
    } catch {
      notice = 'Đang dùng kho câu đố tuyển chọn tốc độ cao.';
    } finally {
      aiBusy = false;
      paint();
    }
  }

  function paint() {
    const gameOver = (playMode === 'survival' && lives <= 0) || (playMode === 'blitz' && timeLeft <= 0);
    let bodyHtml = '';

    if (subMode === 'reader') {
      bodyHtml = `<div class="rg-stage-card mind-velvet-table">
        <span class="rg-kicker">🔮 QUẢ CẦU PHA LÊ · ĐỌC TÂM TRÍ</span>
        ${readerStep === 0 ? `
          <p class="rg-question" style="font-size:13.8px">1️⃣ Nghĩ thầm một số bất kỳ có <b>2 chữ số</b> (ví dụ <b>42</b>).<br>2️⃣ Lấy số đó trừ đi tổng 2 chữ số của nó (ví dụ: <b>42 − (4 + 2) = 36</b>).<br>3️⃣ Nhìn thật kỹ <b>ký hiệu cổ ngữ</b> cạnh kết quả của bạn rồi chạm vào Quả Cầu Pha Lê!</p>
          <div class="mind-grid">${runeMap.map(([n, sym]) => `<div class="mind-cell">${n}<b>${sym}</b></div>`).join('')}</div>
          <div class="jduel-actions" style="margin-top:10px">
            <button type="button" class="btn main" data-mind-reveal="1">🔮 Chạm Quả Cầu Pha Lê</button>
            <button type="button" class="btn" data-mind-reroll="1">↺ Xáo Lại Cổ Ngữ</button>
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
            <div class="crystal-orb-title">Ký hiệu trong tâm trí bạn chính là <b>${targetRune}</b>!</div>
            <p style="font:400 12.5px/1.5 var(--body);color:#e9d5ff;margin:6px 0 0">Giải mã đại số: Mọi số có 2 chữ số (10a + b) khi trừ đi (a + b) luôn bằng 9×a (bội số của 9), và cổ ngữ tự hoán vị mới sau mỗi ván!</p>
          </div>
          <div class="jduel-actions">
            <button type="button" class="btn main" data-mind-reroll="1">🔮 Thử Lại Với Con Số Khác</button>
          </div>
        `}
      </div>`;
    } else if (subMode === 'create') {
      bodyHtml = `<form id="mind-custom-form" class="rg-stage-card mind-velvet-table">
        <span class="rg-kicker">✍ KHẮC CÂU ĐỐ LÊN THẺ BÀI</span>
        <div class="vtk-field"><label>Câu hỏi mẹo của bạn</label><input name="q" required maxlength="260" placeholder="Ví dụ: Cái gì càng rửa càng bẩn?"></div>
        <div class="vtk-grid2">
          <div class="vtk-field"><label>Đáp án A (Đáp án ĐÚNG)</label><input name="a0" required maxlength="100" placeholder="Nước"></div>
          <div class="vtk-field"><label>Đáp án B (Bẫy 1)</label><input name="a1" required maxlength="100" placeholder="Quần áo trắng"></div>
          <div class="vtk-field"><label>Đáp án C (Bẫy 2)</label><input name="a2" required maxlength="100" placeholder="Đôi giày"></div>
          <div class="vtk-field"><label>Đáp án D (Bẫy 3)</label><input name="a3" required maxlength="100" placeholder="Chiếc xe"></div>
        </div>
        <div class="vtk-field"><label>Lời giải thích "À há!"</label><input name="exp" required maxlength="220" placeholder="Rửa đồ vật gì thì nước cũng nhận hết bụi bẩn vào mình!"></div>
        <div class="jduel-actions"><button type="submit" class="btn main">✨ Lưu &amp; Đưa Vào Bộ Đề Ngay</button></div>
      </form>`;
    } else if (gameOver) {
      bodyHtml = `<div class="rg-stage-card mind-velvet-table" style="text-align:center">
        <span class="rg-kicker">🏁 KẾT THÚC LƯỢT CHƠI</span>
        <h4 style="font:800 22px/1.3 var(--head);color:#fde68a;margin:6px 0">Tổng điểm: ${score} · Kỷ lục: ${best}</h4>
        <p style="color:#e9d5ff;font-size:13.5px;margin:0 0 14px">Bạn có thể phục thù ngay hoặc gửi link thách đấu xem bạn bè có vượt nổi điểm của bạn không!</p>
        <div class="jduel-actions">
          <button type="button" class="btn main" data-mind-restart="1">↻ Chơi Ván Mới</button>
          <button type="button" class="btn" data-mind-duel="1">🔗 Thách Đấu Bạn Bè</button>
        </div>
      </div>`;
    } else if (cur) {
      bodyHtml = `<div class="rg-stage-card mind-velvet-table">
        <div class="tarot-scroll-box">
          <span class="rg-kicker">${playMode === 'daily' ? '📅 MẬT THƯ ĐỘC QUYỀN HÔM NAY' : cur.q.startsWith('[MÀN BÍ ẨN') ? '👑 SECRET PARADOX BOSS' : `🧠 BẪY TƯ DUY · CHUỖI 🔥${streak}`}</span>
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
          <b>${picked === cur.ans ? '🎯 Quá tỉnh táo!' : '😄 Sập bẫy rồi!'}</b> ${esc(cur.exp)}
        </div>` : ''}
      </div>
      <div class="jduel-actions">
        ${picked !== -1 && playMode !== 'daily' ? `<button type="button" class="btn main" data-mind-next="1">Lá Tiếp Theo →</button>` : ''}
        <button type="button" class="btn" data-mind-ai="1" ${aiBusy ? 'disabled' : ''}>✦ ${aiBusy ? 'Đang tạo...' : 'AI Tạo Đố Mới'}</button>
        <button type="button" class="btn" data-mind-duel="1">🔗 Thách Đấu</button>
      </div>`;
    }

    renderShell(`
      <div class="rg-subbar">
        <div class="rg-pills">
          <button type="button" class="rg-pill ${subMode === 'trap' && playMode === 'survival' ? 'active' : ''}" data-mind-mode="survival">❤️ Sinh Tồn</button>
          <button type="button" class="rg-pill ${subMode === 'trap' && playMode === 'blitz' ? 'active' : ''}" data-mind-mode="blitz">⚡ 60 Giây</button>
          <button type="button" class="rg-pill ${subMode === 'trap' && playMode === 'daily' ? 'active' : ''}" data-mind-mode="daily">📅 Hôm Nay</button>
          <button type="button" class="rg-pill ${subMode === 'reader' ? 'active' : ''}" data-mind-sub="reader">🔮 Quả Cầu Pha Lê</button>
          <button type="button" class="rg-pill ${subMode === 'create' ? 'active' : ''}" data-mind-sub="create">✍ Tự Tạo Đố</button>
        </div>
      </div>
      ${subMode === 'trap' ? `<div class="rg-hud-strip">
        <span>Điểm: <b>${score}</b> (Kỷ lục: <b>${best}</b>)</span>
        ${playMode === 'survival' ? `<span>Mạng: <b>${'❤️'.repeat(lives)}${'🖤'.repeat(3 - lives)}</b></span>` : ''}
        ${playMode === 'blitz' ? `<span class="rg-timer-badge ${timeLeft <= 12 ? 'danger' : ''}" data-rg-timer>⏱ ${timeLeft}s</span>` : ''}
      </div>` : ''}
      ${notice ? `<p class="jduel-status is-highlight" style="margin-bottom:9px">${esc(notice)}</p>` : ''}
      ${bodyHtml}
    `, 'Thánh Điện Tư Duy & Đọc Tâm Trí', 'mind', true, 'LÁ BÀI III · MẬT THƯ TÂM TRÍ');

    modal.querySelectorAll('[data-mind-mode]').forEach(b => b.addEventListener('click', () => {
      subMode = 'trap'; notice = ''; playTone('tap'); startMode(b.dataset.mindMode);
    }));
    modal.querySelectorAll('[data-mind-sub]').forEach(b => b.addEventListener('click', () => {
      stopTimer(); subMode = b.dataset.mindSub; notice = '';
      if (subMode === 'reader') buildMindReaderBoard();
      playTone('card'); paint();
    }));
    modal.querySelectorAll('[data-mind-opt]').forEach(b => b.addEventListener('click', () => chooseOption(Number(b.dataset.mindOpt))));
    modal.querySelector('[data-mind-next]')?.addEventListener('click', () => { notice = ''; playTone('card'); nextQuestion(); paint(); });
    modal.querySelector('[data-mind-restart]')?.addEventListener('click', () => { notice = ''; startMode(playMode); });
    modal.querySelector('[data-mind-ai]')?.addEventListener('click', generateAiTrap);
    modal.querySelector('[data-mind-reveal]')?.addEventListener('click', () => { readerStep = 1; playTone('win'); paint(); });
    modal.querySelector('[data-mind-reroll]')?.addEventListener('click', () => { buildMindReaderBoard(); playTone('card'); paint(); });
    modal.querySelector('[data-mind-duel]')?.addEventListener('click', async () => {
      await copyChallengeLink('mind', Math.max(score, best, 60), 'THE MIND · Đố Mẹo');
      notice = '🔗 Đã sao chép Link Thách Đấu — hãy dán gửi bạn bè qua Zalo / Messenger!';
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
      notice = '✨ Đã lưu câu đố sáng tác của bạn và nạp lên bàn chơi ngay!';
      playTone('win');
      paint();
    });
  }

  buildMindReaderBoard();
  startMode('survival');
  return () => stopTimer();
}

// ============================================================================
// 4. THE DETECTIVE — PHÁ ÁN BÍ ẨN 60 GIÂY (DETECTIVE 60S)
// ============================================================================
const CRIME_CASES = [
  {
    code: 'HS-01', title: 'Biệt Thự Đêm Mưa Bão',
    scene: 'Lúc 23:00 đêm mưa bão lớn làm mất điện toàn khu phố từ 21:30, viên kim cương xanh trong phòng đọc sách của Bá tước bị đánh cắp. Ba người có mặt khai báo như sau:',
    clues: [
      ['🕯️ Chân nến sáp', 'Trên bàn đọc sách chỉ có nến sáp vừa mới thắp sáng.'],
      ['⚡ Cầu dao tổng', 'Công ty điện lực xác nhận mất điện diện rộng từ 21:30 đến sáng.'],
      ['🪟 Cửa sổ khóa trong', 'Chốt cửa sổ phòng đọc sách vẫn cài chặt từ bên trong.']
    ],
    suspects: [
      ['Quản gia Lâm', '"Lúc 22:45 tôi cầm đèn pin đi kiểm tra các cửa sổ tầng trệt."'],
      ['Đầu bếp Hòa', '"Từ 22:30 đến 23:00 tôi đang ủi gấp bộ vest dạ hội bằng bàn ủi điện trong phòng giặt."'],
      ['Thư ký Mai', '"Tôi ngồi đọc tiểu thuyết bên ánh nến trong phòng riêng từ 22:00."']
    ],
    culprit: 1,
    deduction: 'Mất điện toàn khu phố từ 21:30 thì Đầu bếp Hòa KHÔNG THỂ sử dụng bàn ủi điện lúc 22:30! Lời khai ngoại phạm hoàn toàn bịa đặt.'
  },
  {
    code: 'HS-02', title: 'Bức Thư Trên Kính Mờ',
    scene: 'Sáng mùa đông giá lạnh 2°C, thám tử tới hiện trường vụ trộm tại căn hộ áp mái. Kẻ trộm cố tạo hiện trường giả như từ ngoài ban công đột nhập vào.',
    clues: [
      ['❄️ Kính cửa sổ mờ hơi nước', 'Lớp hơi ấm trong phòng ngưng tụ dày trên mặt TRONG tấm kính cửa sổ.'],
      ['✍️ Dòng chữ viết tay trên kính', 'Chữ "BÁO THÙ" viết rõ nét trên lớp hơi nước mờ không bị nhòe.'],
      ['🚪 Khóa từ cửa chính', 'Ổ khóa từ chỉ mở được bằng thẻ của nội bộ 3 người.']
    ],
    suspects: [
      ['Bảo vệ Tuấn', '"Chắc chắn kẻ gian leo từ ngoài ban công viết chữ dọa lên mặt ngoài kính rồi lẻn vào!"'],
      ['Trợ lý Khoa', '"Đêm qua máy sưởi trong phòng vẫn bật 24°C ấm áp."'],
      ['Lao công Lan', '"Tôi khóa cửa ra về từ 19:00 tối hôm qua."']
    ],
    culprit: 0,
    deduction: 'Mùa đông lạnh ngoài trời mà trong phòng bật sưởi ấm thì hơi nước chỉ đọng ở MẶT TRONG tấm kính! Muốn viết lên lớp sương mờ đó, kẻ viết phải đứng ở BÊN TRONG phòng — Bảo vệ Tuấn đã dựng hiện trường giả!'
  },
  {
    code: 'HS-03', title: 'Ly Trà Đá Độc Dược',
    scene: 'Hai doanh nhân Hùng và Đạt cùng gọi 2 ly trà chanh đá giống hệt nhau tại nhà hàng. Hùng uống một hơi cạn sạch ly của mình ngay lúc mới mang ra và hoàn toàn khỏe mạnh. Đạt vừa nghe điện thoại 20 phút vừa nhâm nhi từ từ thì trúng độc ngất xỉu!',
    clues: [
      ['🧊 Đá viên lâu tan', 'Chất độc chỉ được tìm thấy duy nhất trong phần nước đá đã tan ra ở đáy ly của Đạt.'],
      ['🍋 Bình trà chung', 'Cả 2 ly trà đều được rót trực tiếp từ cùng 1 bình trà hoàn toàn sạch.'],
      ['🧤 Khay đá viên', 'Người phục vụ Vinh là người duy nhất gắp đá bỏ vào từng ly.']
    ],
    suspects: [
      ['Đầu bếp pha chế', '"Tôi pha chung một bình trà lớn cho cả bàn."'],
      ['Phục vụ Vinh (kẻ được thuê hạ độc)', '"Cả hai uống cùng loại trà và đá như nhau, sao tôi hạ độc được!"'],
      ['Tài xế riêng', '"Tôi đợi ngoài bãi đỗ xe suốt bữa ăn."']
    ],
    culprit: 1,
    deduction: 'Chất độc được đóng băng bên trong VIÊN ĐÁ! Hùng uống cạn ngay lập tức khi đá chưa kịp tan nên thoát nạn, còn Đạt ngồi nghe điện thoại 20 phút khiến viên đá chứa độc tan ra!'
  },
  {
    code: 'HS-04', title: 'Trang Sách Kẹp Ngân Phiếu',
    scene: 'Ông chủ tiệm cổ vật báo mất tờ ngân phiếu quý kẹp "giữa trang 45 và trang 46" của cuốn từ điển cổ dày 500 trang đặt trên kệ.',
    clues: [
      ['📖 Cấu trúc sách in chuẩn', 'Mọi cuốn sách in chuẩn đều đánh số trang lẻ (1, 3, 5... 45) ở bên PHẢI và trang chẵn (2, 4... 46) ở mặt sau CÙNG TỜ GIẤY đó!'],
      ['📹 Camera hành lang', 'Không có ai bước vào phòng làm việc của ông chủ suốt buổi sáng.'],
      ['💼 Hợp đồng bảo hiểm', 'Ông chủ vừa mua gói bảo hiểm đền bù gấp đôi ngày hôm qua.']
    ],
    suspects: [
      ['Nhân viên thu ngân', '"Em chỉ đứng ở quầy tầng 1."'],
      ['Khách xem hàng', '"Tôi chỉ xem bình gốm ngoài sảnh."'],
      ['Chính ông chủ tiệm (Khai man trục lợi bảo hiểm)', '"Tôi chắc chắn vừa kẹp ngân phiếu vào giữa trang 45 và trang 46 tối qua!"']
    ],
    culprit: 2,
    deduction: 'Trong một cuốn sách, trang 45 và trang 46 là HAI MẶT CỦA CÙNG MỘT TỜ GIẤY nên không ai có thể kẹp bất cứ vật gì vào "giữa trang 45 và 46"! Ông chủ đã bịa chuyện để trục lợi bảo hiểm.'
  },
  {
    code: 'HS-05', title: 'Chứng Cứ Dưới Gầm Ô Tô',
    scene: 'Lúc 08:00 sáng, chiếc đồng hồ vàng trong phòng giám đốc biến mất. Giám đốc nghi ngờ 3 người vừa tới công ty lúc 07:50.',
    clues: [
      ['🚗 Nắp capo & gầm xe', 'Trời mưa rào lớn liên tục từ 06:30 đến 07:45 sáng.'],
      ['🏜️ Mặt đất khô ráo dưới gầm xe số 2', 'Riêng khoảng sân bê tông dưới gầm xe của Phó phòng Nam khô cong hoàn toàn!'],
      ['⏰ Giờ chấm công', 'Camera cổng sau đang bảo trì sáng nay.']
    ],
    suspects: [
      ['Trưởng phòng Hà', '"Tôi lái xe tới lúc 07:50 ngay khi mưa vừa tạnh" (gầm xe ướt đẫm).'],
      ['Phó phòng Nam', '"Tôi vừa mới lái xe từ nhà tới đậu vào bãi lúc 07:50 sáng nay thôi!"'],
      ['Kế toán Thảo', '"Tôi đi tàu điện ngầm tới công ty lúc 07:52."']
    ],
    culprit: 1,
    deduction: 'Mưa lớn suốt từ 6:30 đến 7:45 — nếu Nam mới lái xe tới lúc 7:50 thì mặt sân dưới gầm xe phải ướt mưa! Gầm xe khô cong chứng tỏ xe của Nam đã đậu ở công ty từ ĐÊM QUA trước khi trời mưa!'
  },
  {
    code: 'HS-06', title: 'Bản Nhạc Cassette Cuối Cùng',
    scene: 'Nhà sưu tầm được phát hiện bất tỉnh trên ghế bành, tay phải cầm khẩu súng đồ chơi dàn dựng, tay trái đặt trên máy cassette. Khi thám tử bấm nút Play, băng phát ngay từ đầu lời nhắn: "Tôi chán nản nên tự kết thúc tất cả..." rồi 1 tiếng động vang lên.',
    clues: [
      ['📼 Băng cassette từ tính', 'Cuộn băng đã được tua ngược về ĐẦU BĂNG (00:00) sẵn sàng phát ngay khi bấm Play!'],
      ['🧤 Vết thương sau gáy', 'Nạn nhân bị đánh bất tỉnh từ phía sau ngay khi tiếng động vang lên.'],
      ['🔑 Chén trà thứ hai', 'Có 2 tách cà phê còn ấm trên bàn trà.']
    ],
    suspects: [
      ['Người hàng xóm (Báo tin đầu tiên)', '"Tôi chỉ tình cờ đi ngang thấy cửa khép hờ."'],
      ['Đối tác làm ăn nợ tiền (Vừa ghé lúc tối)', '"Ông ấy tự thu âm rồi ngất đi trước khi tôi tới!"'],
      ['Người giao thư', '"Tôi bỏ thư ở hòm ngoài cổng."']
    ],
    culprit: 1,
    deduction: 'Nếu nạn nhân bất tỉnh ngay cuối đoạn thu âm thì ai là người bấm Stop và TUA NGƯỢC CUỘN BĂNG VỀ ĐẦU (00:00)? Chính hung thủ (đối tác nợ tiền) đã thu âm dàn dựng rồi tua lại băng!'
  },
  {
    code: 'HS-07', title: 'Chuyến Bay Qua Đường Đổi Ngày',
    scene: 'Doanh nhân Trần xuất trình vé máy bay khứ hồi Tokyo → San Francisco để chứng minh ngoại phạm cho vụ trộm xảy ra tại Đà Nẵng tối 15/11.',
    clues: [
      ['🎫 Cuống vé thật', 'Chuyến bay cất cánh từ Tokyo lúc 21:00 ngày 16/11 và hạ cánh San Francisco lúc 14:00 ngày 16/11.'],
      ['🛂 Dấu xuất nhập cảnh', 'Hộ chiếu đóng dấu rời Việt Nam sang Tokyo lúc 14:00 trưa 16/11.'],
      ['🕰️ Thời điểm mất cắp', 'Vụ trộm tại Đà Nẵng diễn ra lúc 22:30 tối ngày 15/11!']
    ],
    suspects: [
      ['Doanh nhân Trần', '"Nhìn vé đi, ngày 16/11 tôi đã bay từ Tokyo sang Mỹ từ 14h chiều rồi, tối 15/11 làm sao ở Đà Nẵng được!"'],
      ['Phi công chuyến bay', '"Bay qua Đường đổi ngày quốc tế nên giờ địa phương lùi lại là bình thường."'],
      ['Nhân viên sân bay', '"Chuyến bay Đà Nẵng → Tokyo chỉ mất 5 tiếng."']
    ],
    culprit: 0,
    deduction: 'Vé bay vượt Thái Bình Dương ngày 16/11 là thật, NHƯNG vụ trộm xảy ra tối 15/11! Sáng 16/11 Trần hoàn toàn dư thời gian bay 5 tiếng từ Đà Nẵng sang Tokyo (14:00 trưa 16/11) để nối chuyến tối 16/11!'
  },
  {
    code: 'HS-08', title: '[S-RANK SECRET] Căn Phòng Tuyết Phủ Kín',
    scene: 'Sáng sớm sau đêm tuyết rơi dày từ 22:00 đến 04:00 sáng, bức tranh quý trong biệt thự giữa vườn tuyết biến mất. Quanh nhà chỉ có ĐÚNG MỘT hàng dấu chân đi từ cổng vào cửa chính, tuyệt nhiên không có dấu chân đi ra!',
    clues: [
      ['👣 Khoảng cách bước chân', 'Dấu chân in sâu gấp đôi bình thường và mũi giày hướng từ cổng VÀO nhà.'],
      ['❄️ Tuyết ngừng rơi lúc 04:00', 'Báo cáo khí tượng xác nhận tuyết tạnh hẳn lúc 04:00 sáng, mặt tuyết phẳng lặng.'],
      ['🏠 Kiểm tra toàn bộ biệt thự', 'Cảnh sát lục soát kỹ từng ngóc ngách trong nhà lúc 06:00 nhưng kẻ trộm đã tẩu thoát ra ngoài!']
    ],
    suspects: [
      ['Vệ sĩ gác cổng ca sáng (05:30)', '"Tôi đi từ cổng vào nhà lúc 05:30 để kiểm tra!"'],
      ['Kẻ trộm chuyên nghiệp "Bóng Ma" (giả làm khách đến sớm)', '"Chỉ có dấu chân đi vào chứ không có dấu chân đi ra, kẻ trộm vẫn trốn trong ống khói!"'],
      ['Quản gia ở sẵn trong nhà suốt đêm', '"Tôi ngủ ở tầng 1 từ 21:00 tối qua."']
    ],
    culprit: 2,
    deduction: 'Kẻ trộm ở SẴN TRONG NHÀ (Quản gia đồng lõa / tự lấy tranh rồi lúc 04:30 sáng mang giày ĐI GIẬT LÙI từ cửa nhà ra cổng để giấu tranh ở hốc cây ngoài cổng, rồi bước đè lên chính dấu chân đó quay vào nhà)!'
  }
];

export function mountDetectiveGame(modal, renderShell, playTone, duelTarget = 0) {
  let mode = '60s'; // '60s' | 'career' | 'daily'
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
  let notice = duelTarget > 0 ? `⚔️ Thách đấu Thám Tử: Vượt mốc ${duelTarget} điểm phá án!` : '';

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
        el.textContent = `⏱ ${timeLeft}s`;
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
      notice = '🔓 ĐÃ MỞ HỒ SƠ TUYỆT MẬT S-RANK!';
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
    notice = '✦ Gemini AI đang dựng hiện trường vụ án trinh thám mới...';
    paint();
    try {
      const obj = await askGeminiJson('Hãy sáng tác 1 vụ án suy luận logic ngắn kiểu Detective 60s (không máu me, tập trung mâu thuẫn vật lý/thời gian sắc bén) bằng tiếng Việt. Trả về ĐÚNG JSON: {"code":"HS-AI","title":"...","scene":"...","clues":[["🔍 Vật chứng 1","Chi tiết"],["🕰️ Vật chứng 2","Chi tiết"],["📜 Vật chứng 3","Chi tiết"]],"suspects":[["Tên 1","Lời khai 1"],["Tên 2","Lời khai 2"],["Tên 3","Lời khai 3"]],"culprit":1,"deduction":"Giải thích mâu thuẫn phá án"}');
      if (obj?.scene && Array.isArray(obj.clues) && Array.isArray(obj.suspects) && Number.isInteger(obj.culprit)) {
        cur = obj;
        picked = -1;
        inspected = new Set([0, 1, 2]);
        hintShown = false;
        notice = '✦ Đã mở Hồ sơ vụ án mới do Gemini AI thiết kế!';
        armTimer();
        playTone('card');
      }
    } catch {
      notice = 'Đang mở hồ sơ từ kho lưu trữ Thám tử.';
    } finally {
      aiBusy = false;
      paint();
    }
  }

  function paint() {
    const outOfBadges = mode === 'career' && badges <= 0;
    renderShell(`
      <div class="rg-subbar">
        <div class="rg-pills">
          <button type="button" class="rg-pill ${mode === '60s' ? 'active' : ''}" data-det-mode="60s">⏱ Phá Án 60s</button>
          <button type="button" class="rg-pill ${mode === 'career' ? 'active' : ''}" data-det-mode="career">🕵️ Chuỗi Thám Tử</button>
          <button type="button" class="rg-pill ${mode === 'daily' ? 'active' : ''}" data-det-mode="daily">📅 Án Hôm Nay</button>
        </div>
      </div>
      <div class="rg-hud-strip">
        <span>Điểm: <b>${score}</b> (Kỷ lục: <b>${best}</b>)</span>
        ${mode === 'career' ? `<span>Huy hiệu: <b>${'🛡️'.repeat(badges)}${'⚫'.repeat(3 - badges)}</b></span>` : ''}
        ${mode === '60s' ? `<span class="rg-timer-badge ${timeLeft <= 15 ? 'danger' : ''}" data-det-timer>⏱ ${timeLeft}s</span>` : `<span>Chuỗi phá án: <b>🔥${streak}</b></span>`}
      </div>
      ${notice ? `<p class="jduel-status is-highlight" style="margin-bottom:8px">${esc(notice)}</p>` : ''}
      ${outOfBadges ? `
        <div class="rg-stage-card noir-desk-table" style="text-align:center">
          <span class="rg-kicker">📁 KHÉP HỒ SƠ THÁM TỬ</span>
          <h4 style="font:800 21px/1.3 var(--head);color:#fde68a;margin:6px 0">Điểm tổng kết: ${score} · Kỷ lục: ${best}</h4>
          <div class="jduel-actions" style="margin-top:12px">
            <button type="button" class="btn main" data-det-restart="1">↻ Nhận Loạt Án Mới</button>
            <button type="button" class="btn" data-det-duel="1">🔗 Thách Đấu Bạn Bè</button>
          </div>
        </div>
      ` : cur ? `
        <div class="rg-stage-card noir-desk-table">
          <div class="case-dossier-folder">
            <div class="case-dossier-top">
              <span class="case-folder-tab">📁 HỒ SƠ ${esc(cur.code || 'HS')} · ${esc(cur.title)}</span>
              <span class="crimson-stamp">${cur.code === 'HS-08' ? 'TUYỆT MẬT S-RANK' : 'HỒ SƠ MẬT'}</span>
            </div>
            <p class="case-scene-text">${esc(cur.scene)}</p>
            <div class="det-clues">
              ${(cur.clues || []).map(([head, detail], idx) => {
                const open = inspected.has(idx) || picked !== -1 || hintShown;
                return `<button type="button" class="det-clue det-evidence-card ${open ? 'inspected' : ''}" data-det-clue="${idx}">
                  <i class="det-pin" aria-hidden="true"></i>
                  <strong>🔍 ${esc(head)}</strong>
                  <small>${open ? esc(detail) : 'Chạm kính lúp để soi vật chứng...'}</small>
                </button>`;
              }).join('')}
            </div>
          </div>
          <div class="det-accuse-title">⚖️ VẠCH TRẦN LỜI KHAI GIẢ / CHỈ ĐỊNH THỦ PHẠM:</div>
          <div class="rg-options" style="grid-template-columns:1fr">
            ${(cur.suspects || []).map(([name, quote], idx) => {
              const cls = picked === -1 ? '' : idx === cur.culprit ? 'correct' : idx === picked ? 'wrong' : '';
              return `<button type="button" class="rg-opt suspect-dossier ${cls}" data-det-accuse="${idx}" ${picked !== -1 ? 'disabled' : ''}>
                <span class="rg-opt-key">0${idx + 1}</span>
                <span><b style="color:#fde68a">${esc(name)}:</b> ${esc(quote)}</span>
              </button>`;
            }).join('')}
          </div>
          ${picked !== -1 ? `<div class="rg-explain ${picked === cur.culprit ? '' : 'bad'}">
            <b>${picked === cur.culprit ? '🕵️ Kết luận chuẩn xác!' : '❌ Hung thủ đã lọt lưới!'}</b> ${esc(cur.deduction)}
          </div>` : ''}
        </div>
        <div class="jduel-actions">
          ${picked !== -1 && mode !== 'daily' ? `<button type="button" class="btn main" data-det-next="1">Hồ Sơ Tiếp Theo →</button>` : ''}
          ${picked === -1 ? `<button type="button" class="btn" data-det-hint="1">🔍 Soi Toàn Bộ Vật Chứng</button>` : ''}
          <button type="button" class="btn" data-det-ai="1" ${aiBusy ? 'disabled' : ''}>✦ ${aiBusy ? 'Đang dựng án...' : 'AI Dựng Án Mới'}</button>
          <button type="button" class="btn" data-det-duel="1">🔗 Thách Đấu</button>
        </div>
      ` : ''}
    `, 'Bàn Điều Tra Hồ Sơ Mật 60 Giây', 'detective', true, 'LÁ BÀI IV · SỞ THÁM TỬ HOÀNG GIA');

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
      await copyChallengeLink('detective', Math.max(score, best, 70), 'THE DETECTIVE · Phá Án 60s');
      notice = '🔗 Đã sao chép Link Thách Đấu Phá Án để gửi bạn bè!';
      playTone('chip'); paint();
    });
  }

  startDetective('60s');
  return () => stopTimer();
}

// ============================================================================
// 5. THE RIDDLE — ĐUỔI HÌNH BẮT CHỮ · MA TRẬN IQ 3x3 · BẺ KHÓA LA BÀN CỔ
// ============================================================================
const VISUAL_REBUS = [
  { clue: [['🌧️', 'Cơn mưa'], ['☀️', 'Nắng gắt']], word: 'HAI SƯƠNG MỘT NẮNG', alt: 'DÃI NẮNG DẦM MƯA', ans: 'DÃI NẮNG DẦM MƯA', hint: 'Thành ngữ chỉ sự vất vả sớm hôm ngoài trời (4 chữ)' },
  { clue: [['🐎', 'Ngựa'], ['🛣️', 'Đường dài']], word: '', ans: 'ĐƯỜNG DÀI MỚI BIẾT NGỰA HAY', shortAns: 'MÃ ĐÁO THÀNH CÔNG', useShort: true, hint: 'Lời chúc may mắn, ngựa quay về mang theo thắng lợi (4 chữ)' },
  { clue: [['🔥', 'Ngọn lửa'], ['🥇', 'Thỏi vàng']], useShort: true, shortAns: 'LỬA THỬ VÀNG', hint: 'Gian nan thử sức — 3 chữ mở đầu câu tục ngữ nổi tiếng' },
  { clue: [['🐟', 'Con cá'], ['🌊', 'Mặt nước']], useShort: true, shortAns: 'CÁ GẶP NƯỚC', hint: 'Gặp đúng môi trường thuận lợi để phát huy tài năng (3 chữ)' },
  { clue: [['☁️', 'Đám mây'], ['🏔️', 'Ngọn núi']], useShort: true, shortAns: 'TRÍ TUỆ ĐÁM MÂY', realAns: 'ĐIỆN TOÁN ĐÁM MÂY', hint: 'Công nghệ lưu trữ & xử lý máy chủ trên Internet (4 chữ)', overrideClue: [['⚡', 'Điện'], ['🧮', 'Tính toán'], ['☁️', 'Mây']] },
  { clue: [['👁️', 'Đôi mắt'], ['🦌', 'Con nai']], useShort: true, shortAns: 'MẮT NAI', hint: 'Hình ảnh đôi mắt ngơ ngác, trong trẻo nổi tiếng trong âm nhạc (2 chữ)' },
  { clue: [['🐊', 'Cá sấu'], ['💧', 'Giọt lệ']], useShort: true, shortAns: 'NƯỚC MẮT CÁ SẤU', hint: 'Sự thương xót giả tạo (4 chữ)' },
  { clue: [['🐘', 'Chú voi'], ['👨‍🦯', 'Xem bói']], useShort: true, shortAns: 'THẦY BÓI XEM VOI', hint: 'Nhìn nhận phiến diện một phần mà phán đoán toàn thể (4 chữ)' },
  { clue: [['🏠', 'Ngôi nhà'], ['🧊', 'Tảng băng'], ['❄️', 'Tuyết']], useShort: true, shortAns: 'NHÀ BĂNG', hint: 'Cách gọi dân dã xưa chỉ Ngân hàng (2 chữ)' },
  { clue: [['🧠', 'Bộ não'], ['🤖', 'Robot']], useShort: true, shortAns: 'TRÍ TUỆ NHÂN TẠO', hint: 'Công nghệ cốt lõi của kỷ nguyên AI (4 chữ)' },
  { clue: [['🍎', 'Quả táo'], ['咬', 'Cắn dở / Công nghệ']], overrideClue: [['🌊', 'Biển rộng'], ['🧂', 'Hạt muối']], useShort: true, shortAns: 'MUỐI BỎ BIỂN', hint: 'Công sức quá nhỏ bé so với việc lớn cần làm (3 chữ)' },
  { clue: [['🐉', 'Rồng'], ['☁️', 'Mây hội tụ']], useShort: true, shortAns: 'RỒNG MÂY GẶP HỘI', hint: 'Cơ hội lớn gặp thời thế rực rỡ (4 chữ)' },
  { clue: [['🪨', 'Viên đá'], ['🥚', 'Quả trứng']], useShort: true, shortAns: 'TRỨNG CHỌI ĐÁ', hint: 'Tương quan lực lượng quá chênh lệch (3 chữ)' },
  { clue: [['🌙', 'Trăng khuyết'], ['🍯', 'Mật ngọt']], useShort: true, shortAns: 'TUẦN TRĂNG MẬT', hint: 'Kỳ nghỉ ngọt ngào của đôi vợ chồng mới cưới (3 chữ)' }
];

function normalizeRebusItem(raw) {
  const ans = (raw.realAns || (raw.useShort ? raw.shortAns : raw.ans) || '').toUpperCase();
  const cards = raw.overrideClue || raw.clue;
  return { cards, ans, hint: raw.hint };
}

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
  const rotDeltaCol = Math.random() < 0.5 ? 1 : 3; // +90° or -90° per column
  const rotDeltaRow = 1; // +90° per row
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
    exp: 'Quy luật: Mỗi hàng có đủ 3 hình (Tam giác · Vuông · Thoi), kim chỉ hướng xoay đều 90° theo cột & hàng, tâm Đặc/Rỗng đan xen như bàn cờ!'
  };
}

const CIPHER_SYMS = ['☀', '☾', '★', '♦', '♠', '♣'];

export function mountRiddleGame(modal, renderShell, playTone, duelTarget = 0) {
  let sub = 'rebus'; // 'rebus' | 'matrix' | 'cipher'
  let score = 0;
  let best = getBestScore('riddle', 0);
  let notice = duelTarget > 0 ? `⚔️ Thách đấu Giải Mã: Vượt mốc ${duelTarget} điểm!` : '';

  // Rebus state
  let rebusIdx = dayIndex(VISUAL_REBUS.length);
  let curRebus = null;
  let letters = []; // bank [{ch, used}]
  let typed = []; // array of bankIdx or null for non-space chars
  let rebusSolved = false;

  // IQ Matrix state
  let iq = buildIqPuzzle();
  let iqPicked = -1;

  // Cipher Mastermind state
  let secretCode = [];
  let cipherSlot = [0, 1, 2, 3];
  let cipherLog = [];
  let cipherWon = false;

  function loadRebus(idx) {
    rebusIdx = ((idx % VISUAL_REBUS.length) + VISUAL_REBUS.length) % VISUAL_REBUS.length;
    curRebus = normalizeRebusItem(VISUAL_REBUS[rebusIdx]);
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
        notice = `🎉 Chính xác: "${curRebus.ans}" (+35 điểm)!`;
        playTone('win');
      } else {
        notice = '🤔 Chưa khớp đáp án — chạm vào ô chữ vàng để đổi lại chữ nhé!';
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
      notice = `🔓 Đã mở khóa La Bàn Cổ Đại sau ${cipherLog.length} lượt (+${pts} điểm)!`;
      playTone('win');
    } else if (cipherLog.length >= 7) {
      notice = `🗝️ Hết 7 lượt! Mật mã ẩn là: ${secretCode.map(i => CIPHER_SYMS[i]).join(' ')}`;
      playTone('lose');
    } else {
      playTone('chip');
    }
    paint();
  }

  function paint() {
    let stageHtml = '';
    if (sub === 'rebus' && curRebus) {
      let charCursor = 0;
      const slotsHtml = [...curRebus.ans].map(ch => {
        if (ch === ' ') return '<span class="rebus-slot space"></span>';
        const pos = charCursor++;
        const bIdx = typed[pos];
        return `<button type="button" class="rebus-slot ivory-tile-slot ${bIdx >= 0 ? 'filled' : ''}" data-rb-slot="${pos}">${bIdx >= 0 ? esc(letters[bIdx].ch) : ''}</button>`;
      }).join('');

      stageHtml = `<div class="rg-stage-card atelier-brass-table">
        <span class="rg-kicker">🖼️ TRIỂN LÃM MẬT HỌA · TRANH ${rebusIdx + 1}/${VISUAL_REBUS.length}</span>
        <div class="rebus-canvas gallery-wall">
          ${curRebus.cards.map(([emo, cap], idx) => `${idx > 0 ? '<span class="rebus-plus">✦</span>' : ''}<div class="rebus-card gilded-art-frame"><span class="rebus-emoji">${emo}</span><small>${esc(cap)}</small></div>`).join('')}
        </div>
        <p class="rebus-hint-line">💡 ${esc(curRebus.hint)}</p>
        <div class="rebus-slots">${slotsHtml}</div>
        <div class="rebus-bank">
          ${letters.map((it, idx) => `<button type="button" class="rebus-letter brass-keycap-letter" data-rb-pick="${idx}" ${it.used || rebusSolved ? 'disabled' : ''}>${esc(it.ch)}</button>`).join('')}
        </div>
      </div>
      <div class="jduel-actions">
        ${rebusSolved ? `<button type="button" class="btn main" data-rb-next="1">Bức Tranh Tiếp →</button>` : `
          <button type="button" class="btn" data-rb-hint="1">💡 Mở 1 Ô Chữ</button>
          <button type="button" class="btn" data-rb-clear="1">⌫ Xếp Lại</button>
          <button type="button" class="btn" data-rb-next="1">Đổi Tranh Khác</button>
        `}
        <button type="button" class="btn" data-riddle-duel="1">🔗 Thách Đấu</button>
      </div>`;
    } else if (sub === 'matrix') {
      stageHtml = `<div class="rg-stage-card atelier-brass-table" style="text-align:center">
        <span class="rg-kicker">📐 BẢN VẼ MA TRẬN HÌNH HỌC 3×3 (RAVEN IQ)</span>
        <div class="iq-matrix">
          ${iq.cells.map(c => `<div class="iq-cell">${renderIqSvg(c.shape, c.rot, c.fill)}</div>`).join('')}
          <div class="iq-cell missing">?</div>
        </div>
        <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 8px">Chọn mảnh ghép đúng quy luật xoay &amp; đối xứng cho ô dấu hỏi:</p>
        <div class="iq-opts">
          ${iq.opts.map((o, idx) => {
            const border = iqPicked === -1 ? '' : idx === iq.ansIdx ? 'border-color:#34d399;background:rgba(16,185,129,.24)' : idx === iqPicked ? 'border-color:#fb7185;background:rgba(244,63,94,.22)' : '';
            return `<button type="button" class="iq-opt" style="${border}" data-iq-pick="${idx}" ${iqPicked !== -1 ? 'disabled' : ''}>${renderIqSvg(o.shape, o.rot, o.fill)}</button>`;
          }).join('')}
        </div>
        ${iqPicked !== -1 ? `<div class="rg-explain ${iqPicked === iq.ansIdx ? '' : 'bad'}" style="text-align:left">${esc(iq.exp)}</div>` : ''}
      </div>
      <div class="jduel-actions">
        <button type="button" class="btn main" data-iq-next="1">Ma Trận Mới →</button>
        <button type="button" class="btn" data-riddle-duel="1">🔗 Thách Đấu</button>
      </div>`;
    } else {
      stageHtml = `<div class="rg-stage-card atelier-brass-table">
        <span class="rg-kicker">🔐 Ổ KHÓA ĐỒNG CRYPTEX (4 TRỤ XOAY · 7 LƯỢT)</span>
        <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 8px">Chạm vào từng trục đồng để xoay cổ ngữ rồi bấm <b>Vặn Mở Khóa</b>. 🟡 = Đúng vị trí · ⚪ = Đúng ký hiệu nhưng lệch trục.</p>
        <div class="cryptex-drum-housing">
          ${cipherSlot.map((symIdx, pos) => {
            const prevSym = CIPHER_SYMS[(symIdx + CIPHER_SYMS.length - 1) % CIPHER_SYMS.length];
            const nextSym = CIPHER_SYMS[(symIdx + 1) % CIPHER_SYMS.length];
            return `<button type="button" class="cryptex-wheel" data-cp-cycle="${pos}" ${cipherWon || cipherLog.length >= 7 ? 'disabled' : ''} aria-label="Trục khóa ${pos + 1}">
              <small>${prevSym}</small>
              <b>${CIPHER_SYMS[symIdx]}</b>
              <small>${nextSym}</small>
            </button>`;
          }).join('')}
        </div>
        <div style="max-height:146px;overflow-y:auto;margin-top:8px">
          ${cipherLog.map((row, idx) => `<div class="vtk-list-row">
            <span>Lượt ${idx + 1}: <b style="letter-spacing:6px;font-size:16px;color:#fde68a">${row.guess.map(i => CIPHER_SYMS[i]).join('')}</b></span>
            <span>${'🟡'.repeat(row.exact)}${'⚪'.repeat(row.near) || '—'}</span>
          </div>`).join('') || '<p style="text-align:center;color:#94a3b8;font-size:12px;margin:4px 0">Chưa có lượt vặn khóa nào.</p>'}
        </div>
      </div>
      <div class="jduel-actions">
        ${cipherWon || cipherLog.length >= 7
          ? `<button type="button" class="btn main" data-cp-reset="1">↻ Tạo Ổ Khóa Đồng Mới</button>`
          : `<button type="button" class="btn main" data-cp-submit="1">🗝️ Vặn Mở Khóa (${7 - cipherLog.length} lượt còn)</button>`}
        <button type="button" class="btn" data-riddle-duel="1">🔗 Thách Đấu</button>
      </div>`;
    }

    renderShell(`
      <div class="rg-subbar">
        <div class="rg-pills">
          <button type="button" class="rg-pill ${sub === 'rebus' ? 'active' : ''}" data-rd-sub="rebus">🖼️ Đuổi Hình Bắt Chữ</button>
          <button type="button" class="rg-pill ${sub === 'matrix' ? 'active' : ''}" data-rd-sub="matrix">📐 Ma Trận IQ</button>
          <button type="button" class="rg-pill ${sub === 'cipher' ? 'active' : ''}" data-rd-sub="cipher">🔐 Khóa Đồng Cryptex</button>
        </div>
      </div>
      <div class="rg-hud-strip">
        <span>Điểm Giải Mã: <b>${score}</b></span>
        <span>Kỷ lục: <b>${best}</b></span>
      </div>
      ${notice ? `<p class="jduel-status is-highlight" style="margin-bottom:8px">${esc(notice)}</p>` : ''}
      ${stageHtml}
    `, 'Phòng Giải Mã Tranh & Khóa Cổ Cryptex', 'riddle', true, 'LÁ BÀI V · BẢO TÀNG MẬT MÃ');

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
        notice = '🎯 Tư duy không gian chuẩn xác (+30 điểm)!';
        playTone('win');
      } else {
        notice = 'Chưa đúng mảnh ghép — xem giải thích quy luật bên dưới nhé!';
        playTone('lose');
      }
      paint();
    }));
    modal.querySelector('[data-iq-next]')?.addEventListener('click', () => { iq = buildIqPuzzle(); iqPicked = -1; notice = ''; playTone('card'); paint(); });
    modal.querySelectorAll('[data-cp-cycle]').forEach(b => b.addEventListener('click', () => {
      const pos = Number(b.dataset.cpCycle);
      cipherSlot[pos] = (cipherSlot[pos] + 1) % CIPHER_SYMS.length;
      playTone('tap');
      paint();
    }));
    modal.querySelector('[data-cp-submit]')?.addEventListener('click', submitCipherGuess);
    modal.querySelector('[data-cp-reset]')?.addEventListener('click', () => { resetCipher(); notice = ''; playTone('card'); paint(); });
    modal.querySelector('[data-riddle-duel]')?.addEventListener('click', async () => {
      await copyChallengeLink('riddle', Math.max(score, best, 60), 'THE RIDDLE · Giải Mã');
      notice = '🔗 Đã sao chép Link Thách Đấu Mật Mã gửi bạn bè!';
      playTone('chip'); paint();
    });
  }

  loadRebus(dayIndex(VISUAL_REBUS.length));
  resetCipher();
  paint();
  return () => {};
}

// ============================================================================
// 6. THE LEGEND — ĐẤU TRƯỜNG KIẾN THỨC ĐA LĨNH VỰC (TRIVIA ARENA)
// ============================================================================
const TRIVIA_BANK = [
  { cat: 'tech', q: 'Trong khoa học máy tính, cấu trúc dữ liệu nào hoạt động theo nguyên tắc LIFO (Vào sau – Ra trước)?', opts: ['Queue (Hàng đợi)', 'Stack (Ngăn xếp)', 'Linked List', 'Binary Heap'], ans: 1, exp: 'Stack (Ngăn xếp) xử lý phần tử mới thêm vào cuối cùng trước tiên (Last-In, First-Out).' },
  { cat: 'tech', q: 'Kiến trúc mạng nơ-ron sâu nào là nền tảng cốt lõi đằng sau các mô hình ngôn ngữ lớn (LLM) như Gemini và GPT?', opts: ['Transformer (Self-Attention)', 'Perceptron đơn tầng', 'K-Means Clustering', 'Decision Tree'], ans: 0, exp: 'Kiến trúc Transformer (2017, "Attention Is All You Need") tạo bước ngoặt cho AI tạo sinh hiện đại.' },
  { cat: 'tech', q: 'Độ phức tạp thời gian trung bình của thuật toán Tìm kiếm nhị phân (Binary Search) trên mảng đã sắp xếp n phần tử là gì?', opts: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n²)'], ans: 2, exp: 'Mỗi bước Binary Search chia đôi không gian tìm kiếm nên chỉ tốn O(log₂ n) phép so sánh.' },
  { cat: 'tech', q: 'Giao thức HTTPS mã hóa luồng dữ liệu truyền giữa trình duyệt và máy chủ nhờ tầng bảo mật nào?', opts: ['TLS / SSL', 'FTP', 'ARP', 'DHCP'], ans: 0, exp: 'HTTPS sử dụng giao thức mật mã TLS (Transport Layer Security) để chống nghe lén và giả mạo.' },
  { cat: 'science', q: 'Hành tinh nào trong Hệ Mặt Trời tự quay quanh trục theo chiều ngược lại (từ Đông sang Tây) so với Trái Đất?', opts: ['Sao Hỏa', 'Sao Kim (Venus)', 'Sao Mộc', 'Sao Thủy'], ans: 1, exp: 'Sao Kim quay nghịch chiều nên trên Sao Kim, Mặt Trời mọc ở đằng Tây và lặn ở đằng Đông!' },
  { cat: 'science', q: 'Nguyên tố hóa học nào dẫn điện tốt nhất ở điều kiện nhiệt độ phòng?', opts: ['Vàng (Au)', 'Đồng (Cu)', 'Bạc (Ag)', 'Nhôm (Al)'], ans: 2, exp: 'Bạc (Ag) có độ dẫn điện và dẫn nhiệt cao nhất trong tất cả các kim loại tự nhiên!' },
  { cat: 'science', q: 'Ánh sáng từ Mặt Trời mất khoảng bao lâu để truyền tới bề mặt Trái Đất (khoảng cách ~150 triệu km)?', opts: ['Khoảng 8 giây', 'Khoảng 8 phút 20 giây', 'Khoảng 1 giờ', 'Tức thời 0 giây'], ans: 1, exp: 'Với vận tốc ~300.000 km/s, ánh sáng Mặt Trời cần khoảng 499 giây (~8 phút 19 giây) để tới Trái Đất.' },
  { cat: 'science', q: 'Cơ quan nào trong cơ thể người tiêu thụ tới khoảng 20% tổng năng lượng và oxy dù chỉ chiếm ~2% trọng lượng cơ thể?', opts: ['Tim', 'Bộ não', 'Gan', 'Phổi'], ans: 1, exp: 'Bộ não con người hoạt động liên tục với ~86 tỷ nơ-ron nên tiêu thụ khoảng 20% năng lượng toàn cơ thể.' },
  { cat: 'history', q: 'Cố đô Hoa Lư dưới thời Đinh Tiên Hoàng thế kỷ X thuộc địa phận tỉnh nào của Việt Nam hiện nay?', opts: ['Thanh Hóa', 'Ninh Bình', 'Phú Thọ', 'Thừa Thiên Huế'], ans: 1, exp: 'Kinh đô Hoa Lư (nhà Đinh – Tiền Lê) nằm tại vùng núi đá vôi hiểm yếu thuộc tỉnh Ninh Bình ngày nay.' },
  { cat: 'history', q: 'Cây cầu nổi tiếng nào tại Đà Nẵng có khả năng phun lửa và phun nước vào dịp cuối tuần?', opts: ['Cầu Sông Hàn', 'Cầu Rồng', 'Cầu Trần Thị Lý', 'Cầu Thuận Phước'], ans: 1, exp: 'Cầu Rồng khánh thành năm 2013 vươn mình qua sông Hàn với màn trình diễn phun lửa và phun nước đặc trưng.' },
  { cat: 'history', q: 'Kênh đào nào nối liền Địa Trung Hải với Biển Đỏ, rút ngắn hàng nghìn hải lý đường biển Á – Âu?', opts: ['Kênh đào Panama', 'Kênh đào Suez', 'Eo biển Gibraltar', 'Eo biển Malacca'], ans: 1, exp: 'Kênh đào Suez đi qua Ai Cập nối trực tiếp Địa Trung Hải với Biển Đỏ từ năm 1869.' },
  { cat: 'culture', q: 'Loại hình nghệ thuật truyền thống nào của vùng đồng bằng Bắc Bộ biểu diễn trên mặt nước với chú Tễu dẫn chuyện?', opts: ['Tuồng cổ', 'Múa rối nước', 'Đờn ca tài tử', 'Nhã nhạc cung đình'], ans: 1, exp: 'Múa rối nước là nghệ thuật dân gian độc đáo có một không hai của văn hóa lúa nước Việt Nam.' },
  { cat: 'culture', q: 'Quốc gia nào có diện tích lãnh thổ nhỏ nhất thế giới (chỉ khoảng 0,49 km²)?', opts: ['Monaco', 'San Marino', 'Thành quốc Vatican', 'Maldives'], ans: 2, exp: 'Vatican nằm trọn trong lòng thủ đô Rome (Ý) là quốc gia có chủ quyền nhỏ nhất thế giới.' },
  { cat: 'culture', q: 'Tác phẩm "Truyện Kiều" của đại thi hào Nguyễn Du được sáng tác bằng thể thơ truyền thống nào của dân tộc?', opts: ['Thất ngôn bát cú', 'Song thất lục bát', 'Lục bát', 'Ngũ ngôn'], ans: 2, exp: 'Kiệt tác Truyện Kiều gồm 3.254 câu thơ viết hoàn toàn bằng thể thơ Lục bát thuần Việt.' },
  { cat: 'logic', q: 'Số tiếp theo trong dãy số Fibonacci kinh điển: 1, 1, 2, 3, 5, 8, 13, 21, ... là số nào?', opts: ['29', '34', '32', '36'], ans: 1, exp: 'Mỗi số Fibonacci bằng tổng hai số liền trước: 13 + 21 = 34.' },
  { cat: 'logic', q: 'Một tam giác vuông có hai cạnh góc vuông lần lượt là 6 cm và 8 cm. Độ dài cạnh huyền là bao nhiêu?', opts: ['10 cm', '12 cm', '14 cm', '9 cm'], ans: 0, exp: 'Theo định lý Pythagore: √(6² + 8²) = √(36 + 64) = √100 = 10 cm.' },
  { cat: 'logic', q: 'Khi gieo đồng thời 2 con xúc xắc cân đối 6 mặt, tổng số chấm nào có xác suất xuất hiện CAO NHẤT?', opts: ['Tổng bằng 6', 'Tổng bằng 7', 'Tổng bằng 8', 'Tổng bằng 12'], ans: 1, exp: 'Tổng bằng 7 có tới 6 tổ hợp xảy ra: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) — xác suất 6/36 = 1/6 cao nhất!' },
  { cat: 'boss', q: '[👑 ĐỈNH HUYỀN THOẠI · SECRET BOSS] Nhà toán học nào đã chứng minh Định lý Bất toàn (Incompleteness Theorems) năm 1931 — khẳng định mọi hệ tiên đề toán học đủ mạnh và nhất quán đều tồn tại những mệnh đề đúng nhưng không thể chứng minh trong chính hệ đó?', opts: ['Alan Turing', 'Kurt Gödel', 'Leonhard Euler', 'John von Neumann'], ans: 1, exp: 'Kurt Gödel công bố hai Định lý Bất toàn chấn động nền tảng toán học & khoa học máy tính hiện đại năm 1931!' }
];

const LEGEND_TOPICS = [
  ['all', '🌐 Tổng hợp'],
  ['tech', '💻 Công nghệ & AI'],
  ['science', '🪐 Khoa học'],
  ['history', '🏛️ Lịch sử & Địa lý'],
  ['culture', '🎭 Văn hóa'],
  ['logic', '📐 Toán & Logic']
];

export function mountLegendGame(modal, renderShell, playTone, duelTarget = 0) {
  let mode = 'arena'; // 'arena' | 'blitz' | 'daily'
  let topic = 'all';
  let pool = [];
  let cur = null;
  let picked = -1;
  let hiddenOpts = new Set();
  let lifelines = { fifty: true, poll: true, sage: true };
  let lifelineMsg = '';
  let score = 0;
  let level = 1;
  let lives = 3;
  let bossCleared = false;
  let best = getBestScore('legend', 0);
  let timeLeft = 60;
  let timerId = 0;
  let aiBusy = false;
  let notice = duelTarget > 0 ? `⚔️ Thách đấu Đỉnh Tri Thức: Vượt mốc ${duelTarget} điểm!` : '';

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
    if (mode === 'daily') {
      const reg = TRIVIA_BANK.filter(x => x.cat !== 'boss');
      cur = reg[dayIndex(reg.length)];
      return;
    }
    if (level === 6 && !bossCleared) {
      bossCleared = true;
      cur = TRIVIA_BANK.find(x => x.cat === 'boss');
      notice = '👑 ĐÃ CHẠM MỐC CẤP 6 — MỞ KHÓA CÂU HỎI HUYỀN THOẠI ẨN!';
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
          el.textContent = `⏱ ${timeLeft}s`;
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
      const pts = cur.cat === 'boss' ? 100 : 25 + level * 5;
      score += pts;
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
    notice = '✦ Gemini AI đang biên soạn câu hỏi Đấu trường mới...';
    paint();
    try {
      const topicName = LEGEND_TOPICS.find(t => t[0] === topic)?.[1] || 'Tổng hợp';
      const obj = await askGeminiJson(`Hãy tạo 1 câu hỏi trắc nghiệm kiến thức chuẩn xác, thú vị thuộc chủ đề "${topicName}" bằng tiếng Việt. Trả về ĐÚNG JSON: {"cat":"tech","q":"...","opts":["A","B","C","D"],"ans":0,"exp":"Giải thích ngắn gọn"} trong đó ans là 0..3.`);
      if (obj?.q && Array.isArray(obj.opts) && obj.opts.length === 4 && Number.isInteger(obj.ans)) {
        cur = { cat: topic, q: String(obj.q), opts: obj.opts.map(String), ans: Math.max(0, Math.min(3, obj.ans)), exp: String(obj.exp || '') };
        picked = -1;
        hiddenOpts = new Set();
        lifelineMsg = '';
        notice = '✦ Câu hỏi trực tiếp mới từ Gemini AI đã sẵn sàng!';
        playTone('card');
      }
    } catch {
      notice = 'Đang dùng bộ đề tinh hoa tốc độ cao.';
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
      return `<span class="arena-step ${done ? 'done' : ''} ${curSt ? 'current' : ''}">${st === 6 ? '👑 BOSS' : 'C' + st}</span>`;
    }).join('');

    renderShell(`
      <div class="rg-subbar">
        <div class="rg-pills">
          <button type="button" class="rg-pill ${mode === 'arena' ? 'active' : ''}" data-lg-mode="arena">🏆 Chinh Phục</button>
          <button type="button" class="rg-pill ${mode === 'blitz' ? 'active' : ''}" data-lg-mode="blitz">⚡ Đua 60s</button>
          <button type="button" class="rg-pill ${mode === 'daily' ? 'active' : ''}" data-lg-mode="daily">📅 Hôm Nay</button>
        </div>
        <select id="lg-topic-select" style="padding:5px 9px;border-radius:999px;background:#0f172a;color:#fde68a;border:1px solid rgba(255,216,107,.4);font:700 11.5px var(--head)">
          ${LEGEND_TOPICS.map(([k, lbl]) => `<option value="${k}" ${topic === k ? 'selected' : ''}>${lbl}</option>`).join('')}
        </select>
      </div>
      <div class="rg-hud-strip">
        <span>Cấp <b>${level}</b> · Điểm: <b>${score}</b> (Kỷ lục: <b>${best}</b>)</span>
        ${mode === 'arena' ? `<span>Mạng: <b>${'❤️'.repeat(lives)}${'🖤'.repeat(3 - lives)}</b></span>` : ''}
        ${mode === 'blitz' ? `<span class="rg-timer-badge ${timeLeft <= 12 ? 'danger' : ''}" data-lg-timer>⏱ ${timeLeft}s</span>` : ''}
      </div>
      ${mode === 'arena' ? `<div class="arena-tower-bar" aria-label="Tháp cấp độ">${towerSteps}</div>` : ''}
      ${notice ? `<p class="jduel-status is-highlight" style="margin-bottom:8px">${esc(notice)}</p>` : ''}
      ${ended ? `
        <div class="rg-stage-card imperial-arena-table" style="text-align:center">
          <span class="rg-kicker">👑 BẢNG VÀNG ĐẤU TRƯỜNG</span>
          <h4 style="font:800 22px/1.3 var(--head);color:#fde68a;margin:6px 0">Đạt Cấp ${level} · ${score} Điểm</h4>
          <div class="jduel-actions" style="margin-top:12px">
            <button type="button" class="btn main" data-lg-restart="1">↻ Thi Đấu Lại</button>
            <button type="button" class="btn" data-lg-duel="1">🔗 Thách Đấu Bạn Bè</button>
          </div>
        </div>
      ` : cur ? `
        <div class="rg-stage-card imperial-arena-table">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <span class="rg-kicker" style="margin:0">${mode === 'daily' ? '📅 CÂU HỎI NGÀY' : `👑 ĐẤU TRƯỜNG CẤP ${level}`}</span>
            <div class="arena-lifelines">
              <button type="button" class="lifeline-medallion" data-lg-life="fifty" ${!lifelines.fifty || picked !== -1 ? 'disabled' : ''}>50:50</button>
              <button type="button" class="lifeline-medallion" data-lg-life="poll" ${!lifelines.poll || picked !== -1 ? 'disabled' : ''}>📊 Khán giả</button>
              <button type="button" class="lifeline-medallion" data-lg-life="sage" ${!lifelines.sage || picked !== -1 ? 'disabled' : ''}>💡 Cố vấn</button>
            </div>
          </div>
          <div class="arena-spotlight-q">
            <p class="rg-question" style="margin:0">${esc(cur.q)}</p>
          </div>
          ${lifelineMsg ? `<p style="font-size:12.5px;color:#fde68a;margin:0 0 9px;padding:8px 11px;border-radius:10px;background:rgba(245,158,11,.14);border:1px solid rgba(253,224,71,.4)">${esc(lifelineMsg)}</p>` : ''}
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
            <b>${picked === cur.ans ? '👑 Tuyệt đỉnh!' : '📚 Kiến thức thú vị:'}</b> ${esc(cur.exp)}
          </div>` : ''}
        </div>
        <div class="jduel-actions">
          ${picked !== -1 && mode !== 'daily' ? `<button type="button" class="btn main" data-lg-next="1">Câu Tiếp Theo →</button>` : ''}
          <button type="button" class="btn" data-lg-ai="1" ${aiBusy ? 'disabled' : ''}>✦ ${aiBusy ? 'Đang soạn...' : 'Câu Hỏi AI Mới'}</button>
          <button type="button" class="btn" data-lg-duel="1">🔗 Thách Đấu</button>
        </div>
      ` : ''}
    `, 'Đấu Trường Đỉnh Tri Thức', 'legend', true, 'LÁ BÀI VI · ĐÀI VINH QUANG');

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
        lifelineMsg = '✂️ Trợ giúp 50:50 đã loại bỏ 2 phương án nhiễu!';
      } else if (kind === 'poll') {
        const perc = [8, 9, 11, 10];
        perc[cur.ans] = 68;
        const sum = perc.reduce((a, v) => a + v, 0);
        lifelineMsg = '📊 Khảo sát trường quay: ' + perc.map((p, i) => `${['A', 'B', 'C', 'D'][i]}: ${Math.round((p / sum) * 100)}%`).join(' · ');
      } else {
        lifelineMsg = `💡 Cố vấn chuyên gia: "Theo phân tích của mình, phương án ${['A', 'B', 'C', 'D'][cur.ans]} (${cur.opts[cur.ans]}) là chính xác nhất!"`;
      }
      paint();
    }));
    modal.querySelector('[data-lg-next]')?.addEventListener('click', () => { notice = ''; playTone('card'); nextArenaQuestion(); paint(); });
    modal.querySelector('[data-lg-restart]')?.addEventListener('click', () => { notice = ''; startArena(mode); });
    modal.querySelector('[data-lg-ai]')?.addEventListener('click', askAiTrivia);
    modal.querySelector('[data-lg-duel]')?.addEventListener('click', async () => {
      await copyChallengeLink('legend', Math.max(score, best, 80), 'THE LEGEND · Đấu Trường');
      notice = '🔗 Đã sao chép Link Thách Đấu Đỉnh Tri Thức gửi bạn bè!';
      playTone('chip'); paint();
    });
  }

  startArena('arena');
  return () => stopTimer();
}
