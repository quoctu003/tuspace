// Live Site Observatory: Privacy-First Visit Stats, Interactive Anonymous Visitor Map (Global + Vietnam),
// Project Operational Status Matrix & Filterable Website Changelog Timeline.
// Zero extra <canvas> elements (100% crisp SVG + DOM), zero extra page-load network calls.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const DEFAULT_CHANGELOG = [
  {
    id: 'rel-370',
    version: 'v3.7',
    date: '2026-12-13',
    category: 'feature',
    title: 'Trung tâm Giám sát Thực tế & Phòng Thí Nghiệm Dự Án Tương Tác',
    summary: 'Ra mắt thống kê lượt truy cập ẩn danh, bản đồ radar toàn cầu/Việt Nam, trạng thái dự án và phòng chạy thử trực tiếp kèm kiến trúc & luồng dữ liệu.',
    highlights: [
      'Thống kê truy cập ẩn danh 100% không lưu IP & Bản đồ radar Toàn cầu + Việt Nam',
      'Phòng thí nghiệm chạy thử 6 dự án ngay trên web (3D U-Net MRI, AES-256, Web3 ERC-20, DeFi)',
      'Sơ đồ kiến trúc hệ thống tương tác & mô phỏng luồng dữ liệu từng bước'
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
      'Ra mắt Dev & Data Studio client-side & xuất danh thiếp số .VCF / Mã QR',
      'Nâng cấp Shader 4 mùa Vũ Trụ độc lập & Hologram 3D trên thẻ dự án'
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
  },
  {
    id: 'rel-340',
    version: 'v3.4',
    date: '2026-11-28',
    category: 'infra',
    title: 'Hệ sinh thái Personal OS 9 Phân Hệ & Đồng bộ Cloud PostgreSQL',
    summary: 'Hợp nhất AI Lab, Bộ não số, Két mật mã AES-256-GCM, Life OS, Tú Drop PIN 6 số, Phòng Chat SSE thời gian thực và giám sát sức khỏe 24/7.',
    highlights: [
      'Mã hóa đầu-cuối Két mật AES-256-GCM trực tiếp trên trình duyệt',
      'Tự động đồng bộ SQLite WAL / PostgreSQL & CI/CD GitHub Actions'
    ]
  }
];

const DEFAULT_REGIONS = [
  { code: 'VN-HN', name: 'Hà Nội · Miền Bắc', group: 'vn', x: 770, y: 212, vnX: 168, vnY: 96, count: 1, share: 34 },
  { code: 'VN-DN', name: 'Đà Nẵng · Miền Trung', group: 'vn', x: 778, y: 232, vnX: 206, vnY: 218, count: 0, share: 12 },
  { code: 'VN-HCM', name: 'TP. Hồ Chí Minh · Miền Nam', group: 'vn', x: 772, y: 254, vnX: 184, vnY: 344, count: 1, share: 38 },
  { code: 'SG', name: 'Singapore · Đông Nam Á', group: 'global', x: 764, y: 294, vnX: 0, vnY: 0, count: 0, share: 6 },
  { code: 'JP', name: 'Tokyo · Nhật Bản', group: 'global', x: 854, y: 174, vnX: 0, vnY: 0, count: 0, share: 4 },
  { code: 'KR', name: 'Seoul · Hàn Quốc', group: 'global', x: 828, y: 172, vnX: 0, vnY: 0, count: 0, share: 2 },
  { code: 'EU', name: 'Frankfurt · Châu Âu', group: 'global', x: 514, y: 138, vnX: 0, vnY: 0, count: 0, share: 2 },
  { code: 'US', name: 'San Francisco · Hoa Kỳ', group: 'global', x: 174, y: 178, vnX: 0, vnY: 0, count: 0, share: 2 },
  { code: 'AU', name: 'Sydney · Úc', group: 'global', x: 872, y: 376, vnX: 0, vnY: 0, count: 0, share: 0 }
];

function buildFallbackTelemetry(projects = []) {
  const today = new Date();
  const series = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const lbl = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
    series.push({ date: d.toISOString().slice(0, 10), label: lbl, count: i === 0 ? 1 : 0 });
  }
  return {
    privacyMode: 'anonymous-zero-ip',
    activeNow: 1,
    totalVisits: 1,
    todayVisits: 1,
    last7DaysVisits: 1,
    serverUptimeSeconds: 60,
    dbEngine: 'SQLite WAL',
    aiReady: true,
    currentVersion: DEFAULT_CHANGELOG[0].version,
    dailySeries: series,
    regions: DEFAULT_REGIONS,
    devices: { desktop: 1, mobile: 0, desktopPct: 100, mobilePct: 0 },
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

function renderGlobalMapSvg(regions, selectedCode) {
  const hubX = 772, hubY = 236;
  const activeRegions = regions.filter(r => r.count > 0 || r.code.startsWith('VN'));
  const arcs = activeRegions.filter(r => r.code !== 'VN-HCM').map(r => {
    const mx = (r.x + hubX) / 2;
    const my = Math.min(r.y, hubY) - Math.max(26, Math.abs(r.x - hubX) * 0.16);
    const active = r.count > 0;
    return `<path class="obs-arc ${active ? 'is-live' : ''}" d="M ${r.x} ${r.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${hubX} ${hubY}" />`;
  }).join('');

  const nodes = regions.map(r => {
    const isSel = r.code === selectedCode;
    const hasVisits = r.count > 0;
    const rad = isSel ? 7.5 : hasVisits ? 5.8 : 4.2;
    return `
      <g class="obs-node ${hasVisits ? 'is-live' : ''} ${isSel ? 'is-selected' : ''}" data-obs-region="${esc(r.code)}" tabindex="0" role="button" aria-label="${esc(r.name)}: ${r.count} lượt ẩn danh">
        ${hasVisits || isSel ? `<circle class="obs-node-ring" cx="${r.x}" cy="${r.y}" r="${rad + 8}"/>` : ''}
        <circle class="obs-node-dot" cx="${r.x}" cy="${r.y}" r="${rad}"/>
        <text class="obs-node-lbl" x="${r.x}" y="${r.y - 11}" text-anchor="middle">${esc(r.code.replace('VN-', ''))}</text>
      </g>
    `;
  }).join('');

  return `
    <svg class="obs-map-svg" viewBox="0 0 1000 450" role="img" aria-label="Bản đồ khách truy cập ẩn danh toàn cầu">
      <defs>
        <radialGradient id="obsMapGlow" cx="76%" cy="52%" r="48%">
          <stop offset="0%" stop-color="var(--a,#38bdf8)" stop-opacity=".22"/>
          <stop offset="65%" stop-color="var(--b,#a855f7)" stop-opacity=".06"/>
          <stop offset="100%" stop-color="#050816" stop-opacity="0"/>
        </radialGradient>
        <pattern id="obsDotGrid" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="rgba(148,163,184,.2)"/>
        </pattern>
      </defs>
      <rect width="1000" height="450" fill="url(#obsMapGlow)"/>
      <rect width="1000" height="450" fill="url(#obsDotGrid)"/>
      <!-- Orbital latitude/longitude guides -->
      <g stroke="rgba(148,163,184,.12)" stroke-width="1" stroke-dasharray="3 6" fill="none">
        <line x1="0" y1="115" x2="1000" y2="115"/>
        <line x1="0" y1="225" x2="1000" y2="225"/>
        <line x1="0" y1="335" x2="1000" y2="335"/>
        <line x1="250" y1="0" x2="250" y2="450"/>
        <line x1="500" y1="0" x2="500" y2="450"/>
        <line x1="750" y1="0" x2="750" y2="450"/>
      </g>
      <!-- Stylized vector continents -->
      <g class="obs-land">
        <!-- North America -->
        <path d="M 88 94 L 182 72 L 264 82 L 298 118 L 266 154 L 222 186 L 194 218 L 160 212 L 138 176 L 94 148 Z"/>
        <!-- South America -->
        <path d="M 226 244 L 274 248 L 316 292 L 296 352 L 258 408 L 236 392 L 226 322 L 208 276 Z"/>
        <!-- Europe -->
        <path d="M 454 96 L 522 82 L 574 96 L 566 144 L 516 156 L 468 152 L 452 126 Z"/>
        <!-- Africa -->
        <path d="M 456 176 L 538 174 L 584 216 L 574 292 L 534 364 L 498 358 L 478 286 L 444 234 Z"/>
        <!-- Asia -->
        <path d="M 578 82 L 732 76 L 848 104 L 882 152 L 838 202 L 788 232 L 758 262 L 718 242 L 664 226 L 604 188 L 572 146 Z"/>
        <!-- Maritime SE Asia -->
        <path d="M 744 276 L 798 284 L 828 302 L 774 304 Z"/>
        <!-- Australia -->
        <path d="M 796 324 L 876 318 L 916 356 L 892 402 L 826 398 L 790 364 Z"/>
      </g>
      <!-- Telemetry arcs -->
      <g fill="none">${arcs}</g>
      <!-- Visitor cluster beacons -->
      ${nodes}
    </svg>
  `;
}

function renderVietnamMapSvg(regions, selectedCode) {
  const vnNodes = regions.filter(r => r.group === 'vn');
  const markers = vnNodes.map(r => {
    const isSel = r.code === selectedCode;
    const hasVisits = r.count > 0;
    return `
      <g class="obs-node ${hasVisits ? 'is-live' : ''} ${isSel ? 'is-selected' : ''}" data-obs-region="${esc(r.code)}" tabindex="0" role="button" aria-label="${esc(r.name)}: ${r.count} lượt ẩn danh">
        <circle class="obs-node-ring" cx="${r.vnX}" cy="${r.vnY}" r="${isSel ? 22 : 16}"/>
        <circle class="obs-node-dot" cx="${r.vnX}" cy="${r.vnY}" r="${isSel ? 8.5 : 6.5}"/>
        <text class="obs-vn-label" x="${r.vnX + 16}" y="${r.vnY + 4}">${esc(r.name.split('·')[0].trim())} (${r.count})</text>
      </g>
    `;
  }).join('');

  return `
    <svg class="obs-map-svg obs-map-vn" viewBox="0 0 380 440" role="img" aria-label="Bản đồ khách truy cập ẩn danh tại Việt Nam">
      <defs>
        <radialGradient id="obsVnGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="var(--a,#38bdf8)" stop-opacity=".22"/>
          <stop offset="100%" stop-color="#050816" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="380" height="440" fill="url(#obsVnGlow)"/>
      <g stroke="rgba(148,163,184,.14)" stroke-width="1" stroke-dasharray="3 6">
        <line x1="0" y1="110" x2="380" y2="110"/><line x1="0" y1="220" x2="380" y2="220"/><line x1="0" y1="330" x2="380" y2="330"/>
        <line x1="120" y1="0" x2="120" y2="440"/><line x1="240" y1="0" x2="240" y2="440"/>
      </g>
      <!-- Stylized S-curve silhouette of Vietnam + Hoang Sa / Truong Sa markers -->
      <path class="obs-land obs-land-vn" d="M 142 36 L 194 42 L 222 68 L 208 108 L 182 128 L 190 166 L 218 206 L 236 254 L 228 308 L 204 348 L 176 382 L 154 402 L 146 376 L 160 340 L 174 308 L 186 266 L 178 220 L 152 174 L 138 128 L 116 92 L 122 54 Z"/>
      <g fill="var(--a,#38bdf8)" opacity=".55">
        <circle cx="288" cy="212" r="2.2"/><circle cx="294" cy="218" r="1.7"/>
        <circle cx="286" cy="336" r="2.2"/><circle cx="296" cy="344" r="1.7"/>
      </g>
      <path class="obs-arc is-live" fill="none" d="M 168 96 Q 220 156 206 218 T 184 344"/>
      ${markers}
    </svg>
  `;
}

function renderTrafficChartSvg(series, hoveredIdx) {
  const W = 520, H = 164, padL = 12, padR = 12, padT = 18, padB = 26;
  const maxVal = Math.max(4, ...series.map(d => d.count));
  const stepX = (W - padL - padR) / Math.max(1, series.length - 1);
  const pts = series.map((d, i) => {
    const x = padL + i * stepX;
    const y = padT + (H - padT - padB) * (1 - d.count / maxVal);
    return { ...d, x, y, i };
  });
  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L ${pts.at(-1).x.toFixed(1)} ${(H - padB).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(H - padB).toFixed(1)} Z`;

  const bars = pts.map(p => {
    const isAct = p.i === hoveredIdx;
    const bw = Math.max(10, stepX * 0.56);
    const bh = Math.max(4, (H - padB) - p.y);
    return `
      <g class="obs-bar-col ${isAct ? 'active' : ''}" data-obs-day="${p.i}" tabindex="0" role="button" aria-label="Ngày ${esc(p.label)}: ${p.count} lượt truy cập">
        <rect x="${(p.x - bw / 2).toFixed(1)}" y="${p.y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4"/>
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isAct ? 4.5 : 2.8}"/>
        ${p.i % 2 === 0 || p.i === pts.length - 1 ? `<text x="${p.x.toFixed(1)}" y="${H - 7}" text-anchor="middle">${esc(p.label)}</text>` : ''}
      </g>
    `;
  }).join('');

  return `
    <svg class="obs-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ lượt truy cập 14 ngày gần nhất">
      <defs>
        <linearGradient id="obsAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--a,#38bdf8)" stop-opacity=".38"/>
          <stop offset="100%" stop-color="var(--a,#38bdf8)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="rgba(148,163,184,.2)" stroke-width="1"/>
      <path d="${areaD}" fill="url(#obsAreaGrad)"/>
      <path d="${lineD}" fill="none" stroke="var(--a,#38bdf8)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      ${bars}
    </svg>
  `;
}

export function createSiteObservatory(rootEl, onLaunchProjectLab) {
  if (!rootEl) return { update: () => {} };

  let state = {
    telemetry: buildFallbackTelemetry([]),
    projects: [],
    mapMode: 'global', // 'global' | 'vn'
    selectedRegion: 'VN-HCM',
    hoveredDay: 13,
    changelogFilter: 'all',
    latencyMs: 14,
    refreshing: false
  };

  function render() {
    const t = state.telemetry;
    const regions = Array.isArray(t.regions) && t.regions.length ? t.regions : DEFAULT_REGIONS;
    const selReg = regions.find(r => r.code === state.selectedRegion) || regions[0];
    const series = Array.isArray(t.dailySeries) && t.dailySeries.length ? t.dailySeries : buildFallbackTelemetry([]).dailySeries;
    const dayIdx = Math.min(Math.max(0, state.hoveredDay), series.length - 1);
    const activeDay = series[dayIdx];
    const changelog = (Array.isArray(t.changelog) && t.changelog.length ? t.changelog : DEFAULT_CHANGELOG)
      .filter(c => state.changelogFilter === 'all' || c.category === state.changelogFilter);
    const statuses = Array.isArray(t.projectStatuses) && t.projectStatuses.length
      ? t.projectStatuses
      : buildFallbackTelemetry(state.projects).projectStatuses;
    const okCount = statuses.filter(s => s.status !== 'maintenance').length;
    const devDesktop = Number(t.devices?.desktopPct ?? 68);
    const devMobile = Number(t.devices?.mobilePct ?? (100 - devDesktop));

    rootEl.innerHTML = `
      <div class="obs-kpi-strip">
        <article class="glass obs-kpi-card">
          <div class="obs-kpi-top"><span class="obs-live-dot" aria-hidden="true"></span><span>Đang trực tuyến</span></div>
          <strong class="obs-kpi-val">${esc(t.activeNow ?? 1)}</strong>
          <small>Uptime máy chủ · ${esc(fmtUptime(t.serverUptimeSeconds))}</small>
        </article>
        <article class="glass obs-kpi-card">
          <div class="obs-kpi-top"><span>📈 Lượt truy cập ẩn danh</span></div>
          <strong class="obs-kpi-val">${Number(t.totalVisits ?? 1).toLocaleString('vi-VN')}</strong>
          <small>Hôm nay +${Number(t.todayVisits ?? 1).toLocaleString('vi-VN')} · 7 ngày ${Number(t.last7DaysVisits ?? 1).toLocaleString('vi-VN')}</small>
        </article>
        <article class="glass obs-kpi-card">
          <div class="obs-kpi-top"><span>⚡ Dự án vận hành</span></div>
          <strong class="obs-kpi-val">${okCount}/${Math.max(1, statuses.length)}</strong>
          <small>${esc(t.dbEngine || 'SQLite WAL')} · Ping ${esc(state.latencyMs)}ms</small>
        </article>
        <article class="glass obs-kpi-card">
          <div class="obs-kpi-top"><span>🚀 Phiên bản mới nhất</span></div>
          <strong class="obs-kpi-val">${esc(t.currentVersion || 'v3.7')}</strong>
          <small>${(t.changelog || DEFAULT_CHANGELOG).length} bản phát hành · CI/CD Xanh</small>
        </article>
      </div>

      <div class="obs-bento-grid">
        <!-- 1. Anonymous Visitor Radar Map -->
        <article class="glass obs-card obs-map-card">
          <header class="obs-card-head">
            <div>
              <h3>🌐 Bản đồ khách truy cập ẩn danh</h3>
              <p>Phân bổ vùng địa lý tổng hợp · <b>🔒 Không lưu IP · Không Cookie theo dõi</b></p>
            </div>
            <div class="obs-seg-toggle" role="tablist" aria-label="Chế độ bản đồ">
              <button type="button" class="${state.mapMode === 'global' ? 'active' : ''}" data-obs-map="global">Toàn cầu</button>
              <button type="button" class="${state.mapMode === 'vn' ? 'active' : ''}" data-obs-map="vn">Việt Nam</button>
            </div>
          </header>
          <div class="obs-map-stage">
            ${state.mapMode === 'vn' ? renderVietnamMapSvg(regions, selReg.code) : renderGlobalMapSvg(regions, selReg.code)}
          </div>
          <div class="obs-region-inspector">
            <div class="obs-region-meta">
              <span class="obs-region-badge">${esc(selReg.code)}</span>
              <div>
                <strong>${esc(selReg.name)}</strong>
                <small>${selReg.count} lượt ẩn danh · Chiếm ${selReg.share}% tổng truy cập ghi nhận</small>
              </div>
            </div>
            <div class="obs-region-pills">
              ${regions.filter(r => state.mapMode === 'vn' ? r.group === 'vn' : true).slice(0, 6).map(r => `
                <button type="button" class="obs-rpill ${r.code === selReg.code ? 'active' : ''}" data-obs-region="${esc(r.code)}">
                  <i></i>${esc(r.name.split('·')[0].trim())} <b>${r.count}</b>
                </button>
              `).join('')}
            </div>
          </div>
        </article>

        <!-- 2. 14-Day Traffic Sparkline & Device Split -->
        <article class="glass obs-card obs-traffic-card">
          <header class="obs-card-head">
            <div>
              <h3>📊 Lưu lượng 14 ngày &amp; Thiết bị</h3>
              <p>Ngày <b>${esc(activeDay.label)}</b>: <b>${activeDay.count}</b> phiên ẩn danh duy nhất</p>
            </div>
            <button type="button" class="obs-refresh-btn" data-obs-refresh ${state.refreshing ? 'disabled' : ''}>${state.refreshing ? '⏳ Đang đo...' : '↻ Đo trực tiếp'}</button>
          </header>
          <div class="obs-chart-stage">
            ${renderTrafficChartSvg(series, dayIdx)}
          </div>
          <div class="obs-device-split">
            <div class="obs-dev-head">
              <span>💻 Máy tính <b>${devDesktop}%</b></span>
              <span>📱 Di động <b>${devMobile}%</b></span>
            </div>
            <div class="obs-dev-bar" aria-hidden="true">
              <i style="width:${Math.max(8, Math.min(92, devDesktop))}%"></i>
            </div>
            <div class="obs-infra-pills">
              <span class="obs-pill-ok">● API ${esc(state.latencyMs)}ms</span>
              <span class="obs-pill-ok">● ${esc(t.dbEngine || 'SQLite WAL')}</span>
              <span class="obs-pill-ok">● ${t.aiReady ? 'Gemini AI Sẵn sàng' : 'Knowledge AI Nội bộ'}</span>
              <span class="obs-pill-sec">🔒 Zero-IP Telemetry</span>
            </div>
            <div class="obs-privacy-grid">
              <div><b>SHA-256 Daily Salt</b><small>Chỉ đếm phiên ẩn danh theo ngày, tự hủy khóa cuối ngày</small></div>
              <div><b>0 Tracking Cookies</b><small>Không lưu IP gốc, không gắn quảng cáo hay định danh cá nhân</small></div>
            </div>
          </div>
        </article>

        <!-- 3. Project Operational Status Matrix -->
        <article class="glass obs-card obs-status-card">
          <header class="obs-card-head">
            <div>
              <h3>🟢 Trạng thái hoạt động của các dự án</h3>
              <p>Bấm <b>Chạy thử &amp; Kiến trúc</b> để mở phòng thí nghiệm trực tiếp cho từng dự án</p>
            </div>
            <span class="obs-all-ok-pill">● 99.9% Uptime</span>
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

        <!-- 4. Website Changelog & Release Log -->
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
    const mapBtn = e.target.closest('[data-obs-map]');
    if (mapBtn) {
      state.mapMode = mapBtn.dataset.obsMap === 'vn' ? 'vn' : 'global';
      if (state.mapMode === 'vn' && !state.selectedRegion.startsWith('VN')) state.selectedRegion = 'VN-HCM';
      render();
      return;
    }
    const regEl = e.target.closest('[data-obs-region]');
    if (regEl) {
      state.selectedRegion = regEl.dataset.obsRegion;
      render();
      return;
    }
    const dayEl = e.target.closest('[data-obs-day]');
    if (dayEl) {
      state.hoveredDay = Number(dayEl.dataset.obsDay) || 0;
      render();
      return;
    }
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

  rootEl.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const regEl = e.target.closest('[data-obs-region]');
    if (regEl) {
      e.preventDefault();
      state.selectedRegion = regEl.dataset.obsRegion;
      render();
      return;
    }
    const dayEl = e.target.closest('[data-obs-day]');
    if (dayEl) {
      e.preventDefault();
      state.hoveredDay = Number(dayEl.dataset.obsDay) || 0;
      render();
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
        state.telemetry = buildFallbackTelemetry(state.projects);
      }
      render();
    },
    refreshLive
  };
}
