// Keyboard and mouse input. WASD / arrows fly the ship, E or Space scans,
// F docks and trades at Haven Ring, P pauses, M mutes. Clicking the map
// sets a nav marker the ship's compass points at.

export const ACTION_CONFIRM = 1 << 0;
export const ACTION_PAUSE = 1 << 1;
export const ACTION_MUTE = 1 << 2;

export function createInput(canvas, onNavClick) {
  const keys = new Set();
  let actions = 0;
  let scanPressed = false;
  let dockPressed = false;

  function keyOf(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function onKeyDown(event) {
    const key = keyOf(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ' || key === 'Enter') actions |= ACTION_CONFIRM;
    if (key === 'p' || key === 'Escape') actions |= ACTION_PAUSE;
    if (key === 'm') actions |= ACTION_MUTE;
    if (key === 'e' || key === ' ') scanPressed = true;
    if (key === 'f') dockPressed = true;
  }

  function onKeyUp(event) {
    keys.delete(keyOf(event));
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    onNavClick(event.clientX - rect.left, event.clientY - rect.top);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  return {
    /** The steering the world wants this step: -1/0/1 turn, thrust, brake. */
    steering() {
      const left = keys.has('a') || keys.has('ArrowLeft');
      const right = keys.has('d') || keys.has('ArrowRight');
      return {
        thrust: keys.has('w') || keys.has('ArrowUp'),
        turn: (right ? 1 : 0) - (left ? 1 : 0),
        brake: keys.has('s') || keys.has('ArrowDown'),
        scan: scanPressed,
        dock: dockPressed,
      };
    },
    /** Consume the one-shot presses after the world has read them. */
    consumeShots() {
      scanPressed = false;
      dockPressed = false;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
