import { Entity } from './entity.js';

export class Enemy extends Entity {
    constructor(x, y, width, height, hp) {
        super(x, y, width, height);
        this.hp = hp;
        this.maxHp = hp;
        this.type = 'enemy';
        this.scoreValue = 100;
        this.dropRate = 0.3;
        this.dropWeights = null; // Override in subclass
        this.frameCount = 0;
        this.flashTimer = 0;
    }

    update(game) {
        this.frameCount++;
        if (this.flashTimer > 0) this.flashTimer--;
        super.update(game);
    }

    takeDamage(amount) {
        this.flashTimer = 4;
        super.takeDamage(amount);
    }

    drawFlash(ctx, renderer, drawFn) {
        if (this.flashTimer > 0) {
            ctx.globalAlpha = 0.7;
            ctx.globalCompositeOperation = 'lighter';
        }
        drawFn();
        if (this.flashTimer > 0) {
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
        }
    }
}
