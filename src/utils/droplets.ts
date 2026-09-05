export interface WaterDroplet {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  speed: number;
  length: number;
}

/**
 * Generate random initial condensation droplets across canvas
 */
export function generateDroplets(width: number, height: number, count: number = 300): WaterDroplet[] {
  const droplets: WaterDroplet[] = [];
  for (let i = 0; i < count; i++) {
    droplets.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1 + Math.random() * 3.5,
      alpha: 0.2 + Math.random() * 0.5,
      speed: Math.random() > 0.85 ? 0.2 + Math.random() * 0.6 : 0, // Some drip
      length: 1 + Math.random() * 4,
    });
  }
  return droplets;
}

/**
 * Render water droplets onto a 2D canvas context
 */
export function renderDroplets(ctx: CanvasRenderingContext2D, droplets: WaterDroplet[]) {
  ctx.save();
  for (const d of droplets) {
    // Droplet shadow / refraction rim
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${d.alpha * 0.7})`;
    ctx.fill();

    // Subtle dark crescent highlight for glass refraction
    ctx.beginPath();
    ctx.arc(d.x + 0.5, d.y + 0.5, d.radius * 0.7, 0, Math.PI);
    ctx.strokeStyle = `rgba(0, 0, 0, ${d.alpha * 0.25})`;
    ctx.lineWidth = 0.6;
    ctx.stroke();

    // Tiny specular white dot
    ctx.beginPath();
    ctx.arc(d.x - d.radius * 0.3, d.y - d.radius * 0.3, d.radius * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${d.alpha * 0.9})`;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Procedural background themes if webcam is turned off or not available
 */
export function drawScenicBackground(ctx: CanvasRenderingContext2D, width: number, height: number, type: string) {
  ctx.save();
  if (type === 'rainy_city') {
    // Night city skyline with bokeh lights and rain streaks
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(0.5, '#131e33');
    grad.addColorStop(1, '#1b1a2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Warm street and building lights
    const lights = [
      { x: 0.15, y: 0.65, r: 40, col: 'rgba(255, 170, 70, 0.45)' },
      { x: 0.28, y: 0.72, r: 60, col: 'rgba(255, 80, 80, 0.35)' },
      { x: 0.5, y: 0.68, r: 80, col: 'rgba(255, 220, 120, 0.4)' },
      { x: 0.75, y: 0.6, r: 50, col: 'rgba(90, 180, 255, 0.35)' },
      { x: 0.88, y: 0.75, r: 65, col: 'rgba(255, 140, 50, 0.4)' },
      { x: 0.4, y: 0.85, r: 70, col: 'rgba(255, 90, 120, 0.3)' },
    ];

    lights.forEach(l => {
      const g = ctx.createRadialGradient(l.x * width, l.y * height, 0, l.x * width, l.y * height, l.r);
      g.addColorStop(0, l.col);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x * width, l.y * height, l.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Silhouette buildings
    ctx.fillStyle = '#070a12';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.55);
    ctx.lineTo(width * 0.12, height * 0.55);
    ctx.lineTo(width * 0.12, height * 0.45);
    ctx.lineTo(width * 0.22, height * 0.45);
    ctx.lineTo(width * 0.22, height * 0.6);
    ctx.lineTo(width * 0.38, height * 0.6);
    ctx.lineTo(width * 0.38, height * 0.38);
    ctx.lineTo(width * 0.48, height * 0.38);
    ctx.lineTo(width * 0.48, height * 0.52);
    ctx.lineTo(width * 0.65, height * 0.52);
    ctx.lineTo(width * 0.65, height * 0.42);
    ctx.lineTo(width * 0.78, height * 0.42);
    ctx.lineTo(width * 0.78, height * 0.65);
    ctx.lineTo(width, height * 0.65);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'forest_mist') {
    // Pine trees and morning sunrise through mountain mist
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#2b3a4a');
    grad.addColorStop(0.4, '#4a6266');
    grad.addColorStop(0.7, '#d6ab7e');
    grad.addColorStop(1, '#684536');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Warm sun glow
    const sunGrad = ctx.createRadialGradient(width * 0.5, height * 0.45, 10, width * 0.5, height * 0.45, width * 0.4);
    sunGrad.addColorStop(0, 'rgba(255, 235, 190, 0.7)');
    sunGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);
  } else if (type === 'neon_night') {
    // Cyberpunk neon shopfront / rainy Tokyo window
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0c071e');
    grad.addColorStop(0.5, '#1e0f38');
    grad.addColorStop(1, '#081726');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Neon signs
    ctx.font = 'bold 48px monospace';
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('OPEN 24H', width * 0.35, height * 0.4);

    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 25;
    ctx.fillStyle = '#e0ffff';
    ctx.fillText('COFFEE & DREAMS', width * 0.28, height * 0.55);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}
