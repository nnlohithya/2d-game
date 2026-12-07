/* ==========================================================================
   Jade Tablet Catoptric — Game Script (Phase 1: Core Setup & Game Loop)
   ========================================================================== */

(() => {
    "use strict";

    // --------------------------------------------------------------------------
    // Constants & Configuration
    // --------------------------------------------------------------------------
    const CANVAS_WIDTH = 960;
    const CANVAS_HEIGHT = 600;
    const GRID_SIZE = 48;

    const GAME_STATES = Object.freeze({
        MENU: "MENU",
        PLAYING: "PLAYING",
        PAUSED: "PAUSED"
    });

    // --------------------------------------------------------------------------
    // DOM References
    // --------------------------------------------------------------------------
    const canvas = document.getElementById("game-canvas");
    const ctx = canvas.getContext("2d");

    const startScreen = document.getElementById("start-screen");
    const pauseScreen = document.getElementById("pause-screen");
    const hud = document.getElementById("hud");

    const startBtn = document.getElementById("start-btn");
    const pauseBtn = document.getElementById("pause-btn");
    const resumeBtn = document.getElementById("resume-btn");
    const menuBtn = document.getElementById("menu-btn");

    const hudLevelEl = document.getElementById("hud-level");
    const hudScoreEl = document.getElementById("hud-score");
    const hudStateEl = document.getElementById("hud-state");

    // --------------------------------------------------------------------------
    // Game State Variables
    // --------------------------------------------------------------------------
    const gameState = {
        mode: GAME_STATES.MENU,
        level: 1,
        score: 0,
        elapsedTime: 0,
        pulsePhase: 0,
        lastTimestamp: 0,
        animationFrameId: null
    };

    // --------------------------------------------------------------------------
    // Initialization & Event Listeners
    // --------------------------------------------------------------------------
    function init() {
        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;

        startBtn.addEventListener("click", startGame);
        pauseBtn.addEventListener("click", togglePause);
        resumeBtn.addEventListener("click", resumeGame);
        menuBtn.addEventListener("click", returnToMenu);

        window.addEventListener("keydown", handleKeyDown);

        syncUI();
        startLoop();
    }

    function handleKeyDown(event) {
        if (event.key === "Enter" && gameState.mode === GAME_STATES.MENU) {
            startGame();
            return;
        }

        if (event.key === "p" || event.key === "P" || event.key === "Escape") {
            if (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.PAUSED) {
                togglePause();
            }
        }
    }

    // --------------------------------------------------------------------------
    // State Transitions
    // --------------------------------------------------------------------------
    function setGameState(nextMode) {
        gameState.mode = nextMode;
        syncUI();
    }

    function startGame() {
        gameState.level = 1;
        gameState.score = 0;
        gameState.elapsedTime = 0;
        setGameState(GAME_STATES.PLAYING);
    }

    function togglePause() {
        if (gameState.mode === GAME_STATES.PLAYING) {
            setGameState(GAME_STATES.PAUSED);
        } else if (gameState.mode === GAME_STATES.PAUSED) {
            setGameState(GAME_STATES.PLAYING);
        }
    }

    function resumeGame() {
        if (gameState.mode === GAME_STATES.PAUSED) {
            setGameState(GAME_STATES.PLAYING);
        }
    }

    function returnToMenu() {
        setGameState(GAME_STATES.MENU);
    }

    function syncUI() {
        const isMenu = gameState.mode === GAME_STATES.MENU;
        const isPaused = gameState.mode === GAME_STATES.PAUSED;

        startScreen.classList.toggle("hidden", !isMenu);
        pauseScreen.classList.toggle("hidden", !isPaused);
        hud.classList.toggle("hidden", isMenu);

        hudLevelEl.textContent = String(gameState.level);
        hudScoreEl.textContent = String(gameState.score);
        hudStateEl.textContent = gameState.mode;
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
        // Subtle ambient pulse runs even on the menu background
        gameState.pulsePhase += dt * 1.5;

        if (gameState.mode !== GAME_STATES.PLAYING) {
            return;
        }

        gameState.elapsedTime += dt;
    }

    // --------------------------------------------------------------------------
    // Rendering
    // --------------------------------------------------------------------------
    function render(context) {
        drawChamberBackground(context);
        drawTabletGrid(context);

        if (gameState.mode === GAME_STATES.MENU) {
            drawAmbientMotif(context);
        } else {
            drawActiveChamber(context);
        }
    }

    function drawChamberBackground(context) {
        const gradient = context.createRadialGradient(
            CANVAS_WIDTH / 2,
            CANVAS_HEIGHT / 2,
            40,
            CANVAS_WIDTH / 2,
            CANVAS_HEIGHT / 2,
            CANVAS_WIDTH * 0.65
        );
        gradient.addColorStop(0, "#133229");
        gradient.addColorStop(1, "#07110e");

        context.fillStyle = gradient;
        context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    function drawTabletGrid(context) {
        context.save();
        context.strokeStyle = "rgba(60, 224, 168, 0.08)";
        context.lineWidth = 1;

        for (let x = GRID_SIZE; x < CANVAS_WIDTH; x += GRID_SIZE) {
            context.beginPath();
            context.moveTo(x, 0);
            context.lineTo(x, CANVAS_HEIGHT);
            context.stroke();
        }

        for (let y = GRID_SIZE; y < CANVAS_HEIGHT; y += GRID_SIZE) {
            context.beginPath();
            context.moveTo(0, y);
            context.lineTo(CANVAS_WIDTH, y);
            context.stroke();
        }

        // Inner jade tablet frame
        context.strokeStyle = "rgba(229, 193, 108, 0.2)";
        context.lineWidth = 2;
        context.strokeRect(24, 56, CANVAS_WIDTH - 48, CANVAS_HEIGHT - 80);
        context.restore();
    }

    function drawAmbientMotif(context) {
        const cx = CANVAS_WIDTH / 2;
        const cy = CANVAS_HEIGHT / 2;
        const pulse = 0.5 + 0.5 * Math.sin(gameState.pulsePhase);

        context.save();
        context.strokeStyle = `rgba(60, 224, 168, ${0.18 + pulse * 0.18})`;
        context.lineWidth = 2;

        context.beginPath();
        context.arc(cx, cy, 130 + pulse * 8, 0, Math.PI * 2);
        context.stroke();

        context.beginPath();
        context.moveTo(cx - 220, cy);
        context.lineTo(cx, cy - 110);
        context.lineTo(cx + 220, cy);
        context.stroke();
        context.restore();
    }

    function drawActiveChamber(context) {
        const cx = CANVAS_WIDTH / 2;
        const cy = CANVAS_HEIGHT / 2 + 12;
        const pulse = 0.5 + 0.5 * Math.sin(gameState.pulsePhase * 1.4);

        context.save();

        // Central jade tablet centerpiece placeholder for Phase 1
        context.fillStyle = "rgba(19, 49, 41, 0.85)";
        context.strokeStyle = `rgba(60, 224, 168, ${0.45 + pulse * 0.35})`;
        context.lineWidth = 2;

        context.beginPath();
        context.roundRect(cx - 170, cy - 64, 340, 128, 12);
        context.fill();
        context.stroke();

        context.fillStyle = "#e5c16c";
        context.font = "600 20px 'Segoe UI', system-ui, sans-serif";
        context.textAlign = "center";
        context.fillText("Jade Chamber Initialized", cx, cy - 8);

        context.fillStyle = "#98bfb1";
        context.font = "14px 'Segoe UI', system-ui, sans-serif";
        context.fillText(
            `Time: ${gameState.elapsedTime.toFixed(1)}s  •  Press P or Esc to Pause`,
            cx,
            cy + 24
        );

        context.restore();
    }

    // Boot the application once the DOM is ready
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();

