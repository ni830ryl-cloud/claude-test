import { Enemy } from '../enemy.js';
import { Bullet } from '../bullet.js';
import { Grunt } from './grunt.js';
import { angleBetween, CANVAS_W, CANVAS_H } from '../utils.js';

export class Boss extends Enemy {
    constructor(x, y, config) {
        super(x, y, 60, 48, config.hp || 80);
        this.scoreValue = 2000;
        this.dropRate = 1.0;
        this.dropWeights = { weaponUp: 5, damageUp: 3, fireRateUp: 3, bomb: 2 };

        this.targetY = 80;
        this.entering = true;
        this.strafeDir = 1;
        this.strafeSpeed = 1.2;
        this.phase = 1;
        this.attackTimer = 0;
        this.attackCooldown = 40;
        this.patternTimer = 0;
        this.config = config;
        this.stageIndex = config.stageIndex || 0;
        this.minionTimer = 0;

        this.vy = 1;
    }

    update(game) {
        this.frameCount++;
        if (this.flashTimer > 0) this.flashTimer--;

        // Entry
        if (this.entering) {
            if (this.y >= this.targetY) {
                this.entering = false;
                this.vy = 0;
            }
        } else {
            // Phase transitions
            const hpPct = this.hp / this.maxHp;
            if (hpPct <= 0.3 && this.phase < 3) {
                this.phase = 3;
                game.renderer.shake(20, 6);
            } else if (hpPct <= 0.6 && this.phase < 2) {
                this.phase = 2;
                game.renderer.shake(10, 4);
            }

            // Strafe
            const speed = this.strafeSpeed * (this.phase === 3 ? 1.8 : this.phase === 2 ? 1.4 : 1);
            this.x += this.strafeDir * speed;
            if (this.x < 60 || this.x > CANVAS_W - 60) {
                this.strafeDir *= -1;
            }

            // Slight vertical bob
            this.y = this.targetY + Math.sin(this.frameCount * 0.02) * 10;

            this.attack(game);
        }
    }

    attack(game) {
        this.attackTimer--;
        if (this.attackTimer > 0) return;

        const cooldown = Math.max(15, this.attackCooldown - this.phase * 8);
        this.attackTimer = cooldown;
        this.patternTimer++;

        // Phase 1: aimed shots
        if (this.phase >= 1) {
            const angle = angleBetween(this.x, this.y, game.player.x, game.player.y);
            const speed = 3 + this.stageIndex * 0.3;
            for (let i = -1; i <= 1; i++) {
                const a = angle + i * 0.15;
                const bullet = new Bullet(
                    this.x, this.y + 24,
                    Math.cos(a) * speed,
                    Math.sin(a) * speed,
                    1, false
                );
                bullet.color = '#f4f';
                game.entities.push(bullet);
            }
        }

        // Phase 2: radial bursts
        if (this.phase >= 2 && this.patternTimer % 3 === 0) {
            const count = 12 + this.stageIndex * 2;
            const offset = this.patternTimer * 0.2;
            for (let i = 0; i < count; i++) {
                const a = (Math.PI * 2 / count) * i + offset;
                const speed = 2;
                const bullet = new Bullet(
                    this.x, this.y,
                    Math.cos(a) * speed,
                    Math.sin(a) * speed,
                    1, false
                );
                bullet.color = '#ff4';
                game.entities.push(bullet);
            }
        }

        // Phase 3: spawn minions
        if (this.phase >= 3) {
            this.minionTimer++;
            if (this.minionTimer % 8 === 0) {
                const grunt = new Grunt(
                    this.x + (Math.random() - 0.5) * 60,
                    this.y + 30
                );
                grunt.vy = 2;
                game.entities.push(grunt);
            }
        }
    }

    takeDamage(amount) {
        this.flashTimer = 4;
        this.hp -= amount;
        if (this.hp <= 0) {
            this.hp = 0;
            this.dead = true;
        }
    }

    draw(ctx, renderer) {
        const x = this.x;
        const y = this.y;

        this.drawFlash(ctx, renderer, () => {
            // Main body
            const color1 = ['#a4f', '#f4a', '#4fa', '#fa4', '#aaf'][this.stageIndex] || '#a4f';
            const color2 = ['#c8f', '#f8c', '#8fc', '#fc8', '#ccf'][this.stageIndex] || '#c8f';

            // Hull
            ctx.fillStyle = color1;
            ctx.beginPath();
            ctx.moveTo(x, y - 24);
            ctx.lineTo(x + 30, y);
            ctx.lineTo(x + 25, y + 20);
            ctx.lineTo(x - 25, y + 20);
            ctx.lineTo(x - 30, y);
            ctx.closePath();
            ctx.fill();

            // Core
            ctx.fillStyle = color2;
            ctx.beginPath();
            ctx.arc(x, y, 12, 0, Math.PI * 2);
            ctx.fill();

            // Side pods
            ctx.fillStyle = color1;
            ctx.fillRect(x - 38, y - 8, 16, 20);
            ctx.fillRect(x + 22, y - 8, 16, 20);

            // Phase indicator - pulsing core
            if (this.phase >= 2) {
                ctx.globalAlpha = 0.5 + Math.sin(this.frameCount * 0.1) * 0.3;
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(x, y, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            }
        });

        // Boss HP bar (drawn at top of screen)
        const barW = CANVAS_W - 80;
        const barX = 40;
        const barY = 12;
        ctx.fillStyle = '#333';
        ctx.fillRect(barX, barY, barW, 8);
        const hpPct = this.hp / this.maxHp;
        const barColor = hpPct > 0.6 ? '#f4f' : hpPct > 0.3 ? '#ff4' : '#f44';
        ctx.fillStyle = barColor;
        ctx.fillRect(barX, barY, barW * hpPct, 8);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barW, 8);

        renderer.drawText('BOSS', barX, barY - 14, '#fff', 12, 'left');
    }
}
