// 낮 → 노을 → 밤 → 포탈 → 네더 → 폐광 → 동굴 → 다시 밖. [사진, 다가갈 지점 x%, y%, 끝 배율, 왼쪽으로 옮길 %]. 마지막 값은 인물이 오른쪽 흐린 영역에 묻히지 않게 해요.
const PHOTOS = [
  ['01', 50, 55, 1.12], ['02', 54, 46, 1.12], ['03', 62, 46, 1.12], ['04', 40, 51, 1.24], ['05', 52, 45, 1.12, 14], ['06', 48, 45, 1.12],
  ['07', 42, 42, 1.12, 14], ['08', 48, 48, 1.12, 12], ['09', 54, 55, 1.12, 14], ['10', 45, 38, 1.12], ['11', 50, 50, 1.12, 12], ['12', 47, 45, 1.2],
];
export const PANEL = 361, EDGE = 240, SHADE = .35;
const HOLD = 10_000, FADE = 2500, BLUR = 28;

// 왼쪽 끝은 거의 선명하고 오른쪽으로 갈수록 두 배씩 흐려지게 다섯 겹을 겹쳐요. 그래서 경계선이 생기지 않아요.
export function ramp(from, to, rgb, max) {
  const stops = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; stops.push(`rgba(${rgb},${(max * t * t * (3 - 2 * t)).toFixed(3)}) ${(from + (to - from) * t).toFixed(1)}px`); }
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

export class Slides {
  constructor(stage, blurs) { this.stage = stage; this.blurs = blurs; this.show(0); }
  load(i) { const img = new Image(); img.alt = ''; img.src = `assets/photos/${PHOTOS[i][0]}.webp`; return img.decode().then(() => img); }

  // 사진마다 흐린 사본을 한 번만 그려 둬요. 화면 위에 거는 블러보다 가볍고 어디서나 똑같이 보여요.
  soften({ img, shift, soft }) {
    soft.forEach((out, i) => {
      const px = BLUR / 2 ** (4 - i), k = i < 2 ? 1 : i < 4 ? .5 : .25, w = Math.round(1280 * (1 + shift / 100) * k), h = Math.round(720 * k), pad = Math.ceil(px * k * 3) + 1;
      const src = document.createElement('canvas'), c = src.getContext('2d'), { naturalWidth: iw, naturalHeight: ih } = img;
      src.width = w + pad * 2; src.height = h + pad * 2;
      const fit = Math.max(w / iw, h / ih), sw = w / fit, sh = h / fit;
      c.imageSmoothingQuality = 'high';
      c.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, pad, pad, w, h);
      c.drawImage(src, pad, pad, 1, h, 0, pad, pad, h); c.drawImage(src, pad + w - 1, pad, 1, h, pad + w, pad, pad, h);
      c.drawImage(src, 0, pad, src.width, 1, 0, 0, src.width, pad); c.drawImage(src, 0, pad + h - 1, src.width, 1, 0, pad + h, src.width, pad);
      out.width = w; out.height = h;
      const o = out.getContext('2d'); o.filter = `blur(${px * k}px)`; o.drawImage(src, -pad, -pad);
    });
  }

  async show(i) {
    let img;
    try { img = await (this.next ?? this.load(i)); } catch { this.next = null; setTimeout(() => this.show((i + 1) % PHOTOS.length), 1000); return; }
    const [, x, y, end, shift = 0] = PHOTOS[i], old = this.now, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const photo = this.now = { img, shift, soft: [...this.blurs.children].map(() => document.createElement('canvas')) };
    this.soften(photo); photo.all = [img, ...photo.soft];
    photo.all.forEach((el, k) => {
      el.style.cssText = `position:absolute;top:0;right:0;width:${100 + shift}%;max-width:none;height:100%;object-fit:cover;transform-origin:${x}% ${y}%;will-change:transform,opacity`;
      (k ? this.blurs.children[k - 1] : this.stage).append(el);
      if (!still) el.animate([{ transform: 'scale(1.02)' }, { transform: `scale(${end})` }], { duration: HOLD + FADE + 400, easing: 'linear', fill: 'both' });
      // 새 사진은 이전 사진 위로 나타나요. 아래 사진이 그대로 있어서 중간에 어두워지지 않아요.
      if (old) { const a = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' }); if (!k) a.onfinish = () => old.all.forEach((o) => o.remove()); }
    });
    const n = (i + 1) % PHOTOS.length;
    this.next = this.load(n); this.next.catch(() => {});
    setTimeout(() => this.show(n), HOLD);
  }
}
