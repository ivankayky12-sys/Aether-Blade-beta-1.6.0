class AudioSystem {
    constructor() {
        this.ctx = null;
        this.bgmNodes = [];
        this.ambientNodes = {};
        this.noiseBuffer = null;
        this.reverbNode = null;
        
        // Controles da cutscene
        this.bgmInterval = null;
        this.introInterval = null;
        this.lofiInterval = null;
        this.introNodes = [];
        this.introEngineOsc = null;
        this.introEngineGain = null;
        this.lofiPlaying = false;

        // Controles da Caverna (Lofi)
        this.caveBgmActive = false;
        this.caveIntervals = [];
        this.caveNodes = [];

        // Controles de Máquinas (Elevador)
        this.elevatorOsc = null;
        this.elevatorGain = null;
        this.elevatorChurn = null;

        // Controles da música do Menu
        this.menuBgmActive = false;
        this.menuInterval = null;
        this.menuNodes = [];
        this.playMenuChordFunc = null;

        // Controles da Transição (Nível 1 pro 2)
        this.transitionBgmActive = false;
        this.transitionInterval = null;
        this.transitionNodes = [];
        this.alarmInterval = null;
        this.transitionEngineOsc = null;
        this.transitionEngineGain = null;
        
        // Sistema de Babble (Voz Hollow Knight)
        this.isBabbling = false;
        this.babbleTimeout = null;
        this.babbleChar = '';
        this.babbleEmo = '';

        // Controle de transição de bioma
        this.currentBgmType = null;

        this.chordIndex = 0;
        this.chords = [
            [220.00, 261.63, 329.63], 
            [174.61, 220.00, 261.63], 
            [146.83, 174.61, 220.00], 
            [164.81, 207.65, 246.94]  
        ];
    }

    init() {
        if (this.ctx) return;
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();
        
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 1.6;
        this.masterGain.connect(this.ctx.destination);

        const bufferSize = this.ctx.sampleRate * 2;
        this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) { output[i] = Math.random() * 2 - 1; }

        this.reverbNode = this.ctx.createDelay();
        this.reverbNode.delayTime.value = 0.5;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.4;
        const reverbFilter = this.ctx.createBiquadFilter();
        reverbFilter.type = 'lowpass'; reverbFilter.frequency.value = 1500;
        this.reverbNode.connect(reverbFilter); reverbFilter.connect(feedback); feedback.connect(this.reverbNode); this.reverbNode.connect(this.masterGain);
        this.initAmbientSounds();
    }

    resumeAudio() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().then(() => {
                if (this.menuBgmActive && typeof this.playMenuChordFunc === 'function') {
                    this.playMenuChordFunc(); 
                }
            });
        }
    }

    startMenuBGM() {
        this.stopMenuBGM();
        if (!this.ctx) return;
        
        this.menuBgmActive = true;

        const wind = this.ctx.createBufferSource(); 
        wind.buffer = this.noiseBuffer; 
        wind.loop = true;
        const windFilter = this.ctx.createBiquadFilter(); 
        windFilter.type = 'lowpass'; 
        windFilter.frequency.value = 100; 
        const windGain = this.ctx.createGain(); 
        windGain.gain.setValueAtTime(0, this.ctx.currentTime); 
        windGain.gain.linearRampToValueAtTime(0.1, this.ctx.currentTime + 5);
        wind.connect(windFilter).connect(windGain).connect(this.masterGain); 
        wind.start();
        this.menuNodes.push(wind);

        const menuChords = [
            { bass: 87.31, notes: [174.61, 207.65, 261.63, 311.13] }, 
            { bass: 69.30, notes: [174.61, 207.65, 261.63, 349.23] }, 
            { bass: 116.54, notes: [138.59, 174.61, 207.65, 261.63] }, 
            { bass: 130.81, notes: [155.56, 196.00, 233.08, 311.13] }  
        ];
        
        let cIndex = 0;
        
        this.playMenuChordFunc = () => {
            if (this.ctx.state !== 'running' || !this.menuBgmActive) return;
            const t = this.ctx.currentTime; 
            const chordDef = menuChords[cIndex];
            
            const bass = this.ctx.createOscillator();
            bass.type = 'sine';
            bass.frequency.value = chordDef.bass; 
            const bassGain = this.ctx.createGain();
            bassGain.gain.setValueAtTime(0, t);
            bassGain.gain.linearRampToValueAtTime(0.25, t + 2.0);
            bassGain.gain.exponentialRampToValueAtTime(0.01, t + 8.5);
            bass.connect(bassGain).connect(this.masterGain);
            bass.start(t); bass.stop(t + 9.0);

            chordDef.notes.forEach((freq, i) => {
                const osc = this.ctx.createOscillator(); 
                osc.type = i % 2 === 0 ? 'triangle' : 'sine'; 
                
                const lfo = this.ctx.createOscillator();
                lfo.type = 'sine';
                lfo.frequency.value = 0.3 + Math.random() * 0.4;
                const lfoGain = this.ctx.createGain();
                lfoGain.gain.value = 3; 
                lfo.connect(lfoGain).connect(osc.detune);
                lfo.start(t); lfo.stop(t + 9.0);

                osc.frequency.value = freq;
                
                const lp = this.ctx.createBiquadFilter(); 
                lp.type = 'lowpass'; 
                lp.frequency.value = 300 + (i * 60); 
                
                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0, t + i * 0.2); 
                gain.gain.linearRampToValueAtTime(0.12, t + 2.0 + i * 0.2);
                gain.gain.exponentialRampToValueAtTime(0.01, t + 8.5);
                
                osc.connect(lp).connect(gain).connect(this.reverbNode);
                osc.start(t + i * 0.2); 
                osc.stop(t + 9.0);
            });
            cIndex = (cIndex + 1) % menuChords.length;
        };
        
        if (this.ctx.state === 'running') this.playMenuChordFunc();
        this.menuInterval = setInterval(this.playMenuChordFunc, 7500); 
    }

    stopMenuBGM() {
        this.menuBgmActive = false;
        if (this.menuInterval) clearInterval(this.menuInterval);
        this.menuInterval = null;
        if (this.menuNodes) {
            this.menuNodes.forEach(n => { try { n.stop(); } catch(e){} });
        }
        this.menuNodes = [];
    }

    playUI() {
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(800, t); osc.frequency.exponentialRampToValueAtTime(1200, t + 0.1);
        gain.gain.setValueAtTime(0.2, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        osc.connect(gain).connect(this.masterGain); osc.start(t); osc.stop(t + 0.15);
    }

    playFootstep(isRunning) {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const dur = isRunning ? 0.05 : 0.12;
        const thud = this.ctx.createOscillator(); thud.type = 'sine'; thud.frequency.setValueAtTime(isRunning ? 60 : 35, t); thud.frequency.exponentialRampToValueAtTime(15, t + dur);
        const thudGain = this.ctx.createGain(); thudGain.gain.setValueAtTime(isRunning ? 0.6 : 0.3, t); thudGain.gain.exponentialRampToValueAtTime(0.01, t + dur);
        const crunch = this.ctx.createBufferSource(); crunch.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.setValueAtTime(isRunning ? 450 : 150, t); filter.frequency.exponentialRampToValueAtTime(80, t + dur);
        const crunchGain = this.ctx.createGain(); crunchGain.gain.setValueAtTime(isRunning ? 0.35 : 0.1, t); crunchGain.gain.exponentialRampToValueAtTime(0.01, t + dur);
        thud.connect(thudGain).connect(this.masterGain); crunch.connect(filter).connect(crunchGain).connect(this.masterGain);
        thud.start(t); thud.stop(t + dur + 0.01); crunch.start(t); crunch.stop(t + dur + 0.01);
    }

    playLofiNoStamina() {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const freqs = [174.61, 207.65, 261.63, 311.13]; 
        freqs.forEach((freq, i) => {
            const osc = this.ctx.createOscillator(); osc.type = 'triangle';
            const lfo = this.ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 1.2 + Math.random() * 0.5;
            const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 2.5;
            lfo.connect(lfoGain).connect(osc.frequency); lfo.start(t); lfo.stop(t + 1.2);
            const gain = this.ctx.createGain(); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(0.15, t + 0.1); gain.gain.exponentialRampToValueAtTime(0.01, t + 1.0);
            const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600 + (i * 100);
            osc.connect(lp).connect(gain).connect(this.masterGain); osc.start(t); osc.stop(t + 1.1);
        });
    }
    
    playRustle() {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const noise = this.ctx.createBufferSource(); noise.buffer = this.noiseBuffer;
        const lpFilter = this.ctx.createBiquadFilter(); lpFilter.type = 'lowpass'; lpFilter.frequency.setValueAtTime(700 + Math.random() * 300, t); lpFilter.frequency.exponentialRampToValueAtTime(150, t + 0.3);
        const hpFilter = this.ctx.createBiquadFilter(); hpFilter.type = 'highpass'; hpFilter.frequency.setValueAtTime(200, t);
        const gain = this.ctx.createGain(); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(0.25 + Math.random() * 0.1, t + 0.05); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.35); 
        noise.connect(hpFilter).connect(lpFilter).connect(gain).connect(this.masterGain); noise.start(t); noise.stop(t + 0.4); 
    }

    playLanding() {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime;
        const thud = this.ctx.createOscillator(); thud.type = 'sine'; thud.frequency.setValueAtTime(70, t); thud.frequency.exponentialRampToValueAtTime(20, t + 0.15);
        const thudGain = this.ctx.createGain(); thudGain.gain.setValueAtTime(0.7, t); thudGain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
        const dirt = this.ctx.createBufferSource(); dirt.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.setValueAtTime(400, t); filter.frequency.exponentialRampToValueAtTime(100, t + 0.1);
        const dirtGain = this.ctx.createGain(); dirtGain.gain.setValueAtTime(0.4, t); dirtGain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        thud.connect(thudGain).connect(this.masterGain); dirt.connect(filter).connect(dirtGain).connect(this.masterGain); thud.start(t); thud.stop(t+0.2); dirt.start(t); dirt.stop(t+0.2);
    }

    playAttack() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const wind = this.ctx.createBufferSource(); wind.buffer = this.noiseBuffer;
        const windFilter = this.ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.setValueAtTime(200, t); windFilter.frequency.exponentialRampToValueAtTime(1200, t + 0.15); windFilter.Q.value = 1.0;
        const windGain = this.ctx.createGain(); windGain.gain.setValueAtTime(1.2, t); windGain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
        wind.connect(windFilter).connect(windGain).connect(this.masterGain); wind.start(t); wind.stop(t + 0.2);
    }

    playMonster(type) {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        
        // =====================================
        // LITTLE NIGHTMARES STYLE ALPHA SOUNDS
        // Sons molhados, graves, guturais e lofi
        // =====================================
        if (type === 'alpha_step') {
            // Impacto grave e surdo (Sub-bass thud)
            const thud = this.ctx.createOscillator(); 
            thud.type = 'sine'; 
            thud.frequency.setValueAtTime(65, t); 
            thud.frequency.exponentialRampToValueAtTime(10, t + 0.4);
            
            const thudGain = this.ctx.createGain(); 
            thudGain.gain.setValueAtTime(1.0, t); 
            thudGain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
            
            // Som de carne molhada batendo no chão (Bandpass distorcido)
            const squish = this.ctx.createBufferSource(); 
            squish.buffer = this.noiseBuffer;
            const squishFilter = this.ctx.createBiquadFilter(); 
            squishFilter.type = 'bandpass'; 
            squishFilter.frequency.setValueAtTime(400, t); 
            squishFilter.frequency.exponentialRampToValueAtTime(80, t + 0.3);
            squishFilter.Q.value = 1.5; // Deixa o ruído bem concentrado (lofi)
            
            const squishGain = this.ctx.createGain(); 
            squishGain.gain.setValueAtTime(0.6, t); 
            squishGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

            // Reverb natural do ambiente abafado
            thud.connect(thudGain).connect(this.masterGain); 
            squish.connect(squishFilter).connect(squishGain).connect(this.reverbNode);
            
            thud.start(t); thud.stop(t + 0.5); 
            squish.start(t); squish.stop(t + 0.4);
            return;
            
        } else if (type === 'alpha_death') {
            // Múltiplos osciladores para criar um rugido gotejante e desafinado
            const roar1 = this.ctx.createOscillator(); roar1.type = 'sawtooth';
            const roar2 = this.ctx.createOscillator(); roar2.type = 'square';
            roar1.frequency.setValueAtTime(90, t); roar1.frequency.exponentialRampToValueAtTime(15, t + 2.5);
            roar2.frequency.setValueAtTime(85, t); roar2.frequency.exponentialRampToValueAtTime(12, t + 2.5);
            
            // LFO muito rápido e irregular para emular gargarejo de sangue/gosma
            const gurgleLFO = this.ctx.createOscillator(); 
            gurgleLFO.type = 'sine'; 
            gurgleLFO.frequency.setValueAtTime(40, t); 
            gurgleLFO.frequency.exponentialRampToValueAtTime(8, t + 2.5); // Gargarejo perde força
            const gurgleGain = this.ctx.createGain(); 
            gurgleGain.gain.value = 50;
            gurgleLFO.connect(gurgleGain);
            gurgleGain.connect(roar1.frequency);
            gurgleGain.connect(roar2.frequency);
            
            // Filtro Lofi para o rugido (abafado como Little Nightmares)
            const lowpass = this.ctx.createBiquadFilter(); 
            lowpass.type = 'lowpass';
            lowpass.frequency.setValueAtTime(800, t); 
            lowpass.frequency.exponentialRampToValueAtTime(100, t + 2.5);
            
            const roarMasterGain = this.ctx.createGain(); 
            roarMasterGain.gain.setValueAtTime(0.8, t); 
            roarMasterGain.gain.exponentialRampToValueAtTime(0.01, t + 2.5);

            // Um chiado asqueroso por cima
            const hiss = this.ctx.createBufferSource(); hiss.buffer = this.noiseBuffer;
            const hissFilter = this.ctx.createBiquadFilter(); hissFilter.type = 'bandpass';
            hissFilter.frequency.setValueAtTime(1500, t); hissFilter.frequency.exponentialRampToValueAtTime(200, t + 2.0);
            hissFilter.Q.value = 2.0;
            const hissGain = this.ctx.createGain();
            hissGain.gain.setValueAtTime(0.5, t); hissGain.gain.exponentialRampToValueAtTime(0.01, t + 2.0);

            roar1.connect(lowpass);
            roar2.connect(lowpass);
            lowpass.connect(roarMasterGain).connect(this.reverbNode); 
            hiss.connect(hissFilter).connect(hissGain).connect(this.reverbNode);

            gurgleLFO.start(t); gurgleLFO.stop(t + 2.5);
            roar1.start(t); roar1.stop(t + 2.5);
            roar2.start(t); roar2.stop(t + 2.5);
            hiss.start(t); hiss.stop(t + 2.0);
            return;
            
        } else if (type === 'alpha_breathe') {
            // Respiração Lofi "suja" (Como ar passando por um tubo apertado e úmido)
            const breath = this.ctx.createBufferSource(); 
            breath.buffer = this.noiseBuffer;
            
            const filter = this.ctx.createBiquadFilter(); 
            filter.type = 'bandpass';
            // Simula o pulmão puxando e soltando o ar
            filter.frequency.setValueAtTime(120, t); 
            filter.frequency.exponentialRampToValueAtTime(500, t + 1.2); 
            filter.frequency.exponentialRampToValueAtTime(120, t + 2.5);
            filter.Q.value = 4.0; // Alto Q dá aquele tom telefônico/lofi ressonante

            const breathGain = this.ctx.createGain(); 
            breathGain.gain.setValueAtTime(0, t); 
            breathGain.gain.linearRampToValueAtTime(0.4, t + 1.2); 
            breathGain.gain.linearRampToValueAtTime(0.01, t + 2.5);

            // Leve gemido de fundo
            const groan = this.ctx.createOscillator(); groan.type = 'triangle';
            groan.frequency.setValueAtTime(40, t);
            groan.frequency.linearRampToValueAtTime(50, t + 1.2);
            groan.frequency.linearRampToValueAtTime(35, t + 2.5);
            const groanGain = this.ctx.createGain();
            groanGain.gain.setValueAtTime(0, t);
            groanGain.gain.linearRampToValueAtTime(0.15, t + 1.2);
            groanGain.gain.linearRampToValueAtTime(0.01, t + 2.5);

            breath.connect(filter).connect(breathGain).connect(this.reverbNode);
            groan.connect(groanGain).connect(this.reverbNode);
            
            breath.start(t); breath.stop(t + 2.5);
            groan.start(t); groan.stop(t + 2.5);
            return;
        }

        // =====================================
        // SONS DOS MONSTROS NORMAIS
        // =====================================
        if (type === 'ground_step') {
            const osc = this.ctx.createOscillator(); osc.type = 'sine'; osc.frequency.setValueAtTime(40, t); osc.frequency.exponentialRampToValueAtTime(10, t + 0.2);
            const gain = this.ctx.createGain(); gain.gain.setValueAtTime(0.08, t); gain.gain.linearRampToValueAtTime(0.0, t + 0.2);
            const noise = this.ctx.createBufferSource(); noise.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 150; 
            const noiseGain = this.ctx.createGain(); noiseGain.gain.setValueAtTime(0.03, t); noiseGain.gain.linearRampToValueAtTime(0.0, t + 0.2);
            osc.connect(gain).connect(this.masterGain); noise.connect(filter).connect(noiseGain).connect(this.masterGain);
            osc.start(t); osc.stop(t + 0.2); noise.start(t); noise.stop(t + 0.2);
        } else if (type === 'air_death') {
            const noiseSrc = this.ctx.createBufferSource(); noiseSrc.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.setValueAtTime(1200, t); filter.frequency.exponentialRampToValueAtTime(300, t + 0.6); filter.Q.value = 0.8;
            const gain = this.ctx.createGain(); gain.gain.setValueAtTime(0.4, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.7);
            noiseSrc.connect(filter).connect(gain).connect(this.reverbNode); noiseSrc.start(t); noiseSrc.stop(t + 0.8);
        } else if (type === 'ground_death') {
            const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain(); osc.type = 'sine';
            osc.frequency.setValueAtTime(50, t); osc.frequency.exponentialRampToValueAtTime(10, t + 0.6); 
            gain.gain.setValueAtTime(0.2, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.6);
            const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 300;
            osc.connect(filter).connect(gain).connect(this.reverbNode); osc.start(t); osc.stop(t + 0.6);
        }
    }

    startElevator() {
        if (!this.ctx || this.elevatorOsc) return;
        const t = this.ctx.currentTime;
        
        this.elevatorOsc = this.ctx.createOscillator();
        this.elevatorOsc.type = 'sawtooth';
        this.elevatorOsc.frequency.value = 45; 

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 180;

        this.elevatorChurn = this.ctx.createOscillator();
        this.elevatorChurn.type = 'sine';
        this.elevatorChurn.frequency.value = 5; 
        const churnGain = this.ctx.createGain();
        churnGain.gain.value = 60; 
        this.elevatorChurn.connect(churnGain).connect(filter.frequency);
        this.elevatorChurn.start(t);

        this.elevatorGain = this.ctx.createGain();
        this.elevatorGain.gain.setValueAtTime(0, t);
        this.elevatorGain.gain.linearRampToValueAtTime(0.35, t + 1.2); 

        this.elevatorOsc.connect(filter).connect(this.elevatorGain).connect(this.masterGain);
        this.elevatorOsc.start(t);
    }

    stopElevator() {
        if (this.elevatorGain && this.ctx) {
            const t = this.ctx.currentTime;
            this.elevatorGain.gain.cancelScheduledValues(t);
            this.elevatorGain.gain.setValueAtTime(this.elevatorGain.gain.value, t);
            this.elevatorGain.gain.exponentialRampToValueAtTime(0.01, t + 0.6);

            const clunk = this.ctx.createOscillator();
            clunk.type = 'square';
            clunk.frequency.setValueAtTime(100, t);
            clunk.frequency.exponentialRampToValueAtTime(20, t + 0.25);
            
            const clunkFilter = this.ctx.createBiquadFilter();
            clunkFilter.type = 'lowpass';
            clunkFilter.frequency.value = 400;

            const clunkGain = this.ctx.createGain();
            clunkGain.gain.setValueAtTime(0.5, t);
            clunkGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
            
            clunk.connect(clunkFilter).connect(clunkGain).connect(this.reverbNode);
            clunk.start(t); clunk.stop(t + 0.4);

            setTimeout(() => {
                if (this.elevatorOsc) { try { this.elevatorOsc.stop(); } catch(e){} this.elevatorOsc = null; }
                if (this.elevatorChurn) { try { this.elevatorChurn.stop(); } catch(e){} this.elevatorChurn = null; }
            }, 700);
        }
    }

    // ==========================================
    // SISTEMA DE VOZ "BABBLE" (HOLLOW KNIGHT)
    // ==========================================
    startVoiceBabble(char, emo) {
        this.stopVoiceBabble();
        if (!this.ctx) return;
        this.isBabbling = true;
        this.babbleChar = char;
        this.babbleEmo = emo;
        
        const playSyllable = () => {
            if(!this.isBabbling || this.ctx.state !== 'running') return;
            const t = this.ctx.currentTime;
            
            const osc = this.ctx.createOscillator();
            let baseFreq, duration, filterFreq, vibratoDepth, vibratoSpeed;

            if (this.babbleChar === 'NONA') {
                osc.type = 'sine';
                baseFreq = 280 + Math.random() * 40;
                duration = 0.1 + Math.random() * 0.15;
                filterFreq = 900;
                vibratoSpeed = 6; vibratoDepth = 15;
            } else {
                // Voz do Auron (Criança)
                osc.type = 'triangle';
                baseFreq = 480 + Math.random() * 60;
                duration = 0.1 + Math.random() * 0.1;
                filterFreq = 1400;
                vibratoSpeed = 5; vibratoDepth = 8;
                
                if (this.babbleEmo === 'scared') {
                    baseFreq = 540 + Math.random() * 60; vibratoSpeed = 9; vibratoDepth = 18;
                } else if (this.babbleEmo === 'desperate') {
                    baseFreq = 650 + Math.random() * 80; vibratoSpeed = 12; vibratoDepth = 25; osc.type = 'sine';
                } else if (this.babbleEmo === 'shocked') {
                    baseFreq = 700 + Math.random() * 80; vibratoSpeed = 0; vibratoDepth = 0; duration = 0.08; osc.type = 'square';
                } else if (this.babbleEmo === 'confused') {
                    baseFreq = 450; osc.frequency.setValueAtTime(450, t); osc.frequency.linearRampToValueAtTime(550, t + duration);
                }
            }
            
            if (this.babbleEmo !== 'confused') {
                osc.frequency.setValueAtTime(baseFreq, t);
            }

            if (vibratoDepth > 0) {
                const lfo = this.ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = vibratoSpeed;
                const lfoGain = this.ctx.createGain(); lfoGain.gain.value = vibratoDepth;
                lfo.connect(lfoGain).connect(osc.frequency);
                lfo.start(t); lfo.stop(t + duration);
            }

            const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 1.0;
            const gain = this.ctx.createGain();
            
            // Envelope Suave
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.12, t + duration * 0.2); 
            gain.gain.exponentialRampToValueAtTime(0.001, t + duration); 

            osc.connect(filter).connect(gain).connect(this.reverbNode);
            osc.start(t); osc.stop(t + duration);

            // Chama a próxima sílaba aleatoriamente para dar o ritmo real de conversa
            this.babbleTimeout = setTimeout(playSyllable, (duration * 1000) + (Math.random() * 50));
        };
        
        playSyllable();
    }
    
    stopVoiceBabble() {
        this.isBabbling = false;
        if(this.babbleTimeout) { clearTimeout(this.babbleTimeout); this.babbleTimeout = null; }
    }

    // ==========================================
    // MOTOR DA CÁPSULA (Controle Dedicado)
    // ==========================================
    startTransitionEngine() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this.transitionEngineOsc = this.ctx.createOscillator();
        this.transitionEngineOsc.type = 'sawtooth';
        this.transitionEngineOsc.frequency.value = 50; 
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 200; 
        
        this.transitionEngineGain = this.ctx.createGain();
        this.transitionEngineGain.gain.setValueAtTime(0, t);
        this.transitionEngineGain.gain.linearRampToValueAtTime(0.6, t + 1.0); 
        
        this.transitionEngineOsc.connect(filter).connect(this.transitionEngineGain).connect(this.masterGain);
        this.transitionEngineOsc.start(t);
    }

    fadeTransitionEngine() {
        if (this.transitionEngineGain && this.ctx) {
            // Abaixa o som suavemente nos primeiros segundos
            const t = this.ctx.currentTime;
            this.transitionEngineGain.gain.cancelScheduledValues(t);
            this.transitionEngineGain.gain.setValueAtTime(this.transitionEngineGain.gain.value || 0.6, t);
            this.transitionEngineGain.gain.linearRampToValueAtTime(0.001, t + 2.5); // Fade out super rápido e silencioso
        }
    }

    surgeTransitionEngine() {
        if (this.transitionEngineGain && this.ctx) {
            // Volta com força total quando a tela pisca vermelho!
            const t = this.ctx.currentTime;
            this.transitionEngineGain.gain.cancelScheduledValues(t);
            this.transitionEngineGain.gain.setValueAtTime(this.transitionEngineGain.gain.value, t);
            this.transitionEngineGain.gain.linearRampToValueAtTime(0.8, t + 2.0);
        }
    }

    stopTransitionEngine() {
        if (this.transitionEngineGain && this.ctx) {
            const t = this.ctx.currentTime;
            this.transitionEngineGain.gain.cancelScheduledValues(t);
            this.transitionEngineGain.gain.setTargetAtTime(0, t, 0.5);
            setTimeout(() => {
                if (this.transitionEngineOsc) { try { this.transitionEngineOsc.stop(); } catch(e){} this.transitionEngineOsc = null; }
            }, 1000);
        }
    }

    // ==========================================
    // BGM DARK LOFI PIANO E ALARME REFEITOS
    // ==========================================
    startTransitionBGM() {
        this.stopBGM(); this.stopMenuBGM(); this.stopCaveBGM(); this.stopIntroBGM();
        if (!this.ctx) return;
        this.transitionBgmActive = true;

        // Ruído de vinil (Tape Hiss) para Lofi
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        noise.loop = true;
        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass'; noiseFilter.frequency.value = 400; // Abafa o ruído
        const hpFilter = this.ctx.createBiquadFilter();
        hpFilter.type = 'highpass'; hpFilter.frequency.value = 50;
        
        const noiseGain = this.ctx.createGain(); 
        noiseGain.gain.setValueAtTime(0, this.ctx.currentTime);
        noiseGain.gain.linearRampToValueAtTime(0.04, this.ctx.currentTime + 3);
        
        // LFO para emular o chiado irregular do vinil e da fita
        const crackleLfo = this.ctx.createOscillator();
        crackleLfo.type = 'sine'; crackleLfo.frequency.value = 0.5;
        const crackleGain = this.ctx.createGain(); crackleGain.gain.value = 0.02;
        crackleLfo.connect(crackleGain).connect(noiseGain.gain);
        crackleLfo.start(); this.transitionNodes.push(crackleLfo);

        noise.connect(noiseFilter).connect(hpFilter).connect(noiseGain).connect(this.masterGain);
        noise.start(); this.transitionNodes.push(noise);

        // Acordes melancólicos de piano lofi mais complexos
        const chords = [
            [130.81, 155.56, 196.00, 261.63], // C menor 7
            [103.83, 130.81, 155.56, 207.65], // Ab maior 7
            [98.00, 116.54, 146.83, 196.00],  // G menor 7
            [116.54, 138.59, 174.61, 233.08]  // Bb maior 7
        ];
        let cIndex = 0;

        const playLofiPianoChord = () => {
            if (!this.transitionBgmActive || this.ctx.state !== 'running') return;
            const t = this.ctx.currentTime;
            
            // Sub grave suave preenchendo o fundo
            const bassOsc = this.ctx.createOscillator();
            bassOsc.type = 'sine';
            bassOsc.frequency.value = chords[cIndex][0] / 2;
            const bassGain = this.ctx.createGain();
            bassGain.gain.setValueAtTime(0, t);
            bassGain.gain.linearRampToValueAtTime(0.12, t + 1.5);
            bassGain.gain.exponentialRampToValueAtTime(0.001, t + 7);
            bassOsc.connect(bassGain).connect(this.masterGain);
            bassOsc.start(t); bassOsc.stop(t + 8);

            // Notas do acorde simulando teclas de piano
            chords[cIndex].forEach((freq, i) => {
                // Sine = Corpo da nota | Triangle = Martelo batendo
                const osc1 = this.ctx.createOscillator(); osc1.type = 'sine';
                const osc2 = this.ctx.createOscillator(); osc2.type = 'triangle';
                
                // Desafinação clássica de fita cassete (Wow and Flutter)
                const lfo = this.ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.15;
                const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 1.5;
                lfo.connect(lfoGain).connect(osc1.frequency);
                lfo.connect(lfoGain).connect(osc2.frequency);
                lfo.start(t); lfo.stop(t + 8);

                osc1.frequency.value = freq;
                osc2.frequency.value = freq;
                
                // Filtro dinâmico (Abre no ataque igual um piano real, fecha no decay)
                const filter = this.ctx.createBiquadFilter(); 
                filter.type = 'lowpass'; 
                filter.frequency.setValueAtTime(400, t + (i * 0.1));
                filter.frequency.exponentialRampToValueAtTime(1500, t + (i * 0.1) + 0.05);
                filter.frequency.exponentialRampToValueAtTime(300, t + (i * 0.1) + 2.0);
                
                // Envelope Lofi do Piano
                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0, t + (i * 0.1)); 
                gain.gain.linearRampToValueAtTime(0.08, t + 0.02 + (i * 0.1)); // Ataque rápido e percussivo
                gain.gain.exponentialRampToValueAtTime(0.02, t + 1.0 + (i * 0.1)); // Decay inicial
                gain.gain.exponentialRampToValueAtTime(0.001, t + 6); // Release longo do pedal

                osc1.connect(filter);
                osc2.connect(filter);
                filter.connect(gain).connect(this.reverbNode); // Usa o reverb para o eco melancólico
                
                osc1.start(t + (i * 0.1)); osc1.stop(t + 8);
                osc2.start(t + (i * 0.1)); osc2.stop(t + 8);
            });
            cIndex = (cIndex + 1) % chords.length;
        };

        playLofiPianoChord();
        this.transitionInterval = setInterval(playLofiPianoChord, 6000); 
    }

    stopTransitionBGM() {
        this.transitionBgmActive = false;
        if (this.transitionInterval) { clearInterval(this.transitionInterval); this.transitionInterval = null; }
        this.transitionNodes.forEach(n => { try { n.stop(); } catch(e){} });
        this.transitionNodes = [];
        this.stopShipAlarm(); 
    }

    // ALARME DA NAVE (Suave, Pulsante, Profissional)
    startShipAlarm() {
        if (!this.ctx || this.alarmInterval) return;
        
        this.playSFX('intro_explosion');

        this.alarmInterval = setInterval(() => {
            if (this.ctx.state !== 'running') return;
            const t = this.ctx.currentTime;
            
            // Dual-tone Synth sci-fi, muito mais agradável e urgente sem ser barulhento
            const osc1 = this.ctx.createOscillator();
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(800, t);
            
            const osc2 = this.ctx.createOscillator();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(820, t); // Leve desafinação cria a "pulsação"
            
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 800;

            const gain = this.ctx.createGain();
            // Ataque rápido, sustento sólido e quebra rápida
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.06, t + 0.05);
            gain.gain.setValueAtTime(0.06, t + 0.3);
            gain.gain.linearRampToValueAtTime(0.001, t + 0.5);
            
            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(gain).connect(this.reverbNode); 
            
            osc1.start(t); osc1.stop(t + 0.5);
            osc2.start(t); osc2.stop(t + 0.5);
            
            // "Thud" grave por trás do alarme, para dar peso
            const bass = this.ctx.createOscillator();
            bass.type = 'sine';
            bass.frequency.setValueAtTime(60, t);
            bass.frequency.exponentialRampToValueAtTime(30, t + 0.4);
            const bassGain = this.ctx.createGain();
            bassGain.gain.setValueAtTime(0.15, t);
            bassGain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
            bass.connect(bassGain).connect(this.masterGain);
            bass.start(t); bass.stop(t + 0.5);

        }, 1000); 
    }

    stopShipAlarm() {
        if (this.alarmInterval) { clearInterval(this.alarmInterval); this.alarmInterval = null; }
    }

    playSFX(type) {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const gain = this.ctx.createGain();
        
        if (type === 'gate_open') {
            const stoneNoise = this.ctx.createBufferSource();
            stoneNoise.buffer = this.noiseBuffer;
            stoneNoise.loop = true;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(600, t);
            filter.frequency.exponentialRampToValueAtTime(100, t + 3.0);

            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0, t);
            noiseGain.gain.linearRampToValueAtTime(0.7, t + 0.3);
            noiseGain.gain.linearRampToValueAtTime(0.7, t + 2.5);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 3.5);

            stoneNoise.connect(filter).connect(noiseGain).connect(this.reverbNode);
            stoneNoise.start(t); stoneNoise.stop(t + 4.0);

            const lowRumble = this.ctx.createOscillator();
            lowRumble.type = 'triangle';
            lowRumble.frequency.setValueAtTime(45, t);
            lowRumble.frequency.linearRampToValueAtTime(20, t + 3.0);
            
            const rumbleGain = this.ctx.createGain();
            rumbleGain.gain.setValueAtTime(0, t);
            rumbleGain.gain.linearRampToValueAtTime(0.5, t + 0.3);
            rumbleGain.gain.linearRampToValueAtTime(0.5, t + 2.5);
            rumbleGain.gain.exponentialRampToValueAtTime(0.01, t + 3.5);

            lowRumble.connect(rumbleGain).connect(this.masterGain);
            lowRumble.start(t); lowRumble.stop(t + 4.0);
            return;
        } else if (type === 'energy_gain') {
            const freqs = [329.63, 392.00, 523.25]; 
            const f = freqs[Math.floor(Math.random() * freqs.length)];
            const osc = this.ctx.createOscillator(); osc.type = 'sine'; 
            osc.frequency.setValueAtTime(f, t);
            gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(0.15, t + 0.05); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.6);
            osc.connect(gain).connect(this.reverbNode); osc.start(t); osc.stop(t + 0.7); return;
        } else if (type === 'focus_tick') {
            const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]; 
            const f = notes[Math.floor(Math.random() * notes.length)];
            const osc = this.ctx.createOscillator(); osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, t);
            const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 800; 
            gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(0.05, t + 0.05); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
            osc.connect(filter).connect(gain).connect(this.reverbNode); osc.start(t); osc.stop(t + 0.4); return;
        } else if (type === 'heal_success') {
            const chord = [261.63, 329.63, 392.00, 493.88, 587.33]; 
            chord.forEach((freq, i) => {
                const osc = this.ctx.createOscillator(); osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, t);
                const chordGain = this.ctx.createGain();
                chordGain.gain.setValueAtTime(0, t);
                chordGain.gain.linearRampToValueAtTime(0.1, t + 0.1 + (i*0.05));
                chordGain.gain.exponentialRampToValueAtTime(0.01, t + 2.0);
                const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1000;
                osc.connect(lp).connect(chordGain).connect(this.reverbNode);
                osc.start(t); osc.stop(t + 2.5);
            });
            return;
        }

        if (type === 'jump') {
            const wind = this.ctx.createBufferSource(); wind.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.setValueAtTime(200, t); filter.frequency.linearRampToValueAtTime(600, t + 0.15);
            gain.gain.setValueAtTime(0.5, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
            wind.connect(filter).connect(gain).connect(this.masterGain); wind.start(t); wind.stop(t + 0.2); return; 
        } else if (type === 'fireball') {
            const wind = this.ctx.createBufferSource(); wind.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.setValueAtTime(500, t); filter.frequency.exponentialRampToValueAtTime(80, t + 0.3);
            gain.gain.setValueAtTime(0.4, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
            wind.connect(filter).connect(gain).connect(this.masterGain); wind.start(t); wind.stop(t + 0.4); return;
        } else if (type === 'splash') {
            const osc = this.ctx.createOscillator(); osc.type = 'sine'; osc.frequency.setValueAtTime(100, t); osc.frequency.exponentialRampToValueAtTime(30, t + 0.4);
            const oscGain = this.ctx.createGain(); oscGain.gain.setValueAtTime(0.4, t); oscGain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
            osc.connect(oscGain).connect(this.reverbNode); osc.start(t); osc.stop(t + 0.5); return;
        } else if (type === 'death') {
            const thump = this.ctx.createOscillator(); thump.type = 'sine'; thump.frequency.setValueAtTime(60, t); thump.frequency.exponentialRampToValueAtTime(20, t + 0.3);
            const thumpGain = this.ctx.createGain(); thumpGain.gain.setValueAtTime(0.6, t); thumpGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
            thump.connect(thumpGain).connect(this.masterGain); thump.start(t); thump.stop(t + 0.4); return;
        } else if (type === 'checkpoint') {
            const laser = this.ctx.createOscillator(); laser.type = 'sawtooth'; laser.frequency.setValueAtTime(900, t); laser.frequency.exponentialRampToValueAtTime(80, t + 0.6); 
            const laserFilter = this.ctx.createBiquadFilter(); laserFilter.type = 'lowpass'; laserFilter.frequency.setValueAtTime(1500, t); laserFilter.frequency.linearRampToValueAtTime(200, t + 0.6);
            const laserGain = this.ctx.createGain(); laserGain.gain.setValueAtTime(0.15, t); laserGain.gain.exponentialRampToValueAtTime(0.01, t + 0.8);
            laser.connect(laserFilter).connect(laserGain).connect(this.reverbNode); laser.start(t); laser.stop(t + 0.9); return;
        } else if (type === 'win') {
            const freqs = [523.25, 659.25, 783.99, 1046.50]; 
            freqs.forEach((freq, i) => {
                const osc = this.ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
                const chordGain = this.ctx.createGain(); chordGain.gain.setValueAtTime(0, t); 
                chordGain.gain.linearRampToValueAtTime(0.2, t + 0.1 + i*0.1); 
                chordGain.gain.exponentialRampToValueAtTime(0.01, t + 2.5);
                osc.connect(chordGain).connect(this.reverbNode);
                osc.start(t); osc.stop(t + 3.0);
            });
            return;
        } else if (type === 'intro_glitch') {
            const noiseSrc = this.ctx.createBufferSource(); noiseSrc.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.setValueAtTime(2000, t); filter.Q.value = 5.0;
            const gainNode = this.ctx.createGain(); gainNode.gain.setValueAtTime(0.8, t); gainNode.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
            noiseSrc.connect(filter).connect(gainNode).connect(this.masterGain);
            noiseSrc.start(t); noiseSrc.stop(t + 0.3); return;
        } else if (type === 'intro_explosion') {
            const thump = this.ctx.createOscillator(); thump.type = 'sine'; thump.frequency.setValueAtTime(80, t); thump.frequency.exponentialRampToValueAtTime(10, t + 1.5);
            const thumpGain = this.ctx.createGain(); thumpGain.gain.setValueAtTime(1.0, t); thumpGain.gain.exponentialRampToValueAtTime(0.01, t + 1.5);
            const noiseSrc = this.ctx.createBufferSource(); noiseSrc.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.setValueAtTime(800, t); filter.frequency.exponentialRampToValueAtTime(100, t + 1.5);
            const noiseGain = this.ctx.createGain(); noiseGain.gain.setValueAtTime(0.8, t); noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 1.5);
            thump.connect(thumpGain).connect(this.masterGain); noiseSrc.connect(filter).connect(noiseGain).connect(this.masterGain);
            thump.start(t); thump.stop(t + 1.6); noiseSrc.start(t); noiseSrc.stop(t + 1.6); return;
        }

        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 2000;
        osc.connect(filter).connect(gain).connect(this.masterGain);

        if (type === 'playerHit') {
            osc.type = 'triangle'; osc.frequency.setValueAtTime(100, t); osc.frequency.exponentialRampToValueAtTime(40, t + 0.2);
            filter.frequency.value = 500; gain.gain.setValueAtTime(0.5, t); gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
            osc.start(t); osc.stop(t + 0.2);
        }
    }

    initAmbientSounds() {
        const createLoopingNoise = (filterFreq, filterType = 'lowpass') => {
            const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer; src.loop = true;
            const filter = this.ctx.createBiquadFilter(); filter.type = filterType; filter.frequency.value = filterFreq;
            const gain = this.ctx.createGain(); gain.gain.value = 0; 
            src.connect(filter).connect(gain).connect(this.masterGain); src.start(); return gain;
        };

        this.ambientNodes.fire = createLoopingNoise(250, 'lowpass');
        const wingsNoise = this.ctx.createBufferSource(); wingsNoise.buffer = this.noiseBuffer; wingsNoise.loop = true;
        const wingsFilter = this.ctx.createBiquadFilter(); wingsFilter.type = 'lowpass'; wingsFilter.frequency.value = 400; 
        const flapGainNode = this.ctx.createGain(); const flapLFO = this.ctx.createOscillator(); flapLFO.type = 'sine'; flapLFO.frequency.value = 5; flapGainNode.gain.value = 0.5;
        const flapLFOGain = this.ctx.createGain(); flapLFOGain.gain.value = 0.5; flapLFO.connect(flapLFOGain).connect(flapGainNode.gain);
        this.ambientNodes.wingsDistanceGain = this.ctx.createGain(); this.ambientNodes.wingsDistanceGain.gain.value = 0;
        wingsNoise.connect(wingsFilter).connect(flapGainNode).connect(this.ambientNodes.wingsDistanceGain).connect(this.masterGain);
        wingsNoise.start(); flapLFO.start();

        this.ambientNodes.shipNoise = createLoopingNoise(2000, 'highpass'); 
        const shipDrone = this.ctx.createOscillator(); shipDrone.type = 'sawtooth'; shipDrone.frequency.value = 55;
        const shipStutterGain = this.ctx.createGain(); shipStutterGain.gain.value = 0.5;
        const shipLFO = this.ctx.createOscillator(); shipLFO.type = 'square'; shipLFO.frequency.value = 2;
        const shipLFOGain = this.ctx.createGain(); shipLFOGain.gain.value = 0.5; shipLFO.connect(shipLFOGain).connect(shipStutterGain.gain);
        this.ambientNodes.shipDroneGain = this.ctx.createGain(); this.ambientNodes.shipDroneGain.gain.value = 0;
        shipDrone.connect(shipStutterGain).connect(this.ambientNodes.shipDroneGain).connect(this.masterGain);
        shipDrone.start(); shipLFO.start();

        this.ambientNodes.goo = this.ctx.createGain(); this.ambientNodes.goo.gain.value = 0; this.ambientNodes.goo.connect(this.masterGain);
    }

    updateAmbient(playerX) {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        // SE FOR CUTSCENE, ZERA TUDO NA HORA
        if (State.current !== 'PLAY' && State.current !== 'CUTSCENE' && State.current !== 'RESPAWN_CUTSCENE') {
            this.ambientNodes.fire.gain.setTargetAtTime(0, t, 0.1); 
            this.ambientNodes.shipNoise.gain.setTargetAtTime(0, t, 0.1);
            this.ambientNodes.shipDroneGain.gain.setTargetAtTime(0, t, 0.1); 
            this.ambientNodes.goo.gain.setTargetAtTime(0, t, 0.1);
            if(this.ambientNodes.wingsDistanceGain) this.ambientNodes.wingsDistanceGain.gain.setTargetAtTime(0, t, 0.1);
            return;
        }
        const fireDist = Math.abs(playerX - 350); const fireVol = Math.max(0, 1 - (fireDist / 1000)) * 0.8;
        this.ambientNodes.fire.gain.setTargetAtTime(fireVol, t, 0.1);
        
        let shipVol = 0;
        if (typeof State !== 'undefined' && State.currentLevel === 1) {
            let mapW = typeof Config !== 'undefined' ? Config.world.width : 30000;
            const shipDist = Math.abs(playerX - (mapW - 1200)); 
            shipVol = Math.max(0, 1 - (shipDist / 1200)) * 0.3;
        }
        
        this.ambientNodes.shipNoise.gain.setTargetAtTime(shipVol * 0.5, t, 0.1); 
        this.ambientNodes.shipDroneGain.gain.setTargetAtTime(shipVol, t, 0.1);
        
        const hole = MapData.getHole(playerX); const gooVol = hole ? 0.2 : 0;
        this.ambientNodes.goo.gain.setTargetAtTime(gooVol, t, 0.5);

        let nearestFlyDist = 9999;
        if(Engine && Engine.enemies) { Engine.enemies.forEach(en => { if(en.fly && en.hp > 0) { let d = Math.hypot(en.x - playerX, en.y - Engine.player.y); if(d < nearestFlyDist) nearestFlyDist = d; } }); }
        const wingsVol = Math.max(0, 1 - (nearestFlyDist / 900)) * 0.5;
        this.ambientNodes.wingsDistanceGain.gain.setTargetAtTime(wingsVol, t, 0.2);

        if (typeof State !== 'undefined' && State.current === 'PLAY') {
            let targetBgm = 'surface';
            
            if (typeof Engine !== 'undefined' && Engine.player) {
                if (State.currentLevel === 2 && Engine.player.x >= 37000 && Engine.player.y > 1500) {
                    targetBgm = 'cave';
                }
            }

            if (this.currentBgmType && this.currentBgmType !== targetBgm) {
                if (targetBgm === 'cave') {
                    this.startCaveBGM();
                } else {
                    this.startBGM(); 
                }
            }
        }
    }

    playIntroEngine() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this.introEngineOsc = this.ctx.createOscillator();
        this.introEngineOsc.type = 'sawtooth';
        this.introEngineOsc.frequency.value = 40; 
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 100; 
        
        this.introEngineGain = this.ctx.createGain();
        this.introEngineGain.gain.setValueAtTime(0, t);
        this.introEngineGain.gain.linearRampToValueAtTime(0.6, t + 2.0); 
        
        this.introEngineOsc.connect(filter).connect(this.introEngineGain).connect(this.masterGain);
        this.introEngineOsc.start(t);
    }

    stopIntroEngine() {
        if (this.introEngineGain && this.ctx) {
            this.introEngineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
            setTimeout(() => {
                if (this.introEngineOsc) { try { this.introEngineOsc.stop(); } catch(e){} this.introEngineOsc = null; }
            }, 1000);
        }
    }

    startIntroBGM() {
        this.stopIntroBGM(); if (!this.ctx) return;
        
        const drone = this.ctx.createOscillator(); drone.type = 'sine'; drone.frequency.value = 45; 
        const droneGain = this.ctx.createGain(); 
        droneGain.gain.setValueAtTime(0, this.ctx.currentTime); 
        droneGain.gain.linearRampToValueAtTime(0.15, this.ctx.currentTime + 0.5);
        drone.connect(droneGain).connect(this.masterGain); drone.start(); this.introNodes.push(drone);

        let introChords = [ [130.81, 164.81, 196.00], [146.83, 174.61, 220.00], [123.47, 164.81, 196.00] ];
        let cIndex = 0;
        
        const playIntroChord = () => {
            if (this.ctx.state !== 'running' || this.lofiPlaying) return;
            const t = this.ctx.currentTime; const chord = introChords[cIndex];
            chord.forEach((freq, i) => {
                const osc = this.ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
                const gain = this.ctx.createGain(); 
                gain.gain.setValueAtTime(0, t + i * 0.5); 
                gain.gain.linearRampToValueAtTime(0.15, t + i * 0.5 + 2.0); 
                gain.gain.exponentialRampToValueAtTime(0.01, t + i * 0.5 + 6.0); 
                osc.connect(gain).connect(this.reverbNode); osc.start(t + i * 0.5); osc.stop(t + i * 0.5 + 6.0);
            });
            cIndex = (cIndex + 1) % introChords.length;
        };

        playIntroChord(); 
        this.introInterval = setInterval(playIntroChord, 6000);
    }
    
    playIntroLofiCampfire() {
        if (!this.ctx || this.lofiPlaying) return;
        this.lofiPlaying = true;
        const t = this.ctx.currentTime;

        const wind = this.ctx.createBufferSource(); wind.buffer = this.noiseBuffer; wind.loop = true;
        const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass';
        const lfo = this.ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.15;
        const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 250;
        lfo.connect(lfoGain).connect(filter.frequency); filter.frequency.value = 350; lfo.start();
        const windGain = this.ctx.createGain(); windGain.gain.setValueAtTime(0, t); windGain.gain.linearRampToValueAtTime(0.1, t + 4);
        wind.connect(filter).connect(windGain).connect(this.masterGain); wind.start();
        this.introNodes.push(wind);

        const crackle = this.ctx.createBufferSource(); crackle.buffer = this.noiseBuffer; crackle.loop = true;
        const crackleFilter = this.ctx.createBiquadFilter(); crackleFilter.type = 'highpass'; crackleFilter.frequency.value = 3000;
        const crackleGain = this.ctx.createGain(); crackleGain.gain.setValueAtTime(0, t); crackleGain.gain.linearRampToValueAtTime(0.02, t + 3);
        crackle.connect(crackleFilter).connect(crackleGain).connect(this.masterGain); crackle.start();
        this.introNodes.push(crackle);

        const chords = [ 
            [220.0, 261.63, 329.63, 392.0], // Am7
            [174.61, 220.0, 261.63, 329.63] // Fmaj7
        ];
        let cIndex = 0;
        
        const playSoftChord = () => {
            if (this.ctx.state !== 'running' || !this.lofiPlaying) return;
            const ct = this.ctx.currentTime; const chord = chords[cIndex];
            chord.forEach((freq, i) => {
                const osc = this.ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = freq;
                const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0, ct + i*0.1);
                gain.gain.linearRampToValueAtTime(0.12, ct + 0.6 + i*0.1);
                gain.gain.exponentialRampToValueAtTime(0.01, ct + 4.5);
                osc.connect(lp).connect(gain).connect(this.reverbNode);
                osc.start(ct + i*0.1); osc.stop(ct + 5.0);
            });
            cIndex = (cIndex + 1) % chords.length;
        };
        
        playSoftChord();
        this.lofiInterval = setInterval(playSoftChord, 5000);
    }
    
    stopIntroBGM() {
        if (this.introInterval) clearInterval(this.introInterval);
        if (this.lofiInterval) clearInterval(this.lofiInterval);
        this.lofiPlaying = false;
        this.introNodes.forEach(n => { try { n.stop(); } catch(e){} }); this.introNodes = [];
    }

    startCaveBGM() {
        this.stopBGM();
        this.stopMenuBGM();
        this.stopIntroBGM();
        if (!this.ctx) return;
        this.caveBgmActive = true;
        this.currentBgmType = 'cave';

        const sub = this.ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.value = 65.41; 
        const subGain = this.ctx.createGain();
        subGain.gain.setValueAtTime(0, this.ctx.currentTime);
        subGain.gain.linearRampToValueAtTime(0.15, this.ctx.currentTime + 8); 
        sub.connect(subGain).connect(this.masterGain);
        sub.start();
        this.caveNodes.push(sub);

        const dripLoop = setInterval(() => {
            if (this.ctx.state !== 'running' || !this.caveBgmActive) return;
            if (Math.random() > 0.4) return; 
            const t = this.ctx.currentTime;
            
            const osc = this.ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(600 + Math.random() * 300, t);
            osc.frequency.exponentialRampToValueAtTime(400 + Math.random() * 100, t + 0.1);
            
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.08, t + 0.01); 
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4); 
            
            osc.connect(gain).connect(this.reverbNode);
            osc.start(t);
            osc.stop(t + 0.5);
        }, 1500);
        this.caveIntervals.push(dripLoop);

        const caveChords = [
            [130.81, 164.81, 196.00, 246.94], 
            [146.83, 174.61, 220.00, 261.63], 
            [174.61, 220.00, 261.63, 329.63], 
            [164.81, 196.00, 246.94, 293.66]  
        ];
        let cIndex = 0;

        const playCaveChord = () => {
            if (this.ctx.state !== 'running' || !this.caveBgmActive) return;
            const t = this.ctx.currentTime;
            const chord = caveChords[cIndex];

            sub.frequency.setTargetAtTime(chord[0] / 2, t, 2.0);

            chord.forEach((freq, i) => {
                const osc = this.ctx.createOscillator();
                osc.type = 'sine'; 
                osc.frequency.value = freq;

                const lfo = this.ctx.createOscillator();
                lfo.type = 'sine';
                lfo.frequency.value = 0.1 + Math.random() * 0.2; 
                const lfoGain = this.ctx.createGain();
                lfoGain.gain.value = 1.5; 
                lfo.connect(lfoGain).connect(osc.detune);
                lfo.start(t); lfo.stop(t + 10.0);

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.value = 350 + (i * 80); 

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0, t + i * 0.2); 
                gain.gain.linearRampToValueAtTime(0.12, t + 3.0 + i * 0.2); 
                gain.gain.exponentialRampToValueAtTime(0.01, t + 9.5); 

                osc.connect(filter).connect(gain).connect(this.reverbNode);
                osc.start(t + i * 0.2);
                osc.stop(t + 10.0);
            });
            cIndex = (cIndex + 1) % caveChords.length;
        };

        playCaveChord();
        const chordLoop = setInterval(playCaveChord, 10000); 
        this.caveIntervals.push(chordLoop);
    }

    stopCaveBGM() {
        this.caveBgmActive = false;
        if (this.caveIntervals) this.caveIntervals.forEach(clearInterval);
        this.caveIntervals = [];
        if (this.caveNodes) this.caveNodes.forEach(n => { try { n.stop(); } catch(e){} });
        this.caveNodes = [];
    }

    startBGM() {
        this.stopBGM(); 
        if (!this.ctx) return;
        
        this.currentBgmType = 'surface';

        const drone = this.ctx.createOscillator(); drone.type = 'sine'; drone.frequency.value = 55; 
        const droneGain = this.ctx.createGain(); droneGain.gain.value = 0.05; drone.connect(droneGain).connect(this.masterGain); drone.start(); this.bgmNodes.push(drone);

        this.bgmInterval = setInterval(() => {
            if (this.ctx.state !== 'running') return;
            const t = this.ctx.currentTime; const chord = this.chords[this.chordIndex];
            chord.forEach((freq, i) => {
                const osc = this.ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = freq;
                const warmFilter = this.ctx.createBiquadFilter(); warmFilter.type = 'lowpass'; warmFilter.frequency.value = 800; 
                const gain = this.ctx.createGain(); 
                gain.gain.setValueAtTime(0, t + i * 0.5); gain.gain.linearRampToValueAtTime(0.2, t + i * 0.5 + 1.0); gain.gain.exponentialRampToValueAtTime(0.01, t + i * 0.5 + 4.0); 
                osc.connect(warmFilter).connect(gain).connect(this.reverbNode); osc.connect(warmFilter).connect(gain).connect(this.masterGain);
                osc.start(t + i * 0.5); osc.stop(t + i * 0.5 + 4.0);
            });
            this.chordIndex = (this.chordIndex + 1) % this.chords.length;
        }, 4000); 
    }

    stopBGM() { 
        if (this.bgmInterval) clearInterval(this.bgmInterval); 
        this.bgmNodes.forEach(n => { try { n.stop(); } catch(e){} }); 
        this.bgmNodes = []; 
        this.stopCaveBGM(); 
        this.currentBgmType = null;
    }
    
    pauseBGM() { if(this.ctx && this.ctx.state === 'running') this.ctx.suspend(); }
    resumeBGM() { if(this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
}