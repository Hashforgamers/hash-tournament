import { drawQr, encodeQr } from "@/lib/qr-code";
import { printableUrl } from "@/lib/poster-output";

export interface PosterLogo { name: string; logo: HTMLImageElement | null }
export interface CupPoster {
  title: string;
  /** `logo` is null when there is none or it did not load; the name is shown then. */
  host: PosterLogo;
  /** The brand that presents the tournament stands at the top, the others in a row at the bottom. */
  presenter: PosterLogo | null;
  sponsors: PosterLogo[];
  /** "BGMI, teams of 4" */
  game: string;
  day: string;
  time: string;
  place: string;
  entry: string;
  /** First, second and third prize. */
  prizes: { rank: string; prize: string }[];
  closes: string;
  action: string;
  url: string;
  qrUrl: string;
  /** Draws a bracket behind the title, or the lines of a points race. */
  knockout: boolean;
}

/** Dark is for screens and a print shop. Light leaves the paper white for an office printer. */
const LOOKS = {
  dark: { field: "#000000", text: "#ffffff", soft: "#b9b9c4", lines: "#33333d", route: "#ff3d8b", slab: "" },
  light: { field: "#ffffff", text: "#111114", soft: "#55555f", lines: "#dedee4", route: "#d81b67", slab: "#ffffff" },
};
export type PosterLook = keyof typeof LOOKS;
const INK = "#111114";
/** The fonts of the website: Anton for the big lines, Inter for the rest. */
const font = (style: string, px: number) => (style === "display" ? `400 ${px}px Anton, Impact, "Arial Narrow", sans-serif` : `${style} ${px}px "Inter Variable", Arial, sans-serif`);
const W = 1240, H = 1754, M = 84;

/** A logo, ready to draw. */
export function loadLogo(name: string, url?: string | null): Promise<PosterLogo> {
  return new Promise((done) => {
    if (!url) return done({ name, logo: null });
    const image = new Image();
    const end = (logo: HTMLImageElement | null) => { clearTimeout(timer); done({ name, logo }); };
    const timer = setTimeout(() => end(null), 6000);
    image.crossOrigin = "anonymous"; // or the canvas could not be saved
    image.onload = () => end(image.width ? image : null);
    image.onerror = () => end(null);
    image.src = url;
  });
}

/** An A4 portrait poster. `scale` 2 is 300 dpi for print, less is enough for a preview. */
export async function renderCupPoster(p: CupPoster, look: PosterLook = "dark", scale = 2): Promise<HTMLCanvasElement> {
  const words = [p.title, p.host.name, p.game, p.day, p.place, p.entry, p.closes, ...p.prizes.map((x) => x.prize), ...p.sponsors.map((s) => s.name), "₹0"].join(" ");
  await Promise.all(["display", "700", "500"].map((style) => document.fonts.load(font(style, 40), words))).catch(() => undefined);

  const c = LOOKS[look];
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  const box = (x: number, y: number, w: number, h: number, color: string | CanvasGradient, radius = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  };

  /** The rows of a text at the largest size that fits. A word that is still too long is squeezed when it is drawn. */
  const fit = (value: string, width: number, px: number, min: number, lines: number, style: string) => {
    const leading = style === "display" ? 1.08 : 1.2;
    if (style === "display") value = value.toUpperCase();
    for (let size = px; ; size -= 2) {
      ctx.font = font(style, size);
      const rows: string[] = [];
      for (const word of value.trim().split(/\s+/)) {
        const next = rows.length ? `${rows[rows.length - 1]} ${word}` : word;
        if (rows.length && ctx.measureText(next).width <= width) rows[rows.length - 1] = next;
        else rows.push(word);
      }
      const fits = rows.length <= lines && rows.every((row) => ctx.measureText(row).width <= width);
      if (!fits && size > min) continue;
      if (rows.length > lines) rows.splice(lines - 1, rows.length, `${rows[lines - 1]}…`);
      return { rows, size, height: rows.length * size * leading, style, leading, width };
    }
  };
  /** Draws fitted rows from the top `y` and returns where they end. */
  const put = (t: ReturnType<typeof fit>, x: number, y: number, color: string, align: CanvasTextAlign = "left") => {
    ctx.font = font(t.style, t.size);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    t.rows.forEach((row, i) => ctx.fillText(row, x, y + t.size * 0.95 + t.size * t.leading * i, t.width));
    return y + t.height;
  };
  const contain = (image: HTMLImageElement, x: number, y: number, w: number, h: number) => {
    const k = Math.min(w / image.width, h / image.height);
    ctx.drawImage(image, x + (w - image.width * k) / 2, y + (h - image.height * k) / 2, image.width * k, image.height * k);
  };

  // From the bottom: footer, sponsors, the bright part with the QR. The dark field takes what is left.
  const perRow = p.sponsors.length > 4 ? 3 : Math.max(1, p.sponsors.length);
  const logoRows = Math.ceil(p.sponsors.length / perRow);
  const sponsorsHeight = logoRows ? 56 + logoRows * 118 : 0;
  const footer = 72, slab = 430, slabTop = H - footer - sponsorsHeight - slab;
  box(0, 0, W, H, "#ffffff");
  box(0, 0, W, slabTop, c.field);

  // Who hosts, who presents. Logos stand on white, because most logo files have a white background.
  const badge = (brand: PosterLogo, right: boolean) => {
    if (!brand.logo) return 0;
    const k = Math.min(230 / brand.logo.width, 104 / brand.logo.height), w = Math.max(104, brand.logo.width * k) + 28;
    const x = right ? W - M - w : M;
    box(x, 72, w, 132, "#ffffff", 14);
    contain(brand.logo, x + 14, 86, w - 28, 104);
    return w;
  };
  const hostBadge = badge(p.host, false);
  let hostRoom = W - 2 * M;
  if (p.presenter) {
    const presenterBadge = badge(p.presenter, true);
    const line = fit(presenterBadge ? "Presented by" : `Presented by ${p.presenter.name}`, presenterBadge ? 200 : 400, 32, 22, 2, "500");
    put(line, W - M - (presenterBadge ? presenterBadge + 20 : 0), 138 - line.height / 2, c.soft, "right");
    hostRoom -= presenterBadge ? presenterBadge + 230 : 430;
  }
  const hostX = M + (hostBadge ? hostBadge + 24 : 0);
  const host = fit(p.host.name, hostRoom - (hostX - M), 46, 26, 2, "700");
  put(host, hostX, 138 - host.height / 2, c.text);

  // The title and the facts stand on the lower edge of the field.
  let bottom = slabTop - 58;
  const columns = (cells: { small?: string; big: string }[]) => {
    const gap = 36, width = (W - 2 * M - gap * (cells.length - 1)) / cells.length;
    const fitted = cells.map((cell) => ({ big: fit(cell.big, width, 46, 26, 3, "700"), small: cell.small ? fit(cell.small, width, 28, 20, 2, "500") : null }));
    const height = Math.max(...fitted.map((f) => f.big.height + (f.small ? f.small.height + 8 : 0)));
    fitted.forEach((f, i) => {
      const x = M + i * (width + gap), end = put(f.big, x, bottom - height, c.text);
      if (f.small) put(f.small, x, end + 8, c.soft);
    });
    bottom -= height + 30;
    box(M, bottom, W - 2 * M, 3, c.lines);
    bottom -= 30;
  };
  columns([{ big: p.day, small: p.time }, { big: p.place }, { big: p.entry, small: p.closes }]);
  if (p.prizes.length) columns(p.prizes.map((x) => ({ big: x.prize, small: x.rank })));
  const game = fit(p.game, W - 2 * M - 40, 54, 30, 1, "700");
  // The title is as large as it can be with room for the lines above it.
  const over = (t: { height: number }) => bottom - 6 - t.height - game.height - 16;
  let title = fit(p.title, W - 2 * M - 40, 250, 76, 3, "display");
  while (over(title) < 500 && title.size > 110) title = fit(p.title, W - 2 * M - 40, title.size - 8, 76, 3, "display");
  const titleTop = over(title);
  put(game, M, titleTop, c.route);
  put(title, M, titleTop + game.height + 16, c.text);

  // Many teams start on the left and one line wins. It runs down the edge into the part with the QR.
  const top = 262, high = titleTop - 44 - top, edge = W - M / 2;
  if (high > 110) {
    ctx.lineWidth = 12;
    ctx.lineJoin = "round";
    const line = (points: number[][], color: string) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    };
    if (p.knockout) {
      const n = high > 260 ? 16 : 8;
      const rounds = Math.log2(n), step = edge / (rounds + 0.6);
      const y = (round: number, i: number) => top + (high / (n / 2 ** round)) * (i + 0.5);
      const route: number[][] = [[-10, y(0, 5)]];
      const wins = (round: number) => 5 >> round;
      for (let r = 0; r < rounds; r++) {
        const x0 = r * step - 10, x1 = (r + 0.7) * step, x2 = (r + 1) * step - 10;
        for (let i = 0; i < n >> r; i++) line([[x0, y(r, i)], [x1, y(r, i)], [x1, y(r + 1, i >> 1)], [x2, y(r + 1, i >> 1)]], c.lines);
        route.push([x1, y(r, wins(r))], [x1, y(r + 1, wins(r + 1))]);
      }
      line([...route, [edge, y(rounds, 0)], [edge, slabTop + 6]], c.route);
    } else {
      const far = [0.62, 0.35, 0.74, 0.48, 0.83, 0.28, 0.57, 0.7, 0.41, 0.66, 0.31, 0.78, 0.52, 0.38, 0.6, 0.45];
      const n = Math.min(far.length, Math.floor(high / 28)), first = Math.floor(n * 0.6);
      const y = (i: number) => top + (high / n) * (i + 0.5);
      for (let i = 0; i < n; i++) if (i !== first) line([[-10, y(i)], [far[i] * edge, y(i)]], c.lines);
      line([[-10, y(first)], [edge, y(first)], [edge, slabTop + 6]], c.route);
    }
  }

  if (c.slab) box(0, slabTop, W, slab, c.slab);
  else {
    const fade = ctx.createLinearGradient(0, 0, W, 0);
    fade.addColorStop(0, "#ff3d8b"); fade.addColorStop(0.5, "#ff9a3d"); fade.addColorStop(1, "#ffd23d");
    box(0, slabTop, W, slab, fade);
  }
  if (look === "light") { box(0, slabTop, W, 6, c.route); box(0, slabTop + slab - 6, W, 6, c.route); }
  const qr = slab - 64;
  drawQr(ctx, encodeQr(p.qrUrl, "Q"), W - M - qr, slabTop + 32, qr);
  const action = fit(p.action, W - 2 * M - qr - 50, 112, 60, 3, "display");
  put(action, M, slabTop + (slab - action.height) / 2, INK);

  if (logoRows) {
    const cell = (W - 2 * M) / perRow;
    p.sponsors.forEach((brand, i) => {
      const inRow = Math.min(perRow, p.sponsors.length - Math.floor(i / perRow) * perRow);
      const x = W / 2 - (cell * inRow) / 2 + cell * (i % perRow), y = slabTop + slab + 38 + Math.floor(i / perRow) * 118;
      if (brand.logo) contain(brand.logo, x + 20, y, cell - 40, 94);
      else { const name = fit(brand.name, cell - 40, 44, 24, 2, "700"); put(name, x + cell / 2, y + 47 - name.height / 2, INK, "center"); }
    });
  }
  put(fit(printableUrl(p.url), 760, 25, 18, 1, "500"), M, H - footer + 20, "#55555f");
  put(fit("Powered by Hash for Gamers", 320, 25, 18, 1, "500"), W - M, H - footer + 20, "#55555f", "right");
  return canvas;
}
