/* Parallax countryside for the Maraton runner (after the original photo: blue sky, hazy hills,
   green meadow, oak trees, a dirt path with pebbles). Everything is drawn once as pixel-art tiles
   (1 pixel = P world units, no smoothing), then each layer scrolls at its own speed:
     sky 0 · clouds 0.03 · mountains 0.08 · hills 0.2 · trees 0.5 · path 1 · foreground 1.4
   Usage:  const scene = makeScene();  scene.draw(ctx, viewW, viewH, groundY, distance, seconds)  */
(function(){
const P = 3, TW = 480;                       // pixel size in world units, tile width in pixels
const WASH = .3;                             // how much lighter the background is drawn (0 = as painted)
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// periodic ridge: sum of sines whose periods divide the tile, so tiles join without a seam
function ridge(r, parts){ const ph = parts.map(() => r() * Math.PI * 2);
  return x => parts.reduce((s, [k, a], i) => s + a * Math.sin(2 * Math.PI * k * x / TW + ph[i]), 0); }
function tile(h){ const c = document.createElement('canvas'); c.width = TW; c.height = h; return [c, c.getContext('2d')]; }
const px = (g, col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

// a round blob (canopy, bush, cloud) shaded from the top-left, with a dithered edge between tones
function blob(g, cx, cy, circles, tones, r){
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [dx, dy, rr] of circles){ x0 = Math.min(x0, cx + dx - rr); x1 = Math.max(x1, cx + dx + rr); y0 = Math.min(y0, cy + dy - rr); y1 = Math.max(y1, cy + dy + rr); }
  const R = Math.max(x1 - x0, y1 - y0) / 2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++){
    let inside = false, edge = false;
    for (const [dx, dy, rr] of circles){ const d = Math.hypot(x - cx - dx, y - cy - dy); if (d <= rr){ inside = true; if (d > rr - 1.2) edge = true; } }
    if (!inside) continue;
    // light: towards the top-left of the whole blob
    let l = (-(x - mx) * .55 - (y - my) * .85) / R + (r() - .5) * .25;
    let k = l > .45 ? 3 : l > .05 ? 2 : l > -.45 ? 1 : 0;
    if (Math.abs(l - .45) < .07 || Math.abs(l - .05) < .07 || Math.abs(l + .45) < .07) k = ((x + y) & 1) ? k : Math.max(0, k - 1);
    if (edge && k > 0 && tones.outline) k = -1;
    px(g, k < 0 ? tones.outline : tones.c[k], ((x % TW) + TW) % TW, y);
  }
}

// a pixel cloud: a big middle puff, smaller puffs either side, cut flat along `base`
function cloud(g, cx, base, w, r){
  const R = w * .3, puffs = [[0, -R * .5, R], [-w * .27, -R * .1, R * .72], [w * .26, -R * .15, R * .78]];
  if (r() < .7) puffs.push([-w * .43, R * .2, R * .45]);
  if (r() < .7) puffs.push([w * .42, R * .2, R * .5]);
  if (r() < .5) puffs.push([w * .1 * (r() < .5 ? -1 : 1), -R * 1.05, R * .55]);
  const inside = (x, y) => y <= base && puffs.some(([dx, dy, rr]) => Math.hypot(x - cx - dx, y - base + R * .55 - dy) <= rr);
  const x0 = Math.floor(cx - w * .7), x1 = Math.ceil(cx + w * .7), y0 = Math.floor(base - R * 2.6);
  for (let y = y0; y <= base; y++) for (let x = x0; x <= x1; x++){
    if (!inside(x, y)) continue;
    // light from the nearest puff's top, darker towards the base
    let best = -1e9, ly = 0;
    for (const [dx, dy, rr] of puffs){ const ux = (x - cx - dx) / rr, uy = (y - base + R * .55 - dy) / rr, m = 1 - Math.hypot(ux, uy); if (m > best){ best = m; ly = -uy * .85 - ux * .25; } }
    const low = (y - (base - R * .9)) / (R * .9);                  // 0 above the lower band, 1 at the base
    let l = ly - Math.max(0, low) * .9;
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    let col;
    if (y >= base - 1) col = '#c7dbef';
    else if (edge) col = l > 0 ? '#e3eef9' : '#cfe1f3';
    else {
      const t = l > .45 ? 3 : l > -.05 ? 2 : l > -.55 ? 1 : 0;
      const near = Math.abs(l - .45) < .06 || Math.abs(l + .05) < .06 || Math.abs(l + .55) < .06;
      col = ['#d4e4f4', '#e8f1fa', '#f7fbfe', '#ffffff'][near && ((x + y) & 1) ? Math.max(0, t - 1) : t];
    }
    px(g, col, ((x % TW) + TW) % TW, y);
  }
}

function build(){
  const r = rng(912);
  const L = {};

  /* clouds: 4 per tile, spaced so they never overlap; puffs on a flat base, lit from above */
  { const [c, g] = tile(90);
    for (let i = 0; i < 4; i++){
      const w = 40 + r() * 34, cx = (i + .5) * TW / 4 + (r() - .5) * 24, base = 48 + r() * 30;
      cloud(g, cx, base, w, r);
    }
    L.clouds = {c, f: .03}; }

  /* mountains: two hazy ridges */
  { const H = 80, [c, g] = tile(H);
    const far = ridge(r, [[2, 12], [3, 9], [7, 5], [13, 2.5], [29, 1]]), near = ridge(r, [[1, 9], [4, 8], [9, 4], [21, 1.6]]);
    for (let x = 0; x < TW; x++){
      const hf = 52 + far(x), hn = 30 + near(x);
      for (let y = H - hf; y < H; y++){ const t = (y - (H - hf)) / hf; px(g, t < .12 ? '#b3c4da' : (t < .2 && (x + y) & 1) ? '#b3c4da' : '#a2b6cf', x, Math.floor(y)); }
      for (let y = H - hn; y < H; y++) px(g, (y < H - hn + 2) ? '#9fb39a' : ((x * 7 + y * 3) % 11 === 0 ? '#8ea58c' : '#93a991'), x, Math.floor(y));
    }
    L.mountains = {c, f: .08, base: 34}; }

  /* far hills: rolling fields with tiny trees */
  { const H = 46, [c, g] = tile(H), hh = ridge(r, [[2, 6], [3, 5], [6, 3], [11, 1.5]]);
    const tops = [];
    for (let x = 0; x < TW; x++){
      const h = 24 + hh(x); tops.push(H - h);
      for (let y = Math.floor(H - h); y < H; y++){
        const band = Math.floor((y + x * .25) / 6) % 3;
        px(g, y < H - h + 1 ? '#b7cf7d' : band === 0 ? '#a3c06a' : band === 1 ? '#97b65f' : '#a9c470', x, y);
      }
    }
    for (let i = 0; i < 26; i++){ const x = Math.floor(r() * TW), y = Math.floor(tops[x]);
      px(g, '#5f7f3e', x - 1, y - 3, 3, 3); px(g, '#759653', x - 1, y - 3, 1, 1); px(g, '#4f6a33', x, y, 1, 2); }
    L.hills = {c, f: .2, base: 14}; }

  /* trees: meadow + oaks and bushes, standing just behind the path */
  { const H = 76, [c, g] = tile(H), mead = ridge(r, [[3, 2], [7, 1.2], [16, .6]]);
    const leaf = {c: ['#2f5420', '#3f6b2a', '#56873a', '#78a64c'], outline: '#24401a'};
    const bush = {c: ['#3c6327', '#4e7a31', '#679a40', '#86b55a'], outline: '#2d4d1d'};
    const spots = [0.07, .3, .55, .8].map(v => (v + r() * .08) * TW);
    for (const x of spots){
      const big = r() > .4, s = big ? 8 + r() * 3 : 6 + r() * 2, ty = H - 6;
      // trunk + branches
      for (let y = ty - s * 2.6; y < ty; y++) px(g, (y & 2) ? '#5a3d22' : '#6b4a2b', Math.floor(x - 1), Math.floor(y), 3, 1);
      px(g, '#4a3019', Math.floor(x + 1), Math.floor(ty - s * 2.6), 1, Math.floor(s * 2.6));
      blob(g, x, ty - s * 3, [[0, 0, s], [-s * .9, s * .35, s * .75], [s * .95, s * .3, s * .8], [-s * .3, -s * .55, s * .75], [s * .45, -s * .45, s * .7]], leaf, r);
    }
    for (let i = 0; i < 9; i++){ const x = r() * TW, s = 3 + r() * 3;
      blob(g, x, H - 6 - s * .4, [[0, 0, s], [s * .9, s * .3, s * .7], [-s * .9, s * .3, s * .7]], bush, r); }
    // meadow strip in front of the trunks
    for (let x = 0; x < TW; x++){
      const top = H - 7 + mead(x);
      for (let y = Math.floor(top); y < H; y++) px(g, y < top + 1 ? '#8dba52' : ((x * 3 + y * 5) % 7 === 0 ? '#5f8f34' : '#6e9e3c'), x, y);
      if (r() < .18) px(g, '#9cc85e', x, Math.floor(top) - 1);
    }
    L.trees = {c, f: .5, base: 2}; }

  /* path: grass edge, then sandy dirt with pebbles (the donkey runs on its top) */
  { const H = 40, [c, g] = tile(H);
    for (let x = 0; x < TW; x++) for (let y = 0; y < H; y++){
      const n = r();
      let col = y < 2 ? '#6e9e3c' : y < 4 ? ((x + y) & 1 ? '#6e9e3c' : '#c4a274') : n < .05 ? '#a98457' : n < .09 ? '#dcc19a' : '#c9a77a';
      if (y >= 4 && y < 7 && n < .3) col = '#b8946a';
      px(g, col, x, y);
    }
    for (let i = 0; i < 60; i++){ const x = Math.floor(r() * TW), y = 6 + Math.floor(r() * (H - 9)), w = 1 + Math.floor(r() * 3);
      px(g, '#ece0c8', x, y, w, 1); px(g, '#9c7b52', x, y + 1, w, 1); }
    for (let i = 0; i < 40; i++){ const x = Math.floor(r() * TW); px(g, '#7fae45', x, 0, 1, 1); px(g, '#5c8a2e', x, 1 + Math.floor(r() * 3), 1, 1); }
    L.path = {c, f: 1, fill: '#c9a77a'}; }

  /* foreground: grass tufts and stones low on the screen, moving faster than the path */
  { const H = 16, [c, g] = tile(H);
    for (let i = 0; i < 10; i++){
      const x = Math.floor(r() * TW);
      if (r() < .45){ const w = 5 + Math.floor(r() * 5); blob(g, x, H - 3, [[0, 0, w * .6], [w * .5, 1, w * .45]], {c: ['#9a8f7f', '#b8ae9e', '#d6cebf', '#eee8dc'], outline: '#7d7366'}, r); }
      else for (let k = 0; k < 7; k++){ const h = 4 + Math.floor(r() * 8), xx = x + k - 3;
        px(g, k % 2 ? '#4e7a2a' : '#6f9a3a', xx, H - h, 1, h); px(g, '#a3c45a', xx, H - h, 1, 1); }
    }
    L.front = {c, f: 1.4}; }
  return L;
}

window.makeScene = function(){
  const L = build();
  const SKY = ['#4f95e0', '#5da2e6', '#6cafeb', '#7dbbef', '#90c7f2', '#a5d3f5', '#bcdff7', '#d3eaf9'];
  function layer(ctx, l, y, cam, VW){
    const w = TW * P, h = l.c.height * P;
    let x = -(((cam * l.f) % w) + w) % w;
    for (; x < VW; x += w) ctx.drawImage(l.c, Math.round(x), Math.round(y), w, h);
  }
  return {
    P,
    draw(ctx, VW, VH, GROUND, dist, t = 0){
      ctx.imageSmoothingEnabled = false;
      // sky in hard bands (pixel-art gradient) down to the horizon
      const top = Math.min(0, GROUND - 640), bh = (GROUND - top) / SKY.length;
      SKY.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, Math.floor(top + i * bh), VW, Math.ceil(bh) + 1); });
      const hz = GROUND - 8;                                    // horizon line the far layers sit on
      // clouds: one row over the mountains, more rows when the screen is tall (phone held upright)
      for (let y = Math.max(-12, hz - 230 - L.clouds.c.height * P), k = 0; y > -L.clouds.c.height * P; y -= 300, k++)
        layer(ctx, L.clouds, y, (dist + t * 30) * (1 - k * .25) + k * 700, VW);
      const at = (l, bottom) => layer(ctx, l, bottom - l.c.height * P, dist, VW);   // place by the tile's bottom edge
      at(L.mountains, hz + 20);
      at(L.hills, hz + 30);
      at(L.trees, hz + 14);
      // a light haze over everything behind the path, so the obstacles stand out against it
      ctx.fillStyle = 'rgba(255,255,255,' + WASH + ')'; ctx.fillRect(0, top, VW, GROUND - top);
      // the path, and plain dirt below its tile
      ctx.fillStyle = L.path.fill; ctx.fillRect(0, GROUND - 4, VW, VH - GROUND + 4);
      layer(ctx, L.path, GROUND - 6, dist, VW);
      ctx.fillStyle = 'rgba(255,255,255,' + WASH * .5 + ')'; ctx.fillRect(0, GROUND - 6, VW, VH - GROUND + 6);
      ctx.imageSmoothingEnabled = true;
    },
    // grass and stones in front of everything (only below the running line)
    front(ctx, VW, VH, GROUND, dist){
      ctx.imageSmoothingEnabled = false;
      const y = Math.min(VH - L.front.c.height * P, GROUND + 70);
      if (y > GROUND + 30) layer(ctx, L.front, y, dist, VW);
      ctx.imageSmoothingEnabled = true;
    }
  };
};
})();
