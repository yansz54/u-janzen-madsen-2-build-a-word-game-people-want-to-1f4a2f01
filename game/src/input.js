// BLENDSMITH — input: physical keyboard plus ONE queue the main loop drains each frame,
// in the order the keys arrived. (Two queues would reorder a fast backspace-then-type
// into type-then-backspace.) Hint and pause live on keys that are not letters (Tab and
// Escape): H and P are letters a blend may need, so they must type, never trigger a
// command. Clicks are handled in main.js through the renderer's hit test, so mouse and
// keyboard meet in one place.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HINT = 4;
export const ACTION_BACKSPACE = 8;
export const ACTION_SUBMIT = 16;

export function createInput(canvas) {
  const events = [];

  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Escape') {
      events.push(ACTION_PAUSE);
    } else if (key === 'Tab') {
      events.push(ACTION_HINT);
      event.preventDefault();
    } else if (/^[a-zA-Z]$/.test(key)) {
      events.push(key.toUpperCase());
      event.preventDefault();
    } else if (key === 'Backspace') {
      events.push(ACTION_BACKSPACE);
      event.preventDefault();
    } else if (key === 'Enter') {
      events.push(ACTION_SUBMIT);
      event.preventDefault();
    } else if (key === ' ' || key === 'Spacebar') {
      events.push(ACTION_CONFIRM);
      event.preventDefault();
    }
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('click', (event) => {
    event.preventDefault();
    canvas.focus();
  });

  return {
    /** Every queued key, in arrival order: a letter string, or an ACTION_* number. */
    takeEvents() {
      return events.splice(0, events.length);
    },
  };
}
