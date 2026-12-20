import { WorldDef } from '../data/worlds';

const OUTLINE = '#4A332A';

export type ObstacleKind = 'puddle' | 'log' | 'rock' | 'moving';
export type ItemKind = 'star' | 'rainbow' | 'magnet' | 'heart';

export function drawRoadsideProp(
  ctx: CanvasRenderingContext2D,
  propType: WorldDef['propType'],
  x: number,
  y: number,
  size: number,
  variant: number
): void {
  if (size < 6) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const lw = Math.max(1.2, size * 0.045);

  if (propType === 'tree') {
    // Cute round storybook tree + tiny flowers/carrots
    ctx.fillStyle = '#9C6644';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.roundRect(-size * 0.14, -size * 0.45, size * 0.28, size * 0.46, size * 0.06);
    ctx.fill();
    ctx.stroke();

    const leafColor = variant % 2 === 0 ? '#4ADE80' : '#34D399';
    const puffs = [
      { cx: 0, cy: -size * 0.65, r: size * 0.4 },
      { cx: -size * 0.28, cy: -size * 0.48, r: size * 0.26 },
      { cx: size * 0.28, cy: -size * 0.48, r: size * 0.26 },
    ];
    // Outer clean outline pass (drawn behind fill so no inner overlapping circles!)
    ctx.fillStyle = OUTLINE;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r + lw, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = leafColor;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cute apples or flowers
    ctx.fillStyle = variant % 2 === 0 ? '#FB7185' : '#FDE047';
    ctx.beginPath();
    ctx.arc(-size * 0.15, -size * 0.72, size * 0.08, 0, Math.PI * 2);
    ctx.arc(size * 0.18, -size * 0.56, size * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (propType === 'igloo') {
    if (variant % 3 === 0) {
      // Cute Igloo (Antarctic Adventure tribute!)
      ctx.fillStyle = '#F0F9FF';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.55, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Doorway
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.22, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Snowy pine tree
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(0, -size * 1.05);
      ctx.lineTo(-size * 0.42, -size * 0.18);
      ctx.lineTo(size * 0.42, -size * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Snow cap
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -size * 1.05);
      ctx.lineTo(-size * 0.18, -size * 0.65);
      ctx.lineTo(size * 0.18, -size * 0.65);
      ctx.closePath();
      ctx.fill();
    }
  } else if (propType === 'lollipop') {
    // Giant pastel lollipop
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.roundRect(-size * 0.07, -size * 0.65, size * 0.14, size * 0.66, size * 0.05);
    ctx.fill();
    ctx.stroke();

    const colors = ['#FB7185', '#FBBF24', '#60A5FA', '#A78BFA'];
    ctx.fillStyle = colors[variant % colors.length];
    ctx.beginPath();
    ctx.arc(0, -size * 0.78, size * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = lw * 1.2;
    ctx.beginPath();
    ctx.arc(0, -size * 0.78, size * 0.2, 0.3, Math.PI * 1.6);
    ctx.stroke();
  } else if (propType === 'palm') {
    // Sunny palm tree
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.roundRect(-size * 0.1, -size * 0.8, size * 0.2, size * 0.82, size * 0.06);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#22C55E';
    for (let a = 0; a < 5; a++) {
      const ang = -Math.PI + (a / 4) * Math.PI;
      ctx.save();
      ctx.translate(0, -size * 0.8);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(size * 0.28, 0, size * 0.3, size * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Fluffy rainbow cloud pillar (clean outer outline, no inner loops)
    const cpuffs = [
      { cx: 0, cy: -size * 0.38, r: size * 0.34 },
      { cx: -size * 0.24, cy: -size * 0.25, r: size * 0.24 },
      { cx: size * 0.24, cy: -size * 0.25, r: size * 0.24 },
    ];
    ctx.fillStyle = OUTLINE;
    for (const p of cpuffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r + lw, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    for (const p of cpuffs) {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating little golden star on top
    drawMiniStar(ctx, 0, -size * 0.82, size * 0.17, '#FDE047', lw);
  }

  ctx.restore();
}

export function drawObstacleSprite(
  ctx: CanvasRenderingContext2D,
  kind: ObstacleKind,
  style: WorldDef['obstacleStyle'],
  x: number,
  y: number,
  width: number,
  time: number
): void {
  if (width < 8) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const lw = Math.max(1.4, width * 0.04);

  if (kind === 'puddle') {
    // Flat shimmering puddle / ice hole / strawberry cream puddle
    const fill =
      style === 'ice'
        ? '#0284C7'
        : style === 'candy'
          ? '#F472B6'
          : style === 'sky'
            ? '#818CF8'
            : '#38BDF8';
    const rim = style === 'ice' ? '#E0F2FE' : '#BAE6FD';
    ctx.fillStyle = rim;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(0, 0, width * 0.56, width * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 0, width * 0.45, width * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute shimmer
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-width * 0.14, -width * 0.04, width * 0.14, width * 0.04, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'log') {
    // Jumpable hurdle (log / ice bar / wafer bar) + cute bouncing jump hint arrow!
    const h = width * 0.34;
    const bodyColor =
      style === 'ice'
        ? '#7DD3FC'
        : style === 'candy'
          ? '#FDBA74'
          : style === 'sky'
            ? '#FDE68A'
            : '#B45309';
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.roundRect(-width * 0.55, -h, width * 1.1, h, h * 0.45);
    ctx.fill();
    ctx.stroke();

    // Wood grain / frosting stripe
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = lw * 0.9;
    ctx.beginPath();
    ctx.moveTo(-width * 0.38, -h * 0.65);
    ctx.lineTo(width * 0.38, -h * 0.65);
    ctx.stroke();

    // Cute bouncing "JUMP UP" arrow hint for 7-year-old!
    if (width > 26) {
      const bob = Math.sin(time * 8) * width * 0.07;
      const ay = -h - width * 0.25 + bob;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = Math.max(1.2, lw * 0.85);
      ctx.beginPath();
      ctx.moveTo(0, ay - width * 0.22);
      ctx.lineTo(width * 0.17, ay);
      ctx.lineTo(width * 0.07, ay);
      ctx.lineTo(width * 0.07, ay + width * 0.14);
      ctx.lineTo(-width * 0.07, ay + width * 0.14);
      ctx.lineTo(-width * 0.07, ay);
      ctx.lineTo(-width * 0.17, ay);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'rock') {
    // Tall smiling cute obstacle (boulder / snowman / cookie / sandcastle / star-block)
    if (style === 'ice') {
      // Cute Snowman!
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, -width * 0.3, width * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -width * 0.72, width * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Scarf
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.roundRect(-width * 0.22, -width * 0.56, width * 0.44, width * 0.11, width * 0.05);
      ctx.fill();
      ctx.stroke();

      // Cute eyes & carrot nose
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(-width * 0.09, -width * 0.75, width * 0.035, 0, Math.PI * 2);
      ctx.arc(width * 0.09, -width * 0.75, width * 0.035, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FF8C42';
      ctx.beginPath();
      ctx.moveTo(0, -width * 0.71);
      ctx.lineTo(width * 0.14, -width * 0.68);
      ctx.lineTo(0, -width * 0.65);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'candy') {
      // Cute Giant Chocolate Chip Cookie!
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, -width * 0.44, width * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Chocolate chips & cute eyes
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.arc(-width * 0.22, -width * 0.62, width * 0.06, 0, Math.PI * 2);
      ctx.arc(width * 0.22, -width * 0.58, width * 0.06, 0, Math.PI * 2);
      ctx.arc(0, -width * 0.22, width * 0.055, 0, Math.PI * 2);
      ctx.fill();

      drawCuteFace(ctx, 0, -width * 0.44, width * 0.26);
    } else if (style === 'beach') {
      // Cute Sandcastle
      ctx.fillStyle = '#FBBF24';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.roundRect(-width * 0.42, -width * 0.62, width * 0.84, width * 0.62, width * 0.08);
      ctx.fill();
      ctx.stroke();
      // Battlements
      for (const bx of [-0.34, 0, 0.34]) {
        ctx.beginPath();
        ctx.roundRect(width * (bx - 0.1), -width * 0.78, width * 0.2, width * 0.2, width * 0.04);
        ctx.fill();
        ctx.stroke();
      }
      // Door
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(0, 0, width * 0.16, Math.PI, 0);
      ctx.fill();
    } else {
      // Cute sleepy smiling pastel boulder / star-cloud block
      ctx.fillStyle = style === 'sky' ? '#C4B5FD' : '#CBD5E1';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.roundRect(-width * 0.46, -width * 0.72, width * 0.92, width * 0.72, width * 0.34);
      ctx.fill();
      ctx.stroke();

      // Highlight
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-width * 0.18, -width * 0.54, width * 0.16, width * 0.08, -0.3, 0, Math.PI * 2);
      ctx.fill();

      drawCuteFace(ctx, 0, -width * 0.34, width * 0.28);
    }
  } else {
    // Moving cute obstacle (waddling baby duck / rolling snowball / beach crab!)
    const wobble = Math.sin(time * 12) * 0.12;
    ctx.rotate(wobble);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;

    if (style === 'ice') {
      // Rolling smiling snowball
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(0, -width * 0.4, width * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, 0, -width * 0.4, width * 0.26);
    } else if (style === 'beach') {
      // Cute smiling red beach crab
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(0, -width * 0.3, width * 0.42, width * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawCuteFace(ctx, 0, -width * 0.3, width * 0.24);
    } else {
      // Cute yellow waddling baby duckling!
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, -width * 0.36, width * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Beak
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.ellipse(0, -width * 0.31, width * 0.11, width * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Eyes
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.arc(-width * 0.13, -width * 0.42, width * 0.045, 0, Math.PI * 2);
      ctx.arc(width * 0.13, -width * 0.42, width * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawItemSprite(
  ctx: CanvasRenderingContext2D,
  kind: ItemKind,
  x: number,
  y: number,
  size: number,
  time: number
): void {
  if (size < 6) return;
  const bob = Math.sin(time * 6 + x * 0.02) * size * 0.12;
  ctx.save();
  ctx.translate(x, y - size * 0.55 + bob);
  const lw = Math.max(1.3, size * 0.06);

  if (kind === 'star') {
    // Soft golden glow
    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2);
    ctx.fill();
    drawMiniStar(ctx, 0, 0, size * 0.48, '#FDE047', lw);
    // Cute shine dot
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-size * 0.1, -size * 0.12, size * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'rainbow') {
    // Rainbow booster arch badge!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const arcs = ['#FB7185', '#FBBF24', '#4ADE80', '#60A5FA', '#A78BFA'];
    arcs.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2, size * 0.085);
      ctx.beginPath();
      ctx.arc(0, size * 0.15, size * (0.4 - i * 0.065), Math.PI, 0);
      ctx.stroke();
    });
  } else if (kind === 'heart') {
    // Sweet Heart Candy!
    ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    const s = size * 0.38;
    ctx.moveTo(0, s * 0.9);
    ctx.bezierCurveTo(-s * 1.4, s * 0.1, -s * 1.1, -s * 1.1, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 1.1, -s * 1.1, s * 1.4, s * 0.1, 0, s * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Magnet Balloon!
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // U-shaped red magnet
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = Math.max(2.4, size * 0.15);
    ctx.beginPath();
    ctx.arc(0, -size * 0.02, size * 0.23, 0, Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-size * 0.31, -size * 0.2, size * 0.16, size * 0.16);
    ctx.fillRect(size * 0.15, -size * 0.2, size * 0.16, size * 0.16);
  }

  ctx.restore();
}

export function drawFinishGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  roadHalfW: number,
  goalLabel: string
): void {
  if (roadHalfW < 10) return;
  const w = roadHalfW * 2.15;
  const h = roadHalfW * 1.35;
  const pillarW = Math.max(4, roadHalfW * 0.16);
  const lw = Math.max(1.5, roadHalfW * 0.025);

  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;

  // Left & right candy-striped pillars
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h, pillarW, h, pillarW * 0.3);
  ctx.roundRect(w * 0.5 - pillarW, -h, pillarW, h, pillarW * 0.3);
  ctx.fill();
  ctx.stroke();

  // Rainbow banner arch
  const bannerH = h * 0.34;
  const grad = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
  grad.addColorStop(0, '#FB7185');
  grad.addColorStop(0.25, '#FBBF24');
  grad.addColorStop(0.5, '#4ADE80');
  grad.addColorStop(0.75, '#38BDF8');
  grad.addColorStop(1, '#A78BFA');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-w * 0.54, -h - bannerH * 0.45, w * 1.08, bannerH, bannerH * 0.4);
  ctx.fill();
  ctx.stroke();

  // Checkered strip & label
  if (roadHalfW > 36) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(bannerH * 0.55)}px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = Math.max(2, bannerH * 0.12);
    const label = `🏁 ${goalLabel} 🏁`;
    ctx.strokeText(label, 0, -h + bannerH * 0.06);
    ctx.fillText(label, 0, -h + bannerH * 0.06);
  }

  ctx.restore();
}

export function drawMiniStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  lineWidth: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.48;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCuteFace(ctx: CanvasRenderingContext2D, cx: number, cy: number, span: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(cx - span * 0.42, cy - span * 0.1, span * 0.13, 0, Math.PI * 2);
  ctx.arc(cx + span * 0.42, cy - span * 0.1, span * 0.13, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - span * 0.6, cy + span * 0.12, span * 0.16, span * 0.1, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + span * 0.6, cy + span * 0.12, span * 0.16, span * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Little smile
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = Math.max(1.2, span * 0.1);
  ctx.beginPath();
  ctx.arc(cx, cy + span * 0.02, span * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}
