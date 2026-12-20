// Smooth exercise animations.
// The free exercise GIFs only have ~12 frames at 10 fps, which looks jerky. Here the GIF is decoded in the browser
// and drawn on a canvas at 60 fps, blending each frame into the next, so the movement looks fluid.
// If anything fails (offline and not cached yet, old browser…) the caller falls back to a normal <img>.

/** Decodes a GIF file into full-size RGBA frames: { width, height, frames: [{ data: Uint8ClampedArray, delay }] } */
export function decodeGif(buf) {
  const b = new Uint8Array(buf);
  let p = 0;
  const u8 = () => b[p++];
  const u16 = () => { const v = b[p] | (b[p + 1] << 8); p += 2; return v; };
  const sig = String.fromCharCode(...b.subarray(0, 6));
  if (sig !== 'GIF87a' && sig !== 'GIF89a') throw new Error('Not a GIF');
  p = 6;
  const width = u16(), height = u16();
  const packed = u8(); u8(); u8(); // background index, aspect ratio
  const readTable = (n) => { const t = b.subarray(p, p + n * 3); p += n * 3; return t; };
  const gct = packed & 0x80 ? readTable(1 << ((packed & 7) + 1)) : null;
  const subBlocks = () => {
    const parts = []; let len = 0;
    for (let n = u8(); n; n = u8()) { parts.push(b.subarray(p, p + n)); len += n; p += n; }
    const out = new Uint8Array(len); let o = 0;
    for (const x of parts) { out.set(x, o); o += x.length; }
    return out;
  };
  const canvas = new Uint8ClampedArray(width * height * 4);
  const frames = [];
  let gce = { disposal: 0, delay: 100, trans: -1 };
  let prev = null; // { disposal, x, y, w, h, saved }
  while (p < b.length) {
    const block = u8();
    if (block === 0x3B) break; // trailer
    if (block === 0x21) { // extension
      const label = u8();
      if (label === 0xF9) {
        u8(); const pk = u8(); const delay = u16() * 10; const ti = u8(); u8();
        gce = { disposal: (pk >> 2) & 7, delay: delay || 100, trans: pk & 1 ? ti : -1 };
      } else subBlocks();
      continue;
    }
    if (block !== 0x2C) break; // unknown block: stop with what we have
    const x = u16(), y = u16(), w = u16(), h = u16(), ip = u8();
    const table = ip & 0x80 ? readTable(1 << ((ip & 7) + 1)) : gct;
    const interlaced = !!(ip & 0x40);
    const minCode = u8();
    const idx = lzw(minCode, subBlocks(), w * h);
    // dispose of the previous frame
    if (prev) {
      if (prev.disposal === 2) clearRect(canvas, width, prev.x, prev.y, prev.w, prev.h);
      else if (prev.disposal === 3 && prev.saved) canvas.set(prev.saved);
    }
    const saved = gce.disposal === 3 ? canvas.slice() : null;
    const rows = interlaced ? interlaceRows(h) : null;
    for (let r = 0; r < h; r++) {
      const dy = y + (rows ? rows[r] : r); if (dy >= height) continue;
      for (let c = 0; c < w; c++) {
        const ci = idx[r * w + c]; if (ci === gce.trans) continue;
        const dx = x + c; if (dx >= width) continue;
        const o = (dy * width + dx) * 4, t = ci * 3;
        canvas[o] = table[t]; canvas[o + 1] = table[t + 1]; canvas[o + 2] = table[t + 2]; canvas[o + 3] = 255;
      }
    }
    frames.push({ data: canvas.slice(), delay: gce.delay });
    prev = { disposal: gce.disposal, x, y, w, h, saved };
    gce = { disposal: 0, delay: 100, trans: -1 };
  }
  if (!frames.length) throw new Error('GIF has no frames');
  return { width, height, frames };
}

function clearRect(buf, W, x, y, w, h) {
  for (let r = y; r < y + h; r++) buf.fill(0, (r * W + x) * 4, (r * W + x + w) * 4);
}
function interlaceRows(h) {
  const rows = []; // rows[i] = real row of the i-th stored row
  for (const [start, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let r = start; r < h; r += step) rows.push(r);
  return rows;
}
function lzw(minSize, data, count) {
  const out = new Uint8Array(count);
  const clear = 1 << minSize, eoi = clear + 1;
  const prefix = new Int16Array(4096), suffix = new Uint8Array(4096), stack = new Uint8Array(4097);
  for (let i = 0; i < clear; i++) { prefix[i] = -1; suffix[i] = i; }
  let size = minSize + 1, mask = (1 << size) - 1, next = eoi + 1;
  let old = -1, first = 0, bits = 0, datum = 0, p = 0, op = 0;
  while (op < count) {
    while (bits < size) { if (p >= data.length) return out; datum |= data[p++] << bits; bits += 8; }
    let code = datum & mask; datum >>= size; bits -= size;
    if (code === clear) { size = minSize + 1; mask = (1 << size) - 1; next = eoi + 1; old = -1; continue; }
    if (code === eoi) break;
    if (old === -1) { out[op++] = suffix[code]; old = first = code; continue; }
    const inCode = code; let sp = 0;
    if (code >= next) { stack[sp++] = first; code = old; }
    while (code > eoi) { stack[sp++] = suffix[code]; code = prefix[code]; }
    first = suffix[code]; stack[sp++] = first;
    if (next < 4096) { prefix[next] = old; suffix[next] = first; next++; if (next > mask && size < 12) { size++; mask = (1 << size) - 1; } }
    old = inCode;
    while (sp > 0 && op < count) out[op++] = stack[--sp];
  }
  return out;
}

// ───────── player ─────────
const loaded = new Map(); // url → Promise<{ w, h, frames: [{ img: canvas, delay }], total }>
function load(url) {
  if (!loaded.has(url)) {
    const pr = fetch(url, { mode: 'cors' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(buf => {
      const g = decodeGif(buf);
      const frames = g.frames.map(f => {
        const c = document.createElement('canvas'); c.width = g.width; c.height = g.height;
        c.getContext('2d').putImageData(new ImageData(f.data, g.width, g.height), 0, 0);
        return { img: c, delay: f.delay };
      });
      return { w: g.width, h: g.height, frames, total: frames.reduce((n, f) => n + f.delay, 0) };
    });
    pr.catch(() => loaded.delete(url)); // allow a retry next time
    loaded.set(url, pr);
  }
  return loaded.get(url);
}

const players = new Set();
let raf = 0;
const io = typeof IntersectionObserver !== 'undefined'
  ? new IntersectionObserver(es => es.forEach(e => { e.target._visible = e.isIntersecting; }), { rootMargin: '100px' }) : null;

/** How long the blend into the next frame lasts. Long "hold" frames stay still, then blend at the end. */
const BLEND_MS = 110;

function frameAt(g, t) {
  let acc = 0;
  for (let i = 0; i < g.frames.length; i++) {
    const d = g.frames[i].delay;
    if (t < acc + d) {
      const into = t - acc, blend = Math.min(d, BLEND_MS);
      return { i, a: into > d - blend ? (into - (d - blend)) / blend : 0 };
    }
    acc += d;
  }
  return { i: g.frames.length - 1, a: 0 };
}

function draw(pl, now) {
  const { g, ctx, cv } = pl;
  const { i, a } = frameAt(g, (now - pl.t0) % g.total);
  const nextF = g.frames[(i + 1) % g.frames.length].img;
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(g.frames[i].img, 0, 0, cv.width, cv.height);
  if (a > 0) { ctx.globalAlpha = a * a * (3 - 2 * a); ctx.drawImage(nextF, 0, 0, cv.width, cv.height); } // smoothstep blend
}

function loop(now) {
  raf = 0;
  for (const pl of players) {
    if (!pl.cv.isConnected) { players.delete(pl); io && io.unobserve(pl.cv); continue; }
    if (pl.cv._visible === false || document.hidden) continue;
    draw(pl, now);
  }
  if (players.size) raf = requestAnimationFrame(loop);
}

/** Turns every <div class="anim" data-gif="url"> inside root into a smooth canvas animation. */
export function hydrate(root) {
  root.querySelectorAll('.anim[data-gif]:not([data-ready])').forEach(el => {
    el.dataset.ready = '1';
    const url = el.dataset.gif;
    load(url).then(g => {
      if (!el.isConnected) return;
      const cv = document.createElement('canvas');
      const scale = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 2)));
      cv.width = g.w * scale; cv.height = g.h * scale;
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      const pl = { g, cv, ctx, t0: performance.now() };
      el.querySelectorAll('img').forEach(x => x.remove());
      el.prepend(cv); el.classList.add('smooth');
      draw(pl, performance.now());
      players.add(pl); io && io.observe(cv);
      if (!raf) raf = requestAnimationFrame(loop);
    }).catch(() => { /* the <img> already in the element stays as the fallback */ });
  });
}
