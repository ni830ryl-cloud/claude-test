import { Entity } from './entity.js';

export class Bullet extends Entity {
    constructor(x, y, vx, vy, damage, isPlayerBullet = true) {
        const size = isPlayerBullet ? 4 : 5;
        super(x, y, size, size);
        this.vx = vx;
        this.vy = vy;
        this.damage = damage;
        this.type = isPlayerBullet ? 'playerBullet' : 'enemyBullet';
        this.color = isPlayerBullet ? '#0ff' : '#f44';
        this.trail = [];
        this.grazed = false;
    }

    update(game) {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 4) this.trail.shift();
        super.update(game);
    }

    draw(ctx, renderer) {
        // Trail
        for (let i = 0; i < this.trail.length; i++) {
            const alpha = (i + 1) / (this.trail.length + 1) * 0.4;
            ctx.globalAlpha = alpha;
            renderer.drawCircle(this.trail[i].x, this.trail[i].y, this.width / 2, this.color);
        }
        ctx.globalAlpha = 1;

        // Bullet
        renderer.drawCircle(this.x, this.y, this.width / 2 + 1, '#fff');
        renderer.drawCircle(this.x, this.y, this.width / 2, this.color);
    }
}

export class BombExplosionBullet extends Entity {
    constructor(x, y, vx, vy) {
        super(x, y, 6, 6);
        this.vx = vx;
        this.vy = vy;
        this.damage = 0;
        this.type = 'enemyBullet';
        this.color = '#f80';
        this.timer = 60;
        this.exploded = false;
    }

    update(game) {
        this.vy += 0.05; // Gravity
        this.timer--;
        super.update(game);

        if (this.timer <= 0 && !this.exploded) {
            this.explode(game);
        }
    }

    explode(game) {
        this.exploded = true;
        this.dead = true;
        // Spawn 8-directional bullets
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 / 8) * i;
            const bullet = new Bullet(
                this.x, this.y,
                Math.cos(angle) * 2,
                Math.sin(angle) * 2,
                1, false
            );
            bullet.color = '#f80';
            game.entities.push(bullet);
        }
        game.particles.spawnExplosion(this.x, this.y, '#f80', 8);
    }

    draw(ctx, renderer) {
        renderer.drawCircle(this.x, this.y, 4, '#ff0');
        renderer.drawCircle(this.x, this.y, 3, '#f80');
    }
}
