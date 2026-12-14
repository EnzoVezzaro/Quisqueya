// Keyboard, on-screen touch pad and pointer input, merged into one set of actions.
import { unlockAudio } from './audio.js';

const KEY_ACTIONS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
  KeyC: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyX: 'throw', KeyJ: 'throw',
  KeyV: 'strike',
  Enter: 'start',
  KeyP: 'pause', Escape: 'pause',
  KeyQ:'next', KeyE:'prev', KeyR:'rush',
  KeyM: 'music',
};

export const held = new Set();
export const pressed = new Set(); // pressed since the last frame
export const isTouch =
  window.matchMedia('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  new URLSearchParams(location.search).has('touch'); // ?touch=1 previews the pad on desktop

export function press(action) {
  if (!held.has(action)) pressed.add(action);
  held.add(action);
  unlockAudio();
}

export function release(action) {
  held.delete(action);
}

export function endFrame() {
  pressed.clear();
}

// Fallback by character for browsers or tools that send no physical key code.
const CHAR_ACTIONS = {
  a: 'left', d: 'right', w: 'up', s: 'down',
  ' ': 'jump', z: 'jump', k: 'jump',
  c: 'dash', Shift: 'dash',
  x: 'throw', j: 'throw', v: 'strike',
  q:'next', e:'prev', r:'rush',
  p: 'pause', m: 'music',
  Enter: 'start', Escape: 'pause',
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
};

// Optional extra keys never override the in-game prompts or menu shortcuts.
const aliases = new Map();
export function extraKey(action) {
  return aliases.get(action) || '';
}
export function setExtraKey(action, key) {
  if (!['jump', 'throw', 'dash'].includes(action)) return false;
  if (!key) { aliases.delete(action); return true; }
  if (!/^[A-Z0-9]$/.test(key) || CHAR_ACTIONS[key.toLowerCase()] || 'ILOFG'.includes(key)) return false;
  for (const [owner, assigned] of aliases) {
    if (owner !== action && assigned === key) return false;
  }
  aliases.set(action, key);
  return true;
}

function buttonLabel(e) {
  if (/^[A-Za-z0-9]$/.test(e.key)) return e.key.toUpperCase();
  return /^(Key[A-Z]|Digit[0-9])$/.test(e.code) ? e.code.slice(-1) : '';
}

export function captureExtraKey(action, finish, invalid) {
  function cancel() {
    stop();
    finish(false);
  }
  function stop() {
    window.removeEventListener('keydown', capture, true);
    window.removeEventListener('pointerdown', cancel, true);
    window.removeEventListener('blur', cancel);
  }
  function capture(e) {
    // Swallow the binding keystroke before either keyboard handler sees it.
    e.stopImmediatePropagation();
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.key === 'Escape' || e.code === 'Escape') return cancel();
    const key = buttonLabel(e);
    if (!key || KEY_ACTIONS[e.code] || ['KeyI', 'KeyL', 'KeyO', 'KeyF', 'KeyG'].includes(e.code) ||
        !setExtraKey(action, key)) return invalid();
    stop();
    finish(true);
  }
  window.addEventListener('keydown', capture, true);
  window.addEventListener('pointerdown', cancel, true);
  window.addEventListener('blur', cancel);
  return cancel;
}

function actionFor(e) {
  const base = KEY_ACTIONS[e.code] || CHAR_ACTIONS[e.key] || CHAR_ACTIONS[(e.key || '').toLowerCase()];
  if (base) return base;
  if (e.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey)) return;
  const key = buttonLabel(e);
  for (const [action, alias] of aliases) if (alias === key) return action;
}

window.addEventListener('keydown', (e) => {
  const action = actionFor(e);
  if (!action) return;
  e.preventDefault();
  if (e.repeat) return;
  press(action);
});
window.addEventListener('keyup', (e) => {
  const action = actionFor(e);
  if (action) release(action);
});
window.addEventListener('blur', () => held.clear());

// The game runs inside an iframe: it only hears the keyboard once it has focus.
export function hasKeyboardFocus() {
  return document.hasFocus();
}
function grabFocus() {
  window.focus();
}
grabFocus();
window.addEventListener('pointerdown', grabFocus, true);

export function bindTouchPad(pad) {
  if (isTouch) pad.classList.add('show');
  for (const btn of pad.querySelectorAll('[data-key]')) {
    const actions = btn.dataset.key.split(' ');
    const down = (e) => {
      e.preventDefault();
      btn.classList.add('on');
      if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
      actions.forEach(press);
    };
    const up = () => {
      btn.classList.remove('on');
      actions.forEach(release);
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
  }
}

// Tapping or clicking the game itself counts as "start" on menu screens.
export function bindCanvasTap(canvas) {
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    press('tap');
    release('tap');
  });
}
