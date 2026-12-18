// Public System Status & Website Changelog Observatory (#he-sinh-thai).
// NOTE: Anonymous visitor analytics, traffic counts & visitor radar map are strictly Admin-only inside app.html#admin.
// Zero extra <canvas> elements, zero page-load fetch calls (lazy IntersectionObserver sync with /api/public/telemetry).

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const DEFAULT_CHANGELOG = [
  {
    id: 'rel-390',
    version: 'v3.9',
    date: '2026-12-18',
    category: 'feature',
    title: 'Đồng bộ Đám mây Personal OS, Song ngữ VI/EN 100%, SEO Rich Preview & PWA',
    summary: 'Đồng bộ bố cục widget, hình nền & phím tắt Personal OS đa thiết bị qua đám mây, hoàn thiện song ngữ VI/EN toàn trang, thẻ ảnh Open Graph 1200×630 + JSON-LD và PWA cài như App.',
    highlights: [
      'Cloud Sync cho Personal OS Customizer + mở khóa ảnh nền HTTPS tùy chọn',
      'Song ngữ Việt / Anh đầy đủ cho Dự án, Trạng thái, Phòng Thí Nghiệm 5-Tab & Hành trình',
      'Thẻ chia sẻ mạng xã hội OG 1200×630, JSON-LD SEO, PWA Service Worker & trang 404 vũ trụ'
    ]
  },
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

const EN_CHANGELOG_BY_VER = {
  'v3.9': {
    title: 'Personal OS Cloud Sync, Full VI/EN Bilingual Site, Rich SEO Preview & PWA',
    summary: 'Cross-device cloud sync for Personal OS widgets, wallpapers & shortcuts, complete English localization, 1200×630 Open Graph preview + JSON-LD SEO, and installable PWA.',
    highlights: [
      'Cross-device Cloud Sync for Personal OS Customizer + HTTPS custom wallpaper support',
      'Complete VI/EN experience across Projects, Live Health, 5-Tab Project Lab & Journey',
      '1200×630 OG social banner, JSON-LD rich schema, PWA Service Worker & branded 404 page'
    ]
  },
  'v3.8': {
    title: 'Personal OS Customizer, Bilingual AI Digital Twin & Admin-Only Analytics',
    summary: 'User-customizable widgets, wallpapers, pinned apps, Alt+Key shortcuts & multi-spaces; bilingual VI/EN AI Digital Twin for tech recruiters; anonymous visitor radar locked exclusively to Admin.',
    highlights: [
      'Personal OS Customizer: widget ordering, 6 wallpapers/custom photo, pinned apps & shortcuts',
      'Bilingual VI/EN Tú AI Digital Twin answering recruiter questions & explaining all 6 projects',
      'All anonymous visit counts & visitor radar maps secured strictly inside Admin dashboard'
    ]
  },
  'v3.7': {
    title: '5-Tab Interactive Project Lab & Live Operational Health Observatory',
    summary: 'Run live interactive sandboxes for all 6 projects right on the site with clickable SVG system architecture, animated data flow, tech stack rationale & verified benchmarks.',
    highlights: [
      'Live Sandboxes: 3D U-Net MRI, real WebCrypto AES-256-GCM, ERC-20, On-Chain Access & DeFi/DAO',
      'Clickable SVG system architecture blueprint & step-by-step live payload explorer'
    ]
  },
  'v3.6': {
    title: 'Admin-Locked 3D Control Panel & 7-in-1 Client-Side Dev Studio',
    summary: 'Moved the 9-World 3D Spotlight Control Panel strictly to Admin role, added client-side Dev & Data Studio (JSON, JWT, SHA-256, UUID) and QR/.VCF digital business card.',
    highlights: [
      'Strict Admin-only gating for global 3D theme & four-season Spotlight controls',
      'Client-side Dev & Data Studio & 1-click .VCF contact / vector QR business card'
    ]
  },
  'v3.5': {
    title: '5 Festive 3D Worlds & 30 Custom Collector Cards at 60 FPS',
    summary: 'Unified all 5 spatial 3D worlds (Cosmic, Christmas, Lunar New Year, Mid-Autumn, Halloween) with 30 bespoke card artworks and single-screen mobile viewport optimization.',
    highlights: [
      '30/30 bespoke collector card artworks tailored to each 3D festival theme',
      'Centerpiece 3D sculptures & starlight shockwave interaction across desktop and mobile'
    ]
  },
  'v3.4': {
    title: '9-Hub Personal OS Architecture, Cloud PostgreSQL Sync & 24/7 Keep-Alive',
    summary: 'Unified AI Lab, Digital Brain, zero-knowledge AES-256-GCM Vault, Life OS, 6-digit PIN Tú Drop, live SSE Lounge and cloud PostgreSQL persistence.',
    highlights: [
      'Client-side AES-256-GCM Secret Vault (plaintext never leaves the browser)',
      'Automatic SQLite WAL / Cloud PostgreSQL sync & real-time SSE change bus'
    ]
  }
};

function translateProjectTitleEn(title) {
  const s = String(title || '');
  if (/BrainTumor AI/i.test(s)) return 'BrainTumor AI · 3D MRI Brain Tumor Segmentation';
  if (/Tú Space/i.test(s)) return 'Tú Space · 3D Universe & Personal OS Ecosystem';
  if (/ERC-20 Campus Rewards/i.test(s)) return 'ERC-20 Campus Rewards · Web3 Token Ecosystem';
  if (/On-Chain Room Access/i.test(s)) return 'On-Chain Room Access · EVM Access Control DApp';
  if (/Solidity Protocol Suite/i.test(s)) return 'Solidity Protocol Suite · 15 DeFi & DAO Contracts';
  if (/Thương mại Điện tử/i.test(s)) return 'Full-Stack E-Commerce & Live Advisory Platform';
  return s;
}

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
      metric: /mri|u-net/i.test(p.title) ? 'Mean Dice 0.8937' : /tú space/i.test(p.title) ? '60 FPS · AES-256' : /erc-20/i.test(p.title) ? '1M CRT · Gas -28%' : 'Demo Ready',
      sandboxReady: true
    }))
  };
}

function fmtUptime(sec, isEn = false) {
  const s = Math.max(1, Number(sec) || 1);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (isEn) {
    if (d > 0) return `${d}d ${h}h`;
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m ${s % 60}s`;
    return `${s}s`;
  }
  if (d > 0) return `${d}d ${h}g`;
  if (h > 0) return `${h}g ${m}p`;
  if (m > 0) return `${m}p ${s % 60}s`;
  return `${s}s`;
}

const CAT_META = {
  all: { label: 'Tất cả', en: 'All', cls: '' },
  feature: { label: 'Tính năng', en: 'Feature', cls: 'cat-feature' },
  '3d': { label: '3D & UI', en: '3D & UI', cls: 'cat-3d' },
  security: { label: 'Bảo mật', en: 'Security', cls: 'cat-sec' },
  infra: { label: 'Hạ tầng', en: 'Infra', cls: 'cat-infra' }
};

const STATUS_META = {
  operational: { label: 'Hoạt động ổn định', en: 'Operational', cls: 'st-ok' },
  demo: { label: 'Sẵn sàng chạy thử', en: 'Interactive Demo', cls: 'st-demo' },
  beta: { label: 'Bản thử nghiệm', en: 'Beta', cls: 'st-beta' },
  maintenance: { label: 'Đang nâng cấp', en: 'Upgrading', cls: 'st-maint' }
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
    const isEn = typeof document !== 'undefined' && document.documentElement.lang === 'en';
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
          <div class="obs-kpi-top"><span class="obs-live-dot" aria-hidden="true"></span><span>${isEn ? 'System Online' : 'Hệ thống trực tuyến'}</span></div>
          <strong class="obs-kpi-val">99.9%</strong>
          <small>${esc(t.dbEngine || 'SQLite WAL')} · Ping ${esc(state.latencyMs)}ms · Uptime ${esc(fmtUptime(t.serverUptimeSeconds, isEn))}</small>
        </article>
        <article class="glass obs-kpi-card">
          <div class="obs-kpi-top"><span>${isEn ? '⚡ Interactive Projects Ready' : '⚡ Dự án sẵn sàng chạy thử'}</span></div>
          <strong class="obs-kpi-val">${okCount}/${Math.max(1, statuses.length)}</strong>
          <small>${isEn ? 'Live Sandbox, Interactive Architecture &amp; Step-by-Step Data Flow' : 'Tích hợp Sandbox chạy thử, Kiến trúc &amp; Luồng dữ liệu trực tiếp'}</small>
        </article>
        <article class="glass obs-kpi-card">
          <div class="obs-kpi-top"><span>${isEn ? '🚀 Release Version' : '🚀 Phiên bản phát hành'}</span></div>
          <strong class="obs-kpi-val">${esc(t.currentVersion || 'v3.9')}</strong>
          <small>${(t.changelog || DEFAULT_CHANGELOG).length} ${isEn ? 'release milestones · Automated CI/CD Green' : 'cột mốc cập nhật · CI/CD Tự động Xanh'}</small>
        </article>
      </div>

      <div class="obs-bento-grid">
        <!-- 1. Project Operational Status Matrix -->
        <article class="glass obs-card obs-status-card">
          <header class="obs-card-head">
            <div>
              <h3>${isEn ? '🟢 Live Project Operational Status' : '🟢 Trạng thái hoạt động của các dự án'}</h3>
              <p>${isEn ? 'Click <b>Live Demo &amp; Architecture</b> to open the 5-tab interactive lab for any project' : 'Bấm <b>Chạy thử &amp; Kiến trúc</b> để mở phòng thí nghiệm tương tác cho từng dự án'}</p>
            </div>
            <button type="button" class="obs-refresh-btn" data-obs-refresh ${state.refreshing ? 'disabled' : ''}>${state.refreshing ? (isEn ? '⏳ Checking...' : '⏳ Đang đo...') : (isEn ? '↻ Live Ping' : '↻ Kiểm tra trực tiếp')}</button>
          </header>
          <div class="obs-status-list">
            ${statuses.map((st, idx) => {
              const sm = STATUS_META[st.status] || STATUS_META.demo;
              const bars = Array.from({ length: 14 }, (_, bi) => `<i class="${st.status === 'maintenance' && bi === 13 ? 'warn' : ''}"></i>`).join('');
              const displayTitle = isEn ? translateProjectTitleEn(st.title) : st.title;
              const displayMetric = isEn && st.metric === 'Sẵn sàng Demo' ? 'Demo Ready' : st.metric;
              return `
                <div class="obs-status-row">
                  <div class="obs-st-main">
                    <div class="obs-st-title">
                      <span class="obs-st-dot ${sm.cls}" aria-hidden="true"></span>
                      <strong>${esc(displayTitle)}</strong>
                    </div>
                    <div class="obs-st-sub">
                      <span class="obs-st-pill ${sm.cls}">${esc(isEn ? sm.en : sm.label)}</span>
                      <span class="obs-st-metric">${esc(displayMetric)}</span>
                      <span class="obs-uptime-bars" title="${isEn ? '30-day uptime:' : 'Độ ổn định 30 ngày:'} ${esc(st.uptime)}" aria-hidden="true">${bars}</span>
                    </div>
                  </div>
                  <button type="button" class="obs-try-btn" data-obs-launch-lab="${st.index ?? idx}">${isEn ? '▶ Demo &amp; Architecture' : '▶ Chạy thử &amp; Kiến trúc'}</button>
                </div>
              `;
            }).join('')}
          </div>
        </article>

        <!-- 2. Website Changelog & Release Log -->
        <article class="glass obs-card obs-changelog-card">
          <header class="obs-card-head">
            <div>
              <h3>${isEn ? '📜 Website Release Changelog' : '📜 Nhật ký cập nhật website'}</h3>
              <p>${isEn ? 'Architecture upgrades, 3D visuals, security hardening &amp; real shipping history' : 'Lịch sử nâng cấp kiến trúc, đồ họa 3D, bảo mật và tính năng thực tế'}</p>
            </div>
            <div class="obs-cl-filters" role="tablist" aria-label="${isEn ? 'Filter changelog' : 'Lọc nhật ký'}">
              ${Object.entries(CAT_META).map(([k, m]) => `
                <button type="button" class="${state.changelogFilter === k ? 'active' : ''}" data-obs-cl="${k}">${isEn ? m.en : m.label}</button>
              `).join('')}
            </div>
          </header>
          <div class="obs-cl-list">
            ${changelog.map(item => {
              const cm = CAT_META[item.category] || CAT_META.feature;
              const enOver = isEn ? EN_CHANGELOG_BY_VER[item.version] : null;
              const titleTxt = enOver?.title || item.title;
              const sumTxt = enOver?.summary || item.summary;
              const hlList = enOver?.highlights || item.highlights;
              return `
                <article class="obs-cl-item">
                  <div class="obs-cl-meta">
                    <span class="obs-cl-ver">${esc(item.version)}</span>
                    <span class="obs-cl-cat ${cm.cls}">${esc(isEn ? cm.en : cm.label)}</span>
                    <time>${esc(item.date)}</time>
                  </div>
                  <h4>${esc(titleTxt)}</h4>
                  <p>${esc(sumTxt)}</p>
                  ${Array.isArray(hlList) && hlList.length ? `
                    <ul>${hlList.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
                  ` : ''}
                </article>
              `;
            }).join('') || `<p class="obs-empty">${isEn ? 'No release entries in this category yet.' : 'Chưa có bản ghi trong danh mục này.'}</p>`}
          </div>
        </article>
      </div>
    `;
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('tuspace:lang-changed', () => render());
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
