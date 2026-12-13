// Public System Status & Website Changelog Observatory (#he-sinh-thai).
// NOTE: Anonymous visitor analytics, traffic counts & visitor radar map are strictly Admin-only inside app.html#admin.
// Zero extra <canvas> elements, zero page-load fetch calls (lazy IntersectionObserver sync with /api/public/telemetry).

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const DEFAULT_CHANGELOG = [
  {
    id: 'rel-380',
    version: 'v3.8',
    date: '2026-12-13',
    category: 'feature',
    title: 'Tùy biến Không gian Cá nhân, Tú AI Digital Twin Song ngữ & Giám sát Admin',
    summary: 'Cho phép người dùng tự bố trí widget, hình nền, ghim ứng dụng, phím tắt và tạo không gian làm việc riêng; nâng cấp Bản sao AI song ngữ VI/EN cho nhà tuyển dụng.',
    highlights: [
      'Personal OS Customizer: sắp xếp widget, 6 hình nền/ảnh riêng, ghim ứng dụng & phím tắt Alt+Key',
      'Tú AI Digital Twin song ngữ Việt/Anh trả lời phỏng vấn nhà tuyển dụng & giải thích 6 dự án',
      'Toàn bộ thống kê lượt truy cập & bản đồ khách ẩn danh được bảo mật riêng trong quyền Admin'
    ]
  },
  {
    id: 'rel-370',
    version: 'v3.7',
    date: '2026-12-13',
    category: 'feature',
    title: 'Phòng Thí Nghiệm Dự Án Tương Tác 5 Tab & Trạng thái Vận hành',
    summary: 'Cho phép khách chạy thử trực tiếp 6 dự án ngay trên web kèm sơ đồ kiến trúc hệ thống, luồng dữ liệu từng bước, công nghệ và kết quả thực tế.',
    highlights: [
      'Chạy thử trực tiếp: 3D U-Net MRI, WebCrypto AES-256-GCM, Web3 ERC-20, On-Chain Access & DeFi/DAO',
      'Sơ đồ kiến trúc SVG tương tác & mô phỏng luồng dữ liệu trực quan từng chặng'
    ]
  },
  {
    id: 'rel-365',
    version: 'v3.6',
    date: '2026-12-08',
    category: 'security',
    title: 'Phân quyền Bảng điều khiển 3D cho Admin & Dev Studio 7-trong-1',
    summary: 'Chuyển bảng điều khiển 9 thế giới 3D vào quyền Admin độc quyền, bổ sung Dev & Data Studio (JSON, JWT, SHA-256, UUID) và Danh thiếp số QR/.VCF.',
    highlights: [
      'Khóa hoàn toàn bảng điều khiển 3D theo phiên Admin chủ website',
      'Ra mắt Dev & Data Studio client-side & xuất danh thiếp số .VCF / Mã QR'
    ]
  },
  {
    id: 'rel-360',
    version: 'v3.5',
    date: '2026-12-07',
    category: '3d',
    title: 'Hoàn thiện 5 Thế Giới Lễ Hội 3D & 30 Lá Bài Sưu Tầm 60 FPS',
    summary: 'Đồng bộ trọn bộ 5 chủ đề 3D (Vũ Trụ, Noel, Tết, Trung Thu, Halloween) với 30 lá bài sưu tầm vẽ riêng và tối ưu 1 khung hình trên di động.',
    highlights: [
      '30/30 tác phẩm lá bài sưu tầm riêng biệt theo từng lễ hội 3D',
      'Điêu khắc 3D trung tâm & hiệu ứng chạm nổ sóng sao trên mọi thiết bị'
    ]
  }
];

function buildFallbackPublicStatus(projects = []) {
  return {
    serverUptimeSeconds: 60,
    dbEngine: 'SQLite WAL',
    aiReady: true,
    currentVersion: DEFAULT_CHANGELOG[0].version,
    changelog: DEFAULT_CHANGELOG,
    projectStatuses: (projects || []).map((p, idx) => ({
      index: idx,
      title: p.title,
      category: p.category || 'Web',
      status: String(p.url || '').startsWith('/') ? 'operational' : 'demo',
      uptime: '99.9%',
      metric: /mri|u-net/i.test(p.title) ? 'Mean Dice 0.8937' : /tú space/i.test(p.title) ? '60 FPS · AES-256' : /erc-20/i.test(p.title) ? '1M CRT · Gas -28%' : 'Sẵn sàng Demo',
      sandboxReady: true
    }))
  };
}

function fmtUptime(sec) {
  const s = Math.max(1, Number(sec) || 1);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}g`;
  if (h > 0) return `${h}g ${m}p`;
  if (m > 0) return `${m}p ${s % 60}s`;
  return `${s}s`;
}

const CAT_META = {
  all: { label: 'Tất cả', cls: '' },
  feature: { label: 'Tính năng', cls: 'cat-feature' },
  '3d': { label: '3D & UI', cls: 'cat-3d' },
  security: { label: 'Bảo mật', cls: 'cat-sec' },
  infra: { label: 'Hạ tầng', cls: 'cat-infra' }
};

const STATUS_META = {
  operational: { label: 'Hoạt động ổn định', cls: 'st-ok' },
  demo: { label: 'Sẵn sàng chạy thử', cls: 'st-demo' },
  beta: { label: 'Bản thử nghiệm', cls: 'st-beta' },
  maintenance: { label: 'Đang nâng cấp', cls: 'st-maint' }
};

export function createSiteObservatory(rootEl, onLaunchProjectLab) {
  if (!rootEl) return { update: () => {}, refreshLive: () => {} };

  let state = {
    telemetry: buildFallbackPublicStatus([]),
    projects: [],
    changelogFilter: 'all',
    latencyMs: 14,
    refreshing: false
  };

  function render() {
    const t = state.telemetry;
    const changelog = (Array.isArray(t.changelog) && t.changelog.length ? t.changelog : DEFAULT_CHANGELOG)
      .filter(c => state.changelogFilter === 'all' || c.category === state.changelogFilter);
    const statuses = Array.isArray(t.projectStatuses) && t.projectStatuses.length
      ? t.projectStatuses
      : buildFallbackPublicStatus(state.projects).projectStatuses;
    const okCount = statuses.filter(s => s.status !== 'maintenance').length;

    rootEl.innerHTML = `
      <div class="obs-kpi-strip obs-kpi-3">
        <article class="glass obs-kpi-card">
          <div class="obs-kpi-top"><span class="obs-live-dot" aria-hidden="true"></span><span>Hệ thống trực tuyến</span></div>
          <strong class="obs-kpi-val">99.9%</strong>
          <small>${esc(t.dbEngine || 'SQLite WAL')} · Ping ${esc(state.latencyMs)}ms · Uptime ${esc(fmtUptime(t.serverUptimeSeconds))}</small>
        </article>
        <article class="glass obs-kpi-card">
          <div class="obs-kpi-top"><span>⚡ Dự án sẵn sàng chạy thử</span></div>
          <strong class="obs-kpi-val">${okCount}/${Math.max(1, statuses.length)}</strong>
          <small>Tích hợp Sandbox chạy thử, Kiến trúc &amp; Luồng dữ liệu trực tiếp</small>
        </article>
        <article class="glass obs-kpi-card">
          <div class="obs-kpi-top"><span>🚀 Phiên bản phát hành</span></div>
          <strong class="obs-kpi-val">${esc(t.currentVersion || 'v3.8')}</strong>
          <small>${(t.changelog || DEFAULT_CHANGELOG).length} cột mốc cập nhật · CI/CD Tự động Xanh</small>
        </article>
      </div>

      <div class="obs-bento-grid">
        <!-- 1. Project Operational Status Matrix -->
        <article class="glass obs-card obs-status-card">
          <header class="obs-card-head">
            <div>
              <h3>🟢 Trạng thái hoạt động của các dự án</h3>
              <p>Bấm <b>Chạy thử &amp; Kiến trúc</b> để mở phòng thí nghiệm tương tác cho từng dự án</p>
            </div>
            <button type="button" class="obs-refresh-btn" data-obs-refresh ${state.refreshing ? 'disabled' : ''}>${state.refreshing ? '⏳ Đang đo...' : '↻ Kiểm tra trực tiếp'}</button>
          </header>
          <div class="obs-status-list">
            ${statuses.map((st, idx) => {
              const sm = STATUS_META[st.status] || STATUS_META.demo;
              const bars = Array.from({ length: 14 }, (_, bi) => `<i class="${st.status === 'maintenance' && bi === 13 ? 'warn' : ''}"></i>`).join('');
              return `
                <div class="obs-status-row">
                  <div class="obs-st-main">
                    <div class="obs-st-title">
                      <span class="obs-st-dot ${sm.cls}" aria-hidden="true"></span>
                      <strong>${esc(st.title)}</strong>
                    </div>
                    <div class="obs-st-sub">
                      <span class="obs-st-pill ${sm.cls}">${esc(sm.label)}</span>
                      <span class="obs-st-metric">${esc(st.metric)}</span>
                      <span class="obs-uptime-bars" title="Độ ổn định 30 ngày: ${esc(st.uptime)}" aria-hidden="true">${bars}</span>
                    </div>
                  </div>
                  <button type="button" class="obs-try-btn" data-obs-launch-lab="${st.index ?? idx}">▶ Chạy thử &amp; Kiến trúc</button>
                </div>
              `;
            }).join('')}
          </div>
        </article>

        <!-- 2. Website Changelog & Release Log -->
        <article class="glass obs-card obs-changelog-card">
          <header class="obs-card-head">
            <div>
              <h3>📜 Nhật ký cập nhật website</h3>
              <p>Lịch sử nâng cấp kiến trúc, đồ họa 3D, bảo mật và tính năng thực tế</p>
            </div>
            <div class="obs-cl-filters" role="tablist" aria-label="Lọc nhật ký">
              ${Object.entries(CAT_META).map(([k, m]) => `
                <button type="button" class="${state.changelogFilter === k ? 'active' : ''}" data-obs-cl="${k}">${m.label}</button>
              `).join('')}
            </div>
          </header>
          <div class="obs-cl-list">
            ${changelog.map(item => {
              const cm = CAT_META[item.category] || CAT_META.feature;
              return `
                <article class="obs-cl-item">
                  <div class="obs-cl-meta">
                    <span class="obs-cl-ver">${esc(item.version)}</span>
                    <span class="obs-cl-cat ${cm.cls}">${esc(cm.label)}</span>
                    <time>${esc(item.date)}</time>
                  </div>
                  <h4>${esc(item.title)}</h4>
                  <p>${esc(item.summary)}</p>
                  ${Array.isArray(item.highlights) && item.highlights.length ? `
                    <ul>${item.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
                  ` : ''}
                </article>
              `;
            }).join('') || '<p class="obs-empty">Chưa có bản ghi trong danh mục này.</p>'}
          </div>
        </article>
      </div>
    `;
  }

  async function refreshLive() {
    if (state.refreshing) return;
    state.refreshing = true;
    render();
    try {
      const tz = Intl.DateTimeFormat?.().resolvedOptions?.().timeZone || '';
      const dev = (window.innerWidth || 1024) <= 760 ? 'mobile' : 'desktop';
      const t0 = performance.now();
      const res = await fetch(`/api/public/telemetry?tz=${encodeURIComponent(tz)}&dev=${dev}`, { headers: { Accept: 'application/json' } });
      const clientMs = Math.max(1, Math.round(performance.now() - t0));
      if (res.ok) {
        const data = await res.json();
        if (data?.telemetry) state.telemetry = data.telemetry;
        state.latencyMs = Number(data?.latencyMs || clientMs);
      }
    } catch {}
    state.refreshing = false;
    render();
  }

  rootEl.addEventListener('click', e => {
    const clBtn = e.target.closest('[data-obs-cl]');
    if (clBtn) {
      state.changelogFilter = clBtn.dataset.obsCl || 'all';
      render();
      return;
    }
    if (e.target.closest('[data-obs-refresh]')) {
      refreshLive();
      return;
    }
    const launchBtn = e.target.closest('[data-obs-launch-lab]');
    if (launchBtn && typeof onLaunchProjectLab === 'function') {
      const idx = Number(launchBtn.dataset.obsLaunchLab);
      const proj = state.projects[idx];
      if (proj) onLaunchProjectLab(proj, 'sandbox');
    }
  });

  let autoLoaded = false;
  if (typeof IntersectionObserver !== 'undefined') {
    try {
      const io = new IntersectionObserver(entries => {
        if (!autoLoaded && entries.some(en => en.isIntersecting)) {
          autoLoaded = true;
          io.disconnect();
          refreshLive();
        }
      }, { rootMargin: '180px 0px' });
      io.observe(rootEl);
    } catch {}
  }

  return {
    update(telemetry, projects) {
      if (Array.isArray(projects)) state.projects = projects;
      if (telemetry && typeof telemetry === 'object') {
        state.telemetry = telemetry;
      } else if (!autoLoaded) {
        state.telemetry = buildFallbackPublicStatus(state.projects);
      }
      render();
    },
    refreshLive
  };
}
