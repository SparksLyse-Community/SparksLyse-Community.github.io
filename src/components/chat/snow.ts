/**
 * Neige de décembre : des flocons tombent du pointeur et s'accumulent
 * sur le haut des bulles et de la zone de saisie.
 */

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  settledEl: HTMLElement | null;
  offsetX: number;
  offsetY: number;
  life: number;
}

const TARGETS = ".msg-bubble, .composer-card";
/** Teinte de --ink (#0a1a26) : en thème clair, l'ombre de la neige reprend les neutres du site. */
const INK = "10, 26, 38";
const MAX_FLAKES = 160;
const BANK_BINS = 80;
/** Part de la largeur, à chaque bout, sur laquelle le tas s'amincit jusqu'à zéro. */
const BANK_TAPER = 0.14;
/** Fonte par image, en pixels : un tas de 10 px tient une quarantaine de secondes. */
const BANK_MELT = 0.004;

interface Bank {
  h: Float32Array;
  /** Hauteur maximale de chaque colonne, irrégulière pour que le tas plein garde des bosses. */
  cap: Float32Array;
  /** Retrait depuis les bords, pour que la neige commence là où l'arrondi du coin s'aplatit. */
  inset: number;
}

function smoothstep(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function createBank(el: HTMLElement): Bank {
  const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const cap = new Float32Array(BANK_BINS);
  const p1 = Math.random() * Math.PI * 2;
  const p2 = Math.random() * Math.PI * 2;
  for (let i = 0; i < BANK_BINS; i += 1) {
    const wave = Math.sin(i * 0.21 + p1) * 0.6 + Math.sin(i * 0.53 + p2) * 0.4;
    cap[i] = 6 + 3 * wave;
  }
  return { h: new Float32Array(BANK_BINS), cap, inset: Math.max(8, radius * 0.5) };
}

export function isSnowSeason(): boolean {
  return new Date().getMonth() === 11 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Démarre l'effet. `getClip` renvoie la zone des messages, hors de laquelle la neige des bulles est masquée. */
export function startSnow(getClip: () => HTMLElement | null): () => void {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "50",
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d")!;
  let width = 0;
  let height = 0;
  let raf = 0;
  let tick = 0;
  let lastSpawn = 0;
  const flakes: Flake[] = [];
  const banks = new WeakMap<HTMLElement, Bank>();

  function resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function bankFor(el: HTMLElement): Bank {
    let bank = banks.get(el);
    if (!bank) {
      bank = createBank(el);
      banks.set(el, bank);
    }
    return bank;
  }

  function addSnowToBank(bank: Bank, normX: number, amount: number): void {
    const center = Math.max(0, Math.min(BANK_BINS - 1, Math.round(normX * (BANK_BINS - 1))));
    for (let d = -4; d <= 4; d += 1) {
      const idx = center + d;
      if (idx < 0 || idx >= BANK_BINS) continue;
      bank.h[idx] = Math.min(bank.cap[idx], bank.h[idx] + amount * Math.exp(-(d * d) / 5));
    }
  }

  /** Tasse et fait fondre la neige : les pics s'étalent en bosses arrondies et le tas baisse peu à peu. */
  function settleBank(bank: Bank): number {
    const { h } = bank;
    let max = 0;
    let prev = h[0];
    for (let i = 0; i < BANK_BINS; i += 1) {
      const cur = h[i];
      const next = i + 1 < BANK_BINS ? h[i + 1] : cur;
      h[i] = Math.max(0, cur + (prev + next - 2 * cur) * 0.04 - BANK_MELT);
      prev = cur;
      if (h[i] > max) max = h[i];
    }
    return max;
  }

  function onPointerMove(event: PointerEvent): void {
    const now = performance.now();
    if (now - lastSpawn < 20) return;
    lastSpawn = now;

    const spawnCount = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < spawnCount; i += 1) {
      if (flakes.length >= MAX_FLAKES) flakes.shift();
      const r = 1.4 + Math.random() * 3.2;
      flakes.push({
        x: event.clientX + (Math.random() - 0.5) * 18,
        y: event.clientY + (Math.random() - 0.5) * 8,
        r,
        vy: 0.55 + (r / 4.6) * 1.15 + Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.25,
        swayAmp: 0.25 + Math.random() * 0.65,
        swayFreq: 0.02 + Math.random() * 0.03,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.45,
        settledEl: null,
        offsetX: 0,
        offsetY: 0,
        life: 260,
      });
    }
  }

  function frame(): void {
    tick += 1;
    ctx.clearRect(0, 0, width, height);
    const light = document.documentElement.dataset.theme !== "dark";
    const clipRect = getClip()?.getBoundingClientRect();

    if (flakes.length > 0) {
      const rects = Array.from(document.querySelectorAll<HTMLElement>(TARGETS)).map((el) => ({
        el,
        rect: el.getBoundingClientRect(),
      }));

      for (let i = flakes.length - 1; i >= 0; i -= 1) {
        const f = flakes[i];

        if (f.settledEl) {
          if (!f.settledEl.isConnected) {
            flakes.splice(i, 1);
            continue;
          }
          const rect = f.settledEl.getBoundingClientRect();
          f.x = rect.left + f.offsetX;
          f.y = rect.top + f.offsetY;
          f.life -= 1;
          if (f.life <= 0) {
            flakes.splice(i, 1);
            continue;
          }
        } else {
          f.y += f.vy;
          f.x += f.vx + Math.sin(tick * f.swayFreq + f.phase) * f.swayAmp;

          for (const { el, rect } of rects) {
            if (f.y < rect.top - f.r || f.y > rect.top + 6) continue;
            const bank = bankFor(el);
            const span = rect.width - bank.inset * 2;
            const normX = (f.x - rect.left - bank.inset) / Math.max(1, span);
            if (normX < 0 || normX > 1) continue;
            f.settledEl = el;
            f.offsetX = f.x - rect.left;
            f.offsetY = -f.r * 0.25;
            addSnowToBank(bank, normX, f.r * 0.45);
            break;
          }

          if (!f.settledEl && f.y > height + f.r) {
            flakes.splice(i, 1);
            continue;
          }
        }

        if (
          f.settledEl?.classList.contains("msg-bubble") &&
          clipRect &&
          (f.y < clipRect.top || f.y > clipRect.bottom)
        ) {
          continue;
        }

        const a = f.alpha * (f.settledEl ? Math.min(1, f.life / 60) : 1);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        // Contre un fond clair, la neige qui tombe se lit en gris pâle (#8c9ca8, de la gamme de --ink) ;
        // posée sur le tas, elle redevient blanche pour se fondre dedans.
        const tint = light && !f.settledEl ? "140, 156, 168" : "255, 255, 255";
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        grad.addColorStop(0, `rgba(${tint}, ${a})`);
        grad.addColorStop(0.55, `rgba(${tint}, ${a * 0.65})`);
        grad.addColorStop(1, `rgba(${tint}, 0)`);
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }

    for (const el of document.querySelectorAll<HTMLElement>(TARGETS)) {
      const bank = banks.get(el);
      if (!bank) continue;
      const peak = settleBank(bank);
      if (peak < 0.2) continue;

      const rect = el.getBoundingClientRect();
      const isBubble = el.classList.contains("msg-bubble");

      if (isBubble && clipRect) {
        if (rect.bottom < clipRect.top || rect.top - 14 > clipRect.bottom) continue;
        ctx.save();
        ctx.beginPath();
        ctx.rect(clipRect.left, clipRect.top, clipRect.width, clipRect.height);
        ctx.clip();
      }

      const base = rect.top + 1;
      const left = rect.left + bank.inset;
      const step = Math.max(1, rect.width - bank.inset * 2) / (BANK_BINS - 1);
      const heightAt = (i: number): number => {
        const t = i / (BANK_BINS - 1);
        return bank.h[i] * smoothstep(Math.min(t, 1 - t) / BANK_TAPER);
      };

      // Courbe lissée par les milieux : les bouts retombent à zéro, sans arête verticale.
      ctx.beginPath();
      ctx.moveTo(left, base);
      let prevX = left;
      let prevY = base - heightAt(0);
      for (let i = 1; i < BANK_BINS; i += 1) {
        const x = left + i * step;
        const y = base - heightAt(i);
        ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
        prevX = x;
        prevY = y;
      }
      ctx.lineTo(prevX, base);
      ctx.closePath();

      const bankGrad = ctx.createLinearGradient(0, base - peak, 0, base + 1);
      bankGrad.addColorStop(0, light ? "#ffffff" : "rgba(255, 255, 255, 0.95)");
      bankGrad.addColorStop(1, light ? "#e6edf3" : "rgba(235, 242, 255, 0.78)");
      ctx.fillStyle = bankGrad;
      if (light) {
        ctx.shadowColor = `rgba(${INK}, 0.28)`;
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = -1;
      }
      ctx.fill();
      if (light) {
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      }

      if (isBubble && clipRect) ctx.restore();
    }

    raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("pointermove", onPointerMove);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    document.removeEventListener("pointermove", onPointerMove);
    canvas.remove();
  };
}
