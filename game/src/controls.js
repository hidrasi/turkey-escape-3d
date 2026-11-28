// Gobble Escape — keyboard and mouse input.
// Arrow keys / WASD steer and jump, Shift sprints, C switches camera,
// M mutes, P pauses, Enter starts or restarts. Mouse: drag to steer,
// click to jump. Touch: drag to steer, tap to jump.
import { TRACK_HALF_WIDTH } from './config.js';

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.jumpQueued = false;
    this.steer = 0; // -1..1 from mouse drag
    this.dragging = false;
    this.lastPointerX = 0;
    this.onJump = null;
    this.onToggleCamera = null;
    this.onToggleMute = null;
    this.onTogglePause = null;
    this.onConfirm = null;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
        this.jumpQueued = true;
        if (this.onJump) this.onJump();
        event.preventDefault();
      }
      if (event.code === 'KeyC' && this.onToggleCamera) this.onToggleCamera();
      if (event.code === 'KeyM' && this.onToggleMute) this.onToggleMute();
      if (event.code === 'KeyP' && this.onTogglePause) this.onTogglePause();
      if (event.code === 'Enter' && this.onConfirm) this.onConfirm();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });

    canvas.addEventListener('pointerdown', (event) => {
      this.dragging = true;
      this.lastPointerX = event.clientX;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      const dx = event.clientX - this.lastPointerX;
      this.lastPointerX = event.clientX;
      this.steer = Math.max(-1, Math.min(1, this.steer + dx * 0.012));
    });
    canvas.addEventListener('pointerup', (event) => {
      const wasTap = Math.abs(event.clientX - this.lastPointerX) < 6;
      this.dragging = false;
      this.steer = 0;
      if (wasTap) {
        this.jumpQueued = true;
        if (this.onJump) this.onJump();
      }
    });
  }

  get left() {
    return this.keys.has('ArrowLeft') || this.keys.has('KeyA');
  }

  get right() {
    return this.keys.has('ArrowRight') || this.keys.has('KeyD');
  }

  get sprint() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  // Combined steering: keys win, otherwise the mouse drag.
  steerDirection() {
    if (this.left && !this.right) return -1;
    if (this.right && !this.left) return 1;
    return this.steer;
  }

  consumeJump() {
    const queued = this.jumpQueued;
    this.jumpQueued = false;
    return queued;
  }

  reset() {
    this.keys.clear();
    this.jumpQueued = false;
    this.steer = 0;
  }
}

// Clamp a lateral position to the track.
export function clampToTrack(x) {
  return Math.max(-TRACK_HALF_WIDTH + 0.6, Math.min(TRACK_HALF_WIDTH - 0.6, x));
}
