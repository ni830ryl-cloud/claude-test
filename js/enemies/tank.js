import { Enemy } from '../enemy.js';
import { Bullet } from '../bullet.js';
import { CANVAS_W } from '../utils.js';

export class Tank extends Enemy {
    constructor(x, y, hpMult = 1) {
        super(x, y, 28, 28, Math.ceil(8 * hpMult));
        this.vy = 0.8;
        this.stopY = 60 + Math.random() * 120;
        this.strafeDir = Math.random() < 0.5 ? -1 : 1;
        this.strafeSpeed = 1;
        this.stopped = false;
        this.scoreValue = 200;
        this.dropRate = 0.7;
        this.dropWeights = { weaponUp: 3, damageUp: 2, fireRateUp: 2, hp: 1, shield: 1, bomb: 1 };
        this.shootCooldown = 60;
        this.shootTimer = 30;
    }

    update(game) {
        super.update(game);

        if (!this.stopped && this.y >= this.stopY) {
            this.stopped = true;
            this.vy = 0;
        }

        if (this.stopped) {
            this.x += this.strafeDir * this.strafeSpeed;
            if (this.x < 40 || this.x > CANVAS_W - 40) {
                this.strafeDir *= -1;
            }

            this.shootTimer--;
            if (this.shootTimer <= 0) {
                this.shootTimer = this.shootCooldown;
                // 3-bullet spread
                for (let i = -1; i <= 1; i++) {
                    const angle = Math.PI / 2 + i * 0.3;
                    const speed = 2.5;
                    const bullet = new Bullet(
                        this.x, this.y + 14,
                        Math.cos(angle) * speed,
                        Math.sin(angle) * speed,
                        1, false
                    );
                    bullet.color = '#4f4';
                    game.entities.push(bullet);
                }
            }
        }
    }

    draw(ctx, renderer) {
        this.drawFlash(ctx, renderer, () => {
            renderer.drawHexagon(this.x, this.y, 16, '#4a4');
            renderer.drawHexagon(this.x, this.y, 10, '#8d8');

            // HP bar
            const barW = 28;
            const barH = 3;
            const bx = this.x - barW / 2;
            const by = this.y - 20;
            ctx.fillStyle = '#400';
            ctx.fillRect(bx, by, barW, barH);
            ctx.fillStyle = '#4f4';
            ctx.fillRect(bx, by, barW * (this.hp / this.maxHp), barH);
        });
    }
}
