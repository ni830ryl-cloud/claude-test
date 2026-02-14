import { Enemy } from '../enemy.js';
import { BombExplosionBullet } from '../bullet.js';
import { CANVAS_W } from '../utils.js';

export class Bomber extends Enemy {
    constructor(x, y, hpMult = 1) {
        super(x, y, 24, 24, Math.ceil(4 * hpMult));
        this.vx = (Math.random() < 0.5 ? -1 : 1) * 2;
        this.vy = 0.3;
        this.scoreValue = 150;
        this.dropRate = 0.5;
        this.dropWeights = { bomb: 3, hp: 2, shield: 2, scoreBonus: 1 };
        this.dropCooldown = 90;
        this.dropTimer = 45;
    }

    update(game) {
        super.update(game);

        // Bounce off walls
        if (this.x < 20 || this.x > CANVAS_W - 20) {
            this.vx *= -1;
        }

        this.dropTimer--;
        if (this.dropTimer <= 0) {
            this.dropTimer = this.dropCooldown;
            const bomb = new BombExplosionBullet(this.x, this.y + 12, 0, 1.5);
            game.entities.push(bomb);
        }
    }

    draw(ctx, renderer) {
        this.drawFlash(ctx, renderer, () => {
            renderer.drawCircle(this.x, this.y, 14, '#f80');
            renderer.drawCircle(this.x, this.y, 9, '#fa4');

            // HP bar
            const barW = 24;
            const barH = 3;
            const bx = this.x - barW / 2;
            const by = this.y - 18;
            ctx.fillStyle = '#400';
            ctx.fillRect(bx, by, barW, barH);
            ctx.fillStyle = '#f80';
            ctx.fillRect(bx, by, barW * (this.hp / this.maxHp), barH);
        });
    }
}
