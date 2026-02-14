export class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    update() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            p.vx *= p.friction;
            p.vy *= p.friction;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    draw(ctx) {
        for (const p of this.particles) {
            const alpha = p.life / p.maxLife;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            const size = p.size * (0.5 + alpha * 0.5);
            ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
        }
        ctx.globalAlpha = 1;
    }

    spawn(x, y, color, count, speed, life, size, friction = 0.98) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = Math.random() * speed;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                life,
                maxLife: life,
                color,
                size: size + Math.random() * size,
                friction
            });
        }
    }

    spawnExplosion(x, y, color = '#f80', count = 15) {
        this.spawn(x, y, color, count, 4, 30, 4);
        this.spawn(x, y, '#fff', Math.floor(count / 3), 3, 15, 2);
    }

    spawnHitSpark(x, y) {
        this.spawn(x, y, '#fff', 3, 2, 8, 2, 0.95);
    }

    spawnPickup(x, y, color) {
        this.spawn(x, y, color, 8, 2, 20, 3, 0.96);
    }

    spawnGraze(x, y) {
        this.spawn(x, y, '#fff', 2, 1.5, 10, 2, 0.95);
    }

    spawnBossExplosion(x, y) {
        for (let i = 0; i < 8; i++) {
            const ox = (Math.random() - 0.5) * 60;
            const oy = (Math.random() - 0.5) * 40;
            setTimeout(() => {
                this.spawnExplosion(x + ox, y + oy, '#ff0', 20);
            }, i * 100);
        }
    }
}
