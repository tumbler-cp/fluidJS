import { FluidGrid, addDensity, addVelocity, stepFluid, type SimParams } from "./fluid";
import { renderDensityColor } from "./render";
import { Obstacle } from "./obstacle";

const params: SimParams = {
  N: 128,
  diffusion: 0.0001,
  viscosity: 0.0001,
  dt: 0.25,
  scale: 5,
};

// === Настройка Canvas ===
const canvas = document.createElement("canvas");
document.body.style.margin = "0";
document.body.style.background = "#000";
canvas.width = params.N * params.scale;
canvas.height = params.N * params.scale;
document.body.appendChild(canvas);

const ctx = canvas.getContext("2d")!;
const grid = new FluidGrid(params.N);

// === Создание препятствия ===
const obstacle = new Obstacle(
  15, // радиус
  Math.floor(params.N / 2), // центр X
  Math.floor(params.N / 2)  // центр Y
);

let mouseDown = false;
let lastX = 0, lastY = 0;

canvas.addEventListener("mousedown", (e) => {
  mouseDown = true;
  const rect = canvas.getBoundingClientRect();
  lastX = Math.floor((e.clientX - rect.left) / params.scale);
  lastY = Math.floor((e.clientY - rect.top) / params.scale);
});

canvas.addEventListener("mouseup", () => { mouseDown = false; });

canvas.addEventListener("mousemove", (e) => {
  if (!mouseDown) return;
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / params.scale);
  const y = Math.floor((e.clientY - rect.top) / params.scale);

  if (x < 1 || x > params.N || y < 1 || y > params.N) return;
  
  // Проверяем, не попадает ли точка в препятствие
  if (obstacle.isPointInside(x, y)) return;

  addDensity(grid, x, y, 150);

  if (x !== lastX || y !== lastY) {
    const vx = (x - lastX) * 3;
    const vy = (y - lastY) * 3;
    addVelocity(grid, x, y, vx, vy);
  }

  lastX = x;
  lastY = y;
});

// === Цикл ===
function loop() {
  stepFluid(grid, params);
  obstacle.applyBoundaryConditions(grid);
  
  renderDensityColor(ctx, grid, params.scale);
  obstacle.render(ctx, params.scale);
  
  requestAnimationFrame(loop);
}

loop();