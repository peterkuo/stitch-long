// Original geometric app icon for stitch-long: two overlapping screenshot frames joined cleanly.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}
function inRoundedRect(x, y, rx, ry, rw, rh, r) {
  const cx = Math.max(rx + r, Math.min(x, rx + rw - r));
  const cy = Math.max(ry + r, Math.min(y, ry + rh - r));
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = 0x2f5d50;       // calm deep ink green
  const paper = 0xf4f2ec;    // warm paper cream
  const softPaper = 0xdbe5e0; // subtle inner card fill
  const seam = 0x8fb0a4;     // stitch seam dashed accent
  const stroke = n * 0.044;

  for (let y = 0; y < n; y++) {
    const rowOffset = y * (n * 3 + 1);
    data[rowOffset] = 0;
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let color = bg;

      // Tall stitched frame silhouette
      const fx = n * 0.255, fy = n * 0.14, fw = n * 0.49, fh = n * 0.72, fr = n * 0.075;
      const outerFrame = inRoundedRect(px, py, fx, fy, fw, fh, fr);
      const innerFrame = inRoundedRect(px, py, fx + stroke, fy + stroke, fw - stroke * 2, fh - stroke * 2, Math.max(1, fr - stroke * 0.6));

      if (outerFrame && !innerFrame) {
        color = paper;
      } else if (innerFrame) {
        // Upper screenshot block lines
        const bar1 = py >= n * 0.24 && py <= n * 0.295 && px >= n * 0.34 && px <= n * 0.58;
        const bar2 = py >= n * 0.34 && py <= n * 0.39 && px >= n * 0.34 && px <= n * 0.66;
        // Middle stitched seam dashes
        const seamY = py >= n * 0.482 && py <= n * 0.518;
        const dashPhase = ((px - n * 0.19) / (n * 0.095));
        const inDash = seamY && dashPhase >= 0 && px <= n * 0.81 && (dashPhase % 1) < 0.6;
        // Lower screenshot block lines
        const bar3 = py >= n * 0.60 && py <= n * 0.65 && px >= n * 0.34 && px <= n * 0.64;
        const bar4 = py >= n * 0.695 && py <= n * 0.745 && px >= n * 0.34 && px <= n * 0.54;

        if (bar1 || bar2 || bar3 || bar4) color = softPaper;
        else if (inDash) color = paper;
      }

      // Extending dashed seam tabs left and right of the frame
      const seamLineY = py >= n * 0.482 && py <= n * 0.518;
      if (!outerFrame && seamLineY && ((px >= n * 0.16 && px <= n * 0.225) || (px >= n * 0.775 && px <= n * 0.84))) {
        color = seam;
      }

      data.writeUIntBE(color, rowOffset + 1 + x * 3, 3);
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated stitch-long icons (180, 192, 512)');
