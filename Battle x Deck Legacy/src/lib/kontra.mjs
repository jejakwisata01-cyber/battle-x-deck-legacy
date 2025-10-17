/**
 * Lightweight custom build of Kontra.js
 * Used for: init(), Sprite, GameLoop
 * Version: minimal build (based on kontra@10.0.2)
 */

// ===== INIT CANVAS =====
export function init(canvasId) {
  let canvas = document.getElementById(canvasId);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.setAttribute('id', canvasId);
    document.body.appendChild(canvas);
  }
  const context = canvas.getContext('2d');
  return { canvas, context };
}

// ===== SPRITE SYSTEM =====
export function Sprite(props = {}) {
  let {
    x = 0,
    y = 0,
    width = 64,
    height = 64,
    image = null,
    anchor = { x: 0, y: 0 },
    rotation = 0,
    opacity = 1,
    characterData = null
  } = props;

  const sprite = {
    x, y, width, height, image, anchor, rotation, opacity, characterData,

    update() {
      // bisa ditambahkan animasi atau efek di sini nanti
    },

    render() {
      if (!sprite.image) return;
      const ctx = sprite.context || context || window._kontra_context;
      if (!ctx) return;

      ctx.save();
      ctx.globalAlpha = sprite.opacity;
      ctx.translate(sprite.x, sprite.y);
      ctx.rotate((sprite.rotation * Math.PI) / 180);
      ctx.drawImage(
        sprite.image,
        -sprite.width * sprite.anchor.x,
        -sprite.height * sprite.anchor.y,
        sprite.width,
        sprite.height
      );
      ctx.restore();
    }
  };
  return sprite;
}

// ===== GAME LOOP =====
export function GameLoop({ update = () => {}, render = () => {} } = {}) {
  let last = 0;
  let rafId;
  let isRunning = false;

  function loop(time) {
    const dt = (time - last) / 1000;
    last = time;
    update(dt);
    render();
    if (isRunning) rafId = requestAnimationFrame(loop);
  }

  return {
    start() {
      if (!isRunning) {
        isRunning = true;
        last = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    },
    stop() {
      isRunning = false;
      cancelAnimationFrame(rafId);
    }
  };
}

// ===== AUTO GLOBAL CONTEXT =====
let { context } = init('gameCanvas');
window._kontra_context = context;
