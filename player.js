class Player {
    constructor() { 
        this.w = 42; this.h = 70; this.speed = 11.0; this.jumpP = -20; 
        
        // Status base
        this.maxHp = 100; 
        this.maxStamina = 100; this.staminaCost = 20; this.staminaRegen = 0.4; this.regenDelay = 60; 
        
        // Sistema Hollow Knight (Foco / Energia)
        this.maxEnergy = 100; 
        this.energyCost = 33.33; 
        this.healAmount = 25; 
        this.staminaHealAmount = 50; 
        this.healTimeRequired = 55; 
        
        this.isSitting = false; this.isDead = false; this.deathTimer = 0; 
        
        // Variavéis de movimento fluido e tolerância (swipe)
        this.moveGrace = 0;
        this.wasRunning = false;
        
        // Inventário e Missões
        this.keys = 0; // Removido hasKey (bool) -> Novo sistema baseado em número
        
        // Dinheiro do Jogo
        this.crystals = 0;

        this.reset(); 
    }
    
    addCrystal(valor) {
        this.crystals += valor;
    }

    reset() {
        let cp = null;
        try { if (typeof State !== 'undefined' && State.activeCheckpoint) cp = State.activeCheckpoint; } catch(e) {}

        this.x = cp ? cp.x : (typeof Config !== 'undefined' ? Config.world.startX : 500); 
        this.y = cp ? cp.y - 50 : (typeof Config !== 'undefined' ? Config.world.floorY - this.h : 700 - 70);
        this.vx = 0; this.vy = 0; 
        
        this.hp = this.maxHp; 
        this.stamina = this.maxStamina; 
        this.energy = 0; 
        
        this.keys = 0; 
        
        try {
            if (typeof ItemSystem !== 'undefined' && typeof State !== 'undefined') {
                ItemSystem.spawnKeysForLevel(State.currentLevel);
            }
        } catch(e) {}
        
        this.currentDelay = 0; this.jumps = 0; this.dir = 1; this.isAtk = false; 
        this.atkT = 0; this.atkDir = {x:1, y:0}; this.walkAnim = 0; this.idleAnim = 0; this.lastStep = 0; this.invuln = 60; this.lastHitTime = 0; this.blinkTimer = 100; 
        this.isBlinking = false; this.noStaminaWarning = 0; this.noEnergyWarning = 0; this.isPoisoned = false; this.inLiquid = false; this.poisonTimer = 0; 
        this.runTimer = 0; this.isSitting = false; this.isDead = false; this.deathTimer = 0;
        this.moveGrace = 0; this.wasRunning = false;
        
        this.isHealing = false; this.healTimer = 0;

        this.hair = Array.from({length: 18}, () => ({x: this.x, y: this.y, ox: this.x, oy: this.y}));
        
        try {
            if (typeof State !== 'undefined' && typeof Engine !== 'undefined' && Engine.canvas) {
                if(['PLAY', 'CUTSCENE', 'RESPAWN_CUTSCENE'].includes(State.current)) { 
                    State.camera.x = this.x - Engine.canvas.width / 2; 
                    State.camera.y = this.y - Engine.canvas.height / 2; 
                }
            }
        } catch(e) {}
    }
    
    lerpColor(a, b, amount) {
        const ah = parseInt(a.replace('#', ''), 16); const ar = (ah >> 16) & 255, ag = (ah >> 8) & 255, ab = ah & 255;
        const bh = parseInt(b.replace('#', ''), 16); const br = (bh >> 16) & 255, bg = (bh >> 8) & 255, bb = bh & 255;
        const rr = Math.round(ar + amount * (br - ar)); const rg = Math.round(ag + amount * (bg - ag)); const rb = Math.round(ab + amount * (bb - ab));
        return '#' + ((1 << 24) + (rr << 16) + (rg << 8) + rb).toString(16).slice(1);
    }

    gainEnergy(amount) {
        this.energy = Math.min(this.maxEnergy, this.energy + amount);
    }

    updateLogic() {
        if (State.current !== 'PLAY') return; 

        if (this.hp <= 0 && !this.isDead) { this.die(); return; }
        
        this.handleTimers(); 
        this.handleStamina(); 
        this.handleHealing(); 
        
        if (!this.isHealing) {
            this.handleMovement(); 
            this.handleCombat(); 
        } else {
            this.vx *= 0.5; 
            this.walkAnim = 0;
        }

        this.applyPhysics(); 
        this.checkInteractions(); 
        this.simulateHair();
        
        UI.updateHUD(this.hp, this.stamina, this.energy, this.maxStamina, this.maxEnergy, this.staminaCost, this.energyCost, this.isHealing, this.isPoisoned);
    }
    
    handleTimers() {
        if (typeof State !== 'undefined' && State.devMode) {
            this.isPoisoned = false;
            this.poisonTimer = 0;
            this.hp = this.maxHp;
            this.energy = this.maxEnergy;
            this.stamina = this.maxStamina;
        }

        if (this.isPoisoned) { 
            this.hp -= (this.maxHp / 180); 
            if (Math.random() < 0.3) VFX.spawnEnvironment(this.x + (Math.random() - 0.5) * 30, this.y + (Math.random() - 0.5) * 50, Config.colors.toxic, 3, 0, -2, 1.5); 
            if (!this.inLiquid) { 
                this.poisonTimer--; 
                if (this.poisonTimer <= 0) { this.isPoisoned = false; this.lastHitTime = Date.now() - 2000; } 
            } 
        } 
        
        if (this.noStaminaWarning > 0) this.noStaminaWarning--; 
        if (this.noEnergyWarning > 0) this.noEnergyWarning--; 

        if (this.invuln > 0) this.invuln--; 
        if (this.atkT > 0) this.atkT--; else this.isAtk = false;
        
        this.blinkTimer--; 
        if (this.blinkTimer <= 0) { this.isBlinking = !this.isBlinking; this.blinkTimer = this.isBlinking ? 8 : 150 + Math.random() * 100; }
    }
    
    handleStamina() { 
        if (this.currentDelay > 0) this.currentDelay--; 
        else if (this.stamina < this.maxStamina) this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRegen); 
    }
    
    handleHealing() {
        if (Input.keys.heal) {
            if ((this.hp < this.maxHp || this.stamina < this.maxStamina) && this.vy === 0 && !this.isAtk && this.invuln <= 0) {
                if (!this.isHealing && this.energy >= this.energyCost) {
                    this.isHealing = true;
                    this.healTimer = 0;
                }

                if (this.isHealing) {
                    this.healTimer++;
                    let drainPerFrame = this.energyCost / this.healTimeRequired;
                    this.energy -= drainPerFrame;
                    if (this.energy < 0) this.energy = 0;
                    
                    if (this.healTimer % 15 === 0) Audio.playSFX('focus_tick');
                    if (Math.random() > 0.5) VFX.spawnHit(this.x + (Math.random()-0.5)*40, this.y + 40, '#FFFFFF', 1); 
                    
                    if (this.healTimer >= this.healTimeRequired) {
                        this.hp = Math.min(this.maxHp, this.hp + this.healAmount);
                        this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaHealAmount); 
                        
                        this.healTimer = 0; 
                        this.isHealing = false; 
                        
                        Audio.playSFX('heal_success');
                        VFX.spawnHit(this.x, this.y, '#FFFFFF', 40); 
                        State.camera.shake = 5;
                    }
                } else if (!this.isHealing && Input.isJustPressed('heal')) {
                    if (this.noEnergyWarning <= 0) {
                        Audio.playLofiNoStamina();
                        this.noEnergyWarning = 45;
                    }
                }
            } else if (!this.isHealing && Input.isJustPressed('heal')) {
                if (this.energy < this.energyCost) {
                    if (this.noEnergyWarning <= 0) {
                        Audio.playLofiNoStamina();
                        this.noEnergyWarning = 45;
                    }
                }
            }
        } else {
            this.isHealing = false;
            this.healTimer = 0;
        }
    }

    handleMovement() {
        let isMovingInput = false; 
        let isDev = typeof State !== 'undefined' && State.devMode;
        let targetSpeed = isDev ? 45.0 : 8.0; 
        
        if (Input.keys.left || Input.keys.right) {
            if (this.moveGrace > 0 && this.wasRunning) {
                this.runTimer = Math.max(this.runTimer, 100);
            }
            this.moveGrace = 10; 
            
            if (Input.doubleTap.left || Input.doubleTap.right) { this.runTimer = 100; } else { this.runTimer++; }
            
            if (this.runTimer > 55 || isDev) { 
                targetSpeed = isDev ? 80.0 : (8.0 + Math.min(1, (this.runTimer - 55) / 30) * (this.speed - 8.0)); 
                this.wasRunning = true;
            } else {
                this.wasRunning = false;
            }
        } else { 
            if (this.moveGrace > 0) {
                this.moveGrace--; 
            } else {
                this.runTimer = 0; 
                this.wasRunning = false;
                Input.doubleTap.left = false; 
                Input.doubleTap.right = false; 
            }
        }

        if (Input.keys.left) { 
            if (this.dir === 1 && this.vx > 0) this.vx = -this.vx * 0.8;
            this.vx += (-targetSpeed - this.vx) * 0.2; 
            this.dir = -1; isMovingInput = true; 
        } else if (Input.keys.right) { 
            if (this.dir === -1 && this.vx < 0) this.vx = -this.vx * 0.8;
            this.vx += (targetSpeed - this.vx) * 0.2; 
            this.dir = 1; isMovingInput = true; 
        } else { 
            this.vx *= isDev ? 0.5 : 0.85; 
        }

        let currentSpeed = Math.abs(this.vx);
        if (currentSpeed > 0.8) { 
            this.walkAnim += currentSpeed * 0.035; 
            if (isMovingInput && this.jumps === 0) { 
                let isRunning = currentSpeed > 9.0; 
                let currentStep = Math.floor(this.walkAnim / Math.PI); 
                if (currentStep > this.lastStep) { Audio.playFootstep(isRunning); this.lastStep = currentStep; } 
            } else { this.lastStep = Math.floor(this.walkAnim / Math.PI); }
        } else { this.walkAnim = 0; this.lastStep = 0; this.idleAnim += 0.05; }

        if (Input.isJustPressed('jump')) { 
            let currentJump = isDev ? this.jumpP * 1.5 : this.jumpP;
            if (this.inLiquid) { this.vy = currentJump * 0.8; Audio.playSFX('jump'); } 
            else if (this.jumps < 2 || isDev) { 
                this.vy = currentJump; 
                this.jumps++; 
                Audio.playSFX('jump'); 
                if (Input.keys.left) this.vx -= (currentSpeed > 9.0 ? 3 : 1.5); 
                if (Input.keys.right) this.vx += (currentSpeed > 9.0 ? 3 : 1.5); 
            }
        }
    }
    
    handleCombat() { if (Input.isJustPressed('attack') && !this.isAtk) { if (this.stamina >= this.staminaCost) { this.performAttack(); } else { if (this.noStaminaWarning <= 0) { Audio.playLofiNoStamina(); } this.noStaminaWarning = 45; } } }
    
    performAttack() {
        this.stamina -= this.staminaCost; this.currentDelay = this.regenDelay; this.isAtk = true; this.atkT = 20; State.camera.shake = 12; Audio.playAttack(); 
        let target = null; Engine.enemies.forEach(en => { let d = Math.hypot(en.x - this.x, en.y - this.y); if(en.fly && d < 550) target = en; });
        if (target) { let dx = target.x - this.x; let dy = target.y - (this.y + 10); let mag = Math.hypot(dx, dy); this.atkDir = { x: dx/mag, y: dy/mag }; } else { this.atkDir = { x: this.dir, y: -0.1 }; }
        
        Engine.enemies.forEach(en => {
            if (Math.abs(en.x - State.camera.x) > Engine.canvas.width) return;
            let dx = en.x - this.x; let dy = en.y - (this.y + 10); let dist = Math.hypot(dx, dy); let dot = (dx * this.atkDir.x + dy * this.atkDir.y) / (dist || 1);
            if (dist < 400 && dot > 0.4) { 
                en.hp -= 60; en.vx = this.atkDir.x * 28; en.vy = this.atkDir.y * 28; VFX.spawnHit(en.x, en.y, Config.colors.primary, 12); 
                
                // --- NOVA MECÂNICA: CARREGA O NÚCLEO AO ACERTAR O GOLPE E CAUSAR DANO ---
                this.gainEnergy(11.11);
                
                if (!en.fly) en.state = 'chase'; 
                
                Engine.enemies.forEach(otherEn => {
                    if (otherEn !== en && !otherEn.fly && otherEn.state === 'patrol') {
                        let distToHit = Math.hypot(otherEn.x - en.x, otherEn.y - en.y);
                        if (distToHit < 1200) { 
                            otherEn.state = 'chase';
                            otherEn.facingDir = (this.x > otherEn.x) ? 1 : -1;
                        }
                    }
                });
            }
        });
    }

    applyPhysics() {
        if (typeof State !== 'undefined' && State.devMode) {
            this.vy = 0;
            if (Input.keys.up || Input.keys.jump) this.vy = -40;
            if (Input.keys.down) this.vy = 40;
            
            this.x += this.vx;
            this.y += this.vy;
            
            if (this.x < 0) this.x = 0;
            if (this.x > Config.world.width) this.x = Config.world.width;
            
            this.inLiquid = false;
            this.jumps = 0;
            return; 
        }

        let wasFalling = this.vy > 0; this.vy += Config.world.gravity; this.x += this.vx; 
        
        if (this.x < Config.world.leftBound) { this.x = Config.world.leftBound; this.vx = 0; } 
        if (this.x > Config.world.width - 650) { this.x = Config.world.width - 650; this.vx = 0; }
        
        if (Engine.gates) {
            Engine.gates.forEach(g => {
                if (!g.open) {
                    if (this.x + 20 > g.x && this.x - 20 < g.x + g.w && this.y + this.h > g.y && this.y < g.y + g.h) {
                        if (this.x < g.x + g.w / 2) { this.x = g.x - 20; this.vx = 0; } 
                        else { this.x = g.x + g.w + 20; this.vx = 0; }
                    }
                }
            });
        }
        
        if (Engine.underground && Engine.underground.active && this.y > 1500) {
            if (this.x < Engine.underground.startX + 20) { this.x = Engine.underground.startX + 20; this.vx = 0; }
            if (this.x > Engine.underground.endX - 20) { this.x = Engine.underground.endX - 20; this.vx = 0; }
        }

        if (this.y + this.h > Config.world.floorY + 5) { let hole = MapData.getHole(this.x); if (hole) { if (this.x - 20 < hole.s) { this.x = hole.s + 20; this.vx = 0; } if (this.x + 20 > hole.e) { this.x = hole.e - 20; this.vx = 0; } } }
        this.y += this.vy; let isHole = MapData.isHole(this.x); let landed = false;
        
        if (this.y + this.h > Config.world.floorY) {
            if (isHole) { 
                if (this.y + this.h > Config.world.liquidY) { 
                    if (!this.inLiquid) { VFX.spawnHit(this.x, Config.world.liquidY, Config.colors.toxic, 40); this.inLiquid = true; Audio.playSFX('splash'); } 
                    this.isPoisoned = true; this.poisonTimer = 60; this.jumps = 0; 
                    if (this.vy > 0) this.vy *= 0.6; this.vx *= 0.85; 
                    if (this.y + this.h > Config.world.liquidY + 30) this.vy -= 1.5; 
                } else { if (this.inLiquid) this.inLiquid = false; }
            } else { this.y = Config.world.floorY - this.h; if(this.vy > 0) landed = true; this.vy = 0; this.jumps = 0; if (this.inLiquid) this.inLiquid = false; }
        } else { if (this.inLiquid) this.inLiquid = false; }

        let landedOnMoving = null;

        if (typeof Engine !== 'undefined') {
            for (let i = 0; i < Engine.platforms.length; i++) {
                let p = Engine.platforms[i];
                if (this.x < p.x - 500 || this.x > p.x + p.w + 500) continue; 
                if (this.vy > 0 && this.y + this.h >= p.y && this.y + this.h <= p.y + 30 && this.x + 10 > p.x && this.x - 10 < p.x + p.w) { 
                    this.y = p.y - this.h; landed = true; this.vy = 0; this.jumps = 0; break;
                } 
            }
        }

        if (Engine.elevators) {
            Engine.elevators.forEach(el => {
                if (this.vy >= 0 && this.y + this.h >= el.currentY && this.y + this.h <= el.currentY + 30 && this.x + 10 > el.x && this.x - 10 < el.x + el.w) {
                    this.y = el.currentY - this.h;
                    landed = true;
                    this.vy = 0;
                    this.jumps = 0;
                    if (el.moving) {
                        this.y += Math.sign(el.targetY - el.currentY) * el.speed;
                    }
                }
            });
        }

        if (landed && wasFalling && !this.inLiquid && !this.isSitting && !this.isDead) Audio.playLanding();
    }

    checkInteractions() {
        let showInteract = false; let interactMsg = ""; let targetX = 0; let targetY = 0;
        
        State.checkpoints.forEach(cp => { 
            if (Math.abs(this.x - cp.x) < 150 && !cp.active) { 
                showInteract = true; interactMsg = "ATIVAR ANTENA"; targetX = cp.x; targetY = cp.y - 200; 
            } 
        });
        
        if (Engine.elevators) {
            Engine.elevators.forEach(el => {
                let nearElevator = Math.abs(this.x - (el.x + el.w/2)) < 150 && Math.abs(this.y - el.currentY) < 150;
                let nearLever = el.levers ? el.levers.find(lever => Math.abs(this.x - lever.x) < 80 && Math.abs(this.y - lever.y) < 80) : null;

                if (nearLever) {
                    showInteract = true; interactMsg = "USAR ALAVANCA"; targetX = nearLever.x; targetY = nearLever.y - 60;
                } else if (nearElevator) {
                    showInteract = true; interactMsg = "ATIVAR ELEVADOR"; targetX = el.x + el.w/2; targetY = el.currentY - 100;
                }
            });
        }

        if (Engine.gates) {
            Engine.gates.forEach(g => {
                if (!g.open && Math.abs(this.x - g.x) < 200 && Math.abs(this.y - (g.y + g.h)) < 200) {
                    showInteract = true;
                    interactMsg = (this.keys > 0) ? "DESBLOQUEAR" : "BLOQUEADO";
                    targetX = g.x + g.w/2; targetY = g.y + g.h/2;
                }
            });
        }
        
        if (Math.abs(this.x - (Config.world.width - 1200)) < 250 && this.y < 1500) { 
            showInteract = true; 
            interactMsg = (State.currentLevel === 1) ? "ANALISAR NAVE" : "FINALIZAR FASE"; 
            targetX = Config.world.width - 1200; 
            targetY = Config.world.floorY - 200; 
        }

        UI.updateInteractButton(showInteract, interactMsg, targetX, targetY);
    }

    simulateHair() {
        let sitOff = this.isSitting ? 35 : (this.isDead ? 50 : 0); 
        this.hair[0].x = this.x - (this.dir * 10); 
        this.hair[0].y = this.y + 15 + sitOff + (this.isDead ? 0 : Math.sin(this.idleAnim) * 3);
        for (let i = 1; i < this.hair.length; i++) { 
            let h = this.hair[i], p = this.hair[i-1]; 
            let vhx = (h.x - h.ox) * 0.65; let vhy = (h.y - h.oy) * 0.65; 
            h.ox = h.x; h.oy = h.y; h.x += vhx; h.y += vhy + 0.4; 
            if (this.isAtk && !this.isDead) { let tx = this.hair[0].x + this.atkDir.x * (i * 22); let ty = this.hair[0].y + this.atkDir.y * (i * 22); h.x += (tx - h.x) * 0.5; h.y += (ty - h.y) * 0.5; } else if (!this.isDead) { h.x += Math.sin(Date.now() * 0.003 + i * 0.4) * 2; } 
            
            if (this.isHealing && !this.isDead) { h.y -= (2 + i*0.2); }

            let d = Math.hypot(h.x - p.x, h.y - p.y); 
            if (d > 10) { h.x = p.x + ((h.x - p.x)/d) * 10; h.y = p.y + ((h.y - p.y)/d) * 10; } 
        }
    }

    takeDamage(amt, sourceX) {
        if (typeof State !== 'undefined' && State.devMode) return; 
        if (this.invuln > 0 || State.current !== 'PLAY') return; 
        
        this.isHealing = false; 
        this.healTimer = 0;

        this.hp -= amt; this.invuln = 45; this.lastHitTime = Date.now(); State.camera.shake = 18; this.vx = (sourceX > this.x ? -1 : 1) * 15; this.vy = -8; VFX.spawnHit(this.x, this.y + 20, Config.colors.danger, 15); Audio.playSFX('playerHit');
    }

    die() {
        if (typeof State !== 'undefined' && State.devMode) return; 
        
        if (this.isDead) return; this.isDead = true; this.deathTimer = 0;
        this.vy = -6; this.vx = (this.dir * -5); 
        let deathColor = this.isPoisoned ? Config.colors.toxic : Config.colors.danger;
        VFX.spawnHit(this.x, this.y, deathColor, 35); 
        Audio.playSFX('death'); Audio.stopBGM(); State.camera.shake = 25; State.current = 'DYING'; 
        UI.el.hud.classList.remove('visible'); UI.el.controls.classList.remove('visible'); UI.el.btnPause.classList.add('hidden'); UI.el.btnInteract.style.display = 'none'; Audio.updateAmbient(this.x); 
    }

    draw(ctx) {
        ctx.save();
        if (this.isDead) {
            let progress = Math.min(1, this.deathTimer / 120); 
            let baseColor = this.isPoisoned ? Config.colors.toxic : Config.colors.primary;
            let bodyColor = this.lerpColor(baseColor, '#808080', progress);
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            for (let i = 1; i < this.hair.length; i++) { ctx.strokeStyle = i < 8 ? '#fff' : this.lerpColor(Config.colors.hairDark, '#808080', progress); ctx.lineWidth = 20 - i; ctx.beginPath(); ctx.moveTo(this.hair[i-1].x, this.hair[i-1].y); ctx.lineTo(this.hair[i].x, this.hair[i].y); ctx.stroke(); }
            ctx.fillStyle = bodyColor;
            ctx.fillRect(this.x - 30, this.y + this.h - 15, 60, 15); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(this.x - 30, this.y + this.h - 15, 60, 15);
            ctx.fillStyle = '#000'; let ex = this.x + (this.dir === 1 ? 15 : -20); ctx.fillRect(ex, this.y + this.h - 10, 5, 2); ctx.fillRect(ex + 10, this.y + this.h - 10, 5, 2);
            ctx.restore(); return;
        }

        if (this.noStaminaWarning > 0) { 
            ctx.fillStyle = Config.colors.danger; 
            ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif'; 
            ctx.textAlign = 'center'; 
            ctx.shadowBlur = 10; ctx.shadowColor = '#000';
            ctx.fillText("SEM STAMINA!", this.x, this.y - 30 - ((45 - this.noStaminaWarning) * 0.5)); 
            ctx.shadowBlur = 0;
        }
        if (this.noEnergyWarning > 0) { 
            ctx.fillStyle = '#FFFFFF'; 
            ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif'; 
            ctx.textAlign = 'center'; 
            ctx.shadowBlur = 15; ctx.shadowColor = Config.colors.primary;
            ctx.fillText("SEM ENERGIA!", this.x, this.y - 30 - ((45 - this.noEnergyWarning) * 0.5)); 
            ctx.shadowBlur = 0;
        }

        if (this.invuln % 4 > 2) ctx.globalAlpha = 0.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        
        if (this.isHealing && typeof Backgrounds !== 'undefined') {
            let healAlpha = (this.healTimer / this.healTimeRequired) * 0.6;
            let healGlow = Backgrounds.getGlowCache('#FFFFFF');
            ctx.globalAlpha = healAlpha + 0.2;
            ctx.drawImage(healGlow, this.x - 80, (this.y + this.h/2) - 80, 160, 160);
            ctx.globalAlpha = 1.0;
        }

        for (let i = 1; i < this.hair.length; i++) { ctx.strokeStyle = this.isAtk ? Config.colors.primary : (this.isHealing ? '#FFFFFF' : (i < 8 ? '#fff' : Config.colors.hairDark)); ctx.lineWidth = 20 - i; ctx.beginPath(); ctx.moveTo(this.hair[i-1].x, this.hair[i-1].y); ctx.lineTo(this.hair[i].x, this.hair[i].y); ctx.stroke(); }
        
        if (this.isAtk && typeof Backgrounds !== 'undefined') { 
            let last = this.hair[this.hair.length-1]; ctx.save(); ctx.translate(last.x, last.y); 
            let alpha = this.atkT/20;
            
            let atkGlow = Backgrounds.getGlowCache('#66FCF1');
            ctx.globalAlpha = alpha * 0.8;
            ctx.drawImage(atkGlow, -40, -40, 80, 80);
            ctx.globalAlpha = 1.0;
            
            ctx.strokeStyle = `rgba(102, 252, 241, ${alpha})`; ctx.lineWidth = 5; 
            ctx.beginPath(); ctx.arc(0, 0, (20 - this.atkT) * 18, 0, Math.PI*2); ctx.stroke(); 
            ctx.restore(); 
        }
        
        let off = Math.sin(this.idleAnim) * 3; 
        
        // --- LOGICA DE EMOÇÕES PARA A CUSTCENE ---
        let emo = 'sad';
        if (typeof Level2IntroCutscene !== 'undefined' && State.current === 'L2_INTRO') emo = Level2IntroCutscene.currentEmotion;
        if (typeof TransitionCutscene !== 'undefined' && State.current === 'TRANSITION_CUTSCENE') emo = TransitionCutscene.currentEmotion;
        
        if (this.isSitting) {
            ctx.fillStyle = "#fff"; if (this.dir === -1) { ctx.fillRect(this.x - 28, this.y + this.h - 30 + off/2, 16, 30); } else { ctx.fillRect(this.x + 12, this.y + this.h - 30 + off/2, 16, 30); }
            let sitOff = 35; let bodyColor = this.isPoisoned ? Config.colors.toxic : Config.colors.primary; ctx.fillStyle = bodyColor; 
            ctx.fillRect(this.x - 20, this.y + off + sitOff, 40, this.h - sitOff); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(this.x - 20, this.y + off + sitOff, 40, this.h - sitOff);
            ctx.fillStyle = '#000'; let ex = this.x + (this.dir === 1 ? 6 : -18); 
            
            let eyeY = this.y + 15 + off + sitOff;
            let eyeXOffset = 0;
            
            if (!this.isBlinking) { 
                if (emo === 'sad') {
                    eyeY += 4;
                    ctx.fillRect(ex, eyeY, 5, 8); ctx.fillRect(ex + 10, eyeY, 5, 8);
                } else if (emo === 'scared') {
                    ctx.fillRect(ex, eyeY - 2, 5, 10); ctx.fillRect(ex + 10, eyeY - 2, 5, 10);
                } else if (emo === 'desperate') {
                    ctx.fillRect(ex, eyeY - 2, 5, 6); ctx.fillRect(ex + 10, eyeY - 2, 5, 6);
                } else if (emo === 'shocked') {
                    eyeY -= 4;
                    ctx.fillRect(ex, eyeY, 5, 12); ctx.fillRect(ex + 10, eyeY, 5, 12);
                } else if (emo === 'serious') {
                    ctx.fillRect(ex, eyeY, 5, 6); ctx.fillRect(ex + 10, eyeY, 5, 6);
                } else if (emo === 'confused') {
                    eyeY -= 2; eyeXOffset = (this.dir === 1 ? 2 : -2);
                    ctx.fillRect(ex + eyeXOffset, eyeY, 5, 8); ctx.fillRect(ex + 10 + eyeXOffset, eyeY, 5, 8);
                } else {
                    ctx.fillRect(ex, eyeY, 5, 8); ctx.fillRect(ex + 10, eyeY, 5, 8);
                }
            } else { 
                ctx.fillRect(ex, eyeY + 4, 5, 2); ctx.fillRect(ex + 10, eyeY + 4, 5, 2); 
            }
        } else {
            ctx.fillStyle = "#fff"; let inAir = Math.abs(this.vy) > 1.5; let isMoving = Math.abs(this.vx) > 0.8; let isRunning = Math.abs(this.vx) > 8.5; 
            let leg1X = this.x - (6 * this.dir); let leg1Y = this.y + this.h - 10 + off/2; let leg2X = this.x + (6 * this.dir); let leg2Y = this.y + this.h - 10 + off/2;
            if (inAir) {
                if (this.vy < 0) { leg1X -= (4 * this.dir); leg1Y -= 5; leg2X += (10 * this.dir); leg2Y -= 18; } else { leg1X -= (14 * this.dir); leg1Y -= 18; leg2X += (6 * this.dir); leg2Y -= 2; }
            } else if (isMoving && !this.isHealing) {
                let stride = isRunning ? 24 : 12; let lift = isRunning ? 10 : 4;    
                let sin1 = Math.sin(this.walkAnim); let sin2 = Math.sin(this.walkAnim + Math.PI);
                leg1X += sin1 * stride * this.dir; leg2X += sin2 * stride * this.dir; leg1Y -= Math.max(0, Math.cos(this.walkAnim)) * lift; leg2Y -= Math.max(0, Math.cos(this.walkAnim + Math.PI)) * lift;
            }
            ctx.fillRect(leg1X - 5, leg1Y, 10, 10); ctx.fillRect(leg2X - 5, leg2Y, 10, 10);
            
            ctx.save();
            let lean = 0; if (inAir && !this.isAtk) { lean = this.vx * 0.01; } else if (isMoving && !this.isAtk && !this.isHealing) { lean = this.vx * (isRunning ? 0.018 : 0.005); }
            ctx.translate(this.x, this.y + this.h - 10); ctx.rotate(lean);
            let bodyColor = this.isPoisoned ? Config.colors.toxic : (this.isHealing ? '#FFFFFF' : Config.colors.primary); 
            
            if (typeof Backgrounds !== 'undefined') {
                let colorStr = this.isPoisoned ? '#9b2dfc' : (this.isHealing ? '#FFFFFF' : '#66FCF1');
                let playerGlow = Backgrounds.getGlowCache(colorStr);
                ctx.globalAlpha = 0.5;
                ctx.drawImage(playerGlow, -65, (-this.h/2 + off) - 65, 130, 130);
                ctx.globalAlpha = 1.0;
            }

            ctx.fillStyle = bodyColor; ctx.fillRect(-20, -this.h + 10 + off, 40, this.h - 10); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(-20, -this.h + 10 + off, 40, this.h - 10); 
            ctx.fillStyle = '#000'; let ex = (this.dir === 1 ? 6 : -18); 
            
            let eyeY = -this.h + 30 + off;
            let eyeXOffset = 0;
            
            if (!this.isBlinking && !this.isHealing) {
                if (emo === 'sad') {
                    eyeY += 4;
                    ctx.fillRect(ex, eyeY, 5, 8); ctx.fillRect(ex + 10, eyeY, 5, 8);
                } else if (emo === 'scared') {
                    ctx.fillRect(ex, eyeY - 2, 5, 10); ctx.fillRect(ex + 10, eyeY - 2, 5, 10);
                } else if (emo === 'desperate') {
                    ctx.fillRect(ex, eyeY - 2, 5, 6); ctx.fillRect(ex + 10, eyeY - 2, 5, 6);
                } else if (emo === 'shocked') {
                    eyeY -= 4;
                    ctx.fillRect(ex, eyeY, 5, 12); ctx.fillRect(ex + 10, eyeY, 5, 12);
                } else if (emo === 'serious') {
                    ctx.fillRect(ex, eyeY, 5, 6); ctx.fillRect(ex + 10, eyeY, 5, 6);
                } else if (emo === 'confused') {
                    eyeY -= 2; eyeXOffset = (this.dir === 1 ? 2 : -2);
                    ctx.fillRect(ex + eyeXOffset, eyeY, 5, 8); ctx.fillRect(ex + 10 + eyeXOffset, eyeY, 5, 8);
                } else {
                    ctx.fillRect(ex, eyeY, 5, 8); ctx.fillRect(ex + 10, eyeY, 5, 8);
                }
            } else { 
                ctx.fillRect(ex, eyeY + 4, 5, 2); ctx.fillRect(ex + 10, eyeY + 4, 5, 2); 
            }
            ctx.restore();
        }
        ctx.restore();
    }
}