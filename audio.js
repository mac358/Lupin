// ルパン三世 THE SHOOTING - オーディオマネージャー

class AudioManager {
    constructor() {
        this.audioContext = null;
        this.sounds = {};
        this.musicPlaying = false;
        this.sfxEnabled = true;
        this.musicEnabled = true;
        this.masterVolume = 0.7;

        this.initAudioContext();
    }

    initAudioContext() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }

    resumeContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }

    // シンプルな音を生成する関数群
    generateShot() {
        if (!this.audioContext || !this.sfxEnabled) return;
        this.resumeContext();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // 発射音 - 短いノイズ + トーン
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(150, now);
        oscillator.frequency.exponentialRampToValueAtTime(50, now + 0.1);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2000, now);
        filter.frequency.exponentialRampToValueAtTime(100, now + 0.1);

        gainNode.gain.setValueAtTime(0.3 * this.masterVolume, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

        oscillator.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start(now);
        oscillator.stop(now + 0.1);

        // ノイズパート
        this.playNoise(0.05, 200, 50);
    }

    generateHit() {
        if (!this.audioContext || !this.sfxEnabled) return;
        this.resumeContext();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(400, now);
        oscillator.frequency.exponentialRampToValueAtTime(100, now + 0.15);

        gainNode.gain.setValueAtTime(0.4 * this.masterVolume, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start(now);
        oscillator.stop(now + 0.15);
    }

    generateExplosion() {
        if (!this.audioContext || !this.sfxEnabled) return;
        this.resumeContext();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // 低音の爆発
        const oscillator1 = ctx.createOscillator();
        const gainNode1 = ctx.createGain();
        const filter1 = ctx.createBiquadFilter();

        oscillator1.type = 'sawtooth';
        oscillator1.frequency.setValueAtTime(100, now);
        oscillator1.frequency.exponentialRampToValueAtTime(20, now + 0.5);

        filter1.type = 'lowpass';
        filter1.frequency.setValueAtTime(500, now);
        filter1.frequency.exponentialRampToValueAtTime(50, now + 0.5);

        gainNode1.gain.setValueAtTime(0.5 * this.masterVolume, now);
        gainNode1.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

        oscillator1.connect(filter1);
        filter1.connect(gainNode1);
        gainNode1.connect(ctx.destination);

        oscillator1.start(now);
        oscillator1.stop(now + 0.5);

        // ノイズ
        this.playNoise(0.4, 1000, 100);
    }

    generatePowerUp() {
        if (!this.audioContext || !this.sfxEnabled) return;
        this.resumeContext();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // アルペジオ風の上昇音
        const notes = [440, 554, 659, 880];
        notes.forEach((freq, i) => {
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(freq, now + i * 0.08);

            gainNode.gain.setValueAtTime(0, now + i * 0.08);
            gainNode.gain.linearRampToValueAtTime(0.3 * this.masterVolume, now + i * 0.08 + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + i * 0.08 + 0.15);

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            oscillator.start(now + i * 0.08);
            oscillator.stop(now + i * 0.08 + 0.15);
        });
    }

    generateSelect() {
        if (!this.audioContext || !this.sfxEnabled) return;
        this.resumeContext();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(600, now);
        oscillator.frequency.setValueAtTime(800, now + 0.05);

        gainNode.gain.setValueAtTime(0.2 * this.masterVolume, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start(now);
        oscillator.stop(now + 0.15);
    }

    generateDamage() {
        if (!this.audioContext || !this.sfxEnabled) return;
        this.resumeContext();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(200, now);
        oscillator.frequency.exponentialRampToValueAtTime(50, now + 0.3);

        gainNode.gain.setValueAtTime(0.4 * this.masterVolume, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start(now);
        oscillator.stop(now + 0.3);
    }

    generateBossAlert() {
        if (!this.audioContext || !this.sfxEnabled) return;
        this.resumeContext();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // 警告音
        for (let i = 0; i < 3; i++) {
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(880, now + i * 0.3);

            gainNode.gain.setValueAtTime(0, now + i * 0.3);
            gainNode.gain.linearRampToValueAtTime(0.3 * this.masterVolume, now + i * 0.3 + 0.05);
            gainNode.gain.linearRampToValueAtTime(0, now + i * 0.3 + 0.2);

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            oscillator.start(now + i * 0.3);
            oscillator.stop(now + i * 0.3 + 0.2);
        }
    }

    generateStageClear() {
        if (!this.audioContext || !this.sfxEnabled) return;
        this.resumeContext();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // 勝利のファンファーレ
        const melody = [
            { freq: 523, time: 0, duration: 0.15 },
            { freq: 659, time: 0.15, duration: 0.15 },
            { freq: 784, time: 0.3, duration: 0.15 },
            { freq: 1047, time: 0.45, duration: 0.4 }
        ];

        melody.forEach(note => {
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(note.freq, now + note.time);

            gainNode.gain.setValueAtTime(0, now + note.time);
            gainNode.gain.linearRampToValueAtTime(0.3 * this.masterVolume, now + note.time + 0.02);
            gainNode.gain.linearRampToValueAtTime(0.3 * this.masterVolume, now + note.time + note.duration - 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + note.time + note.duration);

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            oscillator.start(now + note.time);
            oscillator.stop(now + note.time + note.duration);
        });
    }

    generateGameOver() {
        if (!this.audioContext || !this.sfxEnabled) return;
        this.resumeContext();

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // 下降する悲しいメロディ
        const melody = [
            { freq: 440, time: 0 },
            { freq: 392, time: 0.3 },
            { freq: 349, time: 0.6 },
            { freq: 294, time: 0.9 }
        ];

        melody.forEach((note, i) => {
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            oscillator.type = 'triangle';
            oscillator.frequency.setValueAtTime(note.freq, now + note.time);

            gainNode.gain.setValueAtTime(0, now + note.time);
            gainNode.gain.linearRampToValueAtTime(0.3 * this.masterVolume, now + note.time + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + note.time + 0.4);

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            oscillator.start(now + note.time);
            oscillator.stop(now + note.time + 0.5);
        });
    }

    playNoise(duration, startFreq, endFreq) {
        if (!this.audioContext) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // ノイズバッファを作成
        const bufferSize = ctx.sampleRate * duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(startFreq, now);
        filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.3 * this.masterVolume, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);

        noise.start(now);
    }

    // BGM生成（シンプルなループ）
    startTitleBGM() {
        if (!this.audioContext || !this.musicEnabled || this.musicPlaying) return;
        this.resumeContext();
        this.stopBGM();
        this.playTitleLoop();
        this.musicPlaying = true;
    }

    playTitleLoop() {
        if (!this.musicEnabled || !this.musicPlaying) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // シンプルなベースライン
        const bassNotes = [
            { freq: 110, time: 0 },
            { freq: 110, time: 0.5 },
            { freq: 146.83, time: 1 },
            { freq: 146.83, time: 1.5 },
            { freq: 130.81, time: 2 },
            { freq: 130.81, time: 2.5 },
            { freq: 146.83, time: 3 },
            { freq: 164.81, time: 3.5 }
        ];

        bassNotes.forEach(note => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(note.freq, now + note.time);

            gain.gain.setValueAtTime(0, now + note.time);
            gain.gain.linearRampToValueAtTime(0.15 * this.masterVolume, now + note.time + 0.05);
            gain.gain.linearRampToValueAtTime(0.1 * this.masterVolume, now + note.time + 0.3);
            gain.gain.linearRampToValueAtTime(0, now + note.time + 0.45);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now + note.time);
            osc.stop(now + note.time + 0.5);
        });

        // 4秒後にループ
        this.bgmTimeout = setTimeout(() => {
            if (this.musicPlaying && this.musicEnabled) {
                this.playTitleLoop();
            }
        }, 4000);
    }

    startGameBGM() {
        if (!this.audioContext || !this.musicEnabled) return;
        this.resumeContext();
        this.stopBGM();
        this.musicPlaying = true;
        this.playGameLoop();
    }

    playGameLoop() {
        if (!this.musicEnabled || !this.musicPlaying) return;

        const ctx = this.audioContext;
        const now = ctx.currentTime;

        // より激しいゲーム中のBGM
        const bassPattern = [
            { freq: 82.41, time: 0 },
            { freq: 82.41, time: 0.25 },
            { freq: 110, time: 0.5 },
            { freq: 82.41, time: 0.75 },
            { freq: 98, time: 1 },
            { freq: 98, time: 1.25 },
            { freq: 110, time: 1.5 },
            { freq: 130.81, time: 1.75 }
        ];

        bassPattern.forEach(note => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(note.freq, now + note.time);

            gain.gain.setValueAtTime(0, now + note.time);
            gain.gain.linearRampToValueAtTime(0.12 * this.masterVolume, now + note.time + 0.02);
            gain.gain.linearRampToValueAtTime(0.08 * this.masterVolume, now + note.time + 0.15);
            gain.gain.linearRampToValueAtTime(0, now + note.time + 0.2);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now + note.time);
            osc.stop(now + note.time + 0.25);
        });

        // ドラムパターン
        for (let i = 0; i < 8; i++) {
            const time = i * 0.25;

            // キック（偶数拍）
            if (i % 2 === 0) {
                this.scheduleKick(now + time);
            }

            // ハイハット
            this.scheduleHihat(now + time);
        }

        this.bgmTimeout = setTimeout(() => {
            if (this.musicPlaying && this.musicEnabled) {
                this.playGameLoop();
            }
        }, 2000);
    }

    scheduleKick(time) {
        const ctx = this.audioContext;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, time);
        osc.frequency.exponentialRampToValueAtTime(50, time + 0.1);

        gain.gain.setValueAtTime(0.3 * this.masterVolume, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.1);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(time);
        osc.stop(time + 0.1);
    }

    scheduleHihat(time) {
        const ctx = this.audioContext;
        const bufferSize = ctx.sampleRate * 0.05;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(8000, time);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.08 * this.masterVolume, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.05);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        noise.start(time);
    }

    stopBGM() {
        this.musicPlaying = false;
        if (this.bgmTimeout) {
            clearTimeout(this.bgmTimeout);
            this.bgmTimeout = null;
        }
    }

    toggleMusic() {
        this.musicEnabled = !this.musicEnabled;
        if (!this.musicEnabled) {
            this.stopBGM();
        }
        return this.musicEnabled;
    }

    toggleSFX() {
        this.sfxEnabled = !this.sfxEnabled;
        return this.sfxEnabled;
    }

    setVolume(vol) {
        this.masterVolume = Math.max(0, Math.min(1, vol));
    }
}

// グローバルインスタンス
const audioManager = new AudioManager();
