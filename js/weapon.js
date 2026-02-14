import { Bullet } from './bullet.js';

export class Weapon {
    constructor() {
        this.tier = 1;
        this.maxTier = 5;
        this.baseDamage = 2;
        this.damageBonus = 0;
        this.maxDamageBonus = 4;
        this.fireRateCooldown = 8;
        this.minFireRate = 3;
        this.cooldownTimer = 0;
    }

    get damage() {
        return this.baseDamage + this.damageBonus;
    }

    upgrade() {
        if (this.tier < this.maxTier) {
            this.tier++;
            return true;
        }
        return false;
    }

    downgrade() {
        if (this.tier > 1) this.tier--;
    }

    addDamage() {
        if (this.damageBonus < this.maxDamageBonus) {
            this.damageBonus++;
            return true;
        }
        return false;
    }

    addFireRate() {
        if (this.fireRateCooldown > this.minFireRate) {
            this.fireRateCooldown--;
            return true;
        }
        return false;
    }

    update() {
        if (this.cooldownTimer > 0) this.cooldownTimer--;
    }

    canFire() {
        return this.cooldownTimer <= 0;
    }

    fire(x, y, game) {
        if (!this.canFire()) return;
        this.cooldownTimer = this.fireRateCooldown;

        const bullets = this.getBulletPattern(x, y);
        for (const b of bullets) {
            game.entities.push(b);
        }

        if (game.audio) game.audio.playShoot();
    }

    getBulletPattern(x, y) {
        const dmg = this.damage;
        const speed = -10;
        const bullets = [];

        switch (this.tier) {
            case 1: // Single
                bullets.push(new Bullet(x, y, 0, speed, dmg, true));
                break;
            case 2: // Double parallel
                bullets.push(new Bullet(x - 6, y, 0, speed, dmg, true));
                bullets.push(new Bullet(x + 6, y, 0, speed, dmg, true));
                break;
            case 3: { // Triple spread
                bullets.push(new Bullet(x, y, 0, speed, dmg, true));
                const angle = Math.PI / 12; // 15 degrees
                bullets.push(new Bullet(x, y, Math.sin(-angle) * -speed, Math.cos(-angle) * speed, dmg, true));
                bullets.push(new Bullet(x, y, Math.sin(angle) * -speed, Math.cos(angle) * speed, dmg, true));
                break;
            }
            case 4: { // Quad + wide
                bullets.push(new Bullet(x - 6, y, 0, speed, dmg, true));
                bullets.push(new Bullet(x + 6, y, 0, speed, dmg, true));
                const angle = Math.PI / 8;
                bullets.push(new Bullet(x, y, Math.sin(-angle) * -speed, Math.cos(-angle) * speed, dmg, true));
                bullets.push(new Bullet(x, y, Math.sin(angle) * -speed, Math.cos(angle) * speed, dmg, true));
                break;
            }
            case 5: { // Five-way + rear
                bullets.push(new Bullet(x, y, 0, speed, dmg, true));
                bullets.push(new Bullet(x - 8, y, 0, speed, dmg, true));
                bullets.push(new Bullet(x + 8, y, 0, speed, dmg, true));
                const angle = Math.PI / 6;
                bullets.push(new Bullet(x, y, Math.sin(-angle) * -speed, Math.cos(-angle) * speed, dmg, true));
                bullets.push(new Bullet(x, y, Math.sin(angle) * -speed, Math.cos(angle) * speed, dmg, true));
                // Rear shot
                bullets.push(new Bullet(x, y, 0, -speed * 0.6, Math.ceil(dmg / 2), true));
                break;
            }
        }
        return bullets;
    }
}
