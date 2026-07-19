/**
 * Utility to procedurally generate beautiful 360-degree equirectangular panoramas
 * using HTML5 Canvas. This runs client-side and acts as offline seed data.
 */

export type PanoType = 'neon' | 'sunset' | 'cosmic';

interface GeneratedPano {
  blob: Blob;
  thumbnailUrl: string;
}

export function generatePano(type: PanoType): Promise<GeneratedPano> {
  return new Promise((resolve) => {
    const width = 2048;
    const height = 1024;
    
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    
    if (type === 'sunset') {
      drawSunset(ctx, width, height);
    } else if (type === 'neon') {
      drawNeon(ctx, width, height);
    } else {
      drawCosmic(ctx, width, height);
    }
    
    // Generate small thumbnail for gallery previews
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 400;
    thumbCanvas.height = 200;
    const thumbCtx = thumbCanvas.getContext('2d')!;
    thumbCtx.drawImage(canvas, 0, 0, 400, 200);
    const thumbnailUrl = thumbCanvas.toDataURL('image/jpeg', 0.85);
    
    canvas.toBlob((blob) => {
      resolve({
        blob: blob || new Blob(),
        thumbnailUrl
      });
    }, 'image/jpeg', 0.85);
  });
}

function drawSunset(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // 1. Sky Gradient (horizontal coordinates correspond to compass, vertical is altitude)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, '#0f172a'); // Dark blue
  skyGrad.addColorStop(0.3, '#1e1b4b'); // Deep indigo
  skyGrad.addColorStop(0.5, '#4c1d95'); // Rich purple
  skyGrad.addColorStop(0.65, '#881337'); // Sunset rose
  skyGrad.addColorStop(0.8, '#f59e0b'); // Amber orange
  skyGrad.addColorStop(0.9, '#ef4444'); // Red
  skyGrad.addColorStop(1, '#7f1d1d'); // Dark red base
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Add stars in the upper sky (above horizon at h/2)
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 150; i++) {
    const x = Math.random() * w;
    const y = Math.random() * (h * 0.45);
    const size = Math.random() * 2;
    ctx.globalAlpha = Math.random() * 0.8 + 0.2;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;

  // 3. Draw a giant glowing Sun (centered at one spot on the horizon)
  const sunX = w * 0.4;
  const sunY = h * 0.7;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 120);
  sunGrad.addColorStop(0, '#fffbeb');
  sunGrad.addColorStop(0.2, '#fef08a');
  sunGrad.addColorStop(0.6, '#f97316');
  sunGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
  ctx.fill();

  // 4. Distant silhouette mountains (horizontal wave)
  ctx.fillStyle = '#1e112c';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.75);
  for (let x = 0; x <= w; x += 10) {
    // Math.sin creates repeating terrain around the 360 view
    const angle = (x / w) * Math.PI * 6;
    const y = h * 0.75 + Math.sin(angle) * 35 + Math.cos(angle * 2.5) * 15;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // 5. Foreground hills
  ctx.fillStyle = '#0f0518';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.85);
  for (let x = 0; x <= w; x += 10) {
    const angle = (x / w) * Math.PI * 4 + 1;
    const y = h * 0.85 + Math.sin(angle) * 20 + Math.cos(angle * 3) * 10;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
}

function drawNeon(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Dark Cyberpunk space
  ctx.fillStyle = '#05050c';
  ctx.fillRect(0, 0, w, h);

  // Nebula glows
  const glow1 = ctx.createRadialGradient(w * 0.2, h * 0.4, 0, w * 0.2, h * 0.4, 300);
  glow1.addColorStop(0, 'rgba(168, 85, 247, 0.15)');
  glow1.addColorStop(1, 'transparent');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, w, h);

  const glow2 = ctx.createRadialGradient(w * 0.7, h * 0.3, 0, w * 0.7, h * 0.3, 400);
  glow2.addColorStop(0, 'rgba(6, 182, 212, 0.12)');
  glow2.addColorStop(1, 'transparent');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, w, h);

  // Stars
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 200; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const size = Math.random() * 1.5;
    ctx.globalAlpha = Math.random() * 0.6 + 0.2;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;

  // Horizon line (middle of the screen in equirectangular projection)
  const horizonY = h * 0.65;

  // Draw perspective grid lines converging on horizon
  ctx.strokeStyle = '#ec4899';
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.3;
  const numGridLines = 40;
  for (let i = 0; i <= numGridLines; i++) {
    const x = (i / numGridLines) * w;
    ctx.beginPath();
    ctx.moveTo(x, h);
    // Converge to center
    ctx.lineTo(w * 0.5 + (x - w * 0.5) * 0.1, horizonY);
    ctx.stroke();
  }

  // Draw horizontal lines that get closer as they approach the horizon
  const startY = h;
  const endY = horizonY;
  let currentY = startY;
  let spacing = 45;
  while (currentY > endY) {
    ctx.beginPath();
    ctx.moveTo(0, currentY);
    ctx.lineTo(w, currentY);
    ctx.stroke();
    spacing *= 0.8; // Perspective compression
    if (spacing < 2) break;
    currentY -= spacing;
  }
  ctx.globalAlpha = 1.0;

  // Neon Horizon Glow
  const horGrad = ctx.createLinearGradient(0, horizonY - 10, 0, horizonY + 20);
  horGrad.addColorStop(0, 'transparent');
  horGrad.addColorStop(0.3, '#06b6d4');
  horGrad.addColorStop(0.5, '#ec4899');
  horGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = horGrad;
  ctx.fillRect(0, horizonY - 10, w, 30);

  // Floating wireframe neon sphere (Synthwave Sun)
  const sunX = w * 0.5;
  const sunY = horizonY - 80;
  const sunRadius = 70;
  
  // Neon Sun base
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunRadius + 20);
  sunGlow.addColorStop(0, '#f43f5e');
  sunGlow.addColorStop(0.8, '#a855f7');
  sunGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius + 20, 0, Math.PI * 2);
  ctx.fill();

  // Sun stripes (classic retro synthwave sun slices)
  ctx.fillStyle = '#05050c';
  for (let stripeY = sunY - sunRadius; stripeY < sunY + sunRadius; stripeY += 12) {
    const factor = (stripeY - (sunY - sunRadius)) / (sunRadius * 2); // 0 to 1
    const stripeHeight = 2 + factor * 8; // thicker at bottom
    ctx.fillRect(sunX - sunRadius - 10, stripeY, sunRadius * 2 + 20, stripeHeight);
  }
}

function drawCosmic(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Deep space background
  ctx.fillStyle = '#020205';
  ctx.fillRect(0, 0, w, h);

  // Cosmic gas / Nebulae
  const nebulae = [
    { x: w * 0.35, y: h * 0.4, r: 350, color: 'rgba(236, 72, 153, 0.08)' }, // Pink
    { x: w * 0.6, y: h * 0.5, r: 450, color: 'rgba(59, 130, 246, 0.08)' },  // Blue
    { x: w * 0.8, y: h * 0.3, r: 300, color: 'rgba(16, 185, 129, 0.06)' },  // Emerald
  ];

  nebulae.forEach(neb => {
    const grad = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    grad.addColorStop(0, neb.color);
    grad.addColorStop(0.5, neb.color.replace('0.0', '0.03'));
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Multitudes of stars
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 300; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const size = Math.random() * 1.8;
    ctx.globalAlpha = Math.random() * 0.9 + 0.1;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;

  // Add a glowing Saturn-like gas giant
  const px = w * 0.75;
  const py = h * 0.45;
  
  // Outer atmosphere glow
  const planetGlow = ctx.createRadialGradient(px, py, 0, px, py, 90);
  planetGlow.addColorStop(0, 'rgba(245, 158, 11, 0.4)');
  planetGlow.addColorStop(0.6, 'rgba(239, 68, 68, 0.1)');
  planetGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = planetGlow;
  ctx.beginPath();
  ctx.arc(px, py, 90, 0, Math.PI * 2);
  ctx.fill();

  // Planetary Rings (drawn as flat ellipses, slightly rotated)
  ctx.strokeStyle = 'rgba(253, 186, 116, 0.5)';
  ctx.lineWidth = 12;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-Math.PI / 10); // tilt 18 degrees
  ctx.scale(2.2, 0.35); // flatten to ellipse
  ctx.beginPath();
  ctx.arc(0, 0, 45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Gas Giant Sphere
  const planetGrad = ctx.createRadialGradient(px - 15, py - 15, 5, px, py, 45);
  planetGrad.addColorStop(0, '#ffedd5');
  planetGrad.addColorStop(0.3, '#fed7aa');
  planetGrad.addColorStop(0.7, '#ea580c');
  planetGrad.addColorStop(1, '#431407');
  ctx.fillStyle = planetGrad;
  ctx.beginPath();
  ctx.arc(px, py, 45, 0, Math.PI * 2);
  ctx.fill();
  
  // Re-draw front part of ring so the planet is nested inside
  ctx.strokeStyle = 'rgba(253, 186, 116, 0.5)';
  ctx.lineWidth = 12;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-Math.PI / 10);
  ctx.scale(2.2, 0.35);
  ctx.beginPath();
  ctx.arc(0, 0, 45, 0, Math.PI); // draw only the front half (0 to PI)
  ctx.stroke();
  ctx.restore();
}
