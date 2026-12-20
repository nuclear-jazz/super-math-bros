/**
 * Visual 8-bit Math Hint Renderer (v0.6.0).
 * Pops up a crisp pixel visual diagram (Ruler for mm/cm/m, Fraction Pizza/Bar for 1/2 & 3/4,
 * Quarter-Squares for decimals like 2.25, Number-Bar for +, -, ×, :) whenever a child misses a task.
 */

export function drawVisualHintCard(ctx, canvasW, hintState, lang = 'de') {
  if (!hintState || !hintState.task) return;
  const { task } = hintState;
  const prompt = task.prompt[lang] || task.prompt.de;
  const hintText = task.hint[lang] || task.hint.de;
  const topic = task.topic;

  const w = 310;
  const h = 112;
  const x = canvasW - w - 16;
  const y = 54;

  ctx.save();
  // Drop shadow & retro card frame
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.fillRect(x + 4, y + 4, w, h);
  ctx.fillStyle = '#fcd844';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(18, 26, 62, 0.96)';
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);

  // Header
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fcd844';
  ctx.fillText(lang === 'de' ? '💡 MATHE-BILDTIPP:' : '💡 VISUAL MATH HINT:', x + 12, y + 8);

  // Topic-specific pixel diagram in middle area (y + 26 .. y + 82)
  if (topic === 'units') {
    drawRulerDiagram(ctx, x + 14, y + 26, w - 28);
  } else if (topic === 'fractions') {
    drawFractionDiagram(ctx, x + 14, y + 26, w - 28, prompt);
  } else if (topic === 'decimals') {
    drawDecimalDiagram(ctx, x + 14, y + 26, w - 28, prompt);
  } else {
    drawArithmeticBar(ctx, x + 14, y + 26, w - 28, topic, prompt);
  }

  // Bottom text tip
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillStyle = '#d8e8ff';
  ctx.textAlign = 'left';
  ctx.fillText(hintText, x + 12, y + h - 20, w - 24);
  ctx.restore();
}

function drawRulerDiagram(ctx, x, y, w) {
  // Golden pixel ruler showing 1 cm = 10 mm and 1 m = 100 cm
  const rw = w;
  const rh = 28;
  ctx.fillStyle = '#f8c838';
  ctx.fillRect(x, y, rw, rh);
  ctx.strokeStyle = '#141420';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, rw, rh);

  // 20 millimeter ticks across 2 centimeters
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const tx = x + Math.round((i / steps) * (rw - 12)) + 6;
    const isCm = i % 10 === 0;
    const isHalf = i % 5 === 0;
    const tickH = isCm ? 15 : isHalf ? 11 : 7;
    ctx.fillStyle = '#141420';
    ctx.fillRect(tx, y, 2, tickH);
    if (isCm) {
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${i / 10}cm`, tx, y + 17);
    }
  }
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillStyle = '#78f098';
  ctx.textAlign = 'left';
  ctx.fillText('1 cm = 10 mm   |   1 m = 100 cm', x, y + 36);
}

function drawFractionDiagram(ctx, x, y, w, prompt) {
  const m = prompt.match(/(\d+)\s*\/\s*(\d+)/);
  const num = m ? Math.min(8, Math.max(1, parseInt(m[1], 10))) : 1;
  const den = m ? Math.min(8, Math.max(2, parseInt(m[2], 10))) : 2;

  // Pixel Pizza circle on left
  const cx = x + 30;
  const cy = y + 26;
  const r = 22;
  for (let i = 0; i < den; i++) {
    const a0 = -Math.PI / 2 + (i / den) * Math.PI * 2;
    const a1 = -Math.PI / 2 + ((i + 1) / den) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i < num ? '#f8a828' : '#2a3868';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Matching fraction bar on right
  const bx = x + 68;
  const bw = w - 74;
  const segW = Math.floor(bw / den);
  for (let i = 0; i < den; i++) {
    ctx.fillStyle = i < num ? '#32c850' : '#2a3868';
    ctx.fillRect(bx + i * segW, y + 10, segW - 2, 24);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx + i * segW, y + 10, segW - 2, 24);
  }
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillStyle = '#fcd844';
  ctx.textAlign = 'left';
  ctx.fillText(`${num}/${den}  (${num} von ${den} Teilen)`, bx, y + 40);
}

function drawDecimalDiagram(ctx, x, y, w, prompt) {
  const nums = prompt.match(/\d+(?:\.\d+)?/g) || ['2.25'];
  const val = parseFloat(nums[0]) || 2.25;
  const wholes = Math.min(4, Math.floor(val));
  const frac = Math.round((val - Math.floor(val)) * 4); // quarters: 0..3

  const sq = 26;
  let curX = x + 4;
  for (let i = 0; i < wholes; i++) {
    ctx.fillStyle = '#38a8f8';
    ctx.fillRect(curX, y + 8, sq, sq);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(curX, y + 8, sq, sq);
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('1', curX + sq / 2, y + 16);
    curX += sq + 6;
  }
  if (frac > 0) {
    // Draw a 4-quarter square showing 0.25 / 0.50 / 0.75!
    const half = sq / 2;
    const quads = [
      [0, 0], [half, 0], [0, half], [half, half],
    ];
    quads.forEach(([qx, qy], idx) => {
      ctx.fillStyle = idx < frac ? '#fcd844' : '#2a3868';
      ctx.fillRect(curX + qx, y + 8 + qy, half, half);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(curX + qx, y + 8 + qy, half, half);
    });
  }
  ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillStyle = '#78f098';
  ctx.textAlign = 'left';
  ctx.fillText('0.25 = 1/4  •  0.5 = 1/2  •  0.75 = 3/4', x, y + 42);
}

function drawArithmeticBar(ctx, x, y, w, topic, prompt) {
  // Visual number-line jump or grouping diagram
  ctx.strokeStyle = '#78e8fc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 34);
  ctx.lineTo(x + w - 8, y + 34);
  ctx.stroke();

  for (let i = 0; i <= 4; i++) {
    const tx = x + 10 + Math.round((i / 4) * (w - 20));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tx - 1, y + 28, 3, 12);
  }
  // Cute jump arcs
  ctx.strokeStyle = '#fcd844';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + w * 0.32, y + 32, 26, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w * 0.65, y + 32, 26, Math.PI, 0);
  ctx.stroke();

  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.fillStyle = '#fcd844';
  ctx.textAlign = 'center';
  const badge = topic === 'mul' ? '× GRUPPEN' : topic === 'div' ? ': AUFTEILEN' : prompt;
  ctx.fillText(badge, x + w / 2, y + 4);
}
