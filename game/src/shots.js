// The screenshot scenes behind ?shot=start|play|late|end. Each one plays the real rules
// forward from a fresh world, steering with the world's own methods, so every frame is
// what a short game really looks like — and the same seed always gives the same frame.
//   start — the how-to-play title screen with the SMOKE + FOG demo.
//   play  — mid-round 1: three blends forged, the fourth half-typed, streak x3.
//   late  — mid-round 3: nine blends done, a rare blend half-typed, streak x5.
//   end   — the forge complete: 10 of 12 forged, final score on the table.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function typeWord(world, word) {
  for (const letter of word) world.typeLetter(letter);
}

function forgeBlend(world, blend) {
  typeWord(world, blend.word);
  world.submit();
}

/** Play `count` blends correctly from the world's queue, in order. */
function forgeCount(world, count) {
  for (let i = 0; i < count; i += 1) {
    forgeBlend(world, world.state.queue[world.state.blendIndex]);
  }
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Three blends forged, the fourth half-typed: the feedback banner carries the
    // last forge, and the bank, streak and score already show a game in full swing.
    forgeCount(world, 3);
    const current = world.state.current;
    typeWord(world, current.word.slice(0, 3));
    world.state.timeLeft = 17.3;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'late') {
    forgeCount(world, 8);
    // The ninth blend beats the pilot: three wrong submits, a life lost.
    const missed = world.state.current;
    typeWord(world, missed.word.slice(0, missed.word.length - 1) + 'X');
    world.submit();
    world.backspace();
    world.backspace();
    typeWord(world, 'QZ');
    world.submit();
    typeWord(world, 'QZ');
    world.submit();
    const current = world.state.current;
    typeWord(world, current.word.slice(0, 2));
    world.state.timeLeft = 9.4;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    forgeCount(world, 10);
    // Two blends lost to the clock.
    world.state.timeLeft = 0.1;
    world.step(1);
    world.state.timeLeft = 0.1;
    world.step(1);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
