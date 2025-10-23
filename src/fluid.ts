export interface SimParams {
  N: number;
  diffusion: number;
  viscosity: number;
  dt: number;
  scale: number;
}

export class FluidGrid {
  N: number;
  dens: Float32Array;
  densPrev: Float32Array;
  velX: Float32Array;
  velY: Float32Array;
  velXPrev: Float32Array;
  velYPrev: Float32Array;

  constructor(N: number) {
    this.N = N;
    const size = (N + 2) * (N + 2);
    this.dens = new Float32Array(size);
    this.densPrev = new Float32Array(size);
    this.velX = new Float32Array(size);
    this.velY = new Float32Array(size);
    this.velXPrev = new Float32Array(size);
    this.velYPrev = new Float32Array(size);
  }

  clear() {
    this.dens.fill(0);
    this.densPrev.fill(0);
    this.velX.fill(0);
    this.velY.fill(0);
    this.velXPrev.fill(0);
    this.velYPrev.fill(0);
  }
}

export const IX = (i: number, j: number, N: number) => i + (N + 2) * j;

function addSource(x: Float32Array, s: Float32Array, dt: number) {
  for (let i = 0; i < x.length; i++) {
    x[i] += dt * s[i];
  }
}

function setBnd(b: number, x: Float32Array, N: number) {
  for (let i = 1; i <= N; i++) {
    x[IX(0, i, N)] = b === 1 ? -x[IX(1, i, N)] : x[IX(1, i, N)];
    x[IX(N + 1, i, N)] = b === 1 ? -x[IX(N, i, N)] : x[IX(N, i, N)];
    x[IX(i, 0, N)] = b === 2 ? -x[IX(i, 1, N)] : x[IX(i, 1, N)];
    x[IX(i, N + 1, N)] = b === 2 ? -x[IX(i, N, N)] : x[IX(i, N, N)];
  }

  x[IX(0, 0, N)] = 0.5 * (x[IX(1, 0, N)] + x[IX(0, 1, N)]);
  x[IX(0, N + 1, N)] = 0.5 * (x[IX(1, N + 1, N)] + x[IX(0, N, N)]);
  x[IX(N + 1, 0, N)] = 0.5 * (x[IX(N, 0, N)] + x[IX(N + 1, 1, N)]);
  x[IX(N + 1, N + 1, N)] = 0.5 * (x[IX(N, N + 1, N)] + x[IX(N + 1, N, N)]);
}

function linSolve(b: number, x: Float32Array, x0: Float32Array, a: number, c: number, N: number) {
  for (let k = 0; k < 20; k++) {
    for (let j = 1; j <= N; j++) {
      for (let i = 1; i <= N; i++) {
        x[IX(i, j, N)] =
          (x0[IX(i, j, N)] +
            a *
              (x[IX(i - 1, j, N)] +
                x[IX(i + 1, j, N)] +
                x[IX(i, j - 1, N)] +
                x[IX(i, j + 1, N)])) /
          c;
      }
    }
    setBnd(b, x, N);
  }
}

function diffuse(b: number, x: Float32Array, x0: Float32Array, diff: number, dt: number, N: number) {
  const a = dt * diff * N * N;
  linSolve(b, x, x0, a, 1 + 4 * a, N);
}

function advect(
  b: number,
  d: Float32Array,
  d0: Float32Array,
  velX: Float32Array,
  velY: Float32Array,
  dt: number,
  N: number
) {
  const dt0 = dt * N;
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      let x = i - dt0 * velX[IX(i, j, N)];
      let y = j - dt0 * velY[IX(i, j, N)];

      if (x < 0.5) x = 0.5;
      if (x > N + 0.5) x = N + 0.5;
      const i0 = Math.floor(x);
      const i1 = i0 + 1;

      if (y < 0.5) y = 0.5;
      if (y > N + 0.5) y = N + 0.5;
      const j0 = Math.floor(y);
      const j1 = j0 + 1;

      const s1 = x - i0;
      const s0 = 1 - s1;
      const t1 = y - j0;
      const t0 = 1 - t1;

      d[IX(i, j, N)] =
        s0 * (t0 * d0[IX(i0, j0, N)] + t1 * d0[IX(i0, j1, N)]) +
        s1 * (t0 * d0[IX(i1, j0, N)] + t1 * d0[IX(i1, j1, N)]);
    }
  }
  setBnd(b, d, N);
}

function project(
  velX: Float32Array,
  velY: Float32Array,
  p: Float32Array,
  div: Float32Array,
  N: number
) {
  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      div[IX(i, j, N)] =
        (-0.5 *
          (velX[IX(i + 1, j, N)] -
            velX[IX(i - 1, j, N)] +
            velY[IX(i, j + 1, N)] -
            velY[IX(i, j - 1, N)])) /
        N;
      p[IX(i, j, N)] = 0;
    }
  }
  setBnd(0, div, N);
  setBnd(0, p, N);

  linSolve(0, p, div, 1, 4, N);

  for (let j = 1; j <= N; j++) {
    for (let i = 1; i <= N; i++) {
      velX[IX(i, j, N)] -= 0.5 * N * (p[IX(i + 1, j, N)] - p[IX(i - 1, j, N)]);
      velY[IX(i, j, N)] -= 0.5 * N * (p[IX(i, j + 1, N)] - p[IX(i, j - 1, N)]);
    }
  }
  setBnd(1, velX, N);
  setBnd(2, velY, N);
}

export function addDensity(g: FluidGrid, x: number, y: number, amount: number) {
  if (x < 1 || x > g.N || y < 1 || y > g.N) return;
  g.densPrev[IX(x, y, g.N)] += amount;
}

export function addVelocity(g: FluidGrid, x: number, y: number, amountX: number, amountY: number) {
  if (x < 1 || x > g.N || y < 1 || y > g.N) return;
  g.velXPrev[IX(x, y, g.N)] += amountX;
  g.velYPrev[IX(x, y, g.N)] += amountY;
}

export function stepFluid(g: FluidGrid, p: SimParams) {
  const N = g.N;
  const diff = p.diffusion;
  const visc = p.viscosity;
  const dt = p.dt;

  // Velocity step
  addSource(g.velX, g.velXPrev, dt);
  addSource(g.velY, g.velYPrev, dt);

  diffuse(1, g.velXPrev, g.velX, visc, dt, N);
  diffuse(2, g.velYPrev, g.velY, visc, dt, N);
  project(g.velXPrev, g.velYPrev, g.velX, g.velY, N);

  advect(1, g.velX, g.velXPrev, g.velXPrev, g.velYPrev, dt, N);
  advect(2, g.velY, g.velYPrev, g.velXPrev, g.velYPrev, dt, N);
  project(g.velX, g.velY, g.velXPrev, g.velYPrev, N);

  // Density step
  addSource(g.dens, g.densPrev, dt);
  diffuse(0, g.densPrev, g.dens, diff, dt, N);
  advect(0, g.dens, g.densPrev, g.velX, g.velY, dt, N);

  // Очистка источников
  g.densPrev.fill(0);
  g.velXPrev.fill(0);
  g.velYPrev.fill(0);
}