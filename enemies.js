class Enemy {
    constructor(x, y, fly = false, isAlpha = false) { 
        this.x = x; this.y = y; 
        this.fly = fly; 
        this.isAlpha = isAlpha;
        
        // 840 HP = Exatamente 14 ataques do jogador (que causa 60 de dano por golpe)
        this.hp = isAlpha ? 840 : (fly ? 60 : 100); 
        
        // Ajustes de Hitbox e Física independentes de escala
        this.feetOffset = isAlpha ? 180 : 30;
        this.hitRadius = isAlpha ? 140 : 45;
        this.damage = isAlpha ? 40 : 15;

        this.vx = 0; this.vy = 0; 
        this.angle = Math.random() * Math.PI * 2; 
        this.attackTimer = Math.random() * 100 + 50; 
        this.stepTimer = 0; 
        this.animTime = Math.random() * 100;
        this.blinkTime = 0;
        this.breathTimer = Math.random() * 100; // NOVO: Timer da respiração do Alfa
        
        // IA e Estados Terrestres
        this.state = 'patrol'; 
        this.patrolDir = Math.random() > 0.5 ? 1 : -1;
        this.facingDir = this.patrolDir;
        this.sightRange = this.isAlpha ? 1200 : 750; 
        this.hearingRange = this.isAlpha ? 600 : 250; 

        // Controle do drop de cristal para dropar apenas 1 vez
        this.hasDroppedCrystal = false;

        this.color = this.isAlpha ? '#3a0202' : (fly ? Config.colors.danger : (y < 0 ? '#39FF14' : Config.colors.danger));
        
        // Define se o inimigo pertence à caverna de forma estática
        this.isUndergroundEnemy = (y > 2000);
        
        if (this.color === '#39FF14') {
            this.glowColor = 'rgba(57, 255, 20, 0.4)';
        } else if (this.isAlpha) {
            this.glowColor = 'rgba(255, 0, 0, 0.8)';
        } else {
            this.glowColor = 'rgba(237, 37, 78, 0.4)';
        }
        if (this.fly) this.glowColor = 'rgba(237, 37, 78, 0.6)';
    }
    
    update(player) {
        // Drop do cristal no momento exato em que a vida zera
        if (this.hp <= 0 && !this.hasDroppedCrystal) {
            this.hasDroppedCrystal = true;
            if (typeof CrystalSystem !== 'undefined') {
                // Alfas dropam vários cristais explosivos
                let dropCount = this.isAlpha ? 12 : 1;
                for(let i = 0; i < dropCount; i++) {
                    CrystalSystem.spawn(this.x + (Math.random()-0.5)*150, this.y - (Math.random()*50));
                }
            }
        }

        let dx = player.x - this.x; let dy = player.y - this.y; let dist = Math.hypot(dx, dy);
        this.fly ? this.updateFlying(dx, dy, dist) : this.updateGround(dx, dy, dist);
        this.x += this.vx; this.y += this.vy;
        
        if (dist < this.hitRadius && player.invuln <= 0 && State.current === 'PLAY') {
            player.takeDamage(this.damage, this.x);
        }
    }
    
    updateFlying(dx, dy, dist) {
        this.animTime += 0.1; 
        if (dist < 1400) { this.vx += (dx / dist) * 0.5; this.vy += (dy / dist) * 0.5; }
        this.vx *= 0.96; this.vy *= 0.96; this.attackTimer--; this.angle += this.vx * 0.05; 
        if (this.attackTimer <= 0 && dist < 750 && State.current === 'PLAY') {
            let aimDy = (Engine.player.y + Engine.player.h / 2) - this.y; let aimDist = Math.hypot(dx, aimDy) || 1;
            Engine.projectiles.push({ x: this.x, y: this.y, vx: (dx / aimDist) * 7.5, vy: (aimDy / aimDist) * 7.5, life: 150 });
            this.attackTimer = 110; VFX.spawnHit(this.x, this.y, Config.colors.danger, 5); Audio.playSFX('fireball'); 
        }
    }
    
    updateGround(dx, dy, dist) {
        this.vy += Config.world.gravity; 
        
        let myFloorY = 700;
        let myLiquidY = 900;
        let myHoles = (typeof Engine !== 'undefined' && Engine.surfaceHoles) ? Engine.surfaceHoles : MapData.holes;

        if (this.isUndergroundEnemy && typeof Engine !== 'undefined' && Engine.underground) {
            myFloorY = Engine.underground.floorY;
            myLiquidY = Engine.underground.liquidY;
            myHoles = Engine.underground.holes || [];
        }
        
        let isHoleAt = (px) => myHoles.some(h => px > h.s && px < h.e);
        let isCurrentHole = isHoleAt(this.x);

        let heightTol = this.isAlpha ? 500 : 250;
        let sameHeight = Math.abs(dy) < heightTol;
        let dirToPlayer = dx > 0 ? 1 : -1;
        
        let canSee = dist < this.sightRange && sameHeight && this.facingDir === dirToPlayer;
        let canHear = dist < this.hearingRange;

        if (State.current === 'PLAY' && Engine.player.hp > 0 && Engine.player.invuln <= 0) {
            // NOVO: Controle da respiração do Alfa (Com limite de distância)
            if (this.isAlpha) {
                this.breathTimer--;
                if (this.breathTimer <= 0) {
                    if (dist < 1200) {
                        Audio.playMonster('alpha_breathe');
                    }
                    this.breathTimer = 180 + Math.random() * 120; // Respira a cada ~3-5 segundos
                }
            }

            if (this.state === 'patrol') {
                if (canSee || canHear) {
                    this.state = 'chase'; 
                    this.facingDir = dirToPlayer; 
                }
            } else if (this.state === 'chase') {
                if (dist > this.sightRange + 300 || !sameHeight) {
                    this.state = 'patrol'; 
                    this.patrolDir = this.facingDir;
                }
            }
        }

        let moveDir = 0;
        let accel = 0;
        let maxSpeed = 0;

        if (this.state === 'chase') {
            moveDir = dirToPlayer;
            this.facingDir = moveDir; 
            // Alfa: Velocidade original reduzida em exatos 5% + nova redução de 3% (Total = 0.582 de aceleração e 9.95 de velocidade máxima)
            accel = this.isAlpha ? 0.582 : 0.55;     
            maxSpeed = this.isAlpha ? 9.95 : 9.39; 
        } else {
            moveDir = this.patrolDir;
            this.facingDir = moveDir;
            // Alfa: Velocidade original reduzida em exatos 5% + nova redução de 3% (Total = 0.1358 de aceleração e 2.07 de velocidade máxima)
            accel = this.isAlpha ? 0.1358 : 0.13;    
            maxSpeed = this.isAlpha ? 2.07 : 1.95; 
        }

        let edgeCheck = this.isAlpha ? 160 : 70;
        let nextX = this.x + moveDir * edgeCheck;
        
        let safeToWalk = !isHoleAt(nextX);
        if (!safeToWalk && typeof Engine !== 'undefined') {
            for (let i = 0; i < Engine.platforms.length; i++) {
                let p = Engine.platforms[i];
                let pTol = this.isAlpha ? 250 : 200;
                if (p.x > this.x + pTol || p.x + p.w < this.x - pTol) continue; 
                
                if (nextX > p.x && nextX < p.x + p.w && Math.abs((this.y + this.feetOffset) - p.y) < 40) {
                    safeToWalk = true; break;
                }
            }
        }

        if (safeToWalk) {
            this.vx += moveDir * accel;
            if (Math.abs(this.vx) > maxSpeed) {
                this.vx = Math.sign(this.vx) * maxSpeed;
            }
        } else {
            this.vx *= 0.45; 
            if (this.state === 'patrol') {
                this.patrolDir *= -1; 
                this.facingDir = this.patrolDir;
            }
        }

        if (!safeToWalk || moveDir === 0) {
            this.vx *= 0.9;
        }
        
        let isMoving = Math.abs(this.vx) > 0.5;
        let isRunning = this.state === 'chase' && isMoving;
        
        let speedMult = isRunning ? 0.45 : (isMoving ? 0.2 : 0.05);
        this.animTime += speedMult;

        this.blinkTime--;
        if (this.blinkTime <= 0) {
            this.blinkTime = Math.random() * 100 + 30;
        }
        
        // MODIFICADO: Passos chamam o som de acordo com a distância
        if (isMoving && this.y + this.feetOffset >= myFloorY) { 
            this.stepTimer++; 
            let stepLimit = isRunning ? 9 : 19; 
            if (this.stepTimer > stepLimit) { 
                if (dist < 1200) {
                    Audio.playMonster(this.isAlpha ? 'alpha_step' : 'ground_step'); 
                    if (this.isAlpha && isRunning) State.camera.shake = 8; // Tremor de tela ao correr
                }
                this.stepTimer = 0; 
            } 
        } else { 
            this.stepTimer = 0; 
        }
        
        // COLISÃO COM O CHÃO COM A NOVA HITBOX
        if (this.y + this.feetOffset > myFloorY && !isCurrentHole) {
            this.y = myFloorY - this.feetOffset; this.vy = 0; 
            let landingX = this.x + moveDir * (this.isAlpha ? 250 : 150); 
            let jumpSafe = !isHoleAt(landingX);
            if (this.state === 'chase' && dist < 800 && Math.random() < 0.03 && !isHoleAt(nextX) && jumpSafe && State.current === 'PLAY') {
                this.vy = this.isAlpha ? -18 : -15; 
            }
        } else if (isCurrentHole && this.y + this.feetOffset > myLiquidY) { 
            if(this.hp > 0) { VFX.spawnHit(this.x, myLiquidY, Config.colors.toxic, 25); Audio.playSFX('splash'); this.hp = 0; } 
        }
        
        if (this.y + this.feetOffset > myFloorY + 5) { 
            let hole = myHoles.find(h => this.x > h.s && this.x < h.e); 
            if (hole) { 
                let bound = this.isAlpha ? 80 : 15;
                if (this.x - bound < hole.s) { this.x = hole.s + bound; this.vx = 0; } 
                if (this.x + bound > hole.e) { this.x = hole.e - bound; this.vx = 0; } 
            } 
        }
        
        if (typeof Engine !== 'undefined') {
            for (let i = 0; i < Engine.platforms.length; i++) {
                let p = Engine.platforms[i];
                let pTol = this.isAlpha ? 200 : 100;
                if (this.x < p.x - pTol || this.x > p.x + p.w + pTol) continue;
                if (this.vy > 0 && this.y + this.feetOffset >= p.y && this.y + this.feetOffset <= p.y + 30 && this.x + 10 > p.x && this.x - 10 < p.x + p.w) { 
                    this.y = p.y - this.feetOffset; this.vy = 0; break; 
                }
            }
        }
    }
    
    drawAlpha(ctx) {
        let isMoving = Math.abs(this.vx) > 0.5;
        let isRunning = this.state === 'chase' && isMoving;
        
        let floorLevel = this.isUndergroundEnemy ? (typeof Engine !== 'undefined' && Engine.underground ? Engine.underground.floorY : 3700) : 700;
        let inAir = this.vy !== 0 && this.y + this.feetOffset < floorLevel - 5;
        
        if (typeof Backgrounds !== 'undefined') {
            let glowCache = Backgrounds.getGlowCache('#FF0000');
            ctx.globalAlpha = 0.6 + Math.sin(this.animTime * 0.5) * 0.2;
            ctx.drawImage(glowCache, this.x - 250, this.y - 250, 500, 500);
            ctx.globalAlpha = 1.0;
        }

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(this.facingDir, 1);
        
        let tilt = isRunning ? 0.2 : (isMoving ? 0.05 : 0);
        ctx.rotate(tilt);
        
        let breath = Math.sin(this.animTime) * (isRunning ? 6 : 3);
        
        // ==========================================
        // PERNAS PIXEL ART COM DETALHES DE CARNE E ESPINHOS
        // ==========================================
        let leg1X = -50; let leg1Y = this.feetOffset - 100; 
        let leg2X = 30;  let leg2Y = this.feetOffset - 100; 
        
        if (inAir) {
            if (this.vy < 0) {
                leg1X -= 20; leg1Y -= 25;
                leg2X += 50; leg2Y -= 90;
            } else {
                leg1X -= 70; leg1Y -= 90;
                leg2X += 30; leg2Y -= 10;
            }
        } else if (isMoving) {
            let stride = isRunning ? 60 : 30; 
            let lift = isRunning ? 30 : 12;
            let sin1 = Math.sin(this.animTime * 3);
            let sin2 = Math.sin(this.animTime * 3 + Math.PI);
            leg1X += sin1 * stride;
            leg2X += sin2 * stride;
            leg1Y -= Math.max(0, Math.cos(this.animTime * 3)) * lift;
            leg2Y -= Math.max(0, Math.cos(this.animTime * 3 + Math.PI)) * lift;
        }

        // --- Perna Traseira (Pixelada com Patches de Infecção) ---
        ctx.fillStyle = '#220101'; 
        ctx.fillRect(leg2X, leg2Y, 50, 100);
        ctx.fillStyle = '#5c134f'; // Roxo hematoma pixelado
        ctx.fillRect(leg2X + 5, leg2Y + 20, 20, 30);
        ctx.fillRect(leg2X + 20, leg2Y + 60, 25, 20);
        ctx.fillStyle = '#110000';
        ctx.strokeRect(leg2X, leg2Y, 50, 100);
        
        // --- Perna Dianteira (Flesh Ativo com Pústulas Amarelas e Sangue) ---
        ctx.fillStyle = '#4a0505'; 
        ctx.fillRect(leg1X, leg1Y, 55, 100);
        ctx.fillStyle = '#2d4216'; // Gangrena verde podre
        ctx.fillRect(leg1X + 10, leg1Y + 10, 25, 25);
        ctx.fillRect(leg1X + 5, leg1Y + 55, 20, 30);
        // Bolha de pus amarela pulsante na perna
        let legPus = Math.sin(this.animTime * 5) > 0 ? '#b3a11b' : '#dec314';
        ctx.fillStyle = legPus;
        ctx.fillRect(leg1X + 15, leg1Y + 35, 12, 12);
        // Sangue escorrendo da perna
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(leg1X + 20, leg1Y + 47, 4, 15);
        
        ctx.strokeStyle = '#0a0000';
        ctx.lineWidth = 5;
        ctx.strokeRect(leg1X, leg1Y, 55, 100);

        // ==========================================
        // CORPO MONSTRUOSO REPUGNANTE EM PIXEL ART MULTICAMADAS
        // ==========================================
        ctx.translate(0, breath); 

        // Silhouette Base Monstruosa
        ctx.fillStyle = '#330101'; // Tom de carne necrosada
        ctx.strokeStyle = '#0a0000'; 
        ctx.lineWidth = 6;
        
        ctx.beginPath();
        ctx.moveTo(-130, 100);
        ctx.lineTo(-160, 20);
        ctx.lineTo(-120, -50);
        ctx.lineTo(-180, -90);  
        ctx.lineTo(-100, -140);
        ctx.lineTo(-140, -220); 
        ctx.lineTo(-40, -180);
        ctx.lineTo(10, -260);   
        ctx.lineTo(60, -190);
        ctx.lineTo(140, -230);  
        ctx.lineTo(110, -120);
        ctx.lineTo(180, -60);   
        ctx.lineTo(120, 10);
        ctx.lineTo(150, 90);
        ctx.lineTo(90, 110);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // TEXTURIZAÇÃO EM PIXEL ART (Quadriculado e Mutilações Internas)
        ctx.fillStyle = '#540808'; // Carne viva exposta
        ctx.fillRect(-100, -80, 50, 60);
        ctx.fillRect(-60, -150, 40, 40);
        ctx.fillRect(10, -120, 60, 80);
        ctx.fillRect(50, -40, 50, 50);
        ctx.fillRect(-120, 10, 40, 50);

        ctx.fillStyle = '#1c0000'; // Sombra escura / Carne morta
        ctx.fillRect(-140, -30, 30, 40);
        ctx.fillRect(-40, -60, 40, 40);
        ctx.fillRect(20, -180, 30, 40);
        ctx.fillRect(100, -100, 40, 60);
        ctx.fillRect(-40, 30, 60, 40);

        // COSTELAS EXPOSTAS (Visual medonho e esquelético de criatura mutilada)
        ctx.fillStyle = '#ded7c1'; // Cor de osso podre
        for (let i = 0; i < 5; i++) {
            let ry = -110 + (i * 25);
            ctx.fillRect(-90, ry, 35, 10); 
            ctx.fillStyle = '#9c947f'; // Sombra do osso pixelado
            ctx.fillRect(-55, ry, 8, 10); 
            ctx.fillStyle = '#ded7c1';
        }

        // PÚSTULAS TÓXICAS E INFECÇÕES PULSANTES (Cintilam e mudam com a animação)
        let pBlink = Math.sin(this.animTime * 4) * 4;
        ctx.fillStyle = '#9fb319'; // Pus nojento esverdeado
        ctx.fillRect(-20, -140 + pBlink, 22, 22);
        ctx.fillRect(80, -160 - pBlink, 25, 25);
        ctx.fillStyle = '#dbe329'; // Núcleo brilhante da infecção
        ctx.fillRect(-15, -135 + pBlink, 8, 8);
        ctx.fillRect(85, -155 - pBlink, 10, 10);

        ctx.fillStyle = '#6e1182'; // Tumores roxos espalhados pelo corpo
        ctx.fillRect(110, -20 + pBlink, 18, 18);
        ctx.fillRect(-110, -110 - pBlink, 22, 22);

        // GRANDES FERIDAS ABERTAS COM SANGUE COAGULADO EM BLOCOS PIXELADOS
        ctx.fillStyle = '#ff0000'; // Sangue fresco vibrante
        ctx.fillRect(0, -20, 30, 45);
        ctx.fillRect(-50, 40, 40, 15);
        ctx.fillStyle = '#8a0000'; // Sangue escuro coagulado
        ctx.fillRect(5, -15, 18, 35);

        // ANIMAÇÃO DE GOSMA ACIDA E SANGUE ESCORRENDO (Efeito dinâmico)
        let dropY = (Math.floor(this.animTime * 5) % 30);
        ctx.fillStyle = '#ff3333';
        ctx.fillRect(15, 25 + dropY, 6, 8); 
        ctx.fillStyle = '#39FF14'; // Ácido verde escorrendo
        ctx.fillRect(-80, -30 + ((dropY + 15) % 35), 5, 10);

        // GRANDES ESPINHOS NEGROS DE QUERATINA NAS COSTAS
        ctx.fillStyle = '#140c02'; 
        // Espinho Superior
        ctx.beginPath(); ctx.moveTo(-140, -220); ctx.lineTo(-185, -265); ctx.lineTo(-120, -200); ctx.closePath(); ctx.fill();
        // Espinho Central
        ctx.beginPath(); ctx.moveTo(10, -260); ctx.lineTo(35, -315); ctx.lineTo(40, -250); ctx.closePath(); ctx.fill();
        // Espinho Traseiro
        ctx.beginPath(); ctx.moveTo(140, -230); ctx.lineTo(195, -285); ctx.lineTo(150, -190); ctx.closePath(); ctx.fill();

        ctx.restore(); 

        // ==========================================
        // ÓRBITA DO OLHO TELEGUIADO (Visual Gore, Detalhado e Grotesco)
        // ==========================================
        let eyeCenterX = this.x;
        let eyeCenterY = this.y - 80 + breath;
        
        let angleToPlayer = 0;
        if (typeof Engine !== 'undefined' && Engine.player) {
            let pX = Engine.player.x;
            let pY = Engine.player.y - 35; 
            angleToPlayer = Math.atan2(pY - eyeCenterY, pX - eyeCenterX);
        }

        // Tecido muscular ao redor da órbita ocular
        ctx.fillStyle = '#140000';
        ctx.fillRect(eyeCenterX - 60, eyeCenterY - 50, 120, 100);
        ctx.fillStyle = '#5c0404'; 
        ctx.fillRect(eyeCenterX - 55, eyeCenterY - 45, 110, 90);
        
        // Globo ocular (Amarelo icterícia infectado, com veias saltadas)
        ctx.fillStyle = '#c9be6b'; 
        ctx.fillRect(eyeCenterX - 45, eyeCenterY - 35, 90, 70);
        ctx.fillRect(eyeCenterX - 35, eyeCenterY - 42, 70, 84);

        // Veias de sangue pixeladas se ramificando na esclera amarela
        ctx.fillStyle = '#9e0202';
        ctx.fillRect(eyeCenterX - 40, eyeCenterY - 20, 15, 4);
        ctx.fillRect(eyeCenterX - 25, eyeCenterY - 24, 4, 8);
        ctx.fillRect(eyeCenterX + 25, eyeCenterY + 15, 15, 4);
        ctx.fillRect(eyeCenterX + 20, eyeCenterY + 10, 6, 6);
        ctx.fillRect(eyeCenterX - 30, eyeCenterY + 20, 12, 4);

        if (this.blinkTime > 8) {
            let maxEyeMove = 24; 
            let irisX = eyeCenterX + Math.cos(angleToPlayer) * maxEyeMove;
            let irisY = eyeCenterY + Math.sin(angleToPlayer) * maxEyeMove;

            // Íris demoníaca detalhada em degrade pixelado de fogo
            ctx.fillStyle = '#800202'; // Contorno da íris
            ctx.fillRect(irisX - 24, irisY - 24, 48, 48);
            ctx.fillStyle = '#e62200'; // Centro avermelhado vibrante
            ctx.fillRect(irisX - 18, irisY - 18, 36, 36);
            ctx.fillStyle = '#ff9900'; // Anel de fogo interno
            ctx.fillRect(irisX - 10, irisY - 10, 20, 20);
            
            // Pupila fendida vertical preta de predador
            ctx.fillStyle = '#000000';
            ctx.fillRect(irisX - 4, irisY - 16, 8, 32);
            ctx.fillRect(irisX - 6, irisY - 8, 12, 16); 

            // Brilho de humidade realista em pixel art (Glint)
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(irisX + 6, irisY - 14, 6, 6);
            ctx.fillRect(irisX + 12, irisY - 8, 3, 3);
        } else {
            // Pálpebras enrugadas e ensanguentadas fechando de forma nojenta
            ctx.fillStyle = '#2b0101';
            ctx.fillRect(eyeCenterX - 50, eyeCenterY - 25, 100, 50);
            ctx.fillStyle = '#0a0000';
            ctx.fillRect(eyeCenterX - 52, eyeCenterY - 3, 104, 6);
        }

        // MINI OLHOS EXTRAS MUTANTES (Pulsam e abrem nos cantos para amplificar o horror)
        ctx.fillStyle = '#1c0101';
        ctx.fillRect(eyeCenterX - 75, eyeCenterY - 40, 16, 16); 
        ctx.fillRect(eyeCenterX + 60, eyeCenterY + 20, 16, 16); 

        if (this.blinkTime > 15) {
            // Mini olho esquerdo abre
            ctx.fillStyle = '#ffffff'; ctx.fillRect(eyeCenterX - 72, eyeCenterY - 37, 10, 10);
            ctx.fillStyle = '#ff0044'; ctx.fillRect(eyeCenterX - 70, eyeCenterY - 35, 6, 6);
            // Mini olho direito abre
            ctx.fillStyle = '#ffffff'; ctx.fillRect(eyeCenterX + 63, eyeCenterY + 23, 10, 10);
            ctx.fillStyle = '#ff0044'; ctx.fillRect(eyeCenterX + 65, eyeCenterY + 25, 6, 6);
        }
    }

    draw(ctx) {
        if (this.isAlpha) {
            this.drawAlpha(ctx);
            return;
        }

        ctx.save(); 
        if (this.fly) { 
            ctx.translate(this.x, this.y); ctx.rotate(this.angle); 
            
            if (typeof Backgrounds !== 'undefined') {
                let glowHex = this.color === '#39FF14' ? '#39FF14' : '#ED254E';
                let glowCache = Backgrounds.getGlowCache(glowHex);
                ctx.globalAlpha = 0.6;
                ctx.drawImage(glowCache, -45, -45, 90, 90);
                ctx.globalAlpha = 1.0;
            }
            
            ctx.fillStyle = Config.colors.dark; ctx.strokeStyle = this.color; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(25, 0); ctx.lineTo(-15, 18); ctx.lineTo(-15, -18); ctx.closePath(); ctx.fill(); ctx.stroke(); 
            ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill(); 
        } else { 
            let isMoving = Math.abs(this.vx) > 0.5;
            let isRunning = this.state === 'chase' && isMoving;
            let floorLevel = this.isUndergroundEnemy ? (typeof Engine !== 'undefined' && Engine.underground ? Engine.underground.floorY : 3700) : 700;
            let inAir = this.vy !== 0 && this.y + this.feetOffset < floorLevel - 5;
            
            if (typeof Backgrounds !== 'undefined') {
                let glowHex = this.color === '#39FF14' ? '#39FF14' : '#ED254E';
                let glowCache = Backgrounds.getGlowCache(glowHex);
                ctx.globalAlpha = 0.4;
                ctx.drawImage(glowCache, this.x - 60, this.y - 60, 120, 120);
                ctx.globalAlpha = 1.0;
            }
            
            ctx.translate(this.x, this.y);
            ctx.scale(this.facingDir, 1);
            
            let tilt = isRunning && !inAir ? 0.25 : (isMoving && !inAir ? 0.05 : 0);
            ctx.rotate(tilt);
            
            let breath = Math.sin(this.animTime) * (isRunning ? 4 : 2);
            let stretch = inAir ? 8 : 0; 
            let squash = inAir ? -4 : breath; 
            
            ctx.fillStyle = this.color;
            let leg1X = -8; let leg1Y = this.feetOffset - 15;
            let leg2X = 8;  let leg2Y = this.feetOffset - 15;
            
            if (inAir) {
                if (this.vy < 0) { 
                    leg1X -= 4; leg1Y -= 5; 
                    leg2X += 10; leg2Y -= 18; 
                } else { 
                    leg1X -= 14; leg1Y -= 18; 
                    leg2X += 6; leg2Y -= 2; 
                }
            } else if (isMoving) {
                let stride = isRunning ? 20 : 10; 
                let lift = isRunning ? 10 : 4;    
                let sin1 = Math.sin(this.animTime * 3); 
                let sin2 = Math.sin(this.animTime * 3 + Math.PI);
                leg1X += sin1 * stride; 
                leg2X += sin2 * stride; 
                leg1Y -= Math.max(0, Math.cos(this.animTime * 3)) * lift; 
                leg2Y -= Math.max(0, Math.cos(this.animTime * 3 + Math.PI)) * lift;
            }

            ctx.fillRect(leg1X - 5, leg1Y, 10, 15); 
            ctx.fillRect(leg2X - 5, leg2Y, 10, 15);
            
            ctx.fillStyle = Config.colors.dark;
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 3;
            ctx.lineJoin = 'round';
            
            ctx.beginPath();
            ctx.moveTo(-25, 0 + squash);
            ctx.quadraticCurveTo(-10, -25 - stretch, 15, -20 - stretch);
            ctx.quadraticCurveTo(28, -15 - stretch, 25, 2 + squash);
            ctx.quadraticCurveTo(15, 15 + squash, -5, 15 + squash);
            ctx.quadraticCurveTo(-20, 15 + squash, -25, 0 + squash);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.moveTo(-15, -18 - stretch*0.8);
            ctx.lineTo(-10, -30 - stretch);
            ctx.lineTo(-5, -20 - stretch*0.8);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(0, -21 - stretch*0.9);
            ctx.lineTo(6, -32 - stretch);
            ctx.lineTo(12, -20 - stretch*0.8);
            ctx.fill();
            
            let eyeX = 14;
            let eyeY = -8 - stretch * 0.5 + squash * 0.2; 
            
            if (this.blinkTime > 8) {
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.ellipse(eyeX, eyeY, 5, 4, 0, 0, Math.PI*2);
                ctx.fill();
                
                ctx.fillStyle = Config.colors.white;
                ctx.beginPath();
                ctx.arc(eyeX + 1.5, eyeY - 1, 1.5, 0, Math.PI*2);
                ctx.fill();
                
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.ellipse(eyeX - 8, eyeY - 1, 3, 2.5, 0, 0, Math.PI*2);
                ctx.fill();

                if (this.state === 'chase') {
                    ctx.strokeStyle = Config.colors.dark;
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.moveTo(eyeX - 6, eyeY - 5);
                    ctx.lineTo(eyeX + 6, eyeY - 1);
                    ctx.stroke();
                }
            } else {
                ctx.strokeStyle = this.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(eyeX - 4, eyeY);
                ctx.lineTo(eyeX + 4, eyeY);
                ctx.stroke();
                
                ctx.beginPath();
                ctx.moveTo(eyeX - 10, eyeY - 1);
                ctx.lineTo(eyeX - 6, eyeY - 1);
                ctx.stroke();
            }
        }
        ctx.restore();
    }
}