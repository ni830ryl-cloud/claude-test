import { STAGES } from './stages/stageData.js';
import { Grunt } from './enemies/grunt.js';
import { Weaver } from './enemies/zigzag.js';
import { Tank } from './enemies/tank.js';
import { Bomber } from './enemies/bomber.js';
import { Boss } from './enemies/boss.js';
import { Entity } from './entity.js';
import { CANVAS_W, CANVAS_H, randRange } from './utils.js';

// Environmental hazard: Asteroid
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

// Environmental hazard: Laser barrier
class LaserBarrier extends Entity {
    constructor(y) {
        super(CANVAS_W / 2, y, CANVAS_W, 6);
        this.type = 'hazard';
        this.blocksProjectiles = false;
        this.damagesPlayer = false;
        this.timer = 0;
        this.onDuration = 120;  // 2 seconds on
        this.offDuration = 180; // 3 seconds off
        this.warningDuration = 60; // 1 second warning
        this.state = 'off'; // off, warning, on
        this.lifetime = 600; // total lifetime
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

            // Warning text
            renderer.drawText('WARNING', CANVAS_W / 2, this.y - 12, '#f44', 10, 'center');
        }

        if (this.state === 'on') {
            // Main beam
            ctx.globalAlpha = 0.8;
            ctx.fillStyle = '#f44';
            ctx.fillRect(0, this.y - 3, CANVAS_W, 6);

            // Glow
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

export class StageManager {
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
        // Stage start announcement
        if (this.stageStartTimer > 0) {
            this.stageStartTimer--;
            return;
        }

        // Stage transition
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

        // Boss alive check
        if (this.bossActive) {
            if (this.boss && this.boss.dead) {
                this.onBossDefeated(game);
            }
            return;
        }

        // Spawn waves
        while (this.waveIndex < stage.waves.length &&
            this.frameCounter >= stage.waves[this.waveIndex].at) {
            this.spawnWave(game, stage.waves[this.waveIndex], stage.hpMult);
            this.waveIndex++;
        }

        // All waves done and no enemies left -> spawn boss
        if (this.waveIndex >= stage.waves.length) {
            const hasEnemies = game.entities.some(e => e.type === 'enemy');
            if (!hasEnemies) {
                this.spawnBoss(game, stage.boss);
            }
        }
    }

    spawnWave(game, wave, hpMult) {
        if (wave.type === 'hazard_asteroid') {
            // Spawn asteroid field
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

        // Bullet cancel: convert all enemy bullets to score items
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
            this.transitionTimer = 180; // 3 second transition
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
