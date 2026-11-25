'use strict';
(() => {
  const HOLIDAYS = [
    { id: 'newyear', name: 'Tết Dương Lịch', icon: '🎆', dates: ['2026-01-01', '2027-01-01'] },
    { id: 'tet', name: 'Tết Nguyên Đán', icon: '🧧', ranges: [['2026-02-16','2026-02-21'],['2027-02-04','2027-02-10']], dates: ['2026-02-17','2027-02-06'] },
    { id: 'hungkings', name: 'Giỗ Tổ Hùng Vương (10/3 ÂL)', icon: '🏛️', dates: ['2026-04-26', '2027-04-16'] },
    { id: 'reunification', name: 'Thống Nhất Đất Nước 30/4 - 1/5', icon: '⭐', ranges: [['2026-04-30','2026-05-01'],['2027-04-30','2027-05-01']], dates: ['2026-04-30','2027-04-30'] },
    { id: 'nationalday', name: 'Quốc Khánh 2/9', icon: '🇻🇳', dates: ['2026-09-02', '2027-09-02'] },
    { id: 'midautumn', name: 'Tết Trung Thu', icon: '🌕', dates: ['2026-09-25', '2027-09-15'] },
    { id: 'teachers2011', name: 'Ngày Nhà Giáo Việt Nam 20/11', icon: '📚', dates: ['2026-11-20', '2027-11-20'] },
    { id: 'christmas', name: 'Lễ Giáng Sinh (Noel)', icon: '🎄', ranges: [['2026-12-22','2026-12-26'],['2027-12-22','2027-12-26']], dates: ['2026-12-25','2027-12-25'] }
  ];

  const SEASONS = {
    spring: { label: '🌸 Mùa Xuân', c1: [236, 72, 153], c2: [16, 185, 129] },
    summer: { label: '☀️ Mùa Hạ', c1: [2, 132, 199], c2: [245, 158, 11] },
    autumn: { label: '🍁 Mùa Thu', c1: [217, 119, 6], c2: [239, 68, 68] },
    winter: { label: '❄️ Mùa Đông', c1: [37, 99, 235], c2: [168, 85, 247] }
  };

  function isoToday() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function naturalSeason() {
    const m = new Date().getMonth() + 1;
    return m >= 2 && m <= 4 ? 'spring' : m <= 7 ? 'summer' : m <= 10 ? 'autumn' : 'winter';
  }
  function activeHoliday(iso) {
    for (const h of HOLIDAYS) {
      if (h.dates && h.dates.includes(iso)) return h;
      if (h.ranges && h.ranges.some(([a, b]) => iso >= a && iso <= b)) return h;
    }
    return null;
  }

  let themeMode = localStorage.getItem('tuspace_theme') || 'light';
  let seasonMode = localStorage.getItem('tuspace_season') || 'auto';
  let currentSeason = naturalSeason();
  const controls = { speed: 1, sparks: 1, rain: 1, turbulence: 1, spread: 1 };

  function syncThemeAttributes() {
    const effTheme = themeMode === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : themeMode;
    document.documentElement.dataset.theme = effTheme;

    const iso = isoToday();
    let hol = null;
    if (seasonMode === 'auto') {
      currentSeason = naturalSeason();
      hol = activeHoliday(iso);
    } else if (seasonMode.startsWith('season:')) {
      currentSeason = seasonMode.split(':')[1] || 'winter';
    } else if (seasonMode.startsWith('holiday:')) {
      const hid = seasonMode.split(':')[1];
      hol = HOLIDAYS.find((x) => x.id === hid) || null;
      currentSeason = (hid === 'christmas' || hid === 'newyear') ? 'winter' : (hid === 'tet' || hid === 'hungkings') ? 'spring' : 'autumn';
    }
    document.documentElement.dataset.season = currentSeason;
    if (hol) document.documentElement.dataset.holiday = hol.id;
    else delete document.documentElement.dataset.holiday;

    const pill = document.getElementById('tu-season-pill');
    if (pill) pill.textContent = hol ? `${hol.icon} ${hol.name}` : SEASONS[currentSeason].label;
    const tBtn = document.getElementById('tu-theme-toggle');
    if (tBtn) tBtn.textContent = effTheme === 'dark' ? '🌙 Tối' : '☀️ Sáng';
  }

  document.addEventListener('DOMContentLoaded', () => {
    syncThemeAttributes();

    const tBtn = document.getElementById('tu-theme-toggle');
    if (tBtn) {
      tBtn.addEventListener('click', () => {
        themeMode = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('tuspace_theme', themeMode);
        syncThemeAttributes();
      });
    }

    const sSel = document.getElementById('tu-season-select');
    if (sSel) {
      sSel.value = seasonMode;
      sSel.addEventListener('change', (e) => {
        seasonMode = e.target.value;
        localStorage.setItem('tuspace_season', seasonMode);
        syncThemeAttributes();
      });
    }

    // Initialize 3-Pass Curl-Noise Spark Badge Canvas if present on Public Page
    const canvas = document.getElementById('tu-spark-badge-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const maskC = document.createElement('canvas');
    const maskX = maskC.getContext('2d', { willReadFrequently: true });
    let w = 520, h = 560, particles = [], rear = [], fore = [], maskGrid = null, gw = 0, gh = 0;

    function scalarP(x, y, t) {
      return Math.sin(x * 0.015 + t) * Math.cos(y * 0.015 - t * 0.8) + 0.5 * Math.sin(x * 0.033 - y * 0.025 + t * 1.4);
    }
    function curlV(x, y, t) {
      const e = 2;
      return {
        vx: ((scalarP(x, y + e, t) - scalarP(x, y - e, t)) / (2 * e)) * 48,
        vy: -((scalarP(x + e, y, t) - scalarP(x - e, y, t)) / (2 * e)) * 48
      };
    }

    function rebuild() {
      const r = canvas.parentElement.getBoundingClientRect();
      w = Math.max(280, Math.floor(r.width));
      h = Math.max(320, Math.floor(r.height));
      canvas.width = w;
      canvas.height = h;
      gw = Math.floor(w * 0.6);
      gh = Math.floor(h * 0.6);
      maskC.width = gw;
      maskC.height = gh;
      maskX.clearRect(0, 0, gw, gh);

      const bw = gw * 0.58, bh = gh * 0.72, bx = (gw - bw) / 2, by = (gh - bh) / 2;
      maskX.strokeStyle = '#fff';
      maskX.fillStyle = 'rgba(255,255,255,0.32)';
      maskX.lineWidth = 3;
      maskX.strokeRect(bx, by, bw, bh);
      maskX.fillRect(bx, by, bw, bh);
      maskX.fillStyle = '#fff';
      maskX.textAlign = 'center';
      maskX.font = `800 ${Math.max(12, Math.floor(bw * 0.12))}px sans-serif`;
      maskX.fillText('TÚ SPACE ✳', gw / 2, by + bh * 0.3);
      maskX.fillText('ĐỖ QUỐC TÚ', gw / 2, by + bh * 0.62);
      maskX.font = `600 ${Math.max(9, Math.floor(bw * 0.08))}px monospace`;
      maskX.fillText('AI · DATA · 003', gw / 2, by + bh * 0.8);

      const d = maskX.getImageData(0, 0, gw, gh).data;
      maskGrid = new Uint8Array(gw * gh);
      const pts = [];
      for (let y = 1; y < gh - 1; y++) {
        for (let x = 1; x < gw - 1; x++) {
          const a = d[(y * gw + x) * 4 + 3];
          maskGrid[y * gw + x] = a;
          if (a > 35 && Math.random() < 0.45) {
            pts.push({ hx: (x / gw) * w, hy: (y / gh) * h, x: (x / gw) * w, y: (y / gh) * h, vx: 0, vy: 0, w: a / 255 });
          }
        }
      }
      particles = pts.slice(0, 3600);
      rear = Array.from({ length: 110 }, () => ({ x: Math.random() * w, y: Math.random() * h, s: 210 + Math.random() * 140 }));
      fore = Array.from({ length: 45 }, () => ({ x: Math.random() * w, y: Math.random() * h, s: 330 + Math.random() * 180 }));
    }

    rebuild();
    window.addEventListener('resize', rebuild);

    let last = performance.now();
    function loop(now) {
      requestAnimationFrame(loop);
      if (document.visibilityState === 'hidden') return;
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const t = now * 0.001 * controls.speed;
      const pal = SEASONS[currentSeason] || SEASONS.winter;

      ctx.fillStyle = 'rgba(10, 12, 22, 0.38)';
      ctx.fillRect(0, 0, w, h);

      // Pass 1: Occluded Rear Rain
      ctx.strokeStyle = `rgba(${pal.c1[0]},${pal.c1[1]},${pal.c1[2]},0.28)`;
      for (const r of rear) {
        r.y += r.s * dt;
        if (r.y > h * 0.88) { r.y = -10; r.x = Math.random() * w; }
        const gx = Math.floor((r.x / w) * gw), gy = Math.floor((r.y / h) * gh);
        if (gx >= 0 && gx < gw && gy >= 0 && gy < gh && maskGrid[gy * gw + gx] < 90) {
          ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - 1, r.y + 11); ctx.stroke();
        }
      }

      // Pass 2: Curl-Noise Figure Embers
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const c = curlV(p.x, p.y, t);
        p.vx = (p.vx + ((p.hx - p.x) * 6.5 + c.vx * controls.turbulence * 0.45) * dt) * 0.86;
        p.vy = (p.vy + ((p.hy - p.y) * 6.5 + c.vy * controls.turbulence * 0.45) * dt) * 0.86;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const col = i % 2 === 0 ? pal.c1 : pal.c2;
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.4 + p.w * 0.5})`;
        ctx.fillRect(p.x, p.y, 1.8, 1.8);
      }
      ctx.globalCompositeOperation = 'source-over';

      // Pass 3: Foreground Streaks
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      for (const f of fore) {
        f.y += f.s * dt;
        if (f.y > h) { f.y = -18; f.x = Math.random() * w; }
        ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - 2, f.y + 18); ctx.stroke();
      }
    }
    requestAnimationFrame(loop);
  });
})();
