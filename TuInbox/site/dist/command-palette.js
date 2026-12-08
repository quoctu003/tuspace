// Tú Space Command Palette (Ctrl+K / ⌘K) + Live 3D World Switcher + Procedural WebAudio 3D Soundscape + Instant vCard (.VCF)
// Zero external dependencies, zero page-load network calls, zero extra <canvas> elements.

import { applyEventTheme } from './event-themes.js?v=3d65';
import { startMotion } from './portfolio-motion.js?v=3d65';
import { openVisitorToolkit, stripViAccents } from './visitor-toolkit.js?v=3d65';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Procedural WebAudio Ambient 3D Soundscape — tailored harmonic chord + soft atmospheric breeze per 3D World!
class AmbientSoundscape {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.master = null;
    this.nodes = [];
    this.chimeTimer = 0;
    this.themeKey = 'default';
  }

  getChord(key) {
    // Warm pentatonic / harmonic frequencies (Hz) bespoke to each 3D world
    if (key === 'noel') return { base: [261.63, 329.63, 392.00, 493.88], chime: [1046.5, 1174.7, 1318.5, 1568.0], wind: 620, label: 'Gió tuyết & Chuông pha lê Giáng Sinh' };
    if (key === 'tet') return { base: [293.66, 329.63, 392.00, 440.00], chime: [880.0, 987.77, 1174.7, 1318.5], wind: 480, label: 'Hoà âm Xuân Phú Quý ngũ cung' };
    if (key === 'trungthu') return { base: [220.00, 261.63, 329.63, 392.00], chime: [659.25, 783.99, 880.0, 1046.5], wind: 410, label: 'Đêm Trăng Rằm & Sáo ngân hà' };
    if (key === 'halloween') return { base: [196.00, 233.08, 293.66, 370.00], chime: [587.33, 698.46, 880.0, 932.33], wind: 340, label: 'Huyền Bí Gothic & Thạch anh tím' };
    return { base: [216.00, 270.00, 324.00, 432.00], chime: [648.0, 864.0, 972.0, 1296.0], wind: 380, label: 'Tần số Vũ Trụ Deep Focus 432Hz' };
  }

  start(themeKey = 'default') {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.stop();
    this.themeKey = themeKey;
    const ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 1.4);
    master.connect(ctx.destination);
    this.master = master;

    const preset = this.getChord(themeKey);

    // 1. Warm slow-breathing harmonic pad drones
    preset.base.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const voiceGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = freq * 2.4;

      voiceGain.gain.value = 0.16 / (i + 1);
      lfo.frequency.value = 0.09 + i * 0.035;
      lfoGain.gain.value = 0.05 / (i + 1);

      lfo.connect(lfoGain);
      lfoGain.connect(voiceGain.gain);
      osc.connect(filter);
      filter.connect(voiceGain);
      voiceGain.connect(master);

      osc.start();
      lfo.start();
      this.nodes.push(osc, lfo);
    });

    // 2. Soft filtered atmospheric breeze buffer
    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = preset.wind;
    bp.Q.value = 1.8;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.18;
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(master);
    noise.start();
    this.nodes.push(noise);

    // 3. Gentle crystalline bell / harp harmonic droplets
    const ringChime = () => {
      if (!this.playing || !this.ctx || document.hidden) return;
      const now = this.ctx.currentTime;
      const notes = this.getChord(this.themeKey).chime;
      const f = notes[Math.floor(Math.random() * notes.length)];
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.11, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 2.9);
    };
    this.playing = true;
    ringChime();
    this.chimeTimer = window.setInterval(ringChime, 3400);
    window.dispatchEvent(new CustomEvent('tuspace:ambient-changed', { detail: { playing: true, theme: themeKey } }));
    return true;
  }

  retune(themeKey) {
    this.themeKey = themeKey;
    if (this.playing) this.start(themeKey);
  }

  stop() {
    if (this.chimeTimer) { clearInterval(this.chimeTimer); this.chimeTimer = 0; }
    if (this.ctx) {
      try {
        const c = this.ctx;
        if (this.master) {
          this.master.gain.setTargetAtTime(0.0001, c.currentTime, 0.08);
        }
        setTimeout(() => {
          this.nodes.forEach(n => { try { n.stop(); } catch {} });
          this.nodes = [];
          try { c.close(); } catch {}
        }, 160);
      } catch {}
      this.ctx = null;
      this.master = null;
    }
    const wasPlaying = this.playing;
    this.playing = false;
    if (wasPlaying) {
      window.dispatchEvent(new CustomEvent('tuspace:ambient-changed', { detail: { playing: false, theme: this.themeKey } }));
    }
  }

  toggle(themeKey) {
    if (this.playing) { this.stop(); return false; }
    return this.start(themeKey);
  }
}

export const ambientAudio = new AmbientSoundscape();

export function downloadCreatorVCard(profile = {}) {
  const fullName = (profile.name || document.querySelector('[data-profile-name]')?.textContent || 'Đỗ Quốc Tú').trim();
  const headline = (profile.headline || document.querySelector('[data-profile-headline]')?.textContent || 'Full-Stack Software, AI & Web3 Developer').trim();
  const emailHref = document.querySelector('[data-profile-email]')?.getAttribute('href') || '';
  const email = profile.email || (emailHref.startsWith('mailto:') ? emailHref.slice(7) : '');
  const github = profile.github || document.querySelector('[data-profile-github]')?.getAttribute('href') || '';
  const siteUrl = location.origin.startsWith('http') ? location.origin + '/' : 'https://tuspace.onrender.com/';

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${fullName}`,
    `N:${fullName};;;;`,
    `TITLE:${headline}`,
    'ORG:Tú Space',
    `URL:${siteUrl}`
  ];
  if (email) lines.push(`EMAIL;TYPE=INTERNET:${email}`);
  if (github) lines.push(`X-SOCIALPROFILE;TYPE=github:${github}`);
  lines.push(`NOTE:${headline} · Tú Space (${siteUrl})`);
  lines.push('END:VCARD');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Do-Quoc-Tu-TuSpace.vcf';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

let adminAuthorized = false;
let adminCsrf = '';
let openCmdkFn = null;
let closeCmdkFn = null;

export function isCommandPaletteAdmin() {
  return adminAuthorized;
}

export function setCommandPaletteAdmin(isAdmin, csrf = '') {
  adminAuthorized = Boolean(isAdmin);
  adminCsrf = String(csrf || '');
  if (typeof document !== 'undefined') {
    document.querySelectorAll('[data-open-cmdk]').forEach(el => {
      el.hidden = !adminAuthorized;
    });
  }
  if (!adminAuthorized) {
    closeCmdkFn?.();
  }
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('tuspace:admin-access', { detail: { isAdmin: adminAuthorized } }));
    } catch {}
  }
}

export function openCommandPalette() {
  if (!adminAuthorized) return;
  openCmdkFn?.();
}

export function initCommandPalette(getProfileFn) {
  if (typeof document === 'undefined' || !document.body) return;
  document.querySelectorAll('[data-open-cmdk]').forEach(el => {
    el.hidden = !adminAuthorized;
  });
  if (document.getElementById('tuspace-cmdk')) return;

  let selectedIdx = 0;
  let query = '';
  let filtered = [];
  let previewSeason = '';
  let saveStateLabel = '';

  const switchWorldLive = (eventTheme, season) => {
    if (!adminAuthorized) return;
    const prof = (typeof getProfileFn === 'function' ? getProfileFn() : null) || {};
    previewSeason = season || '';
    saveStateLabel = '';
    applyEventTheme(eventTheme);
    startMotion({
      ...prof,
      eventTheme,
      ...(season ? { defaultSeason: season, autoSeason: false } : {})
    });
    if (ambientAudio.playing) ambientAudio.retune(eventTheme);
  };

  const saveThemeGlobally = async () => {
    if (!adminAuthorized) return;
    const prof = (typeof getProfileFn === 'function' ? getProfileFn() : null) || {};
    const curTheme = document.documentElement.dataset.eventTheme || 'default';
    const curSeason = previewSeason || document.documentElement.dataset.season || prof.defaultSeason || 'dong';
    const autoSeason = previewSeason ? false : (prof.autoSeason !== false);
    saveStateLabel = 'saving';
    renderWorldStrip();
    try {
      const res = await fetch('/api/admin/season', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(adminCsrf ? { 'X-CSRF-TOKEN': adminCsrf } : {})
        },
        body: JSON.stringify({
          eventTheme: curTheme,
          defaultSeason: curSeason,
          autoSeason
        })
      });
      saveStateLabel = res.ok ? 'saved' : 'error';
    } catch {
      saveStateLabel = 'error';
    }
    renderWorldStrip();
    setTimeout(() => {
      if (saveStateLabel === 'saved' || saveStateLabel === 'error') {
        saveStateLabel = '';
        if (!modal.hidden) renderWorldStrip();
      }
    }, 2200);
  };

  const launchDeckGame = gameId => {
    const deck = document.getElementById('bo-bai');
    if (deck) deck.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      document.querySelector(`[data-open-deck-game="${gameId}"]`)?.click();
    }, 120);
  };

  function getCommands() {
    const curTheme = document.documentElement.dataset.eventTheme || 'default';
    const curSeason = document.documentElement.dataset.season || 'dong';
    const soundOn = ambientAudio.playing;

    return [
      // 1. Live 3D World & 4-Season Experience Switcher
      {
        group: 'Thế giới 3D & Bốn mùa trực tiếp',
        icon: '✨',
        title: 'Vũ Trụ Hoàng Gia · Hành Tinh Pha Lê Saturn 3D',
        sub: 'Giao diện gốc với vành đai pha lê 3D & lõi đa diện',
        badge: curTheme === 'default' ? 'Đang hiển thị' : 'Trải nghiệm 3D',
        run: () => switchWorldLive('default')
      },
      {
        group: 'Thế giới 3D & Bốn mùa trực tiếp',
        icon: '🎄',
        title: 'Giáng Sinh An Lành 3D · Cây Thông Tuyết & Tuần Lộc',
        sub: 'Bão tuyết pha lê 3 lớp, nệm tuyết 3D, hộp quà & bộ bài Noel',
        badge: curTheme === 'noel' ? 'Đang hiển thị' : 'Lễ hội 3D',
        run: () => switchWorldLive('noel')
      },
      {
        group: 'Thế giới 3D & Bốn mùa trực tiếp',
        icon: '🧧',
        title: 'Tết Nguyên Đán · Xuân Phú Quý & Pháo Hoa 3D',
        sub: 'Đèn kéo quân lụa đỏ nút Cát Tường, Múa Lân, đào mai & bộ bài Tết',
        badge: curTheme === 'tet' ? 'Đang hiển thị' : 'Lễ hội 3D',
        run: () => switchWorldLive('tet')
      },
      {
        group: 'Thế giới 3D & Bốn mùa trực tiếp',
        icon: '🏮',
        title: 'Tết Trung Thu · Đêm Trăng Rằm & Đèn Ông Sao 3D',
        sub: 'Trăng rằm hố thiên thạch, sóng nước vàng, Cây Đa, Thỏ Ngọc & bộ bài Cung Trăng',
        badge: curTheme === 'trungthu' ? 'Đang hiển thị' : 'Lễ hội 3D',
        run: () => switchWorldLive('trungthu')
      },
      {
        group: 'Thế giới 3D & Bốn mùa trực tiếp',
        icon: '🎃',
        title: 'Halloween · Đêm Hội Huyền Bí & Lâu Đài 3D',
        sub: 'Bí ngô khắc nổi ánh nến, lửa Ma Trơi 3D, sương tím & bộ bài Gothic',
        badge: curTheme === 'halloween' ? 'Đang hiển thị' : 'Lễ hội 3D',
        run: () => switchWorldLive('halloween')
      },
      {
        group: 'Thế giới 3D & Bốn mùa trực tiếp',
        icon: '🌸',
        title: 'Bốn Mùa Vũ Trụ · Mùa Xuân Đào Ngọc',
        sub: 'Cánh hoa anh đào bay 3D & sắc hồng ngọc lục bảo',
        badge: curTheme === 'default' && curSeason === 'xuan' ? 'Đang hiển thị' : 'Mùa Xuân',
        run: () => switchWorldLive('default', 'xuan')
      },
      {
        group: 'Thế giới 3D & Bốn mùa trực tiếp',
        icon: '☀️',
        title: 'Bốn Mùa Vũ Trụ · Mùa Hạ Nắng Vàng Đại Dương',
        sub: 'Đom đóm ánh dương bay lên 3D & sắc xanh ngọc lam',
        badge: curTheme === 'default' && curSeason === 'ha' ? 'Đang hiển thị' : 'Mùa Hạ',
        run: () => switchWorldLive('default', 'ha')
      },
      {
        group: 'Thế giới 3D & Bốn mùa trực tiếp',
        icon: '🍂',
        title: 'Bốn Mùa Vũ Trụ · Mùa Thu Lá Phong Hổ Phách',
        sub: 'Lá phong đỏ xoay 3D & ánh cam chiều thu',
        badge: curTheme === 'default' && curSeason === 'thu' ? 'Đang hiển thị' : 'Mùa Thu',
        run: () => switchWorldLive('default', 'thu')
      },
      {
        group: 'Thế giới 3D & Bốn mùa trực tiếp',
        icon: '❄️',
        title: 'Bốn Mùa Vũ Trụ · Mùa Đông Tinh Thể Băng',
        sub: 'Hoa tuyết 6 cạnh xoay 3D & sắc lam ngân hà',
        badge: curTheme === 'default' && curSeason === 'dong' ? 'Đang hiển thị' : 'Mùa Đông',
        run: () => switchWorldLive('default', 'dong')
      },

      // 2. Procedural Ambient 3D Audio & Quick Experience Controls
      {
        group: 'Âm thanh không gian & Trợ lý AI',
        icon: soundOn ? '🔊' : '🎵',
        title: soundOn ? 'Tắt Âm Thanh Không Gian 3D' : 'Bật Âm Thanh Không Gian 3D (WebAudio Hòa Âm)',
        sub: ambientAudio.getChord(curTheme).label,
        badge: soundOn ? 'Đang phát' : 'Chạm để bật',
        run: () => ambientAudio.toggle(curTheme)
      },
      {
        group: 'Âm thanh không gian & Trợ lý AI',
        icon: '🤖',
        title: 'Trò chuyện với Tú Space AI & Bản Sao Số (Digital Twin)',
        sub: 'Hỏi đáp dự án, lập trình, dịch thuật hoặc nhắn trực tiếp cho Đỗ Quốc Tú',
        badge: '24/7 AI',
        run: () => document.getElementById('tuspace-ai-fab')?.click()
      },
      {
        group: 'Âm thanh không gian & Trợ lý AI',
        icon: '🎲',
        title: 'Tung Xúc Xắc Định Mệnh 3D Ngay!',
        sub: 'Cuộn xuống Sảnh Giải Trí 3D và tung xúc xắc mở lá bài ngẫu nhiên',
        badge: '3D Physics',
        run: () => {
          document.getElementById('bo-bai')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => document.querySelector('[data-roll-destiny]')?.click(), 380);
        }
      },

      // 3. 7-in-1 Visitor Quick Toolkit & Contact Actions
      {
        group: 'Tiện ích nhanh 7-trong-1 & Hồ sơ',
        icon: '💳',
        title: 'Tạo Thẻ Chuyển Khoản VietQR Napas 247 & Wi-Fi QR',
        sub: 'Xuất thẻ PNG độ nét cao miễn phí ngay trên trình duyệt',
        badge: 'Tiện ích',
        run: () => openVisitorToolkit('qr')
      },
      {
        group: 'Tiện ích nhanh 7-trong-1 & Hồ sơ',
        icon: '🪪',
        title: 'Đóng Dấu Bảo Vệ Ảnh CCCD & Nén Ảnh WebP',
        sub: 'Xử lý 100% cục bộ trên máy bạn — không tải ảnh lên mạng',
        badge: 'Riêng tư',
        run: () => openVisitorToolkit('image')
      },
      {
        group: 'Tiện ích nhanh 7-trong-1 & Hồ sơ',
        icon: '💻',
        title: 'Dev & Data Studio · JSON, JWT, Base64 & SHA-256',
        sub: 'Định dạng JSON, soi JWT Token, băm SHA-256 & tạo UUID v4 tức thì',
        badge: 'Mới · Dev',
        run: () => openVisitorToolkit('dev')
      },
      {
        group: 'Tiện ích nhanh 7-trong-1 & Hồ sơ',
        icon: '📇',
        title: 'Tải Danh Thiếp Liên Hệ Đỗ Quốc Tú (.VCF)',
        sub: 'Lưu nhanh vào danh bạ Điện thoại / Máy tính chỉ với 1 chạm',
        badge: 'vCard',
        run: () => downloadCreatorVCard(typeof getProfileFn === 'function' ? getProfileFn() : {})
      },
      {
        group: 'Tiện ích nhanh 7-trong-1 & Hồ sơ',
        icon: '📄',
        title: 'Mở Hồ Sơ CV Chuyên Nghiệp (In A4 / Lưu PDF)',
        sub: 'Xem bản CV tinh gọn kèm mã QR danh thiếp số',
        badge: 'CV ↗',
        run: () => { location.href = 'cv.html'; }
      },
      {
        group: 'Tiện ích nhanh 7-trong-1 & Hồ sơ',
        icon: '🌐',
        title: 'Chuyển Đổi Ngôn Ngữ Tiếng Việt ↔ English',
        sub: 'Đổi tức thì toàn bộ giao diện song ngữ VI / EN',
        badge: (document.documentElement.lang || 'vi').toUpperCase(),
        run: () => document.getElementById('lang-toggle')?.click()
      },

      // 4. Direct 6 Royal Deck Games
      {
        group: 'Sảnh 6 Lá Bài Hoàng Gia 3D',
        icon: '♟️',
        title: 'Lá Bài I · Cờ Chiến Thuật, Dò Mìn, Ghép Tranh & Thả Ngọc',
        sub: '4 trò chơi bàn gỗ & đá cẩm thạch đấu trí với Tú AI',
        badge: 'Lá I',
        run: () => launchDeckGame('king')
      },
      {
        group: 'Sảnh 6 Lá Bài Hoàng Gia 3D',
        icon: '🃏',
        title: 'Lá Bài II · Sòng Bài Hoàng Gia & Bầu Cua 3D',
        sub: 'Xì Dách 21, Bầu Cua Hoàng Gia & Cao Thấp chuỗi thắng',
        badge: 'Lá II',
        run: () => launchDeckGame('ace')
      },
      {
        group: 'Sảnh 6 Lá Bài Hoàng Gia 3D',
        icon: '🔮',
        title: 'Lá Bài III · Bẫy Tư Duy, Ảo Giác & Quả Cầu Đọc Tâm Trí',
        sub: 'Thử thách phản xạ logic & toán học thần giao cách cảm',
        badge: 'Lá III',
        run: () => launchDeckGame('mind')
      },
      {
        group: 'Sảnh 6 Lá Bài Hoàng Gia 3D',
        icon: '🕵️',
        title: 'Lá Bài IV · Hồ Sơ Thám Tử & Phá Án Ngoại Phạm',
        sub: 'Khám nghiệm hiện trường, đối chiếu chứng cứ & chỉ mặt hung thủ',
        badge: 'Lá IV',
        run: () => launchDeckGame('detective')
      },
      {
        group: 'Sảnh 6 Lá Bài Hoàng Gia 3D',
        icon: '🗝️',
        title: 'Lá Bài V · Bảo Tàng Mật Mã, Tinh Mắt & Khóa Ngọc Cryptex',
        sub: 'Đuổi hình bắt chữ, tìm 3 điểm khác biệt & giải ma trận IQ 3×3',
        badge: 'Lá V',
        run: () => launchDeckGame('riddle')
      },
      {
        group: 'Quản trị hệ thống (Quyền Admin)',
        icon: '⚙️',
        title: 'Mở Trang Quản Trị Hệ Thống (Admin Studio)',
        sub: 'Quản lý tài khoản, lịch hẹn, giao diện 3D mặc định & cài đặt toàn trang',
        badge: 'Admin',
        run: () => { location.href = 'app.html#admin'; }
      },
      {
        group: 'Quản trị hệ thống (Quyền Admin)',
        icon: '📝',
        title: 'Chỉnh Sửa Hồ Sơ, Dự Án, Kỹ Năng & CV',
        sub: 'Cập nhật ảnh đại diện 3D, nội dung trang chủ & hồ sơ công khai',
        badge: 'Owner',
        run: () => { location.href = 'app.html#profile'; }
      },
      {
        group: 'Sảnh 6 Lá Bài Hoàng Gia 3D',
        icon: '👑',
        title: 'Lá Bài VI · Đấu Trường Tri Thức 15 Tầng Tháp',
        sub: '3 quyền trợ giúp hoàng gia chinh phục đỉnh tháp tri thức',
        badge: 'Lá VI',
        run: () => launchDeckGame('legend')
      }
    ];
  }

  const modal = document.createElement('div');
  modal.id = 'tuspace-cmdk';
  modal.className = 'cmdk-overlay';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Bảng điều khiển Quản trị Admin · Tú Space Spotlight 3D');
  modal.innerHTML = `
    <div class="cmdk-box glass">
      <header class="cmdk-head">
        <svg class="cmdk-search-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"/><path d="m20 20-3.8-3.8"/></svg>
        <input type="text" id="cmdk-input" class="cmdk-input" autocomplete="off" spellcheck="false" placeholder="Bảng điều khiển Admin: Đổi & lưu 9 thế giới 3D, âm thanh, quản trị...">
        <button type="button" class="cmdk-save-pill" id="cmdk-save-global" title="Lưu giao diện 3D đang xem áp dụng cho toàn bộ khách truy cập">💾 Lưu toàn trang</button>
        <button type="button" class="cmdk-audio-pill" id="cmdk-audio-toggle" title="Bật/tắt âm thanh không gian 3D">🎵 Âm thanh 3D</button>
        <kbd class="cmdk-esc" data-cmdk-close title="Đóng (Esc)">ESC</kbd>
      </header>
      <div class="cmdk-quick-worlds" id="cmdk-world-strip" aria-label="Đổi nhanh thế giới 3D (Quyền Admin)"></div>
      <div class="cmdk-list" id="cmdk-list" role="listbox"></div>
      <footer class="cmdk-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> Di chuyển · <kbd>Enter</kbd> Mở ngay · <kbd>Ctrl</kbd>+<kbd>K</kbd> Bật/Tắt</span>
        <span class="cmdk-foot-brand">🔒 Quyền Admin · Tú Space Spotlight 3D</span>
      </footer>
    </div>
  `;
  document.body.append(modal);

  const inputEl = modal.querySelector('#cmdk-input');
  const listEl = modal.querySelector('#cmdk-list');
  const worldStripEl = modal.querySelector('#cmdk-world-strip');
  const audioBtn = modal.querySelector('#cmdk-audio-toggle');
  const saveBtn = modal.querySelector('#cmdk-save-global');

  const QUICK_WORLDS = [
    ['default', '', '✨ Vũ Trụ'],
    ['noel', '', '🎄 Noel 3D'],
    ['tet', '', '🧧 Tết 3D'],
    ['trungthu', '', '🏮 Trung Thu'],
    ['halloween', '', '🎃 Halloween'],
    ['default', 'xuan', '🌸 Xuân'],
    ['default', 'ha', '☀️ Hạ'],
    ['default', 'thu', '🍂 Thu'],
    ['default', 'dong', '❄️ Đông']
  ];

  function renderWorldStrip() {
    const curTheme = document.documentElement.dataset.eventTheme || 'default';
    const curSeason = document.documentElement.dataset.season || 'dong';
    worldStripEl.innerHTML = QUICK_WORLDS.map(([ev, sea, label]) => {
      const isAct = sea ? (curTheme === 'default' && curSeason === sea) : (curTheme === ev && !sea);
      return `<button type="button" class="cmdk-world-chip ${isAct ? 'active' : ''}" data-cmdk-ev="${ev}" data-cmdk-sea="${sea}">${label}</button>`;
    }).join('');
    if (audioBtn) {
      audioBtn.classList.toggle('active', ambientAudio.playing);
      audioBtn.textContent = ambientAudio.playing ? '🔊 Đang phát 3D' : '🎵 Âm thanh 3D';
    }
    if (saveBtn) {
      saveBtn.disabled = saveStateLabel === 'saving';
      saveBtn.classList.toggle('is-saved', saveStateLabel === 'saved');
      saveBtn.textContent = saveStateLabel === 'saving'
        ? '⏳ Đang lưu...'
        : saveStateLabel === 'saved'
        ? '✓ Đã lưu toàn trang'
        : saveStateLabel === 'error'
        ? '⚠ Chưa lưu được'
        : '💾 Lưu toàn trang';
    }
  }

  function renderList() {
    const allCmds = getCommands();
    const q = stripViAccents(query).toLowerCase().trim();
    filtered = q
      ? allCmds.filter(c => stripViAccents(`${c.title} ${c.sub} ${c.group} ${c.badge}`).toLowerCase().includes(q))
      : allCmds;
    if (selectedIdx >= filtered.length) selectedIdx = 0;

    if (!filtered.length) {
      listEl.innerHTML = `<div class="cmdk-empty">Không tìm thấy lệnh khớp với “${esc(query)}” — hãy thử gõ <b>Noel</b>, <b>Tết</b>, <b>Quản trị</b>, <b>JSON</b> hoặc <b>Caro</b>.</div>`;
      return;
    }

    let lastGroup = '';
    const html = [];
    filtered.forEach((item, idx) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        html.push(`<div class="cmdk-group-title">${esc(item.group)}</div>`);
      }
      html.push(`
        <button type="button" class="cmdk-item ${idx === selectedIdx ? 'is-selected' : ''}" role="option" aria-selected="${idx === selectedIdx}" data-cmdk-idx="${idx}">
          <span class="cmdk-item-ico" aria-hidden="true">${item.icon}</span>
          <span class="cmdk-item-body">
            <strong>${esc(item.title)}</strong>
            <small>${esc(item.sub)}</small>
          </span>
          <span class="cmdk-item-badge">${esc(item.badge)}</span>
        </button>
      `);
    });
    listEl.innerHTML = html.join('');
    const activeEl = listEl.querySelector('.cmdk-item.is-selected');
    activeEl?.scrollIntoView?.({ block: 'nearest' });
  }

  function open() {
    if (!adminAuthorized) return;
    modal.hidden = false;
    modal.classList.add('open');
    query = '';
    selectedIdx = 0;
    if (inputEl) inputEl.value = '';
    renderWorldStrip();
    renderList();
    setTimeout(() => inputEl?.focus(), 30);
  }

  function close() {
    if (modal.hidden) return;
    modal.classList.remove('open');
    modal.hidden = true;
  }

  function executeIndex(idx) {
    if (!adminAuthorized) return;
    const cmd = filtered[idx];
    if (!cmd) return;
    close();
    cmd.run();
  }

  openCmdkFn = open;
  closeCmdkFn = close;

  inputEl?.addEventListener('input', e => {
    query = e.target.value || '';
    selectedIdx = 0;
    renderList();
  });

  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.closest('[data-cmdk-close]')) {
      close();
      return;
    }
    if (!adminAuthorized) {
      close();
      return;
    }
    const worldChip = e.target.closest('[data-cmdk-ev]');
    if (worldChip) {
      switchWorldLive(worldChip.dataset.cmdkEv, worldChip.dataset.cmdkSea || undefined);
      renderWorldStrip();
      renderList();
      return;
    }
    if (e.target.closest('#cmdk-save-global')) {
      saveThemeGlobally();
      return;
    }
    if (e.target.closest('#cmdk-audio-toggle')) {
      const curTheme = document.documentElement.dataset.eventTheme || 'default';
      ambientAudio.toggle(curTheme);
      renderWorldStrip();
      renderList();
      return;
    }
    const itemBtn = e.target.closest('[data-cmdk-idx]');
    if (itemBtn) {
      executeIndex(Number(itemBtn.dataset.cmdkIdx));
    }
  });

  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-open-cmdk]');
    if (trigger) {
      e.preventDefault();
      if (!adminAuthorized) return;
      open();
    }
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      if (!adminAuthorized) return;
      e.preventDefault();
      if (modal.hidden) open();
      else close();
      return;
    }
    if (modal.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length) {
        selectedIdx = (selectedIdx + 1) % filtered.length;
        renderList();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length) {
        selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
        renderList();
      }
    } else if (e.key === 'Enter' && filtered.length) {
      if (document.activeElement === inputEl || document.activeElement?.closest('.cmdk-list')) {
        e.preventDefault();
        executeIndex(selectedIdx);
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ambientAudio.ctx && ambientAudio.ctx.state === 'running') {
      ambientAudio.ctx.suspend().catch(() => {});
    } else if (!document.hidden && ambientAudio.playing && ambientAudio.ctx && ambientAudio.ctx.state === 'suspended') {
      ambientAudio.ctx.resume().catch(() => {});
    }
  });

  window.addEventListener('tuspace:ambient-changed', () => {
    if (!modal.hidden) renderWorldStrip();
  });
}
