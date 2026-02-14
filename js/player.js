import { Entity } from './entity.js';
import { Weapon } from './weapon.js';
import { clamp, CANVAS_W, CANVAS_H } from './utils.js';

export class Player extends Entity {
    constructor(x, y) {
        super(x, y, 4, 4); // Tiny hitbox for shmup fairness
        this.spriteWidth = 32;
        this.spriteHeight = 32;
        this.type = 'player';

        // Stats
        this.hp = 5;
        this.maxHp = 5;
        this.maxHpCap = 10;
        this.lives = 3;
        this.baseSpeed = 4;
        this.speed = this.baseSpeed;
        this.maxSpeed = 7;
        this.focusSpeedMult = 0.45;

        // Weapon
        this.weapon = new Weapon();

        // Invincibility
        this.invincible = false;
        this.invincibleTimer = 0;
        this.invincibleDuration = 120; // 2 seconds

        // Shield
        this.shielded = false;

        // Bombs
        this.bombs = 2;
        this.maxBombs = 5;
        this.bombActive = false;
        this.bombTimer = 0;

        // Graze
        this.grazeCount = 0;
        this.grazeMeter = 0;
        this.grazeMaxMeter = 50;
        this.grazePowerupTimer = 0;
        this.grazePowerupDuration = 300; // 5 seconds

        // Magnet
        this.magnetTimer = 0;
        this.itemCollectCount = 0;
        this.itemCollectTimer = 0;

        // Visuals
        this.thrusterFrame = 0;
    }

    update(game) {
        const input = game.input;

        // Movement
        let dx = 0, dy = 0;
        if (input.left) dx -= 1;
        if (input.right) dx += 1;
        if (input.up) dy -= 1;
        if (input.down) dy += 1;

        // Normalize diagonal movement
        if (dx !== 0 && dy !== 0) {
            dx *= 0.7071;
            dy *= 0.7071;
        }

        const currentSpeed = input.focus ? this.speed * this.focusSpeedMult : this.speed;
        this.x += dx * currentSpeed;
        this.y += dy * currentSpeed;

        // Clamp to canvas
        this.x = clamp(this.x, this.spriteWidth / 2, CANVAS_W - this.spriteWidth / 2);
        this.y = clamp(this.y, this.spriteHeight / 2, CANVAS_H - this.spriteHeight / 2);

        // Shooting
        this.weapon.update();
        if (input.fire) {
            this.weapon.fire(this.x, this.y - 16, game);
        }

        // Bomb
        if (input.bomb && this.bombs > 0 && !this.bombActive) {
            this.activateBomb(game);
        }

        if (this.bombActive) {
            this.bombTimer--;
            if (this.bombTimer <= 0) this.bombActive = false;
        }

        // Invincibility
        if (this.invincible) {
            this.invincibleTimer--;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }

        // Graze powerup
        if (this.grazePowerupTimer > 0) {
            this.grazePowerupTimer--;
        }

        // Magnet timer
        if (this.magnetTimer > 0) {
            this.magnetTimer--;
        }
        if (this.itemCollectTimer > 0) {
            this.itemCollectTimer--;
            if (this.itemCollectTimer <= 0) {
                this.itemCollectCount = 0;
            }
        }

        this.thrusterFrame++;
    }

    activateBomb(game) {
        this.bombs--;
        this.bombActive = true;
        this.bombTimer = 60;
        this.invincible = true;
        this.invincibleTimer = 60;

        // Destroy all enemy bullets
        for (const e of game.entities) {
            if (e.type === 'enemyBullet') {
                e.dead = true;
                game.particles.spawnPickup(e.x, e.y, '#fff');
            }
        }

        // Damage all enemies
        for (const e of game.entities) {
            if (e.type === 'enemy') {
                e.takeDamage(10);
                if (e.dead) {
                    game.onEnemyKilled(e);
                }
            }
        }

        game.renderer.shake(30, 8);
        if (game.audio) game.audio.playBomb();
    }

    onGraze(game) {
        this.grazeCount++;
        this.grazeMeter++;
        game.score += 10;
        game.particles.spawnGraze(this.x, this.y);

        if (this.grazeMeter >= this.grazeMaxMeter) {
            this.grazeMeter = 0;
            this.grazePowerupTimer = this.grazePowerupDuration;
            if (game.audio) game.audio.playPowerup();
        }
    }

    onItemCollected() {
        this.itemCollectCount++;
        this.itemCollectTimer = 300; // 5 seconds window
        if (this.itemCollectCount >= 3) {
            this.magnetTimer = 180; // 3 seconds magnet
            this.itemCollectCount = 0;
            this.itemCollectTimer = 0;
        }
    }

    takeDamage(amount) {
        if (this.invincible || this.bombActive) return;

        if (this.shielded) {
            this.shielded = false;
            this.invincible = true;
            this.invincibleTimer = 30;
            return;
        }

        this.hp -= amount;
        this.invincible = true;
        this.invincibleTimer = this.invincibleDuration;

        if (this.hp <= 0) {
            this.hp = 0;
            this.lives--;
            if (this.lives > 0) {
                this.respawn();
            }
        }
    }

    respawn() {
        this.hp = this.maxHp;
        this.x = CANVAS_W / 2;
        this.y = CANVAS_H * 0.8;
        this.invincible = true;
        this.invincibleTimer = 180; // 3 seconds on respawn
        this.weapon.downgrade();
    }

    isDead() {
        return this.hp <= 0 && this.lives <= 0;
    }

    getCollectBox() {
        const size = this.magnetTimer > 0 ? 150 : 24;
        return {
            left: this.x - size,
            right: this.x + size,
            top: this.y - size,
            bottom: this.y + size
        };
    }

    isInDangerZone() {
        return this.y < CANVAS_H * 0.25;
    }

    getEffectiveWeaponTier() {
        if (this.grazePowerupTimer > 0) return 5;
        return this.weapon.tier;
    }

    draw(ctx, renderer) {
        if (this.invincible && Math.floor(this.invincibleTimer / 3) % 2 === 0) {
            return; // Flash effect
        }

        const x = this.x;
        const y = this.y;

        // Thruster flame
        const flameLen = 8 + Math.sin(this.thrusterFrame * 0.5) * 4;
        ctx.fillStyle = '#f80';
        ctx.beginPath();
        ctx.moveTo(x - 5, y + 14);
        ctx.lineTo(x, y + 14 + flameLen);
        ctx.lineTo(x + 5, y + 14);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ff0';
        ctx.beginPath();
        ctx.moveTo(x - 3, y + 14);
        ctx.lineTo(x, y + 14 + flameLen * 0.6);
        ctx.lineTo(x + 3, y + 14);
        ctx.closePath();
        ctx.fill();

        // Ship body
        ctx.fillStyle = '#4af';
        ctx.beginPath();
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + 14, y + 10);
        ctx.lineTo(x + 8, y + 14);
        ctx.lineTo(x - 8, y + 14);
        ctx.lineTo(x - 14, y + 10);
        ctx.closePath();
        ctx.fill();

        // Cockpit
        ctx.fillStyle = '#8df';
        ctx.beginPath();
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x + 5, y + 2);
        ctx.lineTo(x - 5, y + 2);
        ctx.closePath();
        ctx.fill();

        // Wings accent
        ctx.fillStyle = '#28f';
        ctx.beginPath();
        ctx.moveTo(x - 14, y + 10);
        ctx.lineTo(x - 18, y + 6);
        ctx.lineTo(x - 10, y + 4);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(x + 14, y + 10);
        ctx.lineTo(x + 18, y + 6);
        ctx.lineTo(x + 10, y + 4);
        ctx.closePath();
        ctx.fill();

        // Shield indicator
        if (this.shielded) {
            ctx.strokeStyle = '#0ff';
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.5 + Math.sin(this.thrusterFrame * 0.1) * 0.3;
            ctx.beginPath();
            ctx.arc(x, y, 22, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        // Magnet indicator
        if (this.magnetTimer > 0) {
            ctx.strokeStyle = '#ff0';
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.4 + Math.sin(this.thrusterFrame * 0.15) * 0.3;
            ctx.beginPath();
            ctx.arc(x, y, 30 + Math.sin(this.thrusterFrame * 0.1) * 5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        // Focus mode hitbox indicator
        if (this._showFocus) {
            ctx.fillStyle = '#f00';
            ctx.globalAlpha = 0.8;
            renderer.drawCircle(x, y, 3, '#f00');
            ctx.globalAlpha = 0.3;
            ctx.strokeStyle = '#f00';
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
    }
}
