import { Enemy } from '../enemy.js';
import { Bullet } from '../bullet.js';
import { angleBetween } from '../utils.js';

export class Weaver extends Enemy {
    constructor(x, y, hpMult = 1) {
        super(x, y, 20, 20, Math.ceil(2 * hpMult));
        this.vy = 1.5;
        this.amplitude = 60 + Math.random() * 40;
        this.frequency = 0.02 + Math.random() * 0.02;
        this.startX = x;
        this.scoreValue = 80;
        this.dropRate = 0.4;
        this.shootCooldown = 90;
        this.shootTimer = 45 + Math.floor(Math.random() * 45);
    }

    update(game) {
        super.update(game);
        this.x = this.startX + Math.sin(this.frameCount * this.frequency) * this.amplitude;

        this.shootTimer--;
        if (this.shootTimer <= 0) {
            this.shootTimer = this.shootCooldown;
            const angle = angleBetween(this.x, this.y, game.player.x, game.player.y);
            const speed = 3;
            const bullet = new Bullet(
                this.x, this.y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                1, false
            );
            bullet.color = '#88f';
            game.entities.push(bullet);
        }
    }

    draw(ctx, renderer) {
        this.drawFlash(ctx, renderer, () => {
            renderer.drawTriangle(this.x, this.y, 12, '#48f', Math.PI);
            renderer.drawTriangle(this.x, this.y, 7, '#8bf', Math.PI);
        });
    }
}
