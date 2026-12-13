// Keyboard and mouse input: WASD/arrows move, Space flares, click walks
// the fox along the shortest open route to the clicked cell.

export const KEY_DIRECTIONS = {
  ArrowUp: { dx: 0, dy: -1 },
  KeyW: { dx: 0, dy: -1 },
  ArrowRight: { dx: 1, dy: 0 },
  KeyD: { dx: 1, dy: 0 },
  ArrowDown: { dx: 0, dy: 1 },
  KeyS: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  KeyA: { dx: -1, dy: 0 },
};

export function bindInput(canvas, handlers) {
  window.addEventListener('keydown', (event) => {
    if (KEY_DIRECTIONS[event.code]) {
      event.preventDefault();
      handlers.onDirection(KEY_DIRECTIONS[event.code]);
    } else if (event.code === 'Space') {
      event.preventDefault();
      handlers.onFlare();
    } else if (event.code === 'KeyR') {
      handlers.onRestart();
    } else if (event.code === 'KeyP') {
      handlers.onPause();
    } else if (event.code === 'Enter') {
      handlers.onConfirm();
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    handlers.onClick(x, y);
  });
}
