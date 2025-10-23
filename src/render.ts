import { FluidGrid, IX } from "./fluid";

let smoothedMaxD = 10.0;

export function renderDensityColor(
  ctx: CanvasRenderingContext2D,
  grid: FluidGrid,
  scale: number
) {
  const { N, dens } = grid;

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = N;
  tempCanvas.height = N;
  const tempCtx = tempCanvas.getContext("2d")!;
  const img = tempCtx.createImageData(N, N);
  const data = img.data;

  let currentMaxD = 1.0;
  for (let i = 0; i < dens.length; i++) {
    if (dens[i] > currentMaxD) currentMaxD = dens[i];
  }

  smoothedMaxD = 0.95 * smoothedMaxD + 0.05 * currentMaxD;
  const maxDisplayDensity = Math.max(smoothedMaxD, 10.0);

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      let d = dens[IX(i, j, N)] / maxDisplayDensity;
      d = Math.max(0, Math.min(1, d));
      d = Math.pow(d, 0.6);

      let r, g, b;

      if (d < 0.25) {
        const t = d / 0.25;
        r = 0;
        g = Math.floor(80 * t);
        b = Math.floor(100 + 155 * t);
      } else if (d < 0.5) {
        const t = (d - 0.25) / 0.25;
        r = 0;
        g = Math.floor(80 + 175 * t);
        b = Math.floor(255 - 155 * t);
      } else if (d < 0.75) {
        const t = (d - 0.5) / 0.25;
        r = Math.floor(255 * t);
        g = 255;
        b = Math.floor(100 * (1 - t));
      } else {
        const t = (d - 0.75) / 0.25;
        r = 255;
        g = Math.floor(255 * (1 - t));
        b = 0;
      }

      const idx = (i + j * N) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }

  tempCtx.putImageData(img, 0, 0);

  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tempCanvas, 0, 0, N, N, 0, 0, N * scale, N * scale);
}