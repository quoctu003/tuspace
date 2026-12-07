// Pure zero-dependency ISO/IEC 18004 QR Code SVG generator (Versions 1–10, Byte Mode, ECC Level L).
const CAPACITIES = [0, 17, 32, 53, 78, 106, 134, 154, 192, 230, 271];
const TOTAL_CODEWORDS = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const EC_PER_BLOCK = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
const NUM_BLOCKS_G1 = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2];
const DATA_CW_G1 = [0, 19, 34, 55, 80, 108, 68, 78, 97, 116, 68];
const NUM_BLOCKS_G2 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2];
const DATA_CW_G2 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 69];
const ALIGN_POS = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50]
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}
const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

function rsGeneratorPoly(degree) {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsComputeRemainder(data, degree) {
  const gen = rsGeneratorPoly(degree);
  const rem = new Uint8Array(degree);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[degree - 1] = 0;
    for (let j = 0; j < degree; j++) rem[j] ^= gfMul(gen[j + 1], factor);
  }
  return rem;
}

export function buildQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || 'https://tuspace.local').slice(0, 265));
  let ver = 1;
  while (ver <= 10 && CAPACITIES[ver] < bytes.length) ver++;
  if (ver > 10) ver = 10;
  const payload = bytes.length > CAPACITIES[ver] ? bytes.slice(0, CAPACITIES[ver]) : bytes;

  const totalDataCw = NUM_BLOCKS_G1[ver] * DATA_CW_G1[ver] + NUM_BLOCKS_G2[ver] * DATA_CW_G2[ver];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, ver <= 9 ? 8 : 16);
  for (const b of payload) pushBits(b, 8);
  const maxBits = totalDataCw * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const dataCw = new Uint8Array(totalDataCw);
  for (let i = 0; i < bits.length / 8; i++) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b];
    dataCw[i] = v;
  }
  for (let i = bits.length / 8, p = 0; i < totalDataCw; i++, p ^= 1) {
    dataCw[i] = p === 0 ? 0xec : 0x11;
  }

  const blocks = [];
  const ecBlocks = [];
  let offset = 0;
  const ecLen = EC_PER_BLOCK[ver];
  for (let i = 0; i < NUM_BLOCKS_G1[ver]; i++) {
    const slice = dataCw.slice(offset, offset + DATA_CW_G1[ver]);
    offset += DATA_CW_G1[ver];
    blocks.push(slice);
    ecBlocks.push(rsComputeRemainder(slice, ecLen));
  }
  for (let i = 0; i < NUM_BLOCKS_G2[ver]; i++) {
    const slice = dataCw.slice(offset, offset + DATA_CW_G2[ver]);
    offset += DATA_CW_G2[ver];
    blocks.push(slice);
    ecBlocks.push(rsComputeRemainder(slice, ecLen));
  }

  const finalCw = [];
  const maxBlockLen = Math.max(...blocks.map(b => b.length));
  for (let i = 0; i < maxBlockLen; i++) {
    for (const blk of blocks) if (i < blk.length) finalCw.push(blk[i]);
  }
  for (let i = 0; i < ecLen; i++) {
    for (const ec of ecBlocks) finalCw.push(ec[i]);
  }

  const size = ver * 4 + 17;
  const modules = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, dark) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    modules[r][c] = dark ? 1 : 0;
    isFunc[r][c] = 1;
  };

  const drawFinder = (r0, c0) => {
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const rr = r0 + dy, cc = c0 + dx;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inOuter = dy >= 0 && dy <= 6 && dx >= 0 && dx <= 6;
        const inRing = dy === 1 || dy === 5 || dx === 1 || dx === 5;
        const inCenter = dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4;
        setFunc(rr, cc, inOuter && (!inRing || inCenter) && (dy === 0 || dy === 6 || dx === 0 || dx === 6 || inCenter));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  const aligns = ALIGN_POS[ver];
  for (let i = 0; i < aligns.length; i++) {
    for (let j = 0; j < aligns.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === aligns.length - 1) || (i === aligns.length - 1 && j === 0)) continue;
      const cr = aligns[i], cc = aligns[j];
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFunc(cr + dy, cc + dx, Math.max(Math.abs(dy), Math.abs(dx)) !== 1);
        }
      }
    }
  }

  for (let i = 0; i <= 8; i++) {
    if (i !== 6) { setFunc(8, i, false); setFunc(i, 8, false); }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  if (ver >= 7) {
    let rem = ver;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const vBits = (ver << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3), b = Math.floor(i / 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  let bitIdx = 0;
  const totalBits = finalCw.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - vert : vert;
        if (!isFunc[r][c] && bitIdx < totalBits) {
          const dark = ((finalCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
          modules[r][c] = dark ? 1 : 0;
          bitIdx++;
        }
      }
    }
  }

  // Apply Mask 0: (r + c) % 2 === 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!isFunc[r][c] && (r + c) % 2 === 0) modules[r][c] ^= 1;
    }
  }

  // Format bits for ECC Level L (01) + Mask 0 (000) => data = 0b01000
  const fmtData = 0b01000;
  let fRem = fmtData;
  for (let i = 0; i < 10; i++) fRem = (fRem << 1) ^ ((fRem >>> 9) * 0x537);
  const fmtBits = ((fmtData << 10) | fRem) ^ 0x5412;
  const fmtBit = i => ((fmtBits >>> i) & 1) !== 0;

  for (let i = 0; i <= 5; i++) setFunc(8, i, fmtBit(i));
  setFunc(8, 7, fmtBit(6));
  setFunc(8, 8, fmtBit(7));
  setFunc(7, 8, fmtBit(8));
  for (let i = 9; i < 15; i++) setFunc(14 - i, 8, fmtBit(i));
  for (let i = 0; i < 8; i++) setFunc(8, size - 1 - i, fmtBit(i));
  for (let i = 8; i < 15; i++) setFunc(size - 15 + i, 8, fmtBit(i));

  return modules;
}

export function renderQrSvg(text, { fg = '#0b1026', bg = '#ffffff', size = 210, rounded = true } = {}) {
  const safeFg = /^#[0-9a-fA-F]{3,8}$/.test(fg) ? fg : '#0b1026';
  const safeBg = /^#[0-9a-fA-F]{3,8}$/.test(bg) ? bg : '#ffffff';
  const mat = buildQrMatrix(text);
  const n = mat.length;
  const quiet = 3;
  const view = n + quiet * 2;
  let path = '';
  const r = rounded ? 0.36 : 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!mat[y][x]) continue;
      const px = x + quiet, py = y + quiet;
      if (r > 0) {
        path += `M${px + r},${py}h${1 - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${1 - 2 * r}a${r},${r} 0 0 1 -${r},${r}h-${1 - 2 * r}a${r},${r} 0 0 1 -${r},-${r}v-${1 - 2 * r}a${r},${r} 0 0 1 ${r},-${r}z`;
      } else {
        path += `M${px},${py}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view} ${view}" width="${Number(size) || 210}" height="${Number(size) || 210}" shape-rendering="geometricPrecision" role="img" aria-label="Mã QR"><rect width="${view}" height="${view}" rx="1.6" fill="${safeBg}"/><path d="${path}" fill="${safeFg}"/></svg>`;
}

export function renderQrCanvas(text, { fg = '#0b1026', bg = '#ffffff', size = 1024, quiet = 4 } = {}) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const safeFg = /^#[0-9a-fA-F]{3,8}$/.test(fg) ? fg : '#0b1026';
  const safeBg = /^#[0-9a-fA-F]{3,8}$/.test(bg) ? bg : '#ffffff';
  const mat = buildQrMatrix(text);
  const n = mat.length;
  const totalModules = n + quiet * 2;
  const scale = Math.max(4, Math.round((Number(size) || 1024) / totalModules));
  const pxSize = totalModules * scale;
  const canvas = document.createElement('canvas');
  canvas.width = pxSize;
  canvas.height = pxSize;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = safeBg;
  ctx.fillRect(0, 0, pxSize, pxSize);
  ctx.fillStyle = safeFg;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (mat[y][x]) {
        ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale);
      }
    }
  }
  return canvas;
}

export function renderQrPngDataUrl(text, opts = {}) {
  if (typeof document === 'undefined') return '';
  const c = renderQrCanvas(text, opts);
  return c && typeof c.toDataURL === 'function' ? c.toDataURL('image/png') : '';
}

export function renderQrImgHtml(text, { fg = '#0b1026', bg = '#ffffff', displaySize = 136 } = {}) {
  const d = Number(displaySize) || 136;
  if (typeof document === 'undefined') return renderQrSvg(text, { fg, bg, size: d });
  const src = renderQrPngDataUrl(text, { fg, bg, size: Math.max(512, d * 4), quiet: 3 });
  if (!src) return renderQrSvg(text, { fg, bg, size: d });
  return `<img src="${src}" width="${d}" height="${d}" alt="Ảnh mã QR" style="width:${d}px;height:${d}px;display:block;border-radius:8px">`;
}
