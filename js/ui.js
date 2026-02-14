import { CANVAS_W, CANVAS_H } from './utils.js';

export class UI {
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

        // HP bar
        this.drawBar(ctx, 10, CANVAS_H - 30, 100, 10, player.hp, player.maxHp, '#4f4', '#400');
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`HP ${player.hp}/${player.maxHp}`, 10, CANVAS_H - 34);

        // Lives
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`LIVES: ${player.lives}`, 10, CANVAS_H - 48);

        // Score
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`SCORE ${game.score.toString().padStart(8, '0')}`, CANVAS_W - 10, CANVAS_H - 34);

        // Weapon tier
        ctx.fillStyle = '#4af';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'left';
        const effectiveTier = player.getEffectiveWeaponTier();
        ctx.fillText(`WEAPON Lv.${effectiveTier}`, 120, CANVAS_H - 34);

        // Weapon details
        ctx.fillStyle = '#88a';
        ctx.font = '9px monospace';
        ctx.fillText(`DMG:${player.weapon.damage} SPD:${player.weapon.fireRateCooldown}F`, 120, CANVAS_H - 22);

        // Bombs
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'left';
        let bombStr = 'BOMB ';
        for (let i = 0; i < player.maxBombs; i++) {
            bombStr += i < player.bombs ? '●' : '○';
        }
        ctx.fillText(bombStr, 120, CANVAS_H - 48);

        // Combo
        if (game.combo.count > 1) {
            ctx.fillStyle = '#ff0';
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${game.combo.count} CHAIN x${game.combo.multiplier.toFixed(1)}`, CANVAS_W / 2, CANVAS_H - 50);
        }

        // Graze meter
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

        // Stage indicator
        if (game.stageManager) {
            ctx.fillStyle = '#888';
            ctx.font = 'bold 11px monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`STAGE ${game.stageManager.currentStage + 1}`, CANVAS_W - 10, 30);
        }

        // Danger zone indicator
        this.drawDangerZone(ctx);

        // Speed indicator
        if (player.speed > player.baseSpeed) {
            ctx.fillStyle = '#ff0';
            ctx.font = '9px monospace';
            ctx.textAlign = 'left';
            ctx.fillText(`SPD:${player.speed.toFixed(1)}`, 10, CANVAS_H - 62);
        }

        // Notifications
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

        // Crosshatch pattern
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

        // Label
        ctx.fillStyle = '#f44';
        ctx.globalAlpha = 0.3;
        ctx.font = '9px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('DANGER ZONE x2', CANVAS_W - 5, zoneH - 4);
        ctx.globalAlpha = 1;
    }
}
