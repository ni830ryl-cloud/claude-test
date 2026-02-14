export const ITEM_TYPES = {
    hp: {
        name: 'HP回復',
        color: '#4f4',
        symbol: '+',
        weight: 20,
        apply(player, game) {
            if (player.hp < player.maxHp) {
                player.hp++;
                return true;
            }
            game.score += 500;
            return true;
        }
    },
    speedUp: {
        name: 'SPEED UP',
        color: '#ff0',
        symbol: 'S',
        weight: 10,
        apply(player, game) {
            if (player.speed < player.maxSpeed) {
                player.speed += 0.5;
                return true;
            }
            game.score += 500;
            return true;
        }
    },
    damageUp: {
        name: 'DAMAGE UP',
        color: '#f44',
        symbol: 'D',
        weight: 15,
        apply(player, game) {
            if (player.weapon.addDamage()) return true;
            game.score += 500;
            return true;
        }
    },
    fireRateUp: {
        name: 'RAPID FIRE',
        color: '#f80',
        symbol: 'R',
        weight: 15,
        apply(player, game) {
            if (player.weapon.addFireRate()) return true;
            game.score += 500;
            return true;
        }
    },
    weaponUp: {
        name: 'WEAPON UP',
        color: '#48f',
        symbol: 'W',
        weight: 10,
        apply(player, game) {
            if (player.weapon.upgrade()) return true;
            game.score += 500;
            return true;
        }
    },
    shield: {
        name: 'SHIELD',
        color: '#0ff',
        symbol: 'O',
        weight: 10,
        apply(player, game) {
            player.shielded = true;
            return true;
        }
    },
    bomb: {
        name: 'BOMB',
        color: '#fff',
        symbol: 'B',
        weight: 10,
        apply(player, game) {
            if (player.bombs < player.maxBombs) {
                player.bombs++;
                return true;
            }
            game.score += 500;
            return true;
        }
    },
    scoreBonus: {
        name: 'BONUS',
        color: '#fd0',
        symbol: '$',
        weight: 10,
        apply(player, game) {
            game.score += 500;
            return true;
        }
    }
};

export function pickRandomItem(weights) {
    const types = Object.keys(ITEM_TYPES);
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
