// BLENDSMITH — boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between four
// screens: title, play, paused and game over.
//
// ?seed=N fixes the dealt blends. ?shot=start|play|late|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FORGED, EVENT_OVER, EVENT_TIMEOUT, EVENT_WRONG } from './world.js';
import {
  ACTION_BACKSPACE, ACTION_CONFIRM, ACTION_HINT, ACTION_PAUSE, ACTION_SUBMIT, createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, 1.6);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Forge 12 blends in 3 rounds. 3 lives.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(
      world.state.won
        ? `Master Smith! Score ${world.state.score}. ${world.state.forged.length} of 12 blends forged.`
        : `Game over. Score ${world.state.score}. Best ${best}.`,
    );
  }

  function handleActions() {
    const events = input.takeEvents();
    if (screen === SCREEN_PLAY) {
      for (const event of events) {
        if (typeof event === 'string') world.typeLetter(event);
        else if (event === ACTION_BACKSPACE) world.backspace();
        else if (event === ACTION_HINT) world.hint();
        else if (event === ACTION_SUBMIT) {
          const result = world.submit();
          if (result & EVENT_OVER) endGame();
          else if (result & (EVENT_FORGED | EVENT_WRONG)) announce(world.state.feedback);
          if (screen === SCREEN_OVER) return;
        } else if (event === ACTION_PAUSE) {
          screen = SCREEN_PAUSED;
          announce('Paused.');
        }
      }
    } else if (screen === SCREEN_PAUSED) {
      if (events.includes(ACTION_PAUSE) || events.includes(ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (events.includes(ACTION_CONFIRM)) {
      startGame();
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const events = world.step(STEP);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_TIMEOUT) announce(world.state.feedback);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, now / 1000);
  }

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const hit = renderer.hitTest((event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY);
    if (!hit) return;
    if (hit.kind === 'start') {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (hit.kind === 'key') {
      if (hit.label === 'HINT') world.hint();
      else if (hit.label === '⌫') world.backspace();
      else world.typeLetter(hit.label);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Blendsmith. Two words walk into a blender. Press Space or click to forge.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
