class BackgroundSystem {
    constructor() {
        this.stars         = [];
        this.shootingStars = [];
        this.dustParticles = [];
        this.currentBiome  = 'surface';
        
        // --- SISTEMAS DE CACHE ESTRITO (OFFSCREEN CANVAS) ---
        this.glowCaches = {};
        this.dustCaches = [];
        this.moonCache = null;
        
        // Caches gigantes de fundo
        this.surfaceSkyCache = null;
        this.caveSkyCache = null;
    }

    getGlowCache(hexColor) {
        if (!this.glowCaches) this.glowCaches = {};
        if (this.glowCaches[hexColor]) return this.glowCaches[hexColor];
        
        let c = document.createElement('canvas');
        c.width = 100; c.height = 100;
        let ctx = c.getContext('2d');
        let grad = ctx.createRadialGradient(50, 50, 0, 50, 50, 50);
        grad.addColorStop(0, hexColor);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(50, 50, 50, 0, Math.PI*2); ctx.fill();
        
        this.glowCaches[hexColor] = c;
        return c;
    }

    init(canvas) {
        for (let i = 0; i < 350; i++) {
            let colorRoll = Math.random();
            let hexColor = colorRoll > 0.85 ? '#aaccff' : (colorRoll > 0.7 ? '#ffeebb' : '#ffffff');
            // OTIMIZAÇÃO: Cache do valor RGB para evitar State Changes de GlobalAlpha
            let rgb = hexColor === '#ffffff' ? '255, 255, 255' : (hexColor === '#ffeebb' ? '255, 238, 187' : '170, 204, 255');
            this.stars.push({
                x:          Math.random() * 3000,
                y:          Math.random() * 2000,
                size:       Math.random() * 2.5 + 0.5,
                alpha:      Math.random(),
                blinkSpeed: Math.random() * 0.001 + 0.0005,
                parallax:   Math.random() * 0.15 + 0.02,
                rgb:        rgb
            });
        }

        for (let i = 0; i < 100; i++) {
            this.dustParticles.push({
                x:        Math.random() * 3000,
                y:        Math.random() * 2000,
                size:     Math.random() * 2.5 + 0.5,
                vx:       (Math.random() - 0.5) * 0.4,
                vy:       (Math.random() - 0.5) * 0.4,
                parallax: Math.random() * 0.2 + 0.08,
                type:     Math.floor(Math.random() * 3)  
            });
        }

        let dustColors = ['#66FCF1', '#9b2dfc', '#b4c8ff'];
        this.dustCaches = [];
        for (let i = 0; i < 3; i++) {
            let c = document.createElement('canvas');
            c.width = 40; c.height = 40;
            let dCtx = c.getContext('2d');
            if (i === 0 || i === 1) {
                let grad = dCtx.createRadialGradient(20, 20, 0, 20, 20, 20);
                grad.addColorStop(0, dustColors[i]);
                grad.addColorStop(1, 'transparent');
                dCtx.fillStyle = grad;
                dCtx.beginPath(); dCtx.arc(20, 20, 20, 0, Math.PI * 2); dCtx.fill();
                dCtx.fillStyle = '#fff';
                dCtx.beginPath(); dCtx.arc(20, 20, 3, 0, Math.PI * 2); dCtx.fill();
            } else {
                dCtx.fillStyle = dustColors[i];
                dCtx.globalAlpha = 0.4;
                dCtx.beginPath(); dCtx.arc(20, 20, 3, 0, Math.PI * 2); dCtx.fill();
            }
            this.dustCaches.push(c);
        }

        this.moonCache = document.createElement('canvas');
        this.moonCache.width = 600; this.moonCache.height = 600;
        let mCtx = this.moonCache.getContext('2d');
        let mCx = 300, mCy = 300;
        let moonGlow = mCtx.createRadialGradient(mCx, mCy, 140, mCx, mCy, 260);
        moonGlow.addColorStop(0, 'rgba(255, 255, 255, 0.4)'); moonGlow.addColorStop(1, 'transparent');
        mCtx.fillStyle = moonGlow; mCtx.beginPath(); mCtx.arc(mCx, mCy, 260, 0, Math.PI * 2); mCtx.fill();
        mCtx.fillStyle = '#ffffff'; mCtx.beginPath(); mCtx.arc(mCx, mCy, 150, 0, Math.PI * 2); mCtx.fill();
        mCtx.fillStyle = 'rgba(230, 230, 230, 0.4)';
        mCtx.beginPath(); mCtx.arc(mCx - 40, mCy - 50, 30, 0, Math.PI * 2); mCtx.fill();
        mCtx.beginPath(); mCtx.arc(mCx + 50, mCy + 30, 45, 0, Math.PI * 2); mCtx.fill();
        mCtx.beginPath(); mCtx.arc(mCx - 20, mCy + 60, 25, 0, Math.PI * 2); mCtx.fill();
    }

    reset(biome = 'surface') {
        this.shootingStars = [];
        this.currentBiome = biome;
    }

    updateLogic(width, height) {
        let isSurface = this.currentBiome === 'surface';
        let isCave = this.currentBiome === 'crystal_cave';
        
        // Verifica se está na área do elevador para permitir transições
        let inShaftArea = true;
        if (typeof Engine !== 'undefined' && Engine.player && typeof State !== 'undefined' && State.currentLevel === 2) {
             inShaftArea = Engine.player.x >= 36500;
        }

        let isTransition = typeof State !== 'undefined' && State.currentLevel === 2 && State.camera.y > 500 && inShaftArea;

        if ((isSurface || isTransition) && Math.random() < 0.015 && ['PLAY', 'CUTSCENE', 'RESPAWN_CUTSCENE'].includes(State.current)) {
            this.shootingStars.push({
                x: Math.random() * width * 1.5, y: -50,
                vx: -15 - Math.random() * 15,   vy: 10 + Math.random() * 10,
                life: 1.0, length: 60 + Math.random() * 100
            });
        }

        if (isSurface || isTransition) {
            for (let i = this.shootingStars.length - 1; i >= 0; i--) {
                let s = this.shootingStars[i];
                s.x += s.vx; s.y += s.vy; s.life -= 0.02;
                if (s.life <= 0 || s.y > height) {
                    this.shootingStars[i] = this.shootingStars[this.shootingStars.length - 1];
                    this.shootingStars.pop();
                }
            }
        }

        if (isCave || isTransition || (typeof State !== 'undefined' && State.currentLevel === 2)) {
            for (let p of this.dustParticles) {
                p.x += p.vx; p.y += p.vy;
                if (p.x < 0)     p.x += 3000; else if (p.x > 3000) p.x -= 3000;
                if (p.y < 0)     p.y += 2000; else if (p.y > 2000) p.y -= 2000;
            }
        }
    }

    render(ctx, camera, width, height, currentLevelData, playerY) {
        let depthY = camera.y + height / 2;

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        let surfaceOpacity = 1;
        let caveOpacity = 0;

        let biome = currentLevelData ? currentLevelData.biome : this.currentBiome;
        let hasUnderground = currentLevelData && currentLevelData.underground && currentLevelData.underground.active;

        // CORREÇÃO DO BUG DA GOSMA ROXA:
        // Só permite a transição de fundo se o jogador estiver realmente perto do fosso/elevador
        let inShaftArea = true;
        if (hasUnderground && typeof Engine !== 'undefined' && Engine.player) {
            inShaftArea = Engine.player.x >= (currentLevelData.underground.startX - 1500);
        }

        if (biome === 'surface' && hasUnderground && inShaftArea) {
            let fadeStart = 800;   
            let fadeEnd = 1700;    
            let progress = 0;
            
            if (playerY >= fadeEnd) {
                progress = 1;
            } else if (playerY > fadeStart) {
                progress = (playerY - fadeStart) / (fadeEnd - fadeStart);
            }

            surfaceOpacity = 1 - progress;
            caveOpacity = progress;
            
        } else if (biome === 'crystal_cave') {
            surfaceOpacity = 0;
            caveOpacity = 1;
        } else {
            surfaceOpacity = 1;
            caveOpacity = 0;
        }

        if (surfaceOpacity > 0) {
            ctx.globalAlpha = surfaceOpacity;
            this.drawSurface(ctx, camera, width, height, depthY);
        }

        if (caveOpacity > 0) {
            ctx.globalAlpha = caveOpacity;
            this.drawCrystalCave(ctx, camera, width, height, depthY);
        }

        ctx.restore();
    }

    renderEnvironment(ctx, engine, camera) {
        this.drawStructure(ctx, engine.platforms, camera.x, camera.y);
        this.drawProps(ctx, camera.x);
        this.drawVines(ctx, engine.vines, camera.x);
        this.drawVegetation(ctx, engine.vegetation, camera.x);
    }

    drawSurface(ctx, camera, width, height, depthY) {
        let masterAlpha = ctx.globalAlpha;

        if (!this.surfaceSkyCache || this.surfaceSkyCache.width !== width || this.surfaceSkyCache.height !== height) {
            this.surfaceSkyCache = document.createElement('canvas');
            this.surfaceSkyCache.width = width;
            this.surfaceSkyCache.height = height;
            let sCtx = this.surfaceSkyCache.getContext('2d');
            
            let grad = sCtx.createLinearGradient(0, 0, 0, height);
            grad.addColorStop(0, '#05071a'); grad.addColorStop(0.5, '#03040c'); grad.addColorStop(1, '#020205');
            sCtx.fillStyle = grad; sCtx.fillRect(0, 0, width, height);

            let cx = width / 2; let cy = height / 3;
            let radGrad = sCtx.createRadialGradient(cx, cy, 0, cx, cy, width * 0.8);
            radGrad.addColorStop(0, 'rgba(102, 252, 241, 0.06)');
            radGrad.addColorStop(0.5, 'rgba(237, 37, 78, 0.02)');
            radGrad.addColorStop(1, 'transparent');
            sCtx.fillStyle = radGrad; sCtx.fillRect(0, 0, width, height);
        }

        ctx.drawImage(this.surfaceSkyCache, 0, 0);

        // OTIMIZAÇÃO: Estrelas usando fillStyle de String para evitar pipeline flush da GPU do GlobalAlpha
        let now = Date.now();
        this.stars.forEach(s => {
            let sx = (s.x - camera.x * s.parallax) % 3000; if (sx < 0) sx += 3000;
            let sy = s.y % 2000; if (sy < 0) sy += 2000;
            if (sx > -10 && sx < width + 10 && sy > -10 && sy < height + 10) {
                let blink = Math.sin(now * s.blinkSpeed) * 0.3;
                let a = masterAlpha * Math.max(0.1, Math.min(1.0, (s.alpha * 0.6) + blink)); 
                ctx.fillStyle = `rgba(${s.rgb}, ${a})`;
                ctx.fillRect((sx - s.size) | 0, (sy - s.size) | 0, s.size * 2, s.size * 2);
            }
        });
        
        ctx.globalAlpha = masterAlpha;
        this.drawShootingStars(ctx);

        let baseCameraY   = 700 - height / 2;
        let deltaY        = camera.y - baseCameraY;
        let groundScreenY = (height / 2) - deltaY;

        let time  = now * 0.0005;
        let moonX = width * 0.75 - (camera.x * 0.015) + Math.sin(time) * 15;
        let moonY = height * 0.18 - (deltaY * 0.02)   + Math.cos(time * 0.8) * 10;

        if (this.moonCache) {
            ctx.drawImage(this.moonCache, moonX - 300, moonY - 300);
        }

        this.drawMountainLayer(ctx, camera.x * 0.03, groundScreenY + (deltaY * 0.85) + 150, width, '#060814', 350, 150, 1.2);
        this.drawMountainLayer(ctx, camera.x * 0.06, groundScreenY + (deltaY * 0.75) + 150, width, '#080c1a', 250, 120, 2.5);

        this.drawTreeLayer(ctx, camera.x, deltaY, width, height, '#080d22', 0.15, 0.40, 100,  80,  3.1, 0.7);
        this.drawTreeLayer(ctx, camera.x, deltaY, width, height, '#0a1128', 0.25, 0.55, 150,  120, 4.2, 0.9);
        this.drawTreeLayer(ctx, camera.x, deltaY, width, height, '#0c1530', 0.40, 0.75, 220,  200, 5.5, 1.1);
        this.drawTreeLayer(ctx, camera.x, deltaY, width, height, '#0e193b', 0.60, 0.90, 350,  300, 7.1, 1.4);
    }

    drawCrystalCave(ctx, camera, width, height, depthY) {
        let masterAlpha = ctx.globalAlpha;
        
        let startDepth = 1100;
        let maxDepth   = 4500;
        let depthRatio = Math.max(0, Math.min(1, (depthY - startDepth) / (maxDepth - startDepth)));

        if (!this.caveSkyCache || this.caveSkyCache.width !== width || this.caveSkyCache.height !== height || this.caveSkyCache.depthRatio !== depthRatio.toFixed(2)) {
            this.caveSkyCache = document.createElement('canvas');
            this.caveSkyCache.width = width;
            this.caveSkyCache.height = height;
            this.caveSkyCache.depthRatio = depthRatio.toFixed(2);
            let cCtx = this.caveSkyCache.getContext('2d');

            let topColor = this.lerpColor('#0c1124', '#07041a', depthRatio);
            let midColor = this.lerpColor('#111838', '#170c38', depthRatio);
            let botColor = this.lerpColor('#070a16', '#090112', depthRatio);

            let bg = cCtx.createLinearGradient(0, 0, 0, height);
            bg.addColorStop(0,   topColor);
            bg.addColorStop(0.5, midColor);
            bg.addColorStop(1,   botColor);
            cCtx.fillStyle = bg;
            cCtx.fillRect(0, 0, width, height);

            let fogAlpha = 0.45 + depthRatio * 0.3;
            let fogL = cCtx.createLinearGradient(0, 0, width * 0.22, 0);
            fogL.addColorStop(0, `rgba(5, 3, 18, ${fogAlpha})`);
            fogL.addColorStop(1, 'transparent');
            cCtx.fillStyle = fogL; cCtx.fillRect(0, 0, width * 0.22, height);

            let fogR = cCtx.createLinearGradient(width, 0, width * 0.78, 0);
            fogR.addColorStop(0, `rgba(5, 3, 18, ${fogAlpha})`);
            fogR.addColorStop(1, 'transparent');
            cCtx.fillStyle = fogR; cCtx.fillRect(width * 0.78, 0, width * 0.22, height);
        }

        ctx.drawImage(this.caveSkyCache, 0, 0);

        this.dustParticles.forEach(p => {
            let px = (p.x - camera.x * p.parallax) % 3000; if (px < 0) px += 3000;
            let py = (p.y - camera.y * 0.0) % 2000; if (py < 0) py += 2000;

            if (px < -30 || px > width + 30 || py < -30 || py > height + 30) return;

            let baseAlpha = 0.12 + Math.sin(Date.now() * 0.0018 + p.x * 0.01) * 0.2;
            let alpha     = Math.max(0, Math.min(1, baseAlpha + depthRatio * 0.35));

            ctx.globalAlpha = masterAlpha * alpha;
            let drawSize = p.size * 6; 
            
            if (this.dustCaches[p.type]) {
                ctx.drawImage(this.dustCaches[p.type], px - drawSize/2, py - drawSize/2, drawSize, drawSize);
            }
        });
        
        ctx.globalAlpha = masterAlpha;

        const WORLD_FLOOR_Y = (typeof Engine !== 'undefined' && Engine.underground && Engine.underground.floorY)
            ? Engine.underground.floorY : 3700;

        const WORLD_CEIL_Y = 1700;

        let layer1Color = this.lerpColor('#0f1730', '#120930', depthRatio);
        let layer2Color = this.lerpColor('#18254d', '#20104d', depthRatio);
        let layer3Color = this.lerpColor('#1d2c5e', '#291466', depthRatio);
        let layer4Color = '#03040a';

        let screenFloorY = WORLD_FLOOR_Y - camera.y;
        let screenCeilY  = WORLD_CEIL_Y - camera.y;

        let f1 = screenFloorY - 20; let f2 = screenFloorY - 10;
        let f3 = screenFloorY;      let f4 = screenFloorY + 10;

        this.drawCaveFloorLayer(ctx, camera.x * 0.02, f1, width, layer1Color, 280, depthRatio, false, 70);
        this.drawCaveFloorLayer(ctx, camera.x * 0.06, f2, width, layer2Color, 180, depthRatio, true,  60);
        this.drawCaveFloorLayer(ctx, camera.x * 0.14, f3, width, layer3Color,  90, depthRatio, true,  55);
        this.drawCaveFloorLayer(ctx, camera.x * 0.28, f4, width, layer4Color,  40, depthRatio, false, 50);

        let c1 = screenCeilY + 20; let c2 = screenCeilY + 10;
        let c3 = screenCeilY;      let c4 = screenCeilY - 10;

        this.drawCaveCeilLayer(ctx, camera.x * 0.02, c1, width, layer1Color, 260, depthRatio, false, 70);
        this.drawCaveCeilLayer(ctx, camera.x * 0.06, c2, width, layer2Color, 170, depthRatio, true,  60);
        this.drawCaveCeilLayer(ctx, camera.x * 0.14, c3, width, layer3Color,  80, depthRatio, true,  55);
        this.drawCaveCeilLayer(ctx, camera.x * 0.28, c4, width, layer4Color,  35, depthRatio, false, 50);
    }

    drawCaveFloorLayer(ctx, parallaxX, baseY, width, color, baseHeight, depthRatio, hasCrystals, spacing) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-spacing, baseY + 3000);

        let crystals = [];

        for (let i = -spacing * 2; i < width + spacing * 3; i += spacing) {
            let worldX = parallaxX + i;
            let index  = (worldX / spacing) | 0;

            let n1 = Math.sin(index * 3.1)  * 43758.5453; n1 = n1 - (n1 | 0);
            let n2 = Math.cos(index * 7.7)  * 21458.2133; n2 = n2 - (n2 | 0);
            let n3 = Math.sin(index * 13.3) * 12345.6789; n3 = n3 - (n3 | 0);

            let drawX = (index * spacing) - parallaxX;
            let h     = baseHeight * 0.4 + n1 * baseHeight * 0.35 + n2 * baseHeight * 0.25;
            let tipY  = baseY - h;

            ctx.lineTo(drawX, tipY);

            if (n1 > 0.45) ctx.lineTo(drawX + spacing * 0.28, tipY + spacing * 0.35);
            if (n2 > 0.60) ctx.lineTo(drawX + spacing * 0.60, tipY - spacing * 0.18);
            if (n3 > 0.70) ctx.lineTo(drawX + spacing * 0.82, tipY + spacing * 0.25);

            if (hasCrystals && n1 > 0.72 && n2 > 0.35) {
                crystals.push({ x: drawX + spacing * 0.45, y: tipY, dir: 1, size: 12 + n2 * 28, isCyan: n2 > 0.52 });
            }
        }

        ctx.lineTo(width + spacing * 2, baseY + 3000);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = this.lerpColor(color, '#000000', 0.55);
        ctx.lineWidth   = 2;
        ctx.stroke();

        if (hasCrystals) this._drawCrystals(ctx, crystals, depthRatio);
    }

    drawCaveCeilLayer(ctx, parallaxX, baseY, width, color, baseHeight, depthRatio, hasCrystals, spacing) {
        ctx.fillStyle = color;
        ctx.beginPath();
        
        let topY = baseY - 1500; 
        ctx.moveTo(-spacing, topY);

        let crystals = [];

        for (let i = -spacing * 2; i < width + spacing * 3; i += spacing) {
            let worldX = parallaxX + i;
            let index  = (worldX / spacing) | 0;

            let n1 = Math.sin(index * 3.1)  * 43758.5453; n1 = n1 - (n1 | 0);
            let n2 = Math.cos(index * 7.7)  * 21458.2133; n2 = n2 - (n2 | 0);
            let n3 = Math.sin(index * 13.3) * 12345.6789; n3 = n3 - (n3 | 0);

            let drawX = (index * spacing) - parallaxX;
            let h     = baseHeight * 0.4 + n1 * baseHeight * 0.35 + n2 * baseHeight * 0.25;
            let tipY  = baseY + h;

            ctx.lineTo(drawX, tipY);

            if (n1 > 0.45) ctx.lineTo(drawX + spacing * 0.28, tipY - spacing * 0.35);
            if (n2 > 0.60) ctx.lineTo(drawX + spacing * 0.60, tipY + spacing * 0.18);
            if (n3 > 0.70) ctx.lineTo(drawX + spacing * 0.82, tipY - spacing * 0.25);

            if (hasCrystals && n1 > 0.72 && n2 > 0.35) {
                crystals.push({ x: drawX + spacing * 0.45, y: tipY, dir: -1, size: 11 + n2 * 24, isCyan: n2 > 0.52 });
            }
        }

        ctx.lineTo(width + spacing * 2, topY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = this.lerpColor(color, '#000000', 0.55);
        ctx.lineWidth   = 2;
        ctx.stroke();

        if (hasCrystals) this._drawCrystals(ctx, crystals, depthRatio);
    }

    _drawCrystals(ctx, crystals, depthRatio) {
        let time = Date.now() * 0.002;
        let masterAlpha = ctx.globalAlpha;

        crystals.forEach(c => {
            let pulse  = Math.sin(time + c.x * 0.01) * 0.3 + 0.7;
            let alpha  = Math.min(1, (0.35 + depthRatio * 0.65) * pulse);

            let cColor    = c.isCyan ? `rgba(102, 252, 241, 1)` : `rgba(155, 45, 252, 1)`;
            let glowHex   = c.isCyan ? '#66FCF1' : '#9b2dfc';

            let glowCache = this.getGlowCache(glowHex);
            let targetRadius = c.size * 3;
            
            ctx.globalAlpha = masterAlpha * alpha * 0.3; 
            ctx.drawImage(glowCache, c.x - targetRadius, c.y - targetRadius, targetRadius * 2, targetRadius * 2);

            ctx.globalAlpha = masterAlpha * alpha; 
            ctx.fillStyle = cColor;
            ctx.beginPath();
            if (c.dir === 1) {
                ctx.moveTo(c.x,                c.y + c.size * 0.5);
                ctx.lineTo(c.x - c.size * 0.4, c.y - c.size * 0.8);
                ctx.lineTo(c.x,                c.y - c.size * 1.6);
                ctx.lineTo(c.x + c.size * 0.4, c.y - c.size * 0.8);
            } else {
                ctx.moveTo(c.x,                c.y - c.size * 0.5);
                ctx.lineTo(c.x - c.size * 0.4, c.y + c.size * 0.8);
                ctx.lineTo(c.x,                c.y + c.size * 1.6);
                ctx.lineTo(c.x + c.size * 0.4, c.y + c.size * 0.8);
            }
            ctx.closePath(); ctx.fill();

            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.beginPath();
            if (c.dir === 1) {
                ctx.moveTo(c.x,                c.y + c.size * 0.3);
                ctx.lineTo(c.x - c.size * 0.2, c.y - c.size * 0.8);
                ctx.lineTo(c.x,                c.y - c.size * 1.3);
            } else {
                ctx.moveTo(c.x,                c.y - c.size * 0.3);
                ctx.lineTo(c.x - c.size * 0.2, c.y + c.size * 0.8);
                ctx.lineTo(c.x,                c.y + c.size * 1.3);
            }
            ctx.closePath(); ctx.fill();
        });
        
        ctx.globalAlpha = masterAlpha;
    }

    lerpColor(a, b, amount) {
        const ah = parseInt(a.replace('#', ''), 16);
        const ar = (ah >> 16) & 255, ag = (ah >> 8) & 255, ab = ah & 255;
        const bh = parseInt(b.replace('#', ''), 16);
        const br = (bh >> 16) & 255, bg = (bh >> 8) & 255, bb = bh & 255;
        const rr = Math.round(ar + amount * (br - ar));
        const rg = Math.round(ag + amount * (bg - ag));
        const rb = Math.round(ab + amount * (bb - ab));
        return '#' + ((1 << 24) + (rr << 16) + (rg << 8) + rb).toString(16).slice(1);
    }

    drawMountainLayer(ctx, parallaxX, baseY, width, color, baseHeight, variation, seedMult) {
        let spacing = 150;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, baseY + 1000);
        // OTIMIZAÇÃO: Usando Bitwise operator no lugar de Math.floor (Aumenta IPS)
        for (let i = -spacing; i < width + spacing * 2; i += spacing) {
            let worldX = parallaxX + i; let index = (worldX / spacing) | 0;
            let x = Math.sin(index * seedMult) * 43758.5453; let noise = x - (x | 0);
            let drawX = (index * spacing) - parallaxX;
            ctx.lineTo(drawX, baseY - (baseHeight + noise * variation));
        }
        ctx.lineTo(width, baseY + 1000); ctx.closePath(); ctx.fill();
    }

    drawTreeLayer(ctx, cameraX, deltaY, width, height, color, parallaxX, parallaxY, baseHeight, spacing, seedMult, thickness = 1) {
        ctx.fillStyle = color;
        let groundScreenY = (height / 2) - deltaY;
        let referenceY    = groundScreenY + (deltaY * (1 - parallaxY)) + 50;
        let treeBaseY     = referenceY + 1000;
        let time          = Date.now() * 0.001;

        ctx.fillRect(0, referenceY, width, height);

        for (let i = -spacing; i < width + spacing * 2; i += spacing) {
            let worldX = cameraX * parallaxX + i; 
            let index = (worldX / spacing) | 0;
            
            let r1 = Math.sin(index * seedMult) * 43758.5453; r1 = r1 - (r1 | 0);

            if (r1 > 0.25) {
                let r2 = Math.sin(index * seedMult * 1.5) * 43758.5453; r2 = r2 - (r2 | 0);
                let drawX    = (index * spacing) - (cameraX * parallaxX) + (r2 * spacing * 0.6);
                
                if (drawX < -150 || drawX > width + 150) continue;

                let tHeight  = baseHeight + (r1 * baseHeight * 1.2);
                let treeTopY = referenceY - tHeight;
                let halfTrunk = (tHeight * 0.03 + 2) * thickness;
                let swayTop  = Math.sin(time + index * 0.4) * (tHeight * 0.04);

                ctx.beginPath(); 

                ctx.moveTo(drawX - halfTrunk, treeBaseY);
                ctx.lineTo(drawX - halfTrunk, treeTopY + tHeight * 0.5);
                ctx.lineTo(drawX + halfTrunk, treeTopY + tHeight * 0.5);
                ctx.lineTo(drawX + halfTrunk, treeBaseY);

                ctx.moveTo(drawX - tHeight * 0.2 + swayTop * 0.3, treeTopY + tHeight * 0.6);
                ctx.lineTo(drawX + swayTop * 0.6,                  treeTopY + tHeight * 0.2);
                ctx.lineTo(drawX + tHeight * 0.2 + swayTop * 0.3, treeTopY + tHeight * 0.6);

                ctx.moveTo(drawX - tHeight * 0.15 + swayTop * 0.6, treeTopY + tHeight * 0.35);
                ctx.lineTo(drawX + swayTop,                          treeTopY);
                ctx.lineTo(drawX + tHeight * 0.15 + swayTop * 0.6, treeTopY + tHeight * 0.35);

                ctx.fill(); 
            }
        }
    }

    drawShootingStars(ctx) {
        let masterAlpha = ctx.globalAlpha;
        for (let i = this.shootingStars.length - 1; i >= 0; i--) {
            let s = this.shootingStars[i];
            ctx.globalAlpha = masterAlpha * Math.max(0, s.life);
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(s.x, s.y);
            ctx.lineTo(s.x - (s.vx * s.length * 0.01), s.y - (s.vy * s.length * 0.01));
            ctx.stroke();
        }
        ctx.globalAlpha = masterAlpha; 
    }

    drawStructure(ctx, platforms, cameraX, cameraY) { 
        let time = Date.now() * 0.002; 
        
        let screenW = typeof Engine !== 'undefined' ? Engine.canvas.width : 2000;
        let startX = Math.max(0, cameraX - 300); 
        let endX = Math.min(Config.world.width, cameraX + screenW + 300); 
        
        let drawToxicLiquid = (x1, x2, yLevel) => {
            if (x1 >= x2) return;
            let liquidGrad = ctx.createLinearGradient(0, yLevel - 40, 0, yLevel + 20);
            liquidGrad.addColorStop(0, 'transparent');
            liquidGrad.addColorStop(1, Config.colors.toxic);
            ctx.fillStyle = liquidGrad;
            ctx.fillRect(x1, yLevel - 40, x2 - x1, 60);

            ctx.fillStyle = Config.colors.toxic;
            ctx.beginPath();
            ctx.moveTo(x1, yLevel + 800);
            for (let j = x1; j <= x2; j += 80) {
                let waveY = yLevel + Math.sin(time + j * 0.01) * 15;
                ctx.lineTo(j, waveY);
            }
            ctx.lineTo(x2, yLevel + Math.sin(time + x2 * 0.01) * 15);
            ctx.lineTo(x2, yLevel + 800);
            ctx.closePath();
            ctx.fill();
        };

        let surfaceLiquidY = 900; 
        let hasShaft = Engine.underground && Engine.underground.active;
        let shaftS = 38000;
        let shaftE = 38200;

        let baseHoles = Engine.surfaceHoles || MapData.holes;
        let surfaceHoles = baseHoles.filter(h => !hasShaft || h.s < Engine.underground.startX || h.s > Engine.underground.endX);
        
        if (hasShaft) {
            surfaceHoles.push({s: shaftS, e: shaftE});
            surfaceHoles.sort((a,b) => a.s - b.s);
        }

        // OTIMIZAÇÃO DE GPU CRÍTICA 1 (OVERDRAW KILLER): 
        // O código antigo desenhava o gradiente de ácido pela tela inteira por debaixo do chão
        // Isso destruía o Fill Rate. Agora, ele calcula os blocos visíveis e DESENHA LÍQUIDO APENAS NOS BURACOS!
        surfaceHoles.forEach(hole => {
            let hStartX = Math.max(startX, hole.s);
            let hEndX = Math.min(endX, hole.e);
            if (hStartX < hEndX) {
                drawToxicLiquid(hStartX, hEndX, surfaceLiquidY);
            }
        });

        ctx.fillStyle = '#111'; ctx.strokeStyle = Config.colors.primary; ctx.lineWidth = 4; 
        let currentX = 0; 
        
        surfaceHoles.forEach(hole => { 
            if (hole.s > currentX) { 
                let w = hole.s - currentX; 
                if (currentX + w > startX && currentX < endX) { 
                    ctx.fillRect(currentX, 700, w, 1000); 
                    ctx.beginPath(); ctx.moveTo(currentX, 700); ctx.lineTo(currentX + w, 700); ctx.stroke(); 
                    
                    // OTIMIZAÇÃO: Tirando mudança de fillStyle repetida de dentro do loop
                    ctx.fillStyle = '#222';
                    for (let j = currentX; j < currentX + w; j += 300) { 
                        if(j > startX && j < endX) { ctx.fillRect(j + 50, 700 + 20, 100, 50); } 
                    } 
                    ctx.fillStyle = '#111'; 
                } 
            } currentX = hole.e; 
        }); 
        
        if (currentX < Config.world.width) { 
            let w = Config.world.width - currentX; 
            if (currentX < endX) { 
                ctx.fillRect(currentX, 700, w, 1000); 
                ctx.beginPath(); ctx.moveTo(currentX, 700); ctx.lineTo(currentX + w, 700); ctx.stroke(); 
            } 
        } 
        
        if (hasShaft) {
            let ug = Engine.underground;
            if (cameraX + Engine.canvas.width > ug.startX - 4000 && cameraX < ug.endX + 2000) {
                ctx.fillStyle = '#060a12';
                ctx.fillRect(ug.startX - 4000, 700, 4000, ug.floorY - 700 + 1000);
                ctx.strokeStyle = Config.colors.primary;
                ctx.beginPath(); ctx.moveTo(ug.startX, 700); ctx.lineTo(ug.startX, ug.floorY); ctx.stroke();

                // OVERDRAW KILLER Parte 2: O mesmo para o chão da caverna
                let ugCurrentX = ug.startX;
                let ugHoles = ug.holes || [];
                
                ugHoles.forEach(hole => {
                    let hStartX = Math.max(startX, hole.s);
                    let hEndX = Math.min(endX, hole.e);
                    if (hStartX < hEndX) {
                        drawToxicLiquid(hStartX, hEndX, ug.liquidY);
                    }
                });

                ctx.fillStyle = '#080c14'; ctx.strokeStyle = Config.colors.primary; ctx.lineWidth = 4;
                ugHoles.forEach(hole => {
                    if (hole.s > ugCurrentX) {
                        let w = hole.s - ugCurrentX; 
                        if (ugCurrentX + w > startX && ugCurrentX < endX) {
                            ctx.fillRect(ugCurrentX, ug.floorY, w, 1000); 
                            ctx.beginPath(); ctx.moveTo(ugCurrentX, ug.floorY); ctx.lineTo(ugCurrentX + w, ug.floorY); ctx.stroke();
                            
                            ctx.fillStyle = '#121826';
                            for (let j = ugCurrentX; j < ugCurrentX + w; j += 300) { 
                                if(j > startX && j < endX) { ctx.fillRect(j + 50, ug.floorY + 20, 100, 50); } 
                            } 
                            ctx.fillStyle = '#080c14';
                        }
                    } ugCurrentX = hole.e;
                });
                if (ugCurrentX < ug.endX) { 
                    let w = ug.endX - ugCurrentX; 
                    if (ugCurrentX < endX) { 
                        ctx.fillRect(ugCurrentX, ug.floorY, w, 1000); 
                        ctx.beginPath(); ctx.moveTo(ugCurrentX, ug.floorY); ctx.lineTo(ugCurrentX + w, ug.floorY); ctx.stroke(); 
                    } 
                }
            }
        }

        ctx.fillStyle = '#1b212c'; ctx.strokeStyle = Config.colors.primary; ctx.lineWidth = 2; 
        platforms.forEach(p => { 
            if(p.x + p.w > startX && p.x < endX) { 
                ctx.fillRect(p.x, p.y, p.w, 30); ctx.strokeRect(p.x, p.y, p.w, 30); 
            } 
        }); 
    }
    
    drawVegetation(ctx, vegetation, cameraX) { 
        let time = Date.now() * 0.002; 
        let screenW = typeof Engine !== 'undefined' ? Engine.canvas.width : 2000;
        let masterAlpha = ctx.globalAlpha;
        
        vegetation.forEach(v => { 
            if (v.x < cameraX - 150 || v.x > cameraX + screenW + 150) return; 

            // OTIMIZAÇÃO CRÍTICA CPU: Remover ctx.save() e ctx.restore() do loop, computando matemática absoluta
            let vx = v.x, vy = v.y;
            let sway = Math.sin(time + v.phase) * (v.swayAmpBase || v.swayAmp) + (v.impact || 0); 
            
            if (v.type === 'glow_mushroom') {
                ctx.fillStyle = '#2a1b4d'; ctx.fillRect(vx + sway*0.5 - 2, vy - v.height, 4, v.height);
                ctx.fillStyle = v.color; ctx.beginPath(); ctx.ellipse(vx + sway*1.5, vy - v.height, v.width, v.height*0.3, 0, 0, Math.PI*2); ctx.fill();
                
                let glowCache = this.getGlowCache(v.color);
                let targetRadius = v.width * 2.5;
                ctx.globalAlpha = masterAlpha * 0.3; 
                ctx.drawImage(glowCache, vx + sway*1.5 - targetRadius, vy - v.height - targetRadius, targetRadius * 2, targetRadius * 2);
                ctx.globalAlpha = masterAlpha;

            } else if (v.type === 'anemone') {
                ctx.strokeStyle = v.color; ctx.lineWidth = 3;
                for(let i=0; i<3; i++) {
                    let tSway = sway + Math.sin(time * 1.5 + v.phase + i) * i;
                    ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx + tSway*0.5, vy - v.height/2); ctx.lineTo(vx + tSway*1.2 + (i-1)*6, vy - v.height + (i%2)*8); ctx.stroke();
                }
            } else if (v.type === 'alien_fern') {
                ctx.strokeStyle = '#005555'; ctx.lineWidth = 2;
                for(let i=-1; i<=1; i++) {
                    let fSway = sway + i*6;
                    ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx + i*6, vy - v.height/2); ctx.lineTo(vx + fSway + i*18, vy - v.height); ctx.stroke();
                    ctx.fillStyle = v.color; ctx.fillRect(vx + fSway + i*18 - 2, vy - v.height - 2, 4, 4);
                }
            } else if (v.type === 'grass_blue') {
                ctx.strokeStyle = '#1e3f5a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx + sway / 2, vy - v.height / 2); ctx.lineTo(vx + sway, vy - v.height); ctx.stroke();
                ctx.fillStyle = v.color; ctx.fillRect(vx + sway - 1.5, vy - v.height - 1.5, 3, 3);
            } else if (v.type === 'bush_purple') {
                ctx.fillStyle = '#2b0f4c';
                ctx.fillRect(vx - v.width, vy - v.width*0.8, v.width*2, v.width);
                ctx.fillStyle = v.color; 
                ctx.fillRect(vx + sway * 0.2 - 2, vy - v.width - 2, 4, 4);
                ctx.fillRect(vx + sway * 0.1 + v.width*0.5 - 2, vy - v.width*0.5 - 2, 4, 4);
            }
        }); 
    }

    drawVines(ctx, vines, cameraX) {
        let time = Date.now() * 0.0015;
        let screenW = typeof Engine !== 'undefined' ? Engine.canvas.width : 2000;
        
        vines.forEach(v => {
            if (v.x < cameraX - 150 || v.x > cameraX + screenW + 150) return;

            // OTIMIZAÇÃO CRÍTICA CPU: Remover ctx.save() e ctx.translate() para cálculos brutos diretos
            let vx = v.x, vy = v.y;
            let sway = Math.sin(time + v.phase) * (v.swayAmpBase || v.swayAmp) + (v.impact || 0);
            
            ctx.strokeStyle = '#1a332a'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(vx, vy);
            let cp1x = sway * 0.3, cp1y = v.length * 0.3; let cp2x = sway * 0.7, cp2y = v.length * 0.7; let endX = sway, endY = v.length;
            ctx.bezierCurveTo(vx + cp1x, vy + cp1y, vx + cp2x, vy + cp2y, vx + endX, vy + endY); ctx.stroke(); 
            
            ctx.fillStyle = '#0f2922'; 
            for(let i=1; i<v.leafCount; i++) {
                let t = i / v.leafCount;
                let leafX = (1-t)*(1-t)*(1-t)*0 + 3*(1-t)*(1-t)*t*cp1x + 3*(1-t)*t*t*cp2x + t*t*t*endX; let leafY = t * v.length;
                ctx.fillRect(vx + leafX + (i%2===0 ? 2 : -6), vy + leafY - 2, 4, 4);
            }
            
            v.spores.forEach(s => {
                let t = s.t; let sX = (1-t)*(1-t)*(1-t)*0 + 3*(1-t)*(1-t)*t*cp1x + 3*(1-t)*t*t*cp2x + t*t*t*endX; let sY = t * v.length;
                ctx.fillStyle = s.color; ctx.fillRect(vx + sX - s.size, vy + sY - s.size, s.size*2, s.size*2);
                ctx.fillStyle = '#ffffff'; ctx.fillRect(vx + sX - s.size*0.4, vy + sY - s.size*0.4, s.size*0.8, s.size*0.8);
            });
        });
    }

    drawProps(ctx, cameraX) { 
        let screenW = typeof Engine !== 'undefined' ? Engine.canvas.width : 2000;

        if (cameraX < 1000) { this.drawAntenna(ctx, 150, 700, true); this.drawFirepit(ctx, 350, 700); } 
        State.checkpoints.forEach(cp => { 
            if(cp.x >= cameraX - 250 && cp.x <= cameraX + screenW + 250) { 
                this.drawAntenna(ctx, cp.x, cp.y, cp.active); 
            } 
        }); 
        
        let endX = Config.world.width - 1200;
        if (endX >= cameraX - 500 && endX <= cameraX + screenW + 500) { 
            if (State.currentLevel === 1) {
                this.drawSpaceship(ctx); 
            } else {
                this.drawAntenna(ctx, endX, 700, true);
            }
        } 

        if (Engine.elevators) Engine.elevators.forEach(el => {
            this.drawElevator(ctx, el);
            if (el.levers) el.levers.forEach(lever => this.drawLever(ctx, lever.x, lever.y, el.targetY === el.topY));
        });
        if (Engine.gates) Engine.gates.forEach(g => this.drawGate(ctx, g));
        if (Engine.keys) Engine.keys.forEach(k => this.drawKey(ctx, k));

        // RUÍNAS ALIENÍGENAS — somente no nível 2, perto do baú
        if (typeof State !== 'undefined' && State.currentLevel === 2) {
            this.drawAlienRuins(ctx, cameraX);
        }
    }

    drawLever(ctx, x, y, isUp) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#111';
        ctx.fillRect(-12, -20, 24, 20); 
        ctx.strokeStyle = Config.colors.primary;
        ctx.lineWidth = 2;
        ctx.strokeRect(-12, -20, 24, 20);

        ctx.strokeStyle = '#888';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        let angleX = isUp ? 15 : -15;
        ctx.lineTo(angleX, -40);
        ctx.stroke();

        ctx.fillStyle = Config.colors.danger;
        ctx.beginPath();
        ctx.arc(angleX, -40, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.arc(angleX - 2, -42, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    drawElevator(ctx, el) {
        ctx.save();
        let time = Date.now() * 0.003;

        let shaftTop = el.topY; 
        let shaftBottom = el.bottomY; 
        let shaftHeight = shaftBottom - shaftTop;

        let bgGrad = ctx.createLinearGradient(0, shaftTop, 0, shaftBottom);
        bgGrad.addColorStop(0, '#020308');
        bgGrad.addColorStop(0.5, '#050a14'); 
        bgGrad.addColorStop(1, '#020308');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(el.x, shaftTop, el.w, shaftHeight);

        ctx.fillStyle = '#010205';
        for(let y = shaftTop; y < shaftBottom; y += 120) {
            ctx.fillRect(el.x, y, el.w, 8); 
            ctx.fillStyle = '#111826';
            ctx.fillRect(el.x, y + 2, el.w, 2); 
            ctx.fillStyle = '#010205';
        }
        
        ctx.fillStyle = '#03060d';
        ctx.fillRect(el.x + el.w/2 - 40, shaftTop, 80, shaftHeight);
        ctx.strokeStyle = '#050a14';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(el.x + el.w/2 - 30, shaftTop); ctx.lineTo(el.x + el.w/2 - 30, shaftBottom);
        ctx.moveTo(el.x + el.w/2 + 30, shaftTop); ctx.lineTo(el.x + el.w/2 + 30, shaftBottom);
        ctx.stroke();

        let wallW = 20;
        
        let wallGradL = ctx.createLinearGradient(el.x, 0, el.x + wallW, 0);
        wallGradL.addColorStop(0, '#0a101d');
        wallGradL.addColorStop(1, '#020308');
        ctx.fillStyle = wallGradL;
        ctx.fillRect(el.x, shaftTop, wallW, shaftHeight);

        let wallGradR = ctx.createLinearGradient(el.x + el.w - wallW, 0, el.x + el.w, 0);
        wallGradR.addColorStop(0, '#020308');
        wallGradR.addColorStop(1, '#0a101d');
        ctx.fillStyle = wallGradR;
        ctx.fillRect(el.x + el.w - wallW, shaftTop, wallW, shaftHeight);

        let railColor = '#1e293b';
        let railHighlight = '#334155';
        
        ctx.fillStyle = railColor;
        ctx.fillRect(el.x + wallW + 15, shaftTop, 12, shaftHeight);
        ctx.fillStyle = railHighlight;
        ctx.fillRect(el.x + wallW + 19, shaftTop, 4, shaftHeight);
        
        ctx.fillStyle = railColor;
        ctx.fillRect(el.x + el.w - wallW - 27, shaftTop, 12, shaftHeight);
        ctx.fillStyle = railHighlight;
        ctx.fillRect(el.x + el.w - wallW - 23, shaftTop, 4, shaftHeight);

        let innerShadow = ctx.createLinearGradient(el.x, 0, el.x + el.w, 0);
        innerShadow.addColorStop(0, 'rgba(0,0,0,0.9)');
        innerShadow.addColorStop(0.15, 'rgba(0,0,0,0)');
        innerShadow.addColorStop(0.85, 'rgba(0,0,0,0)');
        innerShadow.addColorStop(1, 'rgba(0,0,0,0.9)');
        ctx.fillStyle = innerShadow;
        ctx.fillRect(el.x, shaftTop, el.w, shaftHeight);

        ctx.fillStyle = Config.colors.primary;
        ctx.fillRect(el.x, shaftTop, el.w, 4);
        ctx.fillStyle = '#0a101d';
        ctx.fillRect(el.x, shaftTop + 4, el.w, 12);
        
        ctx.fillStyle = Config.colors.primary;
        ctx.fillRect(el.x, shaftBottom - 4, el.w, 4);
        ctx.fillStyle = '#0a101d';
        ctx.fillRect(el.x, shaftBottom - 16, el.w, 12);

        let cableLeftX = el.x + el.w * 0.25;
        let cableRightX = el.x + el.w * 0.75;

        ctx.strokeStyle = '#05080f';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(cableLeftX, el.topY - 180); ctx.lineTo(cableLeftX, el.currentY);
        ctx.moveTo(cableRightX, el.topY - 180); ctx.lineTo(cableRightX, el.currentY);
        ctx.stroke();

        ctx.strokeStyle = '#1e293b'; 
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cableLeftX, el.topY - 180); ctx.lineTo(cableLeftX, el.currentY);
        ctx.moveTo(cableRightX, el.topY - 180); ctx.lineTo(cableRightX, el.currentY);
        ctx.stroke();

        ctx.fillStyle = '#0a0f18';
        ctx.fillRect(el.x - 20, el.topY - 170, 30, 170); 
        ctx.fillRect(el.x + el.w - 10, el.topY - 170, 30, 170); 

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(el.x - 15, el.topY - 170, 5, 170);
        ctx.fillRect(el.x + el.w + 5, el.topY - 170, 5, 170);

        ctx.fillStyle = '#0a0f18';
        ctx.fillRect(el.x - 30, el.topY - 190, el.w + 60, 30);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(el.x - 25, el.topY - 185, el.w + 50, 10);

        let motorColor = el.moving ? Config.colors.danger : Config.colors.primary;
        let motorGlow = el.moving ? (0.5 + Math.sin(time * 15) * 0.5) : 1;
        ctx.fillStyle = motorColor;
        ctx.globalAlpha = motorGlow;
        ctx.fillRect(el.x + el.w * 0.25 - 10, el.topY - 185, 20, 15);
        ctx.fillRect(el.x + el.w * 0.75 - 10, el.topY - 185, 20, 15);
        ctx.globalAlpha = 1.0;

        ctx.translate(el.x, el.currentY);
        let baseH = 30; 

        ctx.fillStyle = '#0f141e';
        ctx.fillRect(el.w * 0.25 - 7, -120, 14, 120 + baseH);
        ctx.fillRect(el.w * 0.75 - 7, -120, 14, 120 + baseH);
        
        ctx.fillStyle = '#1a2235';
        ctx.fillRect(el.w * 0.25 - 2, -120, 4, 120 + baseH);
        ctx.fillRect(el.w * 0.75 - 2, -120, 4, 120 + baseH);

        ctx.fillStyle = '#0a0f18';
        ctx.fillRect(0, -135, el.w, 15);
        ctx.fillStyle = '#26304a'; 
        ctx.fillRect(0, -135, el.w, 3);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(5, -130, el.w - 10, 5);

        ctx.fillStyle = Config.colors.primary;
        ctx.fillRect(el.w * 0.25 - 6, -145, 12, 10);
        ctx.fillRect(el.w * 0.75 - 6, -145, 12, 10);

        ctx.fillStyle = '#1a2235';
        ctx.fillRect(0, 0, el.w, baseH);
        ctx.fillStyle = '#26304a'; 
        ctx.fillRect(0, 0, el.w, 4);
        
        ctx.fillStyle = '#111';
        for(let i = 0; i < el.w; i += 25) {
            ctx.beginPath();
            ctx.moveTo(i, 0); ctx.lineTo(i + 10, 0);
            ctx.lineTo(i - 5, baseH); ctx.lineTo(i - 15, baseH);
            ctx.fill();
        }

        ctx.strokeStyle = Config.colors.primary;
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, el.w, baseH);

        ctx.fillStyle = '#0a0f18';
        ctx.fillRect(el.w/2 - 25, -65, 50, 50);
        
        ctx.fillStyle = '#111826';
        for(let i=0; i<50; i+=10) {
            ctx.fillRect(el.w/2 - 25 + i, -65, 2, 50);
            ctx.fillRect(el.w/2 - 25, -65 + i, 50, 2);
        }

        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 3;
        ctx.strokeRect(el.w/2 - 25, -65, 50, 50);

        let elevColor = el.moving ? Config.colors.danger : Config.colors.primary;
        let blink = el.moving ? (0.5 + Math.sin(time * 15) * 0.5) : 1;

        ctx.fillStyle = elevColor;
        ctx.globalAlpha = 0.8 * blink;
        ctx.beginPath(); ctx.arc(el.w/2, -40, 10, 0, Math.PI*2); ctx.fill();
        
        ctx.globalAlpha = 0.3 * blink;
        ctx.beginPath(); ctx.arc(el.w/2, -40, 20, 0, Math.PI*2); ctx.fill();
        
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(el.w/2, -40, 3, 0, Math.PI*2); ctx.fill();

        ctx.restore();
    }

    drawGate(ctx, gate) {
        const cacheKey = `gate_static_${gate.open ? 'open' : 'closed'}`;
        let gW = gate.w;
        let gH = gate.h;
        let wallW  = 70;
        let wallH  = gH + 120;
        let depthX = 50;
        let depthY = 20;
        let topExt = 120;
        let wallTopY = -topExt;
        let cacheW = gW + depthX + 20;
        let cacheH = wallH + topExt + depthY + 60;
        let cacheOffY = topExt + depthY + 30; 
        const self = this;

        if (!gate._cache) gate._cache = {};
        if (!gate._cache[cacheKey]) {
            let oc = document.createElement('canvas');
            oc.width  = cacheW;
            oc.height = cacheH;
            let oc2 = oc.getContext('2d');
            oc2.translate(0, cacheOffY); 

            let stoneColors = ['#18202e','#1c2436','#141a28','#1e2640'];
            function drawStoneWall(x, y, w, h) {
                let rows = Math.ceil(h / 55), cols = Math.ceil(w / 40);
                let sW = w / cols, sH = h / rows;
                for (let r = 0; r < rows; r++) {
                    let offX = (r % 2) * sW * 0.5;
                    for (let c = -1; c <= cols + 1; c++) {
                        let sx = x + offX + c * sW - sW * 0.5;
                        let sy = y + r * sH;
                        let ci = (r * 4 + c * 7) & 3;
                        oc2.fillStyle = stoneColors[ci];
                        let rx = Math.max(sx, x), ry = sy;
                        let rw = Math.min(sx + sW - 2, x + w) - rx;
                        if (rw <= 0) continue;
                        oc2.fillRect(rx, ry + 1, rw, sH - 2);
                        if ((r + c) % 3 === 0) {
                            oc2.strokeStyle = 'rgba(0,0,0,0.3)';
                            oc2.lineWidth = 0.8;
                            oc2.beginPath();
                            oc2.moveTo(rx + rw * 0.3, ry + sH * 0.2);
                            oc2.lineTo(rx + rw * 0.6, ry + sH * 0.7);
                            oc2.stroke();
                        }
                        oc2.fillStyle = 'rgba(255,255,255,0.04)';
                        oc2.fillRect(rx, ry + 1, rw, 4);
                        oc2.fillStyle = 'rgba(0,0,0,0.22)';
                        oc2.fillRect(rx, ry + sH - 4, rw, 3);
                    }
                }
                oc2.strokeStyle = '#080c14'; oc2.lineWidth = 1.5;
                oc2.strokeRect(x, y, w, h);
            }

            function drawDepthFace(points, lightness) {
                oc2.beginPath();
                oc2.moveTo(points[0][0], points[0][1]);
                for (let i = 1; i < points.length; i++) oc2.lineTo(points[i][0], points[i][1]);
                oc2.closePath();
                oc2.fillStyle = lightness; oc2.fill();
                oc2.strokeStyle = '#060a12'; oc2.lineWidth = 1.5; oc2.stroke();
            }

            function drawCrystalStatic(cx, cy, size, pulse) {
                let glow = oc2.createRadialGradient(cx, cy, 0, cx, cy, size * 2);
                glow.addColorStop(0, `rgba(0,220,255,${0.4 + pulse * 0.3})`);
                glow.addColorStop(1, 'transparent');
                oc2.fillStyle = glow;
                oc2.beginPath(); oc2.arc(cx, cy, size * 2, 0, Math.PI * 2); oc2.fill();
                oc2.fillStyle = `rgba(100,240,255,${0.8 + pulse * 0.2})`;
                oc2.beginPath();
                oc2.moveTo(cx, cy - size); oc2.lineTo(cx + size * 0.5, cy);
                oc2.lineTo(cx, cy + size * 0.4); oc2.lineTo(cx - size * 0.5, cy);
                oc2.closePath(); oc2.fill();
            }

            drawDepthFace([[0,wallTopY],[depthX,wallTopY-depthY],[wallW+depthX,wallTopY-depthY],[wallW,wallTopY]],'#2c3550');
            drawDepthFace([[wallW,wallTopY],[wallW+depthX,wallTopY-depthY],[wallW+depthX,wallH+wallTopY-depthY],[wallW,wallH+wallTopY]],'#0e1420');
            drawStoneWall(0, wallTopY, wallW, wallH);
            oc2.fillStyle = '#2a3650'; oc2.fillRect(-6, wallTopY-18, wallW+12, 18);
            oc2.fillStyle = '#3a4870'; oc2.fillRect(-4, wallTopY-22, wallW+8, 6);
            oc2.strokeStyle = '#4a5a8a'; oc2.lineWidth = 1;
            oc2.strokeRect(-6, wallTopY-18, wallW+12, 18);
            drawCrystalStatic(wallW*0.5, wallTopY-28, 10, 0.5);

            let rxR = gW - wallW;
            drawDepthFace([[rxR,wallTopY],[rxR+depthX,wallTopY-depthY],[rxR+wallW+depthX,wallTopY-depthY],[rxR+wallW,wallTopY]],'#2c3550');
            drawDepthFace([[rxR+wallW,wallTopY],[rxR+wallW+depthX,wallTopY-depthY],[rxR+wallW+depthX,wallH+wallTopY-depthY],[rxR+wallW,wallH+wallTopY]],'#0e1420');
            drawStoneWall(rxR, wallTopY, wallW, wallH);
            oc2.fillStyle = '#2a3650'; oc2.fillRect(rxR-6, wallTopY-18, wallW+12, 18);
            oc2.fillStyle = '#3a4870'; oc2.fillRect(rxR-4, wallTopY-22, wallW+8, 6);
            oc2.strokeStyle = '#4a5a8a'; oc2.lineWidth = 1;
            oc2.strokeRect(rxR-6, wallTopY-18, wallW+12, 18);
            drawCrystalStatic(rxR+wallW*0.5, wallTopY-28, 10, 0.5);

            let archY = wallTopY, archW = gW-wallW*2, archH = 50;
            drawDepthFace([[wallW,archY-archH],[wallW+depthX,archY-archH-depthY],[rxR+depthX,archY-archH-depthY],[rxR,archY-archH]],'#1e2c44');
            oc2.fillStyle = '#161e30'; oc2.fillRect(wallW, archY-archH, archW, archH);
            oc2.strokeStyle = '#080c18'; oc2.lineWidth = 1.5; oc2.strokeRect(wallW, archY-archH, archW, archH);

            if (!gate.open) {
                let barCount = 5, barSpacing = (gW-wallW*2)/(barCount+1);
                for (let i = 0; i < barCount; i++) {
                    let bx = wallW + barSpacing*(i+1);
                    oc2.fillStyle = 'rgba(0,0,0,0.4)'; oc2.fillRect(bx-4, -5, 12, gH+5);
                    let bGrad = oc2.createLinearGradient(bx-5,0,bx+7,0);
                    bGrad.addColorStop(0,'#1e2430'); bGrad.addColorStop(0.3,'#3a4255');
                    bGrad.addColorStop(0.6,'#4a5268'); bGrad.addColorStop(1,'#14181f');
                    oc2.fillStyle = bGrad; oc2.fillRect(bx-5,-5,12,gH+5);
                    oc2.fillStyle = 'rgba(255,255,255,0.1)'; oc2.fillRect(bx-5,-5,3,gH+5);
                    oc2.fillStyle = '#2c3248';
                    oc2.beginPath(); oc2.moveTo(bx-5,gH); oc2.lineTo(bx+7,gH); oc2.lineTo(bx+1,gH+16); oc2.closePath(); oc2.fill();
                    oc2.beginPath(); oc2.moveTo(bx-5,-5); oc2.lineTo(bx+7,-5); oc2.lineTo(bx+1,-22); oc2.closePath(); oc2.fill();
                    oc2.strokeStyle = '#2e3450'; oc2.lineWidth = 2.5;
                    oc2.strokeRect(bx-7,gH*0.44,16,14);
                }
                let hGrad = oc2.createLinearGradient(wallW,gH*0.5-6,wallW,gH*0.5+14);
                hGrad.addColorStop(0,'#2e3650'); hGrad.addColorStop(0.5,'#485a72'); hGrad.addColorStop(1,'#14181f');
                oc2.fillStyle = hGrad; oc2.fillRect(wallW-6,gH*0.5-7,gW-wallW*2+12,14);
                oc2.strokeStyle = '#080c14'; oc2.lineWidth = 1; oc2.strokeRect(wallW-6,gH*0.5-7,gW-wallW*2+12,14);
            }

            gate._cache[cacheKey] = oc;
        }

        ctx.save();
        ctx.translate(gate.x, gate.y);
        let time = Date.now() * 0.003;
        let cacheCanvas = gate._cache[cacheKey];
        ctx.drawImage(cacheCanvas, 0, -cacheOffY);

        function drawTorch(tx, ty) {
            ctx.fillStyle = '#2a3040'; ctx.fillRect(tx-5, ty, 10, 22);
            ctx.fillStyle = '#3a4256'; ctx.fillRect(tx-8, ty-5, 16, 8);
            let flameT = time + tx*0.1;
            let fGrad = ctx.createRadialGradient(tx, ty-8, 2, tx, ty-14, 22);
            fGrad.addColorStop(0, 'rgba(150,240,255,1)');
            fGrad.addColorStop(0.3,'rgba(0,200,255,0.85)');
            fGrad.addColorStop(0.7,'rgba(0,140,220,0.4)');
            fGrad.addColorStop(1,'transparent');
            ctx.fillStyle = fGrad;
            ctx.beginPath();
            ctx.ellipse(tx+Math.sin(flameT*3)*2, ty-14, 7+Math.sin(flameT*2)*2, 18+Math.sin(flameT)*4, 0, 0, Math.PI*2);
            ctx.fill();
            
            let glowCache = self.getGlowCache('#00c8ff');
            let tRadius = 28;
            ctx.globalAlpha = 0.3;
            ctx.drawImage(glowCache, tx - tRadius, ty - 10 - tRadius, tRadius * 2, tRadius * 2);
            ctx.globalAlpha = 1.0;
        }
        drawTorch(wallW*0.5, wallTopY+wallH*0.55);
        drawTorch((gW-wallW)+wallW*0.5, wallTopY+wallH*0.55);

        function drawRune(rx2, ry2, size, alpha) {
            ctx.save(); ctx.translate(rx2, ry2);
            ctx.beginPath();
            ctx.moveTo(-size*0.5,-size); ctx.lineTo(0,size); ctx.lineTo(size*0.5,-size);
            ctx.moveTo(-size*0.7,0); ctx.lineTo(size*0.7,0);
            ctx.strokeStyle = `rgba(0,210,255,${alpha * 0.3})`;
            ctx.lineWidth = 4.5; ctx.stroke(); 
            ctx.strokeStyle = `rgba(0,210,255,${alpha})`;
            ctx.lineWidth = 1.5; ctx.stroke(); 
            ctx.restore();
        }
        let runaAlpha = 0.5+Math.sin(time*0.8)*0.3;
        drawRune(wallW*0.5, wallTopY+wallH*0.3, 8, runaAlpha);
        drawRune(wallW*0.5, wallTopY+wallH*0.65, 6, runaAlpha*0.8);
        let rxR2 = gW-wallW;
        drawRune(rxR2+wallW*0.5, wallTopY+wallH*0.3, 8, runaAlpha);
        drawRune(rxR2+wallW*0.5, wallTopY+wallH*0.65, 6, runaAlpha*0.8);

        function drawCrystalAnim(cx, cy, size, pulse) {
            let glowCache = self.getGlowCache('#00dcff');
            let tRadius = size * 2.5;
            let oldAlpha = ctx.globalAlpha;
            ctx.globalAlpha = oldAlpha * (0.5 + pulse * 0.3);
            ctx.drawImage(glowCache, cx - tRadius, cy - tRadius, tRadius * 2, tRadius * 2);
            ctx.globalAlpha = oldAlpha;
            
            ctx.fillStyle = `rgba(100,240,255,${0.8+pulse*0.2})`;
            ctx.beginPath();
            ctx.moveTo(cx,cy-size); ctx.lineTo(cx+size*0.5,cy);
            ctx.lineTo(cx,cy+size*0.4); ctx.lineTo(cx-size*0.5,cy);
            ctx.closePath(); ctx.fill();
        }
        drawCrystalAnim(wallW*0.5, wallTopY-28, 10, 0.5+Math.sin(time*1.3)*0.5);
        drawCrystalAnim(rxR2+wallW*0.5, wallTopY-28, 10, 0.5+Math.sin(time*1.3+1.2)*0.5);

        let arcCX = gW*0.5, arcCY = wallTopY-50*0.5;
        ctx.beginPath(); ctx.arc(arcCX, arcCY, 18, 0, Math.PI*2); 
        ctx.strokeStyle = `rgba(0,200,255,${(0.6+Math.sin(time)*0.2) * 0.3})`;
        ctx.lineWidth = 7; ctx.stroke(); 
        ctx.strokeStyle = `rgba(0,200,255,${0.6+Math.sin(time)*0.2})`;
        ctx.lineWidth = 3; ctx.stroke(); 
        
        drawCrystalAnim(arcCX, arcCY, 8, 0.5+Math.sin(time*2)*0.5);
        ctx.strokeStyle = 'rgba(0,180,255,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wallW+8, wallTopY-50+8); ctx.lineTo(arcCX-22, arcCY);
        ctx.moveTo(rxR2-8, wallTopY-50+8); ctx.lineTo(arcCX+22, arcCY);
        ctx.stroke();

        if (!gate.open) {
            let colCount = 6, colSpacing = (gW-wallW*2)/(colCount+1);
            for (let i = 1; i <= colCount; i++) {
                let cx2 = wallW+i*colSpacing;
                let colAlpha = 0.12+Math.sin(time*2+i*0.8)*0.06;
                let cGrad = ctx.createLinearGradient(cx2-4, 0, cx2+4, 0);
                cGrad.addColorStop(0, 'rgba(237,37,78,0)');
                cGrad.addColorStop(0.5, `rgba(237,37,78,${colAlpha})`);
                cGrad.addColorStop(1, 'rgba(237,37,78,0)');
                ctx.fillStyle = cGrad; ctx.fillRect(cx2-4, 0, 8, gH);
            }
            let pulse = 0.18+Math.sin(time)*0.08;
            let energyGrad = ctx.createLinearGradient(wallW, 0, gW-wallW, 0);
            energyGrad.addColorStop(0, `rgba(237,37,78,${pulse*0.3})`);
            energyGrad.addColorStop(0.5, `rgba(237,37,78,${pulse})`);
            energyGrad.addColorStop(1, `rgba(237,37,78,${pulse*0.3})`);
            ctx.fillStyle = energyGrad; ctx.fillRect(wallW, 0, gW-wallW*2, gH);

            let scanY = ((time*70)%(gH+30))-15;
            let scanGrad = ctx.createLinearGradient(0, scanY-20, 0, scanY+20);
            scanGrad.addColorStop(0,'transparent');
            scanGrad.addColorStop(0.5,'rgba(255,80,100,0.5)');
            scanGrad.addColorStop(1,'transparent');
            ctx.fillStyle = scanGrad; ctx.fillRect(wallW, scanY, gW-wallW*2, 40);

            let runePositions = [[gW*0.35,gH*0.25],[gW*0.5,gH*0.5],[gW*0.65,gH*0.75]];
            runePositions.forEach(([rx2,ry2],i) => {
                drawRune(rx2, ry2, 10, 0.3+Math.sin(time*1.5+i*2.1)*0.2);
            });

            let borderAlpha = 0.6+Math.sin(time*1.3)*0.25;
            ctx.beginPath();
            ctx.moveTo(wallW,0); ctx.lineTo(wallW,gH);
            ctx.moveTo(gW-wallW,0); ctx.lineTo(gW-wallW,gH);
            ctx.strokeStyle = `rgba(237,37,78,${borderAlpha * 0.25})`;
            ctx.lineWidth = 12; ctx.stroke(); 
            ctx.strokeStyle = `rgba(237,37,78,${borderAlpha})`;
            ctx.lineWidth = 3; ctx.stroke(); 

            let lx = gW/2, ly = gH/2-12;
            let lockAlpha = 0.65+Math.sin(time*2)*0.2;
            ctx.beginPath(); ctx.arc(lx, ly-12, 14, Math.PI, 0);
            ctx.strokeStyle = `rgba(237,37,78,${lockAlpha * 0.3})`;
            ctx.lineWidth = 8; ctx.stroke(); 
            ctx.strokeStyle = `rgba(237,37,78,${lockAlpha})`;
            ctx.lineWidth = 3; ctx.stroke(); 
            
            ctx.fillStyle = `rgba(237,37,78,${lockAlpha * 0.3})`;
            ctx.fillRect(lx-19, ly-7, 38, 32); 
            ctx.fillStyle = `rgba(237,37,78,${lockAlpha})`;
            ctx.fillRect(lx-16, ly-4, 32, 26);
            ctx.fillStyle = 'rgba(10,14,28,0.9)';
            ctx.fillRect(lx-4, ly+5, 8, 10);

        } else {
            let openGrad = ctx.createLinearGradient(wallW,0,gW-wallW,0);
            openGrad.addColorStop(0,'rgba(0,220,255,0.04)');
            openGrad.addColorStop(0.5,`rgba(0,220,255,${0.10+Math.sin(time*2)*0.04})`);
            openGrad.addColorStop(1,'rgba(0,220,255,0.04)');
            ctx.fillStyle = openGrad; ctx.fillRect(wallW,0,gW-wallW*2,gH);

            let openBorderAlpha = 0.45+Math.sin(time*2)*0.2;
            ctx.beginPath();
            ctx.moveTo(wallW,0); ctx.lineTo(wallW,gH);
            ctx.moveTo(gW-wallW,0); ctx.lineTo(gW-wallW,gH);
            ctx.strokeStyle = `rgba(0,220,255,${openBorderAlpha * 0.25})`;
            ctx.lineWidth = 12; ctx.stroke(); 
            ctx.strokeStyle = `rgba(0,220,255,${openBorderAlpha})`;
            ctx.lineWidth = 2.5; ctx.stroke(); 

            for (let i = 0; i < 5; i++) {
                let px = wallW+(gW-wallW*2)*((Math.sin(time*0.7+i*1.3)*0.5+0.5));
                let py = gH*((time*0.4+i*0.2)%1);
                ctx.fillStyle = `rgba(0,220,255,${0.3+Math.sin(time+i)*0.2})`;
                ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI*2); ctx.fill();
            }
        }

        ctx.restore();
    }

    drawKey(ctx, key) {
        if (key.collected) return;
        ctx.save();
        let floatY = Math.sin(Date.now() * 0.003) * 15;
        ctx.translate(key.x, key.y + floatY);

        ctx.fillStyle = '#FFD700'; 
        
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI*2); ctx.fill();

        ctx.fillStyle = '#FFD700';
        ctx.fillRect(10, -5, 40, 10); 
        ctx.fillRect(35, 5, 8, 15); 
        ctx.fillRect(20, 5, 8, 10); 

        let glowCache = this.getGlowCache('#FFD700');
        let tRadius = 60;
        ctx.globalAlpha = 0.5;
        ctx.drawImage(glowCache, -tRadius, -tRadius, tRadius * 2, tRadius * 2);

        ctx.restore();
    }
    
    drawAntenna(ctx, x, y, isActive) { 
        ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#1a1f2b'; ctx.fillRect(-30, -20, 60, 20); ctx.fillStyle = '#2c3545'; ctx.fillRect(-15, -150, 30, 130); ctx.fillStyle = Config.colors.primary; ctx.fillRect(-5, -130, 10, 20); ctx.fillRect(-5, -90, 10, 20); ctx.fillStyle = '#1a1f2b'; ctx.beginPath(); ctx.arc(0, -160, 30, Math.PI, 0); ctx.fill(); 
        ctx.fillStyle = isActive ? Config.colors.primary : Config.colors.danger; ctx.beginPath(); ctx.arc(0, -160, 12, 0, Math.PI*2); ctx.fill(); 
        
        let colorStr = isActive ? '#66FCF1' : '#ED254E';
        let glowCache = this.getGlowCache(colorStr);
        let tRadius = 45;
        ctx.globalAlpha = 0.4;
        ctx.drawImage(glowCache, -tRadius, -160 - tRadius, tRadius * 2, tRadius * 2);
        ctx.globalAlpha = 1.0;
        
        if (isActive) { let flicker = 0.3 + Math.random() * 0.4; let gradient = ctx.createLinearGradient(-10, -160, 10, -160); gradient.addColorStop(0, 'transparent'); gradient.addColorStop(0.5, `rgba(102, 252, 241, ${flicker})`); gradient.addColorStop(1, 'transparent'); ctx.fillStyle = gradient; ctx.fillRect(-10, -160 - 2000, 20, 2000); ctx.fillStyle = `rgba(255, 255, 255, ${flicker + 0.2})`; ctx.fillRect(-2, -160 - 2000, 4, 2000); } ctx.restore(); 
    }
    
    drawFirepit(ctx, x, y) { 
        ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#444'; for(let i=0; i<8; i++) { let angle = (i/8) * Math.PI * 2; ctx.beginPath(); ctx.ellipse(Math.cos(angle)*30, Math.sin(angle)*10, 8, 6, 0, 0, Math.PI*2); ctx.fill(); } ctx.fillStyle = '#3E2723'; ctx.rotate(0.2); ctx.fillRect(-25, -5, 50, 10); ctx.rotate(-0.4); ctx.fillRect(-25, -5, 50, 10); ctx.rotate(0.2); let time = Date.now() * 0.005; 
        ctx.fillStyle = '#FF4500'; ctx.beginPath(); ctx.moveTo(-25, 0); for(let i=-25; i<=25; i+=5) { ctx.lineTo(i, -(40 + Math.sin(time + i*0.2) * 15)); } ctx.lineTo(25, 0); ctx.fill(); 
        ctx.fillStyle = '#FFD700'; ctx.beginPath(); ctx.moveTo(-15, 0); for(let i=-15; i<=15; i+=5) { ctx.lineTo(i, -(25 + Math.sin(time*1.2 + i*0.3) * 10)); } ctx.lineTo(15, 0); ctx.fill(); 
        
        let glowCache = this.getGlowCache('#FF4500');
        let tRadius = 80;
        ctx.globalAlpha = 0.4;
        ctx.drawImage(glowCache, -tRadius, -20 - tRadius, tRadius * 2, tRadius * 2);
        ctx.restore(); 
    }
    
    drawSpaceship(ctx) { 
        ctx.save(); ctx.translate(Config.world.width - 1200, 700 - 50 + Math.sin(Date.now()*0.002)*10); 
        ctx.fillStyle = '#0a0f18'; ctx.strokeStyle = Config.colors.primary; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(150, 0); ctx.lineTo(50, -100); ctx.lineTo(-200, -80); ctx.lineTo(-250, 0); ctx.lineTo(-200, 50); ctx.lineTo(100, 50); ctx.closePath(); ctx.fill(); ctx.stroke(); 
        ctx.fillStyle = Config.colors.primary; ctx.beginPath(); ctx.moveTo(100, -10); ctx.lineTo(30, -70); ctx.lineTo(0, -70); ctx.lineTo(50, -10); ctx.fill(); 
        ctx.fillStyle = Config.colors.danger; ctx.beginPath(); ctx.arc(-220, -15, 20 + Math.random()*5, 0, Math.PI*2); ctx.fill(); 
        
        let glowCache = this.getGlowCache('#ED254E');
        let tRadius = 60;
        ctx.globalAlpha = 0.5;
        ctx.drawImage(glowCache, -220 - tRadius, -15 - tRadius, tRadius * 2, tRadius * 2);
        ctx.restore(); 
    }
    // =====================================================================
    // MEGA RUÍNAS ALIENÍGENAS — CASTELO GIGANTE EM RUÍNAS
    // Posição do baú: x=48500, y=3700 (chão da caverna)
    // Estruturas DOMINANTES que ocupam quase toda a tela verticalmente
    // Apenas visual, sem colisão, sem interferir em sistemas existentes
    // =====================================================================

    drawAlienRuins(ctx, cameraX) {
        let screenW = typeof Engine !== 'undefined' ? Engine.canvas.width : 1920;

        // Centro das ruínas: ao redor do baú em x=48500, chão y=3700
        const RUIN_CX = 48500;
        const FLOOR_Y = 3700;

        // Culling ampliado para estruturas gigantes
        if (RUIN_CX + 3500 < cameraX || RUIN_CX - 2000 > cameraX + screenW) return;

        ctx.save();

        let time = Date.now() * 0.0015;

        // === CAMADA 1: MURALHA TRASEIRA DE FUNDO (mais escura, mais atrás) ===
        this._drawBrokenCastleWall(ctx, RUIN_CX + 200, FLOOR_Y, time);

        // === CAMADA 2: TORRE PRINCIPAL ESQUERDA (gigante) ===
        this._drawMegaTower(ctx, RUIN_CX - 180, FLOOR_Y, 580, 110, time, 0);

        // === CAMADA 3: ARCO CENTRAL ENORME sobre o baú ===
        this._drawAlienArchLarge(ctx, RUIN_CX, FLOOR_Y, time, false);

        // === CAMADA 4: TORRE DIREITA (grande, parcialmente destruída) ===
        this._drawMegaTower(ctx, RUIN_CX + 580, FLOOR_Y, 460, 90, time, 1.2);

        // === CAMADA 5: PILARES GROSSOS flanqueando o arco central ===
        this._drawHugePillar(ctx, RUIN_CX - 260, FLOOR_Y, 340, 55, time, 0.0);
        this._drawHugePillar(ctx, RUIN_CX + 260, FLOOR_Y, 310, 50, time, 0.8);

        // === CAMADA 6: RUÍNAS EXTENSAS PARA A DIREITA ===
        this._drawHugePillar(ctx, RUIN_CX + 780,  FLOOR_Y, 280, 60, time, 1.5);
        this._drawHugePillar(ctx, RUIN_CX + 1050, FLOOR_Y, 200, 48, time, 2.3);
        this._drawHugePillar(ctx, RUIN_CX + 1280, FLOOR_Y, 240, 42, time, 0.4);
        this._drawHugePillar(ctx, RUIN_CX + 1500, FLOOR_Y, 170, 50, time, 1.8);

        // === CAMADA 7: ARCOS QUEBRADOS SECUNDÁRIOS (grandes) ===
        this._drawAlienArchLarge(ctx, RUIN_CX + 900,  FLOOR_Y, time, true);
        this._drawAlienArchLarge(ctx, RUIN_CX - 650,  FLOOR_Y, time, true);

        // === CAMADA 8: MUROS HORIZONTAIS CAÍDOS ===
        this._drawFallenWallSection(ctx, RUIN_CX + 350,  FLOOR_Y, 320, time, 0.2);
        this._drawFallenWallSection(ctx, RUIN_CX + 1100, FLOOR_Y, 260, time, 1.1);
        this._drawFallenWallSection(ctx, RUIN_CX - 500,  FLOOR_Y, 200, time, 0.7);

        // === CAMADA 9: BASE / PEDESTAL onde o baú fica ===
        this._drawMegaRuinBase(ctx, RUIN_CX, FLOOR_Y, time);

        // === CAMADA 10: BLOCOS GIGANTES CAÍDOS ===
        this._drawMegaDebris(ctx, RUIN_CX, FLOOR_Y, time);

        // === CAMADA 11: LINHAS TECNOLÓGICAS ===
        this._drawTechLines(ctx, RUIN_CX, FLOOR_Y, time);

        ctx.restore();
    }

    // MURALHA DE FUNDO — parede enorme e larga que serve de backdrop
    _drawBrokenCastleWall(ctx, cx, floorY, time) {
        let masterAlpha = ctx.globalAlpha;
        // Parede traseira principal — quase tela inteira de altura
        let wallH  = 520;
        let wallW  = 2200;
        let wallX  = cx - 500;
        let wallY  = floorY - wallH;

        // Corpo principal da muralha
        ctx.fillStyle = '#0d1422';
        ctx.fillRect(wallX, wallY, wallW, wallH);

        // Textura de blocos de pedra grandes na parede
        ctx.strokeStyle = '#080e1c';
        ctx.lineWidth = 2;
        let bH = 60, bW = 120;
        for (let row = 0; row * bH < wallH; row++) {
            let offsetX = (row % 2 === 0) ? 0 : bW / 2;
            for (let col = -1; col * bW < wallW + bW; col++) {
                let bx = wallX + col * bW + offsetX;
                let by = wallY + row * bH;
                ctx.strokeRect(bx, by, bW, bH);
            }
        }

        // Ameias no topo da muralha (pixel art)
        let merlonW = 60, merlonH = 80, gap = 50;
        ctx.fillStyle = '#0d1422';
        for (let mx = wallX; mx < wallX + wallW; mx += merlonW + gap) {
            // Algumas ameias quebradas (aleatório baseado em posição)
            let isDestroyed = Math.sin(mx * 0.013) > 0.3;
            let mH = isDestroyed ? merlonH * (0.4 + Math.abs(Math.sin(mx * 0.05)) * 0.5) : merlonH;
            ctx.fillStyle = '#0f1826';
            ctx.fillRect(mx, wallY - mH, merlonW, mH);
            ctx.strokeStyle = '#070c18';
            ctx.lineWidth = 2;
            ctx.strokeRect(mx, wallY - mH, merlonW, mH);
        }

        // Rachaduras na muralha (diagonais pixel art)
        ctx.strokeStyle = '#060c16';
        ctx.lineWidth = 3;
        const cracks = [
            [cx - 300, wallY + 50,  cx - 260, wallY + 120, cx - 280, wallY + 200],
            [cx + 100,  wallY + 80,  cx + 130, wallY + 180, cx + 110, wallY + 300],
            [cx + 500,  wallY + 30,  cx + 480, wallY + 120, cx + 510, wallY + 220],
            [cx + 900,  wallY + 60,  cx + 870, wallY + 150, cx + 900, wallY + 280],
        ];
        cracks.forEach(([x1,y1,x2,y2,x3,y3]) => {
            ctx.beginPath();
            ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3);
            ctx.stroke();
        });

        // Brilho roxo nas frestas da muralha
        let gA = 0.08 + Math.sin(time * 0.6) * 0.04;
        ctx.globalAlpha = masterAlpha * gA;
        ctx.fillStyle = '#9b2dfc';
        for (let fx = wallX + 80; fx < wallX + wallW; fx += 200) {
            ctx.fillRect(fx, wallY + 20, 4, 80);
        }
        ctx.globalAlpha = masterAlpha;

        // Borda superior escura
        ctx.fillStyle = '#06090f';
        ctx.fillRect(wallX, wallY - 8, wallW, 8);
    }

    // TORRE MEGA — estrutura vertical gigante, dominante na tela
    _drawMegaTower(ctx, x, floorY, height, width, time, seed) {
        let masterAlpha = ctx.globalAlpha;
        let hw = width / 2;

        // Sombra projetada
        ctx.globalAlpha = masterAlpha * 0.18;
        ctx.fillStyle = '#000000';
        ctx.fillRect(x - hw + 20, floorY - height, width + 30, height);
        ctx.globalAlpha = masterAlpha;

        // BASE LARGA da torre (fundação)
        ctx.fillStyle = '#111824';
        ctx.fillRect(x - hw - 30, floorY - 40, width + 60, 40);
        ctx.fillStyle = '#0e1520';
        ctx.fillRect(x - hw - 18, floorY - 70, width + 36, 30);
        ctx.strokeStyle = '#060c18'; ctx.lineWidth = 2;
        ctx.strokeRect(x - hw - 30, floorY - 40, width + 60, 40);

        // CORPO PRINCIPAL da torre
        ctx.fillStyle = '#121a28';
        ctx.fillRect(x - hw, floorY - height, width, height - 40);

        // Textura de blocos grandes na torre
        ctx.strokeStyle = '#0a1020';
        ctx.lineWidth = 2;
        let bH = 50;
        for (let by = floorY - 40 - bH; by > floorY - height; by -= bH) {
            ctx.strokeRect(x - hw, by, width, bH);
            // Divisão vertical no meio do bloco
            ctx.beginPath();
            ctx.moveTo(x - hw + width * 0.5, by);
            ctx.lineTo(x - hw + width * 0.5, by + bH);
            ctx.stroke();
        }

        // TOPO QUEBRADO E IRREGULAR
        let topY  = floorY - height;
        let tBreaks = [
            {ox: 0,           oy: 0},
            {ox: width * 0.2, oy: -30},
            {ox: width * 0.35,oy: -10},
            {ox: width * 0.5, oy: -50},
            {ox: width * 0.65,oy: -20},
            {ox: width * 0.8, oy: -40},
            {ox: width,       oy: -15},
        ];
        ctx.fillStyle = '#121a28';
        ctx.beginPath();
        ctx.moveTo(x - hw, floorY - 40);
        ctx.lineTo(x - hw, topY + 20);
        tBreaks.forEach(b => ctx.lineTo(x - hw + b.ox, topY + b.oy));
        ctx.lineTo(x - hw + width, floorY - 40);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#080d1a'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - hw, topY + 20);
        tBreaks.forEach(b => ctx.lineTo(x - hw + b.ox, topY + b.oy));
        ctx.stroke();

        // JANELAS / ABERTURAS alienígenas na torre
        let winColor  = '#070b14';
        let winGlow   = `rgba(155, 45, 252, ${0.3 + Math.sin(time * 0.8 + seed) * 0.15})`;
        let winPositions = [
            {ox: width * 0.25, oy: height * 0.35},
            {ox: width * 0.65, oy: height * 0.35},
            {ox: width * 0.45, oy: height * 0.6},
        ];
        winPositions.forEach(wp => {
            let wx = x - hw + wp.ox - 15;
            let wy = topY + wp.oy;
            // Janela em forma de arco pixel-art
            ctx.fillStyle = winColor;
            ctx.fillRect(wx, wy, 30, 40);
            ctx.fillRect(wx + 4, wy - 12, 22, 16);
            ctx.fillRect(wx + 8, wy - 20, 14, 12);
            // Brilho interno
            ctx.fillStyle = winGlow;
            ctx.globalAlpha = masterAlpha * (0.4 + Math.sin(time * 1.2 + wp.ox) * 0.25);
            ctx.fillRect(wx + 2, wy + 2, 26, 36);
            ctx.globalAlpha = masterAlpha;
        });

        // RACHADURA principal diagonal
        ctx.strokeStyle = '#070b14';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x - hw + width * 0.6, topY + 40);
        ctx.lineTo(x - hw + width * 0.45, topY + 120);
        ctx.lineTo(x - hw + width * 0.55, topY + 200);
        ctx.lineTo(x - hw + width * 0.4,  topY + 320);
        ctx.stroke();

        // LINHAS de ENERGIA nas arestas da torre (sci-fi alienígena)
        let eA = 0.25 + Math.sin(time * 1.0 + seed) * 0.12;
        ctx.globalAlpha = masterAlpha * eA;
        ctx.strokeStyle = '#66FCF1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - hw + 4, floorY - 42);
        ctx.lineTo(x - hw + 4, topY + 60);
        ctx.stroke();
        ctx.strokeStyle = '#9b2dfc';
        ctx.beginPath();
        ctx.moveTo(x + hw - 4, floorY - 42);
        ctx.lineTo(x + hw - 4, topY + 80);
        ctx.stroke();
        ctx.globalAlpha = masterAlpha;

        // Cristal GRANDE no topo da torre
        let cpulse = 0.6 + Math.sin(time * 1.1 + seed * 2.1) * 0.4;
        ctx.globalAlpha = masterAlpha * cpulse;
        ctx.fillStyle = '#9b2dfc';
        let cx2 = x, cy2 = topY - 10;
        ctx.beginPath();
        ctx.moveTo(cx2,       cy2 - 40);
        ctx.lineTo(cx2 + 18,  cy2 - 14);
        ctx.lineTo(cx2 + 12,  cy2 + 8);
        ctx.lineTo(cx2 - 12,  cy2 + 8);
        ctx.lineTo(cx2 - 18,  cy2 - 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(200, 160, 255, 0.7)';
        ctx.beginPath();
        ctx.moveTo(cx2,      cy2 - 36);
        ctx.lineTo(cx2 + 8,  cy2 - 14);
        ctx.lineTo(cx2,      cy2 - 6);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = masterAlpha;
    }

    // PILAR GROSSO — coluna larga, tem peso visual real
    _drawHugePillar(ctx, x, floorY, height, width, time, seed) {
        let masterAlpha = ctx.globalAlpha;
        let hw = width / 2;

        // BASE DO PILAR (mais larga que o corpo)
        ctx.fillStyle = '#111824';
        ctx.fillRect(x - hw - 20, floorY - 28, width + 40, 28);
        ctx.fillStyle = '#0d141f';
        ctx.fillRect(x - hw - 10, floorY - 44, width + 20, 16);
        ctx.strokeStyle = '#060b16'; ctx.lineWidth = 2;
        ctx.strokeRect(x - hw - 20, floorY - 28, width + 40, 28);

        // CORPO do pilar
        ctx.fillStyle = '#131c2c';
        ctx.fillRect(x - hw, floorY - height, width, height - 28);

        // Textura de blocos grandes
        ctx.strokeStyle = '#0a111e';
        ctx.lineWidth = 2;
        let blkH = 45;
        for (let by = floorY - 28 - blkH; by > floorY - height; by -= blkH) {
            ctx.strokeRect(x - hw, by, width, blkH);
            // Meio do bloco
            if (width > 40) {
                ctx.beginPath();
                ctx.moveTo(x - hw + width / 2, by);
                ctx.lineTo(x - hw + width / 2, by + blkH);
                ctx.stroke();
            }
        }

        // TOPO QUEBRADO
        let topY = floorY - height;
        let tSeeds = [0, -15, -5, -25, -8, -18];
        ctx.fillStyle = '#131c2c';
        ctx.beginPath();
        ctx.moveTo(x - hw, floorY - 28);
        ctx.lineTo(x - hw, topY + 12);
        let segs = tSeeds.length;
        for (let s = 0; s <= segs; s++) {
            let bx = x - hw + (width * s / segs);
            let by = topY + (tSeeds[Math.min(s, segs-1)] || 0);
            ctx.lineTo(bx, by);
        }
        ctx.lineTo(x + hw, floorY - 28);
        ctx.closePath();
        ctx.fill();

        // Bordas
        ctx.strokeStyle = '#080d1a'; ctx.lineWidth = 2;
        ctx.strokeRect(x - hw, floorY - height, width, height - 28);

        // RACHADURAS
        ctx.strokeStyle = '#07101a'; ctx.lineWidth = 3;
        ctx.beginPath();
        let csy = floorY - height * 0.55;
        ctx.moveTo(x + 3,  csy);
        ctx.lineTo(x - 6,  csy + 25);
        ctx.lineTo(x + 2,  csy + 48);
        ctx.lineTo(x - 8,  csy + 72);
        ctx.stroke();

        // Brilho lateral
        let bA = 0.2 + Math.sin(time * 0.9 + seed) * 0.1;
        ctx.globalAlpha = masterAlpha * bA;
        ctx.strokeStyle = '#66FCF1'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - hw + 6, floorY - 30);
        ctx.lineTo(x - hw + 6, topY + 20);
        ctx.stroke();
        ctx.globalAlpha = masterAlpha;

        // Cristal no topo (se alto o suficiente)
        if (height > 180) {
            let cp = 0.5 + Math.sin(time * 1.3 + seed * 1.7) * 0.4;
            ctx.globalAlpha = masterAlpha * cp;
            ctx.fillStyle = '#9b2dfc';
            ctx.beginPath();
            ctx.moveTo(x,       topY - 22);
            ctx.lineTo(x + 10,  topY - 10);
            ctx.lineTo(x + 6,   topY + 4);
            ctx.lineTo(x - 6,   topY + 4);
            ctx.lineTo(x - 10,  topY - 10);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(200,155,255,0.6)';
            ctx.fillRect(x - 3, topY - 20, 4, 10);
            ctx.globalAlpha = masterAlpha;
        }
    }

    // ARCO GRANDE — arco alienígena dominante na cena
    _drawAlienArchLarge(ctx, cx, floorY, time, isBroken = false) {
        let masterAlpha = ctx.globalAlpha;
        // Arco GRANDE: quase 400px de largura, 360px de altura
        let archW = isBroken ? 300 : 380;
        let archH = isBroken ? 280 : 360;
        let pW    = isBroken ? 55  : 70;  // pilares bem largos
        let gy    = floorY;

        let leftX  = cx - archW / 2;
        let rightX = cx + archW / 2 - pW;

        let pillarDark = '#0f1825';
        let pillarMid  = '#192338';
        let pillarLight= '#1e2c46';

        // === PILAR ESQUERDO ===
        // Base do pilar
        ctx.fillStyle = '#111824';
        ctx.fillRect(leftX - 16, gy - 32, pW + 32, 32);
        ctx.strokeStyle = '#070c18'; ctx.lineWidth = 2;
        ctx.strokeRect(leftX - 16, gy - 32, pW + 32, 32);

        // Corpo do pilar
        ctx.fillStyle = pillarMid;
        ctx.fillRect(leftX, gy - archH, pW, archH - 32);
        // Blocos de pedra no pilar
        ctx.strokeStyle = pillarDark; ctx.lineWidth = 2;
        for (let by = gy - 32 - 48; by > gy - archH; by -= 48) {
            ctx.strokeRect(leftX, by, pW, 48);
        }
        // Borda externa do pilar
        ctx.strokeStyle = '#060c18'; ctx.lineWidth = 2;
        ctx.strokeRect(leftX, gy - archH, pW, archH - 32);
        // Detalhe vertical brilhante
        ctx.fillStyle = pillarLight;
        ctx.fillRect(leftX + 8, gy - archH + 10, 10, archH - 60);
        ctx.fillRect(leftX + pW - 18, gy - archH + 10, 10, archH - 60);

        // === PILAR DIREITO ===
        ctx.fillStyle = '#111824';
        ctx.fillRect(rightX - 16, gy - 32, pW + 32, 32);
        ctx.strokeStyle = '#070c18'; ctx.lineWidth = 2;
        ctx.strokeRect(rightX - 16, gy - 32, pW + 32, 32);

        ctx.fillStyle = pillarMid;
        ctx.fillRect(rightX, gy - archH, pW, archH - 32);
        ctx.strokeStyle = pillarDark; ctx.lineWidth = 2;
        for (let by = gy - 32 - 48; by > gy - archH; by -= 48) {
            ctx.strokeRect(rightX, by, pW, 48);
        }
        ctx.strokeStyle = '#060c18'; ctx.lineWidth = 2;
        ctx.strokeRect(rightX, gy - archH, pW, archH - 32);
        ctx.fillStyle = pillarLight;
        ctx.fillRect(rightX + 8, gy - archH + 10, 10, archH - 60);
        ctx.fillRect(rightX + pW - 18, gy - archH + 10, 10, archH - 60);

        // === ARQUITRAVE (viga horizontal do topo) ===
        let archTopY = gy - archH;
        ctx.fillStyle = pillarMid;
        ctx.fillRect(leftX, archTopY - 36, archW, 36);
        ctx.fillStyle = pillarDark;
        ctx.fillRect(leftX, archTopY - 40, archW, 8);
        ctx.fillRect(leftX, archTopY - 8, archW, 8);
        ctx.strokeStyle = '#060c18'; ctx.lineWidth = 2;
        ctx.strokeRect(leftX, archTopY - 36, archW, 36);
        // Blocos na arquitrave
        let bw2 = archW / 5;
        for (let s = 0; s < 5; s++) {
            ctx.strokeStyle = pillarDark; ctx.lineWidth = 1.5;
            ctx.strokeRect(leftX + s * bw2, archTopY - 36, bw2, 36);
        }

        // === CURVATURA DO ARCO (pixel art escalonado ampliado) ===
        let archInnerW = archW - pW * 2;
        let steps = 9;
        let stepW = archInnerW / steps;
        for (let s = 0; s < steps; s++) {
            let bx    = leftX + pW + s * stepW;
            let curve = Math.sin((s / (steps - 1)) * Math.PI) * (archH * 0.32);
            let bh    = 32 + (curve | 0);
            ctx.fillStyle = (s % 2 === 0) ? pillarMid : pillarDark;
            ctx.fillRect(bx | 0, archTopY - bh, stepW | 0, bh);
            ctx.strokeStyle = '#06091a'; ctx.lineWidth = 1.5;
            ctx.strokeRect(bx | 0, archTopY - bh, stepW | 0, bh);
        }

        // === ARCO QUEBRADO: remove seção e adiciona blocos caídos ===
        if (isBroken) {
            ctx.clearRect(leftX + archW * 0.5, archTopY - 80, archW * 0.35, 90);
            // Blocos grandes caídos
            ctx.fillStyle = pillarMid;
            ctx.fillRect(cx + archW * 0.1, gy - 50, 80, 50);
            ctx.fillRect(cx + archW * 0.22, gy - 32, 55, 32);
            ctx.strokeStyle = '#060c18'; ctx.lineWidth = 1.5;
            ctx.strokeRect(cx + archW * 0.1, gy - 50, 80, 50);
            ctx.strokeRect(cx + archW * 0.22, gy - 32, 55, 32);
        }

        // === RUNA / SÍMBOLO ALIENÍGENA no centro do arco ===
        if (!isBroken) {
            let runeA = 0.5 + Math.sin(time * 0.9) * 0.25;
            ctx.globalAlpha = masterAlpha * runeA;
            ctx.strokeStyle = '#66FCF1'; ctx.lineWidth = 2;
            let rx = cx, ry = archTopY + 30;
            // Círculo externo
            ctx.beginPath();
            ctx.arc(rx, ry, 24, 0, Math.PI * 2);
            ctx.stroke();
            // Triângulo interno
            ctx.beginPath();
            ctx.moveTo(rx,      ry - 18);
            ctx.lineTo(rx + 16, ry + 10);
            ctx.lineTo(rx - 16, ry + 10);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(rx, ry - 10);
            ctx.lineTo(rx, ry + 10);
            ctx.stroke();
            ctx.globalAlpha = masterAlpha;
        }

        // === BRILHO NAS BORDAS DO ARCO ===
        let glowA = 0.45 + Math.sin(time * 1.1 + (isBroken ? 2.5 : 0)) * 0.2;
        ctx.globalAlpha = masterAlpha * glowA * 0.7;
        ctx.strokeStyle = isBroken ? '#9b2dfc' : '#66FCF1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(leftX,  archTopY - 36);
        ctx.lineTo(cx - 20, archTopY - 36);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(rightX + pW, archTopY - 36);
        ctx.lineTo(cx + 20,     archTopY - 36);
        ctx.stroke();
        ctx.globalAlpha = masterAlpha;

        // === CRISTAL GRANDE no topo do arco principal ===
        if (!isBroken) {
            let cp = 0.7 + Math.sin(time * 1.0) * 0.3;
            ctx.globalAlpha = masterAlpha * cp;
            ctx.fillStyle = '#66FCF1';
            let cxA = cx, cyA = archTopY - 40;
            ctx.beginPath();
            ctx.moveTo(cxA,       cyA - 36);
            ctx.lineTo(cxA + 14,  cyA - 16);
            ctx.lineTo(cxA + 9,   cyA + 4);
            ctx.lineTo(cxA - 9,   cyA + 4);
            ctx.lineTo(cxA - 14,  cyA - 16);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(200, 255, 252, 0.8)';
            ctx.fillRect(cxA - 3, cyA - 34, 5, 16);
            ctx.globalAlpha = masterAlpha;
        }
    }

    // SEÇÃO DE MURO CAÍDO — parede horizontal tombada no chão
    _drawFallenWallSection(ctx, x, floorY, length, time, seed) {
        let masterAlpha = ctx.globalAlpha;
        let wallH = 55 + Math.sin(seed * 3.1) * 15;

        // Corpo do muro caído (em ângulo leve)
        ctx.fillStyle = '#111824';
        ctx.beginPath();
        ctx.moveTo(x,          floorY);
        ctx.lineTo(x + length, floorY - 18);
        ctx.lineTo(x + length, floorY - 18 - wallH);
        ctx.lineTo(x,          floorY - wallH + 10);
        ctx.closePath();
        ctx.fill();

        // Textura de blocos no muro
        ctx.strokeStyle = '#080e1c'; ctx.lineWidth = 2;
        let blockW = 70;
        for (let bx = x; bx < x + length; bx += blockW) {
            ctx.beginPath();
            ctx.moveTo(bx, floorY - 5);
            ctx.lineTo(bx, floorY - wallH + 12);
            ctx.stroke();
        }
        ctx.strokeStyle = '#09101e'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, floorY - wallH * 0.5);
        ctx.lineTo(x + length, floorY - 18 - wallH * 0.5);
        ctx.stroke();

        // Bordas
        ctx.strokeStyle = '#060c18'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, floorY);
        ctx.lineTo(x + length, floorY - 18);
        ctx.lineTo(x + length, floorY - 18 - wallH);
        ctx.lineTo(x, floorY - wallH + 10);
        ctx.closePath();
        ctx.stroke();

        // Brilho no topo do muro
        let gA = 0.15 + Math.sin(time * 0.8 + seed * 2) * 0.07;
        ctx.globalAlpha = masterAlpha * gA;
        ctx.strokeStyle = '#9b2dfc'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, floorY - wallH + 10);
        ctx.lineTo(x + length, floorY - 18 - wallH);
        ctx.stroke();
        ctx.globalAlpha = masterAlpha;
    }

    // BASE MEGA do pedestal onde o baú fica
    _drawMegaRuinBase(ctx, cx, floorY, time) {
        // Degrau 1 — base grande
        ctx.fillStyle = '#141c2e';
        ctx.fillRect(cx - 260, floorY - 18, 520, 18);
        ctx.strokeStyle = '#080e1c'; ctx.lineWidth = 2;
        ctx.strokeRect(cx - 260, floorY - 18, 520, 18);

        // Degrau 2
        ctx.fillStyle = '#18223c';
        ctx.fillRect(cx - 180, floorY - 38, 360, 20);
        ctx.strokeStyle = '#070d1c'; ctx.lineWidth = 2;
        ctx.strokeRect(cx - 180, floorY - 38, 360, 20);

        // Degrau 3 — topo onde o baú fica
        ctx.fillStyle = '#1d2a48';
        ctx.fillRect(cx - 110, floorY - 56, 220, 18);
        ctx.strokeStyle = '#070d1c'; ctx.lineWidth = 2;
        ctx.strokeRect(cx - 110, floorY - 56, 220, 18);

        // Borda brilhante no topo
        ctx.strokeStyle = `rgba(102, 252, 241, ${0.5 + Math.sin(time) * 0.2})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 110, floorY - 56);
        ctx.lineTo(cx + 110, floorY - 56);
        ctx.stroke();

        // Ornamentos nos cantos
        [-110, 90].forEach((ox, i) => {
            ctx.fillStyle = '#1e2e4a';
            ctx.fillRect(cx + ox, floorY - 72, 20, 16);
            ctx.strokeStyle = `rgba(155, 45, 252, ${0.55 + Math.sin(time + i) * 0.22})`;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(cx + ox, floorY - 72, 20, 16);
            // Cristal no ornamento
            ctx.fillStyle = `rgba(102, 252, 241, ${0.65 + Math.sin(time * 1.3 + i * 1.5) * 0.3})`;
            ctx.fillRect(cx + ox + 7, floorY - 84, 6, 12);
            ctx.fillRect(cx + ox + 9, floorY - 92, 2, 8);
        });

        // Símbolo hexagonal no centro
        let glowA = 0.35 + Math.sin(time * 0.8) * 0.15;
        ctx.strokeStyle = `rgba(102, 252, 241, ${glowA})`;
        ctx.lineWidth = 1.5;
        let hx = cx, hy = floorY - 28, hr = 18;
        ctx.beginPath();
        ctx.moveTo(hx - hr, hy);
        ctx.lineTo(hx - hr / 2, hy - 9);
        ctx.lineTo(hx + hr / 2, hy - 9);
        ctx.lineTo(hx + hr,     hy);
        ctx.lineTo(hx + hr / 2, hy + 6);
        ctx.lineTo(hx - hr / 2, hy + 6);
        ctx.closePath();
        ctx.stroke();
    }

    // BLOCOS GIGANTES CAÍDOS — destroços com peso visual real
    _drawMegaDebris(ctx, cx, floorY, time) {
        // Blocos grandes variados (offsetX, w, h, rotIndex, colorIndex)
        const pieces = [
            // Blocos médios à esquerda
            [-340, 80, 40, 0, 0], [-260, 55, 28, 1, 1], [-190, 65, 35, 0, 0],
            // Blocos próximos ao baú
            [-160, 45, 22, 0, 1], [ 130, 60, 30, 1, 0], [ 200, 48, 25, 0, 1],
            // Blocos grandes à direita
            [ 300, 90, 45, 0, 0], [ 400, 70, 36, 1, 1], [ 490, 55, 28, 0, 0],
            [ 580, 80, 42, 1, 0], [ 680, 65, 33, 0, 1], [ 780, 50, 26, 1, 0],
            [ 880, 75, 38, 0, 1], [ 990, 60, 30, 1, 0], [1100, 85, 44, 0, 1],
            // Pedaços menores (detalhes)
            [-420, 30, 16, 0, 1], [-480, 22, 12, 1, 0], [ 250, 28, 14, 0, 1],
            [ 450, 24, 12, 1, 0], [ 730, 32, 16, 0, 1], [1050, 26, 13, 1, 0],
        ];
        const colors = ['#131c2a', '#1a2640'];

        pieces.forEach(([ox, w, h, rot, ci]) => {
            ctx.fillStyle = colors[ci];
            // Leve inclinação baseada no índice (pixel art simulado)
            let tiltOffset = rot === 1 ? Math.sin(ox * 0.05) * 6 : 0;
            ctx.fillRect(cx + ox, floorY - h + tiltOffset, w, h);
            ctx.strokeStyle = '#07101a'; ctx.lineWidth = 1.5;
            ctx.strokeRect(cx + ox, floorY - h + tiltOffset, w, h);
            // Rachadura em blocos maiores
            if (w > 50) {
                ctx.strokeStyle = '#060c16'; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(cx + ox + w * 0.4, floorY - h + tiltOffset + 4);
                ctx.lineTo(cx + ox + w * 0.55, floorY - h + tiltOffset + h * 0.6);
                ctx.stroke();
            }
        });

        // Partículas de energia roxas presas nos destroços
        const energyPts = [
            {ox: -300, pulse: 0.0}, {ox: -180, pulse: 0.8},
            {ox:  160, pulse: 1.6}, {ox:  360, pulse: 2.4},
            {ox:  620, pulse: 0.4}, {ox:  850, pulse: 1.2},
            {ox: 1080, pulse: 2.0},
        ];
        energyPts.forEach(p => {
            let a = 0.35 + Math.sin(time * 1.5 + p.pulse) * 0.25;
            ctx.fillStyle = `rgba(155, 45, 252, ${a})`;
            ctx.fillRect(cx + p.ox - 3, floorY - 24, 6, 6);
            // Pequeno glow ao redor
            let gA = a * 0.3;
            ctx.fillStyle = `rgba(155, 45, 252, ${gA})`;
            ctx.fillRect(cx + p.ox - 7, floorY - 28, 14, 14);
        });
    }

    // Linhas tecnológicas de energia no chão (detalhes sci-fi)
    _drawTechLines(ctx, cx, floorY, time) {
        let masterAlpha = ctx.globalAlpha;

        let lineAlpha = 0.35 + Math.sin(time * 1.3) * 0.15;
        ctx.globalAlpha = masterAlpha * lineAlpha;
        ctx.strokeStyle = '#66FCF1';
        ctx.lineWidth = 1.5;

        // Linha horizontal principal
        ctx.beginPath();
        ctx.moveTo(cx - 700, floorY - 2);
        ctx.lineTo(cx + 1400, floorY - 2);
        ctx.stroke();

        // Ramificações
        let branches = [
            {ox: -600, h: 18}, {ox: -480, h: 12}, {ox: -320, h: 22},
            {ox: -200, h: 14}, {ox:  100, h: 18}, {ox:  250, h: 10},
            {ox:  400, h: 24}, {ox:  560, h: 14}, {ox:  720, h: 18},
            {ox:  860, h: 8 }, {ox: 1000, h: 20}, {ox: 1200, h: 12},
        ];
        ctx.strokeStyle = '#9b2dfc'; ctx.lineWidth = 1;
        branches.forEach(b => {
            ctx.globalAlpha = masterAlpha * (lineAlpha * 0.7);
            ctx.beginPath();
            ctx.moveTo(cx + b.ox, floorY - 2);
            ctx.lineTo(cx + b.ox, floorY - 2 - b.h);
            ctx.stroke();
            ctx.globalAlpha = masterAlpha * (0.5 + Math.sin(time * 2 + b.ox * 0.01) * 0.3);
            ctx.fillStyle = '#66FCF1';
            ctx.fillRect(cx + b.ox - 2, floorY - 2 - b.h - 3, 5, 5);
        });

        // Padrão de circuito no pedestal
        ctx.globalAlpha = masterAlpha * (lineAlpha * 0.5);
        ctx.strokeStyle = '#66FCF1'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 170, floorY - 38);
        ctx.lineTo(cx - 100, floorY - 38);
        ctx.lineTo(cx - 100, floorY - 50);
        ctx.lineTo(cx - 60,  floorY - 50);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 170, floorY - 38);
        ctx.lineTo(cx + 100, floorY - 38);
        ctx.lineTo(cx + 100, floorY - 50);
        ctx.lineTo(cx + 60,  floorY - 50);
        ctx.stroke();

        ctx.globalAlpha = masterAlpha;
    }
}

const Backgrounds = new BackgroundSystem();