/**
 * 4. SISTEMA DE INTERFACE
 */
class UISystem {
    constructor() {
        this.el = { 
            mainMenu: document.getElementById('screen-main'), 
            saves: document.getElementById('screen-saves'),
            modalDelete: document.getElementById('modal-delete'),
            stages: document.getElementById('screen-stages'), 
            settings: document.getElementById('screen-settings'), 
            pause: document.getElementById('screen-pause'), 
            hud: document.getElementById('hud'), 
            controls: document.getElementById('controls'), 
            barHp: document.getElementById('bar-hp'), 
            barStamina: document.getElementById('bar-stamina'), 
            coreFill: document.getElementById('core-fill'), 
            coreContainer: document.getElementById('core-container'),
            textRegen: document.getElementById('text-regen'), 
            btnPause: document.getElementById('btn-pause'), 
            btnInteract: document.getElementById('btn-interact'), 
            msgOverlay: document.getElementById('msg-overlay'), 
            fpsCounter: document.getElementById('fps-counter'),
            coordsCounter: document.getElementById('coords-counter'),
            btnToggleFps: document.getElementById('btn-toggle-fps'),
            btnSettingsFps: document.getElementById('btn-settings-fps'),
            btnToggleFullscreen: document.getElementById('btn-toggle-fullscreen'), 
            btnSettingsFullscreen: document.getElementById('btn-settings-fullscreen'),
            btnToggleDevMode: document.getElementById('btn-toggle-devmode'),
            btnSettingsDevMode: document.getElementById('btn-settings-devmode'),
            btnDown: document.getElementById('ctrl-down'),
            crystalCount: document.getElementById('crystal-count'),
            keyUi: document.getElementById('key-ui'), 
            keyCount: document.getElementById('key-count') 
        };
        this.interactTarget = null;
        this.slotToDelete = null;

        // true depois que a senha correta for digitada uma vez
        this._optionsUnlocked = false;
        this._passwordCallback = null;
        this._createPasswordModal();
    }

    // ==========================================
    // MÓDULO: MODAL DE SENHA ÚNICA
    // ==========================================

    _createPasswordModal() {
        const modal = document.createElement('div');
        modal.id = 'modal-password';
        modal.style.cssText = `
            display: none;
            position: fixed;
            top: 0; left: 0;
            width: 100%; height: 100%;
            background: rgba(0,0,0,0.85);
            z-index: 9999;
            justify-content: center;
            align-items: center;
        `;

        modal.innerHTML = `
            <div style="
                background: #0d0d1a;
                border: 2px solid #7B2FBE;
                border-radius: 12px;
                padding: 32px 28px;
                min-width: 280px;
                max-width: 340px;
                width: 90%;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 18px;
                box-shadow: 0 0 30px #7B2FBE88;
                font-family: monospace;
            ">
                <div style="color:#c084fc; font-size:15px; font-weight:bold; letter-spacing:2px; text-align:center;">
                    🔒 ACESSO RESTRITO
                </div>
                <div id="pw-label" style="color:#aaa; font-size:12px; text-align:center; letter-spacing:1px;">
                    Digite a senha para desbloquear
                </div>
                <input
                    id="pw-input"
                    type="password"
                    maxlength="20"
                    placeholder="••••••"
                    style="
                        background: #1a1a2e;
                        border: 1.5px solid #7B2FBE;
                        border-radius: 6px;
                        color: #fff;
                        font-family: monospace;
                        font-size: 18px;
                        letter-spacing: 4px;
                        padding: 10px 16px;
                        text-align: center;
                        width: 100%;
                        box-sizing: border-box;
                        outline: none;
                    "
                />
                <div id="pw-error" style="
                    color: #ED254E;
                    font-size: 12px;
                    min-height: 16px;
                    text-align: center;
                    letter-spacing: 1px;
                "></div>
                <div style="display:flex; gap:12px; width:100%;">
                    <button id="pw-cancel" style="
                        flex: 1;
                        background: #1a1a2e;
                        border: 1.5px solid #555;
                        border-radius: 6px;
                        color: #aaa;
                        font-family: monospace;
                        font-size: 13px;
                        padding: 10px;
                        cursor: pointer;
                        letter-spacing: 1px;
                    ">CANCELAR</button>
                    <button id="pw-confirm" style="
                        flex: 1;
                        background: #7B2FBE;
                        border: none;
                        border-radius: 6px;
                        color: #fff;
                        font-family: monospace;
                        font-size: 13px;
                        font-weight: bold;
                        padding: 10px;
                        cursor: pointer;
                        letter-spacing: 1px;
                    ">CONFIRMAR</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const confirmBtn = document.getElementById('pw-confirm');
        const cancelBtn  = document.getElementById('pw-cancel');
        const input      = document.getElementById('pw-input');
        const errorEl    = document.getElementById('pw-error');

        const tryConfirm = () => {
            if (input.value === 'lord26') {
                // Guarda o callback em variável local ANTES de qualquer outra coisa
                const cb = this._passwordCallback;
                this._passwordCallback = null;
                modal.style.display = 'none';
                input.value = '';
                errorEl.innerText = '';
                input.style.borderColor = '#7B2FBE';
                if (typeof cb === 'function') cb();
            } else {
                errorEl.innerText = 'SENHA INCORRETA!';
                input.value = '';
                input.style.borderColor = '#ED254E';
                setTimeout(() => {
                    errorEl.innerText = '';
                    input.style.borderColor = '#7B2FBE';
                }, 1500);
            }
        };

        const doCancel = () => {
            this._passwordCallback = null;
            modal.style.display = 'none';
            input.value = '';
            errorEl.innerText = '';
            input.style.borderColor = '#7B2FBE';
        };

        confirmBtn.addEventListener('mousedown', tryConfirm);
        confirmBtn.addEventListener('touchstart', (e) => { e.preventDefault(); tryConfirm(); }, { passive: false });
        cancelBtn.addEventListener('mousedown', doCancel);
        cancelBtn.addEventListener('touchstart', (e) => { e.preventDefault(); doCancel(); }, { passive: false });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') tryConfirm();
            if (e.key === 'Escape') doCancel();
        });
    }

    _openPasswordModal(label, callback) {
        const modal   = document.getElementById('modal-password');
        const input   = document.getElementById('pw-input');
        const errorEl = document.getElementById('pw-error');
        const labelEl = document.getElementById('pw-label');
        if (!modal) return;
        labelEl.innerText = label || 'Digite a senha para desbloquear';
        input.value = '';
        input.style.borderColor = '#7B2FBE';
        errorEl.innerText = '';
        this._passwordCallback = callback;
        modal.style.display = 'flex';
        setTimeout(() => input.focus(), 100);
    }

    // ==========================================
    // DESBLOQUEIO ÚNICO
    // Senha pedida só uma vez — depois libera FPS, FASES e ADM livremente
    // ==========================================

    _tryUnlock(actionAfterUnlock) {
        if (this._optionsUnlocked) {
            // Já desbloqueado: executa a ação direto, sem pedir senha
            actionAfterUnlock();
            return;
        }
        // Primeira vez: pede a senha e marca como desbloqueado ao acertar
        this._openPasswordModal('SENHA PARA DESBLOQUEAR AS OPÇÕES:', () => {
            this._optionsUnlocked = true;
            actionAfterUnlock();
        });
    }

    // Alterna o Modo ADM
    toggleDevMode() {
        this._tryUnlock(() => {
            if (typeof State !== 'undefined') {
                State.devMode = !State.devMode;
                const text = `MODO ADM: ${State.devMode ? 'SIM' : 'NÃO'}`;
                if(this.el.btnSettingsDevMode) this.el.btnSettingsDevMode.querySelector('span').innerText = text;
                if(this.el.btnToggleDevMode)   this.el.btnToggleDevMode.querySelector('span').innerText = text;
                if(this.el.btnDown) this.el.btnDown.style.display = State.devMode ? 'flex' : 'none';
            }
        });
    }
    
    init() {
        this.initStatsUI();

        this.setupButton('btn-start', () => {
            this.renderSaveSlots();
            this.showScreen('saves');
        }); 
        this.setupButton('btn-saves-back', () => this.showScreen('mainMenu'));
        
        this.setupButton('btn-delete-cancel', () => {
            this.el.modalDelete.classList.add('hidden');
        });
        
        this.setupButton('btn-delete-confirm', () => {
            if (this.slotToDelete) {
                Audio.playSFX('death');
                SaveSystem.deleteSlot(this.slotToDelete);
                this.slotToDelete = null;
                this.el.modalDelete.classList.add('hidden');
                this.renderSaveSlots();
            }
        });

        // BOTÃO FASES AGORA EXIGE SENHA
        this.setupButton('btn-stages', () => {
            this._tryUnlock(() => {
                this.showScreen('stages');
            });
        });

        this.setupButton('btn-settings', () => this.showScreen('settings')); 
        this.setupButton('btn-back', () => this.showScreen('mainMenu')); 
        this.setupButton('btn-settings-back', () => this.showScreen('mainMenu')); 
        
        this.setupButton('btn-fase1', () => this.startGame(1)); 
        this.setupButton('btn-fase2', () => this.startGame(2)); 
        
        this.setupButton('btn-pause', () => this.togglePause()); 
        this.setupButton('btn-resume', () => this.togglePause());
        this.setupButton('btn-quit', () => this.quitToMenu()); 
        this.setupButton('btn-interact', () => { Engine.checkInteraction(); }, true);
        
        // MOSTRAR DADOS (FPS) — senha pedida só na primeira vez
        const toggleFpsLogic = () => {
            this._tryUnlock(() => {
                State.showFPS = !State.showFPS;
                const fpsText = `MOSTRAR DADOS: ${State.showFPS ? 'SIM' : 'NÃO'}`;
                if(this.el.btnToggleFps)   this.el.btnToggleFps.querySelector('span').innerText = fpsText;
                if(this.el.btnSettingsFps) this.el.btnSettingsFps.querySelector('span').innerText = fpsText;
                if (State.showFPS) {
                    this.el.fpsCounter.classList.remove('hidden');
                    if(this.el.coordsCounter) this.el.coordsCounter.classList.remove('hidden');
                } else {
                    this.el.fpsCounter.classList.add('hidden');
                    if(this.el.coordsCounter) this.el.coordsCounter.classList.add('hidden');
                }
            });
        };

        this.setupButton('btn-toggle-fps', toggleFpsLogic);
        this.setupButton('btn-settings-fps', toggleFpsLogic); 

        // BOTÕES MODO ADM
        const devTextInit = `MODO ADM: ${typeof State !== 'undefined' && State.devMode ? 'SIM' : 'NÃO'}`;
        if(this.el.btnSettingsDevMode) this.el.btnSettingsDevMode.querySelector('span').innerText = devTextInit;
        if(this.el.btnToggleDevMode)   this.el.btnToggleDevMode.querySelector('span').innerText = devTextInit;

        this.setupButton('btn-settings-devmode', () => this.toggleDevMode());
        if (this.el.btnToggleDevMode) this.setupButton('btn-toggle-devmode', () => this.toggleDevMode());

        const fsTextInit = `TELA CHEIA: ${State.fullscreen ? 'SIM' : 'NÃO'}`;
        if(this.el.btnSettingsFullscreen) this.el.btnSettingsFullscreen.querySelector('span').innerText = fsTextInit;
        if(this.el.btnToggleFullscreen)   this.el.btnToggleFullscreen.querySelector('span').innerText = fsTextInit;

        const toggleFullscreenLogic = () => {
            State.fullscreen = !State.fullscreen;
            if (State.fullscreen) {
                if (document.documentElement.requestFullscreen) {
                    document.documentElement.requestFullscreen().catch(err => console.log(err));
                }
            } else {
                if (document.exitFullscreen && document.fullscreenElement) {
                    document.exitFullscreen().catch(err => console.log(err));
                }
            }
            if (Engine && typeof Engine.resize === 'function') { Engine.resize(); }
            const fsText = `TELA CHEIA: ${State.fullscreen ? 'SIM' : 'NÃO'}`;
            if(this.el.btnSettingsFullscreen) this.el.btnSettingsFullscreen.querySelector('span').innerText = fsText;
            if(this.el.btnToggleFullscreen)   this.el.btnToggleFullscreen.querySelector('span').innerText = fsText;
        };

        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement && State.fullscreen) {
                State.fullscreen = false;
                if (Engine && typeof Engine.resize === 'function') Engine.resize(); 
                const fsText = `TELA CHEIA: NÃO`;
                if(this.el.btnSettingsFullscreen) this.el.btnSettingsFullscreen.querySelector('span').innerText = fsText;
                if(this.el.btnToggleFullscreen)   this.el.btnToggleFullscreen.querySelector('span').innerText = fsText;
            }
        });

        this.setupButton('btn-settings-fullscreen', toggleFullscreenLogic);
        if (this.el.btnToggleFullscreen) this.setupButton('btn-toggle-fullscreen', toggleFullscreenLogic);

        Audio.init();
        if (State.current === 'MENU') { Audio.startMenuBGM(); }

        const unlockAudio = () => {
            Audio.resumeAudio();
            if (State.fullscreen && document.documentElement.requestFullscreen && !document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(err => console.log(err));
            }
            document.removeEventListener('pointerdown', unlockAudio);
            document.removeEventListener('keydown', unlockAudio);
            document.removeEventListener('touchstart', unlockAudio);
        };
        document.addEventListener('pointerdown', unlockAudio);
        document.addEventListener('keydown', unlockAudio);
        document.addEventListener('touchstart', unlockAudio);
    }
    
    // ==========================================
    // MÓDULO: ESTATÍSTICAS E HUD TECNOLÓGICO
    // ==========================================
    initStatsUI() {
        this.el.btnStats = document.getElementById('btn-stats');
        this.el.screenStats = document.getElementById('screen-stats');
        this.el.btnCloseStats = document.getElementById('btn-close-stats');
        
        this.statElements = {
            hp:  { fill: document.getElementById('stat-fill-hp'),  val: document.getElementById('stat-val-hp') },
            st:  { fill: document.getElementById('stat-fill-st'),  val: document.getElementById('stat-val-st') },
            en:  { fill: document.getElementById('stat-fill-en'),  val: document.getElementById('stat-val-en') },
            str: { fill: document.getElementById('stat-fill-str'), val: document.getElementById('stat-val-str') },
            def: { fill: document.getElementById('stat-fill-def'), val: document.getElementById('stat-val-def') },
            spd: { fill: document.getElementById('stat-fill-spd'), val: document.getElementById('stat-val-spd') }
        };

        this.setupButton('btn-stats', () => this.openStatsPanel(), true);
        this.setupButton('btn-close-stats', () => this.closeStatsPanel(), true);
    }

    openStatsPanel() {
        if (State.current !== 'PLAY') return; 
        State.current = 'PAUSED'; 
        Audio.pauseBGM(); 
        this.el.controls.classList.remove('visible'); 
        this.el.btnInteract.style.display = 'none';
        Object.values(this.statElements).forEach(el => el.fill.style.width = '0%');
        this.el.screenStats.classList.remove('hidden');

        const p = Engine.player;
        const capStr = 50, capDef = 50, capSpd = 200; 
        const str = p.strength || 15;
        const def = p.defense || 10;
        const spd = Math.floor((p.speed || 11.0) * 10); 

        setTimeout(() => {
            this.updateStatBar('hp', p.hp, p.maxHp);
            this.updateStatBar('st', p.stamina, p.maxStamina);
            this.updateStatBar('en', p.energy, p.maxEnergy);
            this.updateStatBar('str', str, capStr, str);
            this.updateStatBar('def', def, capDef, def);
            this.updateStatBar('spd', spd, capSpd, spd);
        }, 50);
    }

    updateStatBar(key, val, maxVal, displayVal = null) {
        if (!this.statElements[key]) return;
        let percentage = Math.max(0, Math.min(100, (val / maxVal) * 100));
        this.statElements[key].fill.style.width = `${percentage}%`;
        this.statElements[key].val.innerText = Math.floor(displayVal !== null ? displayVal : val);
    }

    closeStatsPanel() {
        this.el.screenStats.classList.add('hidden');
        if(window.innerHeight <= window.innerWidth) { 
            State.current = 'PLAY'; 
            Audio.resumeBGM(); 
            this.el.btnPause.classList.remove('hidden'); 
            this.checkMobileControls(); 
            Engine.lastFrameTime = performance.now(); 
            Engine.accumulator = 0; 
            Engine.loop(performance.now()); 
        }
    }

    setupButton(id, callback, playSound = true) {
        let btn = document.getElementById(id); if(!btn) return;
        let act = (e) => {
            if(e && e.cancelable && e.type !== 'touchend') e.preventDefault();
            if(btn.classList.contains('btn-pressed')) return;
            Audio.init(); if (playSound) Audio.playUI(); 
            btn.classList.add('btn-pressed'); setTimeout(() => { btn.classList.remove('btn-pressed'); callback(); }, 150); 
        };
        btn.addEventListener('touchstart', act, {passive: false}); btn.addEventListener('mousedown', act);
    }
    
    showScreen(screenName) { 
        this.el.mainMenu.classList.add('hidden'); 
        this.el.stages.classList.add('hidden'); 
        this.el.settings.classList.add('hidden'); 
        this.el.pause.classList.add('hidden');
        if (this.el.saves) this.el.saves.classList.add('hidden');
        if (screenName && this.el[screenName]) this.el[screenName].classList.remove('hidden'); 
    }

    renderSaveSlots() {
        const container = document.getElementById('save-slots-container');
        if (!container) return;
        container.innerHTML = '';
        
        for (let i = 1; i <= 4; i++) {
            let data = SaveSystem.getSlotData(i);
            let slot = document.createElement('div');
            slot.className = 'save-slot';
            
            if (data) {
                slot.classList.add('has-save');
                let worldName = "Mundo " + data.world;
                let levelName = "Fase " + data.level;
                
                if (typeof worlds !== 'undefined') {
                    let w = worlds.find(wo => wo.id === data.world);
                    if (w) worldName = w.name;
                }
                if (typeof levels !== 'undefined') {
                    let l = levels.find(le => le.id === data.level);
                    if (l) levelName = l.name;
                }

                slot.innerHTML = `
                    <div class="slot-info">
                        <div class="slot-title">${worldName} - ${levelName}</div>
                        <div class="slot-time">Tempo de Jogo: ${SaveSystem.formatTime(data.playtime || 0)}</div>
                    </div>
                    <div class="btn-delete" data-slot="${i}">❌</div>
                `;
                
                slot.onclick = (e) => {
                    if (e.target.classList.contains('btn-delete')) {
                        Audio.playSFX('playerHit');
                        this.slotToDelete = i;
                        this.el.modalDelete.classList.remove('hidden');
                    } else {
                        Audio.playUI();
                        slot.classList.add('btn-pressed');
                        setTimeout(() => {
                            slot.classList.remove('btn-pressed');
                            this.loadGameFromSlot(i);
                        }, 150);
                    }
                };
            } else {
                slot.classList.add('empty-save');
                slot.innerHTML = `
                    <div class="slot-new">+ Novo Jogo</div>
                `;
                slot.onclick = () => {
                    Audio.playUI();
                    slot.classList.add('btn-pressed');
                    setTimeout(() => {
                        slot.classList.remove('btn-pressed');
                        this.loadGameFromSlot(i, true);
                    }, 150);
                };
            }
            container.appendChild(slot);
        }
    }

    loadGameFromSlot(slotId, isNew = false) {
        Audio.stopMenuBGM();
        let data = SaveSystem.load(slotId);
        State.playtime = data.playtime || 0;
        State.lastTimeUpdate = performance.now();
        let targetLevel = data.level;
        
        if (isNew) {
            targetLevel = 1;
            SaveSystem.save(1, 1, 0); 
            State.activeCheckpoint = null;
            State.checkpoints.forEach(cp => cp.active = false);
        } else {
            if (data.checkpoint) {
                State.activeCheckpoint = data.checkpoint;
                State.checkpoints.forEach(cp => {
                    if (cp.x === data.checkpoint.x) cp.active = true;
                    else cp.active = false;
                });
            } else {
                State.activeCheckpoint = null;
                State.checkpoints.forEach(cp => cp.active = false);
            }
        }
        
        if (targetLevel === 1 && !State.activeCheckpoint && isNew) {
            IntroCutscene.start(); 
            Engine.lastFrameTime = performance.now();
            Engine.loop(performance.now());
        } else {
            IntroCutscene.active = false;
            IntroCutscene.layerEl.classList.add('hidden');
            this.showScreen(null); 
            Audio.startBGM();
            Engine.loadLevel(targetLevel, false); 
            Engine.lastFrameTime = performance.now();
            Engine.loop(performance.now());
        }
    }
    
    startGame(forceLevelId = null) { 
        Audio.stopMenuBGM();
        let targetLevel = forceLevelId;
        let savedData = null;
        
        if (!targetLevel) {
            if(!SaveSystem.currentSlot) SaveSystem.currentSlot = 1;
            savedData = SaveSystem.load(SaveSystem.currentSlot);
            targetLevel = savedData.level;
        }

        if (savedData && savedData.checkpoint && !forceLevelId) {
            State.activeCheckpoint = savedData.checkpoint;
            State.checkpoints.forEach(cp => {
                if (cp.x === savedData.checkpoint.x) cp.active = true;
            });
        } else if (forceLevelId) {
            State.activeCheckpoint = null;
            State.checkpoints.forEach(cp => cp.active = false);
        }

        if (targetLevel === 1 && !State.activeCheckpoint) {
            IntroCutscene.start(); 
            Engine.lastFrameTime = performance.now();
            Engine.loop(performance.now());
        } else {
            IntroCutscene.active = false;
            IntroCutscene.layerEl.classList.add('hidden');
            this.showScreen(null); 
            Audio.startBGM();
            Engine.loadLevel(targetLevel, false); 
            Engine.lastFrameTime = performance.now();
            Engine.loop(performance.now());
        }
    }
    
    checkMobileControls() { if ('ontouchstart' in window || navigator.maxTouchPoints > 0) this.el.controls.classList.add('visible'); }
    
    togglePause() {
        if (State.current === 'INTRO_CUTSCENE') return; 
        document.querySelectorAll('.btn-pressed').forEach(el => el.classList.remove('btn-pressed'));
        for (let key in Input.keys) Input.keys[key] = false;
        
        if (State.current === 'PLAY') {
            State.current = 'PAUSED'; 
            Audio.pauseBGM(); 
            this.el.pause.classList.remove('hidden'); 
            this.el.btnPause.classList.add('hidden'); 
            this.el.controls.classList.remove('visible'); 
            this.el.btnInteract.style.display = 'none'; 
            Audio.updateAmbient(Engine.player.x); 
        } else if (State.current === 'PAUSED') {
            if(window.innerHeight > window.innerWidth) return; 
            if (this.el.screenStats && !this.el.screenStats.classList.contains('hidden')) {
                this.closeStatsPanel();
                return;
            }
            State.current = 'PLAY'; 
            Audio.resumeBGM(); 
            this.el.pause.classList.add('hidden'); 
            this.el.btnPause.classList.remove('hidden'); 
            this.checkMobileControls(); 
            Engine.lastFrameTime = performance.now(); 
            Engine.accumulator = 0; 
            Engine.loop(performance.now()); 
        }
    }
    
    quitToMenu() { 
        State.current = 'MENU'; 
        IntroCutscene.active = false; 
        IntroCutscene.layerEl.classList.add('hidden'); 
        this.el.pause.classList.add('hidden'); 
        if(this.el.screenStats) this.el.screenStats.classList.add('hidden');
        this.el.hud.classList.remove('visible'); 
        this.el.controls.classList.remove('visible'); 
        this.showScreen('mainMenu'); 
        State.checkpoints.forEach(cp => cp.active = false); 
        State.activeCheckpoint = null; 
        Audio.stopBGM(); 
        Audio.stopIntroBGM(); 
        Audio.stopIntroEngine(); 
        Audio.startMenuBGM(); 
        Backgrounds.reset('surface'); 
    }
    
    showWinScreen(callback) { 
        this.el.msgOverlay.style.display = 'block'; 
        this.el.controls.classList.remove('visible'); 
        this.el.btnInteract.style.display = 'none'; 
        this.el.btnPause.classList.add('hidden'); 
        setTimeout(() => { 
            this.el.msgOverlay.style.display = 'none'; 
            this.el.hud.classList.remove('visible'); 
            callback(); 
        }, 4000); 
    }
    
    updateHUD(hp, stamina, energy, maxStamina, maxEnergy, staminaCost, energyCost, isHealing, isPoisoned) {
        this.el.barHp.style.width = Math.max(0, hp) + '%';
        if(isPoisoned) {
            this.el.barHp.style.backgroundColor = Config.colors.toxic; this.el.barHp.style.boxShadow = `0 0 10px ${Config.colors.toxic}`;
            this.el.textRegen.classList.remove('hidden'); this.el.textRegen.classList.add('toxic-warn'); this.el.textRegen.innerText = "ENVENENADO!";
        } else {
            this.el.barHp.style.backgroundColor = Config.colors.danger; this.el.barHp.style.boxShadow = 'none';
            this.el.textRegen.classList.remove('toxic-warn'); this.el.textRegen.innerText = "FOCANDO..."; this.el.textRegen.classList.toggle('hidden', !isHealing);
        }
        this.el.barStamina.style.width = Math.max(0, stamina) + '%'; this.el.barStamina.classList.toggle('stamina-low', stamina < staminaCost);
        this.el.coreFill.style.height = Math.max(0, (energy / maxEnergy) * 100) + '%';
        if (energy >= energyCost) { this.el.coreContainer.classList.add('ready'); } else { this.el.coreContainer.classList.remove('ready'); }
        
        if (this.el.crystalCount && typeof Engine !== 'undefined' && Engine.player) {
            this.el.crystalCount.innerText = Engine.player.crystals || 0;
        }

        if (this.el.keyUi && this.el.keyCount && typeof Engine !== 'undefined' && Engine.player) {
            if (Engine.player.keys && Engine.player.keys > 0) {
                this.el.keyUi.style.display = 'flex';
                this.el.keyCount.innerText = Engine.player.keys;
            } else {
                this.el.keyUi.style.display = 'none';
            }
        }

        if (typeof State !== 'undefined') {
            let devEl = document.getElementById('dev-mode-overlay');
            if (State.devMode) {
                if (!devEl) {
                    devEl = document.createElement('div');
                    devEl.id = 'dev-mode-overlay';
                    devEl.innerText = 'ADM MODE ON';
                    devEl.style.cssText = 'position: absolute; top: 65px; right: 5px; color: #ED254E; font-size: 14px; font-family: monospace; font-weight: bold; pointer-events: none; z-index: 300; text-shadow: 1px 1px 2px #000, 0 0 8px #ED254E; background: rgba(0,0,0,0.5); padding: 4px 8px; border-radius: 4px; border: 1px solid #ED254E;';
                    let uiLayer = document.getElementById('ui-layer');
                    if(uiLayer) uiLayer.appendChild(devEl);
                } else {
                    devEl.style.display = 'block';
                }
            } else if (devEl) {
                devEl.style.display = 'none';
            }
        }
    }
    
    updateInteractButton(show, text = "", targetX = 0, targetY = 0) { 
        this.el.btnInteract.style.display = show ? 'block' : 'none'; 
        if(show) { this.el.btnInteract.innerText = text; this.interactTarget = {x: targetX, y: targetY}; } else { this.interactTarget = null; }
    }
}