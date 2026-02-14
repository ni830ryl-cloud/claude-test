import { CANVAS_W, CANVAS_H, randRange } from './utils.js';

const THEMES = [
    { far: '#334', mid: '#66a', near: '#aaf', bg: '#060818' },  // Stage 1: Deep space
    { far: '#538', mid: '#a6c', near: '#daf', bg: '#100820' },  // Stage 2: Nebula
    { far: '#643', mid: '#c86', near: '#fa8', bg: '#180808' },  // Stage 3: Star approach
    { far: '#354', mid: '#6a8', near: '#8fc', bg: '#081810' },  // Stage 4: Alien territory
    { far: '#554', mid: '#aa8', near: '#ffd', bg: '#181810' },  // Stage 5: Final
];

export class Background {
    constructor() {
        this.layers = [
            this.createStars(60, 0.3, 1),   // Far
            this.createStars(40, 0.8, 1.5),  // Mid
            this.createStars(20, 1.5, 2.5),  // Near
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
            this.themeIndex = Math.min(index, THEMES.length - 1);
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
        const theme = THEMES[this.themeIndex];
        const fromTheme = THEMES[this.transitionFrom];

        // Background color
        ctx.fillStyle = this.transitionProgress >= 1 ? theme.bg :
            this.lerpColor(fromTheme.bg, theme.bg, this.transitionProgress);
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Stars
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
