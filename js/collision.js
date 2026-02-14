import { distance } from './utils.js';

export function aabbOverlap(a, b) {
    return a.left < b.right && a.right > b.left &&
        a.top < b.bottom && a.bottom > b.top;
}

export function checkCollisions(game) {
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

    // Player bullets vs enemies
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

    // Player bullets vs hazards (asteroids block bullets)
    for (const bullet of playerBullets) {
        if (bullet.dead) continue;
        for (const h of hazards) {
            if (h.blocksProjectiles && aabbOverlap(bullet.getHitbox(), h.getHitbox())) {
                bullet.dead = true;
                break;
            }
        }
    }

    // Enemy bullets vs player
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

        // Graze check
        if (!bullet.grazed && !player.invincible) {
            const dist = distance(bullet.x, bullet.y, player.x, player.y);
            if (dist < 20 && dist > 3) {
                bullet.grazed = true;
                player.onGraze(game);
            }
        }
    }

    // Enemy bullets vs hazards
    for (const bullet of enemyBullets) {
        if (bullet.dead) continue;
        for (const h of hazards) {
            if (h.blocksProjectiles && aabbOverlap(bullet.getHitbox(), h.getHitbox())) {
                bullet.dead = true;
                break;
            }
        }
    }

    // Items vs player
    const collectBox = player.getCollectBox();
    const inDangerZone = player.isInDangerZone();
    for (const item of items) {
        if (item.dead) continue;
        // In danger zone, auto-collect all
        if (inDangerZone || player.magnetTimer > 0) {
            // Magnet: home toward player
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

    // Enemy bodies vs player
    for (const enemy of enemies) {
        if (enemy.dead) continue;
        if (aabbOverlap(enemy.getHitbox(), playerHitbox)) {
            if (!player.invincible && !player.bombActive) {
                player.takeDamage(1);
                if (game.audio) game.audio.playHit();
            }
        }
    }

    // Hazards vs player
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
