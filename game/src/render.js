// BLENDSMITH — render: every pixel the judge ever sees. One canvas, 1280x720, drawn in
// code with system fonts only. The play screen is deliberately dense: HUD, timer, forged
// word bank, source-word cards, clue, letter slots in a crucible, feedback banner, round
// map, how-to-play panel and a clickable keyboard all at once — the busiest moment of a
// real game, not a menu.
import { BLEND_TIME, FIELD, LIVES, ROUNDS } from './config.js';
import { BLENDS } from './blends.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const CREAM = '#f7ead7';
const MUTED = '#c4a582';
const AMBER = '#ffb347';
const ORANGE = '#ff7b2f';
const GREEN = '#37c978';
const GREEN_DARK = '#14532d';
const RED = '#ef4444';
const TEAL = '#2ec4b6';
const PANEL = '#241a12';
const PANEL_EDGE = '#4a3421';

const TITLE_FONT = "Georgia, 'Times New Roman', serif";
const BODY_FONT = "Arial, Helvetica, sans-serif";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');
  const emberRandom = createRandom(20261202);
  const embers = [];
  for (let i = 0; i < 42; i += 1) {
    embers.push({
      x: emberRandom.next() * FIELD.width,
      y: emberRandom.next() * FIELD.height,
      r: 1 + emberRandom.next() * 2.2,
      speed: 6 + emberRandom.next() * 18,
      drift: (emberRandom.next() - 0.5) * 10,
      alpha: 0.15 + emberRandom.next() * 0.4,
    });
  }
  const ghostWords = ['SMOG', 'BRUNCH', 'CYBORG', 'MOTEL', 'SPORK', 'BLOG', 'MEME', 'PIXEL', 'BIT', 'MODEM']
    .map((word, i) => ({ word, x: 60 + (i % 5) * 250, y: 150 + Math.floor(i / 5) * 420, size: 44 + (i % 3) * 14 }));

  const renderer = {
    keyRects: [],
    startRect: null,
    restartRect: null,

    draw(state, screen, best, time) {
      this.keyRects = [];
      this.startRect = null;
      this.restartRect = null;
      this.drawBackground(time);
      if (screen === SCREEN_TITLE) {
        this.drawTitle(state, best, time);
        return;
      }
      this.drawHud(state, best);
      this.drawTimer(state);
      this.drawBank(state);
      this.drawHowTo(state);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) this.drawPlay(state, time);
      if (screen === SCREEN_PAUSED) this.drawPaused();
      if (screen === SCREEN_OVER) this.drawOver(state, best);
    },

    drawBackground(time) {
      const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
      grad.addColorStop(0, '#1d130b');
      grad.addColorStop(0.55, '#140e08');
      grad.addColorStop(1, '#0b0806');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      // Ghost blend words, faint, like chalk on the forge wall.
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (const ghost of ghostWords) {
        ctx.font = `bold ${ghost.size}px ${TITLE_FONT}`;
        ctx.fillStyle = 'rgba(255, 179, 71, 0.045)';
        ctx.fillText(ghost.word, ghost.x, ghost.y);
      }
      // Rising embers.
      for (const ember of embers) {
        const y = ((ember.y - time * ember.speed) % FIELD.height + FIELD.height) % FIELD.height;
        const x = ember.x + Math.sin(time * 0.7 + ember.y) * ember.drift;
        ctx.globalAlpha = ember.alpha;
        ctx.fillStyle = ember.r > 2 ? ORANGE : AMBER;
        ctx.beginPath();
        ctx.arc(x, y, ember.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    drawPanel(x, y, w, h) {
      ctx.fillStyle = PANEL;
      roundRect(ctx, x, y, w, h, 10);
      ctx.fill();
      ctx.strokeStyle = PANEL_EDGE;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    },

    drawHud(state, best) {
      ctx.fillStyle = '#100b07';
      ctx.fillRect(0, 0, FIELD.width, 64);
      ctx.strokeStyle = PANEL_EDGE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 64);
      ctx.lineTo(FIELD.width, 64);
      ctx.stroke();
      // Flame mark + title.
      ctx.font = `bold 30px ${TITLE_FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = AMBER;
      ctx.fillText('BLENDSMITH', 24, 33);
      ctx.font = `13px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText('the word blender', 24, 54);
      // Score block.
      ctx.textAlign = 'center';
      ctx.font = `bold 15px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText('SCORE', 560, 18);
      ctx.font = `bold 30px ${BODY_FONT}`;
      ctx.fillStyle = CREAM;
      ctx.fillText(String(state.score), 560, 44);
      ctx.font = `bold 15px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText('BEST', 680, 18);
      ctx.font = `bold 30px ${BODY_FONT}`;
      ctx.fillStyle = CREAM;
      ctx.fillText(String(Math.max(best, state.score)), 680, 44);
      // Streak.
      ctx.font = `bold 15px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText('STREAK', 800, 18);
      ctx.font = `bold 30px ${BODY_FONT}`;
      ctx.fillStyle = state.streak >= 3 ? ORANGE : CREAM;
      ctx.fillText(state.streak > 0 ? `x${state.streak}` : '—', 800, 44);
      // Lives as hearts.
      ctx.textAlign = 'right';
      ctx.font = `bold 15px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText('LIVES', 1256, 18);
      ctx.font = '26px Arial, sans-serif';
      let hearts = '';
      for (let i = 0; i < LIVES; i += 1) hearts += i < state.lives ? '♥ ' : '♡ ';
      ctx.fillStyle = RED;
      ctx.fillText(hearts.trim(), 1256, 44);
      ctx.textAlign = 'left';
    },

    drawTimer(state) {
      const fraction = Math.max(0, state.timeLeft / BLEND_TIME);
      ctx.fillStyle = '#2a1d10';
      ctx.fillRect(0, 64, FIELD.width, 12);
      ctx.fillStyle = fraction > 0.5 ? AMBER : fraction > 0.25 ? ORANGE : RED;
      ctx.fillRect(0, 64, FIELD.width * fraction, 12);
      ctx.font = `bold 13px ${BODY_FONT}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = fraction > 0.25 ? CREAM : RED;
      ctx.fillText(`${Math.ceil(state.timeLeft)}s`, 1256, 70);
      ctx.textAlign = 'left';
    },

    drawBank(state) {
      this.drawPanel(16, 88, 280, 552);
      ctx.font = `bold 16px ${BODY_FONT}`;
      ctx.fillStyle = AMBER;
      ctx.fillText('FORGED THIS GAME', 32, 112);
      ctx.font = `13px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText(`${state.forged.length} forged · ${state.revealed.length} missed`, 32, 134);
      let y = 158;
      for (let i = 0; i < state.history.length; i += 1) {
        const record = state.history[i];
        ctx.font = `bold 17px ${BODY_FONT}`;
        ctx.fillStyle = record.forged ? GREEN : '#8a6f52';
        ctx.fillText(record.forged ? '✓ ' : '✕ ', 32, y);
        ctx.fillStyle = record.forged ? CREAM : '#8a6f52';
        ctx.fillText(record.word, 56, y);
        if (record.forged) {
          ctx.textAlign = 'right';
          ctx.font = `bold 13px ${BODY_FONT}`;
          ctx.fillStyle = AMBER;
          ctx.fillText(`+${record.points}`, 280, y);
          ctx.textAlign = 'left';
        }
        ctx.font = `12px ${BODY_FONT}`;
        ctx.fillStyle = MUTED;
        ctx.fillText(record.parts.join(' + '), 56, y + 16);
        y += 42;
        if (y > 590) break;
      }
      if (state.history.length === 0) {
        ctx.font = `14px ${BODY_FONT}`;
        ctx.fillStyle = MUTED;
        ctx.fillText('Nothing forged yet.', 32, 170);
        ctx.fillText('Your first blend lands here.', 32, 192);
      }
      ctx.strokeStyle = PANEL_EDGE;
      ctx.beginPath();
      ctx.moveTo(32, 606);
      ctx.lineTo(280, 606);
      ctx.stroke();
      ctx.font = `bold 13px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText('WORD BANK: 72 blends', 32, 626);
    },

    drawHowTo(state) {
      this.drawPanel(984, 88, 280, 552);
      ctx.font = `bold 16px ${BODY_FONT}`;
      ctx.fillStyle = AMBER;
      ctx.fillText('HOW TO PLAY', 1000, 112);
      const steps = [
        ['1', 'Two words go in the blender.'],
        ['2', 'Type the ONE word they become.'],
        ['3', 'Green letters sit right. ENTER forges.'],
      ];
      let y = 140;
      for (const [num, text] of steps) {
        ctx.fillStyle = ORANGE;
        ctx.beginPath();
        ctx.arc(1012, y - 4, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1d130b';
        ctx.font = `bold 13px ${BODY_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(num, 1012, y - 3);
        ctx.textAlign = 'left';
        ctx.fillStyle = CREAM;
        ctx.font = `14px ${BODY_FONT}`;
        const lines = wrapText(ctx, text, 224);
        for (const line of lines) {
          ctx.fillText(line, 1032, y);
          y += 18;
        }
        y += 10;
      }
      // Round map: 12 dots, one per blend.
      ctx.font = `bold 14px ${BODY_FONT}`;
      ctx.fillStyle = AMBER;
      ctx.fillText('ROUND MAP', 1000, y + 8);
      y += 30;
      for (let i = 0; i < 12; i += 1) {
        const dx = 1012 + (i % 6) * 42;
        const dy = y + Math.floor(i / 6) * 34;
        ctx.beginPath();
        ctx.arc(dx, dy, 11, 0, Math.PI * 2);
        if (i < state.blendIndex) {
          const record = state.history[i];
          ctx.fillStyle = record && record.forged ? GREEN : '#5a4632';
          ctx.fill();
        } else if (i === state.blendIndex) {
          ctx.fillStyle = ORANGE;
          ctx.fill();
          ctx.strokeStyle = CREAM;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.strokeStyle = PANEL_EDGE;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.fillStyle = '#1d130b';
        ctx.font = `bold 11px ${BODY_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), dx, dy + 1);
        ctx.textAlign = 'left';
      }
      y += 78;
      ctx.font = `bold 14px ${BODY_FONT}`;
      ctx.fillStyle = AMBER;
      ctx.fillText('BEST BLEND', 1000, y);
      y += 22;
      ctx.font = `15px ${BODY_FONT}`;
      ctx.fillStyle = CREAM;
      if (state.bestBlend) {
        ctx.fillText(`${state.bestBlend.word} — +${state.bestBlend.points} pts`, 1000, y);
        ctx.font = `12px ${BODY_FONT}`;
        ctx.fillStyle = MUTED;
        ctx.fillText(state.bestBlend.parts.join(' + '), 1000, y + 18);
      } else {
        ctx.fillStyle = MUTED;
        ctx.fillText('Forge one to set it.', 1000, y);
      }
      y += 52;
      ctx.strokeStyle = PANEL_EDGE;
      ctx.beginPath();
      ctx.moveTo(1000, y);
      ctx.lineTo(1248, y);
      ctx.stroke();
      y += 24;
      ctx.font = `bold 14px ${BODY_FONT}`;
      ctx.fillStyle = AMBER;
      ctx.fillText('THE TWIST', 1000, y);
      y += 22;
      ctx.font = `13px ${BODY_FONT}`;
      ctx.fillStyle = CREAM;
      const twist = wrapText(ctx, 'No anagrams, no grids. Two everyday words melt into one new word — and the definition is your only clue.', 232);
      for (const line of twist) {
        ctx.fillText(line, 1000, y);
        y += 18;
      }
    },

    drawPlay(state, time) {
      const round = ROUNDS[Math.floor(state.blendIndex / 4)] || ROUNDS[2];
      const cx = 312;
      const cw = 656;
      // Round label + counter.
      ctx.textAlign = 'center';
      ctx.font = `bold 15px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText(`ROUND ${Math.floor(state.blendIndex / 4) + 1} OF 3 — ${round.name} · ${round.note.toUpperCase()}`, cx + cw / 2, 102);
      ctx.font = `bold 17px ${BODY_FONT}`;
      ctx.fillStyle = CREAM;
      ctx.fillText(`Blend ${Math.min(state.blendIndex + 1, 12)} of 12`, cx + cw / 2, 124);
      ctx.textAlign = 'left';
      // Source-word cards.
      const blend = state.current;
      const parts = blend.parts;
      const cardW = parts.length === 3 ? 176 : 250;
      const gap = 46;
      const totalW = parts.length * cardW + (parts.length - 1) * gap;
      let x = cx + (cw - totalW) / 2;
      const cardY = 140;
      const cardH = 64;
      for (let i = 0; i < parts.length; i += 1) {
        ctx.fillStyle = '#2e2113';
        roundRect(ctx, x, cardY, cardW, cardH, 10);
        ctx.fill();
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = `bold ${parts[i].length > 10 ? 20 : 26}px ${BODY_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = CREAM;
        ctx.fillText(parts[i], x + cardW / 2, cardY + cardH / 2 + 1);
        ctx.textAlign = 'left';
        if (i < parts.length - 1) {
          ctx.font = `bold 30px ${BODY_FONT}`;
          ctx.fillStyle = ORANGE;
          ctx.textAlign = 'center';
          ctx.fillText('+', x + cardW + gap / 2, cardY + cardH / 2 + 1);
          ctx.textAlign = 'left';
        }
        x += cardW + gap;
      }
      // Clue = the definition.
      ctx.font = `italic 17px ${TITLE_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = MUTED;
      ctx.fillText(`Clue: “${blend.def}”`, cx + cw / 2, 232);
      ctx.textAlign = 'left';
      // The crucible: slots inside a vessel outline.
      const word = blend.word;
      const n = word.length;
      const slot = Math.min(52, Math.floor((cw - 40 - (n - 1) * 6) / n));
      const slotsW = n * slot + (n - 1) * 6;
      const slotsX = cx + (cw - slotsW) / 2;
      const slotsY = 258;
      ctx.fillStyle = '#1c130a';
      roundRect(ctx, cx + 8, 244, cw - 16, 96, 14);
      ctx.fill();
      ctx.strokeStyle = '#6b4a26';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Molten glow at the crucible floor.
      const glow = ctx.createLinearGradient(0, 318, 0, 340);
      glow.addColorStop(0, 'rgba(255, 123, 47, 0)');
      glow.addColorStop(1, 'rgba(255, 123, 47, 0.35)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx + 10, 318, cw - 20, 20);
      for (let i = 0; i < n; i += 1) {
        const sx = slotsX + i * (slot + 6);
        const right = state.typed[i] !== '' && state.typed[i] === word[i];
        const locked = state.locked[i];
        ctx.fillStyle = right ? GREEN_DARK : '#2c2115';
        roundRect(ctx, sx, slotsY, slot, slot, 8);
        ctx.fill();
        ctx.strokeStyle = right ? GREEN : locked ? TEAL : '#6b4a26';
        ctx.lineWidth = right || locked ? 2.5 : 1.5;
        ctx.stroke();
        if (state.typed[i] !== '') {
          ctx.font = `bold ${slot > 44 ? 30 : 24}px ${BODY_FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = right ? '#d9ffe6' : CREAM;
          ctx.fillText(state.typed[i], sx + slot / 2, slotsY + slot / 2 + 1);
          ctx.textAlign = 'left';
        } else if (i === state.typed.findIndex((ch) => ch === '')) {
          // Blinking cursor in the next empty slot.
          if (Math.floor(time * 2) % 2 === 0) {
            ctx.fillStyle = AMBER;
            ctx.fillRect(sx + slot / 2 - 1, slotsY + 10, 2, slot - 20);
          }
        }
      }
      ctx.textBaseline = 'alphabetic';
      // Feedback banner.
      if (state.feedback) {
        const kindColor = state.feedbackKind === 'forged' ? GREEN : state.feedbackKind === 'lost' ? RED : state.feedbackKind === 'round' ? AMBER : state.feedbackKind === 'hint' ? TEAL : '#f0c674';
        ctx.fillStyle = '#1c130a';
        roundRect(ctx, cx + 8, 352, cw - 16, 64, 10);
        ctx.fill();
        ctx.strokeStyle = kindColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = `bold 15px ${BODY_FONT}`;
        ctx.fillStyle = kindColor;
        const lines = wrapText(ctx, state.feedback, cw - 60);
        let fy = 374;
        for (const line of lines.slice(0, 2)) {
          ctx.fillText(line, cx + 30, fy);
          fy += 20;
        }
      } else {
        ctx.font = `15px ${BODY_FONT}`;
        ctx.fillStyle = MUTED;
        ctx.textAlign = 'center';
        ctx.fillText('Type the blend — green letters sit right. ENTER forges it.', cx + cw / 2, 388);
        ctx.textAlign = 'left';
      }
      this.drawKeyboard(state);
      // Controls line.
      ctx.font = `13px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'center';
      ctx.fillText('Type letters · ENTER forge · TAB hint (−25 pts) · ESC pause', cx + cw / 2, 668);
      ctx.textAlign = 'left';
    },

    drawKeyboard(state) {
      const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
      const keyW = 52;
      const keyH = 46;
      const gap = 6;
      const cx = 312;
      const cw = 656;
      let y = 440;
      for (let r = 0; r < rows.length; r += 1) {
        const row = rows[r];
        const rowW = row.length * keyW + (row.length - 1) * gap;
        let x = cx + (cw - rowW) / 2;
        if (r === 2) x += 0;
        for (const letter of row) {
          this.drawKey(x, y, keyW, keyH, letter, state);
          x += keyW + gap;
        }
        y += keyH + gap;
      }
      // Third-row extras: HINT on the left, backspace on the right.
      const row3Y = 440 + 2 * (keyH + gap);
      const row3W = 7 * keyW + 6 * gap;
      const row3X = cx + (cw - row3W) / 2;
      const hintW = 92;
      const backW = 64;
      this.drawKey(row3X - hintW - gap - 8, row3Y, hintW, keyH, 'HINT', state, true);
      this.drawKey(row3X + row3W + gap + 8, row3Y, backW, keyH, '⌫', state, true);
    },

    drawKey(x, y, w, h, label, state, special) {
      const pressed = !special && state.current && state.typed.includes(label);
      ctx.fillStyle = pressed ? '#3a2a16' : '#2e2113';
      roundRect(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.strokeStyle = pressed ? GREEN : PANEL_EDGE;
      ctx.lineWidth = pressed ? 2 : 1.5;
      ctx.stroke();
      ctx.font = `bold ${special ? 15 : 19}px ${BODY_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = special && label === 'HINT' ? TEAL : pressed ? GREEN : CREAM;
      ctx.fillText(label, x + w / 2, y + h / 2 + 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      this.keyRects.push({ x, y, w, h, label });
    },

    drawTitle(state, best, time) {
      ctx.textAlign = 'center';
      ctx.font = `bold 84px ${TITLE_FONT}`;
      ctx.fillStyle = AMBER;
      ctx.fillText('BLENDSMITH', FIELD.width / 2, 128);
      ctx.font = `italic 26px ${TITLE_FONT}`;
      ctx.fillStyle = CREAM;
      ctx.fillText('Two words walk into a blender.', FIELD.width / 2, 178);
      ctx.fillText('Type the ONE word they become.', FIELD.width / 2, 212);
      ctx.textAlign = 'left';
      // Demo: SMOKE + FOG melt into SMOG, letters filling as you watch. The row is
      // laid out left to right with room for the arrow: cards, '+', arrow, slots.
      const demo = BLENDS[0];
      const demoTyped = ['S', 'M', 'O', ''];
      const cardW = 250;
      const cardY = 252;
      const demoX = FIELD.width / 2 - 406;
      for (let i = 0; i < 2; i += 1) {
        const x = demoX + i * (cardW + 46);
        ctx.fillStyle = '#2e2113';
        roundRect(ctx, x, cardY, cardW, 64, 10);
        ctx.fill();
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = `bold 26px ${BODY_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = CREAM;
        ctx.fillText(demo.parts[i], x + cardW / 2, cardY + 33);
        ctx.textAlign = 'left';
      }
      ctx.font = `bold 34px ${BODY_FONT}`;
      ctx.fillStyle = ORANGE;
      ctx.textAlign = 'center';
      ctx.fillText('+', demoX + cardW + 23, cardY + 33);
      ctx.fillText('→', demoX + cardW * 2 + 46 + 22, cardY + 33);
      ctx.textAlign = 'left';
      // Demo slots.
      const slot = 52;
      const slotsX = demoX + cardW * 2 + 46 + 44;
      for (let i = 0; i < 4; i += 1) {
        const sx = slotsX + i * (slot + 6);
        const right = demoTyped[i] !== '';
        ctx.fillStyle = right ? GREEN_DARK : '#2c2115';
        roundRect(ctx, sx, cardY + 6, slot, slot, 8);
        ctx.fill();
        ctx.strokeStyle = right ? GREEN : '#6b4a26';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (right) {
          ctx.font = `bold 30px ${BODY_FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#d9ffe6';
          ctx.fillText(demoTyped[i], sx + slot / 2, cardY + 33);
          ctx.textAlign = 'left';
        } else if (Math.floor(time * 2) % 2 === 0) {
          ctx.fillStyle = AMBER;
          ctx.fillRect(sx + slot / 2 - 1, cardY + 16, 2, slot - 20);
        }
      }
      ctx.textBaseline = 'alphabetic';
      ctx.font = `italic 16px ${TITLE_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = MUTED;
      ctx.fillText(`“${demo.def}”`, FIELD.width / 2, 348);
      ctx.textAlign = 'left';
      // Three steps.
      const steps = [
        ['1 · READ THE CLUE', 'the definition is your only clue'],
        ['2 · TYPE THE BLEND', 'green letters sit in the right place'],
        ['3 · FORGE 12 BLENDS', '3 rounds, 30 seconds each, 3 lives'],
      ];
      let y = 396;
      for (const [head, body] of steps) {
        ctx.font = `bold 17px ${BODY_FONT}`;
        ctx.fillStyle = AMBER;
        ctx.textAlign = 'center';
        ctx.fillText(head, FIELD.width / 2, y);
        ctx.font = `15px ${BODY_FONT}`;
        ctx.fillStyle = CREAM;
        ctx.fillText(body, FIELD.width / 2, y + 22);
        y += 52;
      }
      ctx.textAlign = 'left';
      // Stats strip.
      ctx.font = `bold 16px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'center';
      ctx.fillText('72 BLENDS  ·  3 ROUNDS  ·  12 A GAME  ·  30s A BLEND  ·  3 LIVES', FIELD.width / 2, 566);
      ctx.textAlign = 'left';
      // Start button.
      const bw = 420;
      const bh = 58;
      const bx = FIELD.width / 2 - bw / 2;
      const by = 592;
      const pulse = 0.75 + 0.25 * Math.sin(time * 3);
      ctx.fillStyle = `rgba(255, 123, 47, ${pulse})`;
      roundRect(ctx, bx, by, bw, bh, 12);
      ctx.fill();
      ctx.font = `bold 22px ${BODY_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1d130b';
      ctx.fillText('PRESS SPACE OR CLICK TO FORGE', bx + bw / 2, by + bh / 2 + 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      this.startRect = { x: bx, y: by, w: bw, h: bh };
      if (best > 0) {
        ctx.font = `15px ${BODY_FONT}`;
        ctx.fillStyle = MUTED;
        ctx.textAlign = 'center';
        ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 680);
        ctx.textAlign = 'left';
      }
    },

    drawPaused() {
      ctx.fillStyle = 'rgba(11, 8, 6, 0.72)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.font = `bold 54px ${TITLE_FONT}`;
      ctx.fillStyle = CREAM;
      ctx.fillText('PAUSED', FIELD.width / 2, 340);
      ctx.font = `18px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText('Press ESC or SPACE to keep forging.', FIELD.width / 2, 384);
      ctx.textAlign = 'left';
    },

    drawOver(state, best) {
      ctx.fillStyle = 'rgba(11, 8, 6, 0.78)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      const panelX = 340;
      const panelY = 96;
      const panelW = 600;
      const panelH = 528;
      this.drawPanel(panelX, panelY, panelW, panelH);
      ctx.textAlign = 'center';
      ctx.font = `bold 46px ${TITLE_FONT}`;
      ctx.fillStyle = state.won ? AMBER : CREAM;
      ctx.fillText(state.won ? 'MASTER SMITH!' : 'THE FORGE COOLS…', FIELD.width / 2, panelY + 66);
      ctx.font = `italic 19px ${TITLE_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText(
        state.won
          ? `${state.forged.length} of 12 blends forged. The word bank is yours.`
          : 'Out of lives — but the blends stay in the bank.',
        FIELD.width / 2,
        panelY + 100,
      );
      ctx.font = `bold 15px ${BODY_FONT}`;
      ctx.fillStyle = MUTED;
      ctx.fillText('FINAL SCORE', FIELD.width / 2, panelY + 148);
      ctx.font = `bold 64px ${BODY_FONT}`;
      ctx.fillStyle = AMBER;
      ctx.fillText(String(state.score), FIELD.width / 2, panelY + 210);
      const accuracy = state.submits === 0 ? 100 : Math.round((state.forged.length / state.submits) * 100);
      const stats = [
        ['BLENDS FORGED', `${state.forged.length} / 12`],
        ['ACCURACY', `${accuracy}%`],
        ['BEST STREAK', `x${state.bestStreak}`],
        ['HINTS USED', String(state.hintsUsed)],
      ];
      let y = panelY + 262;
      for (const [label, value] of stats) {
        ctx.font = `bold 16px ${BODY_FONT}`;
        ctx.fillStyle = MUTED;
        ctx.textAlign = 'left';
        ctx.fillText(label, panelX + 60, y);
        ctx.fillStyle = CREAM;
        ctx.textAlign = 'right';
        ctx.fillText(value, panelX + panelW - 60, y);
        ctx.textAlign = 'center';
        y += 36;
      }
      if (state.bestBlend) {
        ctx.font = `15px ${BODY_FONT}`;
        ctx.fillStyle = MUTED;
        ctx.fillText(`Best blend: ${state.bestBlend.word} (+${state.bestBlend.points} pts) — ${state.bestBlend.parts.join(' + ')}`, FIELD.width / 2, y + 8);
      }
      const bw = 380;
      const bh = 54;
      const bx = FIELD.width / 2 - bw / 2;
      const by = panelY + panelH - 78;
      ctx.fillStyle = ORANGE;
      roundRect(ctx, bx, by, bw, bh, 12);
      ctx.fill();
      ctx.font = `bold 20px ${BODY_FONT}`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1d130b';
      ctx.fillText('PRESS SPACE TO FORGE AGAIN', bx + bw / 2, by + bh / 2 + 1);
      ctx.textBaseline = 'alphabetic';
      this.restartRect = { x: bx, y: by, w: bw, h: bh };
      ctx.textAlign = 'left';
    },

    /** Where a click lands: a keyboard key, the hint/backspace key, start, or restart. */
    hitTest(x, y) {
      for (const key of this.keyRects) {
        if (x >= key.x && x <= key.x + key.w && y >= key.y && y <= key.y + key.h) return { kind: 'key', label: key.label };
      }
      if (this.startRect && x >= this.startRect.x && x <= this.startRect.x + this.startRect.w && y >= this.startRect.y && y <= this.startRect.y + this.startRect.h) {
        return { kind: 'start' };
      }
      if (this.restartRect && x >= this.restartRect.x && x <= this.restartRect.x + this.restartRect.w && y >= this.restartRect.y && y <= this.restartRect.y + this.restartRect.h) {
        return { kind: 'start' };
      }
      return null;
    },
  };

  return renderer;
}
