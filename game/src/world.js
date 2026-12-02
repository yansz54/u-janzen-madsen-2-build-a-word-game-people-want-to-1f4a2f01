// BLENDSMITH — world: the rules of the forge. A game deals 12 blends, 4 from each tier,
// in 3 rounds. The player types the one word two (or three) words blend into; the
// definition is the clue. A letter typed in its right place turns green at once. A full
// correct word forges: points for the word, the seconds left and the streak. A wrong
// submit costs 5 seconds; three wrong submits, or the timer running out, costs a life
// and reveals the word. Hints reveal one letter for 25 points.
import {
  BASE_POINTS, BLEND_TIME, BLENDS_PER_ROUND, HINT_COST, LIVES, MAX_WRONG_SUBMITS,
  ROUNDS, STREAK_BONUS, TIME_BONUS_PER_SECOND, WRONG_TIME_PENALTY,
} from './config.js';
import { BLENDS } from './blends.js';
import { shuffled } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_FORGED = 1;
export const EVENT_WRONG = 2;
export const EVENT_TIMEOUT = 4;
export const EVENT_ROUND = 8;
export const EVENT_OVER = 16;

export function createWorld(random) {
  const state = {
    queue: [],
    blendIndex: 0,
    current: null,
    typed: [],
    locked: [],
    wrongSubmits: 0,
    timeLeft: BLEND_TIME,
    score: 0,
    streak: 0,
    bestStreak: 0,
    lives: LIVES,
    forged: [],
    history: [],
    revealed: [],
    submits: 0,
    hintsUsed: 0,
    feedback: null,
    feedbackKind: '',
    over: false,
    won: false,
    bestBlend: null,
    roundBanner: '',
  };

  function dealQueue() {
    const queue = [];
    for (const round of ROUNDS) {
      const tier = shuffled(BLENDS.filter((b) => b.tier === round.tier), random);
      queue.push(...tier.slice(0, BLENDS_PER_ROUND));
    }
    return queue;
  }

  function loadBlend() {
    const blend = state.queue[state.blendIndex];
    state.current = blend;
    state.typed = blend.word.split('').map(() => '');
    state.locked = blend.word.split('').map(() => false);
    state.wrongSubmits = 0;
    state.timeLeft = BLEND_TIME;
  }

  function roundOf(index) {
    return Math.floor(index / BLENDS_PER_ROUND);
  }

  function nextBlend() {
    state.blendIndex += 1;
    if (state.blendIndex >= state.queue.length) {
      state.over = true;
      state.won = state.lives > 0;
      return EVENT_OVER;
    }
    const round = roundOf(state.blendIndex);
    if (state.blendIndex % BLENDS_PER_ROUND === 0) {
      state.roundBanner = `ROUND ${round + 1} — ${ROUNDS[round].name}`;
      state.feedback = `${state.roundBanner}: ${ROUNDS[round].note}. Harder blends, same 30 seconds.`;
      state.feedbackKind = 'round';
      loadBlend();
      return EVENT_ROUND;
    }
    loadBlend();
    return EVENT_NONE;
  }

  function revealCurrent() {
    const record = {
      word: state.current.word,
      parts: state.current.parts,
      def: state.current.def,
      forged: false,
    };
    state.history.push(record);
    state.revealed.push(record);
  }

  function loseLife() {
    state.lives -= 1;
    state.streak = 0;
    if (state.lives <= 0) {
      state.over = true;
      state.won = false;
      return EVENT_OVER;
    }
    return EVENT_NONE;
  }

  const world = {
    state,

    reset() {
      state.queue = dealQueue();
      state.blendIndex = 0;
      state.score = 0;
      state.streak = 0;
      state.bestStreak = 0;
      state.lives = LIVES;
      state.forged = [];
      state.history = [];
      state.revealed = [];
      state.submits = 0;
      state.hintsUsed = 0;
      state.feedback = null;
      state.feedbackKind = '';
      state.over = false;
      state.won = false;
      state.bestBlend = null;
      state.roundBanner = `ROUND 1 — ${ROUNDS[0].name}`;
      loadBlend();
    },

    /** The letter at a slot is green when it sits in its right place. */
    letterIsRight(index) {
      return state.typed[index] !== '' && state.typed[index] === state.current.word[index];
    },

    /** The next empty, unlocked slot the player is typing into. */
    cursor() {
      for (let i = 0; i < state.typed.length; i += 1) {
        if (state.typed[i] === '') return i;
      }
      return state.typed.length;
    },

    typeLetter(letter) {
      if (state.over) return;
      const at = this.cursor();
      if (at >= state.typed.length) return;
      state.typed[at] = letter;
    },

    backspace() {
      if (state.over) return;
      for (let i = state.typed.length - 1; i >= 0; i -= 1) {
        if (state.typed[i] !== '' && !state.locked[i]) {
          state.typed[i] = '';
          return;
        }
      }
    },

    hint() {
      if (state.over) return false;
      for (let i = 0; i < state.typed.length; i += 1) {
        if (state.typed[i] === '') {
          state.typed[i] = state.current.word[i];
          state.locked[i] = true;
          state.hintsUsed += 1;
          state.score = Math.max(0, state.score - HINT_COST);
          state.feedback = `Hint: letter ${i + 1} is ${state.current.word[i]}. (−${HINT_COST} pts)`;
          state.feedbackKind = 'hint';
          return true;
        }
      }
      return false;
    },

    submit() {
      if (state.over) return EVENT_NONE;
      if (this.cursor() < state.typed.length) return EVENT_NONE;
      state.submits += 1;
      const guess = state.typed.join('');
      if (guess === state.current.word) {
        const timeBonus = Math.ceil(state.timeLeft) * TIME_BONUS_PER_SECOND;
        const streakBonus = state.streak * STREAK_BONUS;
        const points = BASE_POINTS + timeBonus + streakBonus;
        state.score += points;
        state.streak += 1;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        const record = {
          word: state.current.word,
          parts: state.current.parts,
          def: state.current.def,
          forged: true,
          points,
        };
        state.forged.push(record);
        state.history.push(record);
        if (!state.bestBlend || points > state.bestBlend.points) state.bestBlend = record;
        state.feedback = `${state.current.word} FORGED! +${points} pts — ${state.current.parts.join(' + ')}: ${state.current.def}.`;
        state.feedbackKind = 'forged';
        return nextBlend() | EVENT_FORGED;
      }
      state.wrongSubmits += 1;
      state.timeLeft = Math.max(0, state.timeLeft - WRONG_TIME_PENALTY);
      const right = state.typed.filter((ch, i) => ch === state.current.word[i]).length;
      if (state.wrongSubmits >= MAX_WRONG_SUBMITS) {
        state.feedback = `The forge cools on ${state.current.word} — ${state.current.parts.join(' + ')}: ${state.current.def}. A life is lost.`;
        state.feedbackKind = 'lost';
        revealCurrent();
        const end = loseLife();
        if (end) return EVENT_OVER | EVENT_WRONG;
        return nextBlend() | EVENT_WRONG;
      }
      state.feedback = `Not quite — ${right} of ${state.current.word.length} letters sit right. ${MAX_WRONG_SUBMITS - state.wrongSubmits} tries left, −${WRONG_TIME_PENALTY}s.`;
      state.feedbackKind = 'wrong';
      return EVENT_WRONG;
    },

    /** Advance the clock; a blend left unforged when the timer hits zero costs a life. */
    step(dt) {
      if (state.over) return EVENT_NONE;
      state.timeLeft -= dt;
      if (state.timeLeft > 0) return EVENT_NONE;
      state.timeLeft = 0;
      state.feedback = `Time! The word was ${state.current.word} — ${state.current.parts.join(' + ')}: ${state.current.def}. A life is lost.`;
      state.feedbackKind = 'lost';
      revealCurrent();
      const end = loseLife();
      if (end) return EVENT_OVER | EVENT_TIMEOUT;
      return nextBlend() | EVENT_TIMEOUT;
    },

    accuracy() {
      if (state.submits === 0) return 100;
      return Math.round((state.forged.length / state.submits) * 100);
    },
  };

  world.reset();
  return world;
}
