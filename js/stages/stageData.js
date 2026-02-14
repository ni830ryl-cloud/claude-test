import { CANVAS_W } from '../utils.js';

// Formation helpers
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

export const STAGES = [
    // Stage 1: Deep Space - Grunts and Weavers
    {
        name: 'SECTOR ALPHA',
        subtitle: '深宇宙',
        themeIndex: 0,
        hpMult: 1,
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
    // Stage 2: Nebula - Adds Tanks
    {
        name: 'NEBULA CORE',
        subtitle: '星雲深部',
        themeIndex: 1,
        hpMult: 1,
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
    // Stage 3: Star Approach - Adds Bombers + Hazards
    {
        name: 'SOLAR APPROACH',
        subtitle: '恒星接近',
        themeIndex: 2,
        hpMult: 1,
        hasHazards: true,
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
    // Stage 4: Alien Territory - All types, HP+50%
    {
        name: 'ALIEN ZONE',
        subtitle: '異星領域',
        themeIndex: 3,
        hpMult: 1.5,
        hasHazards: true,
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
    // Stage 5: Final Battle
    {
        name: 'FINAL FRONT',
        subtitle: '最終決戦',
        themeIndex: 4,
        hpMult: 2,
        hasHazards: true,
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
