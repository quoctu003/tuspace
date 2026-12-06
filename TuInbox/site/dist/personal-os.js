// Personal OS Differentiator Suites:
// 1) #lifeos: Real Life RPG, Life Git (GitHub for Life), Future Simulator (1-5-10yr Compounding), Time Capsule, Life Analytics & Decision Journal
// 2) #brain: Digital Brain (Interactive Force-Directed Knowledge Graph), Secret Vault (Client-Side WebCrypto AES-256-GCM), Personal Automation & Weekly Digest
import { state, api, mutate, esc, renderRichText, icon, toast, money, date, dayKey } from './core.js';

let ui = null;

export const osState = {
  // Life OS tabs: 'rpg' | 'simulator' | 'capsule' | 'analytics'
  lifeTab: 'rpg',
  // Future Simulator parameters
  simInitial: 50000000,
  simMonthly: 8000000,
  simRate: 12,
  simStudyHours: 2.5,
  // Digital Brain & Vault tabs: 'graph' | 'vault' | 'automation'
  brainTab: 'graph',
  selectedNodeId: '',
  brainAiResult: '',
  brainBusy: false,
  // Secret Vault session passphrase (kept strictly in RAM, never stored in localStorage or server!)
  vaultKeyPhrase: '',
  vaultUnlockedMap: {}, // recordId -> { title, content, category }
  vaultFilter: 'all',
  // Automation digest output
  weeklyDigestMd: ''
};

export function configurePersonalOs(callbacks) {
  ui = callbacks;
}

export function resetOsSessionState() {
  osState.vaultKeyPhrase = '';
  osState.vaultUnlockedMap = {};
  osState.brainAiResult = '';
  osState.weeklyDigestMd = '';
}

const RPG_TITLES = [
  [1, 'Khởi đầu'],
  [3, 'Kỷ luật'],
  [6, 'Tập trung sâu'],
  [10, 'Kiến trúc sư'],
  [16, 'Bậc thầy'],
  [25, 'Dẫn đầu']
];

export function computeLifeRpg(records = []) {
  const doneTasks = records.filter(r => r.kind === 'task' && r.status === 'done').length;
  const habitChecks = records.filter(r => r.kind === 'habit').reduce((s, r) => s + (r.tags || '').split(',').filter(Boolean).length, 0);
  const focusSessions = records.filter(r => r.kind === 'focus').length;
  const decks = records.filter(r => r.kind === 'flashdeck').length;
  const commits = records.filter(r => r.kind === 'lifegit').length;
  const creations = records.filter(r => ['note', 'whiteboard', 'snippet', 'decision', 'capsule'].includes(r.kind)).length;

  const xp = doneTasks * 40 + habitChecks * 25 + focusSessions * 35 + decks * 60 + commits * 80 + creations * 20;
  const level = Math.max(1, Math.floor(Math.sqrt(xp / 55)) + 1);
  const prevThreshold = Math.pow(level - 1, 2) * 55;
  const nextThreshold = Math.pow(level, 2) * 55;
  const progressPct = Math.min(100, Math.max(4, Math.round(((xp - prevThreshold) / Math.max(1, nextThreshold - prevThreshold)) * 100)));

  let title = RPG_TITLES[0][1];
  for (const [minLv, name] of RPG_TITLES) {
    if (level >= minLv) title = name;
  }

  const clampStat = v => Math.min(99, 18 + v);
  return {
    xp,
    level,
    nextThreshold,
    progressPct,
    title,
    counts: { doneTasks, habitChecks, focusSessions, decks, commits, creations },
    stats: [
      ['Trí tuệ', clampStat(decks * 14 + creations * 5)],
      ['Thực thi', clampStat(doneTasks * 9 + focusSessions * 7)],
      ['Kỷ luật', clampStat(habitChecks * 6 + commits * 10)],
      ['Đột phá', clampStat(commits * 12 + creations * 6 + decks * 6)]
    ]
  };
}

// ============================================================================
// CLIENT-SIDE ZERO-KNOWLEDGE AES-256-GCM CRYPTOGRAPHY (Web Crypto API)
// ============================================================================
async function deriveVaultKey(passphrase, saltBytes) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes, iterations: 120000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

const toB64 = u8 => {
  let bin = '';
  const chunk = 8192;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode(...u8.subarray(i, i + chunk));
  }
  return btoa(bin);
};
const fromB64 = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

export async function encryptVaultPayload(passphrase, plainObj) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveVaultKey(passphrase, salt);
  const encoded = new TextEncoder().encode(JSON.stringify(plainObj));
  const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return JSON.stringify({
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256-120K',
    salt: toB64(salt),
    iv: toB64(iv),
    ct: toB64(new Uint8Array(cipherBuf))
  });
}

export async function decryptVaultPayload(passphrase, rawBody) {
  const env = JSON.parse(rawBody);
  const salt = fromB64(env.salt);
  const iv = fromB64(env.iv);
  const ct = fromB64(env.ct);
  const key = await deriveVaultKey(passphrase, salt);
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(new TextDecoder().decode(plainBuf));
}

// ============================================================================
// 1. LIFE OS · LIFE GIT, REAL LIFE RPG, FUTURE SIMULATOR, TIME CAPSULE & ANALYTICS
// ============================================================================
function simulateFuture(initial, monthly, annualRatePct, dailyHours) {
  const r = (Number(annualRatePct) || 0) / 100 / 12;
  const milestones = [1, 3, 5, 10].map(years => {
    const months = years * 12;
    const compoundA = r > 0
      ? initial * Math.pow(1 + r, months) + monthly * ((Math.pow(1 + r, months) - 1) / r)
      : initial + monthly * months;
    // Baseline scenario: 50% savings, 4% bank deposit, half study hours
    const rBase = 0.04 / 12;
    const compoundB = initial * Math.pow(1 + rBase, months) + (monthly * 0.5) * ((Math.pow(1 + rBase, months) - 1) / rBase);
    const masteryHours = Math.round(years * 365 * dailyHours);
    return { years, netWorthA: Math.round(compoundA), netWorthB: Math.round(compoundB), masteryHours };
  });
  return milestones;
}

function renderFutureSvgChart(milestones) {
  const maxVal = Math.max(1, ...milestones.map(m => m.netWorthA));
  const w = 540, h = 190, padX = 42, padY = 22;
  const pt = (idx, val) => {
    const x = padX + (idx / Math.max(1, milestones.length - 1)) * (w - padX * 2);
    const y = h - padY - (val / maxVal) * (h - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };
  const pathA = milestones.map((m, i) => pt(i, m.netWorthA)).join(' ');
  const pathB = milestones.map((m, i) => pt(i, m.netWorthB)).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" class="os-sim-chart" role="img" aria-label="Biểu đồ so sánh 2 kịch bản tương lai">
    <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="rgba(148,163,184,.25)" stroke-width="1"/>
    <polyline fill="none" stroke="#64748b" stroke-width="2.2" stroke-dasharray="5 4" points="${pathB}"/>
    <polyline fill="none" stroke="#38bdf8" stroke-width="3.2" points="${pathA}"/>
    ${milestones.map((m, i) => {
      const [cx, cy] = pt(i, m.netWorthA).split(',');
      return `<circle cx="${cx}" cy="${cy}" r="4.5" fill="#ffd86b"/><text x="${cx}" y="${h - 5}" text-anchor="middle" fill="#94a3b8" font-size="11">${m.years} năm</text>`;
    }).join('')}
  </svg>`;
}

function pearsonCorr(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const vx = xs[i] - mx, vy = ys[i] - my;
    num += vx * vy; dx += vx * vx; dy += vy * vy;
  }
  const den = Math.sqrt(dx * dy);
  return den === 0 ? 0 : +(num / den).toFixed(2);
}

export function lifeOsView() {
  const records = state.data?.records || [];
  const rpg = computeLifeRpg(records);
  const tab = osState.lifeTab;
  const commits = records.filter(r => r.kind === 'lifegit').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const capsules = records.filter(r => r.kind === 'capsule').sort((a, b) => new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt));
  const moods = records.filter(r => r.kind === 'mood').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const decisions = records.filter(r => r.kind === 'decision').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Build 56-day (8-week) GitHub-style Life Contribution Grid
  const activityByDay = {};
  for (const r of records) {
    const k = dayKey(r.updatedAt || r.createdAt);
    activityByDay[k] = (activityByDay[k] || 0) + 1;
    if (r.kind === 'habit' && r.tags) {
      for (const hk of r.tags.split(',').filter(Boolean)) activityByDay[hk] = (activityByDay[hk] || 0) + 1;
    }
  }
  const heatCells = Array.from({ length: 56 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (55 - i));
    const k = dayKey(d);
    const cnt = activityByDay[k] || 0;
    const lv = cnt === 0 ? 0 : cnt === 1 ? 1 : cnt <= 3 ? 2 : 3;
    return `<i class="os-heat-cell lv-${lv}" title="${k}: ${cnt} đóng góp"></i>`;
  }).join('');

  const simRows = simulateFuture(osState.simInitial, osState.simMonthly, osState.simRate, osState.simStudyHours);
  const yr10 = simRows.at(-1);

  const parsedMoods = moods.map(m => {
    try { return { id: m.id, title: m.title, createdAt: m.createdAt, ...JSON.parse(m.body) }; }
    catch { return { id: m.id, title: m.title, createdAt: m.createdAt, mood: 4, sleep: 7, prod: 8, note: m.body }; }
  });
  const sleepProdCorr = pearsonCorr(parsedMoods.map(x => Number(x.sleep) || 7), parsedMoods.map(x => Number(x.prod) || 7));

  const nextMonthIso = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  return `<div class="page-content">
    <div class="page-heading">
      <div>
        <h1>Life OS</h1>
        <p>Cấp độ cá nhân, cột mốc và dự phóng 10 năm.</p>
      </div>
      <div class="filter-pills">
        <button type="button" class="timer-preset ${tab === 'rpg' ? 'active' : ''}" data-action="os-life-tab" data-tab="rpg">Cột mốc</button>
        <button type="button" class="timer-preset ${tab === 'simulator' ? 'active' : ''}" data-action="os-life-tab" data-tab="simulator">Dự phóng</button>
        <button type="button" class="timer-preset ${tab === 'capsule' ? 'active' : ''}" data-action="os-life-tab" data-tab="capsule">Thư khóa (${capsules.length})</button>
        <button type="button" class="timer-preset ${tab === 'analytics' ? 'active' : ''}" data-action="os-life-tab" data-tab="analytics">Chỉ số</button>
      </div>
    </div>

    <section class="panel os-rpg-banner">
      <div class="os-rpg-left">
        <div class="os-lv-orb"><span>LV</span><strong>${rpg.level}</strong></div>
        <div>
          <span class="tag green">${esc(rpg.title)}</span>
          <h3 style="margin:6px 0 4px">${esc(state.session?.user?.name || 'Bạn')} · ${rpg.xp} XP</h3>
          <div class="progress-track" style="width:min(340px,100%);height:9px"><div class="progress-fill" style="width:${rpg.progressPct}%"></div></div>
          <small class="muted">Lên LV.${rpg.level + 1}: ${rpg.xp} / ${rpg.nextThreshold} XP</small>
        </div>
      </div>
      <div class="os-rpg-stats">
        ${rpg.stats.map(([lbl, val]) => `<div class="os-stat-chip"><span>${lbl}</span><b>${val}</b></div>`).join('')}
      </div>
    </section>

    ${tab === 'rpg' ? `
      <section class="panel" style="margin-top:18px">
        <div class="panel-head"><h3>Hoạt động 56 ngày gần nhất</h3><span class="muted small-text">${commits.length} cột mốc</span></div>
        <div class="os-heatmap">${heatCells}</div>
      </section>

      <div class="grid-two" style="margin-top:18px">
        <section class="panel">
          <h3>Lưu cột mốc mới (Life Git)</h3>
          <form id="os-lifegit-form">
            <div class="two-fields">
              <div class="field"><label for="lg-ver">Phiên bản</label><input id="lg-ver" name="version" required maxlength="30" placeholder="VD: v2.6.0"></div>
              <div class="field"><label for="lg-cat">Nhóm</label><select id="lg-cat" name="branch">
                <option value="skill">Kỹ năng mới</option>
                <option value="achievement">Thành tựu</option>
                <option value="lesson">Bài học kinh nghiệm</option>
                <option value="mindset">Tư duy &amp; Sức khỏe</option>
              </select></div>
            </div>
            <div class="field"><label for="lg-title">Tiêu đề</label><input id="lg-title" name="title" required maxlength="160" placeholder="VD: Hoàn thành dự án mới"></div>
            <div class="field"><label for="lg-body">Ghi chú thay đổi</label><textarea id="lg-body" name="body" rows="4" required maxlength="4000" placeholder="+ Kỹ năng đạt được\n- Thói quen đã sửa"></textarea></div>
            <button type="submit" class="btn primary full-width">${icon('plus')}Lưu cột mốc (+80 XP)</button>
          </form>
        </section>

        <section class="panel">
          <div class="panel-head"><h3>Lịch sử cột mốc</h3></div>
          ${commits.length ? `<div class="os-commit-list">${commits.map(c => {
            let meta = { version: 'v1.0', branch: 'skill', changelog: c.body };
            try { meta = JSON.parse(c.body); } catch {}
            return `<article class="os-commit-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div><span class="tag purple">${esc(meta.version || 'v1.0')}</span> <span class="tag">${esc(c.tags || meta.branch || 'main')}</span></div>
                <div style="display:flex;align-items:center;gap:6px"><small class="muted">${date(c.createdAt)}</small><button type="button" class="icon-btn" data-action="os-del-record" data-id="${esc(c.id)}" aria-label="Xóa commit">${icon('trash')}</button></div>
              </div>
              <h4 style="margin:8px 0 4px">${esc(c.title)}</h4>
              <p class="small-text muted" style="white-space:pre-wrap;margin:0">${esc(meta.changelog || c.body)}</p>
            </article>`;
          }).join('')}</div>` : `<div class="empty">${icon('spark')}<h3>Chưa có cột mốc</h3><p>Ghi lại bước tiến đầu tiên của bạn.</p></div>`}
        </section>
      </div>
    ` : tab === 'simulator' ? `
      <div class="grid-two" style="margin-top:18px">
        <section class="panel">
          <h3>Thông số dự phóng (1 – 10 năm)</h3>
          <div class="two-fields">
            <div class="field"><label for="sim-init">Vốn ban đầu (VNĐ)</label><input id="sim-init" type="number" step="5000000" min="0" value="${osState.simInitial}"></div>
            <div class="field"><label for="sim-month">Tích lũy mỗi tháng (VNĐ)</label><input id="sim-month" type="number" step="1000000" min="0" value="${osState.simMonthly}"></div>
          </div>
          <div class="two-fields">
            <div class="field"><label for="sim-rate">Lợi suất kỳ vọng (%/năm)</label><input id="sim-rate" type="number" step="0.5" min="0" max="40" value="${osState.simRate}"></div>
            <div class="field"><label for="sim-hours">Giờ rèn nghề / ngày</label><input id="sim-hours" type="number" step="0.5" min="0.5" max="14" value="${osState.simStudyHours}"></div>
          </div>
          <div class="notice" id="sim-summary-box" style="margin-top:10px">
            Sau <b>10 năm</b>: ước đạt <b style="color:var(--green)">${money(yr10.netWorthA)}</b> (+<b>${money(yr10.netWorthA - yr10.netWorthB)}</b> so với mức cơ bản) và <b>${yr10.masteryHours.toLocaleString('vi-VN')} giờ</b> rèn luyện.
          </div>
        </section>

        <section class="panel" id="sim-chart-panel">
          <div class="panel-head"><h3>Biểu đồ tăng trưởng</h3><span class="tag green">Xanh: Kỷ luật · Xám: Cơ bản</span></div>
          ${renderFutureSvgChart(simRows)}
          <div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Mốc</th><th>Kỷ luật</th><th>Cơ bản</th><th>Giờ tích lũy</th></tr></thead><tbody>
            ${simRows.map(m => `<tr><td><b>${m.years} năm</b></td><td style="color:var(--green);font-weight:700">${money(m.netWorthA)}</td><td class="muted">${money(m.netWorthB)}</td><td><span class="tag purple">${m.masteryHours.toLocaleString('vi-VN')} giờ</span></td></tr>`).join('')}
          </tbody></table></div>
        </section>
      </div>
    ` : tab === 'capsule' ? `
      <div class="grid-two" style="margin-top:18px">
        <section class="panel">
          <h3>Viết thư gửi tương lai</h3>
          <form id="os-capsule-form">
            <div class="two-fields">
              <div class="field"><label for="cap-title">Tiêu đề</label><input id="cap-title" name="title" required maxlength="160" placeholder="VD: Gửi tôi năm 2028"></div>
              <div class="field"><label for="cap-date">Ngày mở khóa</label><input id="cap-date" name="unlockDate" type="date" required value="${nextMonthIso}"></div>
            </div>
            <div class="field"><label for="cap-body">Nội dung</label><textarea id="cap-body" name="body" rows="5" required maxlength="10000" placeholder="Điều bạn muốn nhắn gửi cho bản thân trong tương lai..."></textarea></div>
            <button type="submit" class="btn primary full-width">${icon('lock')}Niêm phong thư</button>
          </form>
        </section>

        <section class="panel">
          <div class="panel-head"><h3>Đã niêm phong (${capsules.length})</h3></div>
          ${capsules.length ? `<div class="os-commit-list">${capsules.map(c => {
            const unlockAt = c.date ? new Date(c.date) : new Date(c.createdAt);
            const unlocked = Date.now() >= unlockAt.getTime();
            const daysLeft = Math.max(1, Math.ceil((unlockAt.getTime() - Date.now()) / 86400000));
            return `<article class="os-commit-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="tag ${unlocked ? 'green' : 'orange'}">${unlocked ? 'Đã mở khóa' : `Còn ${daysLeft} ngày`}</span>
                <button type="button" class="icon-btn" data-action="os-del-record" data-id="${esc(c.id)}" aria-label="Xóa thư">${icon('trash')}</button>
              </div>
              <h4 style="margin:8px 0 4px">${esc(c.title)}</h4>
              <small class="muted">Ngày mở: ${date(unlockAt)} · Tạo ${date(c.createdAt)}</small>
              ${unlocked
                ? `<div class="notice" style="margin-top:10px;white-space:pre-wrap">${esc(c.body)}</div>`
                : `<p class="small-text muted" style="margin:8px 0 0"><i>Đang khóa đến ngày ${date(unlockAt)}.</i></p>`}
            </article>`;
          }).join('')}</div>` : `<div class="empty">${icon('clock')}<h3>Chưa có thư tương lai</h3><p>Nội dung sẽ được khóa cho đến đúng ngày bạn chọn.</p></div>`}
        </section>
      </div>
    ` : `
      <div class="grid-two" style="margin-top:18px">
        <section class="panel">
          <h3>Chỉ số ngày &amp; Quyết định</h3>
          <form id="os-mood-form" style="margin-bottom:20px;padding-bottom:18px;border-bottom:1px solid var(--line)">
            <div class="three-fields" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
              <div class="field"><label for="md-score">Tinh thần (1–5)</label><select id="md-score" name="mood"><option value="5">5 · Rất tốt</option><option value="4" selected>4 · Tốt</option><option value="3">3 · Ổn định</option><option value="2">2 · Hơi mệt</option><option value="1">1 · Quá tải</option></select></div>
              <div class="field"><label for="md-sleep">Giấc ngủ (giờ)</label><input id="md-sleep" name="sleep" type="number" step="0.5" min="2" max="14" value="7.5"></div>
              <div class="field"><label for="md-prod">Hiệu suất (1–10)</label><input id="md-prod" name="prod" type="number" min="1" max="10" value="8"></div>
            </div>
            <div class="field"><label for="md-note">Ghi chú ngắn</label><input id="md-note" name="note" maxlength="200" placeholder="VD: Làm việc tập trung buổi sáng"></div>
            <button type="submit" class="btn primary small">+ Lưu chỉ số</button>
          </form>

          <h4>Nhật ký quyết định</h4>
          <form id="os-decision-form">
            <div class="field"><label for="dc-title">Quyết định</label><input id="dc-title" name="title" required maxlength="160" placeholder="VD: Chọn .NET 10 + SQLite WAL"></div>
            <div class="field"><label for="dc-body">Lý do &amp; Kết quả kỳ vọng</label><textarea id="dc-body" name="body" rows="3" required maxlength="2000" placeholder="Lý do chọn và mục tiêu kiểm chứng..."></textarea></div>
            <button type="submit" class="btn outline small">+ Lưu quyết định</button>
          </form>
        </section>

        <section class="panel">
          <div class="panel-head"><h3>Thống kê</h3></div>
          <div class="notice" style="margin-bottom:14px">
            <b>Tương quan Giấc ngủ ↔ Hiệu suất:</b> ${sleepProdCorr === null ? 'Cần ít nhất 2 bản ghi để tính.' : `<b>r = ${sleepProdCorr}</b> (${sleepProdCorr >= 0.4 ? 'Ngủ đủ giấc đang giúp tăng hiệu suất.' : sleepProdCorr <= -0.3 ? 'Chú ý nghỉ ngơi hợp lý.' : 'Ổn định.'})`}
          </div>
          ${parsedMoods.slice(0, 5).map(m => `<div class="list-row"><div><b>Tinh thần ${m.mood}/5 · Ngủ ${m.sleep}h · Hiệu suất ${m.prod}/10</b><small>${esc(m.note || '')} · ${date(m.createdAt)}</small></div><button type="button" class="icon-btn" data-action="os-del-record" data-id="${esc(m.id)}">×</button></div>`).join('')}
          ${decisions.length ? `<h4 style="margin:16px 0 8px">Quyết định đã lưu (${decisions.length})</h4>${decisions.slice(0, 4).map(d => `<div class="list-row"><div><b>${esc(d.title)}</b><small>${esc(d.body.slice(0, 110))}</small></div><button type="button" class="icon-btn" data-action="os-del-record" data-id="${esc(d.id)}">×</button></div>`).join('')}` : ''}
        </section>
      </div>
    `}
  </div>`;
}

// ============================================================================
// 2. DIGITAL BRAIN (KNOWLEDGE GRAPH) + SECRET VAULT (AES-256-GCM) + AUTOMATION
// ============================================================================
function buildKnowledgeGraph(records) {
  const allowed = ['note', 'bookmark', 'flashdeck', 'whiteboard', 'snippet', 'lifegit', 'decision', 'task'];
  const rawNodes = records.filter(r => allowed.includes(r.kind)).slice(0, 38);
  const colors = {
    note: '#38bdf8',
    bookmark: '#fbbf24',
    flashdeck: '#a855f7',
    whiteboard: '#34d399',
    snippet: '#6ee7ff',
    lifegit: '#f472b6',
    decision: '#fb923c',
    task: '#94a3b8'
  };
  const nodes = rawNodes.map((r, idx) => {
    const angle = (idx / Math.max(1, rawNodes.length)) * Math.PI * 2;
    const radius = 95 + (idx % 3) * 58;
    const tokens = new Set(
      ((r.tags || '') + ' ' + (r.title || ''))
        .toLowerCase()
        .split(/[\s,;#/|.]+/)
        .filter(w => w.length >= 3)
    );
    return {
      id: r.id,
      title: r.title || 'Mục tri thức',
      kind: r.kind,
      tags: r.tags || '',
      summary: (r.body || '').slice(0, 220),
      color: colors[r.kind] || '#38bdf8',
      tokens,
      x: 420 + Math.cos(angle) * radius,
      y: 230 + Math.sin(angle) * radius * 0.78,
      vx: 0,
      vy: 0
    };
  });

  const edges = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      let shared = 0;
      for (const tk of nodes[i].tokens) {
        if (nodes[j].tokens.has(tk)) { shared++; break; }
      }
      if (shared > 0 || (nodes[i].kind === nodes[j].kind && (j - i) <= 2)) {
        edges.push([i, j, shared > 0]);
      }
    }
  }
  return { nodes, edges };
}

function mountBrainGraphCanvas() {
  const canvas = document.querySelector('#brain-graph-canvas');
  if (!canvas || !canvas.getContext || canvas.dataset.bound === '1') return;
  canvas.dataset.bound = '1';
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null;
  const { nodes, edges } = buildKnowledgeGraph(state.data?.records || []);

  let dragNode = null;
  let simSteps = 80;

  function stepPhysics() {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x, dy = nodes[j].y - nodes[i].y;
        const d2 = Math.max(120, dx * dx + dy * dy);
        const f = 900 / d2;
        nodes[i].vx -= dx * f * 0.05; nodes[i].vy -= dy * f * 0.05;
        nodes[j].vx += dx * f * 0.05; nodes[j].vy += dy * f * 0.05;
      }
    }
    for (const [a, b] of edges) {
      const dx = nodes[b].x - nodes[a].x, dy = nodes[b].y - nodes[a].y;
      nodes[a].vx += dx * 0.004; nodes[a].vy += dy * 0.004;
      nodes[b].vx -= dx * 0.004; nodes[b].vy -= dy * 0.004;
    }
    for (const n of nodes) {
      if (n === dragNode) continue;
      n.vx += (canvas.width / 2 - n.x) * 0.0025;
      n.vy += (canvas.height / 2 - n.y) * 0.0025;
      n.x = Math.max(48, Math.min(canvas.width - 48, n.x + n.vx));
      n.y = Math.max(36, Math.min(canvas.height - 36, n.y + n.vy));
      n.vx *= 0.82; n.vy *= 0.82;
    }
  }

  function paint() {
    const isLight = typeof document !== 'undefined' && document.body && !document.body.classList.contains('dark');
    ctx.fillStyle = isLight ? '#f8fafc' : '#070c1f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle spatial dot matrix
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.07)' : 'rgba(148,163,184,0.12)';
    for (let gx = 28; gx < canvas.width; gx += 34) {
      for (let gy = 24; gy < canvas.height; gy += 34) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    if (!nodes.length) {
      const cx = canvas.width / 2, cy = canvas.height / 2 - 10;
      ctx.strokeStyle = isLight ? 'rgba(14,165,233,0.22)' : 'rgba(110,231,255,0.22)';
      ctx.lineWidth = 1.2;
      for (const r of [46, 86]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = isLight ? 'rgba(14,165,233,0.16)' : 'rgba(56,189,248,0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isLight ? '#0f172a' : '#f1f5f9';
      ctx.font = '700 13.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Tú Space Core', cx, cy + 38);
      ctx.fillStyle = isLight ? '#64748b' : '#94a3b8';
      ctx.font = '500 13px system-ui, sans-serif';
      ctx.fillText('Thêm ghi chú, công việc hoặc liên kết để mở rộng sơ đồ.', cx, cy + 62);
      return;
    }
    for (const [a, b, strong] of edges) {
      ctx.strokeStyle = strong
        ? (isLight ? 'rgba(2,132,199,0.45)' : 'rgba(110,231,255,0.44)')
        : (isLight ? 'rgba(100,116,139,0.22)' : 'rgba(148,163,184,0.18)');
      ctx.lineWidth = strong ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(nodes[a].x, nodes[a].y);
      ctx.lineTo(nodes[b].x, nodes[b].y);
      ctx.stroke();
    }
    for (const n of nodes) {
      const selected = n.id === osState.selectedNodeId;
      ctx.fillStyle = n.color + '33';
      ctx.beginPath();
      ctx.arc(n.x, n.y, selected ? 18 : 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.x, n.y, selected ? 8.5 : 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isLight ? '#0f172a' : '#e2e8f0';
      ctx.font = selected ? '700 12.5px system-ui, sans-serif' : '500 11.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.title.slice(0, 24), n.x, n.y + 23);
    }
  }

  function tick() {
    if (!document.body.contains(canvas)) return;
    if (simSteps > 0 || dragNode) {
      stepPhysics();
      paint();
      if (simSteps > 0) simSteps--;
      if (raf) raf(tick);
    }
  }
  paint();
  if (raf) raf(tick);

  const getCoords = e => {
    const r = canvas.getBoundingClientRect();
    return [
      (e.clientX - r.left) * (canvas.width / Math.max(1, r.width)),
      (e.clientY - r.top) * (canvas.height / Math.max(1, r.height))
    ];
  };
  canvas.addEventListener('pointerdown', e => {
    const [mx, my] = getCoords(e);
    const hit = nodes.find(n => Math.hypot(n.x - mx, n.y - my) < 20);
    if (hit) {
      dragNode = hit;
      osState.selectedNodeId = hit.id;
      const info = document.querySelector('#brain-node-inspector');
      if (info) info.innerHTML = `<span class="tag purple">${esc(hit.kind.toUpperCase())}</span><h4 style="margin:6px 0 4px">${esc(hit.title)}</h4><p class="small-text muted" style="margin:0">${esc(hit.summary.startsWith('{') ? 'Dữ liệu cấu trúc liên kết trong không gian Tú Space' : hit.summary)}</p>`;
      simSteps = 20;
      if (raf) raf(tick);
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragNode) return;
    const [mx, my] = getCoords(e);
    dragNode.x = mx; dragNode.y = my;
    paint();
  });
  canvas.addEventListener('pointerup', () => { dragNode = null; });
  canvas.addEventListener('pointercancel', () => { dragNode = null; });
  canvas.addEventListener('pointerleave', () => { dragNode = null; });
}

export function digitalBrainView() {
  const records = state.data?.records || [];
  const tab = osState.brainTab;
  const vaultItems = records.filter(r => r.kind === 'vault').sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  const autoRules = records.filter(r => r.kind === 'automation');
  const { nodes, edges } = buildKnowledgeGraph(records);

  if (typeof window !== 'undefined' && tab === 'graph') {
    setTimeout(() => { if (state.route === 'brain' && osState.brainTab === 'graph') mountBrainGraphCanvas(); }, 25);
  }

  return `<div class="page-content">
    <div class="page-heading">
      <div>
        <h1>Bộ não số</h1>
        <p>Sơ đồ liên kết, két mật AES-256 và báo cáo tuần.</p>
      </div>
      <div class="filter-pills">
        <button type="button" class="timer-preset ${tab === 'graph' ? 'active' : ''}" data-action="os-brain-tab" data-tab="graph">Sơ đồ (${nodes.length})</button>
        <button type="button" class="timer-preset ${tab === 'vault' ? 'active' : ''}" data-action="os-brain-tab" data-tab="vault">Két AES-256 (${vaultItems.length})</button>
        <button type="button" class="timer-preset ${tab === 'automation' ? 'active' : ''}" data-action="os-brain-tab" data-tab="automation">Báo cáo</button>
      </div>
    </div>

    ${tab === 'graph' ? `
      <section class="panel">
        <div class="panel-head">
          <h3>Sơ đồ liên kết (${nodes.length} mục · ${edges.length} kết nối)</h3>
          <button type="button" class="btn primary small" data-action="os-brain-synthesize" ${osState.brainBusy ? 'disabled' : ''}>${icon('spark')}${osState.brainBusy ? 'Đang tổng hợp…' : 'Tổng hợp liên kết'}</button>
        </div>
        <div class="hub-wb-canvas-wrap">
          <canvas id="brain-graph-canvas" width="960" height="440"></canvas>
        </div>
        <div id="brain-node-inspector" class="notice" style="margin-top:12px">Nhấp hoặc kéo một nút trên sơ đồ để xem chi tiết. Gắn chung <code>#tag</code> để liên kết các mục.</div>
        ${osState.brainAiResult ? `<div class="panel" style="margin-top:14px">${renderRichText(osState.brainAiResult)}</div>` : ''}
      </section>
    ` : tab === 'vault' ? `
      <section class="panel" style="margin-bottom:18px">
        <div class="panel-head">
          <div>
            <span class="tag green">PBKDF2 120K + AES-256-GCM</span>
            <h3 style="margin:6px 0 4px">Khóa phiên két mật</h3>
            <p class="small-text muted" style="margin:0">Mã hóa trực tiếp trên trình duyệt; máy chủ không lưu mật khẩu két.</p>
          </div>
          ${osState.vaultKeyPhrase ? `<button type="button" class="btn danger small" data-action="os-vault-lock">${icon('lock')}Khóa két</button>` : ''}
        </div>
        <form id="os-vault-unlock-form" class="hub-inline-form" style="margin-top:12px">
          <input id="vault-master-pass" name="passphrase" type="password" required minlength="4" maxlength="120" value="" autocomplete="off" placeholder="${osState.vaultKeyPhrase ? 'Phiên két đang mở — nhập mật khẩu khác nếu muốn đổi...' : 'Nhập mật khẩu két...'}">
          <button type="submit" class="btn primary small">${icon('lock')}${osState.vaultKeyPhrase ? 'Giải mã lại' : 'Mở khóa két'}</button>
        </form>
      </section>

      <div class="grid-two">
        <section class="panel">
          <h3>Thêm mục mã hóa</h3>
          <form id="os-vault-add-form">
            <div class="two-fields">
              <div class="field"><label for="v-title">Tiêu đề</label><input id="v-title" name="title" required maxlength="140" placeholder="VD: Nhật ký riêng / Mã dự phòng"></div>
              <div class="field"><label for="v-cat">Loại</label><select id="v-cat" name="category"><option value="diary">Nhật ký cá nhân</option><option value="secret">Khóa / Mật khẩu</option><option value="doc">Ghi chú quan trọng</option></select></div>
            </div>
            <div class="field"><label for="v-secret">Nội dung (mã hóa AES-256-GCM)</label><textarea id="v-secret" name="secretContent" rows="5" required maxlength="20000" placeholder="Nhập nội dung cần bảo mật..."></textarea></div>
            <button type="submit" class="btn primary full-width" ${!osState.vaultKeyPhrase ? 'disabled' : ''}>${icon('lock')}${osState.vaultKeyPhrase ? 'Mã hóa &amp; Lưu' : 'Mở khóa két ở trên trước'}</button>
          </form>
        </section>

        <section class="panel">
          <div class="panel-head"><h3>Đã lưu trong két (${vaultItems.length})</h3></div>
          ${vaultItems.length ? `<div class="os-commit-list">${vaultItems.map(v => {
            const plain = osState.vaultUnlockedMap[v.id];
            return `<article class="os-commit-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="tag ${plain ? 'green' : 'purple'}">${plain ? 'Đã mở khóa' : 'Đang mã hóa'}</span>
                <div style="display:flex;gap:6px">
                  ${plain ? `<button type="button" class="btn outline small" data-action="hub-copy-raw" data-raw="${esc(plain.content)}">${icon('copy')}Copy</button>` : ''}
                  <button type="button" class="icon-btn" data-action="os-del-record" data-id="${esc(v.id)}" aria-label="Xóa ngăn két">${icon('trash')}</button>
                </div>
              </div>
              <h4 style="margin:8px 0 4px">${esc(v.title)}</h4>
              ${plain
                ? `<pre class="rich-code" style="margin:6px 0 0;white-space:pre-wrap"><code>${esc(plain.content)}</code></pre>`
                : `<p class="small-text muted" style="margin:4px 0 0;font-family:monospace;word-break:break-all">${esc((v.body || '').slice(0, 96))}…</p>`}
            </article>`;
          }).join('')}</div>` : `<div class="empty">${icon('lock')}<h3>Két đang trống</h3><p>Nhập mật khẩu két phía trên để bắt đầu lưu trữ.</p></div>`}
        </section>
      </div>
    ` : `
      <div class="grid-two">
        <section class="panel">
          <h3>Quy tắc nhắc tự động</h3>
          <form id="os-auto-rule-form" class="hub-inline-form" style="margin-bottom:14px">
            <select name="trigger">
              <option value="Mỗi sáng 08:00">Mỗi sáng 08:00</option>
              <option value="Chủ nhật hàng tuần">Chủ nhật hàng tuần</option>
              <option value="Khi thêm học liệu">Khi thêm học liệu</option>
              <option value="Khi ghi khoản chi lớn">Khi ghi khoản chi lớn</option>
            </select>
            <input name="actionDesc" required maxlength="140" placeholder="Hành động (VD: Nhắc ôn tập)">
            <button type="submit" class="btn primary small">+ Thêm</button>
          </form>
          ${autoRules.length ? autoRules.map(r => `<div class="list-row"><div><span class="tag green">Bật</span> <b>${esc(r.title)}</b><small>${esc(r.body)}</small></div><button type="button" class="icon-btn" data-action="os-del-record" data-id="${esc(r.id)}">×</button></div>`).join('') : '<p class="small-text muted">Chưa có quy tắc nào.</p>'}
        </section>

        <section class="panel">
          <div class="panel-head">
            <h3>Báo cáo tuần</h3>
            <button type="button" class="btn primary small" data-action="os-run-weekly-digest">${icon('bolt')}Tổng hợp tuần</button>
          </div>
          ${osState.weeklyDigestMd ? `
            <div style="margin-top:12px;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--bg)">${renderRichText(osState.weeklyDigestMd)}</div>
            <div style="margin-top:10px;display:flex;gap:8px">
              <button type="button" class="btn outline small" data-action="os-save-digest-note">${icon('note')}Lưu ghi chú</button>
              <button type="button" class="btn outline small" data-action="hub-copy-raw" data-raw="${esc(osState.weeklyDigestMd)}">${icon('copy')}Sao chép</button>
            </div>
          ` : `<div class="empty">${icon('chart')}<h3>Chưa tạo báo cáo</h3><p>Tổng hợp nhanh công việc, thu chi và thói quen 7 ngày qua.</p></div>`}
        </section>
      </div>
    `}
  </div>`;
}

// ============================================================================
// INTERACTION LISTENERS FOR PERSONAL OS (#lifeos & #brain)
// ============================================================================
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const a = btn.dataset.action;
    const id = btn.dataset.id;

    try {
      if (a === 'os-life-tab') { osState.lifeTab = btn.dataset.tab; ui?.render(); return; }
      if (a === 'os-brain-tab') { osState.brainTab = btn.dataset.tab; ui?.render(); return; }
      if (a === 'os-del-record') {
        await mutate('records/' + id, 'DELETE');
        delete osState.vaultUnlockedMap[id];
        ui?.render();
        toast('Đã xóa mục khỏi không gian.');
        return;
      }
      if (a === 'os-vault-lock') {
        osState.vaultKeyPhrase = '';
        osState.vaultUnlockedMap = {};
        ui?.render();
        toast('Đã khóa Két sắt và xóa dữ liệu giải mã khỏi bộ nhớ RAM!');
        return;
      }
      if (a === 'os-brain-synthesize') {
        const records = state.data?.records || [];
        const summaryLines = records.slice(0, 25).map(r => `- [${r.kind}] ${r.title} (${r.tags || 'không nhãn'})`).join('\n') || 'Người dùng mới khởi tạo Bộ Não Số Tú Space.';
        osState.brainBusy = true;
        ui?.render();
        try {
          const res = await api('ailab/generate', 'POST', { mode: 'brain', content: summaryLines });
          osState.brainAiResult = res.result;
        } finally {
          osState.brainBusy = false;
          ui?.render();
        }
        return;
      }
      if (a === 'os-run-weekly-digest') {
        const records = state.data?.records || [];
        const weekAgo = Date.now() - 7 * 86400000;
        const recentTasks = records.filter(r => r.kind === 'task' && r.status === 'done' && new Date(r.updatedAt) >= weekAgo).length;
        const openTasks = records.filter(r => r.kind === 'task' && r.status !== 'done').length;
        const finWeek = records.filter(r => r.kind === 'finance' && new Date(r.date || r.createdAt) >= weekAgo);
        const inc = finWeek.filter(f => f.status === 'income').reduce((s, x) => s + (x.amount || 0), 0);
        const exp = finWeek.filter(f => f.status === 'expense').reduce((s, x) => s + (x.amount || 0), 0);
        const rpg = computeLifeRpg(records);
        osState.weeklyDigestMd = `### 📋 Báo Cáo Tổng Kết Tuần Tự Động (${date(new Date())})\n\n` +
          `- **Cấp độ Personal OS:** Cấp **${rpg.level}** (${rpg.xp} XP) — *${rpg.title}*\n` +
          `- **Hiệu suất Công việc:** Đã hoàn thành **${recentTasks}** việc trong 7 ngày qua · Còn **${openTasks}** việc đang mở.\n` +
          `- **Dòng tiền 7 ngày:** Thu **+${money(inc)}** · Chi **-${money(exp)}** · Chênh lệch **${money(inc - exp)}**.\n` +
          `- **Tích lũy Tri thức:** **${rpg.counts.decks}** bộ thẻ AI Lab · **${rpg.counts.commits}** phiên bản Life Git · **${rpg.counts.habitChecks}** lượt duy trì thói quen.\n` +
          `- **Đề xuất trọng tâm tuần tới:** Tập trung dứt điểm 3 công việc ưu tiên cao nhất vào khung 08:00–10:30 sáng mỗi ngày.`;
        ui?.render();
        toast('Đã tổng hợp xong Báo cáo Tuần thông minh!');
        return;
      }
      if (a === 'os-save-digest-note' && osState.weeklyDigestMd) {
        await mutate('records', 'POST', { kind: 'note', title: 'Báo cáo tổng kết tuần ' + dayKey(), body: osState.weeklyDigestMd, status: 'todo', tags: 'WeeklyDigest' });
        toast('Đã lưu Báo cáo Tuần vào Ghi chú!');
        return;
      }
    } catch (err) {
      toast(err.message || 'Chưa thực hiện được thao tác.', true);
    }
  });

  function updateSimDomInPlace() {
    const simRows = simulateFuture(osState.simInitial, osState.simMonthly, osState.simRate, osState.simStudyHours);
    const yr10 = simRows.at(-1);
    const sumBox = document.querySelector('#sim-summary-box');
    if (sumBox) {
      sumBox.innerHTML = `Sau <b>10 năm</b>: ước đạt <b style="color:var(--green)">${money(yr10.netWorthA)}</b> (+<b>${money(yr10.netWorthA - yr10.netWorthB)}</b> so với mức cơ bản) và <b>${yr10.masteryHours.toLocaleString('vi-VN')} giờ</b> rèn luyện.`;
    }
    const panel = document.querySelector('#sim-chart-panel');
    if (panel) {
      panel.innerHTML = `<div class="panel-head"><h3>Biểu đồ tăng trưởng</h3><span class="tag green">Xanh: Kỷ luật · Xám: Cơ bản</span></div>${renderFutureSvgChart(simRows)}<div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Mốc</th><th>Kỷ luật</th><th>Cơ bản</th><th>Giờ tích lũy</th></tr></thead><tbody>${simRows.map(m => `<tr><td><b>${m.years} năm</b></td><td style="color:var(--green);font-weight:700">${money(m.netWorthA)}</td><td class="muted">${money(m.netWorthB)}</td><td><span class="tag purple">${m.masteryHours.toLocaleString('vi-VN')} giờ</span></td></tr>`).join('')}</tbody></table></div>`;
    }
  }

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'sim-init') { osState.simInitial = Number(t.value) || 0; updateSimDomInPlace(); }
    if (t.id === 'sim-month') { osState.simMonthly = Number(t.value) || 0; updateSimDomInPlace(); }
    if (t.id === 'sim-rate') { osState.simRate = Number(t.value) || 0; updateSimDomInPlace(); }
    if (t.id === 'sim-hours') { osState.simStudyHours = Number(t.value) || 0.5; updateSimDomInPlace(); }
  });

  document.addEventListener('submit', async e => {
    const f = e.target;
    try {
      if (f.id === 'os-lifegit-form') {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(f));
        await mutate('records', 'POST', {
          kind: 'lifegit',
          title: fd.title,
          body: JSON.stringify({ version: fd.version, branch: fd.branch, changelog: fd.body }),
          status: 'done',
          tags: fd.branch
        });
        f.reset();
        state.skipDraftRestore = true;
        ui?.render();
        toast(`Đã lưu cột mốc ${fd.version} (+80 XP)!`);
        return;
      }

      if (f.id === 'os-capsule-form') {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(f));
        await mutate('records', 'POST', {
          kind: 'capsule',
          title: fd.title,
          body: fd.body,
          status: 'sealed',
          date: new Date(fd.unlockDate + 'T00:00:00').toISOString(),
          tags: 'TimeCapsule'
        });
        f.reset();
        state.skipDraftRestore = true;
        ui?.render();
        toast('Đã niêm phong thư gửi tương lai!');
        return;
      }

      if (f.id === 'os-mood-form') {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(f));
        await mutate('records', 'POST', {
          kind: 'mood',
          title: `Chỉ số ngày ${dayKey()}`,
          body: JSON.stringify({ mood: Number(fd.mood), sleep: Number(fd.sleep), prod: Number(fd.prod), note: fd.note || '' }),
          status: 'done',
          tags: 'Mood'
        });
        f.reset();
        state.skipDraftRestore = true;
        ui?.render();
        toast('Đã lưu chỉ số hôm nay!');
        return;
      }

      if (f.id === 'os-decision-form') {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(f));
        await mutate('records', 'POST', {
          kind: 'decision',
          title: fd.title,
          body: fd.body,
          status: 'active',
          tags: 'Decision'
        });
        f.reset();
        state.skipDraftRestore = true;
        ui?.render();
        toast('Đã lưu vào Nhật ký quyết định!');
        return;
      }

      if (f.id === 'os-vault-unlock-form') {
        e.preventDefault();
        const phrase = String(new FormData(f).get('passphrase') || '');
        osState.vaultKeyPhrase = phrase;
        osState.vaultUnlockedMap = {};
        const vaultItems = (state.data?.records || []).filter(r => r.kind === 'vault');
        let unlockedCount = 0;
        for (const item of vaultItems) {
          try {
            osState.vaultUnlockedMap[item.id] = await decryptVaultPayload(phrase, item.body);
            unlockedCount++;
          } catch {}
        }
        ui?.render();
        toast(vaultItems.length === 0
          ? 'Đã mở khóa phiên Két sắt AES-256!'
          : unlockedCount > 0
          ? `Đã giải mã ${unlockedCount}/${vaultItems.length} mục!`
          : 'Mật khẩu chưa khớp với các mục cũ.', vaultItems.length > 0 && unlockedCount === 0);
        return;
      }

      if (f.id === 'os-vault-add-form') {
        e.preventDefault();
        if (!osState.vaultKeyPhrase) throw new Error('Hãy nhập mật khẩu mở khóa Két sắt trước.');
        const fd = Object.fromEntries(new FormData(f));
        const cipherText = await encryptVaultPayload(osState.vaultKeyPhrase, {
          content: fd.secretContent,
          category: fd.category
        });
        const saved = await mutate('records', 'POST', {
          kind: 'vault',
          title: fd.title,
          body: cipherText,
          status: 'locked',
          tags: fd.category
        });
        osState.vaultUnlockedMap[saved.id] = { content: fd.secretContent, category: fd.category };
        f.reset();
        state.skipDraftRestore = true;
        ui?.render();
        toast('Đã mã hóa AES-256-GCM và lưu vào két!');
        return;
      }

      if (f.id === 'os-auto-rule-form') {
        e.preventDefault();
        const fd = Object.fromEntries(new FormData(f));
        await mutate('records', 'POST', {
          kind: 'automation',
          title: fd.trigger,
          body: fd.actionDesc,
          status: 'active',
          tags: 'Automation'
        });
        f.reset();
        state.skipDraftRestore = true;
        ui?.render();
        toast('Đã bật quy tắc mới!');
        return;
      }
    } catch (err) {
      toast(err.message || 'Chưa xử lý được yêu cầu.', true);
    }
  });
}
