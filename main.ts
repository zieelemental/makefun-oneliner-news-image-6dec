// Today's News in One Image — Sunday 6 December 2026.
// Draws a newspaper front page entirely in code: a tiny software rasterizer
// (rects, lines, circles, polygons, bitmap-font text) writes a 1024x1024 RGB
// canvas, which is encoded to PNG with node:zlib. Standard library only,
// no network, no randomness, no clock: two runs produce identical bytes.
//
// Run locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Stories were researched from live reporting on 6 December 2026 (UTC) and
// are baked into the source below, each with its named source and the date
// 6 December 2026. Older news appears only in the clearly labelled
// "YESTERDAY" box.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { FONTS, type Font } from './fonts.ts';

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
const canvas = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const PAPER: RGB = [247, 242, 229];
const INK: RGB = [24, 24, 22];
const RED: RGB = [163, 22, 33];
const NAVY: RGB = [31, 58, 95];
const GREY: RGB = [90, 86, 76];
const LIGHT: RGB = [232, 225, 207];
const WHITE: RGB = [255, 255, 255];

function fill(r: RGB): void {
  for (let i = 0; i < W * H; i++) {
    canvas[i * 3] = r[0];
    canvas[i * 3 + 1] = r[1];
    canvas[i * 3 + 2] = r[2];
  }
}

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  canvas[i] = c[0];
  canvas[i + 1] = c[1];
  canvas[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) px(xx, yy, c);
  }
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  rect(x, y, t, h, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) px(cx + x, cy + y, c);
  }
}

function ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) {
      px(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = -ry; y <= ry; y++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
    for (let x = -half; x <= half; x++) px(cx + x, cy + y, c);
  }
}

// Scanline polygon fill.
function poly(points: Array<[number, number]>, c: RGB): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of points) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % points.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) px(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- text
function glyphBits(b64: string): Uint8Array {
  const buf = Buffer.from(b64, 'base64');
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}

function textWidth(font: Font, s: string): number {
  let w = 0;
  for (const ch of s) {
    const g = font.glyphs[ch] ?? font.glyphs[' '];
    if (g) w += g.adv;
  }
  return w;
}

function drawText(font: Font, s: string, x: number, baselineY: number, c: RGB): number {
  let cx = Math.round(x);
  for (const ch of s) {
    const g = font.glyphs[ch] ?? font.glyphs[' '];
    if (!g) continue;
    const bits = glyphBits(g.data);
    const gx = cx + g.xoff;
    const gy = Math.round(baselineY) + g.yoff;
    for (let row = 0; row < g.h; row++) {
      for (let col = 0; col < g.w; col++) {
        const byte = bits[(row * g.w + col) >> 3];
        const bit = (byte >> (7 - ((row * g.w + col) & 7))) & 1;
        if (bit) px(gx + col, gy + row, c);
      }
    }
    cx += Math.round(g.adv);
  }
  return cx;
}

function drawTextCentered(font: Font, s: string, cx: number, baselineY: number, c: RGB): void {
  drawText(font, s, cx - textWidth(font, s) / 2, baselineY, c);
}

function wrap(font: Font, s: string, maxW: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const trial = cur ? cur + ' ' + word : word;
    if (textWidth(font, trial) <= maxW || !cur) {
      cur = trial;
    } else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawPara(font: Font, s: string, x: number, y: number, maxW: number, leading: number, c: RGB): number {
  const lines = wrap(font, s, maxW);
  let yy = y;
  for (const ln of lines) {
    drawText(font, ln, x, yy, c);
    yy += leading;
  }
  return yy;
}

// ---------------------------------------------------------------- PNG
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(canvas.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- scenes
// Lead illustration: Gambia — ballot drums and marbles under a hot sun.
function sceneGambia(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [214, 226, 232]); // pale sky
  rect(x, y + h - 58, w, 58, [196, 164, 110]); // ground
  // crowd silhouettes
  for (let i = 0; i < 9; i++) {
    const cx = x + 18 + i * 40;
    circle(cx, y + h - 52, 7, [74, 66, 58]);
    rect(cx - 6, y + h - 46, 12, 30, [74, 66, 58]);
  }
  // three drums
  const drumCols: RGB[] = [[46, 125, 80], [31, 58, 95], [163, 22, 33]];
  const labels = ['BARROW', 'DARBOE', 'BENSOUDA'];
  for (let i = 0; i < 3; i++) {
    const dx = x + 24 + i * 118;
    const dy = y + 96;
    rect(dx, dy, 96, 118, drumCols[i]);
    ellipse(dx + 48, dy, 48, 12, [255, 255, 255]);
    ellipse(dx + 48, dy, 40, 8, drumCols[i]);
    rect(dx + 38, dy - 26, 20, 26, [120, 110, 96]); // tube
    drawText(FONTS.kicker, labels[i], dx + 48 - textWidth(FONTS.kicker, labels[i]) / 2, dy + 78, WHITE);
  }
  // marbles dropping into the tubes
  const marbleCols: RGB[] = [[255, 255, 255], [232, 178, 74], [120, 200, 220]];
  for (let i = 0; i < 3; i++) {
    circle(x + 24 + i * 118 + 48, y + 44 - i * 6, 7, marbleCols[i]);
    circle(x + 24 + i * 118 + 30, y + 62, 5, marbleCols[(i + 1) % 3]);
  }
}

// Temple gopuram for the Modi story.
function sceneTemple(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [250, 222, 170]);
  circle(x + w - 46, y + 30, 20, [232, 178, 74]);
  const base = y + h - 24;
  rect(x, y + h - 24, w, 24, [196, 164, 110]);
  // main gopuram: stepped tower, sized to fit the frame
  const tx = x + w / 2 - 42;
  const tierH = 14;
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const tw = 84 - i * 12;
    rect(tx + i * 6, base - 24 - i * tierH, tw, tierH, i % 2 ? [176, 84, 52] : [198, 110, 60]);
  }
  const top = base - 24 - tiers * tierH; // tower top
  poly([[tx + 30, top], [tx + 42, top - 12], [tx + 54, top]], [232, 178, 74]);
  line(tx + 42, top - 12, tx + 42, top - 20, INK);
  poly([[tx + 42, top - 20], [tx + 56, top - 15], [tx + 42, top - 10]], RED);
  // side towers
  for (const sx of [x + 22, x + w - 62]) {
    for (let i = 0; i < 3; i++) {
      rect(sx + i * 4, base - 18 - i * 12, 40 - i * 8, 12, [198, 110, 60]);
    }
    poly([[sx + 12, base - 54], [sx + 20, base - 64], [sx + 28, base - 54]], [232, 178, 74]);
  }
  // door
  rect(tx + 34, base - 18, 16, 18, [90, 50, 30]);
}

// Markets: candlesticks, clock and a rising line.
function sceneMarkets(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [24, 38, 58]);
  // grid
  for (let i = 1; i < 5; i++) hline(x + 8, y + i * 28, w - 16, [52, 72, 100]);
  // candlesticks
  const candles: Array<[number, number, number, RGB]> = [
    [26, 88, 118, [46, 160, 90]],
    [62, 70, 96, [200, 60, 60]],
    [98, 58, 92, [46, 160, 90]],
    [134, 76, 104, [46, 160, 90]],
    [170, 44, 78, [46, 160, 90]],
    [206, 30, 62, [46, 160, 90]],
  ];
  for (const [cx, top, bot, col] of candles) {
    line(x + cx + 8, y + top - 10, x + cx + 8, y + bot + 8, col);
    rect(x + cx, y + top, 16, bot - top, col);
  }
  // rising trend line
  line(x + 16, y + 108, x + 90, y + 84, [232, 178, 74]);
  line(x + 90, y + 84, x + 150, y + 92, [232, 178, 74]);
  line(x + 150, y + 92, x + 232, y + 52, [232, 178, 74]);
  // clock showing 9pm
  circle(x + w - 52, y + 34, 24, WHITE);
  ring(x + w - 52, y + 34, 24, INK, 2);
  line(x + w - 52, y + 34, x + w - 52, y + 18, INK);
  line(x + w - 52, y + 34, x + w - 66, y + 34, INK);
  drawText(FONTS.kicker, '9 PM', x + w - 66, y + 66, WHITE);
}

// Derby: stadium, pitch and ball.
function sceneDerby(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [30, 90, 60]);
  // stands
  rect(x, y, w, 42, [58, 58, 66]);
  for (let i = 0; i < 14; i++) {
    circle(x + 14 + i * 21, y + 22, 4, i % 2 ? [232, 178, 74] : [220, 220, 220]);
  }
  // pitch lines
  hline(x, y + 84, w, WHITE, 2);
  ellipse(x + w / 2, y + 84, 60, 16, [30, 90, 60]);
  ring(x + w / 2, y + 84, 30, WHITE, 2);
  // two halves: navy (Spurs) vs red (Arsenal)
  rect(x + 16, y + 104, 60, 26, NAVY);
  rect(x + w - 76, y + 104, 60, 26, RED);
  drawText(FONTS.kicker, 'SPURS', x + 46 - textWidth(FONTS.kicker, 'SPURS') / 2, y + 122, WHITE);
  drawText(FONTS.kicker, 'ARSENAL', x + w - 46 - textWidth(FONTS.kicker, 'ARSENAL') / 2, y + 122, WHITE);
  // ball
  circle(x + w / 2, y + 118, 13, WHITE);
  circle(x + w / 2, y + 118, 4, INK);
  circle(x + w / 2 - 8, y + 112, 2, INK);
  circle(x + w / 2 + 8, y + 112, 2, INK);
  circle(x + w / 2, y + 126, 2, INK);
}

// ---------------------------------------------------------------- page
function rule(y: number, thick: boolean): void {
  hline(28, y, W - 56, INK, thick ? 3 : 1);
}

function sourceLine(s: string, x: number, y: number): void {
  drawText(FONTS.small, s, x, y, GREY);
}

function main(): void {
  fill(PAPER);
  const M = 28; // margin
  const CW = W - 2 * M; // 968

  // Masthead
  drawTextCentered(FONTS.masthead, 'THE SUNDAY GLOBE', W / 2, 76, INK);
  drawText(FONTS.kicker, 'SUNDAY 6 DECEMBER 2026', M, 102, INK);
  drawTextCentered(FONTS.kicker, 'WORLD NEWS IN ONE PAGE', W / 2, 102, INK);
  drawText(FONTS.kicker, 'LATE EDITION', W - M - textWidth(FONTS.kicker, 'LATE EDITION'), 102, INK);
  rule(112, true);
  rule(116, false);

  // ---- Lead story: Gambia
  const leadY = 138;
  const leadTextW = 560;
  const leadImgX = M + leadTextW + 24;
  const leadImgW = CW - leadTextW - 24;
  drawText(FONTS.kicker, 'THE GAMBIA  ·  ELECTION 2026', M, leadY + 14, RED);
  let ly = leadY + 30;
  ly = drawPara(FONTS.lead, 'Gambia waits for its verdict as the count goes on', M, ly + 30, leadTextW, 40, INK);
  ly += 6;
  ly = drawPara(
    FONTS.body,
    'Gambians voted on Saturday in a presidential election, dropping marbles into drums for seven candidates. Incumbent Adama Barrow, seeking a third term, was favoured to win; the electoral commission is expected to announce the result on Sunday night.',
    M, ly + 14, leadTextW, 20, INK,
  );
  ly += 10;
  sourceLine('Source: Reuters  ·  6 December 2026', M, ly + 11);
  // lead illustration
  sceneGambia(leadImgX + 6, leadY + 6, leadImgW - 12, 288);
  // thin border around the illustration
  rect(leadImgX, leadY, leadImgW, 2, INK);
  rect(leadImgX, leadY + 298, leadImgW, 2, INK);
  rect(leadImgX, leadY, 2, 300, INK);
  rect(leadImgX + leadImgW - 2, leadY, 2, 300, INK);
  drawText(FONTS.small, 'Voters drop a marble into the drum of their candidate.  ·  Reuters', leadImgX + 8, leadY + 318, GREY);

  rule(478, true);

  // ---- Three smaller stories
  const cardY = 500;
  const cardW = Math.floor((CW - 32) / 3); // 312
  const cardH = 330;
  const cards: Array<{
    kicker: string; headline: string; body: string; source: string;
    scene: (x: number, y: number, w: number, h: number) => void;
  }> = [
    {
      kicker: 'INDIA  ·  SECURITY',
      headline: 'Modi closes police chiefs\u2019 meet, heads to Madurai',
      body: 'PM Narendra Modi closes the 61st all-India police chiefs\u2019 conference in Tirupati today, then travels to Madurai to pray at the Subramaniya Swami Temple.',
      source: 'Source: Prime Minister\u2019s Office  ·  6 December 2026',
      scene: sceneTemple,
    },
    {
      kicker: 'MARKETS  ·  UNITED STATES',
      headline: 'Wall Street never sleeps: trading goes 23 hours',
      body: 'Nasdaq and NYSE Arca open overnight sessions at 9pm ET tonight, taking US stock trading to 23 hours a day, five days a week.',
      source: 'Source: The Wall Street Journal  ·  6 December 2026',
      scene: sceneMarkets,
    },
    {
      kicker: 'SPORT  ·  PREMIER LEAGUE',
      headline: 'Derby day: leaders Arsenal visit Spurs',
      body: 'Arsenal, four points clear at the top, face Tottenham at 4.30pm GMT in the first north London derby of the season.',
      source: 'Source: Premier League  ·  6 December 2026',
      scene: sceneDerby,
    },
  ];

  for (let i = 0; i < 3; i++) {
    const cx = M + i * (cardW + 16);
    const card = cards[i];
    card.scene(cx, cardY, cardW, 140);
    rect(cx, cardY, cardW, 2, INK);
    rect(cx, cardY + 138, cardW, 2, INK);
    rect(cx, cardY, 2, 140, INK);
    rect(cx + cardW - 2, cardY, 2, 140, INK);
    let cy = cardY + 140 + 20;
    drawText(FONTS.kicker, card.kicker, cx, cy, RED);
    cy += 8;
    cy = drawPara(FONTS.card, card.headline, cx, cy + 20, cardW, 23, INK);
    cy += 2;
    cy = drawPara(FONTS.body, card.body, cx, cy + 14, cardW, 18, INK);
    sourceLine(card.source, cx, cardY + cardH - 4);
    if (i < 2) vline(cx + cardW + 8, cardY, cardH, LIGHT, 1);
  }

  rule(848, true);

  // ---- Yesterday box (clearly labelled background)
  const ybY = 866;
  rect(M, ybY, CW, 78, LIGHT);
  drawText(FONTS.kicker, 'YESTERDAY  ·  5 DECEMBER 2026  —  BACKGROUND, NOT TODAY\u2019S NEWS', M + 12, ybY + 18, RED);
  drawPara(
    FONTS.body,
    'A truck fire in a highway tunnel in Fujian, China, killed 26 people, state media said. The blaze broke out late on Friday in the Jikeng tunnel on the Shenyang\u2013Haikou expressway.',
    M + 12, ybY + 40, CW - 24, 18, INK,
  );
  drawText(FONTS.small, 'Source: CCTV via Saudi Gazette  ·  5 December 2026', M + 12, ybY + 74, GREY);

  // ---- Footer
  rule(962, false);
  drawText(FONTS.small, 'All stories are from Sunday 6 December 2026 (UTC) unless marked. Sources: Reuters · Prime Minister\u2019s Office, India · The Wall Street Journal · Premier League · CCTV.', M, 984, GREY);
  drawText(FONTS.small, 'THE SUNDAY GLOBE  ·  Page 1 of 1', M, 1002, GREY);

  const png = encodePNG();
  const outDir = process.env.OUTPUT_DIR ?? process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, 'entry.png');
  writeFileSync(out, png);
  const kb = (png.length / 1024).toFixed(1);
  console.log(`wrote ${out} (${W}x${H}, ${png.length} bytes, ${kb} KiB)`);
  if (png.length > 1048576) console.error('ERROR: over the 1 MiB cap');
}

main();
