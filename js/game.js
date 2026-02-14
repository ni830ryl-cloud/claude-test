import { Input } from './input.js';
import { Renderer } from './renderer.js';
import { Player } from './player.js';
import { Background } from './background.js';
import { ParticleSystem } from './particles.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { StageManager } from './stage.js';
import { Item } from './item.js';
import { pickRandomItem } from './items/itemTypes.js';
import { checkCollisions } from './collision.js';
import { CANVAS_W, CANVAS_H } from './utils.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.renderer = new Renderer(this.ctx);
        this.input = new Input();
        this.audio = new Audio();
        this.background = new Background();
        this.particles = new ParticleSystem();
        this.ui = new UI();

        this.state = 'title'; // title | playing | paused | gameover | victory
        this.player = null;
        this.entities = [];
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('stellarVanguardHighScore') || '0');
        this.combo = { count: 0, multiplier: 1.0, timer: 0 };
        this.stageManager = null;
        this.frameCount = 0;

        // Bomb flash
        this.bombFlashTimer = 0;

        // Bullet cancel effect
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

        // Audio context resume on interaction
        this.audio.resume();

        // Update background
        this.background.update();

        // Stage manager
        this.stageManager.update(this);

        // Player
        this.player._showFocus = this.input.focus;
        this.player.update(this);

        // Check player death
        if (this.player.isDead()) {
            this.state = 'gameover';
            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('stellarVanguardHighScore', this.highScore.toString());
            }
            this.input.endFrame();
            return;
        }

        // Check victory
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

        // Update entities
        for (let i = this.entities.length - 1; i >= 0; i--) {
            this.entities[i].update(this);
            if (this.entities[i].dead) {
                this.entities.splice(i, 1);
            }
        }

        // Collisions
        checkCollisions(this);

        // Combo timer
        if (this.combo.timer > 0) {
            this.combo.timer--;
            if (this.combo.timer <= 0) {
                this.combo.count = 0;
                this.combo.multiplier = 1.0;
            }
        }

        // Particles
        this.particles.update();

        // UI
        this.ui.update();

        // Bomb flash
        if (this.bombFlashTimer > 0) this.bombFlashTimer--;
        if (this.bulletCancelTimer > 0) this.bulletCancelTimer--;

        // Danger zone score bonus
        if (this.player.isInDangerZone()) {
            // x2 multiplier is applied in score calculations
        }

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

        // Game entities
        this.drawEntities(ctx);

        // Player
        this.player.draw(ctx, this.renderer);

        // Particles
        this.particles.draw(ctx);

        // Bomb flash
        if (this.player.bombActive) {
            ctx.globalAlpha = 0.15;
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
            ctx.globalAlpha = 1;
        }

        // Bullet cancel flash
        if (this.bulletCancelTimer > 0) {
            ctx.globalAlpha = this.bulletCancelTimer / 30 * 0.3;
            ctx.fillStyle = '#ff0';
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
            ctx.globalAlpha = 1;
        }

        // Stage transition
        this.stageManager.drawTransition(ctx);

        // HUD
        this.ui.draw(ctx, this);

        this.renderer.restore();
    }

    drawEntities(ctx) {
        // Sort: hazards first, then items, then bullets, then enemies
        const order = { hazard: 0, item: 1, playerBullet: 2, enemyBullet: 3, enemy: 4 };
        const sorted = [...this.entities].sort((a, b) =>
            (order[a.type] || 0) - (order[b.type] || 0)
        );
        for (const e of sorted) {
            e.draw(ctx, this.renderer);
        }
    }

    onEnemyKilled(enemy) {
        // Explosion
        this.particles.spawnExplosion(enemy.x, enemy.y);
        if (this.audio) this.audio.playExplosion();

        // Score with multipliers
        let scoreValue = enemy.scoreValue;
        // Combo
        this.combo.count++;
        this.combo.timer = 120; // 2 seconds
        this.combo.multiplier = Math.min(3.0, 1.0 + (this.combo.count - 1) * 0.1);
        scoreValue = Math.floor(scoreValue * this.combo.multiplier);
        // Danger zone
        if (this.player.isInDangerZone()) {
            scoreValue *= 2;
        }
        this.score += scoreValue;

        // Drop item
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
        // Title text
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 36px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('STELLAR', CANVAS_W / 2, CANVAS_H / 2 - 80);
        ctx.fillText('VANGUARD', CANVAS_W / 2, CANVAS_H / 2 - 40);

        // Subtitle
        ctx.fillStyle = '#4af';
        ctx.font = '14px monospace';
        ctx.fillText('縦スクロールシューティング', CANVAS_W / 2, CANVAS_H / 2);

        // Blinking start text
        if (Math.floor(this.frameCount / 30) % 2 === 0) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 16px monospace';
            ctx.fillText('PRESS ENTER TO START', CANVAS_W / 2, CANVAS_H / 2 + 60);
        }

        // Controls
        ctx.fillStyle = '#888';
        ctx.font = '11px monospace';
        const controlY = CANVAS_H / 2 + 120;
        ctx.fillText('WASD / ↑↓←→ : 移動', CANVAS_W / 2, controlY);
        ctx.fillText('SPACE / Z : 射撃', CANVAS_W / 2, controlY + 18);
        ctx.fillText('X : ボム', CANVAS_W / 2, controlY + 36);
        ctx.fillText('SHIFT : 低速移動', CANVAS_W / 2, controlY + 54);

        // High score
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
