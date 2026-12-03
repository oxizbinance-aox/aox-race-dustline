// Keyboard + mouse. Arrow keys / WASD drive, Space is the handbrake,
// R restarts, M mutes, P pauses, Enter starts. Click edges are exposed
// for the title and results buttons so the mouse can drive the menus.

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'handbrake',
};

export function createKeyboardMouseInput() {
  return {
    up: false, down: false, left: false, right: false, handbrake: false,
    pressed: {}, // edge-triggered keys, consumed once per frame
    clickX: 0, clickY: 0, clicked: false,
  };
}

export function bindKeyboardMouseInput(input, element) {
  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (action) {
      input[action] = true;
      event.preventDefault();
    }
    if (['Enter', 'KeyR', 'KeyM', 'KeyP'].includes(event.code) && !event.repeat) {
      input.pressed[event.code] = true;
    }
    if (event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) input[action] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.handbrake = false;
  });
  element.addEventListener('mousedown', (event) => {
    const rect = element.getBoundingClientRect();
    input.clickX = (event.clientX - rect.left) * (element.width / rect.width);
    input.clickY = (event.clientY - rect.top) * (element.height / rect.height);
    input.clicked = true;
  });
}

export function consumePress(input, code) {
  if (input.pressed[code]) {
    input.pressed[code] = false;
    return true;
  }
  return false;
}

export function consumeClick(input) {
  if (input.clicked) {
    input.clicked = false;
    return true;
  }
  return false;
}

export function clearTransientInputEdges(input) {
  input.pressed = {};
  input.clicked = false;
}
