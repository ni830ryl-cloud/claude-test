import { Game } from './game.js';

const canvas = document.getElementById('gameCanvas');
const game = new Game(canvas);

let lastTime = 0;
const FRAME_DURATION = 1000 / 60;
let accumulator = 0;

function loop(timestamp) {
    if (lastTime === 0) lastTime = timestamp;
    const delta = Math.min(timestamp - lastTime, 100); // Cap delta to avoid spiral
    lastTime = timestamp;
    accumulator += delta;

    while (accumulator >= FRAME_DURATION) {
        game.update();
        accumulator -= FRAME_DURATION;
    }

    game.draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
