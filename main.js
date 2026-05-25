/**
 * 0. INICIALIZAÇÃO DE ÁUDIO
 */
const Audio = new AudioSystem();

/**
 * 1. CONFIGURAÇÕES E DADOS GLOBAIS
 */
const Config = {
    world: { gameSpeedMultiplier: 1.0, width: 30000, floorY: 700, liquidY: 900, startX: 500, leftBound: 100, gravity: 0.85 },
    colors: { primary: '#66FCF1', danger: '#ED254E', dark: '#020205', white: '#FFFFFF', hairDark: '#1f2833', toxic: '#9b2dfc', toxicGlow: 'rgba(155, 45, 252, 0.2)' }
};

const SaveSystem = {
    currentSlot: null,
    
    getSlotData(slotId) {
        try {
            let data = localStorage.getItem(`aether_blade_save_slot_${slotId}`);
            return data ? JSON.parse(data) : null;
        } catch(e) {
            return null;
        }
    },
    
    save(worldId, levelId, playtime = 0) {
        if (!this.currentSlot) return;
        let data = this.getSlotData(this.currentSlot) || { playtime: 0 };
        localStorage.setItem(`aether_blade_save_slot_${this.currentSlot}`, JSON.stringify({ 
            world: worldId, 
            level: levelId,
            playtime: Math.max(data.playtime || 0, playtime),
            checkpoint: State.activeCheckpoint 
        }));
    },
    
    deleteSlot(slotId) {
        localStorage.removeItem(`aether_blade_save_slot_${slotId}`);
        if (this.currentSlot === slotId) this.currentSlot = null;
    },

    load(slotId) {
        this.currentSlot = slotId;
        return this.getSlotData(slotId) || { world: 1, level: 1, playtime: 0, checkpoint: null };
    },
    
    formatTime(seconds) {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        if (h > 0) return `${h}h ${m}m`;
        return `${m}m ${s}s`;
    }
};

const MapData = {
    holes: [], 
    isHole(x) { return this.holes.some(h => x > h.s && x < h.e); },
    getHole(x) { return this.holes.find(h => x > h.s && x < h.e); }
};

const State = { 
    current: 'MENU', 
    showFPS: false, 
    fullscreen: true,
    currentWorld: 1,
    currentLevel: 1,
    playtime: 0,
    lastTimeUpdate: 0,
    camera: { x: 0, y: 0, lerp: 0.1, shake: 0 }, 
    checkpoints: [{ x: 9500, y: 700, active: false }, { x: 22500, y: 700, active: false }], 
    activeCheckpoint: null,
    tutorial: { active: true, step: 0, showTimer: 0 },
    devMode: false 
};

/**
 * 5. SISTEMA DE PARTÍCULAS OTIMIZADO
 */
class ParticleSystem {
    constructor() { 
        this.combatParticles = []; 
        this.envParticles = []; 
        this.colorCache = {};
        
        this.MAX_ENV = 100;
        this.MAX_COMBAT = 150;
    }
    
    hexToRgb(hex) {
        if (this.colorCache[hex]) return this.colorCache[hex];
        let c = hex.substring(1);
        if (c.length === 3) c = c.split('').map(x => x + x).join('');
        let rgb = `${parseInt(c.slice(0, 2), 16)}, ${parseInt(c.slice(2, 4), 16)}, ${parseInt(c.slice(4, 6), 16)}`;
        this.colorCache[hex] = rgb;
        return rgb;
    }

    clear() { 
        this.combatParticles.length = 0; 
        this.envParticles.length = 0; 
    }

    spawnHit(x, y, color, count) { 
        if (this.combatParticles.length > this.MAX_COMBAT) return;
        let rgb = this.hexToRgb(color);
        let toSpawn = Math.min(count, this.MAX_COMBAT - this.combatParticles.length);
        for(let i = 0; i < toSpawn; i++) { 
            this.combatParticles.push({ x, y, vx: (Math.random() - 0.5) * 15, vy: (Math.random() - 0.5) * 15, life: 1.0, rgb: rgb, size: Math.random() * 5 + 2 }); 
        } 
    }

    spawnEnvironment(x, y, color, sizeBase, vx, vy, maxLife) { 
        if (this.envParticles.length > this.MAX_ENV) return;
        this.envParticles.push({ x, y, vx: vx + (Math.random() - 0.5) * 1.5, vy: vy + (Math.random() - 0.5) * 1.5, life: maxLife, maxLife, size: sizeBase + Math.random() * (sizeBase * 0.5), rgb: this.hexToRgb(color) }); 
    }

    updateLogic() {
        let state = State.current;
        let inPlay = state === 'PLAY' || state === 'CUTSCENE' || state === 'DYING' || state === 'RESPAWN_CUTSCENE' || state === 'L2_INTRO';

        for (let i = this.envParticles.length - 1; i >= 0; i--) { 
            let p = this.envParticles[i]; 
            if (inPlay) { p.x += p.vx; p.y += p.vy; p.life -= 0.02; } 
            if (p.life <= 0) { 
                this.envParticles[i] = this.envParticles[this.envParticles.length - 1]; 
                this.envParticles.pop(); 
            } 
        }

        for (let i = this.combatParticles.length - 1; i >= 0; i--) { 
            let p = this.combatParticles[i]; 
            if (inPlay) { p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; p.life -= 0.02; } 
            if (p.life <= 0) { 
                this.combatParticles[i] = this.combatParticles[this.combatParticles.length - 1]; 
                this.combatParticles.pop(); 
            } 
        }
    }

    draw(ctx) {
        for (let i = 0; i < this.envParticles.length; i++) { 
            let p = this.envParticles[i]; 
            let alpha = p.life / p.maxLife; 
            if(alpha < 0) alpha = 0; else if(alpha > 1) alpha = 1;
            
            ctx.fillStyle = `rgba(${p.rgb}, ${alpha})`; 
            let s = p.size * alpha;
            if (s < 0.5) s = 0.5;
            
            ctx.fillRect((p.x - s) | 0, (p.y - s) | 0, s * 2, s * 2); 
        }

        for (let i = 0; i < this.combatParticles.length; i++) { 
            let p = this.combatParticles[i]; 
            let alpha = p.life;
            if (alpha < 0) alpha = 0;
            ctx.fillStyle = `rgba(${p.rgb}, ${alpha})`; 
            ctx.fillRect(p.x | 0, p.y | 0, p.size | 0, p.size | 0); 
        }
    }
}


/**
 * 6. GAME ENGINE - LÓGICA GERAL E PROGRESSÃO
 */
class GameEngine {
    constructor() { 
        this.canvas = document.getElementById('game-canvas'); this.ctx = this.canvas.getContext('2d'); 
        this.player = new Player(); this.enemies = []; this.projectiles = []; this.platforms = []; 
        this.vegetation = []; this.vines = []; this.loop = this.loop.bind(this); 
        
        this.logicFPS = 60; 
        this.timeStep = (1000 / this.logicFPS) / Config.world.gameSpeedMultiplier; 
        
        this.lastFrameTime = performance.now(); 
        this.accumulator = 0; 
        this.rustleCooldown = 0; this.cutsceneTimer = 0; this.fadeAlpha = 0; 
        this.fpsCount = 0; this.lastFpsTime = performance.now(); this.currentFPS = 0;
        
        this.surfaceHoles = [];
        this.canvasRect = null;
    }
    
    init() { 
        UI.init(); Input.init(); Backgrounds.init(this.canvas); 
        window.addEventListener('resize', () => this.resize()); 
        this.resize(); 
    }
    
    resize() { 
        if (State.fullscreen) {
            this.canvas.height = 1100;
            this.canvas.width = 1100 * (window.innerWidth / window.innerHeight);
        } else {
            this.canvas.width = 1800; 
            this.canvas.height = 1100; 
        }

        if (window.innerHeight > window.innerWidth && State.current === 'PLAY') { 
            if (UI.el.pause.classList.contains('hidden')) UI.togglePause(); 
        } 

        setTimeout(() => {
            this.canvasRect = this.canvas.getBoundingClientRect();
        }, 100);
    }

    start() {
        this.loadLevel(1, true); 
    }

    addVegetationToPlatform(p) { 
        const types = ['glow_mushroom', 'anemone', 'alien_fern', 'grass_blue', 'bush_purple']; 
        const colors = ['#66FCF1', '#9b2dfc', '#ff2a6d', '#00ffcc', '#b026ff'];
        for(let vX = p.x + 10; vX < p.x + p.w - 10; vX += 15 + Math.random() * 15) { 
            if(Math.random() > 0.2) { 
                this.vegetation.push({ x: vX + (Math.random() - 0.5) * 8, y: p.y, type: types[Math.floor(Math.random() * types.length)], height: 15 + Math.random() * 25, width: 6 + Math.random() * 8, phase: Math.random() * Math.PI * 2, swayAmpBase: 2 + Math.random() * 4, impact: 0, color: colors[Math.floor(Math.random() * colors.length)] }); 
            } 
        } 
    }

    addVinesToPlatform(p) {
        const colors = ['#66FCF1', '#9b2dfc', '#ff2a6d', '#00ffcc', '#b026ff'];
        for (let vX = p.x + 5; vX < p.x + p.w - 5; vX += 15 + Math.random() * 20) {
            if (Math.random() > 0.15) {
                let length = 40 + Math.random() * 120; let spores = []; let numSpores = Math.floor(Math.random() * 5);
                for(let s=0; s<numSpores; s++) { spores.push({ t: 0.1 + Math.random() * 0.8, size: 1.5 + Math.random() * 2.5, color: colors[Math.floor(Math.random() * colors.length)] }); }
                this.vines.push({ x: vX, y: p.y + 30, length: length, phase: Math.random() * Math.PI * 2, swayAmpBase: 4 + Math.random() * 10, impact: 0, leafCount: 3 + Math.floor(length / 15), spores: spores });
            }
        }
    }
    
    loadLevel(id, fromIntro = false) { 
        if(window.innerHeight > window.innerWidth) return; 
        
        const level = levels.find(l => l.id === id);
        if(!level) return;

        // ==========================================
        // CORREÇÃO DO BUG: LIMPEZA DE CHECKPOINTS
        // Se mudarmos para um nível diferente, deleta
        // a memória do checkpoint antigo.
        // ==========================================
        if (State.currentLevel !== level.id) {
            State.activeCheckpoint = null;
            State.checkpoints.forEach(cp => cp.active = false);
        }

        State.currentLevel = level.id;
        State.currentWorld = typeof worlds !== 'undefined' ? (worlds.find(w => w.levels.includes(id))?.id || 1) : 1;

        this.enemies = []; this.platforms = []; this.projectiles = []; this.vegetation = []; this.vines = []; 
        VFX.clear();

        if (typeof CrystalSystem !== 'undefined') CrystalSystem.clear();
        if (typeof ItemSystem !== 'undefined') {
            ItemSystem.clear();
            ItemSystem.spawnKeysForLevel(level.id); 
        }

        Config.world.width = level.width || 30000;
        Config.world.startX = level.startX || 500;
        Config.world.floorY = 700;   
        Config.world.liquidY = 900;  
        
        this.surfaceHoles = level.holes || [];
        MapData.holes = this.surfaceHoles;
        
        this.elevators = level.elevators || [];
        this.gates = level.gates || [];
        this.underground = level.underground || null;

        Backgrounds.reset(level.biome || 'surface'); 

        if (level.setup) {
            level.setup(this);
        }

        if (State.activeCheckpoint) {
            const safeZoneRadius = 1500; 
            this.enemies = this.enemies.filter(en => {
                return Math.abs(en.x - State.activeCheckpoint.x) > safeZoneRadius;
            });
        }

        this.player.reset(); 
        this.fadeAlpha = 1.0;
        
        if (!State.activeCheckpoint && level.id === 1 && fromIntro) {
            State.current = 'CUTSCENE'; this.cutsceneTimer = 0; this.player.isSitting = true; this.player.dir = -1; 
            UI.el.hud.classList.remove('visible'); UI.el.btnPause.classList.add('hidden'); UI.el.controls.classList.remove('visible');
        } else if (!State.activeCheckpoint && level.id === 2) {
            // ENGATILHA A NOVA CUTSCENE DA FASE 2 LIVRE DE BLOQUEIOS
            Level2IntroCutscene.start();
        } else if (State.activeCheckpoint) {
            State.current = 'RESPAWN_CUTSCENE'; 
            this.cutsceneTimer = 0; 
            this.player.isSitting = true; 
            this.player.dir = 1; 
            UI.el.hud.classList.remove('visible'); 
            UI.el.btnPause.classList.add('hidden'); 
            UI.el.controls.classList.remove('visible');
        } else {
            State.current = 'PLAY'; UI.el.hud.classList.add('visible'); UI.el.btnPause.classList.remove('hidden'); UI.checkMobileControls();
        }
        
        State.tutorial = { active: (!State.activeCheckpoint && level.id === 1), step: 0, showTimer: 0 };

        this.lastFrameTime = performance.now(); this.accumulator = 0; this.rustleCooldown = 0;
        this.fpsCount = 0; this.lastFpsTime = performance.now();
    }

    checkInteraction() {
        if (State.current !== 'PLAY') return;
        let interacted = false;

        if (this.elevators) {
            this.elevators.forEach(el => {
                let nearElevator = Math.abs(this.player.x - (el.x + el.w/2)) < 150 && Math.abs(this.player.y - el.currentY) < 150;
                let pulledLever = el.levers ? el.levers.find(lever => Math.abs(this.player.x - lever.x) < 80 && Math.abs(this.player.y - lever.y) < 80) : null;

                if ((nearElevator || pulledLever) && !el.moving) {
                    el.moving = true;
                    if (pulledLever) {
                        if (Math.abs(el.currentY - pulledLever.y) > 10) {
                            el.targetY = pulledLever.y;
                        } else {
                            el.targetY = (pulledLever.y === el.topY) ? el.bottomY : el.topY;
                        }
                    } else {
                        el.targetY = (el.currentY === el.topY) ? el.bottomY : el.topY;
                    }
                    
                    Audio.startElevator(); 
                    interacted = true;
                }
            });
        }
        if (interacted) return;

        if (this.gates) {
            this.gates.forEach(g => {
                if (!g.open && Math.abs(this.player.x - g.x) < 200 && Math.abs(this.player.y - (g.y + g.h)) < 200) {
                    if (this.player.keys && this.player.keys > 0) {
                        this.player.keys--; 
                        g.open = true;
                        
                        Audio.playSFX('gate_open'); 
                        
                        let msg = document.getElementById('msg-overlay');
                        msg.innerText = "PORTÃO DESBLOQUEADO!";
                        msg.style.display = 'block'; setTimeout(() => msg.style.display = 'none', 3000);
                        State.camera.shake = 15;
                        interacted = true;
                    } else {
                        Audio.playSFX('playerHit');
                    }
                }
            });
        }
        if (interacted) return;

        State.checkpoints.forEach(cp => { 
            if (Math.abs(this.player.x - cp.x) < 150 && !cp.active) { 
                cp.active = true; 
                State.activeCheckpoint = {x: cp.x, y: cp.y}; 
                SaveSystem.save(State.currentWorld, State.currentLevel, State.playtime);
                State.camera.shake = 25; VFX.spawnHit(cp.x, cp.y - 150, Config.colors.primary, 60); Audio.playSFX('checkpoint'); let msg = document.getElementById('msg-overlay'); msg.innerText = "CHECKPOINT ATIVADO!"; msg.style.display = 'block'; setTimeout(() => msg.style.display = 'none', 2000); 
                interacted = true;
            } 
        });
        if (interacted) return;
        
        // INTERAÇÃO FINAL DA FASE (NAVE OU FIM PADRÃO)
        if (Math.abs(this.player.x - (Config.world.width - 1200)) < 250 && this.player.y < 1000) {
            if (State.currentLevel === 1) {
                TransitionCutscene.start();
            } else {
                this.winGame();
            }
            interacted = true;
        }
    }
    
    updateTutorial() {
        if (!State.tutorial || !State.tutorial.active || State.current !== 'PLAY') return;
        let t = State.tutorial;
        t.showTimer++;
        let canAdvance = t.showTimer > 120; 

        switch(t.step) {
            case 0: if (canAdvance && Math.abs(this.player.vx) > 1.0) { t.step++; t.showTimer = 0; } break;
            case 1: if (canAdvance && Math.abs(this.player.vx) > 8.5) { t.step++; t.showTimer = 0; } break;
            case 2: if (canAdvance && Input.isJustPressed('jump')) { t.step++; t.showTimer = 0; } break;
            case 3: if (canAdvance && Input.isJustPressed('attack')) { t.step++; t.showTimer = 0; } break;
            case 4: if (canAdvance && (Input.keys.heal || this.player.isHealing)) { t.step++; t.showTimer = 0; } break;
            case 5: if (t.showTimer > 360) { t.step++; t.showTimer = 0; } break;
            case 6: if (t.showTimer > 200) { t.active = false; } break;
        }
    }

    drawTutorial(ctx) {
        if (!State.tutorial || !State.tutorial.active || State.current !== 'PLAY') return;
        let text = ""; let subtext = ""; let t = State.tutorial;

        switch(t.step) {
            case 0: text = "MOVER"; subtext = "Segure para os lados para andar"; break;
            case 1: text = "CORRER"; subtext = "Toque DUAS VEZES na direção"; break;
            case 2: text = "PULAR"; subtext = "Aperte o botão [▲] para saltar"; break;
            case 3: text = "ATACAR"; subtext = "Use [⚡] (Gasta sua barra de Estamina)"; break;
            case 4: text = "CURAR"; subtext = "Segure [✚] para usar sua Energia"; break;
            case 5: text = "ENERGIA"; subtext = "Derrote monstros para recarregar o núcleo"; break;
            case 6: text = "SOBREVIVA"; subtext = "Sua jornada começa agora..."; break;
        }

        let alpha = Math.min(1, t.showTimer / 45); 
        if (t.step === 6 && t.showTimer > 150) { alpha = Math.max(0, (200 - t.showTimer) / 50); }

        ctx.save(); ctx.globalAlpha = alpha; ctx.textAlign = 'center';
        let px = this.player.x; let py = this.player.y - 250 + Math.sin(Date.now() * 0.003) * 8;
        
        ctx.shadowBlur = 10; ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.font = 'bold 130px "Segoe UI", Arial, sans-serif'; ctx.lineWidth = 10; ctx.strokeStyle = '#000000'; ctx.strokeText(text, px, py); 
        ctx.fillStyle = '#FFFFFF'; ctx.fillText(text, px, py);   
        
        ctx.font = 'bold 65px "Segoe UI", Arial, sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#000000'; ctx.strokeText(subtext, px, py + 90); 
        ctx.fillStyle = Config.colors.primary; ctx.fillText(subtext, px, py + 90); 
        ctx.restore();
    }

    winGame() { 
        if (State.current === 'WIN') return; 
        State.current = 'WIN'; 
        Audio.stopBGM(); Audio.playSFX('win'); Audio.updateAmbient(this.player.x); 
        this.player.vx = 0; this.player.walkAnim = 0; 

        let currentWorldData = worlds.find(w => w.id === State.currentWorld);
        let nextLevelId = null;

        if (currentWorldData) {
            let currentIndex = currentWorldData.levels.indexOf(State.currentLevel);
            if (currentIndex !== -1 && currentIndex < currentWorldData.levels.length - 1) {
                nextLevelId = currentWorldData.levels[currentIndex + 1];
                SaveSystem.save(State.currentWorld, nextLevelId, State.playtime);
            } else if (currentWorldData.nextWorld) {
                let nextWorldData = worlds.find(w => w.id === currentWorldData.nextWorld);
                if (nextWorldData && nextWorldData.levels.length > 0) {
                    nextLevelId = nextWorldData.levels[0];
                    SaveSystem.save(nextWorldData.id, nextLevelId, State.playtime);
                }
            }
        }

        let msg = document.getElementById('msg-overlay'); 
        msg.innerText = nextLevelId ? "FASE CONCLUÍDA!" : "MUNDO FINALIZADO!"; 
        
        UI.showWinScreen(() => { 
            State.checkpoints.forEach(cp => cp.active = false); 
            State.activeCheckpoint = null; 

            if (nextLevelId) {
                UI.startGame(nextLevelId); 
            } else {
                UI.quitToMenu(); 
            }
        }); 
    }
    
    updateCamera() { 
        State.camera.x += (this.player.x - this.canvas.width / 2 - State.camera.x) * State.camera.lerp; 
        State.camera.y += (this.player.y - this.canvas.height / 2 - State.camera.y) * State.camera.lerp; 
        State.camera.x = Math.max(0, Math.min(State.camera.x, Config.world.width - this.canvas.width)); 
        if (State.camera.shake > 0) State.camera.shake *= 0.9; 
    }
    
    updateFloatingUI() {
        if (UI.interactTarget && State.current === 'PLAY') {
            let rect = this.canvasRect || this.canvas.getBoundingClientRect(); 
            
            let scaleX = rect.width / this.canvas.width; 
            let scaleY = rect.height / this.canvas.height; 
            let scale = Math.min(scaleX, scaleY);
            
            let displayW = this.canvas.width * scale; 
            let displayH = this.canvas.height * scale; 
            let offsetX = (rect.width - displayW) / 2; 
            let offsetY = (rect.height - displayH) / 2;
            
            let canvasX = UI.interactTarget.x - State.camera.x; 
            let canvasY = UI.interactTarget.y - State.camera.y; 
            
            let finalX = rect.left + offsetX + (canvasX * scale); 
            let finalY = rect.top + offsetY + (canvasY * scale);
            
            UI.el.btnInteract.style.left = `${finalX}px`; 
            UI.el.btnInteract.style.top = `${finalY}px`;
        }
    }

    updateFoliage() {
        if (State.current !== 'PLAY') return; 
        let playerMoved = Math.abs(this.player.vx) > 0.5; 
        let touchedFoliage = false;
        
        let screenW = this.canvas.width;
        let camX = State.camera.x;
        let pX = this.player.x;
        let pY = this.player.y;
        let pH = this.player.h;
        let pVx = this.player.vx;

        for (let i = 0; i < this.vines.length; i++) {
            let v = this.vines[i];
            if (v.x < camX - 200 || v.x > camX + screenW + 200) continue;

            if (v.impact === undefined) v.impact = 0; 
            if (v.impact !== 0) v.impact *= 0.90; 
            
            if (Math.abs(pX - v.x) < 30 && pY < v.y + v.length && pY + pH > v.y) {
                if (playerMoved) { 
                    v.impact += pVx * 0.4; 
                    if (v.impact > 25) v.impact = 25; 
                    if (v.impact < -25) v.impact = -25; 
                    touchedFoliage = true; 
                }
            }
        }

        for (let i = 0; i < this.vegetation.length; i++) {
            let v = this.vegetation[i];
            if (v.x < camX - 200 || v.x > camX + screenW + 200) continue;

            if (v.impact === undefined) v.impact = 0; 
            if (v.impact !== 0) v.impact *= 0.85; 
            
            if (Math.abs(pX - v.x) < 25 && pY + pH >= v.y - v.height && pY < v.y) {
                if (playerMoved) { 
                    v.impact += pVx * 0.3; 
                    if (v.impact > 15) v.impact = 15; 
                    if (v.impact < -15) v.impact = -15; 
                    touchedFoliage = true; 
                }
            }
        }

        if (touchedFoliage && this.rustleCooldown <= 0 && playerMoved) { 
            Audio.playRustle(); 
            this.rustleCooldown = 18; 
        }
        if (this.rustleCooldown > 0) this.rustleCooldown--;
    }

    spawnEnvironmentalEffects() {
        if (State.current !== 'PLAY' && State.current !== 'CUTSCENE' && State.current !== 'RESPAWN_CUTSCENE' && State.current !== 'TRANSITION_CUTSCENE' && State.current !== 'L2_INTRO') return;
        
        let camX = State.camera.x;
        let cWidth = this.canvas.width;

        if (camX < 1000 && Math.random() < 0.4) VFX.spawnEnvironment(350 + (Math.random()-0.5)*40, Config.world.floorY - 40, '#FFD700', 4, (Math.random()-0.5)*2, -3, 2.0);
        
        if (State.currentLevel === 1) {
            let shipX = Config.world.width - 1200; 
            if (Math.abs(this.player.x - shipX) < 1500) { 
                if (Math.random() < 0.3) VFX.spawnEnvironment(shipX - 100 + (Math.random()-0.5)*50, Config.world.floorY - 120, '#222', 20, -1, -3, 3.0); 
                if (Math.random() < 0.4) { 
                    VFX.spawnEnvironment(shipX - 220, Config.world.floorY - 60, Config.colors.danger, 10, -2, -1, 1.0); 
                    VFX.spawnEnvironment(shipX - 220, Config.world.floorY - 60, '#FFD700', 6, -2, -1, 0.8); 
                } 
            }
        }

        if (this.underground && this.underground.active && this.player.y > 1500) {
            if (Math.random() < 0.4) {
                let px = camX + Math.random() * cWidth;
                let py = State.camera.y + this.canvas.height + 50; 
                VFX.spawnEnvironment(px, py, '#00ffff', 2 + Math.random() * 3, (Math.random() - 0.5) * 1.5, -1 - Math.random() * 1.5, 4.0);
            }
        }

        let holes = MapData.holes;
        for (let i = 0; i < holes.length; i++) {
            let hole = holes[i];
            if(hole.s > camX - 500 && hole.s < camX + cWidth + 500) { 
                if (hole.s === 38000) continue;

                if (Math.random() < 0.3) { 
                    let smokeX = hole.s + Math.random() * (hole.e - hole.s); 
                    let smokeY = Config.world.liquidY - 10 + Math.random() * 20; 
                    VFX.spawnEnvironment(smokeX, smokeY, Config.colors.toxic, 8, (Math.random() - 0.5) * 1.5, -1 - Math.random() * 2, 3.5); 
                } 
            } 
        }
    }
    
    updateEntities() {
        let inPlayOrCutscene = ['PLAY', 'DYING', 'CUTSCENE', 'RESPAWN_CUTSCENE', 'TRANSITION_CUTSCENE', 'L2_INTRO'].includes(State.current);
        
        if (typeof CrystalSystem !== 'undefined') {
            CrystalSystem.update(this.player);
        }
        if (typeof ItemSystem !== 'undefined') {
            ItemSystem.update(this.player);
        }
        
        for (let i = this.projectiles.length - 1; i >= 0; i--) { 
            let p = this.projectiles[i]; 
            if(inPlayOrCutscene) { p.x += p.vx; p.y += p.vy; p.life--; } 
            
            let playerCenterY = this.player.y + (this.player.h / 2);
            if (State.current === 'PLAY' && Math.abs(this.player.x - p.x) < 40 && Math.abs(playerCenterY - p.y) < 40 && this.player.invuln <= 0) { 
                this.player.takeDamage(20, p.x); 
                p.life = 0; 
            } 
            if (p.life <= 0) { 
                VFX.spawnHit(p.x, p.y, Config.colors.danger, 5); 
                this.projectiles[i] = this.projectiles[this.projectiles.length - 1]; 
                this.projectiles.pop(); 
            } 
        }

        let camX = State.camera.x;
        let camY = State.camera.y;
        let limitDist = this.canvas.width * 1.5;
        let camBottom = camY + this.canvas.height;

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            let en = this.enemies[i]; 
            let inXRange = Math.abs(en.x - camX) < limitDist;
            let inYRange = en.y > camY - limitDist && en.y < camBottom + limitDist;
            if (inXRange && inYRange) { 
                if (inPlayOrCutscene) en.update(this.player); 
            }
            if (en.hp <= 0) { 
                let deathColor = (en.y + 30 > Config.world.liquidY && !en.fly) ? Config.colors.toxic : en.color; 
                VFX.spawnHit(en.x, en.y, deathColor, 25); 
                
                let deathSound = en.isAlpha ? 'alpha_death' : (en.fly ? 'air_death' : 'ground_death');
                Audio.playMonster(deathSound); 
                
                if (en.y + 30 <= Config.world.liquidY || en.fly) {
                    this.player.gainEnergy(6 + Math.floor(Math.random() * 5));
                    Audio.playSFX('energy_gain');
                    VFX.spawnHit(en.x, en.y, '#FFFFFF', 10); 
                }

                this.enemies[i] = this.enemies[this.enemies.length - 1]; 
                this.enemies.pop(); 
            }
        }
    }
    
    _drawInteractLabel(ctx, x, y, text) {
        ctx.save();
        const fs = 20;
        ctx.font = `bold ${fs}px "Segoe UI", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(text).width;
        const padX = 16, padY = 9;
        const w = Math.max(90, tw + padX * 2);
        const h = fs + padY * 2;
        const cut = 9;
        const cx = x, cy = y;
        ctx.beginPath();
        ctx.moveTo(cx - w/2 + cut, cy - h/2);
        ctx.lineTo(cx + w/2 - cut, cy - h/2);
        ctx.lineTo(cx + w/2,       cy);
        ctx.lineTo(cx + w/2 - cut, cy + h/2);
        ctx.lineTo(cx - w/2 + cut, cy + h/2);
        ctx.lineTo(cx - w/2,       cy);
        ctx.closePath();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = 'rgba(4, 13, 31, 0.75)';
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowColor = 'rgba(102, 252, 241, 0.25)';
        ctx.shadowBlur = 8;
        ctx.strokeStyle = '#66FCF1';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(text, cx, cy);
        ctx.restore();
    }

    drawEntities() { 
        if (this.projectiles.length > 0) {
            this.ctx.fillStyle = Config.colors.danger;
            this.ctx.beginPath();
            for (let i = 0; i < this.projectiles.length; i++) {
                let p = this.projectiles[i];
                this.ctx.moveTo(p.x + 6, p.y);
                this.ctx.arc(p.x, p.y, 6, 0, Math.PI*2);
            }
            this.ctx.fill();
        }

        let camX = State.camera.x;
        let cWidth = this.canvas.width;

        for (let i = 0; i < this.enemies.length; i++) {
            let en = this.enemies[i];
            if (Math.abs(en.x - camX) < cWidth) en.draw(this.ctx);
        }

        if (typeof CrystalSystem !== 'undefined') {
            CrystalSystem.draw(this.ctx);
        }
        if (typeof ItemSystem !== 'undefined') {
            ItemSystem.draw(this.ctx);
        }

        if (['PLAY', 'WIN', 'CUTSCENE', 'DYING', 'RESPAWN_CUTSCENE', 'TRANSITION_CUTSCENE', 'L2_INTRO'].includes(State.current)) {
            if (UI.interactTarget && State.current === 'PLAY') {
                const labelText = UI.el.btnInteract.innerText;
                if (labelText) this._drawInteractLabel(this.ctx, UI.interactTarget.x, UI.interactTarget.y, labelText);
            }
            
            if (State.current !== 'TRANSITION_CUTSCENE') {
                this.player.draw(this.ctx); 
            }
        }
    }
    
    updateLogic() {
        this.updateCamera(); this.spawnEnvironmentalEffects();
        
        if (this.underground && this.underground.active) {
            if (this.player.x >= 37900 && this.player.x <= 51000) {
                Config.world.liquidY = this.underground.liquidY; 
                if (this.player.y > 1500) {
                    Config.world.floorY = this.underground.floorY;
                    MapData.holes = this.underground.holes || [];
                } else {
                    Config.world.floorY = 700;
                    MapData.holes = this.surfaceHoles;
                }
            } else {
                Config.world.floorY = 700;
                Config.world.liquidY = 900;
                MapData.holes = this.surfaceHoles;
            }
        } else {
            Config.world.floorY = 700;
            Config.world.liquidY = 900;
            MapData.holes = this.surfaceHoles;
        }

        if (this.elevators) {
            this.elevators.forEach(el => {
                if (el.moving) {
                    let dir = Math.sign(el.targetY - el.currentY);
                    el.currentY += dir * el.speed;
                    if (Math.abs(el.currentY - el.targetY) <= el.speed) {
                        el.currentY = el.targetY;
                        el.moving = false;
                        State.camera.shake = 10;
                        Audio.stopElevator();
                    }
                }
            });
        }

        if (State.current === 'PLAY') {
            let now = performance.now();
            if (now - State.lastTimeUpdate > 1000) {
                State.playtime++;
                State.lastTimeUpdate = now;
            }
        }
        
        if (State.current === 'CUTSCENE' || State.current === 'RESPAWN_CUTSCENE' || State.current === 'L2_INTRO' || State.current === 'PLAY') { 
            if (this.fadeAlpha > 0) this.fadeAlpha -= 0.004; 
        } 
        else if (State.current === 'DYING') { if (this.player.deathTimer > 60 && this.fadeAlpha < 1) { this.fadeAlpha += 0.006; } }

        if (State.current === 'DYING') {
            this.player.deathTimer++; this.player.vx *= 0.90; this.player.applyPhysics(); this.player.simulateHair(); 
            if (this.fadeAlpha >= 1) { 
                State.current = 'RESPAWN_CUTSCENE'; 
                this.cutsceneTimer = 0; 
                this.player.reset(); 
                this.player.isSitting = true; 
                this.player.dir = 1; 

                if (State.activeCheckpoint) {
                    const safeZoneRadius = 1500;
                    this.enemies = this.enemies.filter(en => {
                        return Math.abs(en.x - State.activeCheckpoint.x) > safeZoneRadius;
                    });
                }
            }
            Audio.updateAmbient(this.player.x);
        }

        // FÍSICA PARA A CUTSCENE DA FASE 2
        if (State.current === 'L2_INTRO') {
            Level2IntroCutscene.update();
            this.player.handleTimers();
            this.player.simulateHair();
            this.player.applyPhysics();
            Audio.updateAmbient(this.player.x);
        }

        if (State.current === 'CUTSCENE' || State.current === 'RESPAWN_CUTSCENE') {
            this.cutsceneTimer++; this.player.handleTimers(); this.player.simulateHair(); this.player.applyPhysics(); 
            if (this.cutsceneTimer >= 260 && this.cutsceneTimer < 360) {
                this.player.vx += (5.0 - this.player.vx) * 0.2; let currentSpeed = Math.abs(this.player.vx); this.player.walkAnim += currentSpeed * 0.035;
                let currentStep = Math.floor(this.player.walkAnim / Math.PI); if (currentStep > this.player.lastStep) { Audio.playFootstep(false); this.player.lastStep = currentStep; }
            } else { this.player.vx *= 0.85; this.player.walkAnim = 0; this.player.idleAnim += 0.05; }
            if (this.cutsceneTimer === 150) { this.player.isSitting = false; Audio.playFootstep(false); } 
            else if (this.cutsceneTimer === 220) { this.player.dir = 1; } 
            else if (this.cutsceneTimer === 400) { State.current = 'PLAY'; UI.el.hud.classList.add('visible'); UI.el.btnPause.classList.remove('hidden'); UI.checkMobileControls(); if (State.current === 'PLAY') Audio.startBGM(); }
            Audio.updateAmbient(this.player.x);
        }
        
        if (['PLAY', 'WIN'].includes(State.current)) { 
            this.player.updateLogic(); 
            this.updateTutorial(); 
            Audio.updateAmbient(this.player.x); 
        }
        
        this.updateEntities(); 
        this.updateFoliage(); 
        VFX.updateLogic(); 
        Input.update();
        
        Backgrounds.updateLogic(this.canvas.width, this.canvas.height);
    }

    checkInteractions() {
        let showInteract = false; let interactMsg = ""; let targetX = 0; let targetY = 0;
        
        let pX = this.player.x, pY = this.player.y;
        
        for (let i = 0; i < State.checkpoints.length; i++) {
            let cp = State.checkpoints[i];
            if (Math.abs(pX - cp.x) < 150 && !cp.active) { 
                showInteract = true; interactMsg = "ATIVAR ANTENA"; targetX = cp.x; targetY = cp.y - 200; 
                break;
            }
        }
        
        if (!showInteract && Engine.elevators) {
            for (let i = 0; i < Engine.elevators.length; i++) {
                let el = Engine.elevators[i];
                let nearElevator = Math.abs(pX - (el.x + el.w/2)) < 150 && Math.abs(pY - el.currentY) < 150;
                let nearLever = el.levers ? el.levers.find(lever => Math.abs(pX - lever.x) < 80 && Math.abs(pY - lever.y) < 80) : null;

                if (nearLever) {
                    showInteract = true; interactMsg = "USAR ALAVANCA"; targetX = nearLever.x; targetY = nearLever.y - 60; break;
                } else if (nearElevator) {
                    showInteract = true; interactMsg = "ATIVAR ELEVADOR"; targetX = el.x + el.w/2; targetY = el.currentY - 100; break;
                }
            }
        }

        if (!showInteract && Engine.gates) {
            for (let i = 0; i < Engine.gates.length; i++) {
                let g = Engine.gates[i];
                if (!g.open && Math.abs(pX - g.x) < 200 && Math.abs(pY - (g.y + g.h)) < 200) {
                    showInteract = true;
                    interactMsg = (this.player.keys && this.player.keys > 0) ? "DESBLOQUEAR" : "BLOQUEADO";
                    targetX = g.x + g.w/2; targetY = g.y + g.h/2;
                    break;
                }
            }
        }
        
        if (!showInteract && Math.abs(pX - (Config.world.width - 1200)) < 250 && pY < 1000) { 
            showInteract = true; 
            interactMsg = (State.currentLevel === 1) ? "ANALISAR NAVE" : "FINALIZAR FASE"; 
            targetX = Config.world.width - 1200; 
            targetY = Config.world.floorY - 200; 
        }
        UI.updateInteractButton(showInteract, interactMsg, targetX, targetY);
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.save();
        if (State.camera.shake > 0) {
            let sx = (Math.random() - 0.5) * State.camera.shake;
            let sy = (Math.random() - 0.5) * State.camera.shake;
            this.ctx.translate(sx, sy);
        }
        
        let currentLevelData = levels.find(l => l.id === State.currentLevel);
        
        if (State.current !== 'TRANSITION_CUTSCENE') {
            Backgrounds.render(this.ctx, State.camera, this.canvas.width, this.canvas.height, currentLevelData, this.player.y);
            
            this.ctx.save();
            this.ctx.translate(-State.camera.x, -State.camera.y);
            
            Backgrounds.renderEnvironment(this.ctx, this, State.camera);
            
            this.drawEntities();
            VFX.draw(this.ctx);
            this.drawTutorial(this.ctx);
            
            // RENDERIZA A NOVA FOGUEIRA DA CUTSCENE DA FASE 2
            if (State.current === 'L2_INTRO') {
                Level2IntroCutscene.render(this.ctx, this.canvas.width, this.canvas.height);
            }
    
            this.ctx.restore(); 
        }
        this.ctx.restore(); 
        
        this.updateFloatingUI();
        
        if (this.fadeAlpha > 0) {
            this.ctx.fillStyle = `rgba(2, 2, 5, ${this.fadeAlpha})`;
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }
    
    loop(timestamp) {
        if (State.current === 'MENU' || State.current === 'PAUSED') return; requestAnimationFrame(this.loop);
        if (!timestamp) timestamp = performance.now();
        
        this.fpsCount++;
        if (timestamp - this.lastFpsTime >= 1000) {
            this.currentFPS = this.fpsCount;
            this.fpsCount = 0;
            this.lastFpsTime = timestamp;
            if (State.showFPS) { UI.el.fpsCounter.innerText = `FPS: ${this.currentFPS}`; }
        }

        if (State.showFPS && UI.el.coordsCounter && this.player) {
            UI.el.coordsCounter.innerText = `X: ${Math.floor(this.player.x)} | Y: ${Math.floor(this.player.y)}`;
        }

        if (State.current === 'INTRO_CUTSCENE') {
            IntroCutscene.update();
            IntroCutscene.render(this.ctx, this.canvas.width, this.canvas.height);
            return; 
        }

        if (State.current === 'TRANSITION_CUTSCENE') {
            TransitionCutscene.update();
            TransitionCutscene.render(this.ctx, this.canvas.width, this.canvas.height);
            return;
        }
        
        let frameTime = timestamp - this.lastFrameTime; 
        this.lastFrameTime = timestamp; 
        if (frameTime > 100) frameTime = 100;
        
        this.accumulator += frameTime;
        while (this.accumulator >= this.timeStep) { 
            this.updateLogic(); 
            this.accumulator -= this.timeStep; 
        }
        
        this.render();
    }
}

const Input = new InputSystem(); 
const UI = new UISystem(); 
const VFX = new ParticleSystem(); 
const Engine = new GameEngine();

window.onload = () => Engine.init();