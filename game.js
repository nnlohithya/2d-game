/* ==========================================================================
   Jade Tablet Catoptric — Game Script
   Phase 1: Core Setup & Game Loop
   Phase 2: Imperial Terrace Garden Environment & Catoptric Objects
   Phase 3: Player Character, Smooth Movement & Sprite Collision Detection
   Phase 4: Parabolic Reflector System & Sunlight Raytracing
   Phase 5: Solar Receivers, Activation, Glow FX & Puzzle Completion
   Phase 6: Complete Introductory Level (Level 1)
   Phase 7: Complete Advanced Level (Level 2 — Multi-Node, Shadow & Counterweights)
   Phase 8: Complete Game State System, Separate Level Configs & Transitions
   Phase 9: Professional Game UI, Audio System, Animations & Mobile Support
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
        parabolaVertexOffset: 6,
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
        bronzeDark: "#453322",
        mirrorSurface: "#d9fff5"
    });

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
    // Separate Level 1 and Level 2 configurations
    const LEVEL_CONFIGS = Object.freeze({
                1: {
                    levelNumber: 1,
                    title: "Imperial Sun Terrace",
                    mechanics: {
                        hasCounterweights: false,
                        hasShadowHazard: false
                    },
                    2: {
                        levelNumber: 2,
                        title: "Imperial Eclipse Court",
                        mechanics: {
                            hasCounterweights: true,
                            hasShadowHazard: true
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
                            playerStart: { x: 220, y: TERRACE_FLOOR_Y },
                            sun: { x: 112, y: 102, radius: 36 },
                            platforms: [
                                { id: "l2-left-low", x: 48, y: 422, width: 145, height: 22, pedestalHeight: 94 },
                                { id: "l2-left-high", x: 140, y: 236, width: 155, height: 22, pedestalHeight: 0, floating: true },
                                { id: "l2-mid-low", x: 315, y: 446, width: 175, height: 22, pedestalHeight: 70 },
                                { id: "l2-mid-high", x: 425, y: 312, width: 165, height: 22, pedestalHeight: 0, floating: true },
                                { id: "l2-right-high", x: 690, y: 218, width: 175, height: 22, pedestalHeight: 0, floating: true },
                                { id: "l2-right-low", x: 675, y: 396, width: 195, height: 22, pedestalHeight: 120 }
                            ],
                            mirrors: [
                                { id: "mirror-1", label: "M1", x: 120, y: 392, angle: -0.75, aperture: 30 },
                                { id: "mirror-2", label: "M2", x: 508, y: 282, angle: 2.86, aperture: 30 },
                                { id: "mirror-3", label: "M3", x: 218, y: 206, angle: 0.72, aperture: 30 },
                                { id: "mirror-4", label: "M4", x: 402, y: 416, angle: -0.68, aperture: 30 }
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
                                playerStart: { x: 220, y: TERRACE_FLOOR_Y },
                                sun: { x: 112, y: 102, radius: 36 },
                                platforms: [
                                    { id: "l2-left-low", x: 48, y: 422, width: 145, height: 22, pedestalHeight: 94 },
                                    { id: "l2-left-high", x: 140, y: 236, width: 155, height: 22, pedestalHeight: 0, floating: true },
                                    { id: "l2-mid-low", x: 315, y: 446, width: 175, height: 22, pedestalHeight: 70 },
                                    { id: "l2-mid-high", x: 425, y: 312, width: 165, height: 22, pedestalHeight: 0, floating: true },
                                    { id: "l2-right-high", x: 690, y: 218, width: 175, height: 22, pedestalHeight: 0, floating: true },
                                    { id: "l2-right-low", x: 675, y: 396, width: 195, height: 22, pedestalHeight: 120 }
                                ],
                                mirrors: [
                                    { id: "mirror-1", label: "M1", x: 120, y: 392, angle: -0.75, aperture: 30 },
                                    { id: "mirror-2", label: "M2", x: 508, y: 282, angle: 2.86, aperture: 30 },
                                    { id: "mirror-3", label: "M3", x: 218, y: 206, angle: 0.72, aperture: 30 },
                                    { id: "mirror-4", label: "M4", x: 402, y: 416, angle: -0.68, aperture: 30 }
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
                                        x: 775,
                                        y: 362,
                                        radius: 22,
                                        isTarget: true,
                                        requiredBounces: 2
                                    }
                                ],
                                counterweights: [
                                    { id: "cw-1", x: 274, homeY: 108, width: 42, height: 42, initialTimer: 1.6 },
                                    { id: "cw-2", x: 450, homeY: 96, width: 38, height: 38, initialTimer: 3.1 },
                                    { id: "cw-3", x: 618, homeY: 114, width: 42, height: 42, initialTimer: 2.3 }
                                ]
                {
                                    id: "receiver-2",
                                    label: "R2",
                                    title: "South Core",
                                    x: 775,
                                    y: 362,
                                    radius: 22,
                                    isTarget: true,
                                    requiredBounces: 2
                                }
                            ],
                            counterweights: [
                                { id: "cw-1", x: 274, homeY: 108, width: 42, height: 42, initialTimer: 1.6 },
                                { id: "cw-2", x: 450, homeY: 96, width: 38, height: 38, initialTimer: 3.1 },
                                { id: "cw-3", x: 618, homeY: 114, width: 42, height: 42, initialTimer: 2.3 }
                            ]
                        }
                    });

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
                        sfxGain.gain.value = 0.22;
                        musicGain.connect(ctxAudio.destination);
                        sfxGain.connect(ctxAudio.destination);
                    }
                });
            if(ctxAudio.state === "suspended") {
                ctxAudio.resume().catch(() => { });
}
            return ctxAudio;
        }

// --------------------------------------------------------------------------
// DOM References
// --------------------------------------------------------------------------
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
function unlock() {
    const ac = ensureContext();
    if (ac && musicEnabled && !musicTimerId) {
        startMusicLoop();
    }
}

const startScreen = document.getElementById("start-screen");
const pauseScreen = document.getElementById("pause-screen");
const winScreen = document.getElementById("win-screen");
const failScreen = document.getElementById("fail-screen");
const hud = document.getElementById("hud");
function playTone(freq, duration, type, volume, targetGain, delay = 0) {
    const ac = ensureContext();
    if (!ac || !targetGain) return;

    const startBtn = document.getElementById("start-btn");
    const startL2Btn = document.getElementById("start-l2-btn");
    const pauseBtn = document.getElementById("pause-btn");
    const resumeBtn = document.getElementById("resume-btn");
    const menuBtn = document.getElementById("menu-btn");
    const nextLevelBtn = document.getElementById("next-level-btn");
    const replayBtn = document.getElementById("replay-btn");
    const winMenuBtn = document.getElementById("win-menu-btn");
    const retryBtn = document.getElementById("retry-btn");
    const failMenuBtn = document.getElementById("fail-menu-btn");
    const startTime = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const env = ac.createGain();

    const hudLevelEl = document.getElementById("hud-level");
    const hudReceiversEl = document.getElementById("hud-receivers");
    const hudScoreEl = document.getElementById("hud-score");
    const hudPosEl = document.getElementById("hud-pos");
    const hudStateEl = document.getElementById("hud-state");
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    const winEyebrowEl = document.getElementById("win-eyebrow");
    const winHeadingEl = document.getElementById("win-heading");
    const winMessageEl = document.getElementById("win-message");
    const winPathEl = document.getElementById("win-path");
    const winTimeEl = document.getElementById("win-time");
    const winScoreEl = document.getElementById("win-score");
    const failReasonEl = document.getElementById("fail-reason");
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), startTime + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    // --------------------------------------------------------------------------
    // Game State & Scene Data
    // Complete Game State System
    // --------------------------------------------------------------------------
    const gameState = {
        mode: GAME_STATES.MENU,
        currentLevel: 1,
        level: 1,
        score: 0,
        elapsedTime: 0,
        pulsePhase: 0,
        osc.connect(env);
        env.connect(targetGain);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.03);
    }

    // Custom Phase 8 state variables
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
    mirrorAngles: { },
    sunlightDirection: {
        originX: 132,
            originY: 112,
                dirX: 0,
                    dirY: 1,
                        angleRad: Math.PI / 2,
                            segmentCount: 0
    },
    receiverStatus: { },
    shadowPosition: {
        enabled: false,
            active: false,
                x: 220,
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
    function startMusicLoop() {
        if (musicTimerId) return;
        musicTimerId = window.setInterval(() => {
            if (!musicEnabled || !ctxAudio || ctxAudio.state !== "running") return;
            const freq = PENTATONIC_FREQS[noteStep % PENTATONIC_FREQS.length];
            // Soft guqin-like harmonic note + gentle drone fifth
            playTone(freq, 1.35, "triangle", 0.35, musicGain);
            if (noteStep % 4 === 0) {
                playTone(freq * 0.5, 2.2, "sine", 0.22, musicGain);
            }
            noteStep++;
        }, 680);
    }

    puzzleCompleted: false,
        completionTimer: 0,
            completedPath: "Sun → M1 → M2 → R1",
                hasRotatedMirror: false,
                    failReason: "",
                        lastTimestamp: 0,
                            animationFrameId: null
};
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
        function toggleMusic() {
        setMusicEnabled(!musicEnabled);
playClick();
return musicEnabled;
        }

function isMusicEnabled() {
    return musicEnabled;
}

function playClick() {
    playTone(587.33, 0.09, "sine", 0.35, sfxGain);
}

function playJump() {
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
    toggleMusic,
    isMusicEnabled,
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
    }) ();

const player = createPlayerState(1);
const playerDust = [];
const receiverSparks = [];
const stoneDust = [];
const lightRaySegments = [];
const focusSubRaySegments = [];
const rayImpactPoints = [];
// --------------------------------------------------------------------------
// DOM References
// --------------------------------------------------------------------------
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const shadowHazard = {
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

    const selectL1Btn = document.getElementById("select-l1-btn");
    const selectL2Btn = document.getElementById("select-l2-btn");
    const levelsBackBtn = document.getElementById("levels-back-btn");
    const l1StatusBadge = document.getElementById("l1-status-badge");
    const l2StatusBadge = document.getElementById("l2-status-badge");

    const instructionsBackBtn = document.getElementById("instructions-back-btn");

    const hudMusicBtn = document.getElementById("hud-music-btn");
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
    const hudScoreEl = document.getElementById("hud-score");
    const hudPosEl = document.getElementById("hud-pos");
    const hudStateEl = document.getElementById("hud-state");

    const winEyebrowEl = document.getElementById("win-eyebrow");
    const winHeadingEl = document.getElementById("win-heading");
    const winMessageEl = document.getElementById("win-message");
    const winPathEl = document.getElementById("win-path");
    const winTimeEl = document.getElementById("win-time");
    const winScoreEl = document.getElementById("win-score");

    const failReasonEl = document.getElementById("fail-reason");
    const failLevelEl = document.getElementById("fail-level");
    const failTimeEl = document.getElementById("fail-time");
    const failScoreEl = document.getElementById("fail-score");

    // --------------------------------------------------------------------------
    // Complete Game State System
    // --------------------------------------------------------------------------
    const gameState = {
        mode: GAME_STATES.MENU,
        returnMode: GAME_STATES.MENU,
        currentLevel: 1,
        level: 1,
        score: 0,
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
            x: 220,
            y: TERRACE_FLOOR_Y,
            facing: 1,
            trail: []
        };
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

    let scene = createLevelScene(1);
    puzzleCompleted: false,
    completionTimer: 0,
    completedPath: "Sun → M1 → M2 → R1",
    hasRotatedMirror: false,
    failReason: "",
    lastTimestamp: 0,
    animationFrameId: null
};

function createPlayerState(levelNumber = 1) {
    const def = LEVEL_DEFINITIONS[levelNumber] || LEVEL_DEFINITIONS[1];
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
        x: 220,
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
    Object.assign(player, createPlayerState(levelNumber));
    playerDust.length = 0;
}

function resetShadowHazard(levelNumber) {
    const def = LEVEL_DEFINITIONS[levelNumber] || LEVEL_DEFINITIONS[1];
    const def = LEVEL_CONFIGS[levelNumber] || LEVEL_CONFIGS[1];
    shadowHazard.active = false;
    shadowHazard.x = def.playerStart.x;
    shadowHazard.y = def.playerStart.y;
    shadowHazard.facing = 1;
    shadowHazard.trail = [
        { time: 0, x: def.playerStart.x, y: def.playerStart.y, facing: 1 }
    ];
}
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
    const def = LEVEL_DEFINITIONS[levelNumber] || LEVEL_DEFINITIONS[1];
    const def = LEVEL_CONFIGS[levelNumber] || LEVEL_CONFIGS[1];
    const def = LEVEL_CONFIGS[levelNumber] || LEVEL_CONFIGS[1];

    const sun = { ...def.sun };
    const platforms = def.platforms.map((p) => ({ ...p }));
    const sun = { ...def.sun };
    const platforms = def.platforms.map((p) => ({ ...p }));

    const mirrors = def.mirrors.map((m) => ({
        ...m,
        defaultAngle: m.angle,
        focalLength: REFLECTOR_CONFIG.parabolaFocalLength,
        vertexOffset: REFLECTOR_CONFIG.parabolaVertexOffset,
        adjustable: true,
        isPlayerTouching: false,
        isLit: false
    }));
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
    let bestY = TERRACE_FLOOR_Y;
    const left = x - width / 2;
    const right = x + width / 2;

    for (const plat of platforms) {
        if (plat.y > homeY + 20 && right > plat.x + 4 && left < plat.x + plat.width - 4) {
            bestY = Math.min(bestY, plat.y);
        }
        for (const plat of platforms) {
            if (plat.y > homeY + 20 && right > plat.x + 4 && left < plat.x + plat.width - 4) {
                bestY = Math.min(bestY, plat.y);
            }
            return bestY;
        }
        return bestY;
    }

    // --------------------------------------------------------------------------
    // Initialization & Event Listeners
    // --------------------------------------------------------------------------
    function init() {
        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;
        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;

        startBtn.addEventListener("click", () => startLevel(1));
        startBtn.addEventListener("click", () => transitionToLevel(1));
        if (startL2Btn) {
            startL2Btn.addEventListener("click", () => startLevel(2));
            startL2Btn.addEventListener("click", () => transitionToLevel(2));
        }
        pauseBtn.addEventListener("click", togglePause);
        resumeBtn.addEventListener("click", resumeGame);
        menuBtn.addEventListener("click", returnToMenu);
        if (nextLevelBtn) {
            nextLevelBtn.addEventListener("click", () => startLevel(2));
            nextLevelBtn.addEventListener("click", () => transitionToLevel(2));
        }
        if (replayBtn) {
            replayBtn.addEventListener("click", () => startLevel(gameState.level));
            replayBtn.addEventListener("click", () => transitionToLevel(gameState.currentLevel));
        }
        if (winMenuBtn) {
            winMenuBtn.addEventListener("click", returnToMenu);
        }
        if (retryBtn) {
            retryBtn.addEventListener("click", () => startLevel(gameState.level));
            retryBtn.addEventListener("click", () => transitionToLevel(gameState.currentLevel));
        }
        if (failMenuBtn) {
            failMenuBtn.addEventListener("click", returnToMenu);
        }
        // Main Menu
        startBtn.addEventListener("click", () => {
            audioEngine.unlock();
            audioEngine.playClick();
            transitionToLevel(1);
        });
        openLevelsBtn.addEventListener("click", () => {
            audioEngine.unlock();
            audioEngine.playClick();
            openLevelSelect(GAME_STATES.MENU);
        });
        openInstructionsBtn.addEventListener("click", () => {
            audioEngine.unlock();
            audioEngine.playClick();
            openInstructions(GAME_STATES.MENU);
        });
        menuMusicBtn.addEventListener("click", handleMusicToggle);

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", clearInputs);
        // Level Select
        selectL1Btn.addEventListener("click", () => {
            audioEngine.unlock();
            audioEngine.playClick();
            transitionToLevel(1);
        });
        selectL2Btn.addEventListener("click", () => {
            audioEngine.unlock();
            audioEngine.playClick();
            transitionToLevel(2);
        });
        levelsBackBtn.addEventListener("click", () => {
            audioEngine.playClick();
            setGameState(gameState.returnMode || GAME_STATES.MENU);
        });

        traceSolarRays();
        syncGameStateSnapshot();
        syncUI();
        startLoop();
        // Instructions
        instructionsBackBtn.addEventListener("click", () => {
            audioEngine.playClick();
            setGameState(gameState.returnMode || GAME_STATES.MENU);
        });

        // HUD
        hudMusicBtn.addEventListener("click", handleMusicToggle);
        hudRestartBtn.addEventListener("click", () => {
            audioEngine.playClick();
            transitionToLevel(gameState.currentLevel);
        });
        pauseBtn.addEventListener("click", () => {
            audioEngine.playClick();
            togglePause();
        });

        // Pause Screen
        resumeBtn.addEventListener("click", () => {
            audioEngine.playClick();
            resumeGame();
        });
        pauseRestartBtn.addEventListener("click", () => {
            audioEngine.playClick();
            transitionToLevel(gameState.currentLevel);
        });
        pauseLevelsBtn.addEventListener("click", () => {
            audioEngine.playClick();
            openLevelSelect(GAME_STATES.PAUSED);
        });
        pauseInstructionsBtn.addEventListener("click", () => {
            audioEngine.playClick();
            openInstructions(GAME_STATES.PAUSED);
        });
        menuBtn.addEventListener("click", () => {
            audioEngine.playClick();
            returnToMenu();
        });

        // Level Complete Screen
        nextLevelBtn.addEventListener("click", () => {
            audioEngine.playClick();
            transitionToLevel(2);
        });
        replayBtn.addEventListener("click", () => {
            audioEngine.playClick();
            transitionToLevel(gameState.currentLevel);
        });
        winLevelsBtn.addEventListener("click", () => {
            audioEngine.playClick();
            openLevelSelect(GAME_STATES.MENU);
        });
        winMenuBtn.addEventListener("click", () => {
            audioEngine.playClick();
            returnToMenu();
        });

        // Game Over Screen
        retryBtn.addEventListener("click", () => {
            audioEngine.playClick();
            transitionToLevel(gameState.currentLevel);
        });
        failLevelsBtn.addEventListener("click", () => {
            audioEngine.playClick();
            openLevelSelect(GAME_STATES.MENU);
        });
        failMenuBtn.addEventListener("click", () => {
            audioEngine.playClick();
            returnToMenu();
        });

        bindTouchControls();

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", clearInputs);
        window.addEventListener("resize", syncUI);

        traceSolarRays();
        syncGameStateSnapshot();
        syncMusicButtons();
        syncUI();
        startLoop();
    }

    function bindTouchControls() {
        if (!mobileControls) return;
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
        });
    }

    function handleMusicToggle() {
        audioEngine.unlock();
        audioEngine.toggleMusic();
        syncMusicButtons();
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

    function openLevelSelect(returnMode) {
        gameState.returnMode = returnMode;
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
        const key = event.key;
        audioEngine.unlock();
        const key = event.key;

        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) {
            event.preventDefault();
        }
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) {
            event.preventDefault();
        }

        if (key === "Enter") {
            if (gameState.mode === GAME_STATES.MENU) {
                startLevel(1);
                transitionToLevel(1);
                return;
            }
            if (gameState.mode === GAME_STATES.COMPLETED) {
                startLevel(gameState.level === 1 ? 2 : 1);
                transitionToLevel(gameState.currentLevel === 1 ? 2 : 1);
                return;
            }
            if (gameState.mode === GAME_STATES.FAILED) {
                startLevel(gameState.level);
                transitionToLevel(gameState.currentLevel);
                return;
            }
            if (key === "Enter") {
                if (gameState.mode === GAME_STATES.MENU) {
                    transitionToLevel(1);
                    return;
                }

                if ((key === "r" || key === "R") && (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.FAILED)) {
                    startLevel(gameState.level);
                    if (gameState.mode === GAME_STATES.COMPLETED) {
                        transitionToLevel(gameState.currentLevel === 1 ? 2 : 1);
                        return;
                    }
                    if (gameState.mode === GAME_STATES.FAILED) {
                        transitionToLevel(gameState.currentLevel);
                        return;
                    }
                }

                if (key === "p" || key === "P" || key === "Escape") {
                    if (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.PAUSED) {
                        togglePause();
                    }
                    if ((key === "r" || key === "R") && (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.FAILED)) {
                        transitionToLevel(gameState.currentLevel);
                        return;
                    }

                    if (key === "p" || key === "P" || key === "Escape") {
                        if (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.PAUSED) {
                            togglePause();
                            return;
                        }

                        if (key === "Shift") {
                            inputState.fineAim = true;
                            if (gameState.mode === GAME_STATES.LEVEL_SELECT || gameState.mode === GAME_STATES.INSTRUCTIONS) {
                                setGameState(gameState.returnMode || GAME_STATES.MENU);
                                return;
                            }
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
                            const key = event.key;

                            if (key === "Shift") {
                                inputState.fineAim = false;
                                return;
                            }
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
                            gameState.mode = nextMode;
                            syncUI();
                        }

                        function transitionToLevel(levelNumber) {
                            const targetLevel = LEVEL_CONFIGS[levelNumber] ? levelNumber : 1;
                            const preserveScore = targetLevel > 1 && gameState.mode === GAME_STATES.COMPLETED;
                            gameState.level = targetLevel;
                            gameState.currentLevel = targetLevel;
                            if (!preserveScore) {
                                gameState.score = 0;
                            }
                            gameState.elapsedTime = 0;
                            gameState.puzzleCompleted = false;
                            gameState.gameCompletion.levelCompleted = false;
                            gameState.gameCompletion.completionTime = 0;
                            gameState.completionTimer = 0;
                            gameState.completedPath = "";
                            gameState.hasRotatedMirror = false;
                            gameState.failReason = "";
                            gameState.collisions.shadowCollision = false;
                            gameState.collisions.stoneCollision = false;

                            function startLevel(levelNumber) {
                                const targetLevel = LEVEL_DEFINITIONS[levelNumber] ? levelNumber : 1;
                                function transitionToLevel(levelNumber) {
                                    const targetLevel = LEVEL_CONFIGS[levelNumber] ? levelNumber : 1;
                                    const preserveScore = targetLevel > 1 && gameState.mode === GAME_STATES.COMPLETED;
                                    gameState.level = targetLevel;
                                    gameState.currentLevel = targetLevel;
                                    if (!preserveScore) {
                                        gameState.score = 0;
                                        gameState.gameCompletion.completedLevels = { 1: false, 2: false };
                                        gameState.gameCompletion.allLevelsCompleted = false;
                                    }
                                    gameState.elapsedTime = 0;
                                    gameState.puzzleCompleted = false;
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
                                    resetPlayer(targetLevel);
                                    resetShadowHazard(targetLevel);
                                    receiverSparks.length = 0;
                                    stoneDust.length = 0;

                                    clearInputs();
                                    scene = createLevelScene(targetLevel);
                                    resetPlayer(targetLevel);
                                    resetShadowHazard(targetLevel);
                                    receiverSparks.length = 0;
                                    stoneDust.length = 0;
                                    traceSolarRays();
                                    syncGameStateSnapshot();
                                    setGameState(GAME_STATES.PLAYING);
                                }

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

                            function syncGameStateSnapshot() {
                                gameState.currentLevel = gameState.level;
                                function togglePause() {
                                    if (gameState.mode === GAME_STATES.PLAYING) {
                                        clearInputs();
                                        setGameState(GAME_STATES.PAUSED);
                                    } else if (gameState.mode === GAME_STATES.PAUSED) {
                                        clearInputs();
                                        setGameState(GAME_STATES.PLAYING);
                                    }
                                }

                                // Player position & movement state
                                gameState.playerPosition.x = player.x;
                                gameState.playerPosition.y = player.y;
                                gameState.playerPosition.prevX = player.prevX;
                                gameState.playerPosition.prevY = player.prevY;
                                function resumeGame() {
                                    if (gameState.mode === GAME_STATES.PAUSED) {
                                        clearInputs();
                                        setGameState(GAME_STATES.PLAYING);
                                    }
                                }

                                const moveDirection = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
                                gameState.playerMovement.vx = player.vx;
                                gameState.playerMovement.vy = player.vy;
                                gameState.playerMovement.facing = player.facing;
                                gameState.playerMovement.isGrounded = player.isGrounded;
                                gameState.playerMovement.moveDirection = moveDirection;
                                gameState.playerMovement.isMoving = Math.abs(player.vx) > 5 || Math.abs(player.vy) > 5;
                                gameState.playerMovement.standingPlatformId = player.standingPlatformId;
                                function returnToMenu() {
                                    clearInputs();
                                    scene = createLevelScene(1);
                                    resetPlayer(1);
                                    resetShadowHazard(1);
                                    traceSolarRays();
                                    syncGameStateSnapshot();
                                    setGameState(GAME_STATES.MENU);
                                }

                                // Mirror angles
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
                                function isTouchOrCompactViewport() {
                                    return (
                                        window.innerWidth <= 860 ||
                                        "ontouchstart" in window ||
                                        (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
                                    );
                                }

                                // Sunlight direction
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
                                function syncGameStateSnapshot() {
                                    gameState.currentLevel = gameState.level;

                                    // Receiver status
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
                                    gameState.playerPosition.x = player.x;
                                    gameState.playerPosition.y = player.y;
                                    gameState.playerPosition.prevX = player.prevX;
                                    gameState.playerPosition.prevY = player.prevY;

                                    // Shadow position
                                    gameState.shadowPosition.enabled = scene.mechanics.hasShadowHazard;
                                    gameState.shadowPosition.active = shadowHazard.active;
                                    gameState.shadowPosition.x = shadowHazard.x;
                                    gameState.shadowPosition.y = shadowHazard.y;
                                    gameState.shadowPosition.facing = shadowHazard.facing;
                                    gameState.shadowPosition.trailLength = shadowHazard.trail.length;
                                    const moveDirection = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
                                    gameState.playerMovement.vx = player.vx;
                                    gameState.playerMovement.vy = player.vy;
                                    gameState.playerMovement.facing = player.facing;
                                    gameState.playerMovement.isGrounded = player.isGrounded;
                                    gameState.playerMovement.moveDirection = moveDirection;
                                    gameState.playerMovement.isMoving = Math.abs(player.vx) > 5 || Math.abs(player.vy) > 5;
                                    gameState.playerMovement.standingPlatformId = player.standingPlatformId;

                                    // Stone obstacle status
                                    gameState.stoneObstacleStatus.enabled = scene.mechanics.hasCounterweights;
                                    gameState.stoneObstacleStatus.obstacles = scene.counterweights.map((cw) => ({
                                        id: cw.id,
                                        state: cw.state,
                                        x: cw.x,
                                        y: cw.y,
                                        landingY: cw.landingY,
                                        crackProgress: cw.crackProgress
                                    }));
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

                                    // Sprite collision snapshot
                                    gameState.collisions.spriteHits = player.collidingObjects.slice();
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

                                    // Game completion status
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

                                function failLevel(reason) {
                                    if (gameState.puzzleCompleted || gameState.mode !== GAME_STATES.PLAYING) {
                                        return;
                                    }
                                    gameState.failReason = reason;
                                    clearInputs();
                                    setGameState(GAME_STATES.FAILED);
                                }
                                gameState.shadowPosition.enabled = scene.mechanics.hasShadowHazard;
                                gameState.shadowPosition.active = shadowHazard.active;
                                gameState.shadowPosition.x = shadowHazard.x;
                                gameState.shadowPosition.y = shadowHazard.y;
                                gameState.shadowPosition.facing = shadowHazard.facing;
                                gameState.shadowPosition.trailLength = shadowHazard.trail.length;

                                function togglePause() {
                                    if (gameState.mode === GAME_STATES.PLAYING) {
                                        clearInputs();
                                        setGameState(GAME_STATES.PAUSED);
                                    } else if (gameState.mode === GAME_STATES.PAUSED) {
                                        clearInputs();
                                        setGameState(GAME_STATES.PLAYING);
                                    }
                                }
                                gameState.stoneObstacleStatus.enabled = scene.mechanics.hasCounterweights;
                                gameState.stoneObstacleStatus.obstacles = scene.counterweights.map((cw) => ({
                                    id: cw.id,
                                    state: cw.state,
                                    x: cw.x,
                                    y: cw.y,
                                    landingY: cw.landingY,
                                    crackProgress: cw.crackProgress
                                }));

                                function resumeGame() {
                                    if (gameState.mode === GAME_STATES.PAUSED) {
                                        clearInputs();
                                        setGameState(GAME_STATES.PLAYING);
                                    }
                                }
                                gameState.collisions.spriteHits = player.collidingObjects.slice();

                                function returnToMenu() {
                                    clearInputs();
                                    scene = createLevelScene(1);
                                    resetPlayer(1);
                                    resetShadowHazard(1);
                                    traceSolarRays();
                                    syncGameStateSnapshot();
                                    setGameState(GAME_STATES.MENU);
                                }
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
                                const isMenu = gameState.mode === GAME_STATES.MENU;
                                const isPaused = gameState.mode === GAME_STATES.PAUSED;
                                const isCompleted = gameState.mode === GAME_STATES.COMPLETED;
                                const isFailed = gameState.mode === GAME_STATES.FAILED;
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
                                    pauseScreen.classList.toggle("hidden", !isPaused);
                                    if (winScreen) {
                                        winScreen.classList.toggle("hidden", !isCompleted);
                                    }
                                    if (failScreen) {
                                        failScreen.classList.toggle("hidden", !isFailed);
                                    }
                                    hud.classList.toggle("hidden", isMenu);
                                    startScreen.classList.toggle("hidden", !isMenu);
                                    levelSelectScreen.classList.toggle("hidden", !isLevels);
                                    instructionsScreen.classList.toggle("hidden", !isInstructions);
                                    pauseScreen.classList.toggle("hidden", !isPaused);
                                    winScreen.classList.toggle("hidden", !isCompleted);
                                    failScreen.classList.toggle("hidden", !isFailed);

                                    if (isCompleted) {
                                        const isLevel2 = gameState.level === 2;
                                        if (winEyebrowEl) {
                                            winEyebrowEl.textContent = `Level ${gameState.level} Complete`;
                                        }
                                        if (winHeadingEl) {
                                            winHeadingEl.textContent = isLevel2
                                                ? "All Solar Receivers Activated!"
                                                : "Solar Receiver Activated!";
                                        }
                                        if (winMessageEl) {
                                            winMessageEl.textContent = isLevel2
                                                ? "You mastered the Eclipse Court, outmaneuvered the Shadow & Counterweights, and energized both Solar Receivers!"
                                                : "The sacred sunlight reflects cleanly through M1 → M2 and awakens the Solar Receiver!";
                                        }
                                        if (winPathEl) {
                                            winPathEl.textContent = gameState.completedPath || "Sun → M1 → M2 → R1";
                                        }
                                        if (winTimeEl) {
                                            winTimeEl.textContent = `${gameState.elapsedTime.toFixed(1)}s`;
                                        }
                                        if (winScoreEl) {
                                            winScoreEl.textContent = String(gameState.score);
                                        }
                                        if (nextLevelBtn) {
                                            nextLevelBtn.classList.toggle("hidden", isLevel2);
                                        }
                                    }
                                    const showHud = !isMenu && !(isLevels && gameState.returnMode === GAME_STATES.MENU) && !(isInstructions && gameState.returnMode === GAME_STATES.MENU);
                                    hud.classList.toggle("hidden", !showHud);

                                    if (isFailed && failReasonEl) {
                                        failReasonEl.textContent = gameState.failReason || "You were caught by a terrace hazard.";
                                    }
                                    if (mobileControls) {
                                        mobileControls.classList.toggle("hidden", !(isPlaying && isTouchOrCompactViewport()));
                                    }

                                    syncHudLiveStats();
                                    hudStateEl.textContent = gameState.mode;
                                }
                                if (isLevels) {
                                    const c1 = gameState.gameCompletion.completedLevels[1];
                                    const c2 = gameState.gameCompletion.completedLevels[2];
                                    l1StatusBadge.textContent = c1 ? "✓ Cleared" : "Introductory";
                                    l1StatusBadge.classList.toggle("cleared", c1);
                                    l2StatusBadge.textContent = c2 ? "✓ Cleared" : "Advanced";
                                    l2StatusBadge.classList.toggle("cleared", c2);
                                }

                                function syncHudLiveStats() {
                                    hudLevelEl.textContent = String(gameState.level);
                                    hudScoreEl.textContent = String(gameState.score);
                                    if (hudReceiversEl) {
                                        const targetReceivers = scene.receivers.filter((r) => r.isTarget);
                                        const activeCount = targetReceivers.filter((r) => r.isActive).length;
                                        hudReceiversEl.textContent = `${activeCount} / ${targetReceivers.length}`;
                                    }
                                    if (hudPosEl) {
                                        hudPosEl.textContent = `${Math.round(player.x)}, ${Math.round(player.y)}`;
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
                                    nextLevelBtn.classList.toggle("hidden", isLevel2);
                                }

                                // --------------------------------------------------------------------------
                                // Core Game Loop
                                // --------------------------------------------------------------------------
                                function startLoop() {
                                    gameState.lastTimestamp = performance.now();
                                    gameState.animationFrameId = requestAnimationFrame(gameLoop);
                                }
                                if (isFailed) {
                                    failReasonEl.textContent = gameState.failReason || "You were caught by a terrace hazard.";
                                    if (failLevelEl) failLevelEl.textContent = String(gameState.currentLevel);
                                    if (failTimeEl) failTimeEl.textContent = `${gameState.elapsedTime.toFixed(1)}s`;
                                    if (failScoreEl) failScoreEl.textContent = String(gameState.score);
                                }

                                function gameLoop(timestamp) {
                                    const rawDt = (timestamp - gameState.lastTimestamp) / 1000;
                                    const dt = Math.min(rawDt, 0.1);
                                    gameState.lastTimestamp = timestamp;
                                    syncHudLiveStats();
                                    hudStateEl.textContent = mode;
                                }

                                update(dt);
                                render(ctx);
                                function syncHudLiveStats() {
                                    hudLevelEl.textContent = String(gameState.level);
                                    hudScoreEl.textContent = String(gameState.score);
                                    if (hudReceiversEl) {
                                        const targetReceivers = scene.receivers.filter((r) => r.isTarget);
                                        const activeCount = targetReceivers.filter((r) => r.isActive).length;
                                        hudReceiversEl.textContent = `${activeCount} / ${targetReceivers.length}`;
                                    }
                                    if (hudPosEl) {
                                        hudPosEl.textContent = `${Math.round(player.x)}, ${Math.round(player.y)}`;
                                    }
                                }

                                gameState.animationFrameId = requestAnimationFrame(gameLoop);
                            }
                            // --------------------------------------------------------------------------
                            // Core Game Loop
                            // --------------------------------------------------------------------------
                            function startLoop() {
                                gameState.lastTimestamp = performance.now();
                                gameState.animationFrameId = requestAnimationFrame(gameLoop);
                            }

                            function update(dt) {
                                if (gameState.mode !== GAME_STATES.PAUSED) {
                                    gameState.pulsePhase += dt * 1.6;
                                    updateDustMotes(dt);
                                    updateReceiverSparks(dt);
                                    updateStoneDust(dt);
                                }
                                function gameLoop(timestamp) {
                                    const rawDt = (timestamp - gameState.lastTimestamp) / 1000;
                                    const dt = Math.min(rawDt, 0.1);
                                    gameState.lastTimestamp = timestamp;

                                    if (gameState.mode === GAME_STATES.PLAYING) {
                                        if (!gameState.puzzleCompleted) {
                                            gameState.elapsedTime += dt;
                                            updateCounterweights(dt);
                                            updatePlayer(dt);
                                            updateMirrorInteraction(dt);
                                            updateShadowHazard(dt);
                                            handlePlayerInteractions(dt);
                                            handleObstacleCollisions(dt);
                                        } else {
                                            gameState.completionTimer += dt;
                                            if (gameState.completionTimer >= REFLECTOR_CONFIG.winOverlayDelay) {
                                                clearInputs();
                                                setGameState(GAME_STATES.COMPLETED);
                                            }
                                        }
                                        update(dt);
                                        render(ctx);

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
                                gameState.animationFrameId = requestAnimationFrame(gameLoop);
                            }

                            // --------------------------------------------------------------------------
                            // Player Movement, Boundary Restrictions & Sprite Collision Detection
                            // --------------------------------------------------------------------------
                            function moveToward(current, target, maxDelta) {
                                if (Math.abs(target - current) <= maxDelta) {
                                    return target;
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

                                    function rectsOverlap(a, b) {
                                        return (
                                            a.left < b.right &&
                                            a.right > b.left &&
                                            a.top < b.bottom &&
                                            a.bottom > b.top
                                        );
                                        function updateMirrorAnimations(dt) {
                                            for (const mirror of scene.mirrors) {
                                                // Smooth visual angular interpolation for mirror rotation animation
                                                let diff = normalizeAngle(mirror.angle - mirror.visualAngle);
                                                const step = dt * 18;
                                                if (Math.abs(diff) <= Math.abs(diff * Math.min(1, step))) {
                                                    mirror.visualAngle = mirror.angle;
                                                } else {
                                                    mirror.visualAngle = normalizeAngle(mirror.visualAngle + diff * Math.min(1, step));
                                                }
                                            }
                                        }

                                        function handlePlayerInteractions(dt) {
                                            updateMirrorInteraction(dt);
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

                                        function handleObstacleCollisions(dt) {
                                            updateShadowHazard(dt);
                                        }
                                        function getPlayerBounds(p = player) {
                                            return {
                                                left: p.x - p.width / 2,
                                                right: p.x + p.width / 2,
                                                top: p.y - p.height,
                                                bottom: p.y
                                            };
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
                                        function rectsOverlap(a, b) {
                                            return (
                                                a.left < b.right &&
                                                a.right > b.left &&
                                                a.top < b.bottom &&
                                                a.bottom > b.top
                                            );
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
                                        function handlePlayerInteractions(dt) {
                                            updateMirrorInteraction(dt);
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
                                                    function updatePlayer(dt) {
                                                        player.prevX = player.x;
                                                        player.prevY = player.y;

                                                        const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
                                                        if (moveDir !== 0) {
                                                            player.facing = moveDir;
                                                        }
                                                        const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
                                                        if (moveDir !== 0) {
                                                            player.facing = moveDir;
                                                        }

                                                        const targetVx = moveDir * PLAYER_CONFIG.moveSpeed;
                                                        const accel = player.isGrounded ? PLAYER_CONFIG.groundAccel : PLAYER_CONFIG.airAccel;
                                                        const decel = player.isGrounded ? PLAYER_CONFIG.groundDecel : PLAYER_CONFIG.airDecel;
                                                        const rate = moveDir !== 0 ? accel : decel;
                                                        player.vx = moveToward(player.vx, targetVx, rate * dt);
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
                                                        }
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
                                                        if (!inputState.up && player.vy < -180) {
                                                            player.vy += PLAYER_CONFIG.gravity * 1.4 * dt;
                                                        }

                                                        player.vy = Math.min(PLAYER_CONFIG.maxFallSpeed, player.vy + PLAYER_CONFIG.gravity * dt);
                                                        player.x += player.vx * dt;
                                                        player.y += player.vy * dt;
                                                        player.vy = Math.min(PLAYER_CONFIG.maxFallSpeed, player.vy + PLAYER_CONFIG.gravity * dt);
                                                        player.x += player.vx * dt;
                                                        player.y += player.vy * dt;

                                                        enforceScreenBoundaries();
                                                        resolvePlatformCollisions();
                                                        if (scene.mechanics.hasCounterweights) {
                                                            resolveCounterweightCollisions();
                                                        }
                                                        detectSpriteCollisions();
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
                                                            function resolvePlatformCollisions() {
                                                                const wasGrounded = player.isGrounded;
                                                                player.isGrounded = false;
                                                                player.standingPlatformId = null;

                                                                const bounds = getPlayerBounds();
                                                                const bounds = getPlayerBounds();

                                                                if (player.vy >= 0 && player.dropThroughTimer <= 0) {
                                                                    for (const plat of scene.platforms) {
                                                                        const horizontallyAligned =
                                                                            bounds.right > plat.x + 4 && bounds.left < plat.x + plat.width - 4;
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
                                                                                    }
                                                                                    break;
                                                                                }
                                                                            }
                                                                        }

                                                                        if (player.y >= TERRACE_FLOOR_Y) {
                                                                            player.y = TERRACE_FLOOR_Y;
                                                                            if (
                                                                                horizontallyAligned &&
                                                                                player.prevY <= plat.y + 6 &&
                                                                                player.y >= plat.y
                                                                            ) {
                                                                                player.y = plat.y;
                                                                                player.vy = 0;
                                                                                player.isGrounded = true;
                                                                                player.standingPlatformId = "terrace-floor";
                                                                                player.standingPlatformId = plat.id;
                                                                                if (!wasGrounded) {
                                                                                    player.squashY = 0.82;
                                                                                    spawnPlayerDust(player.x, player.y, 6);
                                                                                    player.squashY = 0.84;
                                                                                    spawnPlayerDust(player.x, player.y, 4);
                                                                                    audioEngine.playLand();
                                                                                }
                                                                                break;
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

                                                                    function resolveCounterweightCollisions() {
                                                                        for (const cw of scene.counterweights) {
                                                                            const pBounds = getPlayerBounds();
                                                                            const cwBox = getCounterweightBounds(cw);
                                                                            if (!rectsOverlap(pBounds, cwBox)) continue;
                                                                            function getCounterweightBounds(cw) {
                                                                                return {
                                                                                    left: cw.x - cw.width / 2,
                                                                                    right: cw.x + cw.width / 2,
                                                                                    top: cw.y,
                                                                                    bottom: cw.y + cw.height
                                                                                };
                                                                            }

                                                                            // Falling counterweight crushes the player on impact
                                                                            if (cw.state === "FALLING" && cw.vy > 80 && player.y > cwBox.top + 8) {
                                                                                gameState.collisions.stoneCollision = true;
                                                                                failLevel("Struck by a Cracking Stone Counterweight! Watch for glowing fissures and reposition quickly.");
                                                                                return;
                                                                            }
                                                                            function resolveCounterweightCollisions() {
                                                                                for (const cw of scene.counterweights) {
                                                                                    const pBounds = getPlayerBounds();
                                                                                    const cwBox = getCounterweightBounds(cw);
                                                                                    if (!rectsOverlap(pBounds, cwBox)) continue;

                                                                                    // Solid block collision (stand on top or push out horizontally)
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
                                                                                if (cw.state === "FALLING" && cw.vy > 80 && player.y > cwBox.top + 8) {
                                                                                    gameState.collisions.stoneCollision = true;
                                                                                    failLevel("Struck by a Cracking Stone Counterweight! Watch for glowing fissures and reposition quickly.");
                                                                                    return;
                                                                                }

                                                                                function detectSpriteCollisions() {
                                                                                    const pBounds = getPlayerBounds();
                                                                                    player.collidingObjects = [];
                                                                                    player.nearestInteractable = null;
                                                                                    player.activeMirror = null;
                                                                                    const overlapLeft = pBounds.right - cwBox.left;
                                                                                    const overlapRight = cwBox.right - pBounds.left;
                                                                                    const overlapTop = pBounds.bottom - cwBox.top;

                                                                                    let closestDistSq = Infinity;
                                                                                    let closestMirrorDistSq = Infinity;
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

                                                                            for (const mirror of scene.mirrors) {
                                                                                const mirrorBox = {
                                                                                    left: mirror.x - 36,
                                                                                    right: mirror.x + 36,
                                                                                    top: mirror.y - mirror.aperture - 8,
                                                                                    bottom: mirror.y + 32
                                                                                };
                                                                                function detectSpriteCollisions() {
                                                                                    const pBounds = getPlayerBounds();
                                                                                    player.collidingObjects = [];
                                                                                    player.nearestInteractable = null;
                                                                                    player.activeMirror = null;

                                                                                    const touching = rectsOverlap(pBounds, mirrorBox);
                                                                                    mirror.isPlayerTouching = touching;
                                                                                    let closestDistSq = Infinity;
                                                                                    let closestMirrorDistSq = Infinity;

                                                                                    if (touching) {
                                                                                        player.collidingObjects.push({
                                                                                            type: "mirror",
                                                                                            id: mirror.id,
                                                                                            label: `Mirror ${mirror.label}`
                                                                                        });
                                                                                        for (const mirror of scene.mirrors) {
                                                                                            const mirrorBox = {
                                                                                                left: mirror.x - 36,
                                                                                                right: mirror.x + 36,
                                                                                                top: mirror.y - mirror.aperture - 8,
                                                                                                bottom: mirror.y + 32
                                                                                            };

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
                                                                                    const touching = rectsOverlap(pBounds, mirrorBox);
                                                                                    mirror.isPlayerTouching = touching;

                                                                                    for (const rec of scene.receivers) {
                                                                                        const receiverBox = {
                                                                                            left: rec.x - 28,
                                                                                            right: rec.x + 28,
                                                                                            top: rec.y - rec.radius - 10,
                                                                                            bottom: rec.y + 34
                                                                                        };
                                                                                        if (touching) {
                                                                                            player.collidingObjects.push({
                                                                                                type: "mirror",
                                                                                                id: mirror.id,
                                                                                                label: `Mirror ${mirror.label}`
                                                                                            });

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

                                                                                    // --------------------------------------------------------------------------
                                                                                    // Level 2 Hazards: Cracking Stone Counterweights & 3-Second Trailing Shadow
                                                                                    // --------------------------------------------------------------------------
                                                                                    function updateCounterweights(dt) {
                                                                                        if (!scene.mechanics.hasCounterweights) return;
                                                                                        for (const rec of scene.receivers) {
                                                                                            const receiverBox = {
                                                                                                left: rec.x - 28,
                                                                                                right: rec.x + 28,
                                                                                                top: rec.y - rec.radius - 10,
                                                                                                bottom: rec.y + 34
                                                                                            };

                                                                                            for (const cw of scene.counterweights) {
                                                                                                if (cw.state === "IDLE") {
                                                                                                    cw.timer -= dt;
                                                                                                    const playerUnderneath =
                                                                                                        Math.abs(player.x - cw.x) < HAZARD_CONFIG.counterweightTriggerDist &&
                                                                                                        player.y > cw.y;
                                                                                                    const touching = rectsOverlap(pBounds, receiverBox);
                                                                                                    rec.isPlayerTouching = touching;

                                                                                                    if (cw.timer <= 0 || (playerUnderneath && gameState.elapsedTime > 0.8)) {
                                                                                                        cw.state = "CRACKING";
                                                                                                        cw.timer = HAZARD_CONFIG.counterweightCrackDuration;
                                                                                                        cw.crackProgress = 0;
                                                                                                    }
                                                                                                } else if (cw.state === "CRACKING") {
                                                                                                    cw.timer -= dt;
                                                                                                    cw.crackProgress = Math.min(1, 1 - cw.timer / HAZARD_CONFIG.counterweightCrackDuration);
                                                                                                    cw.shakeX = Math.sin(gameState.elapsedTime * 55 + cw.x) * (2.5 * cw.crackProgress);
                                                                                                    if (touching) {
                                                                                                        player.collidingObjects.push({
                                                                                                            type: "receiver",
                                                                                                            id: rec.id,
                                                                                                            label: `Receiver ${rec.label}`
                                                                                                        });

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

                                                                                        function updateShadowHazard(dt) {
                                                                                            if (!scene.mechanics.hasShadowHazard) return;
                                                                                            // --------------------------------------------------------------------------
                                                                                            // Level 2 Hazards: Cracking Stone Counterweights & 3-Second Trailing Shadow
                                                                                            // --------------------------------------------------------------------------
                                                                                            function updateCounterweights(dt) {
                                                                                                if (!scene.mechanics.hasCounterweights) return;

                                                                                                // Record player's path with timestamp
                                                                                                shadowHazard.trail.push({
                                                                                                    time: gameState.elapsedTime,
                                                                                                    x: player.x,
                                                                                                    y: player.y,
                                                                                                    facing: player.facing
                                                                                                });
                                                                                                for (const cw of scene.counterweights) {
                                                                                                    if (cw.state === "IDLE") {
                                                                                                        cw.timer -= dt;
                                                                                                        const playerUnderneath =
                                                                                                            Math.abs(player.x - cw.x) < HAZARD_CONFIG.counterweightTriggerDist &&
                                                                                                            player.y > cw.y;

                                                                                                        // Prune trail history older than 4.2s
                                                                                                        const pruneBefore = gameState.elapsedTime - 4.2;
                                                                                                        while (shadowHazard.trail.length > 2 && shadowHazard.trail[1].time < pruneBefore) {
                                                                                                            shadowHazard.trail.shift();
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

                                                                                                            if (gameState.elapsedTime < HAZARD_CONFIG.shadowDelaySeconds) {
                                                                                                                shadowHazard.active = false;
                                                                                                                return;
                                                                                                                if (Math.random() < dt * 10) {
                                                                                                                    spawnStoneDust(cw.x, cw.y + cw.height, 1);
                                                                                                                }

                                                                                                                shadowHazard.active = true;
                                                                                                                const targetTime = gameState.elapsedTime - HAZARD_CONFIG.shadowDelaySeconds;
                                                                                                                const sample = sampleShadowTrailAtTime(targetTime);
                                                                                                                shadowHazard.x = sample.x;
                                                                                                                shadowHazard.y = sample.y;
                                                                                                                shadowHazard.facing = sample.facing;

                                                                                                                // Check collision between active trailing shadow and player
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
                                                                                                                    if (cw.timer <= 0) {
                                                                                                                        cw.state = "FALLING";
                                                                                                                        cw.vy = 40;
                                                                                                                        cw.shakeX = 0;
                                                                                                                    }
                                                                                                                }
                                                                                                            } else if (cw.state === "FALLING") {
                                                                                                                cw.vy += HAZARD_CONFIG.counterweightFallGravity * dt;
                                                                                                                cw.y += cw.vy * dt;

                                                                                                                function sampleShadowTrailAtTime(targetTime) {
                                                                                                                    const trail = shadowHazard.trail;
                                                                                                                    if (trail.length === 0) {
                                                                                                                        return { x: player.x, y: player.y, facing: player.facing };
                                                                                                                        if (cw.y + cw.height >= cw.landingY) {
                                                                                                                            cw.y = cw.landingY - cw.height;
                                                                                                                            cw.vy = 0;
                                                                                                                            cw.state = "RESTING";
                                                                                                                            cw.timer = HAZARD_CONFIG.counterweightRestDuration;
                                                                                                                            spawnStoneDust(cw.x, cw.landingY, 10);
                                                                                                                            audioEngine.playStoneImpact();
                                                                                                                        }
                                                                                                                        if (targetTime <= trail[0].time) {
                                                                                                                            return trail[0];
                                                                                                                        } else if (cw.state === "RESTING") {
                                                                                                                            cw.timer -= dt;
                                                                                                                            if (cw.timer <= 0) {
                                                                                                                                cw.state = "RISING";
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
                                                                                                                            } else if (cw.state === "RISING") {
                                                                                                                                cw.y -= HAZARD_CONFIG.counterweightRiseSpeed * dt;
                                                                                                                                if (cw.y <= cw.homeY) {
                                                                                                                                    cw.y = cw.homeY;
                                                                                                                                    cw.state = "IDLE";
                                                                                                                                    cw.crackProgress = 0;
                                                                                                                                    cw.timer = HAZARD_CONFIG.counterweightIdleCycle;
                                                                                                                                }
                                                                                                                                return trail[trail.length - 1];
                                                                                                                            }
                                                                                                                        }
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
                                                                                                                    function updateShadowHazard(dt) {
                                                                                                                        if (!scene.mechanics.hasShadowHazard) return;

                                                                                                                        function updateMirrorInteraction(dt) {
                                                                                                                            const targetMirror = player.activeMirror;
                                                                                                                            if (!targetMirror || !targetMirror.adjustable) {
                                                                                                                                return;
                                                                                                                            }
                                                                                                                            shadowHazard.trail.push({
                                                                                                                                time: gameState.elapsedTime,
                                                                                                                                x: player.x,
                                                                                                                                y: player.y,
                                                                                                                                facing: player.facing
                                                                                                                            });

                                                                                                                            const rotDir = (inputState.rotateCW ? 1 : 0) - (inputState.rotateCCW ? 1 : 0);
                                                                                                                            if (rotDir === 0) {
                                                                                                                                return;
                                                                                                                            }
                                                                                                                            const pruneBefore = gameState.elapsedTime - 4.2;
                                                                                                                            while (shadowHazard.trail.length > 2 && shadowHazard.trail[1].time < pruneBefore) {
                                                                                                                                shadowHazard.trail.shift();
                                                                                                                            }

                                                                                                                            const speed = inputState.fineAim
                                                                                                                                ? REFLECTOR_CONFIG.fineRotateSpeed
                                                                                                                                : REFLECTOR_CONFIG.rotateSpeed;
                                                                                                                            targetMirror.angle = normalizeAngle(targetMirror.angle + rotDir * speed * dt);
                                                                                                                            gameState.hasRotatedMirror = true;
                                                                                                                        }
                                                                                                                        if (gameState.elapsedTime < HAZARD_CONFIG.shadowDelaySeconds) {
                                                                                                                            shadowHazard.active = false;
                                                                                                                            return;
                                                                                                                        }

                                                                                                                        function normalizeVector(x, y) {
                                                                                                                            const len = Math.hypot(x, y) || 1;
                                                                                                                            return { x: x / len, y: y / len };
                                                                                                                        }
                                                                                                                        shadowHazard.active = true;
                                                                                                                        const targetTime = gameState.elapsedTime - HAZARD_CONFIG.shadowDelaySeconds;
                                                                                                                        const sample = sampleShadowTrailAtTime(targetTime);
                                                                                                                        shadowHazard.x = sample.x;
                                                                                                                        shadowHazard.y = sample.y;
                                                                                                                        shadowHazard.facing = sample.facing;

                                                                                                                        function reflectVector(dx, dy, nx, ny) {
                                                                                                                            const dDotN = dx * nx + dy * ny;
                                                                                                                            return normalizeVector(dx - 2 * dDotN * nx, dy - 2 * dDotN * ny);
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

                                                                                                                        function rayIntersectParabola(originX, originY, dirX, dirY, mirror) {
                                                                                                                            const cosA = Math.cos(-mirror.angle);
                                                                                                                            const sinA = Math.sin(-mirror.angle);
                                                                                                                            // --------------------------------------------------------------------------
                                                                                                                            // Parabolic Reflector Interaction, Sunlight Raytracing & Receiver Detection
                                                                                                                            // --------------------------------------------------------------------------
                                                                                                                            function normalizeAngle(angle) {
                                                                                                                                let a = angle;
                                                                                                                                while (a > Math.PI) a -= Math.PI * 2;
                                                                                                                                while (a < -Math.PI) a += Math.PI * 2;
                                                                                                                                return a;
                                                                                                                            }

                                                                                                                            const ox = originX - mirror.x;
                                                                                                                            const oy = originY - mirror.y;
                                                                                                                            function updateMirrorInteraction(dt) {
                                                                                                                                for (const mirror of scene.mirrors) {
                                                                                                                                    mirror.rotationDir = 0;
                                                                                                                                }

                                                                                                                                const lx = ox * cosA - oy * sinA;
                                                                                                                                const ly = ox * sinA + oy * cosA;
                                                                                                                                const ldx = dirX * cosA - dirY * sinA;
                                                                                                                                const ldy = dirX * sinA + dirY * cosA;
                                                                                                                                const targetMirror = player.activeMirror;
                                                                                                                                if (!targetMirror || !targetMirror.adjustable) {
                                                                                                                                    return;
                                                                                                                                }

                                                                                                                                const k = 1 / (4 * mirror.focalLength);
                                                                                                                                const v0 = mirror.vertexOffset;
                                                                                                                                const rotDir = (inputState.rotateCW ? 1 : 0) - (inputState.rotateCCW ? 1 : 0);
                                                                                                                                if (rotDir === 0) {
                                                                                                                                    return;
                                                                                                                                }

                                                                                                                                const a = k * ldy * ldy;
                                                                                                                                const b = 2 * k * ly * ldy - ldx;
                                                                                                                                const c = k * ly * ly - v0 - lx;
                                                                                                                                const speed = inputState.fineAim
                                                                                                                                    ? REFLECTOR_CONFIG.fineRotateSpeed
                                                                                                                                    : REFLECTOR_CONFIG.rotateSpeed;
                                                                                                                                targetMirror.angle = normalizeAngle(targetMirror.angle + rotDir * speed * dt);
                                                                                                                                targetMirror.rotationDir = rotDir;
                                                                                                                                gameState.hasRotatedMirror = true;
                                                                                                                                audioEngine.playMirrorTick();
                                                                                                                            }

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
                                                                                                                            function normalizeVector(x, y) {
                                                                                                                                const len = Math.hypot(x, y) || 1;
                                                                                                                                return { x: x / len, y: y / len };
                                                                                                                            }

                                                                                                                            let bestHit = null;
                                                                                                                            for (const t of candidateTs) {
                                                                                                                                if (t <= 1.5) continue;
                                                                                                                                const hy = ly + t * ldy;
                                                                                                                                if (Math.abs(hy) > mirror.aperture) continue;
                                                                                                                                function reflectVector(dx, dy, nx, ny) {
                                                                                                                                    const dDotN = dx * nx + dy * ny;
                                                                                                                                    return normalizeVector(dx - 2 * dDotN * nx, dy - 2 * dDotN * ny);
                                                                                                                                }

                                                                                                                                const normLen = Math.hypot(1, -2 * k * hy);
                                                                                                                                const lnx = 1 / normLen;
                                                                                                                                const lny = (-2 * k * hy) / normLen;
                                                                                                                                const isFrontFace = ldx * lnx + ldy * lny < 0;
                                                                                                                                function rayIntersectParabola(originX, originY, dirX, dirY, mirror) {
                                                                                                                                    const cosA = Math.cos(-mirror.angle);
                                                                                                                                    const sinA = Math.sin(-mirror.angle);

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
                                                                                                                                const ox = originX - mirror.x;
                                                                                                                                const oy = originY - mirror.y;

                                                                                                                                return bestHit;
                                                                                                                            }
                                                                                                                            const lx = ox * cosA - oy * sinA;
                                                                                                                            const ly = ox * sinA + oy * cosA;
                                                                                                                            const ldx = dirX * cosA - dirY * sinA;
                                                                                                                            const ldy = dirX * sinA + dirY * cosA;

                                                                                                                            function rayIntersectCircle(originX, originY, dirX, dirY, cx, cy, radius) {
                                                                                                                                const ocX = originX - cx;
                                                                                                                                const ocY = originY - cy;
                                                                                                                                const b = ocX * dirX + ocY * dirY;
                                                                                                                                const c = ocX * ocX + ocY * ocY - radius * radius;
                                                                                                                                const disc = b * b - c;
                                                                                                                                if (disc < 0) return null;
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
                                                                                                                                        const t1 = -b - sqrtDisc;
                                                                                                                                        const t2 = -b + sqrtDisc;
                                                                                                                                        const t = t1 > 1.5 ? t1 : t2 > 1.5 ? t2 : null;
                                                                                                                                        if (t === null) return null;
                                                                                                                                        candidateTs.push((-b - sqrtDisc) / (2 * a));
                                                                                                                                        candidateTs.push((-b + sqrtDisc) / (2 * a));
                                                                                                                                    }
                                                                                                                                }

                                                                                                                                return {
                                                                                                                                    let bestHit = null;
                                                                                                                                    for(const t of candidateTs) {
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
                                                                                                                                                y: originY + dirY * t
                    y: originY + dirY * t,
                                                                                                                                                nx: lnx * cosW - lny * sinW,
                                                                                                                                                ny: lnx * sinW + lny * cosW,
                                                                                                                                                isFrontFace
                                                                                                                                            };
                                                                                                                                        }
                                                                                                                                    }

            function rayIntersectAABB(originX, originY, dirX, dirY, left, top, right, bottom) {
                                                                                                                                    const invX = Math.abs(dirX) > 1e-8 ? 1 / dirX : Infinity;
                                                                                                                                    const invY = Math.abs(dirY) > 1e-8 ? 1 / dirY : Infinity;
                                                                                                                                    return bestHit;
                                                                                                                                }

                                                                                                                                const tx1 = (left - originX) * invX;
                                                                                                                                const tx2 = (right - originX) * invX;
                                                                                                                                let tmin = Math.min(tx1, tx2);
                                                                                                                                let tmax = Math.max(tx1, tx2);
                                                                                                                                function rayIntersectCircle(originX, originY, dirX, dirY, cx, cy, radius) {
                                                                                                                                    const ocX = originX - cx;
                                                                                                                                    const ocY = originY - cy;
                                                                                                                                    const b = ocX * dirX + ocY * dirY;
                                                                                                                                    const c = ocX * ocX + ocY * ocY - radius * radius;
                                                                                                                                    const disc = b * b - c;
                                                                                                                                    if (disc < 0) return null;

                                                                                                                                    const ty1 = (top - originY) * invY;
                                                                                                                                    const ty2 = (bottom - originY) * invY;
                                                                                                                                    tmin = Math.max(tmin, Math.min(ty1, ty2));
                                                                                                                                    tmax = Math.min(tmax, Math.max(ty1, ty2));
                                                                                                                                    const sqrtDisc = Math.sqrt(disc);
                                                                                                                                    const t1 = -b - sqrtDisc;
                                                                                                                                    const t2 = -b + sqrtDisc;
                                                                                                                                    const t = t1 > 1.5 ? t1 : t2 > 1.5 ? t2 : null;
                                                                                                                                    if (t === null) return null;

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
                                                                                                                                return {
                                                                                                                                    t,
                                                                                                                                    x: originX + dirX * t,
                                                                                                                                    y: originY + dirY * t
                                                                                                                                };
                                                                                                                            }

                                                                                                                            function rayIntersectBoundary(originX, originY, dirX, dirY) {
                                                                                                                                let bestT = REFLECTOR_CONFIG.maxRayLength;
                                                                                                                                function rayIntersectAABB(originX, originY, dirX, dirY, left, top, right, bottom) {
                                                                                                                                    const invX = Math.abs(dirX) > 1e-8 ? 1 / dirX : Infinity;
                                                                                                                                    const invY = Math.abs(dirY) > 1e-8 ? 1 / dirY : Infinity;

                                                                                                                                    if (dirX < -1e-8) {
                                                                                                                                        bestT = Math.min(bestT, (0 - originX) / dirX);
                                                                                                                                    } else if (dirX > 1e-8) {
                                                                                                                                        bestT = Math.min(bestT, (CANVAS_WIDTH - originX) / dirX);
                                                                                                                                    }
                                                                                                                                    const tx1 = (left - originX) * invX;
                                                                                                                                    const tx2 = (right - originX) * invX;
                                                                                                                                    let tmin = Math.min(tx1, tx2);
                                                                                                                                    let tmax = Math.max(tx1, tx2);

                                                                                                                                    if (dirY < -1e-8) {
                                                                                                                                        bestT = Math.min(bestT, (44 - originY) / dirY);
                                                                                                                                    } else if (dirY > 1e-8) {
                                                                                                                                        bestT = Math.min(bestT, (TERRACE_FLOOR_Y - originY) / dirY);
                                                                                                                                    }
                                                                                                                                    const ty1 = (top - originY) * invY;
                                                                                                                                    const ty2 = (bottom - originY) * invY;
                                                                                                                                    tmin = Math.max(tmin, Math.min(ty1, ty2));
                                                                                                                                    tmax = Math.min(tmax, Math.max(ty1, ty2));

                                                                                                                                    bestT = Math.max(1.5, bestT);
                                                                                                                                    return {
                                                                                                                                        t: bestT,
                                                                                                                                        x: originX + dirX * bestT,
                                                                                                                                        y: originY + dirY * bestT
                                                                                                                                    };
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

                                                                                                                                    function findClosestRayHit(originX, originY, dirX, dirY, ignoreMirrorId) {
                                                                                                                                        let closest = null;
                                                                                                                                        for (const mirror of scene.mirrors) {
                                                                                                                                            if (mirror.id === ignoreMirrorId) continue;
                                                                                                                                            const hit = rayIntersectParabola(originX, originY, dirX, dirY, mirror);
                                                                                                                                            if (hit) {
                                                                                                                                                consider({ type: "mirror", mirror, ...hit });
                                                                                                                                            }
                                                                                                                                        }

                                                                                                                                        function consider(hit) {
                                                                                                                                            if (hit && (!closest || hit.t < closest.t)) {
                                                                                                                                                closest = hit;
                                                                                                                                            }
                                                                                                                                        }
                                                                                                                                        for (const rec of scene.receivers) {
                                                                                                                                            const hit = rayIntersectCircle(originX, originY, dirX, dirY, rec.x, rec.y - 4, rec.radius + 2);
                                                                                                                                            if (hit) {
                                                                                                                                                consider({ type: "receiver", receiver: rec, ...hit });
                                                                                                                                            }
                                                                                                                                        }

                                                                                                                                        for (const mirror of scene.mirrors) {
                                                                                                                                            if (mirror.id === ignoreMirrorId) continue;
                                                                                                                                            const hit = rayIntersectParabola(originX, originY, dirX, dirY, mirror);
                                                                                                                                            if (hit) {
                                                                                                                                                consider({ type: "mirror", mirror, ...hit });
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

                                                                                                                                        for (const rec of scene.receivers) {
                                                                                                                                            const hit = rayIntersectCircle(originX, originY, dirX, dirY, rec.x, rec.y - 4, rec.radius + 2);
                                                                                                                                            if (hit) {
                                                                                                                                                consider({ type: "receiver", receiver: rec, ...hit });
                                                                                                                                            }
                                                                                                                                        }

                                                                                                                                        for (const plat of scene.platforms) {
                                                                                                                                            if (scene.mechanics.hasCounterweights) {
                                                                                                                                                for (const cw of scene.counterweights) {
                                                                                                                                                    if (cw.state === "FALLING" || cw.state === "RESTING") {
                                                                                                                                                        const cwBox = getCounterweightBounds(cw);
                                                                                                                                                        const hit = rayIntersectAABB(
                                                                                                                                                            originX,
                                                                                                                                                            originY,
                                                                                                                                                            dirX,
                                                                                                                                                            dirY,
                                                                                                                                                            plat.x,
                                                                                                                                                            plat.y,
                                                                                                                                                            plat.x + plat.width,
                                                                                                                                                            plat.y + plat.height
                        cwBox.left,
                                                                                                                                                            cwBox.top,
                                                                                                                                                            cwBox.right,
                                                                                                                                                            cwBox.bottom
                                                                                                                                                        );
                                                                                                                                                        if (hit) {
                                                                                                                                                            consider({ type: "platform", platform: plat, ...hit });
                                                                                                                                                            consider({ type: "counterweight", ...hit });
                                                                                                                                                        }
                                                                                                                                                    }

                                                                                                                                                    // Falling or resting stone counterweights also block light beams!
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
                                                                                                                                            }

                                                                                                                                            function traceSingleRay(startX, startY, dirX, dirY, targetSegments, isPrimaryRay) {
                                                                                                                                                let ox = startX;
                                                                                                                                                let oy = startY;
                                                                                                                                                let dx = dirX;
                                                                                                                                                let dy = dirY;
                                                                                                                                                let ignoreMirrorId = null;
                                                                                                                                                const mirrorChain = [];
                                                                                                                                                const boundaryHit = rayIntersectBoundary(originX, originY, dirX, dirY);
                                                                                                                                                consider({ type: "boundary", ...boundaryHit });

                                                                                                                                                for (let bounce = 0; bounce < REFLECTOR_CONFIG.maxBounces; bounce++) {
                                                                                                                                                    const hit = findClosestRayHit(ox, oy, dx, dy, ignoreMirrorId);
                                                                                                                                                    if (!hit) break;
                                                                                                                                                    return closest;
                                                                                                                                                }

                                                                                                                                                targetSegments.push({ x1: ox, y1: oy, x2: hit.x, y2: hit.y, bounce });
                                                                                                                                                function traceSingleRay(startX, startY, dirX, dirY, targetSegments, isPrimaryRay) {
                                                                                                                                                    let ox = startX;
                                                                                                                                                    let oy = startY;
                                                                                                                                                    let dx = dirX;
                                                                                                                                                    let dy = dirY;
                                                                                                                                                    let ignoreMirrorId = null;
                                                                                                                                                    const mirrorChain = [];

                                                                                                                                                    if (hit.type === "mirror") {
                                                                                                                                                        if (isPrimaryRay) {
                                                                                                                                                            hit.mirror.isLit = true;
                                                                                                                                                            rayImpactPoints.push({
                                                                                                                                                                x: hit.x,
                                                                                                                                                                y: hit.y,
                                                                                                                                                                kind: hit.isFrontFace ? "reflect" : "absorb"
                                                                                                                                                            });
                                                                                                                                                        }
                                                                                                                                                        for (let bounce = 0; bounce < REFLECTOR_CONFIG.maxBounces; bounce++) {
                                                                                                                                                            const hit = findClosestRayHit(ox, oy, dx, dy, ignoreMirrorId);
                                                                                                                                                            if (!hit) break;

                                                                                                                                                            if (!hit.isFrontFace) {
                                                                                                                                                                break;
                                                                                                                                                            }
                                                                                                                                                            targetSegments.push({ x1: ox, y1: oy, x2: hit.x, y2: hit.y, bounce });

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
                                                                                                                                                        if (hit.type === "mirror") {
                                                                                                                                                            if (isPrimaryRay) {
                                                                                                                                                                hit.mirror.isLit = true;
                                                                                                                                                                rayImpactPoints.push({
                                                                                                                                                                    x: hit.x,
                                                                                                                                                                    y: hit.y,
                                                                                                                                                                    kind: hit.isFrontFace ? "reflect" : "absorb"
                                                                                                                                                                });
                                                                                                                                                            }
                                                                                                                                                        }

                                                                                                                                                        function traceSolarRays() {
                                                                                                                                                            lightRaySegments.length = 0;
                                                                                                                                                            focusSubRaySegments.length = 0;
                                                                                                                                                            rayImpactPoints.length = 0;

                                                                                                                                                            for (const mirror of scene.mirrors) {
                                                                                                                                                                mirror.isLit = false;
                                                                                                                                                                if (!hit.isFrontFace) {
                                                                                                                                                                    break;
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
                                                                                                                                                                        break;
                                                                                                                                                                    } else {
                                                                                                                                                                        if (isPrimaryRay && (hit.type === "platform" || hit.type === "counterweight")) {
                                                                                                                                                                            rayImpactPoints.push({ x: hit.x, y: hit.y, kind: "absorb" });
                                                                                                                                                                        }
                                                                                                                                                                        break;
                                                                                                                                                                    }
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
                                                                                                                                                            function traceSolarRays() {
                                                                                                                                                                lightRaySegments.length = 0;
                                                                                                                                                                focusSubRaySegments.length = 0;
                                                                                                                                                                rayImpactPoints.length = 0;

                                                                                                                                                                function updateSolarReceivers(dt) {
                                                                                                                                                                    for (const rec of scene.receivers) {
                                                                                                                                                                        if (rec.isActive) {
                                                                                                                                                                            rec.activationAnim = Math.min(1, rec.activationAnim + dt * 1.3);
                                                                                                                                                                            if (Math.random() < dt * 7) {
                                                                                                                                                                                spawnReceiverSparks(rec.x, rec.y - 4, 1, false);
                                                                                                                                                                            }
                                                                                                                                                                            continue;
                                                                                                                                                                        }
                                                                                                                                                                        for (const mirror of scene.mirrors) {
                                                                                                                                                                            mirror.isLit = false;
                                                                                                                                                                        }
                                                                                                                                                                        for (const rec of scene.receivers) {
                                                                                                                                                                            rec.isLit = false;
                                                                                                                                                                            rec.isWrongBeam = false;
                                                                                                                                                                            rec.wrongReason = "";
                                                                                                                                                                        }

                                                                                                                                                                        if (rec.isLit && rec.isTarget) {
                                                                                                                                                                            rec.charge = Math.min(1, rec.charge + REFLECTOR_CONFIG.receiverChargeRate * dt);
                                                                                                                                                                            if (Math.random() < dt * 14) {
                                                                                                                                                                                spawnReceiverSparks(rec.x, rec.y - 4, 1, false);
                                                                                                                                                                            }
                                                                                                                                                                            const primaryTarget = scene.mirrors[0];
                                                                                                                                                                            const sunDir = normalizeVector(primaryTarget.x - scene.sun.x, primaryTarget.y - scene.sun.y);
                                                                                                                                                                            const startDist = scene.sun.radius + 4;
                                                                                                                                                                            const originX = scene.sun.x + sunDir.x * startDist;
                                                                                                                                                                            const originY = scene.sun.y + sunDir.y * startDist;

                                                                                                                                                                            if (rec.charge >= 1) {
                                                                                                                                                                                rec.isActive = true;
                                                                                                                                                                                rec.activationAnim = 0.01;
                                                                                                                                                                                gameState.score += 750;
                                                                                                                                                                                spawnReceiverSparks(rec.x, rec.y - 4, 24, true);
                                                                                                                                                                            }
                                                                                                                                                                        } else {
                                                                                                                                                                            rec.charge = Math.max(0, rec.charge - REFLECTOR_CONFIG.receiverDecayRate * dt);
                                                                                                                                                                        }
                                                                                                                                                                    }
                                                                                                                                                                    traceSingleRay(originX, originY, sunDir.x, sunDir.y, lightRaySegments, true);

                                                                                                                                                                    const targets = scene.receivers.filter((r) => r.isTarget);
                                                                                                                                                                    if (!gameState.puzzleCompleted && targets.length > 0 && targets.every((r) => r.isActive)) {
                                                                                                                                                                        const timeBonus = Math.max(0, Math.round(600 - gameState.elapsedTime * 6));
                                                                                                                                                                        gameState.score += 500 + timeBonus;
                                                                                                                                                                        gameState.puzzleCompleted = true;
                                                                                                                                                                        gameState.completionTimer = 0;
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

                                                                                                                                                                    const paths = targets
                                                                                                                                                                        .map((r) => (r.lastBeamPath.length > 0 ? r.lastBeamPath.join(" → ") : r.label))
                                                                                                                                                                        .join("  |  ");
                                                                                                                                                                    gameState.completedPath = paths;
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
                                                                                                                                                                        function updateSolarReceivers(dt) {
                                                                                                                                                                            for (const rec of scene.receivers) {
                                                                                                                                                                                if (rec.isActive) {
                                                                                                                                                                                    rec.activationAnim = Math.min(1, rec.activationAnim + dt * 1.15);
                                                                                                                                                                                    if (Math.random() < dt * 8) {
                                                                                                                                                                                        spawnReceiverSparks(rec.x, rec.y - 4, 1, false);
                                                                                                                                                                                    }
                                                                                                                                                                                    continue;
                                                                                                                                                                                }

                                                                                                                                                                                // --------------------------------------------------------------------------
                                                                                                                                                                                // Rendering — Imperial Terrace Garden, Light Rays, Hazards & Player
                                                                                                                                                                                // --------------------------------------------------------------------------
                                                                                                                                                                                function render(context) {
                                                                                                                                                                                    drawSkyAndSun(context);
                                                                                                                                                                                    drawDistantMountains(context);
                                                                                                                                                                                    drawPalaceArchitecture(context);
                                                                                                                                                                                    drawGoldenSunbeams(context);
                                                                                                                                                                                    drawTerraceBalustrade(context);
                                                                                                                                                                                    drawGardenFoliage(context);
                                                                                                                                                                                    drawTerraceFloorAndPool(context);
                                                                                                                                                                                    drawJadePlatforms(context);
                                                                                                                                                                                    drawSolarReceivers(context);
                                                                                                                                                                                    drawParabolicMirrors(context);
                                                                                                                                                                                    if (scene.mechanics.hasCounterweights) {
                                                                                                                                                                                        drawCounterweights(context);
                                                                                                                                                                                        if (rec.isLit && rec.isTarget) {
                                                                                                                                                                                            rec.charge = Math.min(1, rec.charge + REFLECTOR_CONFIG.receiverChargeRate * dt);
                                                                                                                                                                                            audioEngine.playReceiverCharge(rec.charge);
                                                                                                                                                                                            if (Math.random() < dt * 14) {
                                                                                                                                                                                                spawnReceiverSparks(rec.x, rec.y - 4, 1, false);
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

                                                                                                                                                                                            if (gameState.mode === GAME_STATES.PLAYING) {
                                                                                                                                                                                                drawLevelObjectiveBanner(context);
                                                                                                                                                                                                drawControlLegend(context);
                                                                                                                                                                                                if (gameState.puzzleCompleted) {
                                                                                                                                                                                                    drawSuccessBanner(context);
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

                                                                                                                                                                                        function drawSkyAndSun(context) {
                                                                                                                                                                                            const skyGrad = context.createLinearGradient(0, 0, 0, TERRACE_FLOOR_Y);
                                                                                                                                                                                            if (scene.levelNumber === 2) {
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
                                                                                                                                                                                            const targets = scene.receivers.filter((r) => r.isTarget);
                                                                                                                                                                                            if (!gameState.puzzleCompleted && targets.length > 0 && targets.every((r) => r.isActive)) {
                                                                                                                                                                                                const timeBonus = Math.max(0, Math.round(600 - gameState.elapsedTime * 6));
                                                                                                                                                                                                gameState.score += 500 + timeBonus;
                                                                                                                                                                                                gameState.puzzleCompleted = true;
                                                                                                                                                                                                gameState.completionTimer = 0;

                                                                                                                                                                                                context.fillStyle = skyGrad;
                                                                                                                                                                                                context.fillRect(0, 0, CANVAS_WIDTH, TERRACE_FLOOR_Y);
                                                                                                                                                                                                const paths = targets
                                                                                                                                                                                                    .map((r) => (r.lastBeamPath.length > 0 ? r.lastBeamPath.join(" → ") : r.label))
                                                                                                                                                                                                    .join("  |  ");
                                                                                                                                                                                                gameState.completedPath = paths;
                                                                                                                                                                                                audioEngine.playLevelComplete();
                                                                                                                                                                                            }
                                                                                                                                                                                        }

                                                                                                                                                                                        const { x, y, radius } = scene.sun;
                                                                                                                                                                                        const pulse = Math.sin(gameState.pulsePhase) * 3;
                                                                                                                                                                                        const halo = context.createRadialGradient(x, y, radius * 0.3, x, y, radius * 5.2 + pulse);
                                                                                                                                                                                        halo.addColorStop(0, "rgba(255, 245, 195, 0.95)");
                                                                                                                                                                                        halo.addColorStop(0.25, "rgba(252, 212, 114, 0.45)");
                                                                                                                                                                                        halo.addColorStop(0.6, "rgba(229, 168, 76, 0.14)");
                                                                                                                                                                                        halo.addColorStop(1, "rgba(229, 168, 76, 0)");
                                                                                                                                                                                        function updateDustMotes(dt) {
                                                                                                                                                                                            for (const mote of scene.dustMotes) {
                                                                                                                                                                                                mote.x += mote.speedX * dt;
                                                                                                                                                                                                mote.y += (mote.speedY + Math.sin(gameState.pulsePhase + mote.phase) * 4) * dt;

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
                                                                                                                                                                                                if (mote.x > CANVAS_WIDTH + 10) {
                                                                                                                                                                                                    mote.x = -10;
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
                                                                                                                                                                                                    if (mote.y < 52) {
                                                                                                                                                                                                        mote.y = TERRACE_FLOOR_Y - 24;
                                                                                                                                                                                                    } else if (mote.y > TERRACE_FLOOR_Y - 12) {
                                                                                                                                                                                                        mote.y = 60;
                                                                                                                                                                                                    }
                                                                                                                                                                                                }
                                                                                                                                                                                            }

                                                                                                                                                                                            function drawPalaceArchitecture(context) {
                                                                                                                                                                                                drawPagodaTower(context, 480, 435, 1.0);
                                                                                                                                                                                                drawSidePavilion(context, 168, 435, 0.88);
                                                                                                                                                                                                drawSidePavilion(context, 795, 435, 0.92);
                                                                                                                                                                                                // --------------------------------------------------------------------------
                                                                                                                                                                                                // Rendering — Imperial Terrace Garden, Animations, Hazards & Player
                                                                                                                                                                                                // --------------------------------------------------------------------------
                                                                                                                                                                                                function render(context) {
                                                                                                                                                                                                    drawSkyAndSun(context);
                                                                                                                                                                                                    drawDistantMountains(context);
                                                                                                                                                                                                    drawPalaceArchitecture(context);
                                                                                                                                                                                                    drawGoldenSunbeams(context);
                                                                                                                                                                                                    drawTerraceBalustrade(context);
                                                                                                                                                                                                    drawGardenFoliage(context);
                                                                                                                                                                                                    drawTerraceFloorAndPool(context);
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

                                                                                                                                                                                                    const wallGrad = context.createLinearGradient(0, 435, 0, TERRACE_FLOOR_Y);
                                                                                                                                                                                                    wallGrad.addColorStop(0, "#2f574b");
                                                                                                                                                                                                    wallGrad.addColorStop(1, "#18332b");
                                                                                                                                                                                                    context.fillStyle = wallGrad;
                                                                                                                                                                                                    context.fillRect(0, 435, CANVAS_WIDTH, TERRACE_FLOOR_Y - 435);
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

                                                                                                                                                                                                function drawPagodaTower(context, cx, baseY, scale) {
                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                    context.translate(cx, baseY);
                                                                                                                                                                                                    context.scale(scale, scale);
                                                                                                                                                                                                    function drawSkyAndSun(context) {
                                                                                                                                                                                                        const skyGrad = context.createLinearGradient(0, 0, 0, TERRACE_FLOOR_Y);
                                                                                                                                                                                                        if (scene.levelNumber === 2) {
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

                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                        context.fillRect(-120, -24, 240, 24);
                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                                        context.fillRect(-108, -32, 216, 8);
                                                                                                                                                                                                        context.fillStyle = skyGrad;
                                                                                                                                                                                                        context.fillRect(0, 0, CANVAS_WIDTH, TERRACE_FLOOR_Y);

                                                                                                                                                                                                        context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                                        context.fillRect(-86, -92, 172, 60);
                                                                                                                                                                                                        drawPalaceWindows(context, -66, -78, 3, 44, 28, 30);
                                                                                                                                                                                                        drawCurvedRoof(context, 0, -92, 232, 34);
                                                                                                                                                                                                        const { x, y, radius } = scene.sun;
                                                                                                                                                                                                        const pulse = Math.sin(gameState.pulsePhase) * 4;

                                                                                                                                                                                                        context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                                        context.fillRect(-62, -156, 124, 46);
                                                                                                                                                                                                        drawPalaceWindows(context, -42, -144, 2, 46, 24, 24);
                                                                                                                                                                                                        drawCurvedRoof(context, 0, -156, 178, 28);
                                                                                                                                                                                                        // Animated rotating solar corona rays (sunlight animation)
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

                                                                                                                                                                                                        context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                                        context.fillRect(-38, -206, 76, 36);
                                                                                                                                                                                                        drawCurvedRoof(context, 0, -206, 122, 24);
                                                                                                                                                                                                        const halo = context.createRadialGradient(x, y, radius * 0.3, x, y, radius * 5.2 + pulse);
                                                                                                                                                                                                        halo.addColorStop(0, "rgba(255, 245, 195, 0.95)");
                                                                                                                                                                                                        halo.addColorStop(0.25, "rgba(252, 212, 114, 0.45)");
                                                                                                                                                                                                        halo.addColorStop(0.6, "rgba(229, 168, 76, 0.14)");
                                                                                                                                                                                                        halo.addColorStop(1, "rgba(229, 168, 76, 0)");

                                                                                                                                                                                                        context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(-5, -228);
                                                                                                                                                                                                        context.lineTo(0, -264);
                                                                                                                                                                                                        context.lineTo(5, -228);
                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                        context.fillStyle = halo;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.arc(x, y, radius * 5.2 + pulse, 0, Math.PI * 2);
                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.arc(0, -242, 6, 0, Math.PI * 2);
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                        const discGrad = context.createRadialGradient(x - 6, y - 6, 4, x, y, radius);
                                                                                                                                                                                                        discGrad.addColorStop(0, "#fffbe0");
                                                                                                                                                                                                        discGrad.addColorStop(0.7, "#ffe082");
                                                                                                                                                                                                        discGrad.addColorStop(1, "#f2b64b");

                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    context.fillStyle = discGrad;
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.arc(x, y, radius, 0, Math.PI * 2);
                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                }

                                                                                                                                                                                                function drawSidePavilion(context, cx, baseY, scale) {
                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                    context.translate(cx, baseY);
                                                                                                                                                                                                    context.scale(scale, scale);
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

                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                        context.fillRect(-78, -16, 156, 16);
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

                                                                                                                                                                                                    context.fillStyle = PALETTE.palacePillar;
                                                                                                                                                                                                    for (const px of [-60, -20, 20, 60]) {
                                                                                                                                                                                                        context.fillRect(px - 4, -74, 8, 58);
                                                                                                                                                                                                    }
                                                                                                                                                                                                    function drawPalaceArchitecture(context) {
                                                                                                                                                                                                        drawPagodaTower(context, 480, 435, 1.0);
                                                                                                                                                                                                        drawSidePavilion(context, 168, 435, 0.88);
                                                                                                                                                                                                        drawSidePavilion(context, 795, 435, 0.92);

                                                                                                                                                                                                        context.fillStyle = "rgba(38, 22, 18, 0.85)";
                                                                                                                                                                                                        context.fillRect(-52, -70, 104, 52);
                                                                                                                                                                                                        const wallGrad = context.createLinearGradient(0, 435, 0, TERRACE_FLOOR_Y);
                                                                                                                                                                                                        wallGrad.addColorStop(0, "#2f574b");
                                                                                                                                                                                                        wallGrad.addColorStop(1, "#18332b");
                                                                                                                                                                                                        context.fillStyle = wallGrad;
                                                                                                                                                                                                        context.fillRect(0, 435, CANVAS_WIDTH, TERRACE_FLOOR_Y - 435);
                                                                                                                                                                                                    }

                                                                                                                                                                                                    context.fillStyle = "rgba(255, 224, 130, 0.85)";
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.ellipse(0, -48, 8, 11, 0, 0, Math.PI * 2);
                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                    function drawPagodaTower(context, cx, baseY, scale) {
                                                                                                                                                                                                        context.save();
                                                                                                                                                                                                        context.translate(cx, baseY);
                                                                                                                                                                                                        context.scale(scale, scale);

                                                                                                                                                                                                        drawCurvedRoof(context, 0, -74, 166, 28);
                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                    context.fillRect(-120, -24, 240, 24);
                                                                                                                                                                                                    context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                                    context.fillRect(-108, -32, 216, 8);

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
                                                                                                                                                                                                    context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                                    context.fillRect(-86, -92, 172, 60);
                                                                                                                                                                                                    drawPalaceWindows(context, -66, -78, 3, 44, 28, 30);
                                                                                                                                                                                                    drawCurvedRoof(context, 0, -92, 232, 34);

                                                                                                                                                                                                    function drawCurvedRoof(context, cx, eaveY, span, height) {
                                                                                                                                                                                                        const half = span / 2;
                                                                                                                                                                                                        context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                                        context.fillRect(-62, -156, 124, 46);
                                                                                                                                                                                                        drawPalaceWindows(context, -42, -144, 2, 46, 24, 24);
                                                                                                                                                                                                        drawCurvedRoof(context, 0, -156, 178, 28);

                                                                                                                                                                                                        context.fillStyle = PALETTE.palaceRoof;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(cx - half, eaveY);
                                                                                                                                                                                                        context.quadraticCurveTo(cx - half * 0.45, eaveY - height * 0.35, cx, eaveY - height);
                                                                                                                                                                                                        context.quadraticCurveTo(cx + half * 0.45, eaveY - height * 0.35, cx + half, eaveY);
                                                                                                                                                                                                        context.quadraticCurveTo(cx, eaveY + 6, cx - half, eaveY);
                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                        context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                                        context.fillRect(-38, -206, 76, 36);
                                                                                                                                                                                                        drawCurvedRoof(context, 0, -206, 122, 24);

                                                                                                                                                                                                        context.strokeStyle = PALETTE.palaceRoofTrim;
                                                                                                                                                                                                        context.lineWidth = 2.5;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(cx - half - 4, eaveY - 4);
                                                                                                                                                                                                        context.quadraticCurveTo(cx - half * 0.5, eaveY + 6, cx, eaveY + 3);
                                                                                                                                                                                                        context.quadraticCurveTo(cx + half * 0.5, eaveY + 6, cx + half + 4, eaveY - 4);
                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.moveTo(-5, -228);
                                                                                                                                                                                                    context.lineTo(0, -264);
                                                                                                                                                                                                    context.lineTo(5, -228);
                                                                                                                                                                                                    context.closePath();
                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                    function drawGoldenSunbeams(context) {
                                                                                                                                                                                                        context.save();
                                                                                                                                                                                                        const { x: sx, y: sy } = scene.sun;
                                                                                                                                                                                                        const shimmer = 0.05 + 0.015 * Math.sin(gameState.pulsePhase * 0.9);
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.arc(0, -242, 6, 0, Math.PI * 2);
                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                        const beamTargets = [
                                                                                                                                                                                                            { x1: 160, x2: 330 },
                                                                                                                                                                                                            { x1: 390, x2: 600 },
                                                                                                                                                                                                            { x1: 640, x2: 870 }
                                                                                                                                                                                                        ];
                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }

                                                                                                                                                                                                    for (const beam of beamTargets) {
                                                                                                                                                                                                        const grad = context.createLinearGradient(sx, sy, (beam.x1 + beam.x2) / 2, TERRACE_FLOOR_Y);
                                                                                                                                                                                                        grad.addColorStop(0, `rgba(255, 232, 148, ${shimmer * 2})`);
                                                                                                                                                                                                        grad.addColorStop(0.65, `rgba(255, 214, 112, ${shimmer})`);
                                                                                                                                                                                                        grad.addColorStop(1, "rgba(255, 214, 112, 0)");
                                                                                                                                                                                                        function drawSidePavilion(context, cx, baseY, scale) {
                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                            context.translate(cx, baseY);
                                                                                                                                                                                                            context.scale(scale, scale);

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
                                                                                                                                                                                                    context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                    context.fillRect(-78, -16, 156, 16);

                                                                                                                                                                                                    function drawTerraceBalustrade(context) {
                                                                                                                                                                                                        const railY = 442;
                                                                                                                                                                                                        const baseY = 480;
                                                                                                                                                                                                        context.fillStyle = PALETTE.palacePillar;
                                                                                                                                                                                                        for (const px of [-60, -20, 20, 60]) {
                                                                                                                                                                                                            context.fillRect(px - 4, -74, 8, 58);
                                                                                                                                                                                                        }

                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                                        context.fillRect(0, railY, CANVAS_WIDTH, 7);
                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                                        context.fillRect(0, baseY - 10, CANVAS_WIDTH, 10);
                                                                                                                                                                                                        context.fillStyle = "rgba(38, 22, 18, 0.85)";
                                                                                                                                                                                                        context.fillRect(-52, -70, 104, 52);

                                                                                                                                                                                                        for (let x = 24; x < CANVAS_WIDTH; x += 48) {
                                                                                                                                                                                                            context.fillStyle = "#629481";
                                                                                                                                                                                                            context.fillRect(x - 5, railY + 7, 10, baseY - railY - 17);
                                                                                                                                                                                                        }
                                                                                                                                                                                                        context.fillStyle = "rgba(255, 224, 130, 0.85)";
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.ellipse(0, -48, 8, 11, 0, 0, Math.PI * 2);
                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                        for (let x = 74; x < CANVAS_WIDTH; x += 140) {
                                                                                                                                                                                                            context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                                            context.fillRect(x - 8, railY - 8, 16, baseY - railY + 8);
                                                                                                                                                                                                            context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                            context.arc(x, railY - 12, 5, 0, Math.PI * 2);
                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                        }
                                                                                                                                                                                                        drawCurvedRoof(context, 0, -74, 166, 28);
                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }

                                                                                                                                                                                                    for (const lantern of scene.lanterns) {
                                                                                                                                                                                                        drawStoneLantern(context, lantern.x, lantern.y);
                                                                                                                                                                                                    }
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

                                                                                                                                                                                                function drawStoneLantern(context, x, y) {
                                                                                                                                                                                                    const flicker = 0.78 + 0.22 * Math.sin(gameState.pulsePhase * 3 + x);
                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                    function drawCurvedRoof(context, cx, eaveY, span, height) {
                                                                                                                                                                                                        const half = span / 2;

                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                                        context.fillRect(x - 9, y + 10, 18, 10);
                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                        context.fillRect(x - 7, y - 6, 14, 16);
                                                                                                                                                                                                        context.fillStyle = PALETTE.palaceRoof;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(cx - half, eaveY);
                                                                                                                                                                                                        context.quadraticCurveTo(cx - half * 0.45, eaveY - height * 0.35, cx, eaveY - height);
                                                                                                                                                                                                        context.quadraticCurveTo(cx + half * 0.45, eaveY - height * 0.35, cx + half, eaveY);
                                                                                                                                                                                                        context.quadraticCurveTo(cx, eaveY + 6, cx - half, eaveY);
                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                        const glow = context.createRadialGradient(x, y + 2, 1, x, y + 2, 24);
                                                                                                                                                                                                        glow.addColorStop(0, `rgba(255, 232, 145, ${0.95 * flicker})`);
                                                                                                                                                                                                        glow.addColorStop(0.5, `rgba(255, 180, 70, ${0.4 * flicker})`);
                                                                                                                                                                                                        glow.addColorStop(1, "rgba(255, 180, 70, 0)");
                                                                                                                                                                                                        context.fillStyle = glow;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.arc(x, y + 2, 24, 0, Math.PI * 2);
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                        context.strokeStyle = PALETTE.palaceRoofTrim;
                                                                                                                                                                                                        context.lineWidth = 2.5;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(cx - half - 4, eaveY - 4);
                                                                                                                                                                                                        context.quadraticCurveTo(cx - half * 0.5, eaveY + 6, cx, eaveY + 3);
                                                                                                                                                                                                        context.quadraticCurveTo(cx + half * 0.5, eaveY + 6, cx + half + 4, eaveY - 4);
                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                    }

                                                                                                                                                                                                    context.fillStyle = "#ffeaa0";
                                                                                                                                                                                                    context.fillRect(x - 4, y - 3, 8, 10);
                                                                                                                                                                                                    function drawGoldenSunbeams(context) {
                                                                                                                                                                                                        context.save();
                                                                                                                                                                                                        const { x: sx, y: sy } = scene.sun;
                                                                                                                                                                                                        const sway = Math.sin(gameState.pulsePhase * 0.65) * 16;

                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(x - 14, y - 6);
                                                                                                                                                                                                        context.quadraticCurveTo(x, y - 18, x + 14, y - 6);
                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                        const beamTargets = [
                                                                                                                                                                                                            { x1: 160 + sway, x2: 330 + sway, phase: 0 },
                                                                                                                                                                                                            { x1: 390 - sway * 0.5, x2: 600 - sway * 0.5, phase: 1.4 },
                                                                                                                                                                                                            { x1: 640 + sway * 0.7, x2: 870 + sway * 0.7, phase: 2.8 }
                                                                                                                                                                                                        ];

                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    for (const beam of beamTargets) {
                                                                                                                                                                                                        const shimmer = 0.055 + 0.025 * Math.sin(gameState.pulsePhase * 1.1 + beam.phase);
                                                                                                                                                                                                        const grad = context.createLinearGradient(sx, sy, (beam.x1 + beam.x2) / 2, TERRACE_FLOOR_Y);
                                                                                                                                                                                                        grad.addColorStop(0, `rgba(255, 232, 148, ${shimmer * 2.2})`);
                                                                                                                                                                                                        grad.addColorStop(0.65, `rgba(255, 214, 112, ${shimmer})`);
                                                                                                                                                                                                        grad.addColorStop(1, "rgba(255, 214, 112, 0)");

                                                                                                                                                                                                        function drawGardenFoliage(context) {
                                                                                                                                                                                                            drawBambooCluster(context, 28, TERRACE_FLOOR_Y, 5, 1);
                                                                                                                                                                                                            drawBambooCluster(context, 932, TERRACE_FLOOR_Y, 5, -1);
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

                                                                                                                                                                                                    drawBonsaiTree(context, 62, TERRACE_FLOOR_Y);
                                                                                                                                                                                                    drawBonsaiTree(context, 902, TERRACE_FLOOR_Y);
                                                                                                                                                                                                }
                                                                                                                                                                                                function drawTerraceBalustrade(context) {
                                                                                                                                                                                                    const railY = 442;
                                                                                                                                                                                                    const baseY = 480;

                                                                                                                                                                                                    function drawBambooCluster(context, baseX, baseY, count, dir) {
                                                                                                                                                                                                        context.save();
                                                                                                                                                                                                        for (let i = 0; i < count; i++) {
                                                                                                                                                                                                            const bx = baseX + i * 7 * dir;
                                                                                                                                                                                                            const height = 160 + (i % 3) * 42;
                                                                                                                                                                                                            const bend = (i % 2 === 0 ? 1 : -0.5) * 10 * dir;
                                                                                                                                                                                                            context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                                            context.fillRect(0, railY, CANVAS_WIDTH, 7);
                                                                                                                                                                                                            context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                                            context.fillRect(0, baseY - 10, CANVAS_WIDTH, 10);

                                                                                                                                                                                                            context.strokeStyle = i % 2 === 0 ? "#2d7c58" : "#1f5b41";
                                                                                                                                                                                                            context.lineWidth = 4;
                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                            context.moveTo(bx, baseY);
                                                                                                                                                                                                            context.quadraticCurveTo(bx + bend * 0.5, baseY - height * 0.5, bx + bend, baseY - height);
                                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                                            for (let x = 24; x < CANVAS_WIDTH; x += 48) {
                                                                                                                                                                                                                context.fillStyle = "#629481";
                                                                                                                                                                                                                context.fillRect(x - 5, railY + 7, 10, baseY - railY - 17);
                                                                                                                                                                                                            }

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
                                                                                                                                                                                                    for (let x = 74; x < CANVAS_WIDTH; x += 140) {
                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                                        context.fillRect(x - 8, railY - 8, 16, baseY - railY + 8);
                                                                                                                                                                                                        context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.arc(x, railY - 12, 5, 0, Math.PI * 2);
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                    }

                                                                                                                                                                                                    function drawBonsaiTree(context, x, y) {
                                                                                                                                                                                                        context.save();
                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                        context.fillRect(x - 22, y - 18, 44, 18);
                                                                                                                                                                                                        context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                        context.fillRect(x - 24, y - 21, 48, 4);
                                                                                                                                                                                                        for (const lantern of scene.lanterns) {
                                                                                                                                                                                                            drawStoneLantern(context, lantern.x, lantern.y);
                                                                                                                                                                                                        }
                                                                                                                                                                                                    }

                                                                                                                                                                                                    context.strokeStyle = "#4d3326";
                                                                                                                                                                                                    context.lineWidth = 6;
                                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.moveTo(x, y - 21);
                                                                                                                                                                                                    context.bezierCurveTo(x - 12, y - 42, x + 14, y - 55, x - 4, y - 72);
                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                    function drawStoneLantern(context, x, y) {
                                                                                                                                                                                                        const flicker = 0.78 + 0.22 * Math.sin(gameState.pulsePhase * 3 + x);
                                                                                                                                                                                                        context.save();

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
                                                                                                                                                                                                            context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                                            context.fillRect(x - 9, y + 10, 18, 10);
                                                                                                                                                                                                            context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                            context.fillRect(x - 7, y - 6, 14, 16);

                                                                                                                                                                                                            context.fillStyle = "#38a376";
                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                            context.ellipse(pad.px, pad.py - 3, pad.rx * 0.78, pad.ry * 0.65, 0, 0, Math.PI * 2);
                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                        }
                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    const glow = context.createRadialGradient(x, y + 2, 1, x, y + 2, 24);
                                                                                                                                                                                                    glow.addColorStop(0, `rgba(255, 232, 145, ${0.95 * flicker})`);
                                                                                                                                                                                                    glow.addColorStop(0.5, `rgba(255, 180, 70, ${0.4 * flicker})`);
                                                                                                                                                                                                    glow.addColorStop(1, "rgba(255, 180, 70, 0)");
                                                                                                                                                                                                    context.fillStyle = glow;
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.arc(x, y + 2, 24, 0, Math.PI * 2);
                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                    function drawTerraceFloorAndPool(context) {
                                                                                                                                                                                                        const floorGrad = context.createLinearGradient(0, TERRACE_FLOOR_Y, 0, 548);
                                                                                                                                                                                                        floorGrad.addColorStop(0, "#46806c");
                                                                                                                                                                                                        floorGrad.addColorStop(1, "#1e4438");
                                                                                                                                                                                                        context.fillStyle = floorGrad;
                                                                                                                                                                                                        context.fillRect(0, TERRACE_FLOOR_Y, CANVAS_WIDTH, 32);
                                                                                                                                                                                                        context.fillStyle = "#ffeaa0";
                                                                                                                                                                                                        context.fillRect(x - 4, y - 3, 8, 10);

                                                                                                                                                                                                        context.strokeStyle = "rgba(229, 190, 99, 0.25)";
                                                                                                                                                                                                        context.lineWidth = 1.5;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(0, TERRACE_FLOOR_Y);
                                                                                                                                                                                                        context.lineTo(CANVAS_WIDTH, TERRACE_FLOOR_Y);
                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                        context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(x - 14, y - 6);
                                                                                                                                                                                                        context.quadraticCurveTo(x, y - 18, x + 14, y - 6);
                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                        for (let x = 60; x < CANVAS_WIDTH; x += 80) {
                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                            context.moveTo(x, TERRACE_FLOOR_Y);
                                                                                                                                                                                                            context.lineTo(x - 18, 548);
                                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                                        }
                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }

                                                                                                                                                                                                    const poolGrad = context.createLinearGradient(0, 548, 0, CANVAS_HEIGHT);
                                                                                                                                                                                                    poolGrad.addColorStop(0, "#0f3331");
                                                                                                                                                                                                    poolGrad.addColorStop(0.5, "#164642");
                                                                                                                                                                                                    poolGrad.addColorStop(1, "#091f1e");
                                                                                                                                                                                                    context.fillStyle = poolGrad;
                                                                                                                                                                                                    context.fillRect(0, 548, CANVAS_WIDTH, CANVAS_HEIGHT - 548);
                                                                                                                                                                                                    function drawGardenFoliage(context) {
                                                                                                                                                                                                        drawBambooCluster(context, 28, TERRACE_FLOOR_Y, 5, 1);
                                                                                                                                                                                                        drawBambooCluster(context, 932, TERRACE_FLOOR_Y, 5, -1);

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
                                                                                                                                                                                                        drawBonsaiTree(context, 62, TERRACE_FLOOR_Y);
                                                                                                                                                                                                        drawBonsaiTree(context, 902, TERRACE_FLOOR_Y);
                                                                                                                                                                                                    }

                                                                                                                                                                                                    for (const lotus of scene.lotuses) {
                                                                                                                                                                                                        drawLotus(context, lotus);
                                                                                                                                                                                                    }
                                                                                                                                                                                                }
                                                                                                                                                                                                function drawBambooCluster(context, baseX, baseY, count, dir) {
                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                    for (let i = 0; i < count; i++) {
                                                                                                                                                                                                        const bx = baseX + i * 7 * dir;
                                                                                                                                                                                                        const height = 160 + (i % 3) * 42;
                                                                                                                                                                                                        const bend = (i % 2 === 0 ? 1 : -0.5) * 10 * dir + Math.sin(gameState.pulsePhase + i) * 2;

                                                                                                                                                                                                        function drawLotus(context, lotus) {
                                                                                                                                                                                                            const bob = Math.sin(gameState.pulsePhase * 1.1 + lotus.phase) * 1.5;
                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                            context.translate(lotus.x, lotus.y + bob);
                                                                                                                                                                                                            context.scale(lotus.scale, lotus.scale);
                                                                                                                                                                                                            context.strokeStyle = i % 2 === 0 ? "#2d7c58" : "#1f5b41";
                                                                                                                                                                                                            context.lineWidth = 4;
                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                            context.moveTo(bx, baseY);
                                                                                                                                                                                                            context.quadraticCurveTo(bx + bend * 0.5, baseY - height * 0.5, bx + bend, baseY - height);
                                                                                                                                                                                                            context.stroke();

                                                                                                                                                                                                            context.fillStyle = "#227556";
                                                                                                                                                                                                            context.fillStyle = "#3ba173";
                                                                                                                                                                                                            for (let s = 0.45; s <= 0.95; s += 0.25) {
                                                                                                                                                                                                                const lx = bx + bend * s;
                                                                                                                                                                                                                const ly = baseY - height * s;
                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                context.ellipse(0, 4, 22, 7, 0, 0.25, Math.PI * 1.9);
                                                                                                                                                                                                                context.lineTo(0, 4);
                                                                                                                                                                                                                context.closePath();
                                                                                                                                                                                                                context.ellipse(lx + 9 * dir, ly, 10, 3.2, 0.3 * dir, 0, Math.PI * 2);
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
                                                                                                                                                                                                                context.ellipse(lx - 7 * dir, ly - 5, 9, 2.8, -0.4 * dir, 0, Math.PI * 2);
                                                                                                                                                                                                                context.fill();

                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                            }
                                                                                                                                                                                                        }
                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }

                                                                                                                                                                                                    function drawJadePlatforms(context) {
                                                                                                                                                                                                        for (const plat of scene.platforms) {
                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                            function drawBonsaiTree(context, x, y) {
                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                                context.fillRect(x - 22, y - 18, 44, 18);
                                                                                                                                                                                                                context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                context.fillRect(x - 24, y - 21, 48, 4);

                                                                                                                                                                                                                if (!plat.floating && plat.pedestalHeight > 0) {
                                                                                                                                                                                                                    const colWidth = plat.width * 0.56;
                                                                                                                                                                                                                    const colX = plat.x + (plat.width - colWidth) / 2;
                                                                                                                                                                                                                    const colY = plat.y + plat.height;
                                                                                                                                                                                                                    context.strokeStyle = "#4d3326";
                                                                                                                                                                                                                    context.lineWidth = 6;
                                                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                    context.moveTo(x, y - 21);
                                                                                                                                                                                                                    context.bezierCurveTo(x - 12, y - 42, x + 14, y - 55, x - 4, y - 72);
                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                    const colGrad = context.createLinearGradient(colX, colY, colX + colWidth, colY);
                                                                                                                                                                                                                    colGrad.addColorStop(0, "#173c31");
                                                                                                                                                                                                                    colGrad.addColorStop(0.5, "#2b6b57");
                                                                                                                                                                                                                    colGrad.addColorStop(1, "#133229");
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

                                                                                                                                                                                                                        context.fillStyle = colGrad;
                                                                                                                                                                                                                        context.fillRect(colX, colY, colWidth, TERRACE_FLOOR_Y - colY);
                                                                                                                                                                                                                        context.fillStyle = "#38a376";
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.ellipse(pad.px, pad.py - 3, pad.rx * 0.78, pad.ry * 0.65, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                    }
                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                }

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
                                                                                                                                                                                                            function drawTerraceFloorAndPool(context) {
                                                                                                                                                                                                                const floorGrad = context.createLinearGradient(0, TERRACE_FLOOR_Y, 0, 548);
                                                                                                                                                                                                                floorGrad.addColorStop(0, "#46806c");
                                                                                                                                                                                                                floorGrad.addColorStop(1, "#1e4438");
                                                                                                                                                                                                                context.fillStyle = floorGrad;
                                                                                                                                                                                                                context.fillRect(0, TERRACE_FLOOR_Y, CANVAS_WIDTH, 32);

                                                                                                                                                                                                                const slabGrad = context.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
                                                                                                                                                                                                                slabGrad.addColorStop(0, PALETTE.jadeLight);
                                                                                                                                                                                                                slabGrad.addColorStop(0.25, PALETTE.jadeMid);
                                                                                                                                                                                                                slabGrad.addColorStop(1, PALETTE.jadeDark);
                                                                                                                                                                                                                context.strokeStyle = "rgba(229, 190, 99, 0.25)";
                                                                                                                                                                                                                context.lineWidth = 1.5;
                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                context.moveTo(0, TERRACE_FLOOR_Y);
                                                                                                                                                                                                                context.lineTo(CANVAS_WIDTH, TERRACE_FLOOR_Y);
                                                                                                                                                                                                                context.stroke();

                                                                                                                                                                                                                context.fillStyle = slabGrad;
                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                context.roundRect(plat.x, plat.y, plat.width, plat.height, 6);
                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                for (let x = 60; x < CANVAS_WIDTH; x += 80) {
                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                    context.moveTo(x, TERRACE_FLOOR_Y);
                                                                                                                                                                                                                    context.lineTo(x - 18, 548);
                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                }

                                                                                                                                                                                                                context.strokeStyle = "rgba(255, 230, 148, 0.72)";
                                                                                                                                                                                                                context.lineWidth = 2;
                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                context.moveTo(plat.x + 6, plat.y + 1);
                                                                                                                                                                                                                context.lineTo(plat.x + plat.width - 6, plat.y + 1);
                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                const poolGrad = context.createLinearGradient(0, 548, 0, CANVAS_HEIGHT);
                                                                                                                                                                                                                poolGrad.addColorStop(0, "#0f3331");
                                                                                                                                                                                                                poolGrad.addColorStop(0.5, "#164642");
                                                                                                                                                                                                                poolGrad.addColorStop(1, "#091f1e");
                                                                                                                                                                                                                context.fillStyle = poolGrad;
                                                                                                                                                                                                                context.fillRect(0, 548, CANVAS_WIDTH, CANVAS_HEIGHT - 548);

                                                                                                                                                                                                                context.strokeStyle = PALETTE.jadeInlay;
                                                                                                                                                                                                                context.lineWidth = 1.5;
                                                                                                                                                                                                                context.strokeRect(plat.x + 8, plat.y + 6, plat.width - 16, plat.height - 12);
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
                                                                                                                                                                                                            }
                                                                                                                                                                                                        }
                                                                                                                                                                                                        for (const lotus of scene.lotuses) {
                                                                                                                                                                                                            drawLotus(context, lotus);
                                                                                                                                                                                                        }
                                                                                                                                                                                                    }

                                                                                                                                                                                                    function drawCounterweights(context) {
                                                                                                                                                                                                        for (const cw of scene.counterweights) {
                                                                                                                                                                                                            const drawX = cw.x - cw.width / 2 + cw.shakeX;
                                                                                                                                                                                                            const drawY = cw.y;
                                                                                                                                                                                                            function drawLotus(context, lotus) {
                                                                                                                                                                                                                const bob = Math.sin(gameState.pulsePhase * 1.1 + lotus.phase) * 1.5;
                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                context.translate(lotus.x, lotus.y + bob);
                                                                                                                                                                                                                context.scale(lotus.scale, lotus.scale);

                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                context.fillStyle = "#227556";
                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                context.ellipse(0, 4, 22, 7, 0, 0.25, Math.PI * 1.9);
                                                                                                                                                                                                                context.lineTo(0, 4);
                                                                                                                                                                                                                context.closePath();
                                                                                                                                                                                                                context.fill();

                                                                                                                                                                                                                // Suspension chain when attached (not snapped/falling or resting)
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

                                                                                                                                                                                                                // Warning drop-zone shadow on landing surface when cracking or falling
                                                                                                                                                                                                                if (cw.state === "CRACKING" || cw.state === "FALLING") {
                                                                                                                                                                                                                    const warnAlpha = cw.state === "FALLING" ? 0.5 : 0.2 + cw.crackProgress * 0.35;
                                                                                                                                                                                                                    context.fillStyle = `rgba(255, 110, 74, ${warnAlpha})`;
                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                    context.ellipse(cw.x, cw.landingY - 2, cw.width * 0.55, 4.5, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                }
                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                            }

                                                                                                                                                                                                            // Carved imperial stone counterweight block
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
                                                                                                                                                                                                            function drawJadePlatforms(context) {
                                                                                                                                                                                                                for (const plat of scene.platforms) {
                                                                                                                                                                                                                    context.save();

                                                                                                                                                                                                                    // Inner bronze seal ring
                                                                                                                                                                                                                    context.strokeStyle = "rgba(229, 190, 99, 0.35)";
                                                                                                                                                                                                                    context.lineWidth = 1.5;
                                                                                                                                                                                                                    context.strokeRect(drawX + 6, drawY + 6, cw.width - 12, cw.height - 12);
                                                                                                                                                                                                                    if (!plat.floating && plat.pedestalHeight > 0) {
                                                                                                                                                                                                                        const colWidth = plat.width * 0.56;
                                                                                                                                                                                                                        const colX = plat.x + (plat.width - colWidth) / 2;
                                                                                                                                                                                                                        const colY = plat.y + plat.height;

                                                                                                                                                                                                                        // Glowing fissure cracks when cracking / fallen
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
                                                                                                                                                                                                                        const colGrad = context.createLinearGradient(colX, colY, colX + colWidth, colY);
                                                                                                                                                                                                                        colGrad.addColorStop(0, "#173c31");
                                                                                                                                                                                                                        colGrad.addColorStop(0.5, "#2b6b57");
                                                                                                                                                                                                                        colGrad.addColorStop(1, "#133229");

                                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                                    }
                                                                                                                                                                                                                }
                                                                                                                                                                                                                context.fillStyle = colGrad;
                                                                                                                                                                                                                context.fillRect(colX, colY, colWidth, TERRACE_FLOOR_Y - colY);

                                                                                                                                                                                                                function drawShadowHazard(context) {
                                                                                                                                                                                                                    context.save();

                                                                                                                                                                                                                    // Spectral ribbon showing the 3-second recorded trail behind the shadow
                                                                                                                                                                                                                    const trail = shadowHazard.trail;
                                                                                                                                                                                                                    if (trail.length > 2) {
                                                                                                                                                                                                                        context.strokeStyle = "rgba(145, 76, 210, 0.24)";
                                                                                                                                                                                                                        context.lineWidth = 6;
                                                                                                                                                                                                                        context.lineCap = "round";
                                                                                                                                                                                                                        context.lineJoin = "round";
                                                                                                                                                                                                                        context.strokeStyle = "rgba(92, 226, 176, 0.18)";
                                                                                                                                                                                                                        context.lineWidth = 1;
                                                                                                                                                                                                                        for (let fx = colX + 16; fx < colX + colWidth - 8; fx += 18) {
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            for (let i = 0; i < trail.length; i += 2) {
                                                                                                                                                                                                                                const pt = trail[i];
                                                                                                                                                                                                                                if (i === 0) {
                                                                                                                                                                                                                                    context.moveTo(pt.x, pt.y - 18);
                                                                                                                                                                                                                                } else {
                                                                                                                                                                                                                                    context.lineTo(pt.x, pt.y - 18);
                                                                                                                                                                                                                                }
                                                                                                                                                                                                                            }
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

                                                                                                                                                                                                                    if (!shadowHazard.active) {
                                                                                                                                                                                                                        // Countdown telegraph before shadow awakens at 3.0s
                                                                                                                                                                                                                        const remaining = Math.max(0, HAZARD_CONFIG.shadowDelaySeconds - gameState.elapsedTime);
                                                                                                                                                                                                                        const pulse = 0.45 + 0.35 * Math.sin(gameState.pulsePhase * 4);
                                                                                                                                                                                                                        context.strokeStyle = `rgba(190, 110, 255, ${pulse})`;
                                                                                                                                                                                                                        context.lineWidth = 2;
                                                                                                                                                                                                                        context.setLineDash([4, 4]);
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.arc(shadowHazard.x, shadowHazard.y - 22, 22, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                        context.setLineDash([]);
                                                                                                                                                                                                                        const slabGrad = context.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
                                                                                                                                                                                                                        slabGrad.addColorStop(0, PALETTE.jadeLight);
                                                                                                                                                                                                                        slabGrad.addColorStop(0.25, PALETTE.jadeMid);
                                                                                                                                                                                                                        slabGrad.addColorStop(1, PALETTE.jadeDark);

                                                                                                                                                                                                                        context.fillStyle = "#e0b3ff";
                                                                                                                                                                                                                        context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                        context.textAlign = "center";
                                                                                                                                                                                                                        context.fillText(`Shadow ${remaining.toFixed(1)}s`, shadowHazard.x, shadowHazard.y - 50);
                                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                                        return;
                                                                                                                                                                                                                    }
                                                                                                                                                                                                                    context.fillStyle = slabGrad;
                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                    context.roundRect(plat.x, plat.y, plat.width, plat.height, 6);
                                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                                    // Active Trailing Shadow Stalker
                                                                                                                                                                                                                    const hover = Math.sin(gameState.pulsePhase * 4) * 2;
                                                                                                                                                                                                                    context.translate(shadowHazard.x, shadowHazard.y + hover);
                                                                                                                                                                                                                    context.strokeStyle = "rgba(255, 230, 148, 0.72)";
                                                                                                                                                                                                                    context.lineWidth = 2;
                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                    context.moveTo(plat.x + 6, plat.y + 1);
                                                                                                                                                                                                                    context.lineTo(plat.x + plat.width - 6, plat.y + 1);
                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                    const aura = context.createRadialGradient(0, -22, 4, 0, -22, 34);
                                                                                                                                                                                                                    aura.addColorStop(0, "rgba(156, 72, 224, 0.65)");
                                                                                                                                                                                                                    aura.addColorStop(0.6, "rgba(62, 16, 98, 0.35)");
                                                                                                                                                                                                                    aura.addColorStop(1, "rgba(25, 6, 40, 0)");
                                                                                                                                                                                                                    context.fillStyle = aura;
                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                    context.arc(0, -22, 34, 0, Math.PI * 2);
                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                    context.strokeStyle = PALETTE.jadeInlay;
                                                                                                                                                                                                                    context.lineWidth = 1.5;
                                                                                                                                                                                                                    context.strokeRect(plat.x + 8, plat.y + 6, plat.width - 16, plat.height - 12);

                                                                                                                                                                                                                    context.scale(shadowHazard.facing, 1);
                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                }
                                                                                                                                                                                                            }

                                                                                                                                                                                                            // Dark ink-shadow silhouette
                                                                                                                                                                                                            context.fillStyle = "rgba(18, 8, 28, 0.9)";
                                                                                                                                                                                                            context.strokeStyle = "rgba(202, 130, 255, 0.7)";
                                                                                                                                                                                                            context.lineWidth = 1.5;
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
                                                                                                                                                                                                                        context.moveTo(-11, -28);
                                                                                                                                                                                                                        context.lineTo(11, -28);
                                                                                                                                                                                                                        context.lineTo(14, -4);
                                                                                                                                                                                                                        context.lineTo(-14, -4);
                                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                        context.moveTo(cw.x, 48);
                                                                                                                                                                                                                        context.lineTo(cw.x + cw.shakeX, drawY);
                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                        context.setLineDash([]);
                                                                                                                                                                                                                    }

                                                                                                                                                                                                                    if (cw.state === "CRACKING" || cw.state === "FALLING") {
                                                                                                                                                                                                                        const warnAlpha = cw.state === "FALLING" ? 0.5 : 0.2 + cw.crackProgress * 0.35;
                                                                                                                                                                                                                        context.fillStyle = `rgba(255, 110, 74, ${warnAlpha})`;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.arc(0, -34, 8.5, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.ellipse(cw.x, cw.landingY - 2, cw.width * 0.55, 4.5, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                    }

                                                                                                                                                                                                                    // Glowing violet-crimson shadow eye
                                                                                                                                                                                                                    context.fillStyle = "#ff7be5";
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
                                                                                                                                                                                                                        context.arc(3.5, -34, 2, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                        context.moveTo(drawX + cw.width * 0.25, drawY + 2);
                                                                                                                                                                                                                        context.lineTo(drawX + cw.width * 0.48, drawY + cw.height * 0.45);
                                                                                                                                                                                                                        context.lineTo(drawX + cw.width * 0.72, drawY + cw.height * 0.78);
                                                                                                                                                                                                                        context.moveTo(drawX + cw.width * 0.48, drawY + cw.height * 0.45);
                                                                                                                                                                                                                        context.lineTo(drawX + cw.width * 0.22, drawY + cw.height * 0.76);
                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                    }

                                                                                                                                                                                                                    context.restore();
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

                                                                                                                                                                                                                function drawSolarReceivers(context) {
                                                                                                                                                                                                                    for (const rec of scene.receivers) {
                                                                                                                                                                                                                        const pulse = 0.5 + 0.5 * Math.sin(gameState.pulsePhase * 2 + rec.x * 0.02);
                                                                                                                                                                                                                        context.save();
                                                                                                                                                                                                                        context.translate(rec.x, rec.y);
                                                                                                                                                                                                                        if (!shadowHazard.active) {
                                                                                                                                                                                                                            const remaining = Math.max(0, HAZARD_CONFIG.shadowDelaySeconds - gameState.elapsedTime);
                                                                                                                                                                                                                            const pulse = 0.45 + 0.35 * Math.sin(gameState.pulsePhase * 4);
                                                                                                                                                                                                                            context.strokeStyle = `rgba(190, 110, 255, ${pulse})`;
                                                                                                                                                                                                                            context.lineWidth = 2;
                                                                                                                                                                                                                            context.setLineDash([4, 4]);
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.arc(shadowHazard.x, shadowHazard.y - 22, 22, 0, Math.PI * 2);
                                                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                                                            context.setLineDash([]);

                                                                                                                                                                                                                            if (rec.isActive && rec.activationAnim > 0 && rec.activationAnim < 1) {
                                                                                                                                                                                                                                const waveRadius = rec.radius + rec.activationAnim * 68;
                                                                                                                                                                                                                                const waveAlpha = (1 - rec.activationAnim) * 0.85;
                                                                                                                                                                                                                                context.strokeStyle = `rgba(148, 255, 224, ${waveAlpha})`;
                                                                                                                                                                                                                                context.lineWidth = 3.5 * (1 - rec.activationAnim) + 1;
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.arc(0, -4, waveRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                            context.fillStyle = "#e0b3ff";
                                                                                                                                                                                                                            context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                            context.textAlign = "center";
                                                                                                                                                                                                                            context.fillText(`Shadow ${remaining.toFixed(1)}s`, shadowHazard.x, shadowHazard.y - 50);
                                                                                                                                                                                                                            context.restore();
                                                                                                                                                                                                                            return;
                                                                                                                                                                                                                        }

                                                                                                                                                                                                                        context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.moveTo(-22, 34);
                                                                                                                                                                                                                        context.lineTo(-15, 16);
                                                                                                                                                                                                                        context.lineTo(15, 16);
                                                                                                                                                                                                                        context.lineTo(22, 34);
                                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                        const hover = Math.sin(gameState.pulsePhase * 4) * 2;
                                                                                                                                                                                                                        context.translate(shadowHazard.x, shadowHazard.y + hover);

                                                                                                                                                                                                                        context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                        context.fillRect(-17, 13, 34, 5);
                                                                                                                                                                                                                        const aura = context.createRadialGradient(0, -22, 4, 0, -22, 34);
                                                                                                                                                                                                                        aura.addColorStop(0, "rgba(156, 72, 224, 0.65)");
                                                                                                                                                                                                                        aura.addColorStop(0.6, "rgba(62, 16, 98, 0.35)");
                                                                                                                                                                                                                        aura.addColorStop(1, "rgba(25, 6, 40, 0)");
                                                                                                                                                                                                                        context.fillStyle = aura;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.arc(0, -22, 34, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                                        const auraRadius = rec.radius + (rec.isActive ? 34 : rec.isLit ? 22 : 14) + pulse * 4;
                                                                                                                                                                                                                        const aura = context.createRadialGradient(0, -4, 4, 0, -4, auraRadius);
                                                                                                                                                                                                                        const greenAlpha = rec.isActive ? 0.92 : rec.isLit ? 0.72 : 0.34 + rec.charge * 0.4;
                                                                                                                                                                                                                        aura.addColorStop(0, `rgba(92, 226, 176, ${greenAlpha})`);
                                                                                                                                                                                                                        aura.addColorStop(0.55, rec.isLit || rec.isActive ? "rgba(255, 232, 135, 0.5)" : "rgba(255, 220, 120, 0.14)");
                                                                                                                                                                                                                        aura.addColorStop(1, "rgba(92, 226, 176, 0)");
                                                                                                                                                                                                                        context.fillStyle = aura;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.arc(0, -4, auraRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                        context.scale(shadowHazard.facing, 1);

                                                                                                                                                                                                                        context.strokeStyle = rec.isActive ? "#ffffff" : PALETTE.goldBright;
                                                                                                                                                                                                                        context.lineWidth = rec.isActive ? 3.5 : 3;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.arc(0, -4, rec.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.stroke();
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

                                                                                                                                                                                                                        for (let i = 0; i < 4; i++) {
                                                                                                                                                                                                                            const spin = rec.isActive ? gameState.pulsePhase * 0.7 : rec.isLit ? gameState.pulsePhase * 0.4 : 0;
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
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.arc(0, -34, 8.5, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                        context.stroke();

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
                                                                                                                                                                                                                        context.fillStyle = "#ff7be5";
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.arc(3.5, -34, 2, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                                        if (rec.charge > 0) {
                                                                                                                                                                                                                            context.strokeStyle = rec.isActive ? "#94ffe0" : "#fff1a8";
                                                                                                                                                                                                                            context.lineWidth = 3.2;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.arc(0, -4, rec.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rec.charge);
                                                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                                                        }
                                                                                                                                                                                                                        context.restore();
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
                                                                                                                                                                                                                    function drawSolarReceivers(context) {
                                                                                                                                                                                                                        for (const rec of scene.receivers) {
                                                                                                                                                                                                                            const pulse = 0.5 + 0.5 * Math.sin(gameState.pulsePhase * 2 + rec.x * 0.02);
                                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                                            context.translate(rec.x, rec.y);

                                                                                                                                                                                                                            if (rec.isPlayerTouching) {
                                                                                                                                                                                                                                context.strokeStyle = "rgba(92, 226, 176, 0.9)";
                                                                                                                                                                                                                                context.lineWidth = 2;
                                                                                                                                                                                                                                context.setLineDash([5, 4]);
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.arc(0, -2, rec.radius + 12, 0, Math.PI * 2);
                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                                context.setLineDash([]);
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                            // Receiver activation animation: ascending jade pillar & twin shockwaves
                                                                                                                                                                                                                            if (rec.isActive && rec.activationAnim > 0 && rec.activationAnim < 1) {
                                                                                                                                                                                                                                const pillarAlpha = (1 - rec.activationAnim) * 0.45;
                                                                                                                                                                                                                                const pillarGrad = context.createLinearGradient(0, 10, 0, -220);
                                                                                                                                                                                                                                pillarGrad.addColorStop(0, `rgba(148, 255, 224, ${pillarAlpha})`);
                                                                                                                                                                                                                                pillarGrad.addColorStop(1, "rgba(148, 255, 224, 0)");
                                                                                                                                                                                                                                context.fillStyle = pillarGrad;
                                                                                                                                                                                                                                context.fillRect(-16, -220, 32, 230);

                                                                                                                                                                                                                                context.restore();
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
                                                                                                                                                                                                                            context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.moveTo(-22, 34);
                                                                                                                                                                                                                            context.lineTo(-15, 16);
                                                                                                                                                                                                                            context.lineTo(15, 16);
                                                                                                                                                                                                                            context.lineTo(22, 34);
                                                                                                                                                                                                                            context.closePath();
                                                                                                                                                                                                                            context.fill();

                                                                                                                                                                                                                            function drawParabolicMirrors(context) {
                                                                                                                                                                                                                                for (const mirror of scene.mirrors) {
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.translate(mirror.x, mirror.y);
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                                    context.fillRect(-17, 13, 34, 5);

                                                                                                                                                                                                                                    context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(-18, 30);
                                                                                                                                                                                                                                    context.lineTo(-10, 14);
                                                                                                                                                                                                                                    context.lineTo(10, 14);
                                                                                                                                                                                                                                    context.lineTo(18, 30);
                                                                                                                                                                                                                                    context.closePath();
                                                                                                                                                                                                                                    context.fill();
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

                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                                    context.fillRect(-13, 26, 26, 4);
                                                                                                                                                                                                                                    // Orbital rune ring when active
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

                                                                                                                                                                                                                                    context.strokeStyle = mirror.isPlayerTouching
                                                                                                                                                                                                                                        ? "rgba(255, 230, 148, 0.55)"
                                                                                                                                                                                                                                        : "rgba(229, 190, 99, 0.2)";
                                                                                                                                                                                                                                    context.lineWidth = 1.5;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(0, 0, mirror.aperture + 4, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    context.strokeStyle = rec.isActive ? "#ffffff" : PALETTE.goldBright;
                                                                                                                                                                                                                                    context.lineWidth = rec.isActive ? 3.5 : 3;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(0, -4, rec.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldDark;
                                                                                                                                                                                                                                    context.lineWidth = 4;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(0, 16);
                                                                                                                                                                                                                                    context.lineTo(0, 0);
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

                                                                                                                                                                                                                                    context.rotate(mirror.angle);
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

                                                                                                                                                                                                                                    const { aperture, focalLength, vertexOffset } = mirror;
                                                                                                                                                                                                                                    if (rec.charge > 0) {
                                                                                                                                                                                                                                        context.strokeStyle = rec.isActive ? "#94ffe0" : "#fff1a8";
                                                                                                                                                                                                                                        context.lineWidth = 3.2;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.arc(0, -4, rec.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rec.charge);
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                    context.lineWidth = 8;
                                                                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                                                                    context.lineJoin = "round";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -3);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    context.fillStyle = rec.isActive ? "#94ffe0" : PALETTE.goldBright;
                                                                                                                                                                                                                                    context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                    context.textAlign = "center";
                                                                                                                                                                                                                                    const statusSuffix = rec.isActive
                                                                                                                                                                                                                                        ? "ON"
                                                                                                                                                                                                                                        : rec.isLit
                                                                                                                                                                                                                                            ? `${Math.round(rec.charge * 100)}%`
                                                                                                                                                                                                                                            : `${rec.title} (${rec.requiredBounces}x)`;
                                                                                                                                                                                                                                    context.fillText(`${rec.label} • ${statusSuffix}`, 0, 44);

                                                                                                                                                                                                                                    context.strokeStyle = mirror.isLit ? PALETTE.goldBright : PALETTE.goldMid;
                                                                                                                                                                                                                                    context.lineWidth = 5;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -1.2);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    if (rec.isPlayerTouching) {
                                                                                                                                                                                                                                        context.strokeStyle = "rgba(92, 226, 176, 0.9)";
                                                                                                                                                                                                                                        context.lineWidth = 2;
                                                                                                                                                                                                                                        context.setLineDash([5, 4]);
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.arc(0, -2, rec.radius + 12, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                        context.setLineDash([]);
                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                    const specGrad = context.createLinearGradient(0, -aperture, 0, aperture);
                                                                                                                                                                                                                                    specGrad.addColorStop(0, "#9be8d8");
                                                                                                                                                                                                                                    specGrad.addColorStop(0.5, "#ffffff");
                                                                                                                                                                                                                                    specGrad.addColorStop(1, "#79d8c4");
                                                                                                                                                                                                                                    context.strokeStyle = specGrad;
                                                                                                                                                                                                                                    context.lineWidth = 2.8;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    traceParabolicCurvePath(context, aperture - 1, focalLength, vertexOffset, 0.4);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                }
                                                                                                                                                                                                                            }

                                                                                                                                                                                                                            context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                            context.lineWidth = 2;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.moveTo(-vertexOffset + 1, 0);
                                                                                                                                                                                                                            context.lineTo(14, 0);
                                                                                                                                                                                                                            context.stroke();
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

                                                                                                                                                                                                                            context.fillStyle = mirror.isLit ? "#fff6bd" : PALETTE.jadeLight;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.arc(15, 0, 3.5, 0, Math.PI * 2);
                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                            function drawParabolicMirrors(context) {
                                                                                                                                                                                                                                for (const mirror of scene.mirrors) {
                                                                                                                                                                                                                                    const renderAngle = mirror.visualAngle !== undefined ? mirror.visualAngle : mirror.angle;
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.translate(mirror.x, mirror.y);

                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(-vertexOffset, 0, 4, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(-18, 30);
                                                                                                                                                                                                                                    context.lineTo(-10, 14);
                                                                                                                                                                                                                                    context.lineTo(10, 14);
                                                                                                                                                                                                                                    context.lineTo(18, 30);
                                                                                                                                                                                                                                    context.closePath();
                                                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                                    context.fillRect(-13, 26, 26, 4);

                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.translate(mirror.x, mirror.y);
                                                                                                                                                                                                                                    context.fillStyle = mirror.isPlayerTouching ? "#fff6bd" : PALETTE.goldBright;
                                                                                                                                                                                                                                    context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                    context.textAlign = "center";
                                                                                                                                                                                                                                    const deg = Math.round((mirror.angle * 180) / Math.PI);
                                                                                                                                                                                                                                    context.fillText(`${mirror.label} ${deg}°`, 0, 41);
                                                                                                                                                                                                                                    // Animated gimbal gear ring & ticks (mirror rotation animation)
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
                                                                                                                                                                                                                                // Active rotation sweep indicator arc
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

                                                                                                                                                                                                                                function drawLightRays(context) {
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldDark;
                                                                                                                                                                                                                                    context.lineWidth = 4;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(0, 16);
                                                                                                                                                                                                                                    context.lineTo(0, 0);
                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                    for (const seg of focusSubRaySegments) {
                                                                                                                                                                                                                                        context.strokeStyle = "rgba(255, 224, 128, 0.2)";
                                                                                                                                                                                                                                        context.lineWidth = 1.6;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                        context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                    context.rotate(renderAngle);

                                                                                                                                                                                                                                    for (const seg of lightRaySegments) {
                                                                                                                                                                                                                                        context.strokeStyle = "rgba(255, 214, 96, 0.24)";
                                                                                                                                                                                                                                        context.lineWidth = 12;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                        context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                        const { aperture, focalLength, vertexOffset } = mirror;

                                                                                                                                                                                                                                        context.strokeStyle = "rgba(255, 234, 142, 0.78)";
                                                                                                                                                                                                                                        context.lineWidth = 4.5;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                        context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                        context.strokeStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                        context.lineWidth = 8;
                                                                                                                                                                                                                                        context.lineCap = "round";
                                                                                                                                                                                                                                        context.lineJoin = "round";
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -3);
                                                                                                                                                                                                                                        context.stroke();

                                                                                                                                                                                                                                        context.strokeStyle = "#fffde8";
                                                                                                                                                                                                                                        context.lineWidth = 1.8;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                        context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                        context.strokeStyle = mirror.isLit ? PALETTE.goldBright : PALETTE.goldMid;
                                                                                                                                                                                                                                        context.lineWidth = 5;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -1.2);
                                                                                                                                                                                                                                        context.stroke();

                                                                                                                                                                                                                                        const segLen = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
                                                                                                                                                                                                                                        if (segLen > 12) {
                                                                                                                                                                                                                                            const ux = (seg.x2 - seg.x1) / segLen;
                                                                                                                                                                                                                                            const uy = (seg.y2 - seg.y1) / segLen;
                                                                                                                                                                                                                                            const spacing = 52;
                                                                                                                                                                                                                                            const travelOffset = (gameState.pulsePhase * 70) % spacing;
                                                                                                                                                                                                                                            const specGrad = context.createLinearGradient(0, -aperture, 0, aperture);
                                                                                                                                                                                                                                            specGrad.addColorStop(0, "#9be8d8");
                                                                                                                                                                                                                                            specGrad.addColorStop(0.5, "#ffffff");
                                                                                                                                                                                                                                            specGrad.addColorStop(1, "#79d8c4");
                                                                                                                                                                                                                                            context.strokeStyle = specGrad;
                                                                                                                                                                                                                                            context.lineWidth = mirror.isLit ? 3.4 : 2.8;
                                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                                            traceParabolicCurvePath(context, aperture - 1, focalLength, vertexOffset, 0.4);
                                                                                                                                                                                                                                            context.stroke();

                                                                                                                                                                                                                                            context.fillStyle = "rgba(255, 255, 240, 0.9)";
                                                                                                                                                                                                                                            for (let d = travelOffset; d < segLen - 6; d += spacing) {
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.arc(seg.x1 + ux * d, seg.y1 + uy * d, 2.2, 0, Math.PI * 2);
                                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                            }
                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.lineWidth = 2;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(-vertexOffset + 1, 0);
                                                                                                                                                                                                                                    context.lineTo(14, 0);
                                                                                                                                                                                                                                    context.stroke();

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
                                                                                                                                                                                                                                        context.fillStyle = mirror.isLit ? "#fff6bd" : PALETTE.jadeLight;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.arc(15, 0, 3.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                                                        context.fillStyle = flare;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.arc(pt.x, pt.y, flareRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(-vertexOffset, 0, 4, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                                                    context.restore();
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

                                                                                                                                                                                                                            function drawReceiverSparks(context) {
                                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                                for (const sp of receiverSparks) {
                                                                                                                                                                                                                                    const alpha = Math.max(0, sp.life / sp.maxLife);
                                                                                                                                                                                                                                    context.fillStyle = sp.isJade
                                                                                                                                                                                                                                        ? `rgba(148, 255, 224, ${alpha})`
                                                                                                                                                                                                                                        : `rgba(255, 234, 140, ${alpha})`;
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
                                                                                                                                                                                                                                                    context.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                                                    context.arc(seg.x1 + ux * d, seg.y1 + uy * d, 2.3, 0, Math.PI * 2);
                                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                                            }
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

                                                                                                                                                                                                                                                function drawMirrorPrompts(context) {
                                                                                                                                                                                                                                                    if (gameState.mode !== GAME_STATES.PLAYING || gameState.puzzleCompleted || !player.activeMirror) {
                                                                                                                                                                                                                                                        return;
                                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                                    context.fillStyle = flare;
                                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                                    context.arc(pt.x, pt.y, flareRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                                }

                                                                                                                                                                                                                                                const mirror = player.activeMirror;
                                                                                                                                                                                                                                                const deg = Math.round((mirror.angle * 180) / Math.PI);
                                                                                                                                                                                                                                                const promptText = `Q ↺  ${mirror.label} (${deg}°)  ↻ E`;
                                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                                                            const boxW = 166;
                                                                                                                                                                                                                                            const boxH = 26;
                                                                                                                                                                                                                                            const boxX = Math.max(16, Math.min(CANVAS_WIDTH - boxW - 16, mirror.x - boxW / 2));
                                                                                                                                                                                                                                            const boxY = Math.max(58, mirror.y - mirror.aperture - 42);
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

                                                                                                                                                                                                                                            context.fillStyle = "rgba(7, 20, 16, 0.88)";
                                                                                                                                                                                                                                            context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                            context.lineWidth = 1.5;
                                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                                            context.roundRect(boxX, boxY, boxW, boxH, 8);
                                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                                            context.stroke();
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

                                                                                                                                                                                                                                            context.fillStyle = "#fff6bd";
                                                                                                                                                                                                                                            context.font = "600 12px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                            context.textAlign = "center";
                                                                                                                                                                                                                                            context.textBaseline = "middle";
                                                                                                                                                                                                                                            context.fillText(promptText, boxX + boxW / 2, boxY + boxH / 2);
                                                                                                                                                                                                                                            context.restore();
                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                        function drawMirrorPrompts(context) {
                                                                                                                                                                                                                                            if (gameState.mode !== GAME_STATES.PLAYING || gameState.puzzleCompleted || !player.activeMirror) {
                                                                                                                                                                                                                                                return;
                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                            function drawReceiverFeedback(context) {
                                                                                                                                                                                                                                                if (gameState.mode !== GAME_STATES.PLAYING || gameState.puzzleCompleted) {
                                                                                                                                                                                                                                                    return;
                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                                const mirror = player.activeMirror;
                                                                                                                                                                                                                                                const deg = Math.round((mirror.angle * 180) / Math.PI);
                                                                                                                                                                                                                                                const promptText = `Q ↺  ${mirror.label} (${deg}°)  ↻ E`;

                                                                                                                                                                                                                                                for (const rec of scene.receivers) {
                                                                                                                                                                                                                                                    if (!rec.isWrongBeam || !rec.wrongReason) continue;
                                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                                    const boxW = 166;
                                                                                                                                                                                                                                                    const boxH = 26;
                                                                                                                                                                                                                                                    const boxX = Math.max(16, Math.min(CANVAS_WIDTH - boxW - 16, mirror.x - boxW / 2));
                                                                                                                                                                                                                                                    const boxY = Math.max(58, mirror.y - mirror.aperture - 42);

                                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                                    context.font = "600 11px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                                    const textWidth = context.measureText(rec.wrongReason).width;
                                                                                                                                                                                                                                                    const boxW = textWidth + 20;
                                                                                                                                                                                                                                                    const boxH = 24;
                                                                                                                                                                                                                                                    const boxX = Math.max(16, Math.min(CANVAS_WIDTH - boxW - 16, rec.x - boxW / 2));
                                                                                                                                                                                                                                                    const boxY = Math.max(92, rec.y - rec.radius - 42);
                                                                                                                                                                                                                                                    context.fillStyle = "rgba(7, 20, 16, 0.88)";
                                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                                    context.lineWidth = 1.5;
                                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                                    context.roundRect(boxX, boxY, boxW, boxH, 8);
                                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                                    context.fillStyle = "rgba(32, 16, 10, 0.88)";
                                                                                                                                                                                                                                                    context.strokeStyle = "rgba(255, 174, 92, 0.85)";
                                                                                                                                                                                                                                                    context.lineWidth = 1.2;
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

                                                                                                                                                                                                                                                context.fillStyle = "#ffd8a8";
                                                                                                                                                                                                                                                context.textAlign = "center";
                                                                                                                                                                                                                                                context.textBaseline = "middle";
                                                                                                                                                                                                                                                context.fillText(rec.wrongReason, boxX + boxW / 2, boxY + boxH / 2);
                                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                                            }
                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                        function drawReceiverFeedback(context) {
                                                                                                                                                                                                                                            if (gameState.mode !== GAME_STATES.PLAYING || gameState.puzzleCompleted) {
                                                                                                                                                                                                                                                return;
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
                                                                                                                                                                                                                                            for (const rec of scene.receivers) {
                                                                                                                                                                                                                                                if (!rec.isWrongBeam || !rec.wrongReason) continue;

                                                                                                                                                                                                                                                function drawPlayer(context) {
                                                                                                                                                                                                                                                    const stride = player.isGrounded ? Math.sin(player.walkCycle) : 0.45 * Math.sign(player.vy || 1);
                                                                                                                                                                                                                                                    const bob = player.isGrounded && Math.abs(player.vx) > 25 ? Math.abs(Math.cos(player.walkCycle)) * 2 : 0;
                                                                                                                                                                                                                                                    const scaleY = player.squashY;
                                                                                                                                                                                                                                                    const scaleX = 2 - scaleY;
                                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                                    context.font = "600 11px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                                    const textWidth = context.measureText(rec.wrongReason).width;
                                                                                                                                                                                                                                                    const boxW = textWidth + 20;
                                                                                                                                                                                                                                                    const boxH = 24;
                                                                                                                                                                                                                                                    const boxX = Math.max(16, Math.min(CANVAS_WIDTH - boxW - 16, rec.x - boxW / 2));
                                                                                                                                                                                                                                                    const boxY = Math.max(92, rec.y - rec.radius - 42);

                                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                                    context.translate(player.x, player.y);
                                                                                                                                                                                                                                                    context.fillStyle = "rgba(32, 16, 10, 0.88)";
                                                                                                                                                                                                                                                    context.strokeStyle = "rgba(255, 174, 92, 0.85)";
                                                                                                                                                                                                                                                    context.lineWidth = 1.2;
                                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                                    context.roundRect(boxX, boxY, boxW, boxH, 8);
                                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                                    if (player.isGrounded) {
                                                                                                                                                                                                                                                        context.fillStyle = "rgba(5, 18, 14, 0.45)";
                                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                                        context.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                                    context.fillStyle = "#ffd8a8";
                                                                                                                                                                                                                                                    context.textAlign = "center";
                                                                                                                                                                                                                                                    context.textBaseline = "middle";
                                                                                                                                                                                                                                                    context.fillText(rec.wrongReason, boxX + boxW / 2, boxY + boxH / 2);
                                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                            context.scale(player.facing * scaleX, scaleY);
                                                                                                                                                                                                                                            context.translate(0, -bob);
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

                                                                                                                                                                                                                                            context.fillStyle = "#182924";
                                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                                            context.ellipse(-4 + stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                            context.ellipse(4 - stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                                            function drawPlayer(context) {
                                                                                                                                                                                                                                                const stride = player.isGrounded ? Math.sin(player.walkCycle) : 0.45 * Math.sign(player.vy || 1);
                                                                                                                                                                                                                                                const bob = player.isGrounded && Math.abs(player.vx) > 25 ? Math.abs(Math.cos(player.walkCycle)) * 2 : 0;
                                                                                                                                                                                                                                                const scaleY = player.squashY;
                                                                                                                                                                                                                                                const scaleX = 2 - scaleY;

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
                                                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                                                context.translate(player.x, player.y);

                                                                                                                                                                                                                                                context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                                context.fillRect(-10, -20, 20, 3.5);
                                                                                                                                                                                                                                                context.strokeStyle = PALETTE.goldMid;
                                                                                                                                                                                                                                                context.lineWidth = 1.5;
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.moveTo(-1, -28);
                                                                                                                                                                                                                                                context.lineTo(-1, -6);
                                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                                                if (player.isGrounded) {
                                                                                                                                                                                                                                                    context.fillStyle = "rgba(5, 18, 14, 0.45)";
                                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                                    context.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                                }

                                                                                                                                                                                                                                                context.fillStyle = "#8cffd9";
                                                                                                                                                                                                                                                context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                                context.lineWidth = 1.2;
                                                                                                                                                                                                                                                context.fillRect(7, -21, 5, 7);
                                                                                                                                                                                                                                                context.strokeRect(7, -21, 5, 7);
                                                                                                                                                                                                                                                context.scale(player.facing * scaleX, scaleY);
                                                                                                                                                                                                                                                context.translate(0, -bob);

                                                                                                                                                                                                                                                context.fillStyle = "#f4d1ae";
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.arc(0, -34, 8.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                                context.fillStyle = "#182924";
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.ellipse(-4 + stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                                context.ellipse(4 - stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                                context.fill();

                                                                                                                                                                                                                                                context.fillStyle = "#1a2024";
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.arc(-1, -36, 8.5, Math.PI * 0.9, Math.PI * 2.05);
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

                                                                                                                                                                                                                                                context.fillStyle = "#1d5c48";
                                                                                                                                                                                                                                                context.fillRect(-7, -43, 14, 4.5);
                                                                                                                                                                                                                                                context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.arc(0, -44.5, 2.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                                context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                                context.fillRect(-10, -20, 20, 3.5);
                                                                                                                                                                                                                                                context.strokeStyle = PALETTE.goldMid;
                                                                                                                                                                                                                                                context.lineWidth = 1.5;
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.moveTo(-1, -28);
                                                                                                                                                                                                                                                context.lineTo(-1, -6);
                                                                                                                                                                                                                                                context.stroke();

                                                                                                                                                                                                                                                context.fillStyle = "#13221d";
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.arc(3.5, -34, 1.4, 0, Math.PI * 2);
                                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                                context.fillStyle = "#8cffd9";
                                                                                                                                                                                                                                                context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                                context.lineWidth = 1.2;
                                                                                                                                                                                                                                                context.fillRect(7, -21, 5, 7);
                                                                                                                                                                                                                                                context.strokeRect(7, -21, 5, 7);

                                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                                            }
                                                                                                                                                                                                                                            context.fillStyle = "#f4d1ae";
                                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                                            context.arc(0, -34, 8.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                            context.fill();

                                                                                                                                                                                                                                            function drawForegroundFrameAndMotes(context) {
                                                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                                                for (const mote of scene.dustMotes) {
                                                                                                                                                                                                                                                    const alpha = 0.35 + 0.35 * Math.sin(gameState.pulsePhase * 1.8 + mote.phase);
                                                                                                                                                                                                                                                    context.fillStyle = `rgba(255, 232, 148, ${alpha})`;
                                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                                    context.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                                context.fillStyle = "#1a2024";
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.arc(-1, -36, 8.5, Math.PI * 0.9, Math.PI * 2.05);
                                                                                                                                                                                                                                                context.fill();

                                                                                                                                                                                                                                                context.strokeStyle = "rgba(229, 190, 99, 0.22)";
                                                                                                                                                                                                                                                context.lineWidth = 2;
                                                                                                                                                                                                                                                context.strokeRect(10, 50, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 60);
                                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                                            }
                                                                                                                                                                                                                                            context.fillStyle = "#1d5c48";
                                                                                                                                                                                                                                            context.fillRect(-7, -43, 14, 4.5);
                                                                                                                                                                                                                                            context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                                            context.arc(0, -44.5, 2.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                            context.fill();

                                                                                                                                                                                                                                            function drawLevelObjectiveBanner(context) {
                                                                                                                                                                                                                                                let stepText = "";
                                                                                                                                                                                                                                                let accentColor = "#e8f5ef";
                                                                                                                                                                                                                                                context.fillStyle = "#13221d";
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.arc(3.5, -34, 1.4, 0, Math.PI * 2);
                                                                                                                                                                                                                                                context.fill();

                                                                                                                                                                                                                                                if (scene.levelNumber === 1) {
                                                                                                                                                                                                                                                    const targetRec = scene.receivers[0];
                                                                                                                                                                                                                                                    const mirror2Lit = scene.mirrors[1] && scene.mirrors[1].isLit;
                                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                                }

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
                                                                                                                                                                                                                                                function drawForegroundFrameAndMotes(context) {
                                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                                    for (const mote of scene.dustMotes) {
                                                                                                                                                                                                                                                        const alpha = 0.35 + 0.35 * Math.sin(gameState.pulsePhase * 1.8 + mote.phase);
                                                                                                                                                                                                                                                        context.fillStyle = `rgba(255, 232, 148, ${alpha})`;
                                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                                        context.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                                    }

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
                                                                                                                                                                                                                                                context.strokeStyle = "rgba(229, 190, 99, 0.22)";
                                                                                                                                                                                                                                                context.lineWidth = 2;
                                                                                                                                                                                                                                                context.strokeRect(10, 50, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 60);
                                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                                                            context.font = "600 12px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                            const boxW = Math.min(680, Math.max(430, context.measureText(stepText).width + 36));
                                                                                                                                                                                                                                            const boxH = 30;
                                                                                                                                                                                                                                            const boxX = (CANVAS_WIDTH - boxW) / 2;
                                                                                                                                                                                                                                            const boxY = 56;
                                                                                                                                                                                                                                            function drawLevelObjectiveBanner(context) {
                                                                                                                                                                                                                                                let stepText = "";
                                                                                                                                                                                                                                                let accentColor = "#e8f5ef";

                                                                                                                                                                                                                                                context.fillStyle = "rgba(7, 18, 15, 0.78)";
                                                                                                                                                                                                                                                context.strokeStyle = "rgba(92, 226, 176, 0.38)";
                                                                                                                                                                                                                                                context.lineWidth = 1.2;
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.roundRect(boxX, boxY, boxW, boxH, 15);
                                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                                                if (scene.levelNumber === 1) {
                                                                                                                                                                                                                                                    const targetRec = scene.receivers[0];
                                                                                                                                                                                                                                                    const mirror2Lit = scene.mirrors[1] && scene.mirrors[1].isLit;

                                                                                                                                                                                                                                                    context.fillStyle = accentColor;
                                                                                                                                                                                                                                                    context.textAlign = "center";
                                                                                                                                                                                                                                                    context.textBaseline = "middle";
                                                                                                                                                                                                                                                    context.fillText(stepText, CANVAS_WIDTH / 2, boxY + boxH / 2);
                                                                                                                                                                                                                                                    context.restore();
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

                                                                                                                                                                                                                                                    function drawControlLegend(context) {
                                                                                                                                                                                                                                                        context.save();
                                                                                                                                                                                                                                                        const legend = "Move: WASD / Arrows  •  Jump: W / Up / Space  •  Rotate Mirror: Q / E (Shift: Fine)  •  Reset: R";
                                                                                                                                                                                                                                                        const boxW = 630;
                                                                                                                                                                                                                                                        const boxH = 22;
                                                                                                                                                                                                                                                        const boxX = (CANVAS_WIDTH - boxW) / 2;
                                                                                                                                                                                                                                                        const boxY = CANVAS_HEIGHT - 36;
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

                                                                                                                                                                                                                                                    context.fillStyle = "rgba(7, 16, 14, 0.72)";
                                                                                                                                                                                                                                                    context.strokeStyle = "rgba(229, 190, 99, 0.25)";
                                                                                                                                                                                                                                                    context.lineWidth = 1;
                                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                                    context.roundRect(boxX, boxY, boxW, boxH, 11);
                                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                                    context.font = "600 12px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                                    const boxW = Math.min(680, Math.max(430, context.measureText(stepText).width + 36));
                                                                                                                                                                                                                                                    const boxH = 30;
                                                                                                                                                                                                                                                    const boxX = (CANVAS_WIDTH - boxW) / 2;
                                                                                                                                                                                                                                                    const boxY = 56;

                                                                                                                                                                                                                                                    context.fillStyle = "#cde5dc";
                                                                                                                                                                                                                                                    context.font = "11px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                                    context.textAlign = "center";
                                                                                                                                                                                                                                                    context.textBaseline = "middle";
                                                                                                                                                                                                                                                    context.fillText(legend, CANVAS_WIDTH / 2, boxY + boxH / 2);
                                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                                context.fillStyle = "rgba(7, 18, 15, 0.78)";
                                                                                                                                                                                                                                                context.strokeStyle = "rgba(92, 226, 176, 0.38)";
                                                                                                                                                                                                                                                context.lineWidth = 1.2;
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.roundRect(boxX, boxY, boxW, boxH, 15);
                                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                                context.stroke();

                                                                                                                                                                                                                                                function drawSuccessBanner(context) {
                                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                                    const boxW = 460;
                                                                                                                                                                                                                                                    const boxH = 54;
                                                                                                                                                                                                                                                    const boxX = (CANVAS_WIDTH - boxW) / 2;
                                                                                                                                                                                                                                                    const boxY = 128;
                                                                                                                                                                                                                                                    context.fillStyle = accentColor;
                                                                                                                                                                                                                                                    context.textAlign = "center";
                                                                                                                                                                                                                                                    context.textBaseline = "middle";
                                                                                                                                                                                                                                                    context.fillText(stepText, CANVAS_WIDTH / 2, boxY + boxH / 2);
                                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                                }

                                                                                                                                                                                                                                                context.fillStyle = "rgba(9, 32, 25, 0.92)";
                                                                                                                                                                                                                                                context.strokeStyle = "#94ffe0";
                                                                                                                                                                                                                                                context.lineWidth = 2;
                                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                                context.roundRect(boxX, boxY, boxW, boxH, 12);
                                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                                                function drawControlLegend(context) {
                                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                                    const legend = "Move: WASD / Arrows  •  Jump: W / Up / Space  •  Rotate Mirror: Q / E (Shift: Fine)  •  Restart: R";
                                                                                                                                                                                                                                                    const boxW = 640;
                                                                                                                                                                                                                                                    const boxH = 22;
                                                                                                                                                                                                                                                    const boxX = (CANVAS_WIDTH - boxW) / 2;
                                                                                                                                                                                                                                                    const boxY = CANVAS_HEIGHT - 36;

                                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                                    context.font = "700 17px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                                    context.textAlign = "center";
                                                                                                                                                                                                                                                    context.fillText(`Level ${gameState.level} Complete!`, CANVAS_WIDTH / 2, boxY + 22);
                                                                                                                                                                                                                                                    context.fillStyle = "rgba(7, 16, 14, 0.72)";
                                                                                                                                                                                                                                                    context.strokeStyle = "rgba(229, 190, 99, 0.25)";
                                                                                                                                                                                                                                                    context.lineWidth = 1;
                                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                                    context.roundRect(boxX, boxY, boxW, boxH, 11);
                                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                                    context.fillStyle = "#b8ffea";
                                                                                                                                                                                                                                                    context.font = "12px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                                    const subtitle = scene.levelNumber === 2
                                                                                                                                                                                                                                                        ? "All Solar Receivers Awakened!"
                                                                                                                                                                                                                                                        : `${gameState.completedPath}  •  Solar Receiver Activated`;
                                                                                                                                                                                                                                                    context.fillText(subtitle, CANVAS_WIDTH / 2, boxY + 41);
                                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                                context.fillStyle = "#cde5dc";
                                                                                                                                                                                                                                                context.font = "11px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                                context.textAlign = "center";
                                                                                                                                                                                                                                                context.textBaseline = "middle";
                                                                                                                                                                                                                                                context.fillText(legend, CANVAS_WIDTH / 2, boxY + boxH / 2);
                                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                            // Boot the application once the DOM is ready
                                                                                                                                                                                                                                            if (document.readyState === "loading") {
                                                                                                                                                                                                                                                document.addEventListener("DOMContentLoaded", init);
                                                                                                                                                                                                                                            } else {
                                                                                                                                                                                                                                                init();
                                                                                                                                                                                                                                            }
                                                                                                                                                                                                                                        }) ();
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
                                                                                                                                                                                                                                    }) ();
