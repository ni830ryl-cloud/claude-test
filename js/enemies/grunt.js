import { Enemy } from '../enemy.js';

export class Grunt extends Enemy {
    constructor(x, y, hpMult = 1) {
        super(x, y, 16, 16, Math.ceil(1 * hpMult));
        this.vy = 2.5;
        this.scoreValue = 50;
        this.dropRate = 0.3;
    }

    draw(ctx, renderer) {
        this.drawFlash(ctx, renderer, () => {
            renderer.drawDiamond(this.x, this.y, 10, '#f44');
            renderer.drawDiamond(this.x, this.y, 6, '#f88');
        });
    }
}
