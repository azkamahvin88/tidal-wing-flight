// TIDAL WING — keyboard and mouse. W/S throttle, arrows or A/D fly,
// F flap, G floats, SPACE drops a crate, C swaps camera, M mouse-steer,
// P pause, R restart. Clicks land on the buttons the HUD registered.

export function createInputController(state, actions) {
  const keys = new Set();
  const input = {
    throttleUp: false,
    throttleDown: false,
    pitch: 0,
    roll: 0,
  };
  state.mouse = { x: 0, y: 0, inside: false };
  state.mouseSteer = false;

  function refreshAxes() {
    input.throttleUp = keys.has('KeyW') || keys.has('ShiftLeft') || keys.has('ShiftRight');
    input.throttleDown = keys.has('KeyS') || keys.has('ControlLeft') || keys.has('ControlRight');
    let pitch = 0;
    let roll = 0;
    if (keys.has('ArrowUp')) pitch -= 1; // push: nose down, like a stick
    if (keys.has('ArrowDown')) pitch += 1; // pull: nose up
    if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
    if (state.mouseSteer && state.mouse.inside && state.mode === 'fly') {
      const mx = state.mouse.x * 2 - 1;
      const my = state.mouse.y * 2 - 1;
      if (Math.abs(mx) > 0.08) roll = Math.max(-1, Math.min(1, mx * 1.5));
      if (Math.abs(my) > 0.08) pitch = Math.max(-1, Math.min(1, -my * 1.4));
    }
    input.pitch = pitch;
    input.roll = roll;
  }

  function onKeyDown(event) {
    if (event.repeat) {
      keys.add(event.code);
      refreshAxes();
      return;
    }
    keys.add(event.code);
    state.audio?.unlock();
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      event.preventDefault();
    }
    if (code === 'Space' && state.mode === 'fly') actions.drop();
    if (code === 'KeyF' && state.mode === 'fly') actions.toggleFlap();
    if (code === 'KeyG' && state.mode === 'fly') actions.toggleGear();
    if (code === 'KeyC') actions.toggleCamera();
    if (code === 'KeyM') {
      state.mouseSteer = !state.mouseSteer;
      state.message = state.mouseSteer ? 'MOUSE STEER ON' : 'MOUSE STEER OFF';
      state.messageT = 1.8;
    }
    if (code === 'KeyP' || code === 'Escape') actions.togglePause();
    if (code === 'KeyR' && state.mode !== 'menu') actions.restart();
    if (code === 'Enter' && state.mode === 'menu') actions.launch();
    if (code === 'Enter' && (state.mode === 'done' || state.mode === 'crash')) actions.next();
    if (state.mode === 'menu' && code.startsWith('Digit')) {
      const index = Number(code.slice(5)) - 1;
      if (index >= 0 && index < 9) actions.selectMission(index);
    }
    refreshAxes();
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    refreshAxes();
  }

  function canvasPoint(event) {
    const rect = state.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * state.canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * state.canvas.height,
      nx: (event.clientX - rect.left) / rect.width,
      ny: (event.clientY - rect.top) / rect.height,
    };
  }

  function onMouseMove(event) {
    const point = canvasPoint(event);
    state.mouse.x = point.nx;
    state.mouse.y = point.ny;
    state.mouse.inside = true;
    refreshAxes();
  }

  function onMouseDown(event) {
    state.audio?.unlock();
    const point = canvasPoint(event);
    for (const button of state.buttons || []) {
      if (point.x >= button.x && point.x <= button.x + button.w &&
          point.y >= button.y && point.y <= button.y + button.h) {
        actions.button(button.action);
        return;
      }
    }
    // Clicking the sky in flight nudges throttle up a notch: a gentle
    // mouse-only path for players without a keyboard habit yet.
    if (state.mode === 'fly') {
      state.plane.throttle = Math.min(1, state.plane.throttle + 0.12);
    }
  }

  function onWheel(event) {
    if (state.mode !== 'fly') return;
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.07 : -0.07;
    state.plane.throttle = Math.max(0, Math.min(1, state.plane.throttle + delta));
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    keys.clear();
    refreshAxes();
  });
  state.canvas.addEventListener('mousemove', onMouseMove);
  state.canvas.addEventListener('mousedown', onMouseDown);
  state.canvas.addEventListener('wheel', onWheel, { passive: false });
  state.canvas.addEventListener('mouseleave', () => {
    state.mouse.inside = false;
    refreshAxes();
  });

  return {
    input,
    refreshAxes,
    isDown(code) {
      return keys.has(code);
    },
  };
}

export const CONTROL_HELP = [
  ['W / S', 'Throttle up / down (or Shift / Ctrl, mouse wheel)'],
  ['↑ ↓', 'Push / pull the nose'],
  ['← → or A / D', 'Bank left / right'],
  ['F', 'Flaps: slower stall, more drag'],
  ['G', 'Floats up / down'],
  ['SPACE', 'Drop a supply crate'],
  ['C', 'Chase / cockpit camera'],
  ['M', 'Mouse steering on / off'],
  ['P', 'Pause'],
  ['R', 'Restart sortie'],
];
