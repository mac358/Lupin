// ルパン三世 THE SHOOTING - メインゲームロジック

// ゲーム定数
const GAME_CONFIG = {
    FPS: 60,
    PLAYER_SPEED: 5,
    BULLET_SPEED: 12,
    ENEMY_SPEED: 3,
    MAX_LIVES: 3,
    INVINCIBLE_TIME: 2000,
    SPECIAL_COOLDOWN: 5000
};

// キャラクター設定
const CHARACTERS = {
    lupin: {
        name: 'ルパン三世',
        color: '#dc143c',
        bulletColor: '#ffd700',
        speed: 5,
        fireRate: 200,
        bulletDamage: 1,
        special: 'rapid', // 連射
        specialDuration: 3000
    },
    jigen: {
        name: '次元大介',
        color: '#2f4f4f',
        bulletColor: '#ff6600',
        speed: 4,
        fireRate: 400,
        bulletDamage: 2,
        special: 'pierce', // 貫通
        specialDuration: 3000
    },
    goemon: {
        name: '石川五ェ門',
        color: '#daa520',
        bulletColor: '#87ceeb',
        speed: 6,
        fireRate: 300,
        bulletDamage: 1.5,
        special: 'slash', // 斬撃波
        specialDuration: 2000
    },
    fujiko: {
        name: '峰不二子',
        color: '#ff69b4',
        bulletColor: '#ff1493',
        speed: 5,
        fireRate: 250,
        bulletDamage: 1,
        special: 'spread', // 拡散
        specialDuration: 3000
    }
};

// ステージ設定
const STAGES = [
    {
        name: 'カジノ強盗',
        background: '#1a1a2e',
        bgGradient: ['#1a1a2e', '#16213e', '#0f3460'],
        enemies: ['guard', 'guard', 'drone'],
        bossType: 'casino_boss',
        duration: 60000
    },
    {
        name: '追跡戦',
        background: '#0d1b2a',
        bgGradient: ['#0d1b2a', '#1b263b', '#415a77'],
        enemies: ['police', 'helicopter', 'bike'],
        bossType: 'zenigata',
        duration: 60000
    },
    {
        name: '秘密基地',
        background: '#2d132c',
        bgGradient: ['#2d132c', '#801336', '#c72c41'],
        enemies: ['soldier', 'turret', 'robot'],
        bossType: 'final_boss',
        duration: 90000
    }
];

// ゲームクラス
class LupinShootingGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        // 画面要素
        this.screens = {
            title: document.getElementById('title-screen'),
            select: document.getElementById('select-screen'),
            game: document.getElementById('game-screen'),
            clear: document.getElementById('clear-screen'),
            gameover: document.getElementById('gameover-screen')
        };

        // ゲーム状態
        this.gameState = 'title';
        this.selectedCharacter = 'lupin';
        this.currentStage = 0;
        this.score = 0;
        this.lives = GAME_CONFIG.MAX_LIVES;
        this.isRunning = false;
        this.isPaused = false;

        // ゲームオブジェクト
        this.player = null;
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.powerUps = [];
        this.particles = [];
        this.boss = null;

        // 入力状態
        this.keys = {
            up: false,
            down: false,
            left: false,
            right: false,
            fire: false,
            special: false
        };

        // タイマー
        this.lastTime = 0;
        this.deltaTime = 0;
        this.enemySpawnTimer = 0;
        this.stageTimer = 0;
        this.lastFireTime = 0;
        this.specialCooldown = 0;
        this.invincibleTimer = 0;

        // 背景スクロール
        this.bgOffset = 0;
        this.stars = [];

        this.init();
    }

    init() {
        this.setupCanvas();
        this.setupEventListeners();
        this.showScreen('title');

        // 初期化時にオーディオコンテキストを準備
        document.addEventListener('click', () => {
            audioManager.resumeContext();
        }, { once: true });

        document.addEventListener('touchstart', () => {
            audioManager.resumeContext();
        }, { once: true });
    }

    setupCanvas() {
        const resize = () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            this.generateStars();
        };
        resize();
        window.addEventListener('resize', resize);
    }

    generateStars() {
        this.stars = [];
        for (let i = 0; i < 100; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2 + 1,
                speed: Math.random() * 2 + 1
            });
        }
    }

    setupEventListeners() {
        // タイトル画面
        document.getElementById('start-btn').addEventListener('click', () => {
            audioManager.generateSelect();
            this.showScreen('select');
        });

        // キャラクター選択
        document.querySelectorAll('.char-option').forEach(option => {
            option.addEventListener('click', (e) => {
                document.querySelectorAll('.char-option').forEach(o => o.classList.remove('selected'));
                option.classList.add('selected');
                this.selectedCharacter = option.dataset.char;
                audioManager.generateSelect();

                // 少し待ってからゲーム開始
                setTimeout(() => {
                    this.startGame();
                }, 500);
            });
        });

        // ゲームオーバー
        document.getElementById('retry-btn').addEventListener('click', () => {
            audioManager.generateSelect();
            this.startGame();
        });

        document.getElementById('title-btn').addEventListener('click', () => {
            audioManager.generateSelect();
            this.showScreen('title');
            audioManager.startTitleBGM();
        });

        // ステージクリア
        document.getElementById('next-btn').addEventListener('click', () => {
            audioManager.generateSelect();
            this.nextStage();
        });

        // キーボード入力
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // モバイルコントロール
        this.setupMobileControls();
    }

    setupMobileControls() {
        const dPad = document.querySelectorAll('.d-btn');
        const fireBtn = document.getElementById('fire-btn');
        const specialBtn = document.getElementById('special-btn');

        // D-Pad
        dPad.forEach(btn => {
            const dir = btn.dataset.dir;

            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.keys[dir] = true;
            });

            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.keys[dir] = false;
            });

            btn.addEventListener('mousedown', () => this.keys[dir] = true);
            btn.addEventListener('mouseup', () => this.keys[dir] = false);
            btn.addEventListener('mouseleave', () => this.keys[dir] = false);
        });

        // Fire button
        const handleFireStart = (e) => {
            e.preventDefault();
            this.keys.fire = true;
        };
        const handleFireEnd = (e) => {
            e.preventDefault();
            this.keys.fire = false;
        };

        fireBtn.addEventListener('touchstart', handleFireStart);
        fireBtn.addEventListener('touchend', handleFireEnd);
        fireBtn.addEventListener('mousedown', handleFireStart);
        fireBtn.addEventListener('mouseup', handleFireEnd);
        fireBtn.addEventListener('mouseleave', handleFireEnd);

        // Special button
        const handleSpecialStart = (e) => {
            e.preventDefault();
            this.keys.special = true;
            this.activateSpecial();
        };
        const handleSpecialEnd = (e) => {
            e.preventDefault();
            this.keys.special = false;
        };

        specialBtn.addEventListener('touchstart', handleSpecialStart);
        specialBtn.addEventListener('touchend', handleSpecialEnd);
        specialBtn.addEventListener('mousedown', handleSpecialStart);
        specialBtn.addEventListener('mouseup', handleSpecialEnd);
    }

    handleKeyDown(e) {
        switch (e.code) {
            case 'ArrowUp':
            case 'KeyW':
                this.keys.up = true;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.keys.down = true;
                break;
            case 'ArrowLeft':
            case 'KeyA':
                this.keys.left = true;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.keys.right = true;
                break;
            case 'Space':
            case 'KeyZ':
                this.keys.fire = true;
                break;
            case 'KeyX':
            case 'ShiftLeft':
                this.keys.special = true;
                this.activateSpecial();
                break;
            case 'KeyP':
                this.togglePause();
                break;
        }
    }

    handleKeyUp(e) {
        switch (e.code) {
            case 'ArrowUp':
            case 'KeyW':
                this.keys.up = false;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.keys.down = false;
                break;
            case 'ArrowLeft':
            case 'KeyA':
                this.keys.left = false;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.keys.right = false;
                break;
            case 'Space':
            case 'KeyZ':
                this.keys.fire = false;
                break;
            case 'KeyX':
            case 'ShiftLeft':
                this.keys.special = false;
                break;
        }
    }

    showScreen(screenName) {
        Object.values(this.screens).forEach(screen => {
            screen.classList.remove('active');
        });
        this.screens[screenName].classList.add('active');
        this.gameState = screenName;

        if (screenName === 'title') {
            audioManager.startTitleBGM();
        }
    }

    startGame() {
        this.currentStage = 0;
        this.score = 0;
        this.lives = GAME_CONFIG.MAX_LIVES;
        this.initStage();
        this.showScreen('game');
        audioManager.stopBGM();
        audioManager.startGameBGM();
        this.isRunning = true;
        this.lastTime = performance.now();
        this.gameLoop();
    }

    initStage() {
        const charConfig = CHARACTERS[this.selectedCharacter];
        const stage = STAGES[this.currentStage];

        // プレイヤー初期化
        this.player = {
            x: 100,
            y: this.canvas.height / 2,
            width: 50,
            height: 30,
            speed: charConfig.speed,
            fireRate: charConfig.fireRate,
            bulletDamage: charConfig.bulletDamage,
            color: charConfig.color,
            bulletColor: charConfig.bulletColor,
            special: charConfig.special,
            specialActive: false,
            specialTimer: 0
        };

        // 状態リセット
        this.bullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.powerUps = [];
        this.particles = [];
        this.boss = null;
        this.enemySpawnTimer = 0;
        this.stageTimer = 0;
        this.lastFireTime = 0;
        this.specialCooldown = 0;
        this.invincibleTimer = 0;

        // UI更新
        this.updateUI();
    }

    nextStage() {
        this.currentStage++;
        if (this.currentStage >= STAGES.length) {
            // ゲームクリア
            this.showScreen('gameover');
            document.getElementById('final-score').textContent = this.score;
            audioManager.stopBGM();
            audioManager.generateStageClear();
        } else {
            this.initStage();
            this.showScreen('game');
            audioManager.startGameBGM();
            this.isRunning = true;
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }

    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('stage').textContent = this.currentStage + 1;

        const livesContainer = document.getElementById('lives');
        livesContainer.innerHTML = '';
        for (let i = 0; i < GAME_CONFIG.MAX_LIVES; i++) {
            const lifeIcon = document.createElement('div');
            lifeIcon.className = 'life-icon' + (i >= this.lives ? ' lost' : '');
            livesContainer.appendChild(lifeIcon);
        }
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        if (!this.isPaused) {
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }

    gameLoop(currentTime = performance.now()) {
        if (!this.isRunning || this.isPaused) return;

        this.deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        this.update(this.deltaTime);
        this.render();

        requestAnimationFrame((time) => this.gameLoop(time));
    }

    update(dt) {
        // ステージタイマー
        this.stageTimer += dt;

        // クールダウン更新
        if (this.specialCooldown > 0) {
            this.specialCooldown -= dt;
        }

        if (this.invincibleTimer > 0) {
            this.invincibleTimer -= dt;
        }

        // スペシャルタイマー
        if (this.player.specialActive) {
            this.player.specialTimer -= dt;
            if (this.player.specialTimer <= 0) {
                this.player.specialActive = false;
            }
        }

        // プレイヤー移動
        this.updatePlayer();

        // 発射
        if (this.keys.fire) {
            this.fire();
        }

        // 弾更新
        this.updateBullets();

        // 敵スポーン
        this.spawnEnemies(dt);

        // 敵更新
        this.updateEnemies();

        // ボス
        if (this.boss) {
            this.updateBoss();
        }

        // 敵弾更新
        this.updateEnemyBullets();

        // パワーアップ
        this.updatePowerUps();

        // パーティクル
        this.updateParticles();

        // 衝突判定
        this.checkCollisions();

        // ボス出現チェック
        this.checkBossSpawn();

        // UI更新
        this.updateUI();
    }

    updatePlayer() {
        const speed = this.player.speed;

        if (this.keys.up) {
            this.player.y -= speed;
        }
        if (this.keys.down) {
            this.player.y += speed;
        }
        if (this.keys.left) {
            this.player.x -= speed;
        }
        if (this.keys.right) {
            this.player.x += speed;
        }

        // 画面内に制限
        this.player.x = Math.max(0, Math.min(this.canvas.width - this.player.width, this.player.x));
        this.player.y = Math.max(0, Math.min(this.canvas.height - this.player.height, this.player.y));
    }

    fire() {
        const now = performance.now();
        let fireRate = this.player.fireRate;

        // スペシャル: 連射
        if (this.player.specialActive && this.player.special === 'rapid') {
            fireRate = fireRate / 3;
        }

        if (now - this.lastFireTime < fireRate) return;
        this.lastFireTime = now;

        audioManager.generateShot();

        const bulletBase = {
            x: this.player.x + this.player.width,
            y: this.player.y + this.player.height / 2,
            width: 15,
            height: 4,
            speed: GAME_CONFIG.BULLET_SPEED,
            damage: this.player.bulletDamage,
            color: this.player.bulletColor,
            pierce: this.player.specialActive && this.player.special === 'pierce'
        };

        // スペシャル: 拡散
        if (this.player.specialActive && this.player.special === 'spread') {
            for (let angle = -30; angle <= 30; angle += 15) {
                const rad = angle * Math.PI / 180;
                this.bullets.push({
                    ...bulletBase,
                    vx: Math.cos(rad) * bulletBase.speed,
                    vy: Math.sin(rad) * bulletBase.speed
                });
            }
        }
        // スペシャル: 斬撃波
        else if (this.player.specialActive && this.player.special === 'slash') {
            this.bullets.push({
                ...bulletBase,
                width: 60,
                height: 20,
                damage: bulletBase.damage * 3,
                vx: bulletBase.speed,
                vy: 0,
                isSlash: true
            });
        }
        // 通常弾
        else {
            this.bullets.push({
                ...bulletBase,
                vx: bulletBase.speed,
                vy: 0
            });
        }
    }

    activateSpecial() {
        if (this.specialCooldown > 0 || this.player.specialActive) return;

        const charConfig = CHARACTERS[this.selectedCharacter];
        this.player.specialActive = true;
        this.player.specialTimer = charConfig.specialDuration;
        this.specialCooldown = GAME_CONFIG.SPECIAL_COOLDOWN;

        audioManager.generatePowerUp();

        // 斬撃波の場合、即座に発射
        if (this.player.special === 'slash') {
            this.fire();
        }
    }

    updateBullets() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.x += bullet.vx;
            bullet.y += bullet.vy;

            // 画面外
            if (bullet.x > this.canvas.width || bullet.x < 0 ||
                bullet.y > this.canvas.height || bullet.y < 0) {
                this.bullets.splice(i, 1);
            }
        }
    }

    spawnEnemies(dt) {
        if (this.boss) return; // ボス戦中はスポーンしない

        this.enemySpawnTimer += dt;
        const spawnInterval = 1500 - (this.currentStage * 300);

        if (this.enemySpawnTimer >= spawnInterval) {
            this.enemySpawnTimer = 0;

            const stage = STAGES[this.currentStage];
            const enemyType = stage.enemies[Math.floor(Math.random() * stage.enemies.length)];

            this.spawnEnemy(enemyType);
        }
    }

    spawnEnemy(type) {
        const enemy = {
            x: this.canvas.width,
            y: Math.random() * (this.canvas.height - 60) + 30,
            width: 40,
            height: 40,
            speed: GAME_CONFIG.ENEMY_SPEED,
            health: 1,
            maxHealth: 1,
            type: type,
            color: '#ff0000',
            fireTimer: 0,
            fireRate: 2000,
            pattern: 'straight',
            score: 100
        };

        switch (type) {
            case 'guard':
                enemy.color = '#4169e1';
                enemy.health = 1;
                enemy.score = 100;
                break;
            case 'drone':
                enemy.color = '#808080';
                enemy.width = 30;
                enemy.height = 30;
                enemy.speed = 5;
                enemy.pattern = 'wave';
                enemy.score = 150;
                break;
            case 'police':
                enemy.color = '#1e90ff';
                enemy.health = 2;
                enemy.maxHealth = 2;
                enemy.fireRate = 1500;
                enemy.score = 200;
                break;
            case 'helicopter':
                enemy.color = '#2f4f4f';
                enemy.width = 60;
                enemy.height = 35;
                enemy.speed = 2;
                enemy.health = 3;
                enemy.maxHealth = 3;
                enemy.fireRate = 1000;
                enemy.score = 300;
                break;
            case 'bike':
                enemy.color = '#8b0000';
                enemy.speed = 7;
                enemy.pattern = 'zigzag';
                enemy.score = 150;
                break;
            case 'soldier':
                enemy.color = '#556b2f';
                enemy.health = 2;
                enemy.maxHealth = 2;
                enemy.fireRate = 1200;
                enemy.score = 250;
                break;
            case 'turret':
                enemy.color = '#696969';
                enemy.width = 45;
                enemy.height = 45;
                enemy.speed = 0;
                enemy.health = 4;
                enemy.maxHealth = 4;
                enemy.fireRate = 800;
                enemy.score = 400;
                break;
            case 'robot':
                enemy.color = '#c0c0c0';
                enemy.width = 55;
                enemy.height = 55;
                enemy.speed = 1.5;
                enemy.health = 5;
                enemy.maxHealth = 5;
                enemy.fireRate = 1500;
                enemy.score = 500;
                break;
        }

        this.enemies.push(enemy);
    }

    updateEnemies() {
        const time = performance.now() / 1000;

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];

            // 移動パターン
            switch (enemy.pattern) {
                case 'straight':
                    enemy.x -= enemy.speed;
                    break;
                case 'wave':
                    enemy.x -= enemy.speed;
                    enemy.y += Math.sin(time * 5 + i) * 3;
                    break;
                case 'zigzag':
                    enemy.x -= enemy.speed;
                    enemy.y += Math.sin(time * 8 + i) * 5;
                    break;
            }

            // 敵の発射
            enemy.fireTimer += this.deltaTime;
            if (enemy.fireTimer >= enemy.fireRate && enemy.speed < 5) {
                enemy.fireTimer = 0;
                this.enemyFire(enemy);
            }

            // 画面外
            if (enemy.x < -enemy.width) {
                this.enemies.splice(i, 1);
            }

            // 画面内に制限
            enemy.y = Math.max(0, Math.min(this.canvas.height - enemy.height, enemy.y));
        }
    }

    enemyFire(enemy) {
        const dx = this.player.x - enemy.x;
        const dy = this.player.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        this.enemyBullets.push({
            x: enemy.x,
            y: enemy.y + enemy.height / 2,
            width: 8,
            height: 8,
            vx: (dx / dist) * 6,
            vy: (dy / dist) * 6,
            color: '#ff4444'
        });
    }

    updateEnemyBullets() {
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];
            bullet.x += bullet.vx;
            bullet.y += bullet.vy;

            // 画面外
            if (bullet.x < 0 || bullet.x > this.canvas.width ||
                bullet.y < 0 || bullet.y > this.canvas.height) {
                this.enemyBullets.splice(i, 1);
            }
        }
    }

    checkBossSpawn() {
        const stage = STAGES[this.currentStage];
        if (!this.boss && this.stageTimer >= stage.duration - 10000 && this.enemies.length === 0) {
            this.spawnBoss();
        }
    }

    spawnBoss() {
        audioManager.generateBossAlert();

        const stage = STAGES[this.currentStage];
        this.boss = {
            x: this.canvas.width - 150,
            y: this.canvas.height / 2 - 50,
            width: 120,
            height: 100,
            health: 50 + (this.currentStage * 30),
            maxHealth: 50 + (this.currentStage * 30),
            type: stage.bossType,
            fireTimer: 0,
            fireRate: 500,
            pattern: 0,
            patternTimer: 0,
            score: 5000 + (this.currentStage * 2000)
        };

        // ボスの色
        switch (stage.bossType) {
            case 'casino_boss':
                this.boss.color = '#ffd700';
                break;
            case 'zenigata':
                this.boss.color = '#d2b48c';
                break;
            case 'final_boss':
                this.boss.color = '#8b0000';
                break;
        }
    }

    updateBoss() {
        const time = performance.now() / 1000;

        // 移動パターン
        this.boss.y = this.canvas.height / 2 + Math.sin(time * 2) * 100 - 50;
        this.boss.y = Math.max(50, Math.min(this.canvas.height - this.boss.height - 50, this.boss.y));

        // 発射
        this.boss.fireTimer += this.deltaTime;
        if (this.boss.fireTimer >= this.boss.fireRate) {
            this.boss.fireTimer = 0;
            this.bossFire();
        }

        // パターン切り替え
        this.boss.patternTimer += this.deltaTime;
        if (this.boss.patternTimer >= 5000) {
            this.boss.patternTimer = 0;
            this.boss.pattern = (this.boss.pattern + 1) % 3;
        }
    }

    bossFire() {
        switch (this.boss.pattern) {
            case 0: // 直線3発
                for (let i = -1; i <= 1; i++) {
                    this.enemyBullets.push({
                        x: this.boss.x,
                        y: this.boss.y + this.boss.height / 2 + i * 20,
                        width: 12,
                        height: 12,
                        vx: -8,
                        vy: 0,
                        color: '#ff0000'
                    });
                }
                break;
            case 1: // 扇状
                for (let angle = -30; angle <= 30; angle += 15) {
                    const rad = (180 + angle) * Math.PI / 180;
                    this.enemyBullets.push({
                        x: this.boss.x,
                        y: this.boss.y + this.boss.height / 2,
                        width: 10,
                        height: 10,
                        vx: Math.cos(rad) * 7,
                        vy: Math.sin(rad) * 7,
                        color: '#ff6600'
                    });
                }
                break;
            case 2: // 狙い撃ち
                const dx = this.player.x - this.boss.x;
                const dy = this.player.y - this.boss.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                this.enemyBullets.push({
                    x: this.boss.x,
                    y: this.boss.y + this.boss.height / 2,
                    width: 15,
                    height: 15,
                    vx: (dx / dist) * 10,
                    vy: (dy / dist) * 10,
                    color: '#ff00ff'
                });
                break;
        }
    }

    updatePowerUps() {
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            powerUp.x -= 2;

            // 画面外
            if (powerUp.x < -powerUp.width) {
                this.powerUps.splice(i, 1);
            }
        }
    }

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= this.deltaTime;
            p.alpha = p.life / p.maxLife;

            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    checkCollisions() {
        // 弾と敵
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];

            // 通常敵
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const enemy = this.enemies[j];
                if (this.isColliding(bullet, enemy)) {
                    enemy.health -= bullet.damage;
                    if (!bullet.pierce) {
                        this.bullets.splice(i, 1);
                    }

                    audioManager.generateHit();
                    this.createHitParticles(enemy.x, enemy.y);

                    if (enemy.health <= 0) {
                        this.score += enemy.score;
                        this.createExplosionParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
                        audioManager.generateExplosion();

                        // パワーアップドロップ
                        if (Math.random() < 0.2) {
                            this.spawnPowerUp(enemy.x, enemy.y);
                        }

                        this.enemies.splice(j, 1);
                    }
                    break;
                }
            }

            // ボス
            if (this.boss && this.isColliding(bullet, this.boss)) {
                this.boss.health -= bullet.damage;
                if (!bullet.pierce) {
                    this.bullets.splice(i, 1);
                }

                audioManager.generateHit();
                this.createHitParticles(this.boss.x, this.boss.y + this.boss.height / 2);

                if (this.boss.health <= 0) {
                    this.score += this.boss.score;
                    this.createExplosionParticles(this.boss.x + this.boss.width / 2, this.boss.y + this.boss.height / 2, 30);
                    audioManager.generateExplosion();
                    this.boss = null;
                    this.stageClear();
                }
            }
        }

        // プレイヤーと敵弾
        if (this.invincibleTimer <= 0) {
            for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
                if (this.isColliding(this.player, this.enemyBullets[i])) {
                    this.playerHit();
                    this.enemyBullets.splice(i, 1);
                    break;
                }
            }

            // プレイヤーと敵
            for (const enemy of this.enemies) {
                if (this.isColliding(this.player, enemy)) {
                    this.playerHit();
                    break;
                }
            }

            // プレイヤーとボス
            if (this.boss && this.isColliding(this.player, this.boss)) {
                this.playerHit();
            }
        }

        // プレイヤーとパワーアップ
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            if (this.isColliding(this.player, this.powerUps[i])) {
                this.collectPowerUp(this.powerUps[i]);
                this.powerUps.splice(i, 1);
            }
        }
    }

    isColliding(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }

    playerHit() {
        this.lives--;
        this.invincibleTimer = GAME_CONFIG.INVINCIBLE_TIME;
        audioManager.generateDamage();
        this.createExplosionParticles(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2, 10);

        if (this.lives <= 0) {
            this.gameOver();
        }
    }

    spawnPowerUp(x, y) {
        const types = ['life', 'power', 'speed'];
        const type = types[Math.floor(Math.random() * types.length)];

        this.powerUps.push({
            x: x,
            y: y,
            width: 25,
            height: 25,
            type: type
        });
    }

    collectPowerUp(powerUp) {
        audioManager.generatePowerUp();

        switch (powerUp.type) {
            case 'life':
                if (this.lives < GAME_CONFIG.MAX_LIVES) {
                    this.lives++;
                }
                break;
            case 'power':
                this.player.bulletDamage += 0.5;
                break;
            case 'speed':
                this.player.speed = Math.min(this.player.speed + 1, 10);
                break;
        }
    }

    createHitParticles(x, y) {
        for (let i = 0; i < 5; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 3 + 2;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: Math.random() * 4 + 2,
                color: '#ffff00',
                life: 300,
                maxLife: 300,
                alpha: 1
            });
        }
    }

    createExplosionParticles(x, y, count = 15) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 5 + 2;
            const colors = ['#ff0000', '#ff6600', '#ffff00', '#ffffff'];
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: Math.random() * 8 + 4,
                color: colors[Math.floor(Math.random() * colors.length)],
                life: 500,
                maxLife: 500,
                alpha: 1
            });
        }
    }

    stageClear() {
        this.isRunning = false;
        audioManager.stopBGM();
        audioManager.generateStageClear();

        const timeBonus = Math.max(0, Math.floor((STAGES[this.currentStage].duration - this.stageTimer) / 100));
        const totalScore = this.score + timeBonus;

        document.getElementById('clear-score').textContent = this.score;
        document.getElementById('time-bonus').textContent = timeBonus;
        document.getElementById('total-score').textContent = totalScore;

        this.score = totalScore;

        setTimeout(() => {
            this.showScreen('clear');
        }, 1000);
    }

    gameOver() {
        this.isRunning = false;
        audioManager.stopBGM();
        audioManager.generateGameOver();

        document.getElementById('final-score').textContent = this.score;

        setTimeout(() => {
            this.showScreen('gameover');
        }, 1500);
    }

    render() {
        const ctx = this.ctx;
        const stage = STAGES[this.currentStage];

        // 背景
        const gradient = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        stage.bgGradient.forEach((color, i) => {
            gradient.addColorStop(i / (stage.bgGradient.length - 1), color);
        });
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 星
        this.bgOffset += 2;
        this.stars.forEach(star => {
            const x = (star.x - this.bgOffset * star.speed) % this.canvas.width;
            ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + star.size * 0.2})`;
            ctx.beginPath();
            ctx.arc(x < 0 ? x + this.canvas.width : x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // パーティクル
        this.particles.forEach(p => {
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;

        // パワーアップ
        this.powerUps.forEach(powerUp => {
            ctx.save();
            ctx.translate(powerUp.x + powerUp.width / 2, powerUp.y + powerUp.height / 2);
            ctx.rotate(performance.now() / 500);

            let color;
            switch (powerUp.type) {
                case 'life':
                    color = '#ff0000';
                    break;
                case 'power':
                    color = '#ffd700';
                    break;
                case 'speed':
                    color = '#00ff00';
                    break;
            }

            ctx.fillStyle = color;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -powerUp.height / 2);
            for (let i = 1; i < 5; i++) {
                const angle = (i * 144 - 90) * Math.PI / 180;
                ctx.lineTo(Math.cos(angle) * powerUp.width / 2, Math.sin(angle) * powerUp.height / 2);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.restore();
        });

        // 敵
        this.enemies.forEach(enemy => {
            this.renderEnemy(enemy);
        });

        // ボス
        if (this.boss) {
            this.renderBoss();
        }

        // 敵弾
        this.enemyBullets.forEach(bullet => {
            ctx.fillStyle = bullet.color;
            ctx.beginPath();
            ctx.arc(bullet.x + bullet.width / 2, bullet.y + bullet.height / 2, bullet.width / 2, 0, Math.PI * 2);
            ctx.fill();

            // グロー
            ctx.shadowColor = bullet.color;
            ctx.shadowBlur = 10;
            ctx.fill();
            ctx.shadowBlur = 0;
        });

        // プレイヤー弾
        this.bullets.forEach(bullet => {
            if (bullet.isSlash) {
                // 斬撃波
                ctx.fillStyle = bullet.color;
                ctx.save();
                ctx.translate(bullet.x + bullet.width / 2, bullet.y);
                ctx.beginPath();
                ctx.moveTo(-bullet.width / 2, 0);
                ctx.lineTo(0, -bullet.height / 2);
                ctx.lineTo(bullet.width / 2, 0);
                ctx.lineTo(0, bullet.height / 2);
                ctx.closePath();
                ctx.fill();
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 15;
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.restore();
            } else {
                ctx.fillStyle = bullet.color;
                ctx.fillRect(bullet.x, bullet.y - bullet.height / 2, bullet.width, bullet.height);

                // グロー
                ctx.shadowColor = bullet.color;
                ctx.shadowBlur = 8;
                ctx.fillRect(bullet.x, bullet.y - bullet.height / 2, bullet.width, bullet.height);
                ctx.shadowBlur = 0;
            }
        });

        // プレイヤー
        this.renderPlayer();

        // ボス警告
        if (this.boss && this.boss.health > this.boss.maxHealth * 0.8) {
            ctx.fillStyle = `rgba(255, 0, 0, ${0.3 + Math.sin(performance.now() / 100) * 0.2})`;
            ctx.font = 'bold 48px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('WARNING!', this.canvas.width / 2, this.canvas.height / 2);
        }

        // ステージ表示
        if (this.stageTimer < 3000) {
            const alpha = this.stageTimer < 2000 ? 1 : 1 - (this.stageTimer - 2000) / 1000;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#ffd700';
            ctx.font = 'bold 36px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`STAGE ${this.currentStage + 1}`, this.canvas.width / 2, this.canvas.height / 2 - 30);
            ctx.font = '24px sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(STAGES[this.currentStage].name, this.canvas.width / 2, this.canvas.height / 2 + 10);
            ctx.globalAlpha = 1;
        }
    }

    renderPlayer() {
        const ctx = this.ctx;
        const p = this.player;

        // 無敵時間中は点滅
        if (this.invincibleTimer > 0 && Math.floor(performance.now() / 100) % 2 === 0) {
            return;
        }

        ctx.save();
        ctx.translate(p.x + p.width / 2, p.y + p.height / 2);

        // 機体本体
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(p.width / 2, 0);
        ctx.lineTo(-p.width / 2, -p.height / 2);
        ctx.lineTo(-p.width / 3, 0);
        ctx.lineTo(-p.width / 2, p.height / 2);
        ctx.closePath();
        ctx.fill();

        // コックピット
        ctx.fillStyle = '#87ceeb';
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // エンジン炎
        ctx.fillStyle = '#ffa500';
        ctx.beginPath();
        ctx.moveTo(-p.width / 3, -3);
        ctx.lineTo(-p.width / 2 - 10 - Math.random() * 10, 0);
        ctx.lineTo(-p.width / 3, 3);
        ctx.closePath();
        ctx.fill();

        // スペシャル発動中のオーラ
        if (p.specialActive) {
            ctx.strokeStyle = p.bulletColor;
            ctx.lineWidth = 3;
            ctx.globalAlpha = 0.5 + Math.sin(performance.now() / 100) * 0.3;
            ctx.beginPath();
            ctx.arc(0, 0, p.width / 2 + 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }

        ctx.restore();
    }

    renderEnemy(enemy) {
        const ctx = this.ctx;

        ctx.save();
        ctx.translate(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);

        // 敵の機体
        ctx.fillStyle = enemy.color;

        switch (enemy.type) {
            case 'helicopter':
                // ヘリコプター形状
                ctx.beginPath();
                ctx.ellipse(0, 0, enemy.width / 2, enemy.height / 3, 0, 0, Math.PI * 2);
                ctx.fill();
                // ローター
                ctx.strokeStyle = '#333';
                ctx.lineWidth = 3;
                ctx.beginPath();
                const rotorAngle = performance.now() / 50;
                ctx.moveTo(-enemy.width / 2 * Math.cos(rotorAngle), -enemy.height / 2 - 5);
                ctx.lineTo(enemy.width / 2 * Math.cos(rotorAngle), -enemy.height / 2 - 5);
                ctx.stroke();
                break;

            case 'turret':
                // 砲台
                ctx.fillRect(-enemy.width / 2, -enemy.height / 4, enemy.width, enemy.height / 2);
                ctx.beginPath();
                ctx.arc(0, 0, enemy.width / 3, 0, Math.PI * 2);
                ctx.fill();
                // 砲身
                ctx.fillStyle = '#333';
                ctx.fillRect(-enemy.width / 2 - 15, -3, 20, 6);
                break;

            case 'robot':
                // ロボット
                ctx.fillRect(-enemy.width / 3, -enemy.height / 2, enemy.width * 2 / 3, enemy.height);
                ctx.fillStyle = '#ff0000';
                ctx.beginPath();
                ctx.arc(-5, -enemy.height / 4, 5, 0, Math.PI * 2);
                ctx.arc(5, -enemy.height / 4, 5, 0, Math.PI * 2);
                ctx.fill();
                break;

            default:
                // 通常の敵
                ctx.beginPath();
                ctx.moveTo(-enemy.width / 2, 0);
                ctx.lineTo(enemy.width / 2, -enemy.height / 2);
                ctx.lineTo(enemy.width / 3, 0);
                ctx.lineTo(enemy.width / 2, enemy.height / 2);
                ctx.closePath();
                ctx.fill();
        }

        // 体力バー（複数ヒットの敵）
        if (enemy.maxHealth > 1) {
            const barWidth = enemy.width;
            const barHeight = 4;
            const healthPercent = enemy.health / enemy.maxHealth;

            ctx.fillStyle = '#333';
            ctx.fillRect(-barWidth / 2, -enemy.height / 2 - 10, barWidth, barHeight);
            ctx.fillStyle = healthPercent > 0.5 ? '#00ff00' : healthPercent > 0.25 ? '#ffff00' : '#ff0000';
            ctx.fillRect(-barWidth / 2, -enemy.height / 2 - 10, barWidth * healthPercent, barHeight);
        }

        ctx.restore();
    }

    renderBoss() {
        const ctx = this.ctx;
        const boss = this.boss;

        ctx.save();
        ctx.translate(boss.x + boss.width / 2, boss.y + boss.height / 2);

        // ボス本体
        ctx.fillStyle = boss.color;

        switch (boss.type) {
            case 'casino_boss':
                // カジノボス - 豪華な機体
                ctx.beginPath();
                ctx.moveTo(-boss.width / 2, 0);
                ctx.lineTo(-boss.width / 4, -boss.height / 2);
                ctx.lineTo(boss.width / 4, -boss.height / 2);
                ctx.lineTo(boss.width / 2, -boss.height / 4);
                ctx.lineTo(boss.width / 2, boss.height / 4);
                ctx.lineTo(boss.width / 4, boss.height / 2);
                ctx.lineTo(-boss.width / 4, boss.height / 2);
                ctx.closePath();
                ctx.fill();

                // 装飾
                ctx.fillStyle = '#ff0000';
                ctx.beginPath();
                ctx.arc(0, 0, 20, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'zenigata':
                // 銭形警部 - 巨大パトカー風
                ctx.fillRect(-boss.width / 2, -boss.height / 3, boss.width, boss.height * 2 / 3);

                // 警告灯
                ctx.fillStyle = Math.floor(performance.now() / 200) % 2 === 0 ? '#ff0000' : '#0000ff';
                ctx.beginPath();
                ctx.arc(-boss.width / 4, -boss.height / 3 - 10, 10, 0, Math.PI * 2);
                ctx.arc(boss.width / 4, -boss.height / 3 - 10, 10, 0, Math.PI * 2);
                ctx.fill();

                // ICPO
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 16px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('ICPO', 0, 5);
                break;

            case 'final_boss':
                // 最終ボス - 巨大要塞
                ctx.beginPath();
                ctx.arc(0, 0, boss.width / 2, 0, Math.PI * 2);
                ctx.fill();

                // 砲台
                ctx.fillStyle = '#333';
                for (let i = 0; i < 4; i++) {
                    const angle = (i * 90 + performance.now() / 50) * Math.PI / 180;
                    ctx.save();
                    ctx.rotate(angle);
                    ctx.fillRect(-5, -boss.width / 2 - 20, 10, 25);
                    ctx.restore();
                }

                // コア
                ctx.fillStyle = '#ff0000';
                ctx.beginPath();
                ctx.arc(0, 0, 15 + Math.sin(performance.now() / 200) * 5, 0, Math.PI * 2);
                ctx.fill();
                break;
        }

        ctx.restore();

        // 体力バー
        const barWidth = boss.width + 40;
        const barHeight = 10;
        const healthPercent = boss.health / boss.maxHealth;

        ctx.fillStyle = '#333';
        ctx.fillRect(boss.x + boss.width / 2 - barWidth / 2, boss.y - 25, barWidth, barHeight);

        const gradient = ctx.createLinearGradient(boss.x, 0, boss.x + barWidth * healthPercent, 0);
        gradient.addColorStop(0, '#ff0000');
        gradient.addColorStop(0.5, '#ff6600');
        gradient.addColorStop(1, '#ffff00');
        ctx.fillStyle = gradient;
        ctx.fillRect(boss.x + boss.width / 2 - barWidth / 2, boss.y - 25, barWidth * healthPercent, barHeight);

        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2;
        ctx.strokeRect(boss.x + boss.width / 2 - barWidth / 2, boss.y - 25, barWidth, barHeight);

        // ボス名
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        let bossName;
        switch (boss.type) {
            case 'casino_boss':
                bossName = 'カジノ支配人';
                break;
            case 'zenigata':
                bossName = '銭形警部';
                break;
            case 'final_boss':
                bossName = '最終兵器';
                break;
        }
        ctx.fillText(bossName, boss.x + boss.width / 2, boss.y - 35);
    }
}

// ゲーム開始
window.addEventListener('load', () => {
    const game = new LupinShootingGame();
});
