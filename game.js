/* ==========================================================================
   Jade Tablet Catoptric — Game Script (Final Integrated Release)
   Phases 1–10: Core Loop, Imperial Terrace Garden, Player & Collisions,
   Parabolic Reflector System, Solar Receivers, Level 1 & Level 2,
   Complete Game State System, Responsive UI, Audio & Animations.
   ========================================================================== */

(() => {
    "use strict";

    // --------------------------------------------------------------------------
    // Constants & Configuration
    // --------------------------------------------------------------------------
    const CANVAS_WIDTH = 960;
    const CANVAS_HEIGHT = 600;
    const TERRACE_FLOOR_Y = 516;

    const PLAYER_CONFIG = Object.freeze({
        width: 28,
        height: 44,
        moveSpeed: 285,
        groundAccel: 2300,
        groundDecel: 2600,
        airAccel: 1700,
        airDecel: 950,
        jumpVelocity: -620,
        gravity: 1320,
        maxFallSpeed: 760,
        coyoteDuration: 0.09,
        jumpBufferDuration: 0.1,
        dropThroughDuration: 0.18,
        minX: 20,
        maxX: CANVAS_WIDTH - 20,
        minY: 52
    });

    const REFLECTOR_CONFIG = Object.freeze({
        rotateSpeed: 1.35,
        fineRotateSpeed: 0.38,
        maxBounces: 7,
        maxRayLength: 1400,
        parabolaFocalLength: 48,
        parabolaVertexOffset: 0,
        receiverChargeRate: 0.9,
        receiverDecayRate: 0.25,
        winOverlayDelay: 1.05
    });

    const HAZARD_CONFIG = Object.freeze({
        shadowDelaySeconds: 3.0,
        shadowHitboxWidth: 20,
        shadowHitboxHeight: 34,
        counterweightCrackDuration: 1.25,
        counterweightFallGravity: 980,
        counterweightRestDuration: 2.2,
        counterweightRiseSpeed: 110,
        counterweightIdleCycle: 4.5,
        counterweightTriggerDist: 68
    });

    const GAME_STATES = Object.freeze({
        MENU: "MENU",
        LEVEL_SELECT: "LEVEL_SELECT",
        INSTRUCTIONS: "INSTRUCTIONS",
        PLAYING: "PLAYING",
        PAUSED: "PAUSED",
        COMPLETED: "COMPLETED",
        FAILED: "FAILED"
    });

    const PALETTE = Object.freeze({
        skyTop: "#132930",
        skyMid: "#244f4b",
        skyHorizon: "#d69a4c",
        skyGlow: "#f9df8e",
        mountainFar: "#1a3836",
        mountainNear: "#214640",
        palaceRoof: "#274d44",
        palaceRoofTrim: "#e6bf65",
        palaceWall: "#4e241d",
        palacePillar: "#6b2e23",
        stoneLight: "#87b5a1",
        stoneMid: "#4d7d6c",
        stoneDark: "#24473c",
        jadeLight: "#5ce2b0",
        jadeMid: "#278768",
        jadeDark: "#124234",
        jadeInlay: "rgba(230, 191, 101, 0.42)",
        goldBright: "#ffe694",
        goldMid: "#e5be63",
        goldDark: "#8f6724",
        bronzeDark: "#453322"
    });

    // Separate Level 1 and Level 2 configurations
    const LEVEL_CONFIGS = Object.freeze({
        1: {
            levelNumber: 1,
            title: "Imperial Sun Terrace",
            mechanics: {
                hasCounterweights: false,
                hasShadowHazard: false
            },
            playerStart: { x: 260, y: TERRACE_FLOOR_Y },
            sun: { x: 132, y: 112, radius: 38 },
            platforms: [
                { id: "plat-left", x: 110, y: 404, width: 170, height: 26, pedestalHeight: 112 },
                { id: "plat-center-low", x: 350, y: 446, width: 250, height: 26, pedestalHeight: 70 },
                { id: "plat-mid-high", x: 400, y: 244, width: 170, height: 24, pedestalHeight: 0, floating: true },
                { id: "plat-right", x: 675, y: 368, width: 185, height: 26, pedestalHeight: 148 }
            ],
            mirrors: [
                { id: "mirror-1", label: "M1", x: 195, y: 374, angle: -0.58, aperture: 34 },
                { id: "mirror-2", label: "M2", x: 475, y: 416, angle: -1.32, aperture: 34 }
            ],
            receivers: [
                {
                    id: "receiver-1",
                    label: "R1",
                    title: "Jade Core",
                    x: 768,
                    y: 334,
                    radius: 22,
                    isTarget: true,
                    requiredBounces: 2
                }
            ],
            counterweights: []
        },
        2: {
            levelNumber: 2,
            title: "Imperial Eclipse Court",
            mechanics: {
                hasCounterweights: true,
                hasShadowHazard: true
            },
            playerStart: { x: 215, y: TERRACE_FLOOR_Y },
            sun: { x: 112, y: 102, radius: 36 },
            platforms: [
                { id: "l2-left-low", x: 48, y: 408, width: 145, height: 22, pedestalHeight: 108 },
                { id: "l2-left-high", x: 140, y: 236, width: 155, height: 22, pedestalHeight: 0, floating: true },
                { id: "l2-mid-low", x: 315, y: 446, width: 175, height: 22, pedestalHeight: 70 },
                { id: "l2-mid-high", x: 445, y: 314, width: 165, height: 22, pedestalHeight: 0, floating: true },
                { id: "l2-right-high", x: 690, y: 218, width: 175, height: 22, pedestalHeight: 0, floating: true },
                { id: "l2-right-low", x: 675, y: 396, width: 195, height: 22, pedestalHeight: 120 }
            ],
            mirrors: [
                { id: "mirror-1", label: "M1", x: 120, y: 378, angle: -0.68, aperture: 30 },
                { id: "mirror-2", label: "M2", x: 528, y: 284, angle: 2.84, aperture: 30 },
                { id: "mirror-3", label: "M3", x: 218, y: 206, angle: 0.45, aperture: 30 },
                { id: "mirror-4", label: "M4", x: 775, y: 366, angle: 2.75, aperture: 30 }
            ],
            receivers: [
                {
                    id: "receiver-1",
                    label: "R1",
                    title: "North Core",
                    x: 778,
                    y: 184,
                    radius: 22,
                    isTarget: true,
                    requiredBounces: 3
                },
                {
                    id: "receiver-2",
                    label: "R2",
                    title: "South Core",
                    x: 402,
                    y: 412,
                    radius: 22,
                    isTarget: true,
                    requiredBounces: 2
                }
            ],
            counterweights: [
                { id: "cw-1", x: 274, homeY: 108, width: 42, height: 42, initialTimer: 1.8 },
                { id: "cw-2", x: 472, homeY: 96, width: 38, height: 38, initialTimer: 3.1 },
                { id: "cw-3", x: 628, homeY: 114, width: 42, height: 42, initialTimer: 2.4 }
            ]
        }
    });

    // --------------------------------------------------------------------------
    // Persistent Progress & Preferences Storage (localStorage)
    // --------------------------------------------------------------------------
    const storageManager = (() => {
        const STORAGE_KEY = "jade_tablet_catoptric_v1";

        function defaultData() {
            return {
                completedLevels: { 1: false, 2: false },
                bestScores: { 1: 0, 2: 0 },
                bestTimes: { 1: null, 2: null },
                musicEnabled: true,
                sfxEnabled: true
            };
        }

        function sanitizeNumber(value, fallback, min = 0) {
            return typeof value === "number" && Number.isFinite(value) && value >= min ? value : fallback;
        }

        function load() {
            try {
                const raw = window.localStorage.getItem(STORAGE_KEY);
                if (!raw) return defaultData();
                const parsed = JSON.parse(raw);
                if (!parsed || typeof parsed !== "object") return defaultData();
                const def = defaultData();
                const rawScores = parsed.bestScores || {};
                const rawTimes = parsed.bestTimes || {};
                const rawCompleted = parsed.completedLevels || {};
                return {
                    completedLevels: {
                        1: Boolean(rawCompleted[1]),
                        2: Boolean(rawCompleted[2])
                    },
                    bestScores: {
                        1: sanitizeNumber(rawScores[1], def.bestScores[1], 0),
                        2: sanitizeNumber(rawScores[2], def.bestScores[2], 0)
                    },
                    bestTimes: {
                        1: rawTimes[1] === null ? null : sanitizeNumber(rawTimes[1], null, 0),
                        2: rawTimes[2] === null ? null : sanitizeNumber(rawTimes[2], null, 0)
                    },
                    musicEnabled: parsed.musicEnabled !== undefined ? Boolean(parsed.musicEnabled) : true,
                    sfxEnabled: parsed.sfxEnabled !== undefined ? Boolean(parsed.sfxEnabled) : true
                };
            } catch {
                return defaultData();
            }
        }

        function save(data) {
            try {
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            } catch {
                // Ignore storage quota / private-browsing errors cleanly
            }
        }

        function recordCompletion(levelNumber, score, elapsedTime) {
            const data = load();
            const prevBestScore = data.bestScores[levelNumber] || 0;
            const prevBestTime = data.bestTimes[levelNumber];
            const isNewBestScore = score > prevBestScore;
            const isNewBestTime = prevBestTime === null || elapsedTime < prevBestTime;

            data.completedLevels[levelNumber] = true;
            if (isNewBestScore) data.bestScores[levelNumber] = score;
            if (isNewBestTime) data.bestTimes[levelNumber] = Number(elapsedTime.toFixed(1));
            save(data);

            return { isNewBestScore, isNewBestTime, data };
        }

        function setAudioPreference(key, value) {
            const data = load();
            data[key] = Boolean(value);
            save(data);
        }

        return { load, recordCompletion, setAudioPreference };
    })();

    // --------------------------------------------------------------------------
    // Web Audio Engine (Synthesized Background Music & Sound Effects)
    // --------------------------------------------------------------------------
    const audioEngine = (() => {
        const PENTATONIC_FREQS = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 440.0];
        let ctxAudio = null;
        let musicGain = null;
        let sfxGain = null;
        let musicTimerId = null;
        let noteStep = 0;
        let musicEnabled = true;
        let sfxEnabled = true;
        let lastRotateSoundAt = 0;
        let lastChargeSoundAt = 0;

        function ensureContext() {
            if (!ctxAudio) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                ctxAudio = new AudioCtx();
                musicGain = ctxAudio.createGain();
                sfxGain = ctxAudio.createGain();
                musicGain.gain.value = musicEnabled ? 0.08 : 0;
                sfxGain.gain.value = sfxEnabled ? 0.22 : 0;
                musicGain.connect(ctxAudio.destination);
                sfxGain.connect(ctxAudio.destination);
            }
            if (ctxAudio.state === "suspended") {
                ctxAudio.resume().catch(() => {});
            }
            return ctxAudio;
        }

        function unlock() {
            const ac = ensureContext();
            if (ac && musicEnabled && !musicTimerId) {
                startMusicLoop();
            }
        }

        function playTone(freq, duration, type, volume, targetGain, delay = 0) {
            if (targetGain === sfxGain && !sfxEnabled) return;
            const ac = ensureContext();
            if (!ac || !targetGain) return;

            const startTime = ac.currentTime + delay;
            const osc = ac.createOscillator();
            const env = ac.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, startTime);

            env.gain.setValueAtTime(0.0001, startTime);
            env.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), startTime + 0.02);
            env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

            osc.connect(env);
            env.connect(targetGain);
            osc.start(startTime);
            osc.stop(startTime + duration + 0.03);
        }

        function startMusicLoop() {
            if (musicTimerId) return;
            musicTimerId = window.setInterval(() => {
                if (!musicEnabled || !ctxAudio || ctxAudio.state !== "running") return;
                const freq = PENTATONIC_FREQS[noteStep % PENTATONIC_FREQS.length];
                playTone(freq, 1.35, "triangle", 0.35, musicGain);
                if (noteStep % 4 === 0) {
                    playTone(freq * 0.5, 2.2, "sine", 0.22, musicGain);
                }
                noteStep++;
            }, 680);
        }

        function setMusicEnabled(enabled) {
            musicEnabled = Boolean(enabled);
            const ac = ensureContext();
            if (ac && musicGain) {
                musicGain.gain.setTargetAtTime(musicEnabled ? 0.08 : 0, ac.currentTime, 0.05);
            }
            if (musicEnabled) {
                startMusicLoop();
            }
        }

        function toggleMusic() {
            setMusicEnabled(!musicEnabled);
            playClick();
            return musicEnabled;
        }

        function isMusicEnabled() {
            return musicEnabled;
        }

        function setSfxEnabled(enabled) {
            sfxEnabled = Boolean(enabled);
            const ac = ensureContext();
            if (ac && sfxGain) {
                sfxGain.gain.setTargetAtTime(sfxEnabled ? 0.22 : 0, ac.currentTime, 0.03);
            }
        }

        function toggleSfx() {
            setSfxEnabled(!sfxEnabled);
            if (sfxEnabled) playClick();
            return sfxEnabled;
        }

        function isSfxEnabled() {
            return sfxEnabled;
        }

        function playClick() {
            if (!sfxEnabled) return;
            playTone(587.33, 0.09, "sine", 0.35, sfxGain);
        }

        function playJump() {
            if (!sfxEnabled) return;
            const ac = ensureContext();
            if (!ac || !sfxGain) return;
            const t = ac.currentTime;
            const osc = ac.createOscillator();
            const env = ac.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(240, t);
            osc.frequency.exponentialRampToValueAtTime(520, t + 0.14);
            env.gain.setValueAtTime(0.001, t);
            env.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
            env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
            osc.connect(env);
            env.connect(sfxGain);
            osc.start(t);
            osc.stop(t + 0.18);
        }

        function playLand() {
            playTone(125, 0.08, "triangle", 0.22, sfxGain);
        }

        function playMirrorTick() {
            const now = performance.now();
            if (now - lastRotateSoundAt < 95) return;
            lastRotateSoundAt = now;
            playTone(740, 0.05, "sine", 0.14, sfxGain);
        }

        function playReceiverCharge(charge) {
            const now = performance.now();
            if (now - lastChargeSoundAt < 220) return;
            lastChargeSoundAt = now;
            playTone(440 + charge * 360, 0.14, "sine", 0.18, sfxGain);
        }

        function playReceiverActivated() {
            playTone(587.33, 0.35, "triangle", 0.4, sfxGain, 0);
            playTone(739.99, 0.35, "triangle", 0.35, sfxGain, 0.08);
            playTone(880.0, 0.55, "sine", 0.4, sfxGain, 0.16);
        }

        function playLevelComplete() {
            const notes = [440, 587.33, 659.25, 880, 1174.66];
            notes.forEach((n, idx) => {
                playTone(n, 0.5, "triangle", 0.35, sfxGain, idx * 0.09);
            });
        }

        function playStoneCrack() {
            playTone(150, 0.18, "sawtooth", 0.16, sfxGain);
        }

        function playStoneImpact() {
            playTone(88, 0.22, "triangle", 0.42, sfxGain);
        }

        function playGameOver() {
            playTone(329.63, 0.25, "triangle", 0.35, sfxGain, 0);
            playTone(246.94, 0.3, "triangle", 0.35, sfxGain, 0.14);
            playTone(174.61, 0.5, "sawtooth", 0.22, sfxGain, 0.28);
        }

        return {
            unlock,
            setMusicEnabled,
            toggleMusic,
            isMusicEnabled,
            setSfxEnabled,
            toggleSfx,
            isSfxEnabled,
            playClick,
            playJump,
            playLand,
            playMirrorTick,
            playReceiverCharge,
            playReceiverActivated,
            playLevelComplete,
            playStoneCrack,
            playStoneImpact,
            playGameOver
        };
    })();

    // --------------------------------------------------------------------------
    // DOM References
    // --------------------------------------------------------------------------
    const canvas = document.getElementById("game-canvas");
    const ctx = canvas.getContext("2d");

    const startScreen = document.getElementById("start-screen");
    const levelSelectScreen = document.getElementById("level-select-screen");
    const instructionsScreen = document.getElementById("instructions-screen");
    const pauseScreen = document.getElementById("pause-screen");
    const winScreen = document.getElementById("win-screen");
    const failScreen = document.getElementById("fail-screen");
    const hud = document.getElementById("hud");
    const mobileControls = document.getElementById("mobile-controls");

    const startBtn = document.getElementById("start-btn");
    const openLevelsBtn = document.getElementById("open-levels-btn");
    const openInstructionsBtn = document.getElementById("open-instructions-btn");
    const menuMusicBtn = document.getElementById("menu-music-btn");
    const menuSfxBtn = document.getElementById("menu-sfx-btn");

    const selectL1Btn = document.getElementById("select-l1-btn");
    const selectL2Btn = document.getElementById("select-l2-btn");
    const levelsBackBtn = document.getElementById("levels-back-btn");
    const l1StatusBadge = document.getElementById("l1-status-badge");
    const l2StatusBadge = document.getElementById("l2-status-badge");
    const l1BestStatsEl = document.getElementById("l1-best-stats");
    const l2BestStatsEl = document.getElementById("l2-best-stats");

    const instructionsBackBtn = document.getElementById("instructions-back-btn");

    const hudMusicBtn = document.getElementById("hud-music-btn");
    const hudSfxBtn = document.getElementById("hud-sfx-btn");
    const hudRestartBtn = document.getElementById("hud-restart-btn");
    const pauseBtn = document.getElementById("pause-btn");

    const resumeBtn = document.getElementById("resume-btn");
    const pauseRestartBtn = document.getElementById("pause-restart-btn");
    const pauseLevelsBtn = document.getElementById("pause-levels-btn");
    const pauseInstructionsBtn = document.getElementById("pause-instructions-btn");
    const menuBtn = document.getElementById("menu-btn");

    const nextLevelBtn = document.getElementById("next-level-btn");
    const replayBtn = document.getElementById("replay-btn");
    const winLevelsBtn = document.getElementById("win-levels-btn");
    const winMenuBtn = document.getElementById("win-menu-btn");

    const retryBtn = document.getElementById("retry-btn");
    const failLevelsBtn = document.getElementById("fail-levels-btn");
    const failMenuBtn = document.getElementById("fail-menu-btn");

    const hudLevelEl = document.getElementById("hud-level");
    const hudReceiversEl = document.getElementById("hud-receivers");
    const hudTimeEl = document.getElementById("hud-time");
    const hudScoreEl = document.getElementById("hud-score");
    const hudPosEl = document.getElementById("hud-pos");
    const hudStateEl = document.getElementById("hud-state");

    const winEyebrowEl = document.getElementById("win-eyebrow");
    const winHeadingEl = document.getElementById("win-heading");
    const winMessageEl = document.getElementById("win-message");
    const winPathEl = document.getElementById("win-path");
    const winTimeEl = document.getElementById("win-time");
    const winScoreEl = document.getElementById("win-score");
    const winRecordBadgeEl = document.getElementById("win-record-badge");

    const failReasonEl = document.getElementById("fail-reason");
    const failLevelEl = document.getElementById("fail-level");
    const failTimeEl = document.getElementById("fail-time");
    const failScoreEl = document.getElementById("fail-score");

    // Offscreen static backdrop cache (optimizes per-frame rendering)
    const backdropCache = {
        canvas: document.createElement("canvas"),
        levelNumber: -1
    };
    backdropCache.canvas.width = CANVAS_WIDTH;
    backdropCache.canvas.height = CANVAS_HEIGHT;

    // --------------------------------------------------------------------------
    // Complete Game State System
    // --------------------------------------------------------------------------
    const gameState = {
        mode: GAME_STATES.MENU,
        returnMode: GAME_STATES.MENU,
        currentLevel: 1,
        level: 1,
        score: 0,
        campaignCarryScore: 0,
        elapsedTime: 0,
        pulsePhase: 0,

        playerPosition: { x: 260, y: TERRACE_FLOOR_Y, prevX: 260, prevY: TERRACE_FLOOR_Y },
        playerMovement: {
            vx: 0,
            vy: 0,
            facing: 1,
            isGrounded: true,
            moveDirection: 0,
            isMoving: false,
            standingPlatformId: "terrace-floor"
        },
        mirrorAngles: {},
        sunlightDirection: {
            originX: 132,
            originY: 112,
            dirX: 0,
            dirY: 1,
            angleRad: Math.PI / 2,
            segmentCount: 0
        },
        receiverStatus: {},
        shadowPosition: {
            enabled: false,
            active: false,
            x: 215,
            y: TERRACE_FLOOR_Y,
            facing: 1,
            delaySeconds: HAZARD_CONFIG.shadowDelaySeconds,
            trailLength: 0
        },
        stoneObstacleStatus: {
            enabled: false,
            obstacles: []
        },
        gameCompletion: {
            levelCompleted: false,
            allLevelsCompleted: false,
            completedLevels: { 1: false, 2: false },
            completionTime: 0
        },
        collisions: {
            spriteHits: [],
            shadowCollision: false,
            stoneCollision: false
        },

        puzzleCompleted: false,
        isNewRecord: false,
        completionTimer: 0,
        completedPath: "Sun → M1 → M2 → R1",
        hasRotatedMirror: false,
        failReason: "",
        lastTimestamp: 0,
        animationFrameId: null
    };

    const inputState = {
        left: false,
        right: false,
        up: false,
        down: false,
        rotateCCW: false,
        rotateCW: false,
        fineAim: false,
        jumpQueued: false,
        dropQueued: false
    };

    const player = createPlayerState(1);
    const playerDust = [];
    const receiverSparks = [];
    const stoneDust = [];
    const lightRaySegments = [];
    const focusSubRaySegments = [];
    const rayImpactPoints = [];

    const shadowHazard = {
        active: false,
        x: 215,
        y: TERRACE_FLOOR_Y,
        facing: 1,
        trail: []
    };

    let scene = createLevelScene(1);

    function createPlayerState(levelNumber = 1) {
        const def = LEVEL_CONFIGS[levelNumber] || LEVEL_CONFIGS[1];
        const start = def.playerStart;
        return {
            x: start.x,
            y: start.y,
            prevX: start.x,
            prevY: start.y,
            vx: 0,
            vy: 0,
            width: PLAYER_CONFIG.width,
            height: PLAYER_CONFIG.height,
            facing: 1,
            isGrounded: true,
            standingPlatformId: "terrace-floor",
            coyoteTimer: 0,
            jumpBufferTimer: 0,
            dropThroughTimer: 0,
            walkCycle: 0,
            squashY: 1,
            stepDustTimer: 0,
            collidingObjects: [],
            nearestInteractable: null,
            activeMirror: null
        };
    }

    function resetPlayer(levelNumber) {
        Object.assign(player, createPlayerState(levelNumber));
        playerDust.length = 0;
    }

    function resetShadowHazard(levelNumber) {
        const def = LEVEL_CONFIGS[levelNumber] || LEVEL_CONFIGS[1];
        shadowHazard.active = false;
        shadowHazard.x = def.playerStart.x;
        shadowHazard.y = def.playerStart.y;
        shadowHazard.facing = 1;
        shadowHazard.trail = [
            { time: 0, x: def.playerStart.x, y: def.playerStart.y, facing: 1 }
        ];
    }

    function createLevelScene(levelNumber) {
        const def = LEVEL_CONFIGS[levelNumber] || LEVEL_CONFIGS[1];

        const sun = { ...def.sun };
        const platforms = def.platforms.map((p) => ({ ...p }));

        const mirrors = def.mirrors.map((m) => ({
            ...m,
            defaultAngle: m.angle,
            visualAngle: m.angle,
            rotationDir: 0,
            focalLength: REFLECTOR_CONFIG.parabolaFocalLength,
            vertexOffset: REFLECTOR_CONFIG.parabolaVertexOffset,
            adjustable: true,
            isPlayerTouching: false,
            isLit: false
        }));

        const receivers = def.receivers.map((r) => ({
            ...r,
            charge: 0,
            isLit: false,
            isWrongBeam: false,
            wrongReason: "",
            isActive: false,
            activationAnim: 0,
            lastBeamPath: [],
            isPlayerTouching: false
        }));

        const counterweights = (def.counterweights || []).map((cw) => ({
            ...cw,
            y: cw.homeY,
            vy: 0,
            state: "IDLE",
            timer: cw.initialTimer || 2.0,
            crackProgress: 0,
            shakeX: 0,
            landingY: findCounterweightLandingY(cw.x, cw.width, cw.homeY, platforms)
        }));

        const lanterns = [
            { x: 144, y: 422 },
            { x: 284, y: 422 },
            { x: 704, y: 422 },
            { x: 844, y: 422 }
        ];

        const dustMotes = [];
        for (let i = 0; i < 32; i++) {
            dustMotes.push({
                x: (i * 97 + 40) % CANVAS_WIDTH,
                y: 70 + ((i * 61) % (TERRACE_FLOOR_Y - 90)),
                radius: 1.2 + (i % 3) * 0.7,
                speedX: 8 + (i % 5) * 3,
                speedY: -4 + (i % 4) * 2,
                phase: i * 0.65
            });
        }

        const lotuses = [
            { x: 165, y: 562, scale: 1.0, phase: 0.2 },
            { x: 318, y: 572, scale: 0.85, phase: 1.7 },
            { x: 590, y: 566, scale: 1.05, phase: 3.1 },
            { x: 755, y: 574, scale: 0.9, phase: 4.4 }
        ];

        return {
            levelNumber: def.levelNumber,
            title: def.title,
            mechanics: { ...def.mechanics },
            sun,
            platforms,
            mirrors,
            receivers,
            counterweights,
            lanterns,
            dustMotes,
            lotuses
        };
    }

    function findCounterweightLandingY(x, width, homeY, platforms) {
        let bestY = TERRACE_FLOOR_Y;
        const left = x - width / 2;
        const right = x + width / 2;

        for (const plat of platforms) {
            if (plat.y > homeY + 20 && right > plat.x + 4 && left < plat.x + plat.width - 4) {
                bestY = Math.min(bestY, plat.y);
            }
        }
        return bestY;
    }

    // --------------------------------------------------------------------------
    // Initialization & Event Listeners
    // --------------------------------------------------------------------------
    function bindClickActions(bindings) {
        for (const [element, handler] of bindings) {
            if (!element) continue;
            element.addEventListener("click", () => {
                audioEngine.unlock();
                audioEngine.playClick();
                handler();
            });
        }
    }

    function init() {
        if (!canvas || !ctx) {
            return;
        }
        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;

        bindClickActions([
            [startBtn, () => transitionToLevel(1)],
            [openLevelsBtn, () => openLevelSelect(GAME_STATES.MENU)],
            [openInstructionsBtn, () => openInstructions(GAME_STATES.MENU)],
            [selectL1Btn, () => transitionToLevel(1)],
            [selectL2Btn, () => transitionToLevel(2)],
            [levelsBackBtn, () => setGameState(gameState.returnMode || GAME_STATES.MENU)],
            [instructionsBackBtn, () => setGameState(gameState.returnMode || GAME_STATES.MENU)],
            [hudRestartBtn, () => transitionToLevel(gameState.currentLevel)],
            [pauseBtn, togglePause],
            [resumeBtn, resumeGame],
            [pauseRestartBtn, () => transitionToLevel(gameState.currentLevel)],
            [pauseLevelsBtn, () => openLevelSelect(GAME_STATES.PAUSED)],
            [pauseInstructionsBtn, () => openInstructions(GAME_STATES.PAUSED)],
            [menuBtn, returnToMenu],
            [nextLevelBtn, () => transitionToLevel(2)],
            [replayBtn, () => transitionToLevel(gameState.currentLevel)],
            [winLevelsBtn, () => openLevelSelect(GAME_STATES.MENU)],
            [winMenuBtn, returnToMenu],
            [retryBtn, () => transitionToLevel(gameState.currentLevel)],
            [failLevelsBtn, () => openLevelSelect(GAME_STATES.MENU)],
            [failMenuBtn, returnToMenu]
        ]);

        if (menuMusicBtn) menuMusicBtn.addEventListener("click", handleMusicToggle);
        if (hudMusicBtn) hudMusicBtn.addEventListener("click", handleMusicToggle);
        if (menuSfxBtn) menuSfxBtn.addEventListener("click", handleSfxToggle);
        if (hudSfxBtn) hudSfxBtn.addEventListener("click", handleSfxToggle);

        bindTouchControls();

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", clearInputs);
        window.addEventListener("resize", syncUI);
        document.addEventListener("visibilitychange", handleVisibilityChange);
        canvas.addEventListener("wheel", handleCanvasWheel, { passive: false });

        const savedProgress = storageManager.load();
        gameState.gameCompletion.completedLevels = { ...savedProgress.completedLevels };
        gameState.gameCompletion.allLevelsCompleted = Boolean(
            savedProgress.completedLevels[1] && savedProgress.completedLevels[2]
        );
        audioEngine.setMusicEnabled(savedProgress.musicEnabled);
        audioEngine.setSfxEnabled(savedProgress.sfxEnabled);

        buildBackdropCache(1);
        traceSolarRays();
        syncGameStateSnapshot();
        syncMusicButtons();
        syncSfxButtons();
        syncUI();
        startLoop();
    }

    function handleVisibilityChange() {
        if (document.hidden && gameState.mode === GAME_STATES.PLAYING && !gameState.puzzleCompleted) {
            clearInputs();
            setGameState(GAME_STATES.PAUSED);
        } else if (!document.hidden) {
            gameState.lastTimestamp = performance.now();
        }
    }

    function handleCanvasWheel(event) {
        if (gameState.mode !== GAME_STATES.PLAYING || gameState.puzzleCompleted || !player.activeMirror) {
            return;
        }
        event.preventDefault();
        audioEngine.unlock();
        const dir = event.deltaY > 0 ? 1 : -1;
        const step = inputState.fineAim ? 0.015 : 0.05;
        player.activeMirror.angle = normalizeAngle(player.activeMirror.angle + dir * step);
        player.activeMirror.rotationDir = dir;
        gameState.hasRotatedMirror = true;
        audioEngine.playMirrorTick();
    }

    function bindTouchControls() {
        if (!mobileControls) return;
        mobileControls.addEventListener("contextmenu", (e) => e.preventDefault());
        const buttons = mobileControls.querySelectorAll(".touch-btn");

        buttons.forEach((btn) => {
            const control = btn.dataset.control;
            if (!control) return;

            const press = (e) => {
                e.preventDefault();
                audioEngine.unlock();
                btn.classList.add("active");
                if (control === "up" && !inputState.up) {
                    inputState.jumpQueued = true;
                } else if (control === "down" && !inputState.down) {
                    inputState.dropQueued = true;
                }
                inputState[control] = true;
            };

            const release = (e) => {
                e.preventDefault();
                btn.classList.remove("active");
                inputState[control] = false;
            };

            btn.addEventListener("pointerdown", press);
            btn.addEventListener("pointerup", release);
            btn.addEventListener("pointercancel", release);
            btn.addEventListener("pointerleave", release);
            btn.addEventListener("pointerout", release);
        });
    }

    function handleMusicToggle() {
        audioEngine.unlock();
        const enabled = audioEngine.toggleMusic();
        storageManager.setAudioPreference("musicEnabled", enabled);
        syncMusicButtons();
    }

    function handleSfxToggle() {
        audioEngine.unlock();
        const enabled = audioEngine.toggleSfx();
        storageManager.setAudioPreference("sfxEnabled", enabled);
        syncSfxButtons();
    }

    function syncMusicButtons() {
        const on = audioEngine.isMusicEnabled();
        if (menuMusicBtn) {
            menuMusicBtn.textContent = on ? "Music: On" : "Music: Off";
            menuMusicBtn.setAttribute("aria-pressed", String(on));
        }
        if (hudMusicBtn) {
            hudMusicBtn.textContent = on ? "♪ On" : "♪ Off";
            hudMusicBtn.classList.toggle("muted", !on);
            hudMusicBtn.setAttribute("aria-pressed", String(on));
        }
    }

    function syncSfxButtons() {
        const on = audioEngine.isSfxEnabled();
        if (menuSfxBtn) {
            menuSfxBtn.textContent = on ? "SFX: On" : "SFX: Off";
            menuSfxBtn.setAttribute("aria-pressed", String(on));
        }
        if (hudSfxBtn) {
            hudSfxBtn.textContent = on ? "SFX On" : "SFX Off";
            hudSfxBtn.classList.toggle("muted", !on);
            hudSfxBtn.setAttribute("aria-pressed", String(on));
        }
    }

    function openLevelSelect(returnMode) {
        gameState.returnMode = returnMode;
        if (levelsBackBtn) {
            levelsBackBtn.textContent = returnMode === GAME_STATES.PAUSED ? "Back to Pause" : "Back to Menu";
        }
        setGameState(GAME_STATES.LEVEL_SELECT);
    }

    function openInstructions(returnMode) {
        gameState.returnMode = returnMode;
        setGameState(GAME_STATES.INSTRUCTIONS);
    }

    function clearInputs() {
        inputState.left = false;
        inputState.right = false;
        inputState.up = false;
        inputState.down = false;
        inputState.rotateCCW = false;
        inputState.rotateCW = false;
        inputState.fineAim = false;
        inputState.jumpQueued = false;
        inputState.dropQueued = false;
        if (mobileControls) {
            mobileControls.querySelectorAll(".touch-btn.active").forEach((b) => b.classList.remove("active"));
        }
    }

    function handleKeyDown(event) {
        audioEngine.unlock();
        const key = event.key;

        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) {
            event.preventDefault();
        }

        if (key === "Enter") {
            if (gameState.mode === GAME_STATES.MENU) {
                transitionToLevel(1);
                return;
            }
            if (gameState.mode === GAME_STATES.COMPLETED) {
                transitionToLevel(gameState.currentLevel === 1 ? 2 : 1);
                return;
            }
            if (gameState.mode === GAME_STATES.FAILED) {
                transitionToLevel(gameState.currentLevel);
                return;
            }
        }

        if ((key === "r" || key === "R") && (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.FAILED)) {
            transitionToLevel(gameState.currentLevel);
            return;
        }

        if ((key === "x" || key === "X") && gameState.mode === GAME_STATES.PLAYING && !gameState.puzzleCompleted && player.activeMirror) {
            player.activeMirror.angle = player.activeMirror.defaultAngle;
            player.activeMirror.rotationDir = 0;
            audioEngine.playClick();
            return;
        }

        if (key === "p" || key === "P" || key === "Escape") {
            if (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.PAUSED) {
                togglePause();
                return;
            }
            if (gameState.mode === GAME_STATES.LEVEL_SELECT || gameState.mode === GAME_STATES.INSTRUCTIONS) {
                setGameState(gameState.returnMode || GAME_STATES.MENU);
                return;
            }
        }

        if (key === "Shift") {
            inputState.fineAim = true;
            return;
        }

        if (key === "ArrowLeft" || key === "a" || key === "A") {
            inputState.left = true;
        } else if (key === "ArrowRight" || key === "d" || key === "D") {
            inputState.right = true;
        } else if (key === "ArrowUp" || key === "w" || key === "W" || key === " ") {
            if (!inputState.up) {
                inputState.jumpQueued = true;
            }
            inputState.up = true;
        } else if (key === "ArrowDown" || key === "s" || key === "S") {
            if (!inputState.down) {
                inputState.dropQueued = true;
            }
            inputState.down = true;
        } else if (key === "q" || key === "Q" || key === "z" || key === "Z" || key === "[") {
            inputState.rotateCCW = true;
        } else if (key === "e" || key === "E" || key === "c" || key === "C" || key === "]") {
            inputState.rotateCW = true;
        }
    }

    function handleKeyUp(event) {
        const key = event.key;

        if (key === "Shift") {
            inputState.fineAim = false;
            return;
        }

        if (key === "ArrowLeft" || key === "a" || key === "A") {
            inputState.left = false;
        } else if (key === "ArrowRight" || key === "d" || key === "D") {
            inputState.right = false;
        } else if (key === "ArrowUp" || key === "w" || key === "W" || key === " ") {
            inputState.up = false;
        } else if (key === "ArrowDown" || key === "s" || key === "S") {
            inputState.down = false;
        } else if (key === "q" || key === "Q" || key === "z" || key === "Z" || key === "[") {
            inputState.rotateCCW = false;
        } else if (key === "e" || key === "E" || key === "c" || key === "C" || key === "]") {
            inputState.rotateCW = false;
        }
    }

    // --------------------------------------------------------------------------
    // State Transitions
    // --------------------------------------------------------------------------
    function setGameState(nextMode) {
        gameState.mode = nextMode;
        syncUI();
    }

    function transitionToLevel(levelNumber) {
        const prevLevel = gameState.currentLevel;
        const targetLevel = LEVEL_CONFIGS[levelNumber] ? levelNumber : 1;
        const isAdvancing = targetLevel > prevLevel && gameState.mode === GAME_STATES.COMPLETED;
        if (targetLevel === 1) {
            gameState.campaignCarryScore = 0;
        } else if (isAdvancing) {
            gameState.campaignCarryScore = gameState.score;
        } else if (targetLevel !== prevLevel) {
            gameState.campaignCarryScore = 0;
        }
        gameState.level = targetLevel;
        gameState.currentLevel = targetLevel;
        gameState.score = gameState.campaignCarryScore || 0;
        gameState.elapsedTime = 0;
        gameState.puzzleCompleted = false;
        gameState.isNewRecord = false;
        gameState.gameCompletion.levelCompleted = false;
        gameState.gameCompletion.completionTime = 0;
        gameState.completionTimer = 0;
        gameState.completedPath = "";
        gameState.hasRotatedMirror = false;
        gameState.failReason = "";
        gameState.collisions.shadowCollision = false;
        gameState.collisions.stoneCollision = false;

        clearInputs();
        scene = createLevelScene(targetLevel);
        buildBackdropCache(targetLevel);
        resetPlayer(targetLevel);
        resetShadowHazard(targetLevel);
        receiverSparks.length = 0;
        stoneDust.length = 0;

        traceSolarRays();
        syncGameStateSnapshot();
        setGameState(GAME_STATES.PLAYING);
    }

    function failLevel(reason) {
        if (gameState.puzzleCompleted || gameState.mode !== GAME_STATES.PLAYING) {
            return;
        }
        gameState.failReason = reason;
        clearInputs();
        audioEngine.playGameOver();
        setGameState(GAME_STATES.FAILED);
    }

    function togglePause() {
        if (gameState.mode === GAME_STATES.PLAYING) {
            clearInputs();
            setGameState(GAME_STATES.PAUSED);
        } else if (gameState.mode === GAME_STATES.PAUSED) {
            clearInputs();
            setGameState(GAME_STATES.PLAYING);
        }
    }

    function resumeGame() {
        if (gameState.mode === GAME_STATES.PAUSED) {
            clearInputs();
            setGameState(GAME_STATES.PLAYING);
        }
    }

    function returnToMenu() {
        clearInputs();
        scene = createLevelScene(1);
        const savedProgress = storageManager.load();
        gameState.gameCompletion.completedLevels = { ...savedProgress.completedLevels };
        gameState.gameCompletion.allLevelsCompleted = Boolean(
            savedProgress.completedLevels[1] && savedProgress.completedLevels[2]
        );

        buildBackdropCache(1);
        resetPlayer(1);
        resetShadowHazard(1);
        traceSolarRays();
        syncGameStateSnapshot();
        setGameState(GAME_STATES.MENU);
    }

    function isTouchOrCompactViewport() {
        return (
            window.innerWidth <= 860 ||
            "ontouchstart" in window ||
            (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
        );
    }

    function syncGameStateSnapshot() {
        gameState.currentLevel = gameState.level;

        gameState.playerPosition.x = player.x;
        gameState.playerPosition.y = player.y;
        gameState.playerPosition.prevX = player.prevX;
        gameState.playerPosition.prevY = player.prevY;

        const moveDirection = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
        gameState.playerMovement.vx = player.vx;
        gameState.playerMovement.vy = player.vy;
        gameState.playerMovement.facing = player.facing;
        gameState.playerMovement.isGrounded = player.isGrounded;
        gameState.playerMovement.moveDirection = moveDirection;
        gameState.playerMovement.isMoving = Math.abs(player.vx) > 5 || Math.abs(player.vy) > 5;
        gameState.playerMovement.standingPlatformId = player.standingPlatformId;

        const angles = {};
        for (const mirror of scene.mirrors) {
            angles[mirror.id] = {
                label: mirror.label,
                radians: mirror.angle,
                degrees: Math.round((mirror.angle * 180) / Math.PI),
                isLit: mirror.isLit
            };
        }
        gameState.mirrorAngles = angles;

        const firstSeg = lightRaySegments[0];
        if (firstSeg) {
            const dir = normalizeVector(firstSeg.x2 - firstSeg.x1, firstSeg.y2 - firstSeg.y1);
            gameState.sunlightDirection.originX = scene.sun.x;
            gameState.sunlightDirection.originY = scene.sun.y;
            gameState.sunlightDirection.dirX = dir.x;
            gameState.sunlightDirection.dirY = dir.y;
            gameState.sunlightDirection.angleRad = Math.atan2(dir.y, dir.x);
            gameState.sunlightDirection.segmentCount = lightRaySegments.length;
        }

        const recStatus = {};
        for (const rec of scene.receivers) {
            recStatus[rec.id] = {
                label: rec.label,
                isTarget: rec.isTarget,
                isLit: rec.isLit,
                isActive: rec.isActive,
                charge: rec.charge,
                requiredBounces: rec.requiredBounces
            };
        }
        gameState.receiverStatus = recStatus;

        gameState.shadowPosition.enabled = scene.mechanics.hasShadowHazard;
        gameState.shadowPosition.active = shadowHazard.active;
        gameState.shadowPosition.x = shadowHazard.x;
        gameState.shadowPosition.y = shadowHazard.y;
        gameState.shadowPosition.facing = shadowHazard.facing;
        gameState.shadowPosition.trailLength = shadowHazard.trail.length;

        gameState.stoneObstacleStatus.enabled = scene.mechanics.hasCounterweights;
        if (scene.mechanics.hasCounterweights) {
            gameState.stoneObstacleStatus.obstacles = scene.counterweights.map((cw) => ({
                id: cw.id,
                state: cw.state,
                x: cw.x,
                y: cw.y,
                landingY: cw.landingY,
                crackProgress: cw.crackProgress
            }));
        } else if (gameState.stoneObstacleStatus.obstacles.length > 0) {
            gameState.stoneObstacleStatus.obstacles = [];
        }

        gameState.collisions.spriteHits = player.collidingObjects.slice();

        gameState.gameCompletion.levelCompleted = gameState.puzzleCompleted;
        if (gameState.puzzleCompleted) {
            gameState.gameCompletion.completedLevels[gameState.currentLevel] = true;
            gameState.gameCompletion.allLevelsCompleted = Boolean(
                gameState.gameCompletion.completedLevels[1] &&
                gameState.gameCompletion.completedLevels[2]
            );
            gameState.gameCompletion.completionTime = gameState.elapsedTime;
        }
    }

    function syncUI() {
        const mode = gameState.mode;
        const isMenu = mode === GAME_STATES.MENU;
        const isLevels = mode === GAME_STATES.LEVEL_SELECT;
        const isInstructions = mode === GAME_STATES.INSTRUCTIONS;
        const isPaused = mode === GAME_STATES.PAUSED;
        const isCompleted = mode === GAME_STATES.COMPLETED;
        const isFailed = mode === GAME_STATES.FAILED;
        const isPlaying = mode === GAME_STATES.PLAYING;

        startScreen.classList.toggle("hidden", !isMenu);
        levelSelectScreen.classList.toggle("hidden", !isLevels);
        instructionsScreen.classList.toggle("hidden", !isInstructions);
        pauseScreen.classList.toggle("hidden", !isPaused);
        winScreen.classList.toggle("hidden", !isCompleted);
        failScreen.classList.toggle("hidden", !isFailed);

        const showHud =
            !isMenu &&
            !(isLevels && gameState.returnMode === GAME_STATES.MENU) &&
            !(isInstructions && gameState.returnMode === GAME_STATES.MENU);
        hud.classList.toggle("hidden", !showHud);

        if (mobileControls) {
            mobileControls.classList.toggle("hidden", !(isPlaying && isTouchOrCompactViewport()));
        }

        if (isLevels) {
            const saved = storageManager.load();
            const c1 = gameState.gameCompletion.completedLevels[1] || saved.completedLevels[1];
            const c2 = gameState.gameCompletion.completedLevels[2] || saved.completedLevels[2];
            l1StatusBadge.textContent = c1 ? "✓ Cleared" : "Introductory";
            l1StatusBadge.classList.toggle("cleared", c1);
            l2StatusBadge.textContent = c2 ? "✓ Cleared" : "Advanced";
            l2StatusBadge.classList.toggle("cleared", c2);

            if (l1BestStatsEl) {
                l1BestStatsEl.textContent = saved.bestTimes[1] !== null
                    ? `Best: ${saved.bestScores[1]} pts • ${saved.bestTimes[1].toFixed(1)}s`
                    : "Not cleared yet";
            }
            if (l2BestStatsEl) {
                l2BestStatsEl.textContent = saved.bestTimes[2] !== null
                    ? `Best: ${saved.bestScores[2]} pts • ${saved.bestTimes[2].toFixed(1)}s`
                    : "Not cleared yet";
            }
        }

        if (isCompleted) {
            const isLevel2 = gameState.level === 2;
            winEyebrowEl.textContent = `Level ${gameState.level} Complete`;
            winHeadingEl.textContent = isLevel2
                ? "All Solar Receivers Activated!"
                : "Solar Receiver Activated!";
            winMessageEl.textContent = isLevel2
                ? "You mastered the Eclipse Court, outmaneuvered the Shadow & Counterweights, and energized both Solar Receivers!"
                : "The sacred sunlight reflects cleanly through M1 → M2 and awakens the Solar Receiver!";
            winPathEl.textContent = gameState.completedPath || "Sun → M1 → M2 → R1";
            winTimeEl.textContent = `${gameState.elapsedTime.toFixed(1)}s`;
            winScoreEl.textContent = String(gameState.score);
            if (winRecordBadgeEl) {
                winRecordBadgeEl.classList.toggle("hidden", !gameState.isNewRecord);
            }
            nextLevelBtn.classList.toggle("hidden", isLevel2);
        }

        if (isFailed) {
            failReasonEl.textContent = gameState.failReason || "You were caught by a terrace hazard.";
            if (failLevelEl) failLevelEl.textContent = String(gameState.currentLevel);
            if (failTimeEl) failTimeEl.textContent = `${gameState.elapsedTime.toFixed(1)}s`;
            if (failScoreEl) failScoreEl.textContent = String(gameState.score);
        }

        syncHudLiveStats();
        hudStateEl.textContent = mode;
    }

    const hudCache = {
        level: "",
        score: "",
        time: "",
        receivers: "",
        pos: ""
    };

    const bannerMeasureCache = {
        text: "",
        boxW: 430
    };

    function syncHudLiveStats() {
        const levelStr = String(gameState.level);
        if (hudCache.level !== levelStr) {
            hudCache.level = levelStr;
            hudLevelEl.textContent = levelStr;
        }

        if (hudTimeEl) {
            const timeStr = `${gameState.elapsedTime.toFixed(1)}s`;
            if (hudCache.time !== timeStr) {
                hudCache.time = timeStr;
                hudTimeEl.textContent = timeStr;
            }
        }

        const scoreStr = String(gameState.score);
        if (hudCache.score !== scoreStr) {
            hudCache.score = scoreStr;
            hudScoreEl.textContent = scoreStr;
        }

        if (hudReceiversEl) {
            let totalTargets = 0;
            let activeTargets = 0;
            for (const rec of scene.receivers) {
                if (rec.isTarget) {
                    totalTargets++;
                    if (rec.isActive) activeTargets++;
                }
            }
            const recStr = `${activeTargets} / ${totalTargets}`;
            if (hudCache.receivers !== recStr) {
                hudCache.receivers = recStr;
                hudReceiversEl.textContent = recStr;
            }
        }

        if (hudPosEl) {
            const posStr = `${Math.round(player.x)}, ${Math.round(player.y)}`;
            if (hudCache.pos !== posStr) {
                hudCache.pos = posStr;
                hudPosEl.textContent = posStr;
            }
        }
    }

    // --------------------------------------------------------------------------
    // Core Game Loop
    // --------------------------------------------------------------------------
    function startLoop() {
        gameState.lastTimestamp = performance.now();
        gameState.animationFrameId = requestAnimationFrame(gameLoop);
    }

    function gameLoop(timestamp) {
        const rawDt = (timestamp - gameState.lastTimestamp) / 1000;
        const dt = Math.min(rawDt, 0.1);
        gameState.lastTimestamp = timestamp;

        update(dt);
        render(ctx);

        gameState.animationFrameId = requestAnimationFrame(gameLoop);
    }

    function update(dt) {
        if (gameState.mode !== GAME_STATES.PAUSED) {
            gameState.pulsePhase += dt * 1.6;
            updateDustMotes(dt);
            updateReceiverSparks(dt);
            updateStoneDust(dt);
            updateMirrorAnimations(dt);
        }

        if (gameState.mode === GAME_STATES.PLAYING) {
            if (!gameState.puzzleCompleted) {
                gameState.elapsedTime += dt;
                updateCounterweights(dt);
                updatePlayer(dt);
                handlePlayerInteractions(dt);
                handleObstacleCollisions(dt);
            } else {
                gameState.completionTimer += dt;
                if (gameState.completionTimer >= REFLECTOR_CONFIG.winOverlayDelay) {
                    clearInputs();
                    setGameState(GAME_STATES.COMPLETED);
                }
            }

            traceSolarRays();
            updateSolarReceivers(dt);
            updatePlayerDust(dt);
            syncGameStateSnapshot();
            syncHudLiveStats();
        } else if (gameState.mode !== GAME_STATES.PAUSED) {
            traceSolarRays();
            syncGameStateSnapshot();
        }
    }

    function updateMirrorAnimations(dt) {
        for (const mirror of scene.mirrors) {
            const diff = normalizeAngle(mirror.angle - mirror.visualAngle);
            const blend = Math.min(1, dt * 18);
            mirror.visualAngle = Math.abs(diff) < 0.001
                ? mirror.angle
                : normalizeAngle(mirror.visualAngle + diff * blend);
        }
    }

    // --------------------------------------------------------------------------
    // Player Movement, Boundary Restrictions & Sprite Collision Detection
    // --------------------------------------------------------------------------
    function moveToward(current, target, maxDelta) {
        if (Math.abs(target - current) <= maxDelta) {
            return target;
        }
        return current + Math.sign(target - current) * maxDelta;
    }

    function getPlayerBounds(p = player) {
        return {
            left: p.x - p.width / 2,
            right: p.x + p.width / 2,
            top: p.y - p.height,
            bottom: p.y
        };
    }

    function rectsOverlap(a, b) {
        return (
            a.left < b.right &&
            a.right > b.left &&
            a.top < b.bottom &&
            a.bottom > b.top
        );
    }

    function handlePlayerInteractions(dt) {
        updateMirrorInteraction(dt);
    }

    function handleObstacleCollisions(dt) {
        updateShadowHazard(dt);
    }

    function spawnPlayerDust(x, y, count) {
        for (let i = 0; i < count; i++) {
            playerDust.push({
                x: x + (Math.random() - 0.5) * 14,
                y: y - 2,
                vx: (Math.random() - 0.5) * 55,
                vy: -18 - Math.random() * 28,
                life: 0.35 + Math.random() * 0.2,
                maxLife: 0.55,
                radius: 2 + Math.random() * 2
            });
        }
    }

    function updatePlayerDust(dt) {
        for (let i = playerDust.length - 1; i >= 0; i--) {
            const puff = playerDust[i];
            puff.x += puff.vx * dt;
            puff.y += puff.vy * dt;
            puff.life -= dt;
            if (puff.life <= 0) {
                playerDust.splice(i, 1);
            }
        }
    }

    function spawnStoneDust(x, y, count) {
        for (let i = 0; i < count; i++) {
            stoneDust.push({
                x: x + (Math.random() - 0.5) * 32,
                y: y - 2,
                vx: (Math.random() - 0.5) * 85,
                vy: -25 - Math.random() * 55,
                life: 0.4 + Math.random() * 0.25,
                maxLife: 0.65,
                radius: 2 + Math.random() * 2.5
            });
        }
    }

    function updateStoneDust(dt) {
        for (let i = stoneDust.length - 1; i >= 0; i--) {
            const puff = stoneDust[i];
            puff.x += puff.vx * dt;
            puff.y += puff.vy * dt;
            puff.vy += 120 * dt;
            puff.life -= dt;
            if (puff.life <= 0) {
                stoneDust.splice(i, 1);
            }
        }
    }

    function updatePlayer(dt) {
        player.prevX = player.x;
        player.prevY = player.y;

        const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
        if (moveDir !== 0) {
            player.facing = moveDir;
        }

        const targetVx = moveDir * PLAYER_CONFIG.moveSpeed;
        const accel = player.isGrounded ? PLAYER_CONFIG.groundAccel : PLAYER_CONFIG.airAccel;
        const decel = player.isGrounded ? PLAYER_CONFIG.groundDecel : PLAYER_CONFIG.airDecel;
        const rate = moveDir !== 0 ? accel : decel;
        player.vx = moveToward(player.vx, targetVx, rate * dt);

        if (player.isGrounded) {
            player.coyoteTimer = PLAYER_CONFIG.coyoteDuration;
        } else {
            player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
        }

        if (inputState.jumpQueued) {
            player.jumpBufferTimer = PLAYER_CONFIG.jumpBufferDuration;
            inputState.jumpQueued = false;
        } else {
            player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
        }

        if (inputState.dropQueued) {
            if (player.isGrounded && player.standingPlatformId !== "terrace-floor" && player.standingPlatformId !== "counterweight") {
                player.dropThroughTimer = PLAYER_CONFIG.dropThroughDuration;
                player.isGrounded = false;
                player.standingPlatformId = null;
                player.y += 2;
            }
            inputState.dropQueued = false;
        }
        player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);

        if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
            player.vy = PLAYER_CONFIG.jumpVelocity;
            player.isGrounded = false;
            player.standingPlatformId = null;
            player.coyoteTimer = 0;
            player.jumpBufferTimer = 0;
            player.squashY = 1.16;
            spawnPlayerDust(player.x, player.y, 5);
            audioEngine.playJump();
        }

        if (!inputState.up && player.vy < -180) {
            player.vy += PLAYER_CONFIG.gravity * 1.4 * dt;
        }

        player.vy = Math.min(PLAYER_CONFIG.maxFallSpeed, player.vy + PLAYER_CONFIG.gravity * dt);
        player.x += player.vx * dt;
        player.y += player.vy * dt;

        enforceScreenBoundaries();
        resolvePlatformCollisions();
        if (scene.mechanics.hasCounterweights) {
            resolveCounterweightCollisions();
        }
        detectSpriteCollisions();

        if (player.isGrounded && Math.abs(player.vx) > 25) {
            player.walkCycle += (Math.abs(player.vx) / PLAYER_CONFIG.moveSpeed) * dt * 12;
            player.stepDustTimer -= dt;
            if (player.stepDustTimer <= 0) {
                spawnPlayerDust(player.x - player.facing * 6, player.y, 1);
                player.stepDustTimer = 0.16;
            }
        } else {
            player.walkCycle = 0;
            player.stepDustTimer = 0;
        }
        player.squashY = moveToward(player.squashY, 1, dt * 4.5);
    }

    function enforceScreenBoundaries() {
        const halfW = player.width / 2;
        if (player.x - halfW < PLAYER_CONFIG.minX) {
            player.x = PLAYER_CONFIG.minX + halfW;
            player.vx = 0;
        } else if (player.x + halfW > PLAYER_CONFIG.maxX) {
            player.x = PLAYER_CONFIG.maxX - halfW;
            player.vx = 0;
        }

        if (player.y - player.height < PLAYER_CONFIG.minY) {
            player.y = PLAYER_CONFIG.minY + player.height;
            if (player.vy < 0) {
                player.vy = 0;
            }
        }
    }

    function resolvePlatformCollisions() {
        const wasGrounded = player.isGrounded;
        player.isGrounded = false;
        player.standingPlatformId = null;

        const bounds = getPlayerBounds();

        if (player.vy >= 0 && player.dropThroughTimer <= 0) {
            for (const plat of scene.platforms) {
                const horizontallyAligned =
                    bounds.right > plat.x + 4 && bounds.left < plat.x + plat.width - 4;

                if (
                    horizontallyAligned &&
                    player.prevY <= plat.y + 6 &&
                    player.y >= plat.y
                ) {
                    player.y = plat.y;
                    player.vy = 0;
                    player.isGrounded = true;
                    player.standingPlatformId = plat.id;
                    if (!wasGrounded) {
                        player.squashY = 0.84;
                        spawnPlayerDust(player.x, player.y, 4);
                        audioEngine.playLand();
                    }
                    break;
                }
            }
        }

        if (player.y >= TERRACE_FLOOR_Y) {
            player.y = TERRACE_FLOOR_Y;
            player.vy = 0;
            player.isGrounded = true;
            player.standingPlatformId = "terrace-floor";
            if (!wasGrounded) {
                player.squashY = 0.82;
                spawnPlayerDust(player.x, player.y, 6);
                audioEngine.playLand();
            }
        }
    }

    function getCounterweightBounds(cw) {
        return {
            left: cw.x - cw.width / 2,
            right: cw.x + cw.width / 2,
            top: cw.y,
            bottom: cw.y + cw.height
        };
    }

    function resolveCounterweightCollisions() {
        for (const cw of scene.counterweights) {
            const pBounds = getPlayerBounds();
            const cwBox = getCounterweightBounds(cw);
            if (!rectsOverlap(pBounds, cwBox)) continue;

            if (cw.state === "FALLING" && cw.vy > 80 && player.y > cwBox.top + 8) {
                gameState.collisions.stoneCollision = true;
                failLevel("Struck by a Cracking Stone Counterweight! Watch for glowing fissures and reposition quickly.");
                return;
            }

            const overlapLeft = pBounds.right - cwBox.left;
            const overlapRight = cwBox.right - pBounds.left;
            const overlapTop = pBounds.bottom - cwBox.top;

            if (player.vy >= 0 && player.prevY <= cwBox.top + 10 && overlapTop <= 18) {
                player.y = cwBox.top;
                player.vy = 0;
                player.isGrounded = true;
                player.standingPlatformId = "counterweight";
            } else if (overlapLeft < overlapRight) {
                player.x = cwBox.left - player.width / 2;
                player.vx = 0;
            } else {
                player.x = cwBox.right + player.width / 2;
                player.vx = 0;
            }
        }
    }

    function detectSpriteCollisions() {
        const pBounds = getPlayerBounds();
        player.collidingObjects = [];
        player.nearestInteractable = null;
        player.activeMirror = null;

        let closestDistSq = Infinity;
        let closestMirrorDistSq = Infinity;

        for (const mirror of scene.mirrors) {
            const mirrorBox = {
                left: mirror.x - 36,
                right: mirror.x + 36,
                top: mirror.y - mirror.aperture - 8,
                bottom: mirror.y + 32
            };

            const touching = rectsOverlap(pBounds, mirrorBox);
            mirror.isPlayerTouching = touching;

            if (touching) {
                player.collidingObjects.push({
                    type: "mirror",
                    id: mirror.id,
                    label: `Mirror ${mirror.label}`
                });

                const dx = player.x - mirror.x;
                const dy = (player.y - player.height / 2) - mirror.y;
                const distSq = dx * dx + dy * dy;
                if (distSq < closestDistSq) {
                    closestDistSq = distSq;
                    player.nearestInteractable = `Mirror ${mirror.label}`;
                }
                if (mirror.adjustable && distSq < closestMirrorDistSq) {
                    closestMirrorDistSq = distSq;
                    player.activeMirror = mirror;
                }
            }
        }

        for (const rec of scene.receivers) {
            const receiverBox = {
                left: rec.x - 28,
                right: rec.x + 28,
                top: rec.y - rec.radius - 10,
                bottom: rec.y + 34
            };

            const touching = rectsOverlap(pBounds, receiverBox);
            rec.isPlayerTouching = touching;

            if (touching) {
                player.collidingObjects.push({
                    type: "receiver",
                    id: rec.id,
                    label: `Receiver ${rec.label}`
                });

                const dx = player.x - rec.x;
                const dy = (player.y - player.height / 2) - rec.y;
                const distSq = dx * dx + dy * dy;
                if (distSq < closestDistSq) {
                    closestDistSq = distSq;
                    player.nearestInteractable = `Receiver ${rec.label}`;
                }
            }
        }
    }

    // --------------------------------------------------------------------------
    // Level 2 Hazards: Cracking Stone Counterweights & 3-Second Trailing Shadow
    // --------------------------------------------------------------------------
    function updateCounterweights(dt) {
        if (!scene.mechanics.hasCounterweights) return;

        for (const cw of scene.counterweights) {
            if (cw.state === "IDLE") {
                cw.timer -= dt;
                const playerUnderneath =
                    Math.abs(player.x - cw.x) < HAZARD_CONFIG.counterweightTriggerDist &&
                    player.y > cw.y;

                if (cw.timer <= 0 || (playerUnderneath && gameState.elapsedTime > 0.8)) {
                    cw.state = "CRACKING";
                    cw.timer = HAZARD_CONFIG.counterweightCrackDuration;
                    cw.crackProgress = 0;
                    audioEngine.playStoneCrack();
                }
            } else if (cw.state === "CRACKING") {
                cw.timer -= dt;
                cw.crackProgress = Math.min(1, 1 - cw.timer / HAZARD_CONFIG.counterweightCrackDuration);
                cw.shakeX = Math.sin(gameState.elapsedTime * 55 + cw.x) * (2.5 * cw.crackProgress);

                if (Math.random() < dt * 10) {
                    spawnStoneDust(cw.x, cw.y + cw.height, 1);
                }

                if (cw.timer <= 0) {
                    cw.state = "FALLING";
                    cw.vy = 40;
                    cw.shakeX = 0;
                }
            } else if (cw.state === "FALLING") {
                cw.vy += HAZARD_CONFIG.counterweightFallGravity * dt;
                cw.y += cw.vy * dt;

                if (cw.y + cw.height >= cw.landingY) {
                    cw.y = cw.landingY - cw.height;
                    cw.vy = 0;
                    cw.state = "RESTING";
                    cw.timer = HAZARD_CONFIG.counterweightRestDuration;
                    spawnStoneDust(cw.x, cw.landingY, 10);
                    audioEngine.playStoneImpact();
                }
            } else if (cw.state === "RESTING") {
                cw.timer -= dt;
                if (cw.timer <= 0) {
                    cw.state = "RISING";
                }
            } else if (cw.state === "RISING") {
                cw.y -= HAZARD_CONFIG.counterweightRiseSpeed * dt;
                if (cw.y <= cw.homeY) {
                    cw.y = cw.homeY;
                    cw.state = "IDLE";
                    cw.crackProgress = 0;
                    cw.timer = HAZARD_CONFIG.counterweightIdleCycle;
                }
            }
        }
    }

    function updateShadowHazard(dt) {
        if (!scene.mechanics.hasShadowHazard) return;

        shadowHazard.trail.push({
            time: gameState.elapsedTime,
            x: player.x,
            y: player.y,
            facing: player.facing
        });

        const pruneBefore = gameState.elapsedTime - 4.2;
        while (shadowHazard.trail.length > 2 && shadowHazard.trail[1].time < pruneBefore) {
            shadowHazard.trail.shift();
        }

        if (gameState.elapsedTime < HAZARD_CONFIG.shadowDelaySeconds) {
            shadowHazard.active = false;
            return;
        }

        shadowHazard.active = true;
        const targetTime = gameState.elapsedTime - HAZARD_CONFIG.shadowDelaySeconds;
        const sample = sampleShadowTrailAtTime(targetTime);
        shadowHazard.x = sample.x;
        shadowHazard.y = sample.y;
        shadowHazard.facing = sample.facing;

        const pBounds = getPlayerBounds();
        const shadowBox = {
            left: shadowHazard.x - HAZARD_CONFIG.shadowHitboxWidth / 2,
            right: shadowHazard.x + HAZARD_CONFIG.shadowHitboxWidth / 2,
            top: shadowHazard.y - HAZARD_CONFIG.shadowHitboxHeight,
            bottom: shadowHazard.y - 2
        };

        if (rectsOverlap(pBounds, shadowBox)) {
            gameState.collisions.shadowCollision = true;
            failLevel("Caught by your Trailing Shadow! Keep moving and do not backtrack into your 3-second trail.");
        }
    }

    function sampleShadowTrailAtTime(targetTime) {
        const trail = shadowHazard.trail;
        if (trail.length === 0) {
            return { x: player.x, y: player.y, facing: player.facing };
        }
        if (targetTime <= trail[0].time) {
            return trail[0];
        }
        for (let i = 1; i < trail.length; i++) {
            const prev = trail[i - 1];
            const curr = trail[i];
            if (curr.time >= targetTime) {
                const span = curr.time - prev.time || 1;
                const alpha = (targetTime - prev.time) / span;
                return {
                    x: prev.x + (curr.x - prev.x) * alpha,
                    y: prev.y + (curr.y - prev.y) * alpha,
                    facing: curr.facing
                };
            }
        }
        return trail[trail.length - 1];
    }

    // --------------------------------------------------------------------------
    // Parabolic Reflector Interaction, Sunlight Raytracing & Receiver Detection
    // --------------------------------------------------------------------------
    function normalizeAngle(angle) {
        let a = angle;
        while (a > Math.PI) a -= Math.PI * 2;
        while (a < -Math.PI) a += Math.PI * 2;
        return a;
    }

    function updateMirrorInteraction(dt) {
        for (const mirror of scene.mirrors) {
            mirror.rotationDir = 0;
        }

        const targetMirror = player.activeMirror;
        if (!targetMirror || !targetMirror.adjustable) {
            return;
        }

        const rotDir = (inputState.rotateCW ? 1 : 0) - (inputState.rotateCCW ? 1 : 0);
        if (rotDir === 0) {
            return;
        }

        const speed = inputState.fineAim
            ? REFLECTOR_CONFIG.fineRotateSpeed
            : REFLECTOR_CONFIG.rotateSpeed;
        targetMirror.angle = normalizeAngle(targetMirror.angle + rotDir * speed * dt);
        targetMirror.rotationDir = rotDir;
        gameState.hasRotatedMirror = true;
        audioEngine.playMirrorTick();
    }

    function normalizeVector(x, y) {
        const len = Math.hypot(x, y) || 1;
        return { x: x / len, y: y / len };
    }

    function reflectVector(dx, dy, nx, ny) {
        const dDotN = dx * nx + dy * ny;
        return normalizeVector(dx - 2 * dDotN * nx, dy - 2 * dDotN * ny);
    }

    function rayIntersectParabola(originX, originY, dirX, dirY, mirror) {
        const cosA = Math.cos(-mirror.angle);
        const sinA = Math.sin(-mirror.angle);

        const ox = originX - mirror.x;
        const oy = originY - mirror.y;

        const lx = ox * cosA - oy * sinA;
        const ly = ox * sinA + oy * cosA;
        const ldx = dirX * cosA - dirY * sinA;
        const ldy = dirX * sinA + dirY * cosA;

        const k = 1 / (4 * mirror.focalLength);
        const v0 = mirror.vertexOffset;

        const a = k * ldy * ldy;
        const b = 2 * k * ly * ldy - ldx;
        const c = k * ly * ly - v0 - lx;

        const candidateTs = [];
        if (Math.abs(a) < 1e-8) {
            if (Math.abs(b) > 1e-8) {
                candidateTs.push(-c / b);
            }
        } else {
            const disc = b * b - 4 * a * c;
            if (disc >= 0) {
                const sqrtDisc = Math.sqrt(disc);
                candidateTs.push((-b - sqrtDisc) / (2 * a));
                candidateTs.push((-b + sqrtDisc) / (2 * a));
            }
        }

        let bestHit = null;
        for (const t of candidateTs) {
            if (t <= 1.5) continue;
            const hy = ly + t * ldy;
            if (Math.abs(hy) > mirror.aperture) continue;

            const normLen = Math.hypot(1, -2 * k * hy);
            const lnx = 1 / normLen;
            const lny = (-2 * k * hy) / normLen;
            const isFrontFace = ldx * lnx + ldy * lny < 0;

            if (!bestHit || t < bestHit.t) {
                const cosW = Math.cos(mirror.angle);
                const sinW = Math.sin(mirror.angle);
                bestHit = {
                    t,
                    x: originX + dirX * t,
                    y: originY + dirY * t,
                    nx: lnx * cosW - lny * sinW,
                    ny: lnx * sinW + lny * cosW,
                    isFrontFace
                };
            }
        }

        return bestHit;
    }

    function rayIntersectCircle(originX, originY, dirX, dirY, cx, cy, radius) {
        const ocX = originX - cx;
        const ocY = originY - cy;
        const b = ocX * dirX + ocY * dirY;
        const c = ocX * ocX + ocY * ocY - radius * radius;
        const disc = b * b - c;
        if (disc < 0) return null;

        const sqrtDisc = Math.sqrt(disc);
        const t1 = -b - sqrtDisc;
        const t2 = -b + sqrtDisc;
        const t = t1 > 1.5 ? t1 : t2 > 1.5 ? t2 : null;
        if (t === null) return null;

        return {
            t,
            x: originX + dirX * t,
            y: originY + dirY * t
        };
    }

    function rayIntersectAABB(originX, originY, dirX, dirY, left, top, right, bottom) {
        const invX = Math.abs(dirX) > 1e-8 ? 1 / dirX : Infinity;
        const invY = Math.abs(dirY) > 1e-8 ? 1 / dirY : Infinity;

        const tx1 = (left - originX) * invX;
        const tx2 = (right - originX) * invX;
        let tmin = Math.min(tx1, tx2);
        let tmax = Math.max(tx1, tx2);

        const ty1 = (top - originY) * invY;
        const ty2 = (bottom - originY) * invY;
        tmin = Math.max(tmin, Math.min(ty1, ty2));
        tmax = Math.min(tmax, Math.max(ty1, ty2));

        if (tmax < Math.max(tmin, 1.5)) {
            return null;
        }
        const t = tmin > 1.5 ? tmin : tmax;
        return {
            t,
            x: originX + dirX * t,
            y: originY + dirY * t
        };
    }

    function rayIntersectBoundary(originX, originY, dirX, dirY) {
        let bestT = REFLECTOR_CONFIG.maxRayLength;

        if (dirX < -1e-8) {
            bestT = Math.min(bestT, (0 - originX) / dirX);
        } else if (dirX > 1e-8) {
            bestT = Math.min(bestT, (CANVAS_WIDTH - originX) / dirX);
        }

        if (dirY < -1e-8) {
            bestT = Math.min(bestT, (44 - originY) / dirY);
        } else if (dirY > 1e-8) {
            bestT = Math.min(bestT, (TERRACE_FLOOR_Y - originY) / dirY);
        }

        bestT = Math.max(1.5, bestT);
        return {
            t: bestT,
            x: originX + dirX * bestT,
            y: originY + dirY * bestT
        };
    }

    function findClosestRayHit(originX, originY, dirX, dirY, ignoreMirrorId) {
        let closest = null;

        function consider(hit) {
            if (hit && (!closest || hit.t < closest.t)) {
                closest = hit;
            }
        }

        for (const mirror of scene.mirrors) {
            if (mirror.id === ignoreMirrorId) continue;
            const hit = rayIntersectParabola(originX, originY, dirX, dirY, mirror);
            if (hit) {
                consider({ type: "mirror", mirror, ...hit });
            }
        }

        for (const rec of scene.receivers) {
            const hit = rayIntersectCircle(originX, originY, dirX, dirY, rec.x, rec.y - 4, rec.radius + 2);
            if (hit) {
                consider({ type: "receiver", receiver: rec, ...hit });
            }
        }

        for (const plat of scene.platforms) {
            const hit = rayIntersectAABB(
                originX,
                originY,
                dirX,
                dirY,
                plat.x,
                plat.y,
                plat.x + plat.width,
                plat.y + plat.height
            );
            if (hit) {
                consider({ type: "platform", platform: plat, ...hit });
            }
        }

        if (scene.mechanics.hasCounterweights) {
            for (const cw of scene.counterweights) {
                if (cw.state === "FALLING" || cw.state === "RESTING") {
                    const cwBox = getCounterweightBounds(cw);
                    const hit = rayIntersectAABB(
                        originX,
                        originY,
                        dirX,
                        dirY,
                        cwBox.left,
                        cwBox.top,
                        cwBox.right,
                        cwBox.bottom
                    );
                    if (hit) {
                        consider({ type: "counterweight", ...hit });
                    }
                }
            }
        }

        const boundaryHit = rayIntersectBoundary(originX, originY, dirX, dirY);
        consider({ type: "boundary", ...boundaryHit });

        return closest;
    }

    function traceSingleRay(startX, startY, dirX, dirY, targetSegments, isPrimaryRay) {
        let ox = startX;
        let oy = startY;
        let dx = dirX;
        let dy = dirY;
        let ignoreMirrorId = null;
        const mirrorChain = [];

        for (let bounce = 0; bounce < REFLECTOR_CONFIG.maxBounces; bounce++) {
            const hit = findClosestRayHit(ox, oy, dx, dy, ignoreMirrorId);
            if (!hit) break;

            targetSegments.push({ x1: ox, y1: oy, x2: hit.x, y2: hit.y, bounce });

            if (hit.type === "mirror") {
                if (isPrimaryRay) {
                    hit.mirror.isLit = true;
                    rayImpactPoints.push({
                        x: hit.x,
                        y: hit.y,
                        kind: hit.isFrontFace ? "reflect" : "absorb"
                    });
                }

                if (!hit.isFrontFace) {
                    break;
                }

                mirrorChain.push(hit.mirror.label);
                const reflected = reflectVector(dx, dy, hit.nx, hit.ny);
                ox = hit.x;
                oy = hit.y;
                dx = reflected.x;
                dy = reflected.y;
                ignoreMirrorId = hit.mirror.id;
            } else if (hit.type === "receiver") {
                if (isPrimaryRay) {
                    const rec = hit.receiver;
                    const validPath = rec.isTarget && mirrorChain.length >= rec.requiredBounces;

                    if (validPath) {
                        rec.isLit = true;
                        rec.lastBeamPath = ["Sun", ...mirrorChain, rec.label];
                        rayImpactPoints.push({ x: hit.x, y: hit.y, kind: "receiver" });
                    } else if (!rec.isActive) {
                        rec.isWrongBeam = true;
                        rec.wrongReason = `Needs ${rec.requiredBounces} mirror bounces (${mirrorChain.length}/${rec.requiredBounces})`;
                        rayImpactPoints.push({ x: hit.x, y: hit.y, kind: "wrong" });
                    }
                }
                break;
            } else {
                if (isPrimaryRay && (hit.type === "platform" || hit.type === "counterweight")) {
                    rayImpactPoints.push({ x: hit.x, y: hit.y, kind: "absorb" });
                }
                break;
            }
        }
    }

    function traceSolarRays() {
        lightRaySegments.length = 0;
        focusSubRaySegments.length = 0;
        rayImpactPoints.length = 0;

        for (const mirror of scene.mirrors) {
            mirror.isLit = false;
        }
        for (const rec of scene.receivers) {
            rec.isLit = false;
            rec.isWrongBeam = false;
            rec.wrongReason = "";
        }

        const primaryTarget = scene.mirrors[0];
        const sunDir = normalizeVector(primaryTarget.x - scene.sun.x, primaryTarget.y - scene.sun.y);
        const startDist = scene.sun.radius + 4;
        const originX = scene.sun.x + sunDir.x * startDist;
        const originY = scene.sun.y + sunDir.y * startDist;

        traceSingleRay(originX, originY, sunDir.x, sunDir.y, lightRaySegments, true);

        const perpX = -sunDir.y;
        const perpY = sunDir.x;
        for (const offset of [-14, 14]) {
            traceSingleRay(
                originX + perpX * offset,
                originY + perpY * offset,
                sunDir.x,
                sunDir.y,
                focusSubRaySegments,
                false
            );
        }
    }

    function spawnReceiverSparks(x, y, count, burst = false) {
        for (let i = 0; i < count; i++) {
            const angle = burst
                ? (Math.PI * 2 * i) / count + Math.random() * 0.3
                : -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
            const speed = burst ? 65 + Math.random() * 95 : 22 + Math.random() * 32;
            receiverSparks.push({
                x: x + (Math.random() - 0.5) * 16,
                y: y + (Math.random() - 0.5) * 16,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: burst ? 0.75 + Math.random() * 0.35 : 0.45 + Math.random() * 0.25,
                maxLife: burst ? 1.1 : 0.7,
                radius: burst ? 2.5 + Math.random() * 2 : 1.8 + Math.random() * 1.4,
                isJade: i % 2 === 0
            });
        }
    }

    function updateReceiverSparks(dt) {
        for (let i = receiverSparks.length - 1; i >= 0; i--) {
            const sp = receiverSparks[i];
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.life -= dt;
            if (sp.life <= 0) {
                receiverSparks.splice(i, 1);
            }
        }
    }

    function updateSolarReceivers(dt) {
        for (const rec of scene.receivers) {
            if (rec.isActive) {
                rec.activationAnim = Math.min(1, rec.activationAnim + dt * 1.15);
                if (Math.random() < dt * 8) {
                    spawnReceiverSparks(rec.x, rec.y - 4, 1, false);
                }
                continue;
            }

            if (rec.isLit && rec.isTarget) {
                rec.charge = Math.min(1, rec.charge + REFLECTOR_CONFIG.receiverChargeRate * dt);
                audioEngine.playReceiverCharge(rec.charge);
                if (Math.random() < dt * 14) {
                    spawnReceiverSparks(rec.x, rec.y - 4, 1, false);
                }

                if (rec.charge >= 1) {
                    rec.isActive = true;
                    rec.activationAnim = 0.01;
                    gameState.score += 750;
                    spawnReceiverSparks(rec.x, rec.y - 4, 28, true);
                    audioEngine.playReceiverActivated();
                }
            } else {
                rec.charge = Math.max(0, rec.charge - REFLECTOR_CONFIG.receiverDecayRate * dt);
            }
        }

        const targets = scene.receivers.filter((r) => r.isTarget);
        if (!gameState.puzzleCompleted && targets.length > 0 && targets.every((r) => r.isActive)) {
            const timeBonus = Math.max(0, Math.round(600 - gameState.elapsedTime * 6));
            gameState.score += 500 + timeBonus;
            gameState.puzzleCompleted = true;
            gameState.completionTimer = 0;

            const paths = targets
                .map((r) => (r.lastBeamPath.length > 0 ? r.lastBeamPath.join(" → ") : r.label))
                .join("  |  ");
            gameState.completedPath = paths;
            const recordResult = storageManager.recordCompletion(
                gameState.currentLevel,
                gameState.score,
                gameState.elapsedTime
            );
            gameState.isNewRecord = Boolean(recordResult.isNewBestScore || recordResult.isNewBestTime);
            audioEngine.playLevelComplete();
        }
    }

    function updateDustMotes(dt) {
        for (const mote of scene.dustMotes) {
            mote.x += mote.speedX * dt;
            mote.y += (mote.speedY + Math.sin(gameState.pulsePhase + mote.phase) * 4) * dt;

            if (mote.x > CANVAS_WIDTH + 10) {
                mote.x = -10;
            }
            if (mote.y < 52) {
                mote.y = TERRACE_FLOOR_Y - 24;
            } else if (mote.y > TERRACE_FLOOR_Y - 12) {
                mote.y = 60;
            }
        }
    }

    // --------------------------------------------------------------------------
    // Offscreen Static Backdrop Cache & Rendering
    // --------------------------------------------------------------------------
    function buildBackdropCache(levelNumber) {
        if (backdropCache.levelNumber === levelNumber) return;
        backdropCache.levelNumber = levelNumber;

        const bCtx = backdropCache.canvas.getContext("2d");
        drawSkyGradient(bCtx, levelNumber);
        drawDistantMountains(bCtx);
        drawPalaceArchitecture(bCtx);
        drawTerraceBalustradeBase(bCtx);
        drawTerraceFloorBase(bCtx);
    }

    function drawSkyGradient(context, levelNumber) {
        const skyGrad = context.createLinearGradient(0, 0, 0, TERRACE_FLOOR_Y);
        if (levelNumber === 2) {
            skyGrad.addColorStop(0, "#101b29");
            skyGrad.addColorStop(0.45, "#1f3c42");
            skyGrad.addColorStop(0.84, "#b8743c");
            skyGrad.addColorStop(1, "#f2c472");
        } else {
            skyGrad.addColorStop(0, PALETTE.skyTop);
            skyGrad.addColorStop(0.48, PALETTE.skyMid);
            skyGrad.addColorStop(0.84, PALETTE.skyHorizon);
            skyGrad.addColorStop(1, PALETTE.skyGlow);
        }

        context.fillStyle = skyGrad;
        context.fillRect(0, 0, CANVAS_WIDTH, TERRACE_FLOOR_Y);
    }

    function drawDistantMountains(context) {
        context.fillStyle = PALETTE.mountainFar;
        context.beginPath();
        context.moveTo(0, 390);
        context.lineTo(120, 290);
        context.lineTo(250, 345);
        context.lineTo(395, 255);
        context.lineTo(540, 330);
        context.lineTo(710, 240);
        context.lineTo(860, 315);
        context.lineTo(CANVAS_WIDTH, 280);
        context.lineTo(CANVAS_WIDTH, 470);
        context.lineTo(0, 470);
        context.closePath();
        context.fill();

        context.fillStyle = PALETTE.mountainNear;
        context.beginPath();
        context.moveTo(0, 415);
        context.lineTo(175, 335);
        context.lineTo(320, 385);
        context.lineTo(485, 310);
        context.lineTo(660, 382);
        context.lineTo(815, 325);
        context.lineTo(CANVAS_WIDTH, 372);
        context.lineTo(CANVAS_WIDTH, 470);
        context.lineTo(0, 470);
        context.closePath();
        context.fill();
    }

    function drawPalaceArchitecture(context) {
        drawPagodaTower(context, 480, 435, 1.0);
        drawSidePavilion(context, 168, 435, 0.88);
        drawSidePavilion(context, 795, 435, 0.92);

        const wallGrad = context.createLinearGradient(0, 435, 0, TERRACE_FLOOR_Y);
        wallGrad.addColorStop(0, "#2f574b");
        wallGrad.addColorStop(1, "#18332b");
        context.fillStyle = wallGrad;
        context.fillRect(0, 435, CANVAS_WIDTH, TERRACE_FLOOR_Y - 435);
    }

    function drawPagodaTower(context, cx, baseY, scale) {
        context.save();
        context.translate(cx, baseY);
        context.scale(scale, scale);

        context.fillStyle = PALETTE.stoneDark;
        context.fillRect(-120, -24, 240, 24);
        context.fillStyle = PALETTE.stoneMid;
        context.fillRect(-108, -32, 216, 8);

        context.fillStyle = PALETTE.palaceWall;
        context.fillRect(-86, -92, 172, 60);
        drawPalaceWindows(context, -66, -78, 3, 44, 28, 30);
        drawCurvedRoof(context, 0, -92, 232, 34);

        context.fillStyle = PALETTE.palaceWall;
        context.fillRect(-62, -156, 124, 46);
        drawPalaceWindows(context, -42, -144, 2, 46, 24, 24);
        drawCurvedRoof(context, 0, -156, 178, 28);

        context.fillStyle = PALETTE.palaceWall;
        context.fillRect(-38, -206, 76, 36);
        drawCurvedRoof(context, 0, -206, 122, 24);

        context.fillStyle = PALETTE.goldMid;
        context.beginPath();
        context.moveTo(-5, -228);
        context.lineTo(0, -264);
        context.lineTo(5, -228);
        context.closePath();
        context.fill();

        context.beginPath();
        context.arc(0, -242, 6, 0, Math.PI * 2);
        context.fill();

        context.restore();
    }

    function drawSidePavilion(context, cx, baseY, scale) {
        context.save();
        context.translate(cx, baseY);
        context.scale(scale, scale);

        context.fillStyle = PALETTE.stoneDark;
        context.fillRect(-78, -16, 156, 16);

        context.fillStyle = PALETTE.palacePillar;
        for (const px of [-60, -20, 20, 60]) {
            context.fillRect(px - 4, -74, 8, 58);
        }

        context.fillStyle = "rgba(38, 22, 18, 0.85)";
        context.fillRect(-52, -70, 104, 52);

        context.fillStyle = "rgba(255, 224, 130, 0.85)";
        context.beginPath();
        context.ellipse(0, -48, 8, 11, 0, 0, Math.PI * 2);
        context.fill();

        drawCurvedRoof(context, 0, -74, 166, 28);
        context.restore();
    }

    function drawPalaceWindows(context, startX, y, count, spacing, width, height) {
        for (let i = 0; i < count; i++) {
            const wx = startX + i * spacing;
            context.fillStyle = "rgba(250, 206, 102, 0.42)";
            context.fillRect(wx, y, width, height);
            context.strokeStyle = PALETTE.goldDark;
            context.lineWidth = 1.5;
            context.strokeRect(wx, y, width, height);
        }
    }

    function drawCurvedRoof(context, cx, eaveY, span, height) {
        const half = span / 2;

        context.fillStyle = PALETTE.palaceRoof;
        context.beginPath();
        context.moveTo(cx - half, eaveY);
        context.quadraticCurveTo(cx - half * 0.45, eaveY - height * 0.35, cx, eaveY - height);
        context.quadraticCurveTo(cx + half * 0.45, eaveY - height * 0.35, cx + half, eaveY);
        context.quadraticCurveTo(cx, eaveY + 6, cx - half, eaveY);
        context.closePath();
        context.fill();

        context.strokeStyle = PALETTE.palaceRoofTrim;
        context.lineWidth = 2.5;
        context.beginPath();
        context.moveTo(cx - half - 4, eaveY - 4);
        context.quadraticCurveTo(cx - half * 0.5, eaveY + 6, cx, eaveY + 3);
        context.quadraticCurveTo(cx + half * 0.5, eaveY + 6, cx + half + 4, eaveY - 4);
        context.stroke();
    }

    function drawTerraceBalustradeBase(context) {
        const railY = 442;
        const baseY = 480;

        context.fillStyle = PALETTE.stoneLight;
        context.fillRect(0, railY, CANVAS_WIDTH, 7);
        context.fillStyle = PALETTE.stoneMid;
        context.fillRect(0, baseY - 10, CANVAS_WIDTH, 10);

        for (let x = 24; x < CANVAS_WIDTH; x += 48) {
            context.fillStyle = "#629481";
            context.fillRect(x - 5, railY + 7, 10, baseY - railY - 17);
        }

        for (let x = 74; x < CANVAS_WIDTH; x += 140) {
            context.fillStyle = PALETTE.stoneLight;
            context.fillRect(x - 8, railY - 8, 16, baseY - railY + 8);
            context.fillStyle = PALETTE.goldMid;
            context.beginPath();
            context.arc(x, railY - 12, 5, 0, Math.PI * 2);
            context.fill();
        }
    }

    function drawTerraceFloorBase(context) {
        const floorGrad = context.createLinearGradient(0, TERRACE_FLOOR_Y, 0, 548);
        floorGrad.addColorStop(0, "#46806c");
        floorGrad.addColorStop(1, "#1e4438");
        context.fillStyle = floorGrad;
        context.fillRect(0, TERRACE_FLOOR_Y, CANVAS_WIDTH, 32);

        context.strokeStyle = "rgba(229, 190, 99, 0.25)";
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(0, TERRACE_FLOOR_Y);
        context.lineTo(CANVAS_WIDTH, TERRACE_FLOOR_Y);
        context.stroke();

        for (let x = 60; x < CANVAS_WIDTH; x += 80) {
            context.beginPath();
            context.moveTo(x, TERRACE_FLOOR_Y);
            context.lineTo(x - 18, 548);
            context.stroke();
        }

        const poolGrad = context.createLinearGradient(0, 548, 0, CANVAS_HEIGHT);
        poolGrad.addColorStop(0, "#0f3331");
        poolGrad.addColorStop(0.5, "#164642");
        poolGrad.addColorStop(1, "#091f1e");
        context.fillStyle = poolGrad;
        context.fillRect(0, 548, CANVAS_WIDTH, CANVAS_HEIGHT - 548);
    }

    function render(context) {
        context.drawImage(backdropCache.canvas, 0, 0);
        drawAnimatedSun(context);
        drawGoldenSunbeams(context);
        drawBalustradeLanterns(context);
        drawGardenFoliage(context);
        drawPoolShimmerAndLotuses(context);
        drawJadePlatforms(context);
        drawSolarReceivers(context);
        drawParabolicMirrors(context);
        if (scene.mechanics.hasCounterweights) {
            drawCounterweights(context);
        }
        drawLightRays(context);
        drawReceiverSparks(context);
        drawStoneDust(context);
        drawPlayerDust(context);
        if (scene.mechanics.hasShadowHazard) {
            drawShadowHazard(context);
        }
        drawPlayer(context);
        drawMirrorPrompts(context);
        drawReceiverFeedback(context);
        drawForegroundFrameAndMotes(context);
        if (gameState.mode === GAME_STATES.PLAYING && !gameState.puzzleCompleted) {
            drawHazardDangerVignette(context);
        }

        if (gameState.mode === GAME_STATES.PLAYING) {
            drawLevelObjectiveBanner(context);
            if (!isTouchOrCompactViewport()) {
                drawControlLegend(context);
            }
            if (gameState.puzzleCompleted) {
                drawSuccessBanner(context);
            }
        }
    }

    function drawAnimatedSun(context) {
        const { x, y, radius } = scene.sun;
        const pulse = Math.sin(gameState.pulsePhase) * 4;

        context.save();
        context.translate(x, y);
        context.rotate(gameState.pulsePhase * 0.14);
        const rayCount = 12;
        for (let i = 0; i < rayCount; i++) {
            const angle = (i * Math.PI * 2) / rayCount;
            const len = radius * (i % 2 === 0 ? 2.8 : 2.1) + Math.sin(gameState.pulsePhase * 2 + i) * 6;
            context.save();
            context.rotate(angle);
            const rayGrad = context.createLinearGradient(radius * 0.8, 0, len, 0);
            rayGrad.addColorStop(0, "rgba(255, 240, 170, 0.35)");
            rayGrad.addColorStop(1, "rgba(255, 220, 120, 0)");
            context.fillStyle = rayGrad;
            context.beginPath();
            context.moveTo(radius * 0.8, -5);
            context.lineTo(len, 0);
            context.lineTo(radius * 0.8, 5);
            context.closePath();
            context.fill();
            context.restore();
        }
        context.restore();

        const halo = context.createRadialGradient(x, y, radius * 0.3, x, y, radius * 5.2 + pulse);
        halo.addColorStop(0, "rgba(255, 245, 195, 0.95)");
        halo.addColorStop(0.25, "rgba(252, 212, 114, 0.45)");
        halo.addColorStop(0.6, "rgba(229, 168, 76, 0.14)");
        halo.addColorStop(1, "rgba(229, 168, 76, 0)");

        context.fillStyle = halo;
        context.beginPath();
        context.arc(x, y, radius * 5.2 + pulse, 0, Math.PI * 2);
        context.fill();

        const discGrad = context.createRadialGradient(x - 6, y - 6, 4, x, y, radius);
        discGrad.addColorStop(0, "#fffbe0");
        discGrad.addColorStop(0.7, "#ffe082");
        discGrad.addColorStop(1, "#f2b64b");

        context.fillStyle = discGrad;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();
    }

    function drawGoldenSunbeams(context) {
        context.save();
        const { x: sx, y: sy } = scene.sun;
        const sway = Math.sin(gameState.pulsePhase * 0.65) * 16;

        const beamTargets = [
            { x1: 160 + sway, x2: 330 + sway, phase: 0 },
            { x1: 390 - sway * 0.5, x2: 600 - sway * 0.5, phase: 1.4 },
            { x1: 640 + sway * 0.7, x2: 870 + sway * 0.7, phase: 2.8 }
        ];

        for (const beam of beamTargets) {
            const shimmer = 0.055 + 0.025 * Math.sin(gameState.pulsePhase * 1.1 + beam.phase);
            const grad = context.createLinearGradient(sx, sy, (beam.x1 + beam.x2) / 2, TERRACE_FLOOR_Y);
            grad.addColorStop(0, `rgba(255, 232, 148, ${shimmer * 2.2})`);
            grad.addColorStop(0.65, `rgba(255, 214, 112, ${shimmer})`);
            grad.addColorStop(1, "rgba(255, 214, 112, 0)");

            context.fillStyle = grad;
            context.beginPath();
            context.moveTo(sx + 8, sy + 10);
            context.lineTo(beam.x2, TERRACE_FLOOR_Y);
            context.lineTo(beam.x1, TERRACE_FLOOR_Y);
            context.closePath();
            context.fill();
        }
        context.restore();
    }

    function drawBalustradeLanterns(context) {
        for (const lantern of scene.lanterns) {
            drawStoneLantern(context, lantern.x, lantern.y);
        }
    }

    function drawStoneLantern(context, x, y) {
        const flicker = 0.78 + 0.22 * Math.sin(gameState.pulsePhase * 3 + x);
        context.save();

        context.fillStyle = PALETTE.stoneMid;
        context.fillRect(x - 9, y + 10, 18, 10);
        context.fillStyle = PALETTE.stoneDark;
        context.fillRect(x - 7, y - 6, 14, 16);

        const glow = context.createRadialGradient(x, y + 2, 1, x, y + 2, 24);
        glow.addColorStop(0, `rgba(255, 232, 145, ${0.95 * flicker})`);
        glow.addColorStop(0.5, `rgba(255, 180, 70, ${0.4 * flicker})`);
        glow.addColorStop(1, "rgba(255, 180, 70, 0)");
        context.fillStyle = glow;
        context.beginPath();
        context.arc(x, y + 2, 24, 0, Math.PI * 2);
        context.fill();

        context.fillStyle = "#ffeaa0";
        context.fillRect(x - 4, y - 3, 8, 10);

        context.fillStyle = PALETTE.stoneLight;
        context.beginPath();
        context.moveTo(x - 14, y - 6);
        context.quadraticCurveTo(x, y - 18, x + 14, y - 6);
        context.closePath();
        context.fill();

        context.restore();
    }

    function drawGardenFoliage(context) {
        drawBambooCluster(context, 28, TERRACE_FLOOR_Y, 5, 1);
        drawBambooCluster(context, 932, TERRACE_FLOOR_Y, 5, -1);

        drawBonsaiTree(context, 62, TERRACE_FLOOR_Y);
        drawBonsaiTree(context, 902, TERRACE_FLOOR_Y);
    }

    function drawBambooCluster(context, baseX, baseY, count, dir) {
        context.save();
        for (let i = 0; i < count; i++) {
            const bx = baseX + i * 7 * dir;
            const height = 160 + (i % 3) * 42;
            const bend = (i % 2 === 0 ? 1 : -0.5) * 10 * dir + Math.sin(gameState.pulsePhase + i) * 2;

            context.strokeStyle = i % 2 === 0 ? "#2d7c58" : "#1f5b41";
            context.lineWidth = 4;
            context.beginPath();
            context.moveTo(bx, baseY);
            context.quadraticCurveTo(bx + bend * 0.5, baseY - height * 0.5, bx + bend, baseY - height);
            context.stroke();

            context.fillStyle = "#3ba173";
            for (let s = 0.45; s <= 0.95; s += 0.25) {
                const lx = bx + bend * s;
                const ly = baseY - height * s;
                context.beginPath();
                context.ellipse(lx + 9 * dir, ly, 10, 3.2, 0.3 * dir, 0, Math.PI * 2);
                context.fill();
                context.beginPath();
                context.ellipse(lx - 7 * dir, ly - 5, 9, 2.8, -0.4 * dir, 0, Math.PI * 2);
                context.fill();
            }
        }
        context.restore();
    }

    function drawBonsaiTree(context, x, y) {
        context.save();
        context.fillStyle = PALETTE.stoneDark;
        context.fillRect(x - 22, y - 18, 44, 18);
        context.fillStyle = PALETTE.goldMid;
        context.fillRect(x - 24, y - 21, 48, 4);

        context.strokeStyle = "#4d3326";
        context.lineWidth = 6;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(x, y - 21);
        context.bezierCurveTo(x - 12, y - 42, x + 14, y - 55, x - 4, y - 72);
        context.stroke();

        const pads = [
            { px: x - 14, py: y - 56, rx: 18, ry: 9 },
            { px: x + 14, py: y - 64, rx: 16, ry: 8 },
            { px: x - 2, py: y - 78, rx: 22, ry: 10 }
        ];
        for (const pad of pads) {
            context.fillStyle = "#1d6449";
            context.beginPath();
            context.ellipse(pad.px, pad.py, pad.rx, pad.ry, 0, 0, Math.PI * 2);
            context.fill();

            context.fillStyle = "#38a376";
            context.beginPath();
            context.ellipse(pad.px, pad.py - 3, pad.rx * 0.78, pad.ry * 0.65, 0, 0, Math.PI * 2);
            context.fill();
        }
        context.restore();
    }

    function drawPoolShimmerAndLotuses(context) {
        context.save();
        context.strokeStyle = "rgba(255, 224, 130, 0.22)";
        context.lineWidth = 1.2;
        for (let i = 0; i < 7; i++) {
            const rx = 90 + i * 130 + Math.sin(gameState.pulsePhase + i) * 8;
            const ry = 558 + (i % 3) * 12;
            context.beginPath();
            context.moveTo(rx - 28, ry);
            context.lineTo(rx + 28, ry);
            context.stroke();
        }
        context.restore();

        for (const lotus of scene.lotuses) {
            drawLotus(context, lotus);
        }
    }

    function drawLotus(context, lotus) {
        const bob = Math.sin(gameState.pulsePhase * 1.1 + lotus.phase) * 1.5;
        context.save();
        context.translate(lotus.x, lotus.y + bob);
        context.scale(lotus.scale, lotus.scale);

        context.fillStyle = "#227556";
        context.beginPath();
        context.ellipse(0, 4, 22, 7, 0, 0.25, Math.PI * 1.9);
        context.lineTo(0, 4);
        context.closePath();
        context.fill();

        context.fillStyle = "#f7a8b8";
        for (const offset of [-6, 6, 0]) {
            context.beginPath();
            context.ellipse(offset, -2, 5, 9, offset * 0.05, 0, Math.PI * 2);
            context.fill();
        }
        context.fillStyle = "#ffe599";
        context.beginPath();
        context.arc(0, -1, 3, 0, Math.PI * 2);
        context.fill();

        context.restore();
    }

    function drawJadePlatforms(context) {
        for (const plat of scene.platforms) {
            context.save();

            if (!plat.floating && plat.pedestalHeight > 0) {
                const colWidth = plat.width * 0.56;
                const colX = plat.x + (plat.width - colWidth) / 2;
                const colY = plat.y + plat.height;

                const colGrad = context.createLinearGradient(colX, colY, colX + colWidth, colY);
                colGrad.addColorStop(0, "#173c31");
                colGrad.addColorStop(0.5, "#2b6b57");
                colGrad.addColorStop(1, "#133229");

                context.fillStyle = colGrad;
                context.fillRect(colX, colY, colWidth, TERRACE_FLOOR_Y - colY);

                context.strokeStyle = "rgba(92, 226, 176, 0.18)";
                context.lineWidth = 1;
                for (let fx = colX + 16; fx < colX + colWidth - 8; fx += 18) {
                    context.beginPath();
                    context.moveTo(fx, colY + 6);
                    context.lineTo(fx, TERRACE_FLOOR_Y - 4);
                    context.stroke();
                }
            } else if (plat.floating) {
                const aura = context.createRadialGradient(
                    plat.x + plat.width / 2,
                    plat.y + plat.height + 6,
                    8,
                    plat.x + plat.width / 2,
                    plat.y + plat.height + 6,
                    plat.width * 0.55
                );
                aura.addColorStop(0, "rgba(92, 226, 176, 0.35)");
                aura.addColorStop(1, "rgba(92, 226, 176, 0)");
                context.fillStyle = aura;
                context.beginPath();
                context.ellipse(plat.x + plat.width / 2, plat.y + plat.height + 8, plat.width * 0.52, 14, 0, 0, Math.PI * 2);
                context.fill();
            }

            const slabGrad = context.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
            slabGrad.addColorStop(0, PALETTE.jadeLight);
            slabGrad.addColorStop(0.25, PALETTE.jadeMid);
            slabGrad.addColorStop(1, PALETTE.jadeDark);

            context.fillStyle = slabGrad;
            context.beginPath();
            context.roundRect(plat.x, plat.y, plat.width, plat.height, 6);
            context.fill();

            context.strokeStyle = "rgba(255, 230, 148, 0.72)";
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(plat.x + 6, plat.y + 1);
            context.lineTo(plat.x + plat.width - 6, plat.y + 1);
            context.stroke();

            context.strokeStyle = PALETTE.jadeInlay;
            context.lineWidth = 1.5;
            context.strokeRect(plat.x + 8, plat.y + 6, plat.width - 16, plat.height - 12);

            context.restore();
        }
    }

    function drawCounterweights(context) {
        for (const cw of scene.counterweights) {
            const drawX = cw.x - cw.width / 2 + cw.shakeX;
            const drawY = cw.y;

            context.save();

            if (cw.state === "IDLE" || cw.state === "CRACKING" || cw.state === "RISING") {
                context.strokeStyle = cw.state === "CRACKING" ? "#ff9e75" : "#8f7a56";
                context.lineWidth = 3;
                context.setLineDash([5, 3]);
                context.beginPath();
                context.moveTo(cw.x, 48);
                context.lineTo(cw.x + cw.shakeX, drawY);
                context.stroke();
                context.setLineDash([]);
            }

            if (cw.state === "CRACKING" || cw.state === "FALLING") {
                const warnAlpha = cw.state === "FALLING" ? 0.5 : 0.2 + cw.crackProgress * 0.35;
                context.fillStyle = `rgba(255, 110, 74, ${warnAlpha})`;
                context.beginPath();
                context.ellipse(cw.x, cw.landingY - 2, cw.width * 0.55, 4.5, 0, 0, Math.PI * 2);
                context.fill();
            }

            const blockGrad = context.createLinearGradient(drawX, drawY, drawX + cw.width, drawY + cw.height);
            blockGrad.addColorStop(0, "#5c706a");
            blockGrad.addColorStop(1, "#2a3834");
            context.fillStyle = blockGrad;
            context.strokeStyle = cw.state === "CRACKING" ? "#ff8b66" : PALETTE.goldDark;
            context.lineWidth = 2;
            context.beginPath();
            context.roundRect(drawX, drawY, cw.width, cw.height, 4);
            context.fill();
            context.stroke();

            context.strokeStyle = "rgba(229, 190, 99, 0.35)";
            context.lineWidth = 1.5;
            context.strokeRect(drawX + 6, drawY + 6, cw.width - 12, cw.height - 12);

            if (cw.crackProgress > 0) {
                const glowAlpha = 0.4 + 0.6 * cw.crackProgress;
                context.strokeStyle = `rgba(255, 130, 75, ${glowAlpha})`;
                context.lineWidth = 2;
                context.beginPath();
                context.moveTo(drawX + cw.width * 0.25, drawY + 2);
                context.lineTo(drawX + cw.width * 0.48, drawY + cw.height * 0.45);
                context.lineTo(drawX + cw.width * 0.72, drawY + cw.height * 0.78);
                context.moveTo(drawX + cw.width * 0.48, drawY + cw.height * 0.45);
                context.lineTo(drawX + cw.width * 0.22, drawY + cw.height * 0.76);
                context.stroke();
            }

            context.restore();
        }
    }

    function drawShadowHazard(context) {
        context.save();

        const trail = shadowHazard.trail;
        if (trail.length > 2) {
            context.strokeStyle = "rgba(145, 76, 210, 0.24)";
            context.lineWidth = 6;
            context.lineCap = "round";
            context.lineJoin = "round";
            context.beginPath();
            for (let i = 0; i < trail.length; i += 2) {
                const pt = trail[i];
                if (i === 0) {
                    context.moveTo(pt.x, pt.y - 18);
                } else {
                    context.lineTo(pt.x, pt.y - 18);
                }
            }
            context.stroke();
        }

        if (!shadowHazard.active) {
            const remaining = Math.max(0, HAZARD_CONFIG.shadowDelaySeconds - gameState.elapsedTime);
            const progress = 1 - remaining / HAZARD_CONFIG.shadowDelaySeconds;
            const pulse = 0.45 + 0.35 * Math.sin(gameState.pulsePhase * 4);

            // Outer converging emergence ring
            context.strokeStyle = `rgba(165, 90, 245, ${0.25 + progress * 0.55})`;
            context.lineWidth = 2;
            context.beginPath();
            context.arc(shadowHazard.x, shadowHazard.y - 22, 42 - progress * 20, 0, Math.PI * 2);
            context.stroke();

            context.strokeStyle = `rgba(190, 110, 255, ${pulse})`;
            context.lineWidth = 2;
            context.setLineDash([4, 4]);
            context.beginPath();
            context.arc(shadowHazard.x, shadowHazard.y - 22, 22, 0, Math.PI * 2);
            context.stroke();
            context.setLineDash([]);

            context.fillStyle = "#e0b3ff";
            context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
            context.textAlign = "center";
            context.fillText(`Shadow ${remaining.toFixed(1)}s`, shadowHazard.x, shadowHazard.y - 50);
            context.restore();
            return;
        }

        const hover = Math.sin(gameState.pulsePhase * 4) * 2;
        context.translate(shadowHazard.x, shadowHazard.y + hover);

        const aura = context.createRadialGradient(0, -22, 4, 0, -22, 34);
        aura.addColorStop(0, "rgba(156, 72, 224, 0.65)");
        aura.addColorStop(0.6, "rgba(62, 16, 98, 0.35)");
        aura.addColorStop(1, "rgba(25, 6, 40, 0)");
        context.fillStyle = aura;
        context.beginPath();
        context.arc(0, -22, 34, 0, Math.PI * 2);
        context.fill();

        context.scale(shadowHazard.facing, 1);

        context.fillStyle = "rgba(18, 8, 28, 0.9)";
        context.strokeStyle = "rgba(202, 130, 255, 0.7)";
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(-11, -28);
        context.lineTo(11, -28);
        context.lineTo(14, -4);
        context.lineTo(-14, -4);
        context.closePath();
        context.fill();
        context.stroke();

        context.beginPath();
        context.arc(0, -34, 8.5, 0, Math.PI * 2);
        context.fill();
        context.stroke();

        context.fillStyle = "#ff7be5";
        context.beginPath();
        context.arc(3.5, -34, 2, 0, Math.PI * 2);
        context.fill();

        context.restore();
    }

    function drawSolarReceivers(context) {
        for (const rec of scene.receivers) {
            const pulse = 0.5 + 0.5 * Math.sin(gameState.pulsePhase * 2 + rec.x * 0.02);
            context.save();
            context.translate(rec.x, rec.y);

            if (rec.isActive && rec.activationAnim > 0 && rec.activationAnim < 1) {
                const pillarAlpha = (1 - rec.activationAnim) * 0.45;
                const pillarGrad = context.createLinearGradient(0, 10, 0, -220);
                pillarGrad.addColorStop(0, `rgba(148, 255, 224, ${pillarAlpha})`);
                pillarGrad.addColorStop(1, "rgba(148, 255, 224, 0)");
                context.fillStyle = pillarGrad;
                context.fillRect(-16, -220, 32, 230);

                for (const mult of [68, 104]) {
                    const waveRadius = rec.radius + rec.activationAnim * mult;
                    const waveAlpha = (1 - rec.activationAnim) * 0.82;
                    context.strokeStyle = `rgba(148, 255, 224, ${waveAlpha})`;
                    context.lineWidth = 3.2 * (1 - rec.activationAnim) + 0.8;
                    context.beginPath();
                    context.arc(0, -4, waveRadius, 0, Math.PI * 2);
                    context.stroke();
                }
            }

            context.fillStyle = PALETTE.bronzeDark;
            context.beginPath();
            context.moveTo(-22, 34);
            context.lineTo(-15, 16);
            context.lineTo(15, 16);
            context.lineTo(22, 34);
            context.closePath();
            context.fill();

            context.fillStyle = PALETTE.goldMid;
            context.fillRect(-17, 13, 34, 5);

            const auraRadius = rec.radius + (rec.isActive ? 36 : rec.isLit ? 24 : 14) + pulse * 5;
            const aura = context.createRadialGradient(0, -4, 4, 0, -4, auraRadius);
            const greenAlpha = rec.isActive ? 0.94 : rec.isLit ? 0.74 : 0.34 + rec.charge * 0.4;
            aura.addColorStop(0, `rgba(92, 226, 176, ${greenAlpha})`);
            aura.addColorStop(0.55, rec.isLit || rec.isActive ? "rgba(255, 232, 135, 0.52)" : "rgba(255, 220, 120, 0.14)");
            aura.addColorStop(1, "rgba(92, 226, 176, 0)");
            context.fillStyle = aura;
            context.beginPath();
            context.arc(0, -4, auraRadius, 0, Math.PI * 2);
            context.fill();

            if (rec.isActive) {
                context.save();
                context.translate(0, -4);
                context.rotate(-gameState.pulsePhase * 0.85);
                context.strokeStyle = "rgba(184, 255, 234, 0.75)";
                context.lineWidth = 1.6;
                context.setLineDash([6, 6]);
                context.beginPath();
                context.arc(0, 0, rec.radius + 11, 0, Math.PI * 2);
                context.stroke();
                context.setLineDash([]);
                context.restore();
            }

            context.strokeStyle = rec.isActive ? "#ffffff" : PALETTE.goldBright;
            context.lineWidth = rec.isActive ? 3.5 : 3;
            context.beginPath();
            context.arc(0, -4, rec.radius, 0, Math.PI * 2);
            context.stroke();

            for (let i = 0; i < 4; i++) {
                const spin = rec.isActive ? gameState.pulsePhase * 0.9 : rec.isLit ? gameState.pulsePhase * 0.45 : 0;
                const a = (i * Math.PI) / 2 + spin;
                context.save();
                context.translate(0, -4);
                context.rotate(a);
                context.fillStyle = rec.isActive ? "#fff6bd" : PALETTE.goldMid;
                context.beginPath();
                context.moveTo(-3, -rec.radius + 1);
                context.lineTo(0, -rec.radius - 7);
                context.lineTo(3, -rec.radius + 1);
                context.closePath();
                context.fill();
                context.restore();
            }

            const coreGrad = context.createRadialGradient(-3, -7, 2, 0, -4, rec.radius - 5);
            if (rec.isActive) {
                coreGrad.addColorStop(0, "#ffffff");
                coreGrad.addColorStop(0.45, "#94ffe0");
                coreGrad.addColorStop(1, "#25b884");
            } else {
                coreGrad.addColorStop(0, "#b8ffea");
                coreGrad.addColorStop(0.55, "#32c490");
                coreGrad.addColorStop(1, "#125742");
            }
            context.fillStyle = coreGrad;
            context.beginPath();
            context.arc(0, -4, rec.radius - 5, 0, Math.PI * 2);
            context.fill();

            if (rec.charge > 0) {
                context.strokeStyle = rec.isActive ? "#94ffe0" : "#fff1a8";
                context.lineWidth = 3.2;
                context.beginPath();
                context.arc(0, -4, rec.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rec.charge);
                context.stroke();
            }

            context.fillStyle = rec.isActive ? "#94ffe0" : PALETTE.goldBright;
            context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
            context.textAlign = "center";
            const statusSuffix = rec.isActive
                ? "ON"
                : rec.isLit
                    ? `${Math.round(rec.charge * 100)}%`
                    : `${rec.title} (${rec.requiredBounces}x)`;
            context.fillText(`${rec.label} • ${statusSuffix}`, 0, 44);

            if (rec.isPlayerTouching) {
                context.strokeStyle = "rgba(92, 226, 176, 0.9)";
                context.lineWidth = 2;
                context.setLineDash([5, 4]);
                context.beginPath();
                context.arc(0, -2, rec.radius + 12, 0, Math.PI * 2);
                context.stroke();
                context.setLineDash([]);
            }

            context.restore();
        }
    }

    function traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, xShift) {
        const k = 1 / (4 * focalLength);
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
            const y = -aperture + (2 * aperture * i) / steps;
            const x = k * y * y - vertexOffset + xShift;
            if (i === 0) {
                context.moveTo(x, y);
            } else {
                context.lineTo(x, y);
            }
        }
    }

    function drawParabolicMirrors(context) {
        for (const mirror of scene.mirrors) {
            const renderAngle = mirror.visualAngle !== undefined ? mirror.visualAngle : mirror.angle;
            context.save();
            context.translate(mirror.x, mirror.y);

            context.fillStyle = PALETTE.bronzeDark;
            context.beginPath();
            context.moveTo(-18, 30);
            context.lineTo(-10, 14);
            context.lineTo(10, 14);
            context.lineTo(18, 30);
            context.closePath();
            context.fill();

            context.fillStyle = PALETTE.goldMid;
            context.fillRect(-13, 26, 26, 4);

            context.save();
            context.rotate(renderAngle);
            context.strokeStyle = mirror.rotationDir !== 0
                ? "rgba(255, 240, 160, 0.85)"
                : mirror.isPlayerTouching
                    ? "rgba(255, 230, 148, 0.55)"
                    : "rgba(229, 190, 99, 0.2)";
            context.lineWidth = mirror.rotationDir !== 0 ? 2 : 1.5;
            context.setLineDash([4, 6]);
            context.beginPath();
            context.arc(0, 0, mirror.aperture + 4, 0, Math.PI * 2);
            context.stroke();
            context.setLineDash([]);
            context.restore();

            if (mirror.rotationDir !== 0) {
                context.strokeStyle = "rgba(92, 226, 176, 0.85)";
                context.lineWidth = 2.5;
                context.beginPath();
                context.arc(
                    0,
                    0,
                    mirror.aperture + 12,
                    renderAngle - 0.45 * mirror.rotationDir,
                    renderAngle + 0.45 * mirror.rotationDir,
                    mirror.rotationDir < 0
                );
                context.stroke();
            }

            context.strokeStyle = PALETTE.goldDark;
            context.lineWidth = 4;
            context.beginPath();
            context.moveTo(0, 16);
            context.lineTo(0, 0);
            context.stroke();

            context.rotate(renderAngle);

            const { aperture, focalLength, vertexOffset } = mirror;

            context.strokeStyle = PALETTE.bronzeDark;
            context.lineWidth = 8;
            context.lineCap = "round";
            context.lineJoin = "round";
            context.beginPath();
            traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -3);
            context.stroke();

            context.strokeStyle = mirror.isLit ? PALETTE.goldBright : PALETTE.goldMid;
            context.lineWidth = 5;
            context.beginPath();
            traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -1.2);
            context.stroke();

            const specGrad = context.createLinearGradient(0, -aperture, 0, aperture);
            specGrad.addColorStop(0, "#9be8d8");
            specGrad.addColorStop(0.5, "#ffffff");
            specGrad.addColorStop(1, "#79d8c4");
            context.strokeStyle = specGrad;
            context.lineWidth = mirror.isLit ? 3.4 : 2.8;
            context.beginPath();
            traceParabolicCurvePath(context, aperture - 1, focalLength, vertexOffset, 0.4);
            context.stroke();

            context.strokeStyle = PALETTE.goldBright;
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(-vertexOffset + 1, 0);
            context.lineTo(14, 0);
            context.stroke();

            if (mirror.isLit) {
                const focalFlare = context.createRadialGradient(15, 0, 1, 15, 0, 16);
                focalFlare.addColorStop(0, "rgba(255, 253, 224, 0.95)");
                focalFlare.addColorStop(0.5, "rgba(255, 226, 130, 0.45)");
                focalFlare.addColorStop(1, "rgba(255, 226, 130, 0)");
                context.fillStyle = focalFlare;
                context.beginPath();
                context.arc(15, 0, 16, 0, Math.PI * 2);
                context.fill();
            }

            context.fillStyle = mirror.isLit ? "#fff6bd" : PALETTE.jadeLight;
            context.beginPath();
            context.arc(15, 0, 3.5, 0, Math.PI * 2);
            context.fill();

            context.fillStyle = PALETTE.goldBright;
            context.beginPath();
            context.arc(-vertexOffset, 0, 4, 0, Math.PI * 2);
            context.fill();

            context.restore();

            context.save();
            context.translate(mirror.x, mirror.y);
            context.fillStyle = mirror.isPlayerTouching ? "#fff6bd" : PALETTE.goldBright;
            context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
            context.textAlign = "center";
            const deg = Math.round((mirror.angle * 180) / Math.PI);
            context.fillText(`${mirror.label} ${deg}°`, 0, 41);

            if (mirror.isPlayerTouching) {
                context.strokeStyle = "rgba(255, 230, 148, 0.9)";
                context.lineWidth = 2;
                context.setLineDash([5, 4]);
                context.beginPath();
                context.arc(0, 0, mirror.aperture + 9, 0, Math.PI * 2);
                context.stroke();
                context.setLineDash([]);
            }
            context.restore();
        }
    }

    function drawLightRays(context) {
        context.save();
        context.lineCap = "round";

        for (const seg of focusSubRaySegments) {
            context.strokeStyle = "rgba(255, 224, 128, 0.2)";
            context.lineWidth = 1.6;
            context.beginPath();
            context.moveTo(seg.x1, seg.y1);
            context.lineTo(seg.x2, seg.y2);
            context.stroke();
        }

        const beamPulse = 0.88 + 0.16 * Math.sin(gameState.pulsePhase * 3.5);
        for (const seg of lightRaySegments) {
            context.strokeStyle = `rgba(255, 214, 96, ${0.24 * beamPulse})`;
            context.lineWidth = 12 + Math.sin(gameState.pulsePhase * 3) * 1.5;
            context.beginPath();
            context.moveTo(seg.x1, seg.y1);
            context.lineTo(seg.x2, seg.y2);
            context.stroke();

            context.strokeStyle = "rgba(255, 234, 142, 0.8)";
            context.lineWidth = 4.5;
            context.beginPath();
            context.moveTo(seg.x1, seg.y1);
            context.lineTo(seg.x2, seg.y2);
            context.stroke();

            context.strokeStyle = "#fffde8";
            context.lineWidth = 1.8;
            context.beginPath();
            context.moveTo(seg.x1, seg.y1);
            context.lineTo(seg.x2, seg.y2);
            context.stroke();

            const segLen = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
            if (segLen > 12) {
                const ux = (seg.x2 - seg.x1) / segLen;
                const uy = (seg.y2 - seg.y1) / segLen;
                const spacing = 48;
                const travelOffset = (gameState.pulsePhase * 76) % spacing;

                context.fillStyle = "rgba(255, 255, 240, 0.92)";
                for (let d = travelOffset; d < segLen - 6; d += spacing) {
                    context.beginPath();
                    context.arc(seg.x1 + ux * d, seg.y1 + uy * d, 2.3, 0, Math.PI * 2);
                    context.fill();
                }
            }
        }

        for (const pt of rayImpactPoints) {
            const flareRadius = pt.kind === "receiver" ? 18 : pt.kind === "reflect" ? 13 : pt.kind === "wrong" ? 14 : 8;
            const flare = context.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, flareRadius);
            if (pt.kind === "receiver") {
                flare.addColorStop(0, "#ffffff");
                flare.addColorStop(0.4, "rgba(148, 255, 224, 0.9)");
                flare.addColorStop(1, "rgba(92, 226, 176, 0)");
            } else if (pt.kind === "wrong") {
                flare.addColorStop(0, "#fff2cf");
                flare.addColorStop(0.45, "rgba(255, 152, 72, 0.85)");
                flare.addColorStop(1, "rgba(255, 120, 50, 0)");
            } else if (pt.kind === "reflect") {
                flare.addColorStop(0, "#ffffff");
                flare.addColorStop(0.4, "rgba(255, 232, 140, 0.85)");
                flare.addColorStop(1, "rgba(255, 214, 96, 0)");
            } else {
                flare.addColorStop(0, "rgba(255, 235, 170, 0.85)");
                flare.addColorStop(1, "rgba(255, 190, 80, 0)");
            }

            context.fillStyle = flare;
            context.beginPath();
            context.arc(pt.x, pt.y, flareRadius, 0, Math.PI * 2);
            context.fill();
        }

        context.restore();
    }

    function drawReceiverSparks(context) {
        context.save();
        for (const sp of receiverSparks) {
            const alpha = Math.max(0, sp.life / sp.maxLife);
            context.fillStyle = sp.isJade
                ? `rgba(148, 255, 224, ${alpha})`
                : `rgba(255, 234, 140, ${alpha})`;
            context.beginPath();
            context.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
            context.fill();
        }
        context.restore();
    }

    function drawStoneDust(context) {
        context.save();
        for (const puff of stoneDust) {
            const alpha = Math.max(0, puff.life / puff.maxLife) * 0.7;
            context.fillStyle = `rgba(195, 214, 206, ${alpha})`;
            context.beginPath();
            context.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
            context.fill();
        }
        context.restore();
    }

    function drawMirrorPrompts(context) {
        if (gameState.mode !== GAME_STATES.PLAYING || gameState.puzzleCompleted || !player.activeMirror) {
            return;
        }

        const mirror = player.activeMirror;
        const deg = Math.round((mirror.angle * 180) / Math.PI);
        const fineTag = inputState.fineAim ? " [FINE]" : "";
        const promptText = `Q ↺  ${mirror.label} (${deg}°)${fineTag}  ↻ E  •  X: Reset`;

        context.save();
        const boxW = inputState.fineAim ? 260 : 216;
        const boxH = 26;
        const boxX = Math.max(16, Math.min(CANVAS_WIDTH - boxW - 16, mirror.x - boxW / 2));
        const boxY = Math.max(58, mirror.y - mirror.aperture - 42);

        context.fillStyle = "rgba(7, 20, 16, 0.88)";
        context.strokeStyle = PALETTE.goldBright;
        context.lineWidth = 1.5;
        context.beginPath();
        context.roundRect(boxX, boxY, boxW, boxH, 8);
        context.fill();
        context.stroke();

        context.fillStyle = "#fff6bd";
        context.font = "600 12px 'Segoe UI', system-ui, sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(promptText, boxX + boxW / 2, boxY + boxH / 2);
        context.restore();
    }

    function drawReceiverFeedback(context) {
        if (gameState.mode !== GAME_STATES.PLAYING || gameState.puzzleCompleted) {
            return;
        }

        for (const rec of scene.receivers) {
            if (!rec.isWrongBeam || !rec.wrongReason) continue;

            context.save();
            context.font = "600 11px 'Segoe UI', system-ui, sans-serif";
            const textWidth = context.measureText(rec.wrongReason).width;
            const boxW = textWidth + 20;
            const boxH = 24;
            const boxX = Math.max(16, Math.min(CANVAS_WIDTH - boxW - 16, rec.x - boxW / 2));
            const boxY = Math.max(92, rec.y - rec.radius - 42);

            context.fillStyle = "rgba(32, 16, 10, 0.88)";
            context.strokeStyle = "rgba(255, 174, 92, 0.85)";
            context.lineWidth = 1.2;
            context.beginPath();
            context.roundRect(boxX, boxY, boxW, boxH, 8);
            context.fill();
            context.stroke();

            context.fillStyle = "#ffd8a8";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(rec.wrongReason, boxX + boxW / 2, boxY + boxH / 2);
            context.restore();
        }
    }

    function drawPlayerDust(context) {
        context.save();
        for (const puff of playerDust) {
            const alpha = Math.max(0, puff.life / puff.maxLife) * 0.55;
            context.fillStyle = `rgba(255, 230, 148, ${alpha})`;
            context.beginPath();
            context.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
            context.fill();
        }
        context.restore();
    }

    function drawPlayer(context) {
        const isIdle = player.isGrounded && Math.abs(player.vx) <= 25;
        const stride = player.isGrounded ? Math.sin(player.walkCycle) : 0.45 * Math.sign(player.vy || 1);
        const bob = !isIdle && player.isGrounded ? Math.abs(Math.cos(player.walkCycle)) * 2 : 0;
        const idleBreath = isIdle ? Math.sin(gameState.pulsePhase * 2) * 0.018 : 0;
        const scaleY = player.squashY + idleBreath;
        const scaleX = 2 - scaleY;
        const isBlinking = isIdle && (gameState.pulsePhase % 5.2) > 5.02;

        context.save();
        context.translate(player.x, player.y);

        if (player.isGrounded) {
            context.fillStyle = "rgba(5, 18, 14, 0.45)";
            context.beginPath();
            context.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
            context.fill();
        }

        context.scale(player.facing * scaleX, scaleY);
        context.translate(0, -bob);

        context.fillStyle = "#182924";
        context.beginPath();
        context.ellipse(-4 + stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
        context.ellipse(4 - stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
        context.fill();

        const robeGrad = context.createLinearGradient(0, -30, 0, -5);
        robeGrad.addColorStop(0, "#2ea880");
        robeGrad.addColorStop(1, "#165441");
        context.fillStyle = robeGrad;
        context.beginPath();
        context.moveTo(-10, -28);
        context.lineTo(10, -28);
        context.lineTo(13 - stride * 1.5, -5);
        context.lineTo(-13 - stride * 1.5, -5);
        context.closePath();
        context.fill();

        context.fillStyle = PALETTE.goldBright;
        context.fillRect(-10, -20, 20, 3.5);
        context.strokeStyle = PALETTE.goldMid;
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(-1, -28);
        context.lineTo(-1, -6);
        context.stroke();

        context.fillStyle = "#8cffd9";
        context.strokeStyle = PALETTE.goldBright;
        context.lineWidth = 1.2;
        context.fillRect(7, -21, 5, 7);
        context.strokeRect(7, -21, 5, 7);

        context.fillStyle = "#f4d1ae";
        context.beginPath();
        context.arc(0, -34, 8.5, 0, Math.PI * 2);
        context.fill();

        context.fillStyle = "#1a2024";
        context.beginPath();
        context.arc(-1, -36, 8.5, Math.PI * 0.9, Math.PI * 2.05);
        context.fill();

        context.fillStyle = "#1d5c48";
        context.fillRect(-7, -43, 14, 4.5);
        context.fillStyle = PALETTE.goldBright;
        context.beginPath();
        context.arc(0, -44.5, 2.5, 0, Math.PI * 2);
        context.fill();

        context.fillStyle = "#13221d";
        if (isBlinking) {
            context.fillRect(2.2, -34.2, 2.8, 1);
        } else {
            context.beginPath();
            context.arc(3.5, -34, 1.4, 0, Math.PI * 2);
            context.fill();
        }

        context.restore();
    }

    function drawHazardDangerVignette(context) {
        let danger = 0;

        if (scene.mechanics.hasShadowHazard && shadowHazard.active) {
            const dist = Math.hypot(player.x - shadowHazard.x, player.y - shadowHazard.y);
            if (dist < 120) {
                danger = Math.max(danger, (1 - dist / 120) * 0.45);
            }
        }

        if (scene.mechanics.hasCounterweights) {
            for (const cw of scene.counterweights) {
                if ((cw.state === "CRACKING" || cw.state === "FALLING") && Math.abs(player.x - cw.x) < 85 && player.y > cw.y) {
                    danger = Math.max(danger, cw.state === "FALLING" ? 0.5 : 0.28 * cw.crackProgress);
                }
            }
        }

        if (danger <= 0.02) return;

        context.save();
        const edgeGrad = context.createRadialGradient(
            CANVAS_WIDTH / 2,
            CANVAS_HEIGHT / 2,
            CANVAS_WIDTH * 0.28,
            CANVAS_WIDTH / 2,
            CANVAS_HEIGHT / 2,
            CANVAS_WIDTH * 0.58
        );
        edgeGrad.addColorStop(0, "rgba(255, 80, 60, 0)");
        edgeGrad.addColorStop(1, `rgba(215, 55, 70, ${danger.toFixed(3)})`);
        context.fillStyle = edgeGrad;
        context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        context.restore();
    }

    function drawForegroundFrameAndMotes(context) {
        context.save();
        for (const mote of scene.dustMotes) {
            const alpha = 0.35 + 0.35 * Math.sin(gameState.pulsePhase * 1.8 + mote.phase);
            context.fillStyle = `rgba(255, 232, 148, ${alpha})`;
            context.beginPath();
            context.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
            context.fill();
        }

        context.strokeStyle = "rgba(229, 190, 99, 0.22)";
        context.lineWidth = 2;
        context.strokeRect(10, 50, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 60);
        context.restore();
    }

    function drawLevelObjectiveBanner(context) {
        let stepText = "";
        let accentColor = "#e8f5ef";

        if (scene.levelNumber === 1) {
            const targetRec = scene.receivers[0];
            const mirror2Lit = scene.mirrors[1] && scene.mirrors[1].isLit;

            stepText = "Step 1: Walk & jump onto a jade platform to reach Mirror M1 or M2.";
            if (gameState.puzzleCompleted) {
                stepText = "Level 1 Complete — Solar Receiver Activated!";
                accentColor = "#94ffe0";
            } else if (targetRec && targetRec.isLit) {
                stepText = `Charging Solar Receiver R1 (${Math.round(targetRec.charge * 100)}%) — Hold steady!`;
                accentColor = "#94ffe0";
            } else if (player.activeMirror) {
                stepText = `Step 2: Hold Q / E to rotate ${player.activeMirror.label} (Shift = fine aim).`;
                accentColor = PALETTE.goldBright;
            } else if (mirror2Lit) {
                stepText = "Step 3: Great! Now adjust Mirror M2 to direct the beam onto Receiver R1.";
                accentColor = PALETTE.goldBright;
            } else if (gameState.hasRotatedMirror) {
                stepText = "Tip: Aim Mirror M1 across to Mirror M2, then bounce onto Receiver R1.";
            }
        } else {
            const activeCount = scene.receivers.filter((r) => r.isActive).length;
            const totalCount = scene.receivers.length;
            const litRec = scene.receivers.find((r) => r.isLit && !r.isActive);

            if (gameState.puzzleCompleted) {
                stepText = "Level 2 Complete — Both Solar Receivers Awakened!";
                accentColor = "#94ffe0";
            } else if (litRec) {
                stepText = `Charging ${litRec.label} (${Math.round(litRec.charge * 100)}%) — Keep moving to evade hazards!`;
                accentColor = "#94ffe0";
            } else if (player.activeMirror) {
                stepText = `Rotating ${player.activeMirror.label} (Q / E) — Watch for Stone Counterweights & Shadow!`;
                accentColor = PALETTE.goldBright;
            } else {
                stepText = `Level 2 (${activeCount}/${totalCount} Cores): Charge R1 (3x bounce) & R2 (2x bounce) — Evade Shadow & Stones!`;
            }
        }

        context.save();
        context.font = "600 12px 'Segoe UI', system-ui, sans-serif";
        if (bannerMeasureCache.text !== stepText) {
            bannerMeasureCache.text = stepText;
            bannerMeasureCache.boxW = Math.min(680, Math.max(430, context.measureText(stepText).width + 36));
        }
        const boxW = bannerMeasureCache.boxW;
        const boxH = 30;
        const boxX = (CANVAS_WIDTH - boxW) / 2;
        const boxY = 56;

        context.fillStyle = "rgba(7, 18, 15, 0.78)";
        context.strokeStyle = "rgba(92, 226, 176, 0.38)";
        context.lineWidth = 1.2;
        context.beginPath();
        context.roundRect(boxX, boxY, boxW, boxH, 15);
        context.fill();
        context.stroke();

        context.fillStyle = accentColor;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(stepText, CANVAS_WIDTH / 2, boxY + boxH / 2);
        context.restore();
    }

    function drawControlLegend(context) {
        context.save();
        const legend = "Move: WASD / Arrows  •  Jump: W / Up / Space  •  Rotate Mirror: Q / E (Shift: Fine)  •  Restart: R";
        const boxW = 640;
        const boxH = 22;
        const boxX = (CANVAS_WIDTH - boxW) / 2;
        const boxY = CANVAS_HEIGHT - 36;

        context.fillStyle = "rgba(7, 16, 14, 0.72)";
        context.strokeStyle = "rgba(229, 190, 99, 0.25)";
        context.lineWidth = 1;
        context.beginPath();
        context.roundRect(boxX, boxY, boxW, boxH, 11);
        context.fill();
        context.stroke();

        context.fillStyle = "#cde5dc";
        context.font = "11px 'Segoe UI', system-ui, sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(legend, CANVAS_WIDTH / 2, boxY + boxH / 2);
        context.restore();
    }

    function drawSuccessBanner(context) {
        context.save();
        const boxW = 460;
        const boxH = 54;
        const boxX = (CANVAS_WIDTH - boxW) / 2;
        const boxY = 128;

        context.fillStyle = "rgba(9, 32, 25, 0.92)";
        context.strokeStyle = "#94ffe0";
        context.lineWidth = 2;
        context.beginPath();
        context.roundRect(boxX, boxY, boxW, boxH, 12);
        context.fill();
        context.stroke();

        context.fillStyle = PALETTE.goldBright;
        context.font = "700 17px 'Segoe UI', system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText(`Level ${gameState.level} Complete!`, CANVAS_WIDTH / 2, boxY + 22);

        context.fillStyle = "#b8ffea";
        context.font = "12px 'Segoe UI', system-ui, sans-serif";
        const subtitle = scene.levelNumber === 2
            ? "All Solar Receivers Awakened!"
            : `${gameState.completedPath}  •  Solar Receiver Activated`;
        context.fillText(subtitle, CANVAS_WIDTH / 2, boxY + 41);
        context.restore();
    }

    // Boot the application once the DOM is ready
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
