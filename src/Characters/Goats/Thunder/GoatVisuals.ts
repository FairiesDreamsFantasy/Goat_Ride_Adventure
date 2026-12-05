import { GoatCharacteristics } from '../../../System/Logic/types';
import { resolveGoatHexPalette } from '../Snowy/GoatVisuals';

export const renderThunder = (ctx: CanvasRenderingContext2D, char: GoatCharacteristics, sizeScale: number, bobOffset: number) => {
  const palette = resolveGoatHexPalette(char);
  const goatColor = palette.coat.primary;

  // Neck (Thicker for Ram / Titan breeds)
  ctx.fillStyle = goatColor;
  ctx.beginPath();
  ctx.moveTo(-120 * sizeScale, 150);
  ctx.lineTo(-80 * sizeScale, -150 * sizeScale);
  ctx.lineTo(80 * sizeScale, -150 * sizeScale);
  ctx.lineTo(120 * sizeScale, 150);
  ctx.fill();

  if (palette.coat.pattern === 'obsidian_flare' || palette.coat.pattern === 'cosmic') {
    ctx.strokeStyle = palette.coat.secondary;
    ctx.lineWidth = Math.max(2, 4 * sizeScale);
    ctx.beginPath();
    ctx.moveTo(-60 * sizeScale, 40 * sizeScale);
    ctx.lineTo(0, -110 * sizeScale);
    ctx.lineTo(60 * sizeScale, 40 * sizeScale);
    ctx.stroke();
  }

  // Head & Horns articulated gently via gait bobOffset
  const earBob = Math.max(-14, Math.min(14, bobOffset * 0.4));
  ctx.save();
  ctx.translate(0, earBob);

  // Head
  ctx.fillStyle = goatColor;
  ctx.beginPath();
  ctx.ellipse(0, -180 * sizeScale, 100 * sizeScale, 120 * sizeScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = Math.max(1.5, 2 * sizeScale);
  ctx.stroke();

  // Powerful Curved Horns
  ctx.strokeStyle = palette.horn.color === 'transparent' ? '#111827' : palette.horn.color;
  ctx.lineWidth = 36 * sizeScale;
  ctx.beginPath();
  ctx.arc(-80 * sizeScale, -250 * sizeScale, 60 * sizeScale, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(80 * sizeScale, -250 * sizeScale, 60 * sizeScale, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = palette.eye;
  ctx.beginPath();
  ctx.arc(-40 * sizeScale, -210 * sizeScale, 10 * sizeScale, 0, Math.PI * 2);
  ctx.arc(40 * sizeScale, -210 * sizeScale, 10 * sizeScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};
