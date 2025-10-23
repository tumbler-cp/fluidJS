import { FluidGrid, IX } from "./fluid";

export class Obstacle {
  radius: number;
  x: number;
  y: number;

  constructor(radius: number, x: number, y: number) {
    this.radius = radius;
    this.x = x;
    this.y = y;
  }

  isPointInside(px: number, py: number): boolean {
    const dx = px - this.x;
    const dy = py - this.y;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  applyBoundaryConditions(grid: FluidGrid) {
    const N = grid.N;
    
    for (let j = 1; j <= N; j++) {
      for (let i = 1; i <= N; i++) {
        if (this.isPointInside(i, j)) {
          // Обнуляем плотность и скорость внутри препятствия
          grid.dens[IX(i, j, N)] = 0;
          grid.densPrev[IX(i, j, N)] = 0;
          grid.velX[IX(i, j, N)] = 0;
          grid.velY[IX(i, j, N)] = 0;
          grid.velXPrev[IX(i, j, N)] = 0;
          grid.velYPrev[IX(i, j, N)] = 0;
        }
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, scale: number) {
    const screenX = this.x * scale;
    const screenY = this.y * scale;
    const screenRadius = this.radius * scale;
    
    ctx.save();
    ctx.fillStyle = "rgba(100, 100, 100, 0.7)";
    ctx.beginPath();
    ctx.arc(screenX, screenY, screenRadius, 0, 2 * Math.PI);
    ctx.fill();
    
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}