// ============================================================
// STELLAR VANGUARD - Single File Bundle (no ES6 modules)
// ============================================================

(function() {
'use strict';

// === utils.js ===
function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function randRange(min, max) {
    return Math.random() * (max - min) + min;
}

function randInt(min, max) {
    return Math.floor(randRange(min, max + 1));
}

function angleBetween(x1, y1, x2, y2) {
    return Math.atan2(y2 - y1, x2 - x1);
}

function distance(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
}

function choose(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

const CANVAS_W = 480;
const CANVAS_H = 720;

// === entity.js ===
class Entity {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.vx = 0;
        this.vy = 0;
        this.hp = 1;
        this.maxHp = 1;
        this.dead = false;
        this.type = 'entity';
    }

    update(game) {
        this.x += this.vx;
        this.y += this.vy;
        if (this.y > CANVAS_H + 60 || this.y < -60 ||
            this.x < -60 || this.x > CANVAS_W + 60) {
            this.dead = true;
        }
    }

    draw(ctx, renderer) {}

    getHitbox() {
        return {
            left: this.x - this.width / 2,
            right: this.x + this.width / 2,
            top: this.y - this.height / 2,
            bottom: this.y + this.height / 2
        };
    }

    takeDamage(amount) {
        this.hp -= amount;
        if (this.hp <= 0) {
            this.hp = 0;
            this.dead = true;
        }
    }
}

// === renderer.js ===
class Renderer {
    constructor(ctx) {
        this.ctx = ctx;
        this.screenShake = 0;
        this.shakeIntensity = 0;
    }

    clear(width, height) {
        this.ctx.save();
        if (this.screenShake > 0) {
            const ox = (Math.random() - 0.5) * this.shakeIntensity;
            const oy = (Math.random() - 0.5) * this.shakeIntensity;
            this.ctx.translate(ox, oy);
            this.screenShake--;
        }
    }

    restore() {
        this.ctx.restore();
    }

    shake(frames, intensity = 6) {
        this.screenShake = frames;
        this.shakeIntensity = intensity;
    }

    drawRect(x, y, w, h, color) {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - w / 2, y - h / 2, w, h);
    }

    drawCircle(x, y, r, color) {
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(x, y, r, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawDiamond(x, y, size, color) {
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - size);
        this.ctx.lineTo(x + size, y);
        this.ctx.lineTo(x, y + size);
        this.ctx.lineTo(x - size, y);
        this.ctx.closePath();
        this.ctx.fill();
    }

    drawTriangle(x, y, size, color, rotation = 0) {
        this.ctx.fillStyle = color;
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(rotation);
        this.ctx.beginPath();
        this.ctx.moveTo(0, -size);
        this.ctx.lineTo(size * 0.866, size * 0.5);
        this.ctx.lineTo(-size * 0.866, size * 0.5);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.restore();
    }

    drawHexagon(x, y, size, color) {
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            const px = x + size * Math.cos(angle);
            const py = y + size * Math.sin(angle);
            if (i === 0) this.ctx.moveTo(px, py);
            else this.ctx.lineTo(px, py);
        }
        this.ctx.closePath();
        this.ctx.fill();
    }

    drawText(text, x, y, color = '#fff', size = 16, align = 'left') {
        this.ctx.fillStyle = color;
        this.ctx.font = `bold ${size}px monospace`;
        this.ctx.textAlign = align;
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(text, x, y);
    }
}

// === audio.js ===
class GameAudio {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
        } catch (e) {
            this.enabled = false;
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    playShoot() {
        if (!this.enabled || !this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, this.ctx.currentTime + 0.04);
        gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.04);
    }

    playExplosion() {
        if (!this.enabled || !this.ctx) return;
        const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.15, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
        }
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
        source.connect(gain).connect(this.ctx.destination);
        source.start();
    }

    playPickup() {
        if (!this.enabled || !this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523, this.ctx.currentTime);
        osc.frequency.setValueAtTime(784, this.ctx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    playHit() {
        if (!this.enabled || !this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    playBomb() {
        if (!this.enabled || !this.ctx) return;
        const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.4, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 0.5);
        }
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.4);
        source.connect(filter).connect(gain).connect(this.ctx.destination);
        source.start();
    }

    playPowerup() {
        if (!this.enabled || !this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const t = this.ctx.currentTime;
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.setValueAtTime(600, t + 0.05);
        osc.frequency.setValueAtTime(800, t + 0.1);
        osc.frequency.setValueAtTime(1000, t + 0.15);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start();
        osc.stop(t + 0.2);
    }

    playBossDefeat() {
        if (!this.enabled || !this.ctx) return;
        this.playExplosion();
        setTimeout(() => {
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.5);
            gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
            osc.connect(gain).connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.5);
        }, 200);
    }

    playStageStart() {
        if (!this.enabled || !this.ctx) return;
        const notes = [523, 659, 784];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            const t = this.ctx.currentTime + i * 0.15;
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.08, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
            osc.connect(gain).connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.2);
        });
    }
}

// === input.js ===
class Input {
    constructor() {
        this.keys = {};
        this._justPressed = {};

        window.addEventListener('keydown', (e) => {
            if (!this.keys[e.code]) {
                this._justPressed[e.code] = true;
            }
            this.keys[e.code] = true;
            e.preventDefault();
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    isDown(code) {
        return !!this.keys[code];
    }

    justPressed(code) {
        return !!this._justPressed[code];
    }

    endFrame() {
        this._justPressed = {};
    }

    get left() { return this.isDown('ArrowLeft') || this.isDown('KeyA'); }
    get right() { return this.isDown('ArrowRight') || this.isDown('KeyD'); }
    get up() { return this.isDown('ArrowUp') || this.isDown('KeyW'); }
    get down() { return this.isDown('ArrowDown') || this.isDown('KeyS'); }
    get fire() { return this.isDown('Space') || this.isDown('KeyZ'); }
    get bomb() { return this.justPressed('KeyX'); }
    get focus() { return this.isDown('ShiftLeft') || this.isDown('ShiftRight'); }
    get enter() { return this.justPressed('Enter') || this.justPressed('Space'); }
}

// === particles.js ===
class ParticleSystem {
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

// === background.js ===
const BG_THEMES = [
    { far: '#334', mid: '#66a', near: '#aaf', bg: '#060818' },
    { far: '#538', mid: '#a6c', near: '#daf', bg: '#100820' },
    { far: '#643', mid: '#c86', near: '#fa8', bg: '#180808' },
    { far: '#354', mid: '#6a8', near: '#8fc', bg: '#081810' },
    { far: '#554', mid: '#aa8', near: '#ffd', bg: '#181810' },
];

class Background {
    constructor() {
        this.layers = [
            this.createStars(60, 0.3, 1),
            this.createStars(40, 0.8, 1.5),
            this.createStars(20, 1.5, 2.5),
        ];
        this.themeIndex = 0;
        this.transitionProgress = 1;
        this.transitionFrom = 0;
    }

    createStars(count, speed, size) {
        const stars = [];
        for (let i = 0; i < count; i++) {
            stars.push({
                x: Math.random() * CANVAS_W,
                y: Math.random() * CANVAS_H,
                speed,
                size: size + Math.random() * size * 0.5,
                twinkle: Math.random() * Math.PI * 2
            });
        }
        return stars;
    }

    setTheme(index) {
        if (index !== this.themeIndex) {
            this.transitionFrom = this.themeIndex;
            this.themeIndex = Math.min(index, BG_THEMES.length - 1);
            this.transitionProgress = 0;
        }
    }

    update() {
        if (this.transitionProgress < 1) {
            this.transitionProgress += 0.005;
        }
        for (const layer of this.layers) {
            for (const star of layer) {
                star.y += star.speed;
                star.twinkle += 0.05;
                if (star.y > CANVAS_H) {
                    star.y = -2;
                    star.x = Math.random() * CANVAS_W;
                }
            }
        }
    }

    draw(ctx) {
        const theme = BG_THEMES[this.themeIndex];
        const fromTheme = BG_THEMES[this.transitionFrom];

        ctx.fillStyle = this.transitionProgress >= 1 ? theme.bg :
            this.lerpColor(fromTheme.bg, theme.bg, this.transitionProgress);
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const colorKeys = ['far', 'mid', 'near'];
        for (let l = 0; l < this.layers.length; l++) {
            const layer = this.layers[l];
            const colorKey = colorKeys[l];
            const color = this.transitionProgress >= 1 ? theme[colorKey] :
                this.lerpColor(fromTheme[colorKey], theme[colorKey], this.transitionProgress);

            for (const star of layer) {
                const alpha = 0.5 + Math.sin(star.twinkle) * 0.3;
                ctx.globalAlpha = alpha;
                ctx.fillStyle = color;
                ctx.fillRect(star.x, star.y, star.size, star.size);
            }
        }
        ctx.globalAlpha = 1;
    }

    lerpColor(from, to, t) {
        const f = this.parseColor(from);
        const tt = this.parseColor(to);
        const r = Math.round(f.r + (tt.r - f.r) * t);
        const g = Math.round(f.g + (tt.g - f.g) * t);
        const b = Math.round(f.b + (tt.b - f.b) * t);
        return `rgb(${r},${g},${b})`;
    }

    parseColor(hex) {
        if (hex.length === 4) {
            return {
                r: parseInt(hex[1] + hex[1], 16),
                g: parseInt(hex[2] + hex[2], 16),
                b: parseInt(hex[3] + hex[3], 16)
            };
        }
        return {
            r: parseInt(hex.slice(1, 3), 16),
            g: parseInt(hex.slice(3, 5), 16),
            b: parseInt(hex.slice(5, 7), 16)
        };
    }
}

// === bullet.js ===
class Bullet extends Entity {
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
        for (let i = 0; i < this.trail.length; i++) {
            const alpha = (i + 1) / (this.trail.length + 1) * 0.4;
            ctx.globalAlpha = alpha;
            renderer.drawCircle(this.trail[i].x, this.trail[i].y, this.width / 2, this.color);
        }
        ctx.globalAlpha = 1;
        renderer.drawCircle(this.x, this.y, this.width / 2 + 1, '#fff');
        renderer.drawCircle(this.x, this.y, this.width / 2, this.color);
    }
}

class BombExplosionBullet extends Entity {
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
        this.vy += 0.05;
        this.timer--;
        super.update(game);
        if (this.timer <= 0 && !this.exploded) {
            this.explode(game);
        }
    }

    explode(game) {
        this.exploded = true;
        this.dead = true;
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

// === weapon.js ===
class Weapon {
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
        if (this.tier < this.maxTier) { this.tier++; return true; }
        return false;
    }

    downgrade() {
        if (this.tier > 1) this.tier--;
    }

    addDamage() {
        if (this.damageBonus < this.maxDamageBonus) { this.damageBonus++; return true; }
        return false;
    }

    addFireRate() {
        if (this.fireRateCooldown > this.minFireRate) { this.fireRateCooldown--; return true; }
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
            case 1:
                bullets.push(new Bullet(x, y, 0, speed, dmg, true));
                break;
            case 2:
                bullets.push(new Bullet(x - 6, y, 0, speed, dmg, true));
                bullets.push(new Bullet(x + 6, y, 0, speed, dmg, true));
                break;
            case 3: {
                bullets.push(new Bullet(x, y, 0, speed, dmg, true));
                const angle = Math.PI / 12;
                bullets.push(new Bullet(x, y, Math.sin(-angle) * -speed, Math.cos(-angle) * speed, dmg, true));
                bullets.push(new Bullet(x, y, Math.sin(angle) * -speed, Math.cos(angle) * speed, dmg, true));
                break;
            }
            case 4: {
                bullets.push(new Bullet(x - 6, y, 0, speed, dmg, true));
                bullets.push(new Bullet(x + 6, y, 0, speed, dmg, true));
                const angle = Math.PI / 8;
                bullets.push(new Bullet(x, y, Math.sin(-angle) * -speed, Math.cos(-angle) * speed, dmg, true));
                bullets.push(new Bullet(x, y, Math.sin(angle) * -speed, Math.cos(angle) * speed, dmg, true));
                break;
            }
            case 5: {
                bullets.push(new Bullet(x, y, 0, speed, dmg, true));
                bullets.push(new Bullet(x - 8, y, 0, speed, dmg, true));
                bullets.push(new Bullet(x + 8, y, 0, speed, dmg, true));
                const angle = Math.PI / 6;
                bullets.push(new Bullet(x, y, Math.sin(-angle) * -speed, Math.cos(-angle) * speed, dmg, true));
                bullets.push(new Bullet(x, y, Math.sin(angle) * -speed, Math.cos(angle) * speed, dmg, true));
                bullets.push(new Bullet(x, y, 0, -speed * 0.6, Math.ceil(dmg / 2), true));
                break;
            }
        }
        return bullets;
    }
}

// === enemy.js ===
class Enemy extends Entity {
    constructor(x, y, width, height, hp) {
        super(x, y, width, height);
        this.hp = hp;
        this.maxHp = hp;
        this.type = 'enemy';
        this.scoreValue = 100;
        this.dropRate = 0.3;
        this.dropWeights = null;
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

// === enemies/grunt.js ===
class Grunt extends Enemy {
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

// === enemies/zigzag.js (Weaver) ===
class Weaver extends Enemy {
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

// === enemies/tank.js ===
class Tank extends Enemy {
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

// === enemies/bomber.js ===
class Bomber extends Enemy {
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

// === enemies/boss.js ===
class Boss extends Enemy {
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

        if (this.entering) {
            if (this.y >= this.targetY) {
                this.entering = false;
                this.vy = 0;
            }
        } else {
            const hpPct = this.hp / this.maxHp;
            if (hpPct <= 0.3 && this.phase < 3) {
                this.phase = 3;
                game.renderer.shake(20, 6);
            } else if (hpPct <= 0.6 && this.phase < 2) {
                this.phase = 2;
                game.renderer.shake(10, 4);
            }

            const speed = this.strafeSpeed * (this.phase === 3 ? 1.8 : this.phase === 2 ? 1.4 : 1);
            this.x += this.strafeDir * speed;
            if (this.x < 60 || this.x > CANVAS_W - 60) {
                this.strafeDir *= -1;
            }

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
            const color1 = ['#a4f', '#f4a', '#4fa', '#fa4', '#aaf'][this.stageIndex] || '#a4f';
            const color2 = ['#c8f', '#f8c', '#8fc', '#fc8', '#ccf'][this.stageIndex] || '#c8f';

            ctx.fillStyle = color1;
            ctx.beginPath();
            ctx.moveTo(x, y - 24);
            ctx.lineTo(x + 30, y);
            ctx.lineTo(x + 25, y + 20);
            ctx.lineTo(x - 25, y + 20);
            ctx.lineTo(x - 30, y);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = color2;
            ctx.beginPath();
            ctx.arc(x, y, 12, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = color1;
            ctx.fillRect(x - 38, y - 8, 16, 20);
            ctx.fillRect(x + 22, y - 8, 16, 20);

            if (this.phase >= 2) {
                ctx.globalAlpha = 0.5 + Math.sin(this.frameCount * 0.1) * 0.3;
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(x, y, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            }
        });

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

// === items/itemTypes.js ===
const ITEM_TYPES = {
    hp: {
        name: 'HP回復', color: '#4f4', symbol: '+', weight: 20,
        apply(player, game) {
            if (player.hp < player.maxHp) { player.hp++; return true; }
            game.score += 500; return true;
        }
    },
    speedUp: {
        name: 'SPEED UP', color: '#ff0', symbol: 'S', weight: 10,
        apply(player, game) {
            if (player.speed < player.maxSpeed) { player.speed += 0.5; return true; }
            game.score += 500; return true;
        }
    },
    damageUp: {
        name: 'DAMAGE UP', color: '#f44', symbol: 'D', weight: 15,
        apply(player, game) {
            if (player.weapon.addDamage()) return true;
            game.score += 500; return true;
        }
    },
    fireRateUp: {
        name: 'RAPID FIRE', color: '#f80', symbol: 'R', weight: 15,
        apply(player, game) {
            if (player.weapon.addFireRate()) return true;
            game.score += 500; return true;
        }
    },
    weaponUp: {
        name: 'WEAPON UP', color: '#48f', symbol: 'W', weight: 10,
        apply(player, game) {
            if (player.weapon.upgrade()) return true;
            game.score += 500; return true;
        }
    },
    shield: {
        name: 'SHIELD', color: '#0ff', symbol: 'O', weight: 10,
        apply(player, game) { player.shielded = true; return true; }
    },
    bomb: {
        name: 'BOMB', color: '#fff', symbol: 'B', weight: 10,
        apply(player, game) {
            if (player.bombs < player.maxBombs) { player.bombs++; return true; }
            game.score += 500; return true;
        }
    },
    scoreBonus: {
        name: 'BONUS', color: '#fd0', symbol: '$', weight: 10,
        apply(player, game) { game.score += 500; return true; }
    }
};

function pickRandomItem(weights) {
    let pool = [];
    if (weights) {
        for (const [key, w] of Object.entries(weights)) {
            if (ITEM_TYPES[key]) {
                for (let i = 0; i < w; i++) pool.push(key);
            }
        }
    }
    if (pool.length === 0) {
        for (const [key, item] of Object.entries(ITEM_TYPES)) {
            for (let i = 0; i < item.weight; i++) pool.push(key);
        }
    }
    return pool[Math.floor(Math.random() * pool.length)];
}

// === item.js ===
class Item extends Entity {
    constructor(x, y, typeName) {
        super(x, y, 14, 14);
        this.type = 'item';
        this.typeName = typeName;
        this.itemData = ITEM_TYPES[typeName];
        this.color = this.itemData.color;
        this.vy = 1;
        this.lifetime = 480;
        this.bobFrame = 0;
    }

    update(game) {
        this.bobFrame++;
        this.lifetime--;
        if (this.lifetime <= 0) this.dead = true;
        this.x += this.vx;
        this.y += this.vy;
        if (this.y > 780) this.dead = true;
    }

    applyEffect(player, game) {
        this.itemData.apply(player, game);
    }

    draw(ctx, renderer) {
        const bobY = this.y + Math.sin(this.bobFrame * 0.1) * 2;

        if (this.lifetime < 120 && Math.floor(this.lifetime / 8) % 2 === 0) {
            return;
        }

        ctx.globalAlpha = 0.3;
        renderer.drawCircle(this.x, bobY, 10, this.color);
        ctx.globalAlpha = 1;

        renderer.drawCircle(this.x, bobY, 7, '#222');
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, bobY, 7, 0, Math.PI * 2);
        ctx.stroke();

        renderer.drawText(this.itemData.symbol, this.x, bobY - 6, this.color, 10, 'center');
    }
}

// === player.js ===
class Player extends Entity {
    constructor(x, y) {
        super(x, y, 4, 4);
        this.spriteWidth = 32;
        this.spriteHeight = 32;
        this.type = 'player';

        this.hp = 5;
        this.maxHp = 5;
        this.maxHpCap = 10;
        this.lives = 3;
        this.baseSpeed = 4;
        this.speed = this.baseSpeed;
        this.maxSpeed = 7;
        this.focusSpeedMult = 0.45;

        this.weapon = new Weapon();

        this.invincible = false;
        this.invincibleTimer = 0;
        this.invincibleDuration = 120;

        this.shielded = false;

        this.bombs = 2;
        this.maxBombs = 5;
        this.bombActive = false;
        this.bombTimer = 0;

        this.grazeCount = 0;
        this.grazeMeter = 0;
        this.grazeMaxMeter = 50;
        this.grazePowerupTimer = 0;
        this.grazePowerupDuration = 300;

        this.magnetTimer = 0;
        this.itemCollectCount = 0;
        this.itemCollectTimer = 0;

        this.thrusterFrame = 0;
    }

    update(game) {
        const input = game.input;

        let dx = 0, dy = 0;
        if (input.left) dx -= 1;
        if (input.right) dx += 1;
        if (input.up) dy -= 1;
        if (input.down) dy += 1;

        if (dx !== 0 && dy !== 0) {
            dx *= 0.7071;
            dy *= 0.7071;
        }

        const currentSpeed = input.focus ? this.speed * this.focusSpeedMult : this.speed;
        this.x += dx * currentSpeed;
        this.y += dy * currentSpeed;

        this.x = clamp(this.x, this.spriteWidth / 2, CANVAS_W - this.spriteWidth / 2);
        this.y = clamp(this.y, this.spriteHeight / 2, CANVAS_H - this.spriteHeight / 2);

        this.weapon.update();
        if (input.fire) {
            this.weapon.fire(this.x, this.y - 16, game);
        }

        if (input.bomb && this.bombs > 0 && !this.bombActive) {
            this.activateBomb(game);
        }

        if (this.bombActive) {
            this.bombTimer--;
            if (this.bombTimer <= 0) this.bombActive = false;
        }

        if (this.invincible) {
            this.invincibleTimer--;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }

        if (this.grazePowerupTimer > 0) {
            this.grazePowerupTimer--;
        }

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

        for (const e of game.entities) {
            if (e.type === 'enemyBullet') {
                e.dead = true;
                game.particles.spawnPickup(e.x, e.y, '#fff');
            }
        }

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
        this.itemCollectTimer = 300;
        if (this.itemCollectCount >= 3) {
            this.magnetTimer = 180;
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
        this.invincibleTimer = 180;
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
            return;
        }

        const x = this.x;
        const y = this.y;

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

        ctx.fillStyle = '#4af';
        ctx.beginPath();
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + 14, y + 10);
        ctx.lineTo(x + 8, y + 14);
        ctx.lineTo(x - 8, y + 14);
        ctx.lineTo(x - 14, y + 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#8df';
        ctx.beginPath();
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x + 5, y + 2);
        ctx.lineTo(x - 5, y + 2);
        ctx.closePath();
        ctx.fill();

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

        if (this.shielded) {
            ctx.strokeStyle = '#0ff';
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.5 + Math.sin(this.thrusterFrame * 0.1) * 0.3;
            ctx.beginPath();
            ctx.arc(x, y, 22, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        if (this.magnetTimer > 0) {
            ctx.strokeStyle = '#ff0';
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.4 + Math.sin(this.thrusterFrame * 0.15) * 0.3;
            ctx.beginPath();
            ctx.arc(x, y, 30 + Math.sin(this.thrusterFrame * 0.1) * 5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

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

// === collision.js ===
function aabbOverlap(a, b) {
    return a.left < b.right && a.right > b.left &&
        a.top < b.bottom && a.bottom > b.top;
}

function checkCollisions(game) {
    const playerBullets = [];
    const enemies = [];
    const enemyBullets = [];
    const items = [];
    const hazards = [];

    for (const e of game.entities) {
        switch (e.type) {
            case 'playerBullet': playerBullets.push(e); break;
            case 'enemy': enemies.push(e); break;
            case 'enemyBullet': enemyBullets.push(e); break;
            case 'item': items.push(e); break;
            case 'hazard': hazards.push(e); break;
        }
    }

    const player = game.player;

    for (const bullet of playerBullets) {
        if (bullet.dead) continue;
        const bBox = bullet.getHitbox();
        for (const enemy of enemies) {
            if (enemy.dead) continue;
            if (aabbOverlap(bBox, enemy.getHitbox())) {
                enemy.takeDamage(bullet.damage);
                bullet.dead = true;
                game.particles.spawnHitSpark(bullet.x, bullet.y);
                if (enemy.dead) {
                    game.onEnemyKilled(enemy);
                }
                break;
            }
        }
    }

    for (const bullet of playerBullets) {
        if (bullet.dead) continue;
        for (const h of hazards) {
            if (h.blocksProjectiles && aabbOverlap(bullet.getHitbox(), h.getHitbox())) {
                bullet.dead = true;
                break;
            }
        }
    }

    const playerHitbox = player.getHitbox();
    for (const bullet of enemyBullets) {
        if (bullet.dead) continue;
        const bBox = bullet.getHitbox();

        if (aabbOverlap(bBox, playerHitbox)) {
            if (!player.invincible && !player.bombActive) {
                player.takeDamage(1);
                if (game.audio) game.audio.playHit();
            }
            bullet.dead = true;
            continue;
        }

        if (!bullet.grazed && !player.invincible) {
            const dist = distance(bullet.x, bullet.y, player.x, player.y);
            if (dist < 20 && dist > 3) {
                bullet.grazed = true;
                player.onGraze(game);
            }
        }
    }

    for (const bullet of enemyBullets) {
        if (bullet.dead) continue;
        for (const h of hazards) {
            if (h.blocksProjectiles && aabbOverlap(bullet.getHitbox(), h.getHitbox())) {
                bullet.dead = true;
                break;
            }
        }
    }

    const collectBox = player.getCollectBox();
    const inDangerZone = player.isInDangerZone();
    for (const item of items) {
        if (item.dead) continue;
        if (inDangerZone || player.magnetTimer > 0) {
            const dx = player.x - item.x;
            const dy = player.y - item.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 0) {
                item.vx = (dx / dist) * 6;
                item.vy = (dy / dist) * 6;
            }
        }
        if (aabbOverlap(item.getHitbox(), collectBox)) {
            item.applyEffect(player, game);
            item.dead = true;
            player.onItemCollected();
            game.particles.spawnPickup(item.x, item.y, item.color);
            if (game.audio) game.audio.playPickup();
        }
    }

    for (const enemy of enemies) {
        if (enemy.dead) continue;
        if (aabbOverlap(enemy.getHitbox(), playerHitbox)) {
            if (!player.invincible && !player.bombActive) {
                player.takeDamage(1);
                if (game.audio) game.audio.playHit();
            }
        }
    }

    for (const h of hazards) {
        if (h.dead || !h.damagesPlayer) continue;
        if (aabbOverlap(h.getHitbox(), playerHitbox)) {
            if (!player.invincible && !player.bombActive) {
                player.takeDamage(1);
                if (game.audio) game.audio.playHit();
            }
        }
    }
}

// === ui.js ===
class UI {
    constructor() {
        this.notifications = [];
    }

    addNotification(text, color = '#fff', duration = 90) {
        this.notifications.push({ text, color, life: duration, maxLife: duration });
    }

    update() {
        for (let i = this.notifications.length - 1; i >= 0; i--) {
            this.notifications[i].life--;
            if (this.notifications[i].life <= 0) {
                this.notifications.splice(i, 1);
            }
        }
    }

    draw(ctx, game) {
        const player = game.player;

        this.drawBar(ctx, 10, CANVAS_H - 30, 100, 10, player.hp, player.maxHp, '#4f4', '#400');
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`HP ${player.hp}/${player.maxHp}`, 10, CANVAS_H - 34);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`LIVES: ${player.lives}`, 10, CANVAS_H - 48);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`SCORE ${game.score.toString().padStart(8, '0')}`, CANVAS_W - 10, CANVAS_H - 34);

        ctx.fillStyle = '#4af';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'left';
        const effectiveTier = player.getEffectiveWeaponTier();
        ctx.fillText(`WEAPON Lv.${effectiveTier}`, 120, CANVAS_H - 34);

        ctx.fillStyle = '#88a';
        ctx.font = '9px monospace';
        ctx.fillText(`DMG:${player.weapon.damage} SPD:${player.weapon.fireRateCooldown}F`, 120, CANVAS_H - 22);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'left';
        let bombStr = 'BOMB ';
        for (let i = 0; i < player.maxBombs; i++) {
            bombStr += i < player.bombs ? '\u25CF' : '\u25CB';
        }
        ctx.fillText(bombStr, 120, CANVAS_H - 48);

        if (game.combo.count > 1) {
            ctx.fillStyle = '#ff0';
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${game.combo.count} CHAIN x${game.combo.multiplier.toFixed(1)}`, CANVAS_W / 2, CANVAS_H - 50);
        }

        if (player.grazeMeter > 0 || player.grazePowerupTimer > 0) {
            const gx = CANVAS_W - 110;
            const gy = CANVAS_H - 52;
            ctx.fillStyle = '#888';
            ctx.font = '9px monospace';
            ctx.textAlign = 'left';
            ctx.fillText('GRAZE', gx, gy);
            if (player.grazePowerupTimer > 0) {
                ctx.fillStyle = '#ff0';
                ctx.fillText('MAX POWER!', gx + 40, gy);
                this.drawBar(ctx, gx, gy + 4, 80, 4, player.grazePowerupTimer, player.grazePowerupDuration, '#ff0', '#440');
            } else {
                this.drawBar(ctx, gx, gy + 4, 80, 4, player.grazeMeter, player.grazeMaxMeter, '#aaf', '#224');
            }
        }

        if (game.stageManager) {
            ctx.fillStyle = '#888';
            ctx.font = 'bold 11px monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`STAGE ${game.stageManager.currentStage + 1}`, CANVAS_W - 10, 30);
        }

        this.drawDangerZone(ctx);

        if (player.speed > player.baseSpeed) {
            ctx.fillStyle = '#ff0';
            ctx.font = '9px monospace';
            ctx.textAlign = 'left';
            ctx.fillText(`SPD:${player.speed.toFixed(1)}`, 10, CANVAS_H - 62);
        }

        for (let i = 0; i < this.notifications.length; i++) {
            const n = this.notifications[i];
            const alpha = n.life / n.maxLife;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = n.color;
            ctx.font = 'bold 14px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(n.text, CANVAS_W / 2, CANVAS_H / 2 - 50 - i * 24 - (1 - alpha) * 20);
        }
        ctx.globalAlpha = 1;
    }

    drawBar(ctx, x, y, w, h, value, max, fgColor, bgColor) {
        ctx.fillStyle = bgColor;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = fgColor;
        ctx.fillRect(x, y, w * Math.max(0, value / max), h);
    }

    drawDangerZone(ctx) {
        const zoneH = CANVAS_H * 0.25;
        ctx.save();
        ctx.globalAlpha = 0.05;
        ctx.fillStyle = '#f00';
        ctx.fillRect(0, 0, CANVAS_W, zoneH);

        ctx.globalAlpha = 0.08;
        ctx.strokeStyle = '#f00';
        ctx.lineWidth = 1;
        const spacing = 20;
        for (let i = -CANVAS_W; i < CANVAS_W + zoneH; i += spacing) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i + zoneH, zoneH);
            ctx.stroke();
        }
        ctx.restore();

        ctx.fillStyle = '#f44';
        ctx.globalAlpha = 0.3;
        ctx.font = '9px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('DANGER ZONE x2', CANVAS_W - 5, zoneH - 4);
        ctx.globalAlpha = 1;
    }
}

// === stages/stageData.js ===
function lineFormation(count, y, spacing = 50) {
    const positions = [];
    const startX = (CANVAS_W - (count - 1) * spacing) / 2;
    for (let i = 0; i < count; i++) {
        positions.push({ x: startX + i * spacing, y });
    }
    return positions;
}

function vFormation(count, centerX, y, spacing = 40) {
    const positions = [];
    for (let i = 0; i < count; i++) {
        const row = Math.floor(i / 2);
        const side = i % 2 === 0 ? -1 : 1;
        positions.push({
            x: centerX + side * (row + 1) * spacing * 0.5,
            y: y - row * 20
        });
    }
    positions.unshift({ x: centerX, y });
    return positions.slice(0, count);
}

function randomSpread(count, y) {
    const positions = [];
    for (let i = 0; i < count; i++) {
        positions.push({
            x: 40 + Math.random() * (CANVAS_W - 80),
            y: y - Math.random() * 30
        });
    }
    return positions;
}

const STAGES = [
    {
        name: 'SECTOR ALPHA', subtitle: '深宇宙', themeIndex: 0, hpMult: 1,
        waves: [
            { at: 60,   type: 'grunt',  positions: lineFormation(5, -20, 60) },
            { at: 240,  type: 'grunt',  positions: lineFormation(6, -20, 50) },
            { at: 420,  type: 'weaver', positions: randomSpread(3, -30) },
            { at: 660,  type: 'grunt',  positions: vFormation(7, CANVAS_W / 2, -20) },
            { at: 900,  type: 'weaver', positions: randomSpread(4, -30) },
            { at: 1080, type: 'grunt',  positions: lineFormation(8, -20, 45) },
            { at: 1260, type: 'weaver', positions: randomSpread(3, -30) },
            { at: 1380, type: 'grunt',  positions: randomSpread(6, -20) },
            { at: 1560, type: 'weaver', positions: randomSpread(5, -30) },
        ],
        boss: { hp: 80, stageIndex: 0 }
    },
    {
        name: 'NEBULA CORE', subtitle: '星雲深部', themeIndex: 1, hpMult: 1,
        waves: [
            { at: 60,   type: 'grunt',  positions: lineFormation(6, -20, 55) },
            { at: 180,  type: 'weaver', positions: randomSpread(3, -30) },
            { at: 360,  type: 'tank',   positions: [{ x: CANVAS_W / 2, y: -30 }] },
            { at: 480,  type: 'grunt',  positions: vFormation(8, CANVAS_W / 2, -20) },
            { at: 660,  type: 'weaver', positions: randomSpread(4, -30) },
            { at: 840,  type: 'tank',   positions: [{ x: CANVAS_W * 0.3, y: -30 }, { x: CANVAS_W * 0.7, y: -40 }] },
            { at: 1020, type: 'grunt',  positions: randomSpread(8, -20) },
            { at: 1200, type: 'weaver', positions: randomSpread(5, -30) },
            { at: 1380, type: 'tank',   positions: [{ x: CANVAS_W / 2, y: -30 }] },
            { at: 1500, type: 'grunt',  positions: lineFormation(10, -20, 40) },
        ],
        boss: { hp: 150, stageIndex: 1 }
    },
    {
        name: 'SOLAR APPROACH', subtitle: '恒星接近', themeIndex: 2, hpMult: 1, hasHazards: true,
        waves: [
            { at: 60,   type: 'grunt',  positions: lineFormation(7, -20, 55) },
            { at: 180,  type: 'bomber', positions: [{ x: 60, y: -30 }, { x: CANVAS_W - 60, y: -40 }] },
            { at: 360,  type: 'weaver', positions: randomSpread(4, -30) },
            { at: 540,  type: 'tank',   positions: [{ x: CANVAS_W * 0.3, y: -30 }] },
            { at: 660,  type: 'bomber', positions: [{ x: CANVAS_W / 2, y: -30 }] },
            { at: 840,  type: 'grunt',  positions: randomSpread(10, -20) },
            { at: 960,  type: 'hazard_asteroid' },
            { at: 1080, type: 'weaver', positions: randomSpread(5, -30) },
            { at: 1200, type: 'tank',   positions: [{ x: CANVAS_W * 0.3, y: -30 }, { x: CANVAS_W * 0.7, y: -40 }] },
            { at: 1380, type: 'bomber', positions: randomSpread(3, -30) },
            { at: 1500, type: 'hazard_laser' },
            { at: 1620, type: 'grunt',  positions: lineFormation(8, -20, 45) },
        ],
        boss: { hp: 250, stageIndex: 2 }
    },
    {
        name: 'ALIEN ZONE', subtitle: '異星領域', themeIndex: 3, hpMult: 1.5, hasHazards: true,
        waves: [
            { at: 60,   type: 'grunt',  positions: randomSpread(8, -20) },
            { at: 180,  type: 'weaver', positions: randomSpread(5, -30) },
            { at: 300,  type: 'tank',   positions: [{ x: CANVAS_W * 0.25, y: -30 }, { x: CANVAS_W * 0.75, y: -40 }] },
            { at: 420,  type: 'bomber', positions: randomSpread(3, -30) },
            { at: 540,  type: 'hazard_asteroid' },
            { at: 600,  type: 'grunt',  positions: lineFormation(10, -20, 40) },
            { at: 720,  type: 'weaver', positions: randomSpread(6, -30) },
            { at: 840,  type: 'tank',   positions: [{ x: CANVAS_W / 2, y: -30 }] },
            { at: 960,  type: 'bomber', positions: [{ x: 60, y: -30 }, { x: CANVAS_W - 60, y: -40 }, { x: CANVAS_W / 2, y: -50 }] },
            { at: 1080, type: 'hazard_laser' },
            { at: 1140, type: 'grunt',  positions: randomSpread(12, -20) },
            { at: 1260, type: 'weaver', positions: randomSpread(6, -30) },
            { at: 1380, type: 'tank',   positions: [{ x: CANVAS_W * 0.3, y: -30 }, { x: CANVAS_W * 0.5, y: -40 }, { x: CANVAS_W * 0.7, y: -50 }] },
        ],
        boss: { hp: 350, stageIndex: 3 }
    },
    {
        name: 'FINAL FRONT', subtitle: '最終決戦', themeIndex: 4, hpMult: 2, hasHazards: true,
        waves: [
            { at: 60,   type: 'grunt',  positions: randomSpread(10, -20) },
            { at: 120,  type: 'weaver', positions: randomSpread(6, -30) },
            { at: 240,  type: 'tank',   positions: [{ x: CANVAS_W * 0.25, y: -30 }, { x: CANVAS_W * 0.5, y: -40 }, { x: CANVAS_W * 0.75, y: -50 }] },
            { at: 360,  type: 'bomber', positions: randomSpread(4, -30) },
            { at: 420,  type: 'hazard_asteroid' },
            { at: 480,  type: 'grunt',  positions: randomSpread(12, -20) },
            { at: 540,  type: 'weaver', positions: randomSpread(8, -30) },
            { at: 600,  type: 'hazard_laser' },
            { at: 660,  type: 'tank',   positions: [{ x: CANVAS_W * 0.3, y: -30 }, { x: CANVAS_W * 0.7, y: -40 }] },
            { at: 720,  type: 'bomber', positions: randomSpread(3, -30) },
            { at: 840,  type: 'grunt',  positions: lineFormation(12, -20, 35) },
            { at: 900,  type: 'weaver', positions: randomSpread(8, -30) },
            { at: 960,  type: 'hazard_asteroid' },
            { at: 1020, type: 'tank',   positions: [{ x: CANVAS_W * 0.2, y: -30 }, { x: CANVAS_W * 0.4, y: -40 }, { x: CANVAS_W * 0.6, y: -50 }, { x: CANVAS_W * 0.8, y: -60 }] },
            { at: 1140, type: 'bomber', positions: randomSpread(4, -30) },
            { at: 1260, type: 'hazard_laser' },
        ],
        boss: { hp: 500, stageIndex: 4 }
    }
];

// === stage.js ===
class Asteroid extends Entity {
    constructor(x, y) {
        const size = 20 + Math.random() * 30;
        super(x, y, size, size);
        this.type = 'hazard';
        this.vy = 1.5 + Math.random();
        this.vx = (Math.random() - 0.5) * 0.5;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotSpeed = (Math.random() - 0.5) * 0.03;
        this.blocksProjectiles = true;
        this.damagesPlayer = true;
        this.size = size;
    }

    update(game) {
        this.rotation += this.rotSpeed;
        super.update(game);
    }

    draw(ctx, renderer) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.fillStyle = '#665';
        ctx.beginPath();
        const s = this.size / 2;
        for (let i = 0; i < 7; i++) {
            const angle = (Math.PI * 2 / 7) * i;
            const r = s * (0.7 + Math.sin(i * 2.3) * 0.3);
            const px = Math.cos(angle) * r;
            const py = Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#887';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }
}

class LaserBarrier extends Entity {
    constructor(y) {
        super(CANVAS_W / 2, y, CANVAS_W, 6);
        this.type = 'hazard';
        this.blocksProjectiles = false;
        this.damagesPlayer = false;
        this.timer = 0;
        this.onDuration = 120;
        this.offDuration = 180;
        this.warningDuration = 60;
        this.state = 'off';
        this.lifetime = 600;
        this.targetY = y;
    }

    update(game) {
        this.timer++;
        this.lifetime--;
        if (this.lifetime <= 0) {
            this.dead = true;
            return;
        }

        const cycleLength = this.onDuration + this.offDuration;
        const cyclePos = this.timer % cycleLength;

        if (cyclePos < this.offDuration - this.warningDuration) {
            this.state = 'off';
            this.damagesPlayer = false;
        } else if (cyclePos < this.offDuration) {
            this.state = 'warning';
            this.damagesPlayer = false;
        } else {
            this.state = 'on';
            this.damagesPlayer = true;
        }
    }

    draw(ctx, renderer) {
        if (this.state === 'off') return;

        if (this.state === 'warning') {
            ctx.globalAlpha = 0.3 + Math.sin(this.timer * 0.3) * 0.2;
            ctx.strokeStyle = '#f44';
            ctx.lineWidth = 1;
            ctx.setLineDash([8, 8]);
            ctx.beginPath();
            ctx.moveTo(0, this.y);
            ctx.lineTo(CANVAS_W, this.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;

            renderer.drawText('WARNING', CANVAS_W / 2, this.y - 12, '#f44', 10, 'center');
        }

        if (this.state === 'on') {
            ctx.globalAlpha = 0.8;
            ctx.fillStyle = '#f44';
            ctx.fillRect(0, this.y - 3, CANVAS_W, 6);

            ctx.globalAlpha = 0.2;
            ctx.fillStyle = '#f00';
            ctx.fillRect(0, this.y - 10, CANVAS_W, 20);
            ctx.globalAlpha = 1;
        }
    }

    getHitbox() {
        return {
            left: 0,
            right: CANVAS_W,
            top: this.y - 4,
            bottom: this.y + 4
        };
    }
}

class StageManager {
    constructor() {
        this.stages = STAGES;
        this.currentStage = 0;
        this.waveIndex = 0;
        this.frameCounter = 0;
        this.bossActive = false;
        this.boss = null;
        this.transitioning = false;
        this.transitionTimer = 0;
        this.stageStartTimer = 0;
        this.allClear = false;
    }

    get currentStageData() {
        return this.stages[this.currentStage];
    }

    update(game) {
        if (this.stageStartTimer > 0) {
            this.stageStartTimer--;
            return;
        }

        if (this.transitioning) {
            this.transitionTimer--;
            if (this.transitionTimer <= 0) {
                this.transitioning = false;
                this.startStage(game);
            }
            return;
        }

        if (this.allClear) return;

        this.frameCounter++;

        const stage = this.currentStageData;
        if (!stage) {
            this.allClear = true;
            return;
        }

        if (this.bossActive) {
            if (this.boss && this.boss.dead) {
                this.onBossDefeated(game);
            }
            return;
        }

        while (this.waveIndex < stage.waves.length &&
            this.frameCounter >= stage.waves[this.waveIndex].at) {
            this.spawnWave(game, stage.waves[this.waveIndex], stage.hpMult);
            this.waveIndex++;
        }

        if (this.waveIndex >= stage.waves.length) {
            const hasEnemies = game.entities.some(e => e.type === 'enemy');
            if (!hasEnemies) {
                this.spawnBoss(game, stage.boss);
            }
        }
    }

    spawnWave(game, wave, hpMult) {
        if (wave.type === 'hazard_asteroid') {
            for (let i = 0; i < 5; i++) {
                const asteroid = new Asteroid(
                    40 + Math.random() * (CANVAS_W - 80),
                    -30 - Math.random() * 200
                );
                game.entities.push(asteroid);
            }
            return;
        }

        if (wave.type === 'hazard_laser') {
            const laser = new LaserBarrier(100 + Math.random() * 200);
            game.entities.push(laser);
            return;
        }

        const positions = wave.positions || [];
        for (const pos of positions) {
            let enemy;
            switch (wave.type) {
                case 'grunt':
                    enemy = new Grunt(pos.x, pos.y, hpMult);
                    break;
                case 'weaver':
                    enemy = new Weaver(pos.x, pos.y, hpMult);
                    break;
                case 'tank':
                    enemy = new Tank(pos.x, pos.y, hpMult);
                    break;
                case 'bomber':
                    enemy = new Bomber(pos.x, pos.y, hpMult);
                    break;
            }
            if (enemy) {
                game.entities.push(enemy);
            }
        }
    }

    spawnBoss(game, bossConfig) {
        this.bossActive = true;
        this.boss = new Boss(CANVAS_W / 2, -50, bossConfig);
        game.entities.push(this.boss);
        game.ui.addNotification('WARNING: BOSS APPROACHING', '#f44', 120);
        if (game.audio) game.audio.playPowerup();
    }

    onBossDefeated(game) {
        this.bossActive = false;
        this.boss = null;

        game.bulletCancel();

        if (game.audio) game.audio.playBossDefeat();
        game.renderer.shake(40, 10);

        game.score += 5000 * (this.currentStage + 1);
        game.ui.addNotification(`STAGE ${this.currentStage + 1} CLEAR!`, '#ff0', 180);

        this.currentStage++;
        if (this.currentStage >= this.stages.length) {
            this.allClear = true;
            game.ui.addNotification('ALL STAGES CLEAR!', '#0ff', 300);
        } else {
            this.transitioning = true;
            this.transitionTimer = 180;
        }
    }

    startStage(game) {
        this.waveIndex = 0;
        this.frameCounter = 0;
        this.stageStartTimer = 120;

        const stage = this.currentStageData;
        if (stage) {
            game.background.setTheme(stage.themeIndex);
            game.ui.addNotification(stage.name, '#fff', 150);
            game.ui.addNotification(stage.subtitle, '#aaa', 120);
            if (game.audio) game.audio.playStageStart();
        }
    }

    drawTransition(ctx) {
        if (this.transitioning) {
            const alpha = Math.sin((this.transitionTimer / 180) * Math.PI) * 0.3;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
            ctx.globalAlpha = 1;
        }

        if (this.stageStartTimer > 0) {
            const stage = this.currentStageData;
            if (stage) {
                const alpha = this.stageStartTimer > 60 ?
                    1 : this.stageStartTimer / 60;
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 28px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(stage.name, CANVAS_W / 2, CANVAS_H / 2 - 20);
                ctx.fillStyle = '#aaa';
                ctx.font = '16px monospace';
                ctx.fillText(stage.subtitle, CANVAS_W / 2, CANVAS_H / 2 + 15);
                ctx.globalAlpha = 1;
            }
        }
    }
}

// === game.js ===
class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.renderer = new Renderer(this.ctx);
        this.input = new Input();
        this.audio = new GameAudio();
        this.background = new Background();
        this.particles = new ParticleSystem();
        this.ui = new UI();

        this.state = 'title';
        this.player = null;
        this.entities = [];
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('stellarVanguardHighScore') || '0');
        this.combo = { count: 0, multiplier: 1.0, timer: 0 };
        this.stageManager = null;
        this.frameCount = 0;

        this.bombFlashTimer = 0;
        this.bulletCancelTimer = 0;
    }

    start() {
        this.state = 'playing';
        this.player = new Player(CANVAS_W / 2, CANVAS_H * 0.8);
        this.entities = [];
        this.score = 0;
        this.combo = { count: 0, multiplier: 1.0, timer: 0 };
        this.stageManager = new StageManager();
        this.stageManager.startStage(this);

        this.audio.init();
        this.audio.resume();
    }

    update() {
        this.frameCount++;

        if (this.state === 'title') {
            this.background.update();
            if (this.input.enter) {
                this.start();
            }
            this.input.endFrame();
            return;
        }

        if (this.state === 'gameover' || this.state === 'victory') {
            this.background.update();
            this.particles.update();
            if (this.input.enter) {
                this.state = 'title';
            }
            this.input.endFrame();
            return;
        }

        if (this.state !== 'playing') {
            this.input.endFrame();
            return;
        }

        this.audio.resume();
        this.background.update();
        this.stageManager.update(this);

        this.player._showFocus = this.input.focus;
        this.player.update(this);

        if (this.player.isDead()) {
            this.state = 'gameover';
            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('stellarVanguardHighScore', this.highScore.toString());
            }
            this.input.endFrame();
            return;
        }

        if (this.stageManager.allClear &&
            !this.entities.some(e => e.type === 'enemy') &&
            this.stageManager.transitionTimer <= 0) {
            if (this.state !== 'victory') {
                this.state = 'victory';
                if (this.score > this.highScore) {
                    this.highScore = this.score;
                    localStorage.setItem('stellarVanguardHighScore', this.highScore.toString());
                }
            }
        }

        for (let i = this.entities.length - 1; i >= 0; i--) {
            this.entities[i].update(this);
            if (this.entities[i].dead) {
                this.entities.splice(i, 1);
            }
        }

        checkCollisions(this);

        if (this.combo.timer > 0) {
            this.combo.timer--;
            if (this.combo.timer <= 0) {
                this.combo.count = 0;
                this.combo.multiplier = 1.0;
            }
        }

        this.particles.update();
        this.ui.update();

        if (this.bombFlashTimer > 0) this.bombFlashTimer--;
        if (this.bulletCancelTimer > 0) this.bulletCancelTimer--;

        this.input.endFrame();
    }

    draw() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        this.renderer.clear(CANVAS_W, CANVAS_H);

        this.background.draw(ctx);

        if (this.state === 'title') {
            this.drawTitle(ctx);
            this.renderer.restore();
            return;
        }

        if (this.state === 'gameover') {
            this.drawEntities(ctx);
            this.particles.draw(ctx);
            this.drawGameOver(ctx);
            this.renderer.restore();
            return;
        }

        if (this.state === 'victory') {
            this.drawEntities(ctx);
            this.particles.draw(ctx);
            this.drawVictory(ctx);
            this.renderer.restore();
            return;
        }

        this.drawEntities(ctx);
        this.player.draw(ctx, this.renderer);
        this.particles.draw(ctx);

        if (this.player.bombActive) {
            ctx.globalAlpha = 0.15;
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
            ctx.globalAlpha = 1;
        }

        if (this.bulletCancelTimer > 0) {
            ctx.globalAlpha = this.bulletCancelTimer / 30 * 0.3;
            ctx.fillStyle = '#ff0';
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
            ctx.globalAlpha = 1;
        }

        this.stageManager.drawTransition(ctx);
        this.ui.draw(ctx, this);

        this.renderer.restore();
    }

    drawEntities(ctx) {
        const order = { hazard: 0, item: 1, playerBullet: 2, enemyBullet: 3, enemy: 4 };
        const sorted = [...this.entities].sort((a, b) =>
            (order[a.type] || 0) - (order[b.type] || 0)
        );
        for (const e of sorted) {
            e.draw(ctx, this.renderer);
        }
    }

    onEnemyKilled(enemy) {
        this.particles.spawnExplosion(enemy.x, enemy.y);
        if (this.audio) this.audio.playExplosion();

        let scoreValue = enemy.scoreValue;
        this.combo.count++;
        this.combo.timer = 120;
        this.combo.multiplier = Math.min(3.0, 1.0 + (this.combo.count - 1) * 0.1);
        scoreValue = Math.floor(scoreValue * this.combo.multiplier);
        if (this.player.isInDangerZone()) {
            scoreValue *= 2;
        }
        this.score += scoreValue;

        if (Math.random() < enemy.dropRate) {
            const itemType = pickRandomItem(enemy.dropWeights);
            const item = new Item(enemy.x, enemy.y, itemType);
            this.entities.push(item);
        }
    }

    bulletCancel() {
        this.bulletCancelTimer = 30;
        for (const e of this.entities) {
            if (e.type === 'enemyBullet') {
                e.dead = true;
                this.score += 100;
                this.particles.spawnPickup(e.x, e.y, '#fd0');
            }
        }
    }

    drawTitle(ctx) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 36px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('STELLAR', CANVAS_W / 2, CANVAS_H / 2 - 80);
        ctx.fillText('VANGUARD', CANVAS_W / 2, CANVAS_H / 2 - 40);

        ctx.fillStyle = '#4af';
        ctx.font = '14px monospace';
        ctx.fillText('\u7E26\u30B9\u30AF\u30ED\u30FC\u30EB\u30B7\u30E5\u30FC\u30C6\u30A3\u30F3\u30B0', CANVAS_W / 2, CANVAS_H / 2);

        if (Math.floor(this.frameCount / 30) % 2 === 0) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 16px monospace';
            ctx.fillText('PRESS ENTER TO START', CANVAS_W / 2, CANVAS_H / 2 + 60);
        }

        ctx.fillStyle = '#888';
        ctx.font = '11px monospace';
        const controlY = CANVAS_H / 2 + 120;
        ctx.fillText('WASD / \u2191\u2193\u2190\u2192 : \u79FB\u52D5', CANVAS_W / 2, controlY);
        ctx.fillText('SPACE / Z : \u5C04\u6483', CANVAS_W / 2, controlY + 18);
        ctx.fillText('X : \u30DC\u30E0', CANVAS_W / 2, controlY + 36);
        ctx.fillText('SHIFT : \u4F4E\u901F\u79FB\u52D5', CANVAS_W / 2, controlY + 54);

        if (this.highScore > 0) {
            ctx.fillStyle = '#fd0';
            ctx.font = 'bold 12px monospace';
            ctx.fillText(`HIGH SCORE: ${this.highScore.toString().padStart(8, '0')}`, CANVAS_W / 2, CANVAS_H / 2 + 30);
        }
    }

    drawGameOver(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        ctx.fillStyle = '#f44';
        ctx.font = 'bold 36px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', CANVAS_W / 2, CANVAS_H / 2 - 40);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px monospace';
        ctx.fillText(`SCORE: ${this.score.toString().padStart(8, '0')}`, CANVAS_W / 2, CANVAS_H / 2 + 10);

        if (this.score >= this.highScore && this.score > 0) {
            ctx.fillStyle = '#fd0';
            ctx.font = 'bold 14px monospace';
            ctx.fillText('NEW HIGH SCORE!', CANVAS_W / 2, CANVAS_H / 2 + 35);
        }

        ctx.fillStyle = '#888';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`STAGE ${(this.stageManager?.currentStage || 0) + 1}`, CANVAS_W / 2, CANVAS_H / 2 + 60);

        if (Math.floor(this.frameCount / 30) % 2 === 0) {
            ctx.fillStyle = '#fff';
            ctx.font = '14px monospace';
            ctx.fillText('PRESS ENTER TO CONTINUE', CANVAS_W / 2, CANVAS_H / 2 + 100);
        }
    }

    drawVictory(ctx) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        ctx.fillStyle = '#fd0';
        ctx.font = 'bold 32px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('MISSION', CANVAS_W / 2, CANVAS_H / 2 - 60);
        ctx.fillText('COMPLETE', CANVAS_W / 2, CANVAS_H / 2 - 25);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px monospace';
        ctx.fillText(`FINAL SCORE: ${this.score.toString().padStart(8, '0')}`, CANVAS_W / 2, CANVAS_H / 2 + 20);

        if (this.score >= this.highScore) {
            ctx.fillStyle = '#fd0';
            ctx.font = 'bold 14px monospace';
            ctx.fillText('NEW HIGH SCORE!', CANVAS_W / 2, CANVAS_H / 2 + 45);
        }

        if (Math.floor(this.frameCount / 30) % 2 === 0) {
            ctx.fillStyle = '#fff';
            ctx.font = '14px monospace';
            ctx.fillText('PRESS ENTER TO CONTINUE', CANVAS_W / 2, CANVAS_H / 2 + 90);
        }
    }
}

// === main.js ===
const canvas = document.getElementById('gameCanvas');
const game = new Game(canvas);

let lastTime = 0;
const FRAME_DURATION = 1000 / 60;
let accumulator = 0;

function loop(timestamp) {
    if (lastTime === 0) lastTime = timestamp;
    const delta = Math.min(timestamp - lastTime, 100);
    lastTime = timestamp;
    accumulator += delta;

    while (accumulator >= FRAME_DURATION) {
        game.update();
        accumulator -= FRAME_DURATION;
    }

    game.draw();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

})();
