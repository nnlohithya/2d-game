/* ==========================================================================
   Jade Tablet Catoptric — Game Script
   Phase 1: Core Setup & Game Loop
   Phase 2: Imperial Terrace Garden Environment & Catoptric Objects
   Phase 3: Player Character, Smooth Movement & Sprite Collision Detection
   Phase 4: Parabolic Reflector System & Sunlight Raytracing
   Phase 5: Solar Receivers, Activation, Glow FX & Puzzle Completion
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
        startX: 260,
        startY: TERRACE_FLOOR_Y,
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
        maxBounces: 6,
        maxRayLength: 1400,
        parabolaFocalLength: 48,
        parabolaVertexOffset: 6,
        receiverChargeRate: 0.85,
        receiverDecayRate: 0.28,
        winOverlayDelay: 1.1
    });

    const GAME_STATES = Object.freeze({
        MENU: "MENU",
        PLAYING: "PLAYING",
        PAUSED: "PAUSED",
        COMPLETED: "COMPLETED"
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

    // --------------------------------------------------------------------------
    // DOM References
    // --------------------------------------------------------------------------
    const canvas = document.getElementById("game-canvas");
    const ctx = canvas.getContext("2d");

    const startScreen = document.getElementById("start-screen");
    const pauseScreen = document.getElementById("pause-screen");
    const winScreen = document.getElementById("win-screen");
    const hud = document.getElementById("hud");

    const startBtn = document.getElementById("start-btn");
    const pauseBtn = document.getElementById("pause-btn");
    const resumeBtn = document.getElementById("resume-btn");
    const menuBtn = document.getElementById("menu-btn");
    const replayBtn = document.getElementById("replay-btn");
    const winMenuBtn = document.getElementById("win-menu-btn");

    const hudLevelEl = document.getElementById("hud-level");
    const hudReceiversEl = document.getElementById("hud-receivers");
    const hudScoreEl = document.getElementById("hud-score");
    const hudPosEl = document.getElementById("hud-pos");
    const hudStateEl = document.getElementById("hud-state");

    const winMessageEl = document.getElementById("win-message");
    const winPathEl = document.getElementById("win-path");
    const winTimeEl = document.getElementById("win-time");
    const winScoreEl = document.getElementById("win-score");

    // --------------------------------------------------------------------------
    // Game State & Scene Data
    // --------------------------------------------------------------------------
    const gameState = {
        mode: GAME_STATES.MENU,
        level: 1,
        score: 0,
        elapsedTime: 0,
        pulsePhase: 0,
        puzzleCompleted: false,
        completionTimer: 0,
        completedPath: "Sun → M1 → M2 → R1",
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

    const player = createPlayerState();
    const playerDust = [];
    const receiverSparks = [];
    const lightRaySegments = [];
    const focusSubRaySegments = [];
    const rayImpactPoints = [];

    const scene = createTerraceScene();

    function createPlayerState() {
        return {
            x: PLAYER_CONFIG.startX,
            y: PLAYER_CONFIG.startY,
            prevX: PLAYER_CONFIG.startX,
            prevY: PLAYER_CONFIG.startY,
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

    function resetPlayer() {
        Object.assign(player, createPlayerState());
        playerDust.length = 0;
    }

    function createTerraceScene() {
        const sun = {
            x: 132,
            y: 112,
            radius: 38
        };

        // Jade stone platforms across the imperial terrace
        const platforms = [
            { id: "plat-left", x: 110, y: 404, width: 170, height: 26, pedestalHeight: 112 },
            { id: "plat-center-low", x: 350, y: 446, width: 250, height: 26, pedestalHeight: 70 },
            { id: "plat-mid-high", x: 400, y: 244, width: 170, height: 24, pedestalHeight: 0, floating: true },
            { id: "plat-right", x: 675, y: 368, width: 185, height: 26, pedestalHeight: 148 }
        ];

        // Two adjustable parabolic reflector mirror nodes
        const mirrors = [
            {
                id: "mirror-1",
                label: "M1",
                x: 195,
                y: 374,
                angle: -0.58,
                defaultAngle: -0.58,
                aperture: 34,
                focalLength: REFLECTOR_CONFIG.parabolaFocalLength,
                vertexOffset: REFLECTOR_CONFIG.parabolaVertexOffset,
                adjustable: true,
                isPlayerTouching: false,
                isLit: false
            },
            {
                id: "mirror-2",
                label: "M2",
                x: 475,
                y: 416,
                angle: -1.32,
                defaultAngle: -1.32,
                aperture: 34,
                focalLength: REFLECTOR_CONFIG.parabolaFocalLength,
                vertexOffset: REFLECTOR_CONFIG.parabolaVertexOffset,
                adjustable: true,
                isPlayerTouching: false,
                isLit: false
            }
        ];

        // Solar receivers: R1 is the target Jade Receiver (requires reflection through M1 & M2);
        // R2 is a bronze decoy shrine that rejects beams and guides the player back to R1.
        const receivers = [
            {
                id: "receiver-1",
                label: "R1",
                title: "Jade Core",
                x: 768,
                y: 334,
                radius: 22,
                isTarget: true,
                requiredBounces: 2,
                charge: 0,
                isLit: false,
                isWrongBeam: false,
                wrongReason: "",
                isActive: false,
                activationAnim: 0,
                lastBeamPath: [],
                isPlayerTouching: false
            },
            {
                id: "receiver-2",
                label: "R2",
                title: "Decoy",
                x: 842,
                y: 482,
                radius: 20,
                isTarget: false,
                requiredBounces: 2,
                charge: 0,
                isLit: false,
                isWrongBeam: false,
                wrongReason: "",
                isActive: false,
                activationAnim: 0,
                lastBeamPath: [],
                isPlayerTouching: false
            }
        ];

        // Decorative lanterns on the terrace balustrade
        const lanterns = [
            { x: 144, y: 422 },
            { x: 284, y: 422 },
            { x: 704, y: 422 },
            { x: 844, y: 422 }
        ];

        // Floating golden sunlight motes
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

        // Lotus flowers in the foreground reflecting basin
        const lotuses = [
            { x: 165, y: 562, scale: 1.0, phase: 0.2 },
            { x: 318, y: 572, scale: 0.85, phase: 1.7 },
            { x: 590, y: 566, scale: 1.05, phase: 3.1 },
            { x: 755, y: 574, scale: 0.9, phase: 4.4 }
        ];

        return {
            sun,
            platforms,
            mirrors,
            receivers,
            lanterns,
            dustMotes,
            lotuses
        };
    }

    function resetSceneMirrorsAndReceivers() {
        for (const mirror of scene.mirrors) {
            mirror.angle = mirror.defaultAngle;
            mirror.isPlayerTouching = false;
            mirror.isLit = false;
        }
        for (const rec of scene.receivers) {
            rec.charge = 0;
            rec.isLit = false;
            rec.isWrongBeam = false;
            rec.wrongReason = "";
            rec.isActive = false;
            rec.activationAnim = 0;
            rec.lastBeamPath = [];
            rec.isPlayerTouching = false;
        }
        receiverSparks.length = 0;
    }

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
        if (replayBtn) {
            replayBtn.addEventListener("click", startGame);
        }
        if (winMenuBtn) {
            winMenuBtn.addEventListener("click", returnToMenu);
        }

        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", clearInputs);

        traceSolarRays();
        syncUI();
        startLoop();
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
    }

    function handleKeyDown(event) {
        const key = event.key;

        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) {
            event.preventDefault();
        }

            if (key === "Enter" && (gameState.mode === GAME_STATES.MENU || gameState.mode === GAME_STATES.COMPLETED)) {
                startGame();
                return;
            }

            if (key === "p" || key === "P" || key === "Escape") {
                if (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.PAUSED) {
                    togglePause();
                }
                return;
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
                if (key === "Shift") {
                    inputState.fineAim = true;
                    return;
                }
            } else if (key === "q" || key === "Q" || key === "z" || key === "Z" || key === "[") {
                inputState.rotateCCW = true;
            } else if (key === "e" || key === "E" || key === "c" || key === "C" || key === "]") {
                inputState.rotateCW = true;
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
        }
        function handleKeyUp(event) {
            const key = event.key;

            if (key === "Shift") {
                inputState.fineAim = false;
                return;
            }

            function handleKeyUp(event) {
                const key = event.key;
                function handleKeyUp(event) {
                    const key = event.key;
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

                if (key === "ArrowLeft" || key === "a" || key === "A") {
                    inputState.left = false;
                } else if (key === "ArrowRight" || key === "d" || key === "D") {
                    inputState.right = false;
                } else if (key === "ArrowUp" || key === "w" || key === "W" || key === " ") {
                    inputState.up = false;
                } else if (key === "ArrowDown" || key === "s" || key === "S") {
                    inputState.down = false;
                }
                if (key === "Shift") {
                    inputState.fineAim = false;
                    return;
                }
                // --------------------------------------------------------------------------
                // State Transitions
                // --------------------------------------------------------------------------
                function setGameState(nextMode) {
                    gameState.mode = nextMode;
                    syncUI();
                }

                // --------------------------------------------------------------------------
                // State Transitions
                // --------------------------------------------------------------------------
                function setGameState(nextMode) {
                    gameState.mode = nextMode;
                    syncUI();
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
                function startGame() {
                    gameState.level = 1;
                    gameState.score = 0;
                    gameState.elapsedTime = 0;
                    gameState.puzzleCompleted = false;
                    gameState.completionTimer = 0;
                    gameState.completedPath = "Sun → M1 → M2 → R1";
                    clearInputs();
                    resetPlayer();
                    resetSceneMirrorsAndReceivers();
                    traceSolarRays();
                    setGameState(GAME_STATES.PLAYING);
                }

                function startGame() {
                    gameState.level = 1;
                    gameState.score = 0;
                    gameState.elapsedTime = 0;
                    // --------------------------------------------------------------------------
                    // State Transitions
                    // --------------------------------------------------------------------------
                    function setGameState(nextMode) {
                        gameState.mode = nextMode;
                        syncUI();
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

                    function startGame() {
                        gameState.level = 1;
                        gameState.score = 0;
                        gameState.elapsedTime = 0;
                        clearInputs();
                        resetPlayer();
                        resetSceneMirrorsAndReceivers();
                        traceSolarRays();
                        setGameState(GAME_STATES.PLAYING);
                    }
                    function resumeGame() {
                        if (gameState.mode === GAME_STATES.PAUSED) {
                            clearInputs();
                            setGameState(GAME_STATES.PLAYING);
                        }
                    }

                    function togglePause() {
                        if (gameState.mode === GAME_STATES.PLAYING) {
                            clearInputs();
                            resetPlayer();
                            setGameState(GAME_STATES.PAUSED);
                        } else if (gameState.mode === GAME_STATES.PAUSED) {
                            clearInputs();
                            setGameState(GAME_STATES.PLAYING);
                        }
                    }
                    function returnToMenu() {
                        clearInputs();
                        setGameState(GAME_STATES.MENU);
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
                    function syncUI() {
                        const isMenu = gameState.mode === GAME_STATES.MENU;
                        const isPaused = gameState.mode === GAME_STATES.PAUSED;
                        const isCompleted = gameState.mode === GAME_STATES.COMPLETED;

                        function resumeGame() {
                            if (gameState.mode === GAME_STATES.PAUSED) {
                                clearInputs();
                                setGameState(GAME_STATES.PLAYING);
                            }
                        }
                        startScreen.classList.toggle("hidden", !isMenu);
                        pauseScreen.classList.toggle("hidden", !isPaused);
                        if (winScreen) {
                            winScreen.classList.toggle("hidden", !isCompleted);
                        }
                        hud.classList.toggle("hidden", isMenu);

                        function returnToMenu() {
                            function resumeGame() {
                                if (gameState.mode === GAME_STATES.PAUSED) {
                                    clearInputs();
                                    setGameState(GAME_STATES.MENU);
                                    setGameState(GAME_STATES.PLAYING);
                                }
                            }
                            if (isCompleted) {
                                if (winMessageEl) {
                                    winMessageEl.textContent =
                                        "The sacred sunlight reflects cleanly through M1 → M2 and awakens the Jade Receiver!";
                                }
                                if (winPathEl) {
                                    winPathEl.textContent = gameState.completedPath;
                                }
                                if (winTimeEl) {
                                    winTimeEl.textContent = `${gameState.elapsedTime.toFixed(1)}s`;
                                }
                                if (winScoreEl) {
                                    winScoreEl.textContent = String(gameState.score);
                                }
                            }

                            function syncUI() {
                                const isMenu = gameState.mode === GAME_STATES.MENU;
                                const isPaused = gameState.mode === GAME_STATES.PAUSED;
                                function returnToMenu() {
                                    clearInputs();
                                    setGameState(GAME_STATES.MENU);
                                }
                                syncHudLiveStats();
                                hudStateEl.textContent = gameState.mode;
                            }

                            startScreen.classList.toggle("hidden", !isMenu);
                            pauseScreen.classList.toggle("hidden", !isPaused);
                            hud.classList.toggle("hidden", isMenu);
                            function syncUI() {
                                const isMenu = gameState.mode === GAME_STATES.MENU;
                                const isPaused = gameState.mode === GAME_STATES.PAUSED;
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

                                hudLevelEl.textContent = String(gameState.level);
                                hudScoreEl.textContent = String(gameState.score);
                                if (hudPosEl) {
                                    hudPosEl.textContent = `${Math.round(player.x)}, ${Math.round(player.y)}`;
                                }
                                hudStateEl.textContent = gameState.mode;
                            }
                            startScreen.classList.toggle("hidden", !isMenu);
                            pauseScreen.classList.toggle("hidden", !isPaused);
                            hud.classList.toggle("hidden", isMenu);
                            // --------------------------------------------------------------------------
                            // Core Game Loop
                            // --------------------------------------------------------------------------
                            function startLoop() {
                                gameState.lastTimestamp = performance.now();
                                gameState.animationFrameId = requestAnimationFrame(gameLoop);
                            }

                            // --------------------------------------------------------------------------
                            // Core Game Loop
                            // --------------------------------------------------------------------------
                            function startLoop() {
                                gameState.lastTimestamp = performance.now();
                                gameState.animationFrameId = requestAnimationFrame(gameLoop);
                                hudLevelEl.textContent = String(gameState.level);
                                hudScoreEl.textContent = String(gameState.score);
                                if (hudReceiversEl) {
                                    const activeCount = scene.receivers.filter((r) => r.isActive).length;
                                    hudReceiversEl.textContent = `${activeCount} / ${scene.receivers.length}`;
                                }
                                if (hudPosEl) {
                                    hudPosEl.textContent = `${Math.round(player.x)}, ${Math.round(player.y)}`;
                                }
                                hudStateEl.textContent = gameState.mode;
                            }
                            function gameLoop(timestamp) {
                                const rawDt = (timestamp - gameState.lastTimestamp) / 1000;
                                const dt = Math.min(rawDt, 0.1);
                                gameState.lastTimestamp = timestamp;

                                function gameLoop(timestamp) {
                                    const rawDt = (timestamp - gameState.lastTimestamp) / 1000;
                                    const dt = Math.min(rawDt, 0.1);
                                    gameState.lastTimestamp = timestamp;
                                    // --------------------------------------------------------------------------
                                    // Core Game Loop
                                    // --------------------------------------------------------------------------
                                    function startLoop() {
                                        gameState.lastTimestamp = performance.now();
                                        gameState.animationFrameId = requestAnimationFrame(gameLoop);
                                    }
                                    update(dt);
                                    render(ctx);

                                    update(dt);
                                    render(ctx);
                                    function gameLoop(timestamp) {
                                        const rawDt = (timestamp - gameState.lastTimestamp) / 1000;
                                        const dt = Math.min(rawDt, 0.1);
                                        gameState.lastTimestamp = timestamp;
                                        gameState.animationFrameId = requestAnimationFrame(gameLoop);
                                    }

                                    gameState.animationFrameId = requestAnimationFrame(gameLoop);
                                }
                                update(dt);
                                render(ctx);
                                function update(dt) {
                                    if (gameState.mode !== GAME_STATES.PAUSED) {
                                        gameState.pulsePhase += dt * 1.6;
                                        updateDustMotes(dt);
                                        updateReceiverSparks(dt);
                                    }

                                    function update(dt) {
                                        if (gameState.mode !== GAME_STATES.PAUSED) {
                                            gameState.pulsePhase += dt * 1.6;
                                            updateDustMotes(dt);
                                        }
                                        gameState.animationFrameId = requestAnimationFrame(gameLoop);
                                    }
                                    if (gameState.mode === GAME_STATES.PLAYING) {
                                        if (!gameState.puzzleCompleted) {
                                            gameState.elapsedTime += dt;
                                            updatePlayer(dt);
                                            updateMirrorInteraction(dt);
                                        } else {
                                            // Keep player standing smoothly while celebrating completion
                                            gameState.completionTimer += dt;
                                            if (gameState.completionTimer >= REFLECTOR_CONFIG.winOverlayDelay) {
                                                clearInputs();
                                                setGameState(GAME_STATES.COMPLETED);
                                            }
                                        }

                                        if (gameState.mode === GAME_STATES.PLAYING) {
                                            gameState.elapsedTime += dt;
                                            updatePlayer(dt);
                                            updatePlayerDust(dt);
                                            if (hudPosEl) {
                                                hudPosEl.textContent = `${Math.round(player.x)}, ${Math.round(player.y)}`;
                                            }
                                        }
                                        function update(dt) {
                                            if (gameState.mode !== GAME_STATES.PAUSED) {
                                                gameState.pulsePhase += dt * 1.6;
                                                updateDustMotes(dt);
                                            }
                                            traceSolarRays();
                                            updateSolarReceivers(dt);
                                            updatePlayerDust(dt);
                                            syncHudLiveStats();
                                        } else if (gameState.mode === GAME_STATES.MENU || gameState.mode === GAME_STATES.COMPLETED) {
                                            traceSolarRays();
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
                                        if (gameState.mode === GAME_STATES.PLAYING) {
                                            gameState.elapsedTime += dt;
                                            updatePlayer(dt);
                                            updateMirrorInteraction(dt);
                                            traceSolarRays();
                                            updateSolarReceivers(dt);
                                            updatePlayerDust(dt);
                                            syncHudLiveStats();
                                        } else if (gameState.mode === GAME_STATES.MENU) {
                                            traceSolarRays();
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
                                        function syncHudLiveStats() {
                                            hudScoreEl.textContent = String(gameState.score);
                                            if (hudReceiversEl) {
                                                const activeCount = scene.receivers.filter((r) => r.isActive).length;
                                                hudReceiversEl.textContent = `${activeCount} / ${scene.receivers.length}`;
                                            }
                                            if (hudPosEl) {
                                                hudPosEl.textContent = `${Math.round(player.x)}, ${Math.round(player.y)}`;
                                            }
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
                                            // --------------------------------------------------------------------------
                                            // Player Movement, Boundary Restrictions & Sprite Collision Detection
                                            // --------------------------------------------------------------------------
                                            function moveToward(current, target, maxDelta) {
                                                if (Math.abs(target - current) <= maxDelta) {
                                                    return target;
                                                }
                                                return current + Math.sign(target - current) * maxDelta;
                                            }
                                            function rectsOverlap(a, b) {
                                                return (
                                                    a.left < b.right &&
                                                    a.right > b.left &&
                                                    a.top < b.bottom &&
                                                    a.bottom > b.top
                                                );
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
                                                function updatePlayer(dt) {
                                                    player.prevX = player.x;
                                                    player.prevY = player.y;

                                                    function updatePlayerDust(dt) {
                                                        for (let i = playerDust.length - 1; i >= 0; i--) {
                                                            const puff = playerDust[i];
                                                            puff.x += puff.vx * dt;
                                                            puff.y += puff.vy * dt;
                                                            puff.life -= dt;
                                                            if (puff.life <= 0) {
                                                                playerDust.splice(i, 1);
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
                                                            // Horizontal movement with snappy acceleration/deceleration
                                                            const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
                                                            if (moveDir !== 0) {
                                                                player.facing = moveDir;
                                                            }

                                                            function updatePlayer(dt) {
                                                                player.prevX = player.x;
                                                                player.prevY = player.y;
                                                                function updatePlayer(dt) {
                                                                    player.prevX = player.x;
                                                                    player.prevY = player.y;
                                                                    const targetVx = moveDir * PLAYER_CONFIG.moveSpeed;
                                                                    const accel = player.isGrounded ? PLAYER_CONFIG.groundAccel : PLAYER_CONFIG.airAccel;
                                                                    const decel = player.isGrounded ? PLAYER_CONFIG.groundDecel : PLAYER_CONFIG.airDecel;
                                                                    const rate = moveDir !== 0 ? accel : decel;
                                                                    player.vx = moveToward(player.vx, targetVx, rate * dt);

                                                                    // Horizontal movement with snappy acceleration/deceleration
                                                                    const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
                                                                    if (moveDir !== 0) {
                                                                        player.facing = moveDir;
                                                                    }
                                                                    // Horizontal movement with snappy acceleration/deceleration
                                                                    const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
                                                                    if (moveDir !== 0) {
                                                                        player.facing = moveDir;
                                                                    }
                                                                    // Coyote time & jump buffering for responsive puzzle platforming
                                                                    if (player.isGrounded) {
                                                                        player.coyoteTimer = PLAYER_CONFIG.coyoteDuration;
                                                                    } else {
                                                                        player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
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
                                                                    if (inputState.jumpQueued) {
                                                                        player.jumpBufferTimer = PLAYER_CONFIG.jumpBufferDuration;
                                                                        inputState.jumpQueued = false;
                                                                    } else {
                                                                        player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
                                                                    }

                                                                    // Coyote time & jump buffering for responsive puzzle platforming
                                                                    if (player.isGrounded) {
                                                                        player.coyoteTimer = PLAYER_CONFIG.coyoteDuration;
                                                                    } else {
                                                                        player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
                                                                    }
                                                                    // Coyote time & jump buffering for responsive puzzle platforming
                                                                    if (player.isGrounded) {
                                                                        player.coyoteTimer = PLAYER_CONFIG.coyoteDuration;
                                                                    } else {
                                                                        player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
                                                                    }
                                                                    // Drop through elevated jade platforms when pressing Down/S
                                                                    if (inputState.dropQueued) {
                                                                        if (player.isGrounded && player.standingPlatformId !== "terrace-floor") {
                                                                            player.dropThroughTimer = PLAYER_CONFIG.dropThroughDuration;
                                                                            player.isGrounded = false;
                                                                            player.standingPlatformId = null;
                                                                            player.y += 2;
                                                                        }
                                                                        inputState.dropQueued = false;
                                                                    }
                                                                    player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);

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
                                                                    // Trigger buffered jump
                                                                    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
                                                                        player.vy = PLAYER_CONFIG.jumpVelocity;
                                                                        player.isGrounded = false;
                                                                        player.standingPlatformId = null;
                                                                        player.coyoteTimer = 0;
                                                                        player.jumpBufferTimer = 0;
                                                                        player.squashY = 1.16;
                                                                        spawnPlayerDust(player.x, player.y, 5);
                                                                    }

                                                                    // Drop through elevated jade platforms when pressing Down/S
                                                                    if (inputState.dropQueued) {
                                                                        if (player.isGrounded && player.standingPlatformId !== "terrace-floor") {
                                                                            player.dropThroughTimer = PLAYER_CONFIG.dropThroughDuration;
                                                                            player.isGrounded = false;
                                                                            player.standingPlatformId = null;
                                                                            player.y += 2;
                                                                        }
                                                                        inputState.dropQueued = false;
                                                                    }
                                                                    player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);
                                                                    // Variable jump height when key is released early
                                                                    if (!inputState.up && player.vy < -180) {
                                                                        player.vy += PLAYER_CONFIG.gravity * 1.4 * dt;
                                                                    }

                                                                    // Trigger buffered jump
                                                                    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
                                                                        player.vy = PLAYER_CONFIG.jumpVelocity;
                                                                        // Drop through elevated jade platforms when pressing Down/S
                                                                        if (inputState.dropQueued) {
                                                                            if (player.isGrounded && player.standingPlatformId !== "terrace-floor") {
                                                                                player.dropThroughTimer = PLAYER_CONFIG.dropThroughDuration;
                                                                                player.isGrounded = false;
                                                                                player.standingPlatformId = null;
                                                                                player.coyoteTimer = 0;
                                                                                player.jumpBufferTimer = 0;
                                                                                player.squashY = 1.16;
                                                                                spawnPlayerDust(player.x, player.y, 5);
                                                                                player.y += 2;
                                                                            }
                                                                            inputState.dropQueued = false;
                                                                        }
                                                                        player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);
                                                                        // Apply gravity
                                                                        player.vy = Math.min(PLAYER_CONFIG.maxFallSpeed, player.vy + PLAYER_CONFIG.gravity * dt);

                                                                        // Variable jump height when key is released early
                                                                        if (!inputState.up && player.vy < -180) {
                                                                            player.vy += PLAYER_CONFIG.gravity * 1.4 * dt;
                                                                        }
                                                                        // Trigger buffered jump
                                                                        if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
                                                                            player.vy = PLAYER_CONFIG.jumpVelocity;
                                                                            player.isGrounded = false;
                                                                            player.standingPlatformId = null;
                                                                            player.coyoteTimer = 0;
                                                                            player.jumpBufferTimer = 0;
                                                                            player.squashY = 1.16;
                                                                            spawnPlayerDust(player.x, player.y, 5);
                                                                        }
                                                                        // Integrate position
                                                                        player.x += player.vx * dt;
                                                                        player.y += player.vy * dt;

                                                                        // Apply gravity
                                                                        player.vy = Math.min(PLAYER_CONFIG.maxFallSpeed, player.vy + PLAYER_CONFIG.gravity * dt);
                                                                        // Variable jump height when key is released early
                                                                        if (!inputState.up && player.vy < -180) {
                                                                            player.vy += PLAYER_CONFIG.gravity * 1.4 * dt;
                                                                        }
                                                                        // Enforce screen boundaries & resolve platform/floor collisions
                                                                        enforceScreenBoundaries();
                                                                        resolvePlatformCollisions();
                                                                        detectSpriteCollisions();

                                                                        // Integrate position
                                                                        player.x += player.vx * dt;
                                                                        player.y += player.vy * dt;
                                                                        // Apply gravity
                                                                        player.vy = Math.min(PLAYER_CONFIG.maxFallSpeed, player.vy + PLAYER_CONFIG.gravity * dt);
                                                                        // Walk cycle & subtle squash recovery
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

                                                                    // Enforce screen boundaries & resolve platform/floor collisions
                                                                    enforceScreenBoundaries();
                                                                    resolvePlatformCollisions();
                                                                    detectSpriteCollisions();
                                                                    // Integrate position
                                                                    player.x += player.vx * dt;
                                                                    player.y += player.vy * dt;
                                                                    function enforceScreenBoundaries() {
                                                                        const halfW = player.width / 2;
                                                                        if (player.x - halfW < PLAYER_CONFIG.minX) {
                                                                            player.x = PLAYER_CONFIG.minX + halfW;
                                                                            player.vx = 0;
                                                                        } else if (player.x + halfW > PLAYER_CONFIG.maxX) {
                                                                            player.x = PLAYER_CONFIG.maxX - halfW;
                                                                            player.vx = 0;
                                                                        }

                                                                        // Walk cycle & subtle squash recovery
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
                                                                            // Enforce screen boundaries & resolve platform/floor collisions
                                                                            enforceScreenBoundaries();
                                                                            resolvePlatformCollisions();
                                                                            detectSpriteCollisions();
                                                                            if (player.y - player.height < PLAYER_CONFIG.minY) {
                                                                                player.y = PLAYER_CONFIG.minY + player.height;
                                                                                if (player.vy < 0) {
                                                                                    player.vy = 0;
                                                                                }
                                                                            }
                                                                        }

                                                                        // Walk cycle & subtle squash recovery
                                                                        if (player.isGrounded && Math.abs(player.vx) > 25) {
                                                                            player.walkCycle += (Math.abs(player.vx) / PLAYER_CONFIG.moveSpeed) * dt * 12;
                                                                            player.stepDustTimer -= dt;
                                                                            if (player.stepDustTimer <= 0) {
                                                                                spawnPlayerDust(player.x - player.facing * 6, player.y, 1);
                                                                                player.stepDustTimer = 0.16;
                                                                            }
                                                                            player.squashY = moveToward(player.squashY, 1, dt * 4.5);
                                                                        } else {
                                                                            player.walkCycle = 0;
                                                                            player.stepDustTimer = 0;
                                                                        }
                                                                        player.squashY = moveToward(player.squashY, 1, dt * 4.5);
                                                                    }
                                                                    function resolvePlatformCollisions() {
                                                                        const wasGrounded = player.isGrounded;
                                                                        player.isGrounded = false;
                                                                        player.standingPlatformId = null;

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
                                                                                const bounds = getPlayerBounds();

                                                                                if (player.y - player.height < PLAYER_CONFIG.minY) {
                                                                                    player.y = PLAYER_CONFIG.minY + player.height;
                                                                                    if (player.vy < 0) {
                                                                                        player.vy = 0;
                                                                                    }
                                                                                    if (player.y - player.height < PLAYER_CONFIG.minY) {
                                                                                        player.y = PLAYER_CONFIG.minY + player.height;
                                                                                        if (player.vy < 0) {
                                                                                            player.vy = 0;
                                                                                        }
                                                                                    }
                                                                                }
                                                                                // Elevated jade stone platforms (landing from above)
                                                                                if (player.vy >= 0 && player.dropThroughTimer <= 0) {
                                                                                    for (const plat of scene.platforms) {
                                                                                        const horizontallyAligned =
                                                                                            bounds.right > plat.x + 4 && bounds.left < plat.x + plat.width - 4;

                                                                                        function resolvePlatformCollisions() {
                                                                                            const wasGrounded = player.isGrounded;
                                                                                            player.isGrounded = false;
                                                                                            player.standingPlatformId = null;
                                                                                            function resolvePlatformCollisions() {
                                                                                                const wasGrounded = player.isGrounded;
                                                                                                player.isGrounded = false;
                                                                                                player.standingPlatformId = null;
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

                                                                                        const bounds = getPlayerBounds();
                                                                                        const bounds = getPlayerBounds();
                                                                                        // Main imperial terrace floor collision
                                                                                        if (player.y >= TERRACE_FLOOR_Y) {
                                                                                            player.y = TERRACE_FLOOR_Y;
                                                                                            player.vy = 0;
                                                                                            player.isGrounded = true;
                                                                                            player.standingPlatformId = "terrace-floor";
                                                                                            if (!wasGrounded) {
                                                                                                player.squashY = 0.82;
                                                                                                spawnPlayerDust(player.x, player.y, 6);
                                                                                            }
                                                                                        }
                                                                                    }

                                                                                    // Elevated jade stone platforms (landing from above)
                                                                                    if (player.vy >= 0 && player.dropThroughTimer <= 0) {
                                                                                        for (const plat of scene.platforms) {
                                                                                            const horizontallyAligned =
                                                                                                bounds.right > plat.x + 4 && bounds.left < plat.x + plat.width - 4;
                                                                                            // Elevated jade stone platforms (landing from above)
                                                                                            if (player.vy >= 0 && player.dropThroughTimer <= 0) {
                                                                                                for (const plat of scene.platforms) {
                                                                                                    const horizontallyAligned =
                                                                                                        bounds.right > plat.x + 4 && bounds.left < plat.x + plat.width - 4;
                                                                                                    function detectSpriteCollisions() {
                                                                                                        const pBounds = getPlayerBounds();
                                                                                                        player.collidingObjects = [];
                                                                                                        player.nearestInteractable = null;
                                                                                                        player.activeMirror = null;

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
                                                                                                    let closestDistSq = Infinity;
                                                                                                    let closestMirrorDistSq = Infinity;

                                                                                                    // Main imperial terrace floor collision
                                                                                                    if (player.y >= TERRACE_FLOOR_Y) {
                                                                                                        player.y = TERRACE_FLOOR_Y;
                                                                                                        player.vy = 0;
                                                                                                        player.isGrounded = true;
                                                                                                        player.standingPlatformId = "terrace-floor";
                                                                                                        if (!wasGrounded) {
                                                                                                            player.squashY = 0.82;
                                                                                                            spawnPlayerDust(player.x, player.y, 6);
                                                                                                        }
                                                                                                        // Main imperial terrace floor collision
                                                                                                        if (player.y >= TERRACE_FLOOR_Y) {
                                                                                                            player.y = TERRACE_FLOOR_Y;
                                                                                                            player.vy = 0;
                                                                                                            player.isGrounded = true;
                                                                                                            player.standingPlatformId = "terrace-floor";
                                                                                                            if (!wasGrounded) {
                                                                                                                player.squashY = 0.82;
                                                                                                                spawnPlayerDust(player.x, player.y, 6);
                                                                                                            }
                                                                                                        }
                                                                                                    }
                                                                                                    // Parabolic reflector mirror sprite bounding boxes (generous for interaction)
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
                                                                                                            function detectSpriteCollisions() {
                                                                                                                const pBounds = getPlayerBounds();
                                                                                                                player.collidingObjects = [];
                                                                                                                player.nearestInteractable = null;
                                                                                                                player.activeMirror = null;
                                                                                                                const touching = rectsOverlap(pBounds, mirrorBox);
                                                                                                                mirror.isPlayerTouching = touching;

                                                                                                                let closestDistSq = Infinity;
                                                                                                                let closestDistSq = Infinity;
                                                                                                                let closestMirrorDistSq = Infinity;
                                                                                                                if (touching) {
                                                                                                                    player.collidingObjects.push({
                                                                                                                        type: "mirror",
                                                                                                                        id: mirror.id,
                                                                                                                        label: `Mirror ${mirror.label}`
                                                                                                                    });

                                                                                                                    // Parabolic reflector mirror sprite bounding boxes
                                                                                                                    for (const mirror of scene.mirrors) {
                                                                                                                        const mirrorBox = {
                                                                                                                            left: mirror.x - 24,
                                                                                                                            right: mirror.x + 24,
                                                                                                                            top: mirror.y - mirror.aperture,
                                                                                                                            bottom: mirror.y + 30
                                                                                                                        };
                                                                                                                        // Parabolic reflector mirror sprite bounding boxes (generous for interaction)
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
                                                                                                                    const touching = rectsOverlap(pBounds, mirrorBox);
                                                                                                                    mirror.isPlayerTouching = touching;
                                                                                                                    // Solar receiver sprite bounding boxes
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
                                                                                                                            if (touching) {
                                                                                                                                player.collidingObjects.push({
                                                                                                                                    type: "mirror",
                                                                                                                                    id: mirror.id,
                                                                                                                                    label: `Mirror ${mirror.label}`
                                                                                                                                });
                                                                                                                                const touching = rectsOverlap(pBounds, receiverBox);
                                                                                                                                rec.isPlayerTouching = touching;

                                                                                                                                const dx = player.x - mirror.x;
                                                                                                                                const dy = (player.y - player.height / 2) - mirror.y;
                                                                                                                                const distSq = dx * dx + dy * dy;
                                                                                                                                if (distSq < closestDistSq) {
                                                                                                                                    closestDistSq = distSq;
                                                                                                                                    player.nearestInteractable = `Mirror ${mirror.label}`;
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
                                                                                                                        if (touching) {
                                                                                                                            player.collidingObjects.push({
                                                                                                                                type: "receiver",
                                                                                                                                id: rec.id,
                                                                                                                                label: `Receiver ${rec.label}`
                                                                                                                            });

                                                                                                                            // Solar receiver sprite bounding boxes
                                                                                                                            for (const rec of scene.receivers) {
                                                                                                                                const receiverBox = {
                                                                                                                                    left: rec.x - 24,
                                                                                                                                    right: rec.x + 24,
                                                                                                                                    top: rec.y - rec.radius - 8,
                                                                                                                                    bottom: rec.y + 34
                                                                                                                                };
                                                                                                                                // Solar receiver sprite bounding boxes
                                                                                                                                for (const rec of scene.receivers) {
                                                                                                                                    const receiverBox = {
                                                                                                                                        left: rec.x - 28,
                                                                                                                                        right: rec.x + 28,
                                                                                                                                        top: rec.y - rec.radius - 10,
                                                                                                                                        bottom: rec.y + 34
                                                                                                                                    };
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

                                                                                                                        const touching = rectsOverlap(pBounds, receiverBox);
                                                                                                                        rec.isPlayerTouching = touching;
                                                                                                                        const touching = rectsOverlap(pBounds, receiverBox);
                                                                                                                        rec.isPlayerTouching = touching;
                                                                                                                        // --------------------------------------------------------------------------
                                                                                                                        // Parabolic Reflector Interaction, Sunlight Raytracing & Receiver Detection
                                                                                                                        // --------------------------------------------------------------------------
                                                                                                                        function normalizeAngle(angle) {
                                                                                                                            let a = angle;
                                                                                                                            while (a > Math.PI) a -= Math.PI * 2;
                                                                                                                            while (a < -Math.PI) a += Math.PI * 2;
                                                                                                                            return a;
                                                                                                                        }

                                                                                                                        if (touching) {
                                                                                                                            player.collidingObjects.push({
                                                                                                                                type: "receiver",
                                                                                                                                id: rec.id,
                                                                                                                                label: `Receiver ${rec.label}`
                                                                                                                            });
                                                                                                                            if (touching) {
                                                                                                                                player.collidingObjects.push({
                                                                                                                                    type: "receiver",
                                                                                                                                    id: rec.id,
                                                                                                                                    label: `Receiver ${rec.label}`
                                                                                                                                });
                                                                                                                                function updateMirrorInteraction(dt) {
                                                                                                                                    const targetMirror = player.activeMirror;
                                                                                                                                    if (!targetMirror || !targetMirror.adjustable) {
                                                                                                                                        return;
                                                                                                                                    }

                                                                                                                                    const dx = player.x - rec.x;
                                                                                                                                    const dy = (player.y - player.height / 2) - rec.y;
                                                                                                                                    const distSq = dx * dx + dy * dy;
                                                                                                                                    if (distSq < closestDistSq) {
                                                                                                                                        closestDistSq = distSq;
                                                                                                                                        player.nearestInteractable = `Receiver ${rec.label}`;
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
                                                                                                                        const rotDir = (inputState.rotateCW ? 1 : 0) - (inputState.rotateCCW ? 1 : 0);
                                                                                                                        if (rotDir === 0) {
                                                                                                                            return;
                                                                                                                        }

                                                                                                                        function updateDustMotes(dt) {
                                                                                                                            for (const mote of scene.dustMotes) {
                                                                                                                                mote.x += mote.speedX * dt;
                                                                                                                                mote.y += (mote.speedY + Math.sin(gameState.pulsePhase + mote.phase) * 4) * dt;
                                                                                                                                // --------------------------------------------------------------------------
                                                                                                                                // Parabolic Reflector Interaction & Sunlight Raytracing
                                                                                                                                // --------------------------------------------------------------------------
                                                                                                                                function normalizeAngle(angle) {
                                                                                                                                    let a = angle;
                                                                                                                                    while (a > Math.PI) a -= Math.PI * 2;
                                                                                                                                    while (a < -Math.PI) a += Math.PI * 2;
                                                                                                                                    return a;
                                                                                                                                }
                                                                                                                                const speed = inputState.fineAim
                                                                                                                                    ? REFLECTOR_CONFIG.fineRotateSpeed
                                                                                                                                    : REFLECTOR_CONFIG.rotateSpeed;
                                                                                                                                targetMirror.angle = normalizeAngle(targetMirror.angle + rotDir * speed * dt);
                                                                                                                            }

                                                                                                                            if (mote.x > CANVAS_WIDTH + 10) {
                                                                                                                                mote.x = -10;
                                                                                                                            }
                                                                                                                            if (mote.y < 52) {
                                                                                                                                mote.y = TERRACE_FLOOR_Y - 24;
                                                                                                                            } else if (mote.y > TERRACE_FLOOR_Y - 12) {
                                                                                                                                mote.y = 60;
                                                                                                                            }
                                                                                                                            function updateMirrorInteraction(dt) {
                                                                                                                                const targetMirror = player.activeMirror;
                                                                                                                                if (!targetMirror || !targetMirror.adjustable) {
                                                                                                                                    return;
                                                                                                                                }
                                                                                                                                function normalizeVector(x, y) {
                                                                                                                                    const len = Math.hypot(x, y) || 1;
                                                                                                                                    return { x: x / len, y: y / len };
                                                                                                                                }

                                                                                                                                const rotDir = (inputState.rotateCW ? 1 : 0) - (inputState.rotateCCW ? 1 : 0);
                                                                                                                                if (rotDir === 0) {
                                                                                                                                    return;
                                                                                                                                }
                                                                                                                                function reflectVector(dx, dy, nx, ny) {
                                                                                                                                    const dDotN = dx * nx + dy * ny;
                                                                                                                                    return normalizeVector(dx - 2 * dDotN * nx, dy - 2 * dDotN * ny);
                                                                                                                                }

                                                                                                                                const speed = inputState.fineAim
                                                                                                                                    ? REFLECTOR_CONFIG.fineRotateSpeed
                                                                                                                                    : REFLECTOR_CONFIG.rotateSpeed;
                                                                                                                                targetMirror.angle = normalizeAngle(targetMirror.angle + rotDir * speed * dt);
                                                                                                                            }
                                                                                                                            function rayIntersectParabola(originX, originY, dirX, dirY, mirror) {
                                                                                                                                const cosA = Math.cos(-mirror.angle);
                                                                                                                                const sinA = Math.sin(-mirror.angle);

                                                                                                                                function normalizeVector(x, y) {
                                                                                                                                    const len = Math.hypot(x, y) || 1;
                                                                                                                                    return { x: x / len, y: y / len };
                                                                                                                                }
                                                                                                                                const ox = originX - mirror.x;
                                                                                                                                const oy = originY - mirror.y;

                                                                                                                                function reflectVector(dx, dy, nx, ny) {
                                                                                                                                    const dDotN = dx * nx + dy * ny;
                                                                                                                                    return normalizeVector(dx - 2 * dDotN * nx, dy - 2 * dDotN * ny);
                                                                                                                                }
                                                                                                                                // Transform ray into mirror local coordinates (+X faces concave opening)
                                                                                                                                const lx = ox * cosA - oy * sinA;
                                                                                                                                const ly = ox * sinA + oy * cosA;
                                                                                                                                const ldx = dirX * cosA - dirY * sinA;
                                                                                                                                const ldy = dirX * sinA + dirY * cosA;

                                                                                                                                function rayIntersectParabola(originX, originY, dirX, dirY, mirror) {
                                                                                                                                    const cosA = Math.cos(-mirror.angle);
                                                                                                                                    const sinA = Math.sin(-mirror.angle);
                                                                                                                                    const k = 1 / (4 * mirror.focalLength);
                                                                                                                                    const v0 = mirror.vertexOffset;

                                                                                                                                    const ox = originX - mirror.x;
                                                                                                                                    const oy = originY - mirror.y;
                                                                                                                                    const a = k * ldy * ldy;
                                                                                                                                    const b = 2 * k * ly * ldy - ldx;
                                                                                                                                    const c = k * ly * ly - v0 - lx;

                                                                                                                                    // Transform ray into mirror local coordinates (+X faces concave opening)
                                                                                                                                    const lx = ox * cosA - oy * sinA;
                                                                                                                                    const ly = ox * sinA + oy * cosA;
                                                                                                                                    const ldx = dirX * cosA - dirY * sinA;
                                                                                                                                    const ldy = dirX * sinA + dirY * cosA;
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

                                                                                                                                    const k = 1 / (4 * mirror.focalLength);
                                                                                                                                    const v0 = mirror.vertexOffset;
                                                                                                                                    let bestHit = null;
                                                                                                                                    for (const t of candidateTs) {
                                                                                                                                        if (t <= 1.5) continue;
                                                                                                                                        const hy = ly + t * ldy;
                                                                                                                                        if (Math.abs(hy) > mirror.aperture) continue;

                                                                                                                                        const a = k * ldy * ldy;
                                                                                                                                        const b = 2 * k * ly * ldy - ldx;
                                                                                                                                        const c = k * ly * ly - v0 - lx;
                                                                                                                                        // Local inward normal of x = k*y^2 - v0 pointing toward +X
                                                                                                                                        const normLen = Math.hypot(1, -2 * k * hy);
                                                                                                                                        const lnx = 1 / normLen;
                                                                                                                                        const lny = (-2 * k * hy) / normLen;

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
                                                                                                                                        // Front concave face hit when incoming ray moves against inward normal
                                                                                                                                        const isFrontFace = ldx * lnx + ldy * lny < 0;

                                                                                                                                        // --------------------------------------------------------------------------
                                                                                                                                        // Rendering — Imperial Terrace Garden Scene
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
                                                                                                                                            drawPlayerDust(context);
                                                                                                                                            drawPlayer(context);
                                                                                                                                            drawForegroundFrameAndMotes(context);
                                                                                                                                            let bestHit = null;
                                                                                                                                            for (const t of candidateTs) {
                                                                                                                                                if (t <= 1.5) continue;
                                                                                                                                                const hy = ly + t * ldy;
                                                                                                                                                if (Math.abs(hy) > mirror.aperture) continue;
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

                                                                                                                                            if (gameState.mode === GAME_STATES.PLAYING) {
                                                                                                                                                drawSubtleStatusBanner(context);
                                                                                                                                                // Local inward normal of x = k*y^2 - v0 pointing toward +X
                                                                                                                                                const normLen = Math.hypot(1, -2 * k * hy);
                                                                                                                                                const lnx = 1 / normLen;
                                                                                                                                                const lny = (-2 * k * hy) / normLen;
                                                                                                                                                return bestHit;
                                                                                                                                            }

                                                                                                                                            // Front concave face hit when incoming ray moves against inward normal
                                                                                                                                            const isFrontFace = ldx * lnx + ldy * lny < 0;
                                                                                                                                            function rayIntersectCircle(originX, originY, dirX, dirY, cx, cy, radius) {
                                                                                                                                                const ocX = originX - cx;
                                                                                                                                                const ocY = originY - cy;
                                                                                                                                                const b = ocX * dirX + ocY * dirY;
                                                                                                                                                const c = ocX * ocX + ocY * ocY - radius * radius;
                                                                                                                                                const disc = b * b - c;
                                                                                                                                                if (disc < 0) return null;

                                                                                                                                                if (!bestHit || t < bestHit.t) {
                                                                                                                                                    // Rotate normal back into world space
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
                                                                                                                                            const sqrtDisc = Math.sqrt(disc);
                                                                                                                                            const t1 = -b - sqrtDisc;
                                                                                                                                            const t2 = -b + sqrtDisc;
                                                                                                                                            const t = t1 > 1.5 ? t1 : t2 > 1.5 ? t2 : null;
                                                                                                                                            if (t === null) return null;

                                                                                                                                            function drawSkyAndSun(context) {
                                                                                                                                                const skyGrad = context.createLinearGradient(0, 0, 0, TERRACE_FLOOR_Y);
                                                                                                                                                skyGrad.addColorStop(0, PALETTE.skyTop);
                                                                                                                                                skyGrad.addColorStop(0.48, PALETTE.skyMid);
                                                                                                                                                skyGrad.addColorStop(0.84, PALETTE.skyHorizon);
                                                                                                                                                skyGrad.addColorStop(1, PALETTE.skyGlow);
                                                                                                                                                return bestHit;
                                                                                                                                            }
                                                                                                                                            return {
                                                                                                                                                t,
                                                                                                                                                x: originX + dirX * t,
                                                                                                                                                y: originY + dirY * t
                                                                                                                                            };
                                                                                                                                        }

                                                                                                                                        context.fillStyle = skyGrad;
                                                                                                                                        context.fillRect(0, 0, CANVAS_WIDTH, TERRACE_FLOOR_Y);
                                                                                                                                        function rayIntersectCircle(originX, originY, dirX, dirY, cx, cy, radius) {
                                                                                                                                            const ocX = originX - cx;
                                                                                                                                            const ocY = originY - cy;
                                                                                                                                            const b = ocX * dirX + ocY * dirY;
                                                                                                                                            const c = ocX * ocX + ocY * ocY - radius * radius;
                                                                                                                                            const disc = b * b - c;
                                                                                                                                            if (disc < 0) return null;
                                                                                                                                            function rayIntersectAABB(originX, originY, dirX, dirY, left, top, right, bottom) {
                                                                                                                                                const invX = Math.abs(dirX) > 1e-8 ? 1 / dirX : Infinity;
                                                                                                                                                const invY = Math.abs(dirY) > 1e-8 ? 1 / dirY : Infinity;

                                                                                                                                                // Warm sun halo
                                                                                                                                                const { x, y, radius } = scene.sun;
                                                                                                                                                const pulse = Math.sin(gameState.pulsePhase) * 3;
                                                                                                                                                const halo = context.createRadialGradient(x, y, radius * 0.3, x, y, radius * 5.2 + pulse);
                                                                                                                                                halo.addColorStop(0, "rgba(255, 245, 195, 0.95)");
                                                                                                                                                halo.addColorStop(0.25, "rgba(252, 212, 114, 0.45)");
                                                                                                                                                halo.addColorStop(0.6, "rgba(229, 168, 76, 0.14)");
                                                                                                                                                halo.addColorStop(1, "rgba(229, 168, 76, 0)");
                                                                                                                                                const sqrtDisc = Math.sqrt(disc);
                                                                                                                                                const t1 = -b - sqrtDisc;
                                                                                                                                                const t2 = -b + sqrtDisc;
                                                                                                                                                const t = t1 > 1.5 ? t1 : t2 > 1.5 ? t2 : null;
                                                                                                                                                if (t === null) return null;
                                                                                                                                                const tx1 = (left - originX) * invX;
                                                                                                                                                const tx2 = (right - originX) * invX;
                                                                                                                                                let tmin = Math.min(tx1, tx2);
                                                                                                                                                let tmax = Math.max(tx1, tx2);

                                                                                                                                                context.fillStyle = halo;
                                                                                                                                                context.beginPath();
                                                                                                                                                context.arc(x, y, radius * 5.2 + pulse, 0, Math.PI * 2);
                                                                                                                                                context.fill();
                                                                                                                                                return {
                                                                                                                                                    t,
                                                                                                                                                    x: originX + dirX * t,
                                                                                                                                                    y: originY + dirY * t
                                                                                                                                                };
                                                                                                                                            }
                                                                                                                                            const ty1 = (top - originY) * invY;
                                                                                                                                            const ty2 = (bottom - originY) * invY;
                                                                                                                                            tmin = Math.max(tmin, Math.min(ty1, ty2));
                                                                                                                                            tmax = Math.min(tmax, Math.max(ty1, ty2));

                                                                                                                                            // Crisp golden sun disc
                                                                                                                                            const discGrad = context.createRadialGradient(x - 6, y - 6, 4, x, y, radius);
                                                                                                                                            discGrad.addColorStop(0, "#fffbe0");
                                                                                                                                            discGrad.addColorStop(0.7, "#ffe082");
                                                                                                                                            discGrad.addColorStop(1, "#f2b64b");
                                                                                                                                            function rayIntersectAABB(originX, originY, dirX, dirY, left, top, right, bottom) {
                                                                                                                                                const invX = Math.abs(dirX) > 1e-8 ? 1 / dirX : Infinity;
                                                                                                                                                const invY = Math.abs(dirY) > 1e-8 ? 1 / dirY : Infinity;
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

                                                                                                                                            context.fillStyle = discGrad;
                                                                                                                                            context.beginPath();
                                                                                                                                            context.arc(x, y, radius, 0, Math.PI * 2);
                                                                                                                                            context.fill();
                                                                                                                                            const tx1 = (left - originX) * invX;
                                                                                                                                            const tx2 = (right - originX) * invX;
                                                                                                                                            let tmin = Math.min(tx1, tx2);
                                                                                                                                            let tmax = Math.max(tx1, tx2);
                                                                                                                                            function rayIntersectBoundary(originX, originY, dirX, dirY) {
                                                                                                                                                let bestT = REFLECTOR_CONFIG.maxRayLength;

                                                                                                                                                const ty1 = (top - originY) * invY;
                                                                                                                                                const ty2 = (bottom - originY) * invY;
                                                                                                                                                tmin = Math.max(tmin, Math.min(ty1, ty2));
                                                                                                                                                tmax = Math.min(tmax, Math.max(ty1, ty2));
                                                                                                                                                if (dirX < -1e-8) {
                                                                                                                                                    bestT = Math.min(bestT, (0 - originX) / dirX);
                                                                                                                                                } else if (dirX > 1e-8) {
                                                                                                                                                    bestT = Math.min(bestT, (CANVAS_WIDTH - originX) / dirX);
                                                                                                                                                }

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
                                                                                                                                            if (dirY < -1e-8) {
                                                                                                                                                bestT = Math.min(bestT, (44 - originY) / dirY);
                                                                                                                                            } else if (dirY > 1e-8) {
                                                                                                                                                bestT = Math.min(bestT, (TERRACE_FLOOR_Y - originY) / dirY);
                                                                                                                                            }

                                                                                                                                            function drawDistantMountains(context) {
                                                                                                                                                // Far ridge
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
                                                                                                                                                function rayIntersectBoundary(originX, originY, dirX, dirY) {
                                                                                                                                                    let bestT = REFLECTOR_CONFIG.maxRayLength;
                                                                                                                                                    bestT = Math.max(1.5, bestT);
                                                                                                                                                    return {
                                                                                                                                                        t: bestT,
                                                                                                                                                        x: originX + dirX * bestT,
                                                                                                                                                        y: originY + dirY * bestT
                                                                                                                                                    };
                                                                                                                                                }

                                                                                                                                                // Near misty ridge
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
                                                                                                                                                if (dirX < -1e-8) {
                                                                                                                                                    bestT = Math.min(bestT, (0 - originX) / dirX);
                                                                                                                                                } else if (dirX > 1e-8) {
                                                                                                                                                    bestT = Math.min(bestT, (CANVAS_WIDTH - originX) / dirX);
                                                                                                                                                }
                                                                                                                                                function findClosestRayHit(originX, originY, dirX, dirY, ignoreMirrorId) {
                                                                                                                                                    let closest = null;

                                                                                                                                                    function drawPalaceArchitecture(context) {
                                                                                                                                                        // Central grand three-tiered imperial pagoda silhouette in mid-ground
                                                                                                                                                        drawPagodaTower(context, 480, 435, 1.0);
                                                                                                                                                        if (dirY < -1e-8) {
                                                                                                                                                            bestT = Math.min(bestT, (44 - originY) / dirY);
                                                                                                                                                        } else if (dirY > 1e-8) {
                                                                                                                                                            bestT = Math.min(bestT, (TERRACE_FLOOR_Y - originY) / dirY);
                                                                                                                                                        }
                                                                                                                                                        function consider(hit) {
                                                                                                                                                            if (hit && (!closest || hit.t < closest.t)) {
                                                                                                                                                                closest = hit;
                                                                                                                                                            }
                                                                                                                                                        }

                                                                                                                                                        // Left & right imperial side pavilions
                                                                                                                                                        drawSidePavilion(context, 168, 435, 0.88);
                                                                                                                                                        drawSidePavilion(context, 795, 435, 0.92);
                                                                                                                                                        bestT = Math.max(1.5, bestT);
                                                                                                                                                        return {
                                                                                                                                                            t: bestT,
                                                                                                                                                            x: originX + dirX * bestT,
                                                                                                                                                            y: originY + dirY * bestT
                                                                                                                                                        };
                                                                                                                                                    }
                                                                                                                                                    // 1. Parabolic reflector mirrors
                                                                                                                                                    for (const mirror of scene.mirrors) {
                                                                                                                                                        if (mirror.id === ignoreMirrorId) continue;
                                                                                                                                                        const hit = rayIntersectParabola(originX, originY, dirX, dirY, mirror);
                                                                                                                                                        if (hit) {
                                                                                                                                                            consider({
                                                                                                                                                                type: "mirror",
                                                                                                                                                                mirror,
                                                                                                                                                                ...hit
                                                                                                                                                            });
                                                                                                                                                        }
                                                                                                                                                    }

                                                                                                                                                    // Stone courtyard retaining wall behind balustrade
                                                                                                                                                    const wallGrad = context.createLinearGradient(0, 435, 0, TERRACE_FLOOR_Y);
                                                                                                                                                    wallGrad.addColorStop(0, "#2f574b");
                                                                                                                                                    wallGrad.addColorStop(1, "#18332b");
                                                                                                                                                    context.fillStyle = wallGrad;
                                                                                                                                                    context.fillRect(0, 435, CANVAS_WIDTH, TERRACE_FLOOR_Y - 435);
                                                                                                                                                    function findClosestRayHit(originX, originY, dirX, dirY, ignoreMirrorId) {
                                                                                                                                                        let closest = null;
                                                                                                                                                        // 2. Solar receivers (crystal core target)
                                                                                                                                                        for (const rec of scene.receivers) {
                                                                                                                                                            const hit = rayIntersectCircle(originX, originY, dirX, dirY, rec.x, rec.y - 4, rec.radius + 2);
                                                                                                                                                            if (hit) {
                                                                                                                                                                consider({
                                                                                                                                                                    type: "receiver",
                                                                                                                                                                    receiver: rec,
                                                                                                                                                                    ...hit
                                                                                                                                                                });
                                                                                                                                                            }
                                                                                                                                                        }

                                                                                                                                                        function consider(hit) {
                                                                                                                                                            if (hit && (!closest || hit.t < closest.t)) {
                                                                                                                                                                closest = hit;
                                                                                                                                                            }
                                                                                                                                                        }
                                                                                                                                                        // 3. Jade stone platforms (solid light blockers)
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
                                                                                                                                                                consider({
                                                                                                                                                                    type: "platform",
                                                                                                                                                                    platform: plat,
                                                                                                                                                                    ...hit
                                                                                                                                                                });
                                                                                                                                                            }
                                                                                                                                                        }

                                                                                                                                                        function drawPagodaTower(context, cx, baseY, scale) {
                                                                                                                                                            context.save();
                                                                                                                                                            context.translate(cx, baseY);
                                                                                                                                                            context.scale(scale, scale);
                                                                                                                                                            // 1. Parabolic reflector mirrors
                                                                                                                                                            for (const mirror of scene.mirrors) {
                                                                                                                                                                if (mirror.id === ignoreMirrorId) continue;
                                                                                                                                                                const hit = rayIntersectParabola(originX, originY, dirX, dirY, mirror);
                                                                                                                                                                if (hit) {
                                                                                                                                                                    consider({
                                                                                                                                                                        type: "mirror",
                                                                                                                                                                        mirror,
                                                                                                                                                                        ...hit
                                                                                                                                                                    });
                                                                                                                                                                }
                                                                                                                                                            }
                                                                                                                                                            // 4. Terrace floor and canvas bounds
                                                                                                                                                            const boundaryHit = rayIntersectBoundary(originX, originY, dirX, dirY);
                                                                                                                                                            consider({
                                                                                                                                                                type: "boundary",
                                                                                                                                                                ...boundaryHit
                                                                                                                                                            });

                                                                                                                                                            // Stone base dais
                                                                                                                                                            context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                            context.fillRect(-120, -24, 240, 24);
                                                                                                                                                            context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                            context.fillRect(-108, -32, 216, 8);
                                                                                                                                                            // 2. Solar receivers (crystal core target)
                                                                                                                                                            for (const rec of scene.receivers) {
                                                                                                                                                                const hit = rayIntersectCircle(originX, originY, dirX, dirY, rec.x, rec.y - 4, rec.radius + 2);
                                                                                                                                                                if (hit) {
                                                                                                                                                                    consider({
                                                                                                                                                                        type: "receiver",
                                                                                                                                                                        receiver: rec,
                                                                                                                                                                        ...hit
                                                                                                                                                                    });
                                                                                                                                                                }
                                                                                                                                                            }
                                                                                                                                                            return closest;
                                                                                                                                                        }

                                                                                                                                                        // Tier 1 body + pillars + warm palace windows
                                                                                                                                                        context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                        context.fillRect(-86, -92, 172, 60);
                                                                                                                                                        drawPalaceWindows(context, -66, -78, 3, 44, 28, 30);
                                                                                                                                                        drawCurvedRoof(context, 0, -92, 232, 34);
                                                                                                                                                        // 3. Jade stone platforms (solid light blockers)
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
                                                                                                                                                                consider({
                                                                                                                                                                    type: "platform",
                                                                                                                                                                    platform: plat,
                                                                                                                                                                    ...hit
                                                                                                                                                                });
                                                                                                                                                            }
                                                                                                                                                        }
                                                                                                                                                        function traceSingleRay(startX, startY, dirX, dirY, targetSegments, isPrimaryRay) {
                                                                                                                                                            let ox = startX;
                                                                                                                                                            let oy = startY;
                                                                                                                                                            let dx = dirX;
                                                                                                                                                            let dy = dirY;
                                                                                                                                                            let ignoreMirrorId = null;
                                                                                                                                                            const mirrorChain = [];

                                                                                                                                                            // Tier 2 body + roof
                                                                                                                                                            context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                            context.fillRect(-62, -156, 124, 46);
                                                                                                                                                            drawPalaceWindows(context, -42, -144, 2, 46, 24, 24);
                                                                                                                                                            drawCurvedRoof(context, 0, -156, 178, 28);
                                                                                                                                                            // 4. Terrace floor and canvas bounds
                                                                                                                                                            const boundaryHit = rayIntersectBoundary(originX, originY, dirX, dirY);
                                                                                                                                                            consider({
                                                                                                                                                                type: "boundary",
                                                                                                                                                                ...boundaryHit
                                                                                                                                                            });
                                                                                                                                                            for (let bounce = 0; bounce < REFLECTOR_CONFIG.maxBounces; bounce++) {
                                                                                                                                                                const hit = findClosestRayHit(ox, oy, dx, dy, ignoreMirrorId);
                                                                                                                                                                if (!hit) break;

                                                                                                                                                                // Tier 3 spire pavilion + roof + golden finial
                                                                                                                                                                context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                context.fillRect(-38, -206, 76, 36);
                                                                                                                                                                drawCurvedRoof(context, 0, -206, 122, 24);
                                                                                                                                                                return closest;
                                                                                                                                                            }
                                                                                                                                                            targetSegments.push({
                                                                                                                                                                x1: ox,
                                                                                                                                                                y1: oy,
                                                                                                                                                                x2: hit.x,
                                                                                                                                                                y2: hit.y,
                                                                                                                                                                bounce
                                                                                                                                                            });

                                                                                                                                                            // Golden imperial finial
                                                                                                                                                            context.fillStyle = PALETTE.goldMid;
                                                                                                                                                            context.beginPath();
                                                                                                                                                            context.moveTo(-5, -228);
                                                                                                                                                            context.lineTo(0, -264);
                                                                                                                                                            context.lineTo(5, -228);
                                                                                                                                                            context.closePath();
                                                                                                                                                            context.fill();
                                                                                                                                                            function traceSingleRay(startX, startY, dirX, dirY, targetSegments, recordImpacts) {
                                                                                                                                                                let ox = startX;
                                                                                                                                                                let oy = startY;
                                                                                                                                                                let dx = dirX;
                                                                                                                                                                let dy = dirY;
                                                                                                                                                                let ignoreMirrorId = null;
                                                                                                                                                                if (hit.type === "mirror") {
                                                                                                                                                                    if (isPrimaryRay) {
                                                                                                                                                                        hit.mirror.isLit = true;
                                                                                                                                                                        rayImpactPoints.push({
                                                                                                                                                                            x: hit.x,
                                                                                                                                                                            y: hit.y,
                                                                                                                                                                            kind: hit.isFrontFace ? "reflect" : "absorb"
                                                                                                                                                                        });
                                                                                                                                                                    }

                                                                                                                                                                    context.beginPath();
                                                                                                                                                                    context.arc(0, -242, 6, 0, Math.PI * 2);
                                                                                                                                                                    context.fill();
                                                                                                                                                                    for (let bounce = 0; bounce < REFLECTOR_CONFIG.maxBounces; bounce++) {
                                                                                                                                                                        const hit = findClosestRayHit(ox, oy, dx, dy, ignoreMirrorId);
                                                                                                                                                                        if (!hit) break;
                                                                                                                                                                        if (!hit.isFrontFace) {
                                                                                                                                                                            break;
                                                                                                                                                                        }

                                                                                                                                                                        context.restore();
                                                                                                                                                                    }
                                                                                                                                                                    targetSegments.push({
                                                                                                                                                                        x1: ox,
                                                                                                                                                                        y1: oy,
                                                                                                                                                                        x2: hit.x,
                                                                                                                                                                        y2: hit.y,
                                                                                                                                                                        bounce
                                                                                                                                                                    });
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

                                                                                                                                                                        function drawSidePavilion(context, cx, baseY, scale) {
                                                                                                                                                                            context.save();
                                                                                                                                                                            context.translate(cx, baseY);
                                                                                                                                                                            context.scale(scale, scale);
                                                                                                                                                                            if (hit.type === "mirror") {
                                                                                                                                                                                hit.mirror.isLit = true;
                                                                                                                                                                                if (recordImpacts) {
                                                                                                                                                                                    rayImpactPoints.push({
                                                                                                                                                                                        x: hit.x,
                                                                                                                                                                                        y: hit.y,
                                                                                                                                                                                        kind: hit.isFrontFace ? "reflect" : "absorb"
                                                                                                                                                                                    });
                                                                                                                                                                                }
                                                                                                                                                                                if (validPath) {
                                                                                                                                                                                    rec.isLit = true;
                                                                                                                                                                                    rec.lastBeamPath = ["Sun", ...mirrorChain, rec.label];
                                                                                                                                                                                    rayImpactPoints.push({
                                                                                                                                                                                        x: hit.x,
                                                                                                                                                                                        y: hit.y,
                                                                                                                                                                                        kind: "receiver"
                                                                                                                                                                                    });
                                                                                                                                                                                } else {
                                                                                                                                                                                    rec.isWrongBeam = true;
                                                                                                                                                                                    rec.wrongReason = !rec.isTarget
                                                                                                                                                                                        ? `Decoy ${rec.label} — Direct beam to Jade Core R1!`
                                                                                                                                                                                        : `Bounce through M1 → M2 first (${mirrorChain.length}/${rec.requiredBounces})`;
                                                                                                                                                                                    rayImpactPoints.push({
                                                                                                                                                                                        x: hit.x,
                                                                                                                                                                                        y: hit.y,
                                                                                                                                                                                        kind: "wrong"
                                                                                                                                                                                    });
                                                                                                                                                                                }
                                                                                                                                                                            }
                                                                                                                                                                            break;
                                                                                                                                                                        } else {
                                                                                                                                                                            if (isPrimaryRay && hit.type === "platform") {
                                                                                                                                                                                rayImpactPoints.push({
                                                                                                                                                                                    x: hit.x,
                                                                                                                                                                                    y: hit.y,
                                                                                                                                                                                    kind: "absorb"
                                                                                                                                                                                });
                                                                                                                                                                            }
                                                                                                                                                                            break;
                                                                                                                                                                        }
                                                                                                                                                                    }
                                                                                                                                                                }

                                                                                                                                                                context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                context.fillRect(-78, -16, 156, 16);
                                                                                                                                                                if (!hit.isFrontFace) {
                                                                                                                                                                    break;
                                                                                                                                                                }
                                                                                                                                                                function traceSolarRays() {
                                                                                                                                                                    lightRaySegments.length = 0;
                                                                                                                                                                    focusSubRaySegments.length = 0;
                                                                                                                                                                    rayImpactPoints.length = 0;

                                                                                                                                                                    // Crimson pillars
                                                                                                                                                                    context.fillStyle = PALETTE.palacePillar;
                                                                                                                                                                    for (const px of [-60, -20, 20, 60]) {
                                                                                                                                                                        context.fillRect(px - 4, -74, 8, 58);
                                                                                                                                                                        const reflected = reflectVector(dx, dy, hit.nx, hit.ny);
                                                                                                                                                                        ox = hit.x;
                                                                                                                                                                        oy = hit.y;
                                                                                                                                                                        dx = reflected.x;
                                                                                                                                                                        dy = reflected.y;
                                                                                                                                                                        ignoreMirrorId = hit.mirror.id;
                                                                                                                                                                    } else if (hit.type === "receiver") {
                                                                                                                                                                        hit.receiver.isLit = true;
                                                                                                                                                                        if (recordImpacts) {
                                                                                                                                                                            rayImpactPoints.push({
                                                                                                                                                                                x: hit.x,
                                                                                                                                                                                y: hit.y,
                                                                                                                                                                                kind: "receiver"
                                                                                                                                                                            });
                                                                                                                                                                        }
                                                                                                                                                                        break;
                                                                                                                                                                    } else {
                                                                                                                                                                        if (recordImpacts && hit.type === "platform") {
                                                                                                                                                                            rayImpactPoints.push({
                                                                                                                                                                                x: hit.x,
                                                                                                                                                                                y: hit.y,
                                                                                                                                                                                kind: "absorb"
                                                                                                                                                                            });
                                                                                                                                                                        }
                                                                                                                                                                        break;
                                                                                                                                                                    }
                                                                                                                                                                }
                                                                                                                                                            }
                                                                                                                                                            for (const mirror of scene.mirrors) {
                                                                                                                                                                mirror.isLit = false;
                                                                                                                                                            }
                                                                                                                                                            for (const rec of scene.receivers) {
                                                                                                                                                                rec.isLit = false;
                                                                                                                                                                rec.isWrongBeam = false;
                                                                                                                                                                rec.wrongReason = "";
                                                                                                                                                            }

                                                                                                                                                            // Back lattice screen
                                                                                                                                                            context.fillStyle = "rgba(38, 22, 18, 0.85)";
                                                                                                                                                            context.fillRect(-52, -70, 104, 52);
                                                                                                                                                            function traceSolarRays() {
                                                                                                                                                                lightRaySegments.length = 0;
                                                                                                                                                                focusSubRaySegments.length = 0;
                                                                                                                                                                rayImpactPoints.length = 0;
                                                                                                                                                                const primaryTarget = scene.mirrors[0];
                                                                                                                                                                const sunDir = normalizeVector(primaryTarget.x - scene.sun.x, primaryTarget.y - scene.sun.y);
                                                                                                                                                                const startDist = scene.sun.radius + 4;
                                                                                                                                                                const originX = scene.sun.x + sunDir.x * startDist;
                                                                                                                                                                const originY = scene.sun.y + sunDir.y * startDist;

                                                                                                                                                                // Hanging warm paper lantern inside pavilion
                                                                                                                                                                context.fillStyle = "rgba(255, 224, 130, 0.85)";
                                                                                                                                                                context.beginPath();
                                                                                                                                                                context.ellipse(0, -48, 8, 11, 0, 0, Math.PI * 2);
                                                                                                                                                                context.fill();
                                                                                                                                                                for (const mirror of scene.mirrors) {
                                                                                                                                                                    mirror.isLit = false;
                                                                                                                                                                }
                                                                                                                                                                for (const rec of scene.receivers) {
                                                                                                                                                                    rec.isLit = false;
                                                                                                                                                                }
                                                                                                                                                                // Primary concentrated solar beam (Sun -> M1 -> M2 -> Jade Receiver R1)
                                                                                                                                                                traceSingleRay(originX, originY, sunDir.x, sunDir.y, lightRaySegments, true);

                                                                                                                                                                drawCurvedRoof(context, 0, -74, 166, 28);
                                                                                                                                                                context.restore();
                                                                                                                                                                const primaryTarget = scene.mirrors[0];
                                                                                                                                                                const sunDir = normalizeVector(primaryTarget.x - scene.sun.x, primaryTarget.y - scene.sun.y);
                                                                                                                                                                const startDist = scene.sun.radius + 4;
                                                                                                                                                                const originX = scene.sun.x + sunDir.x * startDist;
                                                                                                                                                                const originY = scene.sun.y + sunDir.y * startDist;
                                                                                                                                                                // Two subtle parallel outer rays demonstrating parabolic dish curvature & convergence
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

                                                                                                                                                            // Primary concentrated solar beam (Sun -> M1 -> M2 -> Receivers)
                                                                                                                                                            traceSingleRay(originX, originY, sunDir.x, sunDir.y, lightRaySegments, true);
                                                                                                                                                            function spawnReceiverSparks(x, y, count, burst = false) {
                                                                                                                                                                for (let i = 0; i < count; i++) {
                                                                                                                                                                    const angle = burst ? (Math.PI * 2 * i) / count + Math.random() * 0.3 : -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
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

                                                                                                                                                            // Two subtle parallel outer rays demonstrating parabolic dish curvature & convergence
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

                                                                                                                                                        function drawPalaceWindows(context, startX, y, count, spacing, width, height) {
                                                                                                                                                            for (let i = 0; i < count; i++) {
                                                                                                                                                                const wx = startX + i * spacing;
                                                                                                                                                                context.fillStyle = "rgba(250, 206, 102, 0.42)";
                                                                                                                                                                context.fillRect(wx, y, width, height);
                                                                                                                                                                context.strokeStyle = PALETTE.goldDark;
                                                                                                                                                                context.lineWidth = 1.5;
                                                                                                                                                                context.strokeRect(wx, y, width, height);
                                                                                                                                                                function updateSolarReceivers(dt) {
                                                                                                                                                                    for (const rec of scene.receivers) {
                                                                                                                                                                        if (rec.isLit) {
                                                                                                                                                                            rec.charge = Math.min(1, rec.charge + REFLECTOR_CONFIG.receiverChargeRate * dt);
                                                                                                                                                                            if (rec.charge >= 1 && !rec.isActive) {
                                                                                                                                                                                rec.isActive = true;
                                                                                                                                                                                gameState.score += 500;
                                                                                                                                                                                spawnPlayerDust(rec.x, rec.y - 6, 12);
                                                                                                                                                                            }
                                                                                                                                                                        } else if (!rec.isActive) {
                                                                                                                                                                            rec.charge = Math.max(0, rec.charge - REFLECTOR_CONFIG.receiverDecayRate * dt);
                                                                                                                                                                        }
                                                                                                                                                                    }
                                                                                                                                                                }
                                                                                                                                                                function updateSolarReceivers(dt) {
                                                                                                                                                                    for (const rec of scene.receivers) {
                                                                                                                                                                        if (rec.isActive) {
                                                                                                                                                                            rec.activationAnim = Math.min(1, rec.activationAnim + dt * 1.3);
                                                                                                                                                                            if (Math.random() < dt * 7) {
                                                                                                                                                                                spawnReceiverSparks(rec.x, rec.y - 4, 1, false);
                                                                                                                                                                            }
                                                                                                                                                                            continue;
                                                                                                                                                                        }

                                                                                                                                                                        function drawCurvedRoof(context, cx, eaveY, span, height) {
                                                                                                                                                                            const half = span / 2;
                                                                                                                                                                            function updateDustMotes(dt) {
                                                                                                                                                                                for (const mote of scene.dustMotes) {
                                                                                                                                                                                    mote.x += mote.speedX * dt;
                                                                                                                                                                                    mote.y += (mote.speedY + Math.sin(gameState.pulsePhase + mote.phase) * 4) * dt;
                                                                                                                                                                                    if (rec.isLit && rec.isTarget) {
                                                                                                                                                                                        rec.charge = Math.min(1, rec.charge + REFLECTOR_CONFIG.receiverChargeRate * dt);
                                                                                                                                                                                        if (Math.random() < dt * 14) {
                                                                                                                                                                                            spawnReceiverSparks(rec.x, rec.y - 4, 1, false);
                                                                                                                                                                                        }

                                                                                                                                                                                        // Jade-glazed curved imperial roof
                                                                                                                                                                                        context.fillStyle = PALETTE.palaceRoof;
                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                        context.moveTo(cx - half, eaveY);
                                                                                                                                                                                        context.quadraticCurveTo(cx - half * 0.45, eaveY - height * 0.35, cx, eaveY - height);
                                                                                                                                                                                        context.quadraticCurveTo(cx + half * 0.45, eaveY - height * 0.35, cx + half, eaveY);
                                                                                                                                                                                        context.quadraticCurveTo(cx, eaveY + 6, cx - half, eaveY);
                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                        context.fill();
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
                                                                                                                                                                                if (rec.charge >= 1) {
                                                                                                                                                                                    rec.isActive = true;
                                                                                                                                                                                    rec.activationAnim = 0.01;
                                                                                                                                                                                    const timeBonus = Math.max(0, Math.round(500 - gameState.elapsedTime * 8));
                                                                                                                                                                                    gameState.score += 1000 + timeBonus;
                                                                                                                                                                                    gameState.puzzleCompleted = true;
                                                                                                                                                                                    gameState.completionTimer = 0;
                                                                                                                                                                                    if (rec.lastBeamPath.length > 0) {
                                                                                                                                                                                        gameState.completedPath = rec.lastBeamPath.join(" → ");
                                                                                                                                                                                    }
                                                                                                                                                                                    spawnReceiverSparks(rec.x, rec.y - 4, 24, true);
                                                                                                                                                                                }
                                                                                                                                                                            } else {
                                                                                                                                                                                rec.charge = Math.max(0, rec.charge - REFLECTOR_CONFIG.receiverDecayRate * dt);
                                                                                                                                                                            }
                                                                                                                                                                        }
                                                                                                                                                                    }

                                                                                                                                                                    // Golden roof ridge & upturned eave trim
                                                                                                                                                                    context.strokeStyle = PALETTE.palaceRoofTrim;
                                                                                                                                                                    context.lineWidth = 2.5;
                                                                                                                                                                    context.beginPath();
                                                                                                                                                                    context.moveTo(cx - half - 4, eaveY - 4);
                                                                                                                                                                    context.quadraticCurveTo(cx - half * 0.5, eaveY + 6, cx, eaveY + 3);
                                                                                                                                                                    context.quadraticCurveTo(cx + half * 0.5, eaveY + 6, cx + half + 4, eaveY - 4);
                                                                                                                                                                    context.stroke();
                                                                                                                                                                    // --------------------------------------------------------------------------
                                                                                                                                                                    // Rendering — Imperial Terrace Garden, Light Rays & Game Objects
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
                                                                                                                                                                        drawLightRays(context);
                                                                                                                                                                        drawPlayerDust(context);
                                                                                                                                                                        drawPlayer(context);
                                                                                                                                                                        drawMirrorPrompts(context);
                                                                                                                                                                        drawForegroundFrameAndMotes(context);
                                                                                                                                                                        function updateDustMotes(dt) {
                                                                                                                                                                            for (const mote of scene.dustMotes) {
                                                                                                                                                                                mote.x += mote.speedX * dt;
                                                                                                                                                                                mote.y += (mote.speedY + Math.sin(gameState.pulsePhase + mote.phase) * 4) * dt;

                                                                                                                                                                                if (gameState.mode === GAME_STATES.PLAYING) {
                                                                                                                                                                                    drawSubtleStatusBanner(context);
                                                                                                                                                                                }
                                                                                                                                                                            }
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

                                                                                                                                                                    function drawGoldenSunbeams(context) {
                                                                                                                                                                        context.save();
                                                                                                                                                                        const { x: sx, y: sy } = scene.sun;
                                                                                                                                                                        const shimmer = 0.06 + 0.02 * Math.sin(gameState.pulsePhase * 0.9);
                                                                                                                                                                        function drawSkyAndSun(context) {
                                                                                                                                                                            const skyGrad = context.createLinearGradient(0, 0, 0, TERRACE_FLOOR_Y);
                                                                                                                                                                            skyGrad.addColorStop(0, PALETTE.skyTop);
                                                                                                                                                                            skyGrad.addColorStop(0.48, PALETTE.skyMid);
                                                                                                                                                                            skyGrad.addColorStop(0.84, PALETTE.skyHorizon);
                                                                                                                                                                            skyGrad.addColorStop(1, PALETTE.skyGlow);
                                                                                                                                                                            // --------------------------------------------------------------------------
                                                                                                                                                                            // Rendering — Imperial Terrace Garden, Light Rays & Game Objects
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
                                                                                                                                                                                drawLightRays(context);
                                                                                                                                                                                drawReceiverSparks(context);
                                                                                                                                                                                drawPlayerDust(context);
                                                                                                                                                                                drawPlayer(context);
                                                                                                                                                                                drawMirrorPrompts(context);
                                                                                                                                                                                drawReceiverFeedback(context);
                                                                                                                                                                                drawForegroundFrameAndMotes(context);

                                                                                                                                                                                const beamTargets = [
                                                                                                                                                                                    { x1: 160, x2: 330 },
                                                                                                                                                                                    { x1: 390, x2: 600 },
                                                                                                                                                                                    { x1: 640, x2: 870 }
                                                                                                                                                                                ];
                                                                                                                                                                                context.fillStyle = skyGrad;
                                                                                                                                                                                context.fillRect(0, 0, CANVAS_WIDTH, TERRACE_FLOOR_Y);
                                                                                                                                                                                if (gameState.mode === GAME_STATES.PLAYING) {
                                                                                                                                                                                    drawSubtleStatusBanner(context);
                                                                                                                                                                                    if (gameState.puzzleCompleted) {
                                                                                                                                                                                        drawSuccessBanner(context);
                                                                                                                                                                                    }
                                                                                                                                                                                }
                                                                                                                                                                            }

                                                                                                                                                                            for (const beam of beamTargets) {
                                                                                                                                                                                const grad = context.createLinearGradient(sx, sy, (beam.x1 + beam.x2) / 2, TERRACE_FLOOR_Y);
                                                                                                                                                                                grad.addColorStop(0, `rgba(255, 232, 148, ${shimmer * 2.2})`);
                                                                                                                                                                                grad.addColorStop(0.65, `rgba(255, 214, 112, ${shimmer})`);
                                                                                                                                                                                grad.addColorStop(1, "rgba(255, 214, 112, 0)");
                                                                                                                                                                                // Warm sun halo
                                                                                                                                                                                const { x, y, radius } = scene.sun;
                                                                                                                                                                                const pulse = Math.sin(gameState.pulsePhase) * 3;
                                                                                                                                                                                const halo = context.createRadialGradient(x, y, radius * 0.3, x, y, radius * 5.2 + pulse);
                                                                                                                                                                                halo.addColorStop(0, "rgba(255, 245, 195, 0.95)");
                                                                                                                                                                                halo.addColorStop(0.25, "rgba(252, 212, 114, 0.45)");
                                                                                                                                                                                halo.addColorStop(0.6, "rgba(229, 168, 76, 0.14)");
                                                                                                                                                                                halo.addColorStop(1, "rgba(229, 168, 76, 0)");
                                                                                                                                                                                function drawSkyAndSun(context) {
                                                                                                                                                                                    const skyGrad = context.createLinearGradient(0, 0, 0, TERRACE_FLOOR_Y);
                                                                                                                                                                                    skyGrad.addColorStop(0, PALETTE.skyTop);
                                                                                                                                                                                    skyGrad.addColorStop(0.48, PALETTE.skyMid);
                                                                                                                                                                                    skyGrad.addColorStop(0.84, PALETTE.skyHorizon);
                                                                                                                                                                                    skyGrad.addColorStop(1, PALETTE.skyGlow);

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
                                                                                                                                                                            context.fillStyle = halo;
                                                                                                                                                                            context.beginPath();
                                                                                                                                                                            context.arc(x, y, radius * 5.2 + pulse, 0, Math.PI * 2);
                                                                                                                                                                            context.fill();
                                                                                                                                                                            context.fillStyle = skyGrad;
                                                                                                                                                                            context.fillRect(0, 0, CANVAS_WIDTH, TERRACE_FLOOR_Y);

                                                                                                                                                                            function drawTerraceBalustrade(context) {
                                                                                                                                                                                const railY = 442;
                                                                                                                                                                                const baseY = 480;
                                                                                                                                                                                // Crisp golden sun disc
                                                                                                                                                                                const discGrad = context.createRadialGradient(x - 6, y - 6, 4, x, y, radius);
                                                                                                                                                                                discGrad.addColorStop(0, "#fffbe0");
                                                                                                                                                                                discGrad.addColorStop(0.7, "#ffe082");
                                                                                                                                                                                discGrad.addColorStop(1, "#f2b64b");
                                                                                                                                                                                // Warm sun halo
                                                                                                                                                                                const { x, y, radius } = scene.sun;
                                                                                                                                                                                const pulse = Math.sin(gameState.pulsePhase) * 3;
                                                                                                                                                                                const halo = context.createRadialGradient(x, y, radius * 0.3, x, y, radius * 5.2 + pulse);
                                                                                                                                                                                halo.addColorStop(0, "rgba(255, 245, 195, 0.95)");
                                                                                                                                                                                halo.addColorStop(0.25, "rgba(252, 212, 114, 0.45)");
                                                                                                                                                                                halo.addColorStop(0.6, "rgba(229, 168, 76, 0.14)");
                                                                                                                                                                                halo.addColorStop(1, "rgba(229, 168, 76, 0)");

                                                                                                                                                                                // Carved jade-marble railing top & bottom bars
                                                                                                                                                                                context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                context.fillRect(0, railY, CANVAS_WIDTH, 7);
                                                                                                                                                                                context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                context.fillRect(0, baseY - 10, CANVAS_WIDTH, 10);
                                                                                                                                                                                context.fillStyle = discGrad;
                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                context.arc(x, y, radius, 0, Math.PI * 2);
                                                                                                                                                                                context.fill();
                                                                                                                                                                            }
                                                                                                                                                                            context.fillStyle = halo;
                                                                                                                                                                            context.beginPath();
                                                                                                                                                                            context.arc(x, y, radius * 5.2 + pulse, 0, Math.PI * 2);
                                                                                                                                                                            context.fill();

                                                                                                                                                                            // Balusters
                                                                                                                                                                            for (let x = 24; x < CANVAS_WIDTH; x += 48) {
                                                                                                                                                                                context.fillStyle = "#629481";
                                                                                                                                                                                context.fillRect(x - 5, railY + 7, 10, baseY - railY - 17);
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
                                                                                                                                                                                // Crisp golden sun disc
                                                                                                                                                                                const discGrad = context.createRadialGradient(x - 6, y - 6, 4, x, y, radius);
                                                                                                                                                                                discGrad.addColorStop(0, "#fffbe0");
                                                                                                                                                                                discGrad.addColorStop(0.7, "#ffe082");
                                                                                                                                                                                discGrad.addColorStop(1, "#f2b64b");

                                                                                                                                                                                // Major carved posts with jade lotus finials
                                                                                                                                                                                for (let x = 74; x < CANVAS_WIDTH; x += 140) {
                                                                                                                                                                                    context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                    context.fillRect(x - 8, railY - 8, 16, baseY - railY + 8);
                                                                                                                                                                                    context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                    context.arc(x, railY - 12, 5, 0, Math.PI * 2);
                                                                                                                                                                                    context.fill();
                                                                                                                                                                                }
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
                                                                                                                                                                            context.fillStyle = discGrad;
                                                                                                                                                                            context.beginPath();
                                                                                                                                                                            context.arc(x, y, radius, 0, Math.PI * 2);
                                                                                                                                                                            context.fill();
                                                                                                                                                                        }

                                                                                                                                                                        // Stone terrace lanterns
                                                                                                                                                                        for (const lantern of scene.lanterns) {
                                                                                                                                                                            drawStoneLantern(context, lantern.x, lantern.y);
                                                                                                                                                                        }
                                                                                                                                                                        function drawPalaceArchitecture(context) {
                                                                                                                                                                            drawPagodaTower(context, 480, 435, 1.0);
                                                                                                                                                                            drawSidePavilion(context, 168, 435, 0.88);
                                                                                                                                                                            drawSidePavilion(context, 795, 435, 0.92);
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

                                                                                                                                                                                const wallGrad = context.createLinearGradient(0, 435, 0, TERRACE_FLOOR_Y);
                                                                                                                                                                                wallGrad.addColorStop(0, "#2f574b");
                                                                                                                                                                                wallGrad.addColorStop(1, "#18332b");
                                                                                                                                                                                context.fillStyle = wallGrad;
                                                                                                                                                                                context.fillRect(0, 435, CANVAS_WIDTH, TERRACE_FLOOR_Y - 435);
                                                                                                                                                                            }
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

                                                                                                                                                                        function drawPagodaTower(context, cx, baseY, scale) {
                                                                                                                                                                            context.save();
                                                                                                                                                                            context.translate(cx, baseY);
                                                                                                                                                                            context.scale(scale, scale);
                                                                                                                                                                            function drawPalaceArchitecture(context) {
                                                                                                                                                                                drawPagodaTower(context, 480, 435, 1.0);
                                                                                                                                                                                drawSidePavilion(context, 168, 435, 0.88);
                                                                                                                                                                                drawSidePavilion(context, 795, 435, 0.92);

                                                                                                                                                                                context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                context.fillRect(-120, -24, 240, 24);
                                                                                                                                                                                context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                context.fillRect(-108, -32, 216, 8);
                                                                                                                                                                                const wallGrad = context.createLinearGradient(0, 435, 0, TERRACE_FLOOR_Y);
                                                                                                                                                                                wallGrad.addColorStop(0, "#2f574b");
                                                                                                                                                                                wallGrad.addColorStop(1, "#18332b");
                                                                                                                                                                                context.fillStyle = wallGrad;
                                                                                                                                                                                context.fillRect(0, 435, CANVAS_WIDTH, TERRACE_FLOOR_Y - 435);
                                                                                                                                                                            }

                                                                                                                                                                            context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                            context.fillRect(-86, -92, 172, 60);
                                                                                                                                                                            drawPalaceWindows(context, -66, -78, 3, 44, 28, 30);
                                                                                                                                                                            drawCurvedRoof(context, 0, -92, 232, 34);
                                                                                                                                                                            function drawPagodaTower(context, cx, baseY, scale) {
                                                                                                                                                                                context.save();
                                                                                                                                                                                context.translate(cx, baseY);
                                                                                                                                                                                context.scale(scale, scale);

                                                                                                                                                                                context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                context.fillRect(-62, -156, 124, 46);
                                                                                                                                                                                drawPalaceWindows(context, -42, -144, 2, 46, 24, 24);
                                                                                                                                                                                drawCurvedRoof(context, 0, -156, 178, 28);
                                                                                                                                                                                context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                context.fillRect(-120, -24, 240, 24);
                                                                                                                                                                                context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                context.fillRect(-108, -32, 216, 8);

                                                                                                                                                                                context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                context.fillRect(-38, -206, 76, 36);
                                                                                                                                                                                drawCurvedRoof(context, 0, -206, 122, 24);
                                                                                                                                                                                context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                context.fillRect(-86, -92, 172, 60);
                                                                                                                                                                                drawPalaceWindows(context, -66, -78, 3, 44, 28, 30);
                                                                                                                                                                                drawCurvedRoof(context, 0, -92, 232, 34);

                                                                                                                                                                                context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                context.moveTo(-5, -228);
                                                                                                                                                                                context.lineTo(0, -264);
                                                                                                                                                                                context.lineTo(5, -228);
                                                                                                                                                                                context.closePath();
                                                                                                                                                                                context.fill();
                                                                                                                                                                                context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                context.fillRect(-62, -156, 124, 46);
                                                                                                                                                                                drawPalaceWindows(context, -42, -144, 2, 46, 24, 24);
                                                                                                                                                                                drawCurvedRoof(context, 0, -156, 178, 28);

                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                context.arc(0, -242, 6, 0, Math.PI * 2);
                                                                                                                                                                                context.fill();
                                                                                                                                                                                context.fillStyle = PALETTE.palaceWall;
                                                                                                                                                                                context.fillRect(-38, -206, 76, 36);
                                                                                                                                                                                drawCurvedRoof(context, 0, -206, 122, 24);

                                                                                                                                                                                context.restore();
                                                                                                                                                                            }
                                                                                                                                                                            context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                            context.beginPath();
                                                                                                                                                                            context.moveTo(-5, -228);
                                                                                                                                                                            context.lineTo(0, -264);
                                                                                                                                                                            context.lineTo(5, -228);
                                                                                                                                                                            context.closePath();
                                                                                                                                                                            context.fill();

                                                                                                                                                                            function drawSidePavilion(context, cx, baseY, scale) {
                                                                                                                                                                                context.save();
                                                                                                                                                                                context.translate(cx, baseY);
                                                                                                                                                                                context.scale(scale, scale);
                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                context.arc(0, -242, 6, 0, Math.PI * 2);
                                                                                                                                                                                context.fill();

                                                                                                                                                                                context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                context.fillRect(-78, -16, 156, 16);
                                                                                                                                                                                context.restore();
                                                                                                                                                                            }

                                                                                                                                                                            context.fillStyle = PALETTE.palacePillar;
                                                                                                                                                                            for (const px of [-60, -20, 20, 60]) {
                                                                                                                                                                                context.fillRect(px - 4, -74, 8, 58);
                                                                                                                                                                            }
                                                                                                                                                                            function drawSidePavilion(context, cx, baseY, scale) {
                                                                                                                                                                                context.save();
                                                                                                                                                                                context.translate(cx, baseY);
                                                                                                                                                                                context.scale(scale, scale);

                                                                                                                                                                                function drawStoneLantern(context, x, y) {
                                                                                                                                                                                    const flicker = 0.78 + 0.22 * Math.sin(gameState.pulsePhase * 3 + x);
                                                                                                                                                                                    context.save();
                                                                                                                                                                                    context.fillStyle = "rgba(38, 22, 18, 0.85)";
                                                                                                                                                                                    context.fillRect(-52, -70, 104, 52);
                                                                                                                                                                                    context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                    context.fillRect(-78, -16, 156, 16);

                                                                                                                                                                                    // Pedestal & fire-box
                                                                                                                                                                                    context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                    context.fillRect(x - 9, y + 10, 18, 10);
                                                                                                                                                                                    context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                    context.fillRect(x - 7, y - 6, 14, 16);
                                                                                                                                                                                    context.fillStyle = "rgba(255, 224, 130, 0.85)";
                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                    context.ellipse(0, -48, 8, 11, 0, 0, Math.PI * 2);
                                                                                                                                                                                    context.fill();
                                                                                                                                                                                    context.fillStyle = PALETTE.palacePillar;
                                                                                                                                                                                    for (const px of [-60, -20, 20, 60]) {
                                                                                                                                                                                        context.fillRect(px - 4, -74, 8, 58);
                                                                                                                                                                                    }

                                                                                                                                                                                    // Warm amber glow inside lantern
                                                                                                                                                                                    const glow = context.createRadialGradient(x, y + 2, 1, x, y + 2, 24);
                                                                                                                                                                                    glow.addColorStop(0, `rgba(255, 232, 145, ${0.95 * flicker})`);
                                                                                                                                                                                    glow.addColorStop(0.5, `rgba(255, 180, 70, ${0.4 * flicker})`);
                                                                                                                                                                                    glow.addColorStop(1, "rgba(255, 180, 70, 0)");
                                                                                                                                                                                    context.fillStyle = glow;
                                                                                                                                                                                    drawCurvedRoof(context, 0, -74, 166, 28);
                                                                                                                                                                                    context.restore();
                                                                                                                                                                                }
                                                                                                                                                                                context.fillStyle = "rgba(38, 22, 18, 0.85)";
                                                                                                                                                                                context.fillRect(-52, -70, 104, 52);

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
                                                                                                                                                                                context.fillStyle = "rgba(255, 224, 130, 0.85)";
                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                context.ellipse(0, -48, 8, 11, 0, 0, Math.PI * 2);
                                                                                                                                                                                context.fill();

                                                                                                                                                                                function drawCurvedRoof(context, cx, eaveY, span, height) {
                                                                                                                                                                                    const half = span / 2;
                                                                                                                                                                                    drawCurvedRoof(context, 0, -74, 166, 28);
                                                                                                                                                                                    context.restore();
                                                                                                                                                                                }

                                                                                                                                                                                context.fillStyle = PALETTE.palaceRoof;
                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                context.moveTo(cx - half, eaveY);
                                                                                                                                                                                context.quadraticCurveTo(cx - half * 0.45, eaveY - height * 0.35, cx, eaveY - height);
                                                                                                                                                                                context.quadraticCurveTo(cx + half * 0.45, eaveY - height * 0.35, cx + half, eaveY);
                                                                                                                                                                                context.quadraticCurveTo(cx, eaveY + 6, cx - half, eaveY);
                                                                                                                                                                                context.closePath();
                                                                                                                                                                                context.fill();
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

                                                                                                                                                                                context.strokeStyle = PALETTE.palaceRoofTrim;
                                                                                                                                                                                context.lineWidth = 2.5;
                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                context.moveTo(cx - half - 4, eaveY - 4);
                                                                                                                                                                                context.quadraticCurveTo(cx - half * 0.5, eaveY + 6, cx, eaveY + 3);
                                                                                                                                                                                context.quadraticCurveTo(cx + half * 0.5, eaveY + 6, cx + half + 4, eaveY - 4);
                                                                                                                                                                                context.stroke();
                                                                                                                                                                            }
                                                                                                                                                                            function drawCurvedRoof(context, cx, eaveY, span, height) {
                                                                                                                                                                                const half = span / 2;

                                                                                                                                                                                function drawGoldenSunbeams(context) {
                                                                                                                                                                                    context.save();
                                                                                                                                                                                    const { x: sx, y: sy } = scene.sun;
                                                                                                                                                                                    const shimmer = 0.05 + 0.015 * Math.sin(gameState.pulsePhase * 0.9);
                                                                                                                                                                                    context.fillStyle = PALETTE.palaceRoof;
                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                    context.moveTo(cx - half, eaveY);
                                                                                                                                                                                    context.quadraticCurveTo(cx - half * 0.45, eaveY - height * 0.35, cx, eaveY - height);
                                                                                                                                                                                    context.quadraticCurveTo(cx + half * 0.45, eaveY - height * 0.35, cx + half, eaveY);
                                                                                                                                                                                    context.quadraticCurveTo(cx, eaveY + 6, cx - half, eaveY);
                                                                                                                                                                                    context.closePath();
                                                                                                                                                                                    context.fill();

                                                                                                                                                                                    const beamTargets = [
                                                                                                                                                                                        { x1: 160, x2: 330 },
                                                                                                                                                                                        { x1: 390, x2: 600 },
                                                                                                                                                                                        { x1: 640, x2: 870 }
                                                                                                                                                                                    ];
                                                                                                                                                                                    context.strokeStyle = PALETTE.palaceRoofTrim;
                                                                                                                                                                                    context.lineWidth = 2.5;
                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                    context.moveTo(cx - half - 4, eaveY - 4);
                                                                                                                                                                                    context.quadraticCurveTo(cx - half * 0.5, eaveY + 6, cx, eaveY + 3);
                                                                                                                                                                                    context.quadraticCurveTo(cx + half * 0.5, eaveY + 6, cx + half + 4, eaveY - 4);
                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                }

                                                                                                                                                                                for (const beam of beamTargets) {
                                                                                                                                                                                    const grad = context.createLinearGradient(sx, sy, (beam.x1 + beam.x2) / 2, TERRACE_FLOOR_Y);
                                                                                                                                                                                    grad.addColorStop(0, `rgba(255, 232, 148, ${shimmer * 2})`);
                                                                                                                                                                                    grad.addColorStop(0.65, `rgba(255, 214, 112, ${shimmer})`);
                                                                                                                                                                                    grad.addColorStop(1, "rgba(255, 214, 112, 0)");
                                                                                                                                                                                    function drawGoldenSunbeams(context) {
                                                                                                                                                                                        context.save();
                                                                                                                                                                                        const { x: sx, y: sy } = scene.sun;
                                                                                                                                                                                        const shimmer = 0.05 + 0.015 * Math.sin(gameState.pulsePhase * 0.9);

                                                                                                                                                                                        context.fillStyle = grad;
                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                        context.arc(x, y + 2, 24, 0, Math.PI * 2);
                                                                                                                                                                                        context.moveTo(sx + 8, sy + 10);
                                                                                                                                                                                        context.lineTo(beam.x2, TERRACE_FLOOR_Y);
                                                                                                                                                                                        context.lineTo(beam.x1, TERRACE_FLOOR_Y);
                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                        context.fill();
                                                                                                                                                                                    }
                                                                                                                                                                                    context.restore();
                                                                                                                                                                                }
                                                                                                                                                                                const beamTargets = [
                                                                                                                                                                                    { x1: 160, x2: 330 },
                                                                                                                                                                                    { x1: 390, x2: 600 },
                                                                                                                                                                                    { x1: 640, x2: 870 }
                                                                                                                                                                                ];

                                                                                                                                                                                context.fillStyle = "#ffeaa0";
                                                                                                                                                                                context.fillRect(x - 4, y - 3, 8, 10);
                                                                                                                                                                                function drawTerraceBalustrade(context) {
                                                                                                                                                                                    const railY = 442;
                                                                                                                                                                                    const baseY = 480;
                                                                                                                                                                                    for (const beam of beamTargets) {
                                                                                                                                                                                        const grad = context.createLinearGradient(sx, sy, (beam.x1 + beam.x2) / 2, TERRACE_FLOOR_Y);
                                                                                                                                                                                        grad.addColorStop(0, `rgba(255, 232, 148, ${shimmer * 2})`);
                                                                                                                                                                                        grad.addColorStop(0.65, `rgba(255, 214, 112, ${shimmer})`);
                                                                                                                                                                                        grad.addColorStop(1, "rgba(255, 214, 112, 0)");

                                                                                                                                                                                        // Curved cap
                                                                                                                                                                                        context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                        context.fillRect(0, railY, CANVAS_WIDTH, 7);
                                                                                                                                                                                        context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                        context.fillRect(0, baseY - 10, CANVAS_WIDTH, 10);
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

                                                                                                                                                                                for (let x = 24; x < CANVAS_WIDTH; x += 48) {
                                                                                                                                                                                    context.fillStyle = "#629481";
                                                                                                                                                                                    context.fillRect(x - 5, railY + 7, 10, baseY - railY - 17);
                                                                                                                                                                                }
                                                                                                                                                                                function drawTerraceBalustrade(context) {
                                                                                                                                                                                    const railY = 442;
                                                                                                                                                                                    const baseY = 480;

                                                                                                                                                                                    for (let x = 74; x < CANVAS_WIDTH; x += 140) {
                                                                                                                                                                                        context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                        context.fillRect(x - 8, railY - 8, 16, baseY - railY + 8);
                                                                                                                                                                                        context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                        context.moveTo(x - 14, y - 6);
                                                                                                                                                                                        context.quadraticCurveTo(x, y - 18, x + 14, y - 6);
                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                        context.arc(x, railY - 12, 5, 0, Math.PI * 2);
                                                                                                                                                                                        context.fill();
                                                                                                                                                                                    }
                                                                                                                                                                                    context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                    context.fillRect(0, railY, CANVAS_WIDTH, 7);
                                                                                                                                                                                    context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                    context.fillRect(0, baseY - 10, CANVAS_WIDTH, 10);

                                                                                                                                                                                    context.restore();
                                                                                                                                                                                    for (const lantern of scene.lanterns) {
                                                                                                                                                                                        drawStoneLantern(context, lantern.x, lantern.y);
                                                                                                                                                                                    }
                                                                                                                                                                                }
                                                                                                                                                                                for (let x = 24; x < CANVAS_WIDTH; x += 48) {
                                                                                                                                                                                    context.fillStyle = "#629481";
                                                                                                                                                                                    context.fillRect(x - 5, railY + 7, 10, baseY - railY - 17);
                                                                                                                                                                                }

                                                                                                                                                                                function drawGardenFoliage(context) {
                                                                                                                                                                                    // Bamboo stalks framing the left and right edges of the terrace
                                                                                                                                                                                    drawBambooCluster(context, 28, TERRACE_FLOOR_Y, 5, 1);
                                                                                                                                                                                    drawBambooCluster(context, 932, TERRACE_FLOOR_Y, 5, -1);
                                                                                                                                                                                    function drawStoneLantern(context, x, y) {
                                                                                                                                                                                        const flicker = 0.78 + 0.22 * Math.sin(gameState.pulsePhase * 3 + x);
                                                                                                                                                                                        context.save();
                                                                                                                                                                                        for (let x = 74; x < CANVAS_WIDTH; x += 140) {
                                                                                                                                                                                            context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                            context.fillRect(x - 8, railY - 8, 16, baseY - railY + 8);
                                                                                                                                                                                            context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                            context.arc(x, railY - 12, 5, 0, Math.PI * 2);
                                                                                                                                                                                            context.fill();
                                                                                                                                                                                        }

                                                                                                                                                                                        // Decorative courtyard bonsai pines on terrace corners
                                                                                                                                                                                        drawBonsaiTree(context, 62, TERRACE_FLOOR_Y);
                                                                                                                                                                                        drawBonsaiTree(context, 902, TERRACE_FLOOR_Y);
                                                                                                                                                                                    }
                                                                                                                                                                                    context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                    context.fillRect(x - 9, y + 10, 18, 10);
                                                                                                                                                                                    context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                    context.fillRect(x - 7, y - 6, 14, 16);
                                                                                                                                                                                    for (const lantern of scene.lanterns) {
                                                                                                                                                                                        drawStoneLantern(context, lantern.x, lantern.y);
                                                                                                                                                                                    }
                                                                                                                                                                                }

                                                                                                                                                                                function drawBambooCluster(context, baseX, baseY, count, dir) {
                                                                                                                                                                                    context.save();
                                                                                                                                                                                    for (let i = 0; i < count; i++) {
                                                                                                                                                                                        const bx = baseX + i * 7 * dir;
                                                                                                                                                                                        const height = 160 + (i % 3) * 42;
                                                                                                                                                                                        const bend = (i % 2 === 0 ? 1 : -0.5) * 10 * dir;
                                                                                                                                                                                        const glow = context.createRadialGradient(x, y + 2, 1, x, y + 2, 24);
                                                                                                                                                                                        glow.addColorStop(0, `rgba(255, 232, 145, ${0.95 * flicker})`);
                                                                                                                                                                                        glow.addColorStop(0.5, `rgba(255, 180, 70, ${0.4 * flicker})`);
                                                                                                                                                                                        glow.addColorStop(1, "rgba(255, 180, 70, 0)");
                                                                                                                                                                                        context.fillStyle = glow;
                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                        context.arc(x, y + 2, 24, 0, Math.PI * 2);
                                                                                                                                                                                        context.fill();
                                                                                                                                                                                        function drawStoneLantern(context, x, y) {
                                                                                                                                                                                            const flicker = 0.78 + 0.22 * Math.sin(gameState.pulsePhase * 3 + x);
                                                                                                                                                                                            context.save();

                                                                                                                                                                                            context.strokeStyle = i % 2 === 0 ? "#2d7c58" : "#1f5b41";
                                                                                                                                                                                            context.lineWidth = 4;
                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                            context.moveTo(bx, baseY);
                                                                                                                                                                                            context.quadraticCurveTo(bx + bend * 0.5, baseY - height * 0.5, bx + bend, baseY - height);
                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                            context.fillStyle = "#ffeaa0";
                                                                                                                                                                                            context.fillRect(x - 4, y - 3, 8, 10);
                                                                                                                                                                                            context.fillStyle = PALETTE.stoneMid;
                                                                                                                                                                                            context.fillRect(x - 9, y + 10, 18, 10);
                                                                                                                                                                                            context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                            context.fillRect(x - 7, y - 6, 14, 16);

                                                                                                                                                                                            // Leaf clusters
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
                                                                                                                                                                                    context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                    context.moveTo(x - 14, y - 6);
                                                                                                                                                                                    context.quadraticCurveTo(x, y - 18, x + 14, y - 6);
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

                                                                                                                                                                                    function drawBonsaiTree(context, x, y) {
                                                                                                                                                                                        context.save();
                                                                                                                                                                                        // Carved stone planter pot
                                                                                                                                                                                        context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                        context.fillRect(x - 22, y - 18, 44, 18);
                                                                                                                                                                                        context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                        context.fillRect(x - 24, y - 21, 48, 4);
                                                                                                                                                                                        context.restore();
                                                                                                                                                                                    }
                                                                                                                                                                                    context.fillStyle = "#ffeaa0";
                                                                                                                                                                                    context.fillRect(x - 4, y - 3, 8, 10);

                                                                                                                                                                                    // Twisted trunk
                                                                                                                                                                                    context.strokeStyle = "#4d3326";
                                                                                                                                                                                    context.lineWidth = 6;
                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                    function drawGardenFoliage(context) {
                                                                                                                                                                                        drawBambooCluster(context, 28, TERRACE_FLOOR_Y, 5, 1);
                                                                                                                                                                                        drawBambooCluster(context, 932, TERRACE_FLOOR_Y, 5, -1);
                                                                                                                                                                                        context.fillStyle = PALETTE.stoneLight;
                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                        context.moveTo(x - 14, y - 6);
                                                                                                                                                                                        context.quadraticCurveTo(x, y - 18, x + 14, y - 6);
                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                        context.fill();

                                                                                                                                                                                        drawBonsaiTree(context, 62, TERRACE_FLOOR_Y);
                                                                                                                                                                                        drawBonsaiTree(context, 902, TERRACE_FLOOR_Y);
                                                                                                                                                                                    }
                                                                                                                                                                                    context.restore();
                                                                                                                                                                                }

                                                                                                                                                                                function drawBambooCluster(context, baseX, baseY, count, dir) {
                                                                                                                                                                                    context.save();
                                                                                                                                                                                    for (let i = 0; i < count; i++) {
                                                                                                                                                                                        const bx = baseX + i * 7 * dir;
                                                                                                                                                                                        const height = 160 + (i % 3) * 42;
                                                                                                                                                                                        const bend = (i % 2 === 0 ? 1 : -0.5) * 10 * dir;
                                                                                                                                                                                        function drawGardenFoliage(context) {
                                                                                                                                                                                            drawBambooCluster(context, 28, TERRACE_FLOOR_Y, 5, 1);
                                                                                                                                                                                            drawBambooCluster(context, 932, TERRACE_FLOOR_Y, 5, -1);

                                                                                                                                                                                            context.strokeStyle = i % 2 === 0 ? "#2d7c58" : "#1f5b41";
                                                                                                                                                                                            context.lineWidth = 4;
                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                            context.moveTo(x, y - 21);
                                                                                                                                                                                            context.bezierCurveTo(x - 12, y - 42, x + 14, y - 55, x - 4, y - 72);
                                                                                                                                                                                            context.moveTo(bx, baseY);
                                                                                                                                                                                            context.quadraticCurveTo(bx + bend * 0.5, baseY - height * 0.5, bx + bend, baseY - height);
                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                            drawBonsaiTree(context, 62, TERRACE_FLOOR_Y);
                                                                                                                                                                                            drawBonsaiTree(context, 902, TERRACE_FLOOR_Y);
                                                                                                                                                                                        }

                                                                                                                                                                                        // Layered emerald foliage pads
                                                                                                                                                                                        const pads = [
                                                                                                                                                                                            { px: x - 14, py: y - 56, rx: 18, ry: 9 },
                                                                                                                                                                                            { px: x + 14, py: y - 64, rx: 16, ry: 8 },
                                                                                                                                                                                            { px: x - 2, py: y - 78, rx: 22, ry: 10 }
                                                                                                                                                                                        ];
                                                                                                                                                                                        for (const pad of pads) {
                                                                                                                                                                                            context.fillStyle = "#1d6449";
                                                                                                                                                                                            context.fillStyle = "#3ba173";
                                                                                                                                                                                            for (let s = 0.45; s <= 0.95; s += 0.25) {
                                                                                                                                                                                                const lx = bx + bend * s;
                                                                                                                                                                                                const ly = baseY - height * s;
                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                context.ellipse(pad.px, pad.py, pad.rx, pad.ry, 0, 0, Math.PI * 2);
                                                                                                                                                                                                context.ellipse(lx + 9 * dir, ly, 10, 3.2, 0.3 * dir, 0, Math.PI * 2);
                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                function drawBambooCluster(context, baseX, baseY, count, dir) {
                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                    for (let i = 0; i < count; i++) {
                                                                                                                                                                                                        const bx = baseX + i * 7 * dir;
                                                                                                                                                                                                        const height = 160 + (i % 3) * 42;
                                                                                                                                                                                                        const bend = (i % 2 === 0 ? 1 : -0.5) * 10 * dir;

                                                                                                                                                                                                        context.fillStyle = "#38a376";
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.ellipse(pad.px, pad.py - 3, pad.rx * 0.78, pad.ry * 0.65, 0, 0, Math.PI * 2);
                                                                                                                                                                                                        context.ellipse(lx - 7 * dir, ly - 5, 9, 2.8, -0.4 * dir, 0, Math.PI * 2);
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                }
                                                                                                                                                                                                context.restore();
                                                                                                                                                                                            }
                                                                                                                                                                                            context.strokeStyle = i % 2 === 0 ? "#2d7c58" : "#1f5b41";
                                                                                                                                                                                            context.lineWidth = 4;
                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                            context.moveTo(bx, baseY);
                                                                                                                                                                                            context.quadraticCurveTo(bx + bend * 0.5, baseY - height * 0.5, bx + bend, baseY - height);
                                                                                                                                                                                            context.stroke();

                                                                                                                                                                                            function drawTerraceFloorAndPool(context) {
                                                                                                                                                                                                // Main terrace stone floor strip
                                                                                                                                                                                                const floorGrad = context.createLinearGradient(0, TERRACE_FLOOR_Y, 0, 548);
                                                                                                                                                                                                floorGrad.addColorStop(0, "#46806c");
                                                                                                                                                                                                floorGrad.addColorStop(1, "#1e4438");
                                                                                                                                                                                                context.fillStyle = floorGrad;
                                                                                                                                                                                                context.fillRect(0, TERRACE_FLOOR_Y, CANVAS_WIDTH, 32);
                                                                                                                                                                                                function drawBonsaiTree(context, x, y) {
                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                    context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                    context.fillRect(x - 22, y - 18, 44, 18);
                                                                                                                                                                                                    context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                    context.fillRect(x - 24, y - 21, 48, 4);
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

                                                                                                                                                                                            // Floor tile seams
                                                                                                                                                                                            context.strokeStyle = "rgba(229, 190, 99, 0.25)";
                                                                                                                                                                                            context.lineWidth = 1.5;
                                                                                                                                                                                            context.strokeStyle = "#4d3326";
                                                                                                                                                                                            context.lineWidth = 6;
                                                                                                                                                                                            context.lineCap = "round";
                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                            context.moveTo(x, y - 21);
                                                                                                                                                                                            context.bezierCurveTo(x - 12, y - 42, x + 14, y - 55, x - 4, y - 72);
                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                            function drawBonsaiTree(context, x, y) {
                                                                                                                                                                                                context.save();
                                                                                                                                                                                                context.fillStyle = PALETTE.stoneDark;
                                                                                                                                                                                                context.fillRect(x - 22, y - 18, 44, 18);
                                                                                                                                                                                                context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                context.fillRect(x - 24, y - 21, 48, 4);

                                                                                                                                                                                                const pads = [
                                                                                                                                                                                                    { px: x - 14, py: y - 56, rx: 18, ry: 9 },
                                                                                                                                                                                                    { px: x + 14, py: y - 64, rx: 16, ry: 8 },
                                                                                                                                                                                                    { px: x - 2, py: y - 78, rx: 22, ry: 10 }
                                                                                                                                                                                                ];
                                                                                                                                                                                                for (const pad of pads) {
                                                                                                                                                                                                    context.fillStyle = "#1d6449";
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.moveTo(0, TERRACE_FLOOR_Y);
                                                                                                                                                                                                    context.lineTo(CANVAS_WIDTH, TERRACE_FLOOR_Y);
                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                    context.ellipse(pad.px, pad.py, pad.rx, pad.ry, 0, 0, Math.PI * 2);
                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                    context.strokeStyle = "#4d3326";
                                                                                                                                                                                                    context.lineWidth = 6;
                                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.moveTo(x, y - 21);
                                                                                                                                                                                                    context.bezierCurveTo(x - 12, y - 42, x + 14, y - 55, x - 4, y - 72);
                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                    for (let x = 60; x < CANVAS_WIDTH; x += 80) {
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(x, TERRACE_FLOOR_Y);
                                                                                                                                                                                                        context.lineTo(x - 18, 548);
                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    context.fillStyle = "#38a376";
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.ellipse(pad.px, pad.py - 3, pad.rx * 0.78, pad.ry * 0.65, 0, 0, Math.PI * 2);
                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                }
                                                                                                                                                                                                context.restore();
                                                                                                                                                                                            }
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

                                                                                                                                                                                                // Foreground lotus reflecting pool
                                                                                                                                                                                                const poolGrad = context.createLinearGradient(0, 548, 0, CANVAS_HEIGHT);
                                                                                                                                                                                                poolGrad.addColorStop(0, "#0f3331");
                                                                                                                                                                                                poolGrad.addColorStop(0.5, "#164642");
                                                                                                                                                                                                poolGrad.addColorStop(1, "#091f1e");
                                                                                                                                                                                                context.fillStyle = poolGrad;
                                                                                                                                                                                                context.fillRect(0, 548, CANVAS_WIDTH, CANVAS_HEIGHT - 548);
                                                                                                                                                                                                function drawTerraceFloorAndPool(context) {
                                                                                                                                                                                                    const floorGrad = context.createLinearGradient(0, TERRACE_FLOOR_Y, 0, 548);
                                                                                                                                                                                                    floorGrad.addColorStop(0, "#46806c");
                                                                                                                                                                                                    floorGrad.addColorStop(1, "#1e4438");
                                                                                                                                                                                                    context.fillStyle = floorGrad;
                                                                                                                                                                                                    context.fillRect(0, TERRACE_FLOOR_Y, CANVAS_WIDTH, 32);
                                                                                                                                                                                                    context.fillStyle = "#38a376";
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.ellipse(pad.px, pad.py - 3, pad.rx * 0.78, pad.ry * 0.65, 0, 0, Math.PI * 2);
                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                }
                                                                                                                                                                                                context.restore();
                                                                                                                                                                                            }

                                                                                                                                                                                            // Golden water shimmer lines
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
                                                                                                                                                                                            context.strokeStyle = "rgba(229, 190, 99, 0.25)";
                                                                                                                                                                                            context.lineWidth = 1.5;
                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                            context.moveTo(0, TERRACE_FLOOR_Y);
                                                                                                                                                                                            context.lineTo(CANVAS_WIDTH, TERRACE_FLOOR_Y);
                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                            function drawTerraceFloorAndPool(context) {
                                                                                                                                                                                                const floorGrad = context.createLinearGradient(0, TERRACE_FLOOR_Y, 0, 548);
                                                                                                                                                                                                floorGrad.addColorStop(0, "#46806c");
                                                                                                                                                                                                floorGrad.addColorStop(1, "#1e4438");
                                                                                                                                                                                                context.fillStyle = floorGrad;
                                                                                                                                                                                                context.fillRect(0, TERRACE_FLOOR_Y, CANVAS_WIDTH, 32);

                                                                                                                                                                                                // Lotus pads & blossoms
                                                                                                                                                                                                for (const lotus of scene.lotuses) {
                                                                                                                                                                                                    drawLotus(context, lotus);
                                                                                                                                                                                                }
                                                                                                                                                                                                for (let x = 60; x < CANVAS_WIDTH; x += 80) {
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.moveTo(x, TERRACE_FLOOR_Y);
                                                                                                                                                                                                    context.lineTo(x - 18, 548);
                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                }
                                                                                                                                                                                                context.strokeStyle = "rgba(229, 190, 99, 0.25)";
                                                                                                                                                                                                context.lineWidth = 1.5;
                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                context.moveTo(0, TERRACE_FLOOR_Y);
                                                                                                                                                                                                context.lineTo(CANVAS_WIDTH, TERRACE_FLOOR_Y);
                                                                                                                                                                                                context.stroke();

                                                                                                                                                                                                function drawLotus(context, lotus) {
                                                                                                                                                                                                    const bob = Math.sin(gameState.pulsePhase * 1.1 + lotus.phase) * 1.5;
                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                    context.translate(lotus.x, lotus.y + bob);
                                                                                                                                                                                                    context.scale(lotus.scale, lotus.scale);
                                                                                                                                                                                                    const poolGrad = context.createLinearGradient(0, 548, 0, CANVAS_HEIGHT);
                                                                                                                                                                                                    poolGrad.addColorStop(0, "#0f3331");
                                                                                                                                                                                                    poolGrad.addColorStop(0.5, "#164642");
                                                                                                                                                                                                    poolGrad.addColorStop(1, "#091f1e");
                                                                                                                                                                                                    context.fillStyle = poolGrad;
                                                                                                                                                                                                    context.fillRect(0, 548, CANVAS_WIDTH, CANVAS_HEIGHT - 548);
                                                                                                                                                                                                    for (let x = 60; x < CANVAS_WIDTH; x += 80) {
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.moveTo(x, TERRACE_FLOOR_Y);
                                                                                                                                                                                                        context.lineTo(x - 18, 548);
                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                    }

                                                                                                                                                                                                    // Jade lily pad
                                                                                                                                                                                                    context.fillStyle = "#227556";
                                                                                                                                                                                                    context.strokeStyle = "rgba(255, 224, 130, 0.22)";
                                                                                                                                                                                                    context.lineWidth = 1.2;
                                                                                                                                                                                                    for (let i = 0; i < 7; i++) {
                                                                                                                                                                                                        const rx = 90 + i * 130 + Math.sin(gameState.pulsePhase + i) * 8;
                                                                                                                                                                                                        const ry = 558 + (i % 3) * 12;
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.ellipse(0, 4, 22, 7, 0, 0.25, Math.PI * 1.9);
                                                                                                                                                                                                        context.lineTo(0, 4);
                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                        context.moveTo(rx - 28, ry);
                                                                                                                                                                                                        context.lineTo(rx + 28, ry);
                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    const poolGrad = context.createLinearGradient(0, 548, 0, CANVAS_HEIGHT);
                                                                                                                                                                                                    poolGrad.addColorStop(0, "#0f3331");
                                                                                                                                                                                                    poolGrad.addColorStop(0.5, "#164642");
                                                                                                                                                                                                    poolGrad.addColorStop(1, "#091f1e");
                                                                                                                                                                                                    context.fillStyle = poolGrad;
                                                                                                                                                                                                    context.fillRect(0, 548, CANVAS_WIDTH, CANVAS_HEIGHT - 548);

                                                                                                                                                                                                    // Blossom petals
                                                                                                                                                                                                    context.fillStyle = "#f7a8b8";
                                                                                                                                                                                                    for (const offset of [-6, 6, 0]) {
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.ellipse(offset, -2, 5, 9, offset * 0.05, 0, Math.PI * 2);
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    context.fillStyle = "#ffe599";
                                                                                                                                                                                                    for (const lotus of scene.lotuses) {
                                                                                                                                                                                                        drawLotus(context, lotus);
                                                                                                                                                                                                    }
                                                                                                                                                                                                }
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

                                                                                                                                                                                                function drawLotus(context, lotus) {
                                                                                                                                                                                                    const bob = Math.sin(gameState.pulsePhase * 1.1 + lotus.phase) * 1.5;
                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                    context.translate(lotus.x, lotus.y + bob);
                                                                                                                                                                                                    context.scale(lotus.scale, lotus.scale);
                                                                                                                                                                                                    for (const lotus of scene.lotuses) {
                                                                                                                                                                                                        drawLotus(context, lotus);
                                                                                                                                                                                                    }
                                                                                                                                                                                                }

                                                                                                                                                                                                context.fillStyle = "#227556";
                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                context.ellipse(0, 4, 22, 7, 0, 0.25, Math.PI * 1.9);
                                                                                                                                                                                                context.lineTo(0, 4);
                                                                                                                                                                                                context.closePath();
                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                function drawLotus(context, lotus) {
                                                                                                                                                                                                    const bob = Math.sin(gameState.pulsePhase * 1.1 + lotus.phase) * 1.5;
                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                    context.translate(lotus.x, lotus.y + bob);
                                                                                                                                                                                                    context.scale(lotus.scale, lotus.scale);

                                                                                                                                                                                                    context.fillStyle = "#f7a8b8";
                                                                                                                                                                                                    for (const offset of [-6, 6, 0]) {
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.arc(0, -1, 3, 0, Math.PI * 2);
                                                                                                                                                                                                        context.ellipse(offset, -2, 5, 9, offset * 0.05, 0, Math.PI * 2);
                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                        context.fillStyle = "#227556";
                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                        context.ellipse(0, 4, 22, 7, 0, 0.25, Math.PI * 1.9);
                                                                                                                                                                                                        context.lineTo(0, 4);
                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }
                                                                                                                                                                                                    context.fillStyle = "#ffe599";
                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                    context.arc(0, -1, 3, 0, Math.PI * 2);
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

                                                                                                                                                                                                    function drawJadePlatforms(context) {
                                                                                                                                                                                                        for (const plat of scene.platforms) {
                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                            context.restore();
                                                                                                                                                                                                        }
                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                    }

                                                                                                                                                                                                    // Supporting carved pillar if grounded to terrace floor
                                                                                                                                                                                                    if (!plat.floating && plat.pedestalHeight > 0) {
                                                                                                                                                                                                        const colWidth = plat.width * 0.56;
                                                                                                                                                                                                        const colX = plat.x + (plat.width - colWidth) / 2;
                                                                                                                                                                                                        const colY = plat.y + plat.height;
                                                                                                                                                                                                        function drawJadePlatforms(context) {
                                                                                                                                                                                                            for (const plat of scene.platforms) {
                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                function drawJadePlatforms(context) {
                                                                                                                                                                                                                    for (const plat of scene.platforms) {
                                                                                                                                                                                                                        context.save();

                                                                                                                                                                                                                        const colGrad = context.createLinearGradient(colX, colY, colX + colWidth, colY);
                                                                                                                                                                                                                        colGrad.addColorStop(0, "#173c31");
                                                                                                                                                                                                                        colGrad.addColorStop(0.5, "#2b6b57");
                                                                                                                                                                                                                        colGrad.addColorStop(1, "#133229");
                                                                                                                                                                                                                        if (!plat.floating && plat.pedestalHeight > 0) {
                                                                                                                                                                                                                            const colWidth = plat.width * 0.56;
                                                                                                                                                                                                                            const colX = plat.x + (plat.width - colWidth) / 2;
                                                                                                                                                                                                                            const colY = plat.y + plat.height;
                                                                                                                                                                                                                            if (!plat.floating && plat.pedestalHeight > 0) {
                                                                                                                                                                                                                                const colWidth = plat.width * 0.56;
                                                                                                                                                                                                                                const colX = plat.x + (plat.width - colWidth) / 2;
                                                                                                                                                                                                                                const colY = plat.y + plat.height;

                                                                                                                                                                                                                                context.fillStyle = colGrad;
                                                                                                                                                                                                                                context.fillRect(colX, colY, colWidth, TERRACE_FLOOR_Y - colY);
                                                                                                                                                                                                                                const colGrad = context.createLinearGradient(colX, colY, colX + colWidth, colY);
                                                                                                                                                                                                                                colGrad.addColorStop(0, "#173c31");
                                                                                                                                                                                                                                colGrad.addColorStop(0.5, "#2b6b57");
                                                                                                                                                                                                                                colGrad.addColorStop(1, "#133229");
                                                                                                                                                                                                                                const colGrad = context.createLinearGradient(colX, colY, colX + colWidth, colY);
                                                                                                                                                                                                                                colGrad.addColorStop(0, "#173c31");
                                                                                                                                                                                                                                colGrad.addColorStop(0.5, "#2b6b57");
                                                                                                                                                                                                                                colGrad.addColorStop(1, "#133229");

                                                                                                                                                                                                                                // Subtle vertical fluting lines
                                                                                                                                                                                                                                context.strokeStyle = "rgba(92, 226, 176, 0.18)";
                                                                                                                                                                                                                                context.lineWidth = 1;
                                                                                                                                                                                                                                for (let fx = colX + 16; fx < colX + colWidth - 8; fx += 18) {
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(fx, colY + 6);
                                                                                                                                                                                                                                    context.lineTo(fx, TERRACE_FLOOR_Y - 4);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                }
                                                                                                                                                                                                                            } else if (plat.floating) {
                                                                                                                                                                                                                                // Soft emerald levitation aura under floating jade slab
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
                                                                                                                                                                                                                                context.fillStyle = colGrad;
                                                                                                                                                                                                                                context.fillRect(colX, colY, colWidth, TERRACE_FLOOR_Y - colY);
                                                                                                                                                                                                                                context.fillStyle = colGrad;
                                                                                                                                                                                                                                context.fillRect(colX, colY, colWidth, TERRACE_FLOOR_Y - colY);

                                                                                                                                                                                                                                context.strokeStyle = "rgba(92, 226, 176, 0.18)";
                                                                                                                                                                                                                                context.lineWidth = 1;
                                                                                                                                                                                                                                for (let fx = colX + 16; fx < colX + colWidth - 8; fx += 18) {
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.ellipse(plat.x + plat.width / 2, plat.y + plat.height + 8, plat.width * 0.52, 14, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    context.moveTo(fx, colY + 6);
                                                                                                                                                                                                                                    context.lineTo(fx, TERRACE_FLOOR_Y - 4);
                                                                                                                                                                                                                                    context.stroke();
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

                                                                                                                                                                                                                            // Main jade stone platform body
                                                                                                                                                                                                                            const slabGrad = context.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
                                                                                                                                                                                                                            slabGrad.addColorStop(0, PALETTE.jadeLight);
                                                                                                                                                                                                                            slabGrad.addColorStop(0.25, PALETTE.jadeMid);
                                                                                                                                                                                                                            slabGrad.addColorStop(1, PALETTE.jadeDark);
                                                                                                                                                                                                                            const slabGrad = context.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
                                                                                                                                                                                                                            slabGrad.addColorStop(0, PALETTE.jadeLight);
                                                                                                                                                                                                                            slabGrad.addColorStop(0.25, PALETTE.jadeMid);
                                                                                                                                                                                                                            slabGrad.addColorStop(1, PALETTE.jadeDark);

                                                                                                                                                                                                                            context.fillStyle = slabGrad;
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
                                                                                                                                                                                                                            context.roundRect(plat.x, plat.y, plat.width, plat.height, 6);
                                                                                                                                                                                                                            context.ellipse(plat.x + plat.width / 2, plat.y + plat.height + 8, plat.width * 0.52, 14, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                        }
                                                                                                                                                                                                                        context.fillStyle = slabGrad;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.roundRect(plat.x, plat.y, plat.width, plat.height, 6);
                                                                                                                                                                                                                        context.fill();

                                                                                                                                                                                                                        // Sunlit golden rim on top edge
                                                                                                                                                                                                                        context.strokeStyle = "rgba(255, 230, 148, 0.72)";
                                                                                                                                                                                                                        context.lineWidth = 2;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.moveTo(plat.x + 6, plat.y + 1);
                                                                                                                                                                                                                        context.lineTo(plat.x + plat.width - 6, plat.y + 1);
                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                        const slabGrad = context.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
                                                                                                                                                                                                                        slabGrad.addColorStop(0, PALETTE.jadeLight);
                                                                                                                                                                                                                        slabGrad.addColorStop(0.25, PALETTE.jadeMid);
                                                                                                                                                                                                                        slabGrad.addColorStop(1, PALETTE.jadeDark);
                                                                                                                                                                                                                        context.strokeStyle = "rgba(255, 230, 148, 0.72)";
                                                                                                                                                                                                                        context.lineWidth = 2;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.moveTo(plat.x + 6, plat.y + 1);
                                                                                                                                                                                                                        context.lineTo(plat.x + plat.width - 6, plat.y + 1);
                                                                                                                                                                                                                        context.stroke();

                                                                                                                                                                                                                        // Carved jade border & gold geometric fretwork inlay
                                                                                                                                                                                                                        context.strokeStyle = PALETTE.jadeInlay;
                                                                                                                                                                                                                        context.lineWidth = 1.5;
                                                                                                                                                                                                                        context.strokeRect(plat.x + 8, plat.y + 6, plat.width - 16, plat.height - 12);
                                                                                                                                                                                                                        context.fillStyle = slabGrad;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.roundRect(plat.x, plat.y, plat.width, plat.height, 6);
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                        context.strokeStyle = PALETTE.jadeInlay;
                                                                                                                                                                                                                        context.lineWidth = 1.5;
                                                                                                                                                                                                                        context.strokeRect(plat.x + 8, plat.y + 6, plat.width - 16, plat.height - 12);

                                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                                    }
                                                                                                                                                                                                                    context.strokeStyle = "rgba(255, 230, 148, 0.72)";
                                                                                                                                                                                                                    context.lineWidth = 2;
                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                    context.moveTo(plat.x + 6, plat.y + 1);
                                                                                                                                                                                                                    context.lineTo(plat.x + plat.width - 6, plat.y + 1);
                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                }
                                                                                                                                                                                                            }

                                                                                                                                                                                                            context.strokeStyle = PALETTE.jadeInlay;
                                                                                                                                                                                                            context.lineWidth = 1.5;
                                                                                                                                                                                                            context.strokeRect(plat.x + 8, plat.y + 6, plat.width - 16, plat.height - 12);
                                                                                                                                                                                                            function drawSolarReceivers(context) {
                                                                                                                                                                                                                for (const rec of scene.receivers) {
                                                                                                                                                                                                                    const pulse = 0.5 + 0.5 * Math.sin(gameState.pulsePhase * 2 + rec.x * 0.02);
                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                    context.translate(rec.x, rec.y);

                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                }
                                                                                                                                                                                                            }
                                                                                                                                                                                                            // Expanding activation shockwave ring when awakened
                                                                                                                                                                                                            if (rec.isActive && rec.activationAnim > 0 && rec.activationAnim < 1) {
                                                                                                                                                                                                                const waveRadius = rec.radius + rec.activationAnim * 68;
                                                                                                                                                                                                                const waveAlpha = (1 - rec.activationAnim) * 0.85;
                                                                                                                                                                                                                context.strokeStyle = `rgba(148, 255, 224, ${waveAlpha})`;
                                                                                                                                                                                                                context.lineWidth = 3.5 * (1 - rec.activationAnim) + 1;
                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                context.arc(0, -4, waveRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                            }

                                                                                                                                                                                                            function drawSolarReceivers(context) {
                                                                                                                                                                                                                for (const rec of scene.receivers) {
                                                                                                                                                                                                                    const pulse = 0.5 + 0.5 * Math.sin(gameState.pulsePhase * 2 + rec.x * 0.02);
                                                                                                                                                                                                                    function drawSolarReceivers(context) {
                                                                                                                                                                                                                        for (const rec of scene.receivers) {
                                                                                                                                                                                                                            const pulse = 0.5 + 0.5 * Math.sin(gameState.pulsePhase * 2 + rec.x * 0.02);
                                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                                            context.translate(rec.x, rec.y);
                                                                                                                                                                                                                            // Bronze lotus pedestal base
                                                                                                                                                                                                                            context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.moveTo(-22, 34);
                                                                                                                                                                                                                            context.lineTo(-15, 16);
                                                                                                                                                                                                                            context.lineTo(15, 16);
                                                                                                                                                                                                                            context.lineTo(22, 34);
                                                                                                                                                                                                                            context.closePath();
                                                                                                                                                                                                                            context.fill();

                                                                                                                                                                                                                            // Bronze lotus pedestal base
                                                                                                                                                                                                                            context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.moveTo(-22, 34);
                                                                                                                                                                                                                            context.lineTo(-15, 16);
                                                                                                                                                                                                                            context.lineTo(15, 16);
                                                                                                                                                                                                                            context.lineTo(22, 34);
                                                                                                                                                                                                                            context.closePath();
                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                            context.fillStyle = rec.isTarget ? PALETTE.goldMid : "#8d6a49";
                                                                                                                                                                                                                            context.fillRect(-17, 13, 34, 5);

                                                                                                                                                                                                                            context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                            context.fillRect(-17, 13, 34, 5);
                                                                                                                                                                                                                            // Collector aura (distinct jade-gold radiance on target vs muted amber on decoy)
                                                                                                                                                                                                                            const auraRadius = rec.radius + (rec.isActive ? 34 : rec.isLit ? 22 : 14) + pulse * 4;
                                                                                                                                                                                                                            const aura = context.createRadialGradient(0, -4, 4, 0, -4, auraRadius);
                                                                                                                                                                                                                            if (rec.isTarget) {
                                                                                                                                                                                                                                const greenAlpha = rec.isActive ? 0.92 : rec.isLit ? 0.72 : 0.34 + rec.charge * 0.4;
                                                                                                                                                                                                                                aura.addColorStop(0, `rgba(92, 226, 176, ${greenAlpha})`);
                                                                                                                                                                                                                                aura.addColorStop(0.55, rec.isLit || rec.isActive ? "rgba(255, 232, 135, 0.5)" : "rgba(255, 220, 120, 0.14)");
                                                                                                                                                                                                                                aura.addColorStop(1, "rgba(92, 226, 176, 0)");
                                                                                                                                                                                                                            } else {
                                                                                                                                                                                                                                const amberAlpha = rec.isWrongBeam ? 0.65 : 0.22;
                                                                                                                                                                                                                                aura.addColorStop(0, `rgba(255, 154, 72, ${amberAlpha})`);
                                                                                                                                                                                                                                aura.addColorStop(1, "rgba(255, 154, 72, 0)");
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                            context.fillStyle = aura;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.arc(0, -4, auraRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                            context.fill();

                                                                                                                                                                                                                            // Collector aura (brightens dramatically when lit or active)
                                                                                                                                                                                                                            const auraRadius = rec.radius + (rec.isActive ? 24 : 14) + pulse * 4;
                                                                                                                                                                                                                            const aura = context.createRadialGradient(0, -4, 4, 0, -4, auraRadius);
                                                                                                                                                                                                                            const greenAlpha = rec.isActive ? 0.85 : rec.isLit ? 0.65 : 0.32 + rec.charge * 0.35;
                                                                                                                                                                                                                            aura.addColorStop(0, `rgba(92, 226, 176, ${greenAlpha})`);
                                                                                                                                                                                                                            aura.addColorStop(0.55, rec.isLit || rec.isActive ? "rgba(255, 232, 135, 0.42)" : "rgba(255, 220, 120, 0.12)");
                                                                                                                                                                                                                            aura.addColorStop(1, "rgba(92, 226, 176, 0)");
                                                                                                                                                                                                                            context.fillStyle = aura;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.arc(0, -4, auraRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                            // Outer solar ring
                                                                                                                                                                                                                            context.strokeStyle = rec.isActive
                                                                                                                                                                                                                                ? "#ffffff"
                                                                                                                                                                                                                                : rec.isTarget
                                                                                                                                                                                                                                    ? PALETTE.goldBright
                                                                                                                                                                                                                                    : "#b68858";
                                                                                                                                                                                                                            context.lineWidth = rec.isActive ? 3.5 : 3;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.arc(0, -4, rec.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                            context.stroke();

                                                                                                                                                                                                                            // Outer golden solar ring
                                                                                                                                                                                                                            context.strokeStyle = rec.isActive ? "#fff6bd" : PALETTE.goldBright;
                                                                                                                                                                                                                            context.lineWidth = rec.isActive ? 3.5 : 3;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.arc(0, -4, rec.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                                                            // Cardinal solar prongs (target spins smoothly while charging/active)
                                                                                                                                                                                                                            const prongCount = rec.isTarget ? 4 : 3;
                                                                                                                                                                                                                            for (let i = 0; i < prongCount; i++) {
                                                                                                                                                                                                                                const spin = rec.isActive ? gameState.pulsePhase * 0.7 : rec.isLit ? gameState.pulsePhase * 0.4 : 0;
                                                                                                                                                                                                                                const a = (i * Math.PI * 2) / prongCount + spin;
                                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                                context.translate(0, -4);
                                                                                                                                                                                                                                context.rotate(a);
                                                                                                                                                                                                                                context.fillStyle = rec.isActive ? "#fff6bd" : rec.isTarget ? PALETTE.goldMid : "#9f7850";
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.moveTo(-3, -rec.radius + 1);
                                                                                                                                                                                                                                context.lineTo(0, -rec.radius - 7);
                                                                                                                                                                                                                                context.lineTo(3, -rec.radius + 1);
                                                                                                                                                                                                                                context.closePath();
                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                            }

                                                                                                                                                                                                                            // Four cardinal solar prongs
                                                                                                                                                                                                                            for (let i = 0; i < 4; i++) {
                                                                                                                                                                                                                                const a = (i * Math.PI) / 2 + (rec.isActive ? gameState.pulsePhase * 0.4 : 0);
                                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                                context.translate(rec.x, rec.y);
                                                                                                                                                                                                                                // Inner crystal core
                                                                                                                                                                                                                                const coreGrad = context.createRadialGradient(-3, -7, 2, 0, -4, rec.radius - 5);
                                                                                                                                                                                                                                if (!rec.isTarget) {
                                                                                                                                                                                                                                    coreGrad.addColorStop(0, rec.isWrongBeam ? "#ffd29e" : "#9c7550");
                                                                                                                                                                                                                                    coreGrad.addColorStop(1, "#3b281c");
                                                                                                                                                                                                                                } else if (rec.isActive) {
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

                                                                                                                                                                                                                                // Bronze lotus pedestal base
                                                                                                                                                                                                                                context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                context.translate(0, -4);
                                                                                                                                                                                                                                context.rotate(a);
                                                                                                                                                                                                                                context.fillStyle = rec.isActive ? "#fff2a6" : PALETTE.goldMid;
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.moveTo(-22, 34);
                                                                                                                                                                                                                                context.lineTo(-15, 16);
                                                                                                                                                                                                                                context.lineTo(15, 16);
                                                                                                                                                                                                                                context.lineTo(22, 34);
                                                                                                                                                                                                                                context.moveTo(-3, -rec.radius + 1);
                                                                                                                                                                                                                                context.lineTo(0, -rec.radius - 7);
                                                                                                                                                                                                                                context.lineTo(3, -rec.radius + 1);
                                                                                                                                                                                                                                context.closePath();
                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                            // Charge progress arc on target receiver
                                                                                                                                                                                                                            if (rec.isTarget && rec.charge > 0) {
                                                                                                                                                                                                                                context.strokeStyle = rec.isActive ? "#94ffe0" : "#fff1a8";
                                                                                                                                                                                                                                context.lineWidth = 3.2;
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.arc(0, -4, rec.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rec.charge);
                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                            }

                                                                                                                                                                                                                            context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                            context.fillRect(-17, 13, 34, 5);
                                                                                                                                                                                                                            // Inner faceted Jade Tablet crystal core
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
                                                                                                                                                                                                                            // Receiver label badge
                                                                                                                                                                                                                            context.fillStyle = rec.isActive ? "#94ffe0" : rec.isTarget ? PALETTE.goldBright : "#c89b6e";
                                                                                                                                                                                                                            context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                            context.textAlign = "center";
                                                                                                                                                                                                                            const statusSuffix = rec.isActive
                                                                                                                                                                                                                                ? "ON"
                                                                                                                                                                                                                                : rec.isLit
                                                                                                                                                                                                                                    ? `${Math.round(rec.charge * 100)}%`
                                                                                                                                                                                                                                    : rec.title;
                                                                                                                                                                                                                            context.fillText(`${rec.label} • ${statusSuffix}`, 0, 44);

                                                                                                                                                                                                                            // Ambient collector aura
                                                                                                                                                                                                                            const auraRadius = rec.radius + 14 + pulse * 4;
                                                                                                                                                                                                                            const aura = context.createRadialGradient(0, -4, 4, 0, -4, auraRadius);
                                                                                                                                                                                                                            aura.addColorStop(0, `rgba(92, 226, 176, ${0.42 + rec.charge * 0.4})`);
                                                                                                                                                                                                                            aura.addColorStop(0.6, "rgba(255, 220, 120, 0.16)");
                                                                                                                                                                                                                            aura.addColorStop(1, "rgba(92, 226, 176, 0)");
                                                                                                                                                                                                                            context.fillStyle = aura;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.arc(0, -4, auraRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                            // Sprite collision highlight ring when player touches this receiver
                                                                                                                                                                                                                            if (rec.isPlayerTouching) {
                                                                                                                                                                                                                                context.strokeStyle = "rgba(92, 226, 176, 0.9)";
                                                                                                                                                                                                                                context.lineWidth = 2;
                                                                                                                                                                                                                                context.setLineDash([5, 4]);
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.arc(0, -2, rec.radius + 12, 0, Math.PI * 2);
                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                                context.setLineDash([]);
                                                                                                                                                                                                                            }

                                                                                                                                                                                                                            // Outer golden solar ring
                                                                                                                                                                                                                            context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                            // Charge progress arc
                                                                                                                                                                                                                            if (rec.charge > 0) {
                                                                                                                                                                                                                                context.strokeStyle = rec.isActive ? "#94ffe0" : "#fff1a8";
                                                                                                                                                                                                                                context.lineWidth = 3;
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.arc(0, -4, rec.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                                context.arc(0, -4, rec.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rec.charge);
                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                            context.restore();
                                                                                                                                                                                                                        }
                                                                                                                                                                                                                    }

                                                                                                                                                                                                                    // Four cardinal solar prongs
                                                                                                                                                                                                                    for (let i = 0; i < 4; i++) {
                                                                                                                                                                                                                        const a = (i * Math.PI) / 2;
                                                                                                                                                                                                                        context.save();
                                                                                                                                                                                                                        context.rotate(a);
                                                                                                                                                                                                                        context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.moveTo(-3, -rec.radius + 1);
                                                                                                                                                                                                                        context.lineTo(0, -rec.radius - 7);
                                                                                                                                                                                                                        context.lineTo(3, -rec.radius + 1);
                                                                                                                                                                                                                        context.closePath();
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                                    }
                                                                                                                                                                                                                    // Receiver label badge
                                                                                                                                                                                                                    context.fillStyle = rec.isActive ? "#94ffe0" : PALETTE.goldBright;
                                                                                                                                                                                                                    context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                    context.textAlign = "center";
                                                                                                                                                                                                                    context.fillText(rec.isActive ? `${rec.label} ON` : rec.label, 0, 29);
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

                                                                                                                                                                                                                    // Inner faceted Jade Tablet crystal core
                                                                                                                                                                                                                    const coreGrad = context.createRadialGradient(-3, -7, 2, 0, -4, rec.radius - 5);
                                                                                                                                                                                                                    coreGrad.addColorStop(0, "#b8ffea");
                                                                                                                                                                                                                    coreGrad.addColorStop(0.55, "#32c490");
                                                                                                                                                                                                                    coreGrad.addColorStop(1, "#125742");
                                                                                                                                                                                                                    context.fillStyle = coreGrad;
                                                                                                                                                                                                                    // Sprite collision highlight ring when player touches this receiver
                                                                                                                                                                                                                    if (rec.isPlayerTouching) {
                                                                                                                                                                                                                        context.strokeStyle = "rgba(92, 226, 176, 0.9)";
                                                                                                                                                                                                                        context.lineWidth = 2;
                                                                                                                                                                                                                        context.setLineDash([5, 4]);
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.arc(0, -4, rec.radius - 5, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                        context.arc(0, -2, rec.radius + 12, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                        context.setLineDash([]);
                                                                                                                                                                                                                    }
                                                                                                                                                                                                                    function drawParabolicMirrors(context) {
                                                                                                                                                                                                                        for (const mirror of scene.mirrors) {
                                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                                            context.translate(mirror.x, mirror.y);

                                                                                                                                                                                                                            // Subtle charge arc indicator
                                                                                                                                                                                                                            if (rec.charge > 0) {
                                                                                                                                                                                                                                context.strokeStyle = "#fff1a8";
                                                                                                                                                                                                                                context.lineWidth = 2.5;
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.arc(0, -4, rec.radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rec.charge);
                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                            context.restore();
                                                                                                                                                                                                                        }
                                                                                                                                                                                                                    }
                                                                                                                                                                                                                    // Grounded bronze & jade gimbal stand
                                                                                                                                                                                                                    context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                    context.moveTo(-18, 30);
                                                                                                                                                                                                                    context.lineTo(-10, 14);
                                                                                                                                                                                                                    context.lineTo(10, 14);
                                                                                                                                                                                                                    context.lineTo(18, 30);
                                                                                                                                                                                                                    context.closePath();
                                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                                    // Sprite collision highlight ring when player touches this receiver
                                                                                                                                                                                                                    if (rec.isPlayerTouching) {
                                                                                                                                                                                                                        context.strokeStyle = "rgba(92, 226, 176, 0.9)";
                                                                                                                                                                                                                        context.lineWidth = 2;
                                                                                                                                                                                                                        context.setLineDash([5, 4]);
                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                        context.arc(0, -2, rec.radius + 12, 0, Math.PI * 2);
                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                        context.setLineDash([]);
                                                                                                                                                                                                                    }
                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                    context.fillRect(-13, 26, 26, 4);

                                                                                                                                                                                                                    context.restore();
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
                                                                                                                                                                                                                    // Gimbal angle dial ring behind pivot
                                                                                                                                                                                                                    context.strokeStyle = mirror.isPlayerTouching
                                                                                                                                                                                                                        ? "rgba(255, 230, 148, 0.55)"
                                                                                                                                                                                                                        : "rgba(229, 190, 99, 0.2)";
                                                                                                                                                                                                                    context.lineWidth = 1.5;
                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                    context.arc(0, 0, mirror.aperture + 4, 0, Math.PI * 2);
                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                    function drawParabolicMirrors(context) {
                                                                                                                                                                                                                        for (const mirror of scene.mirrors) {
                                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                                            context.translate(mirror.x, mirror.y);
                                                                                                                                                                                                                            function drawParabolicMirrors(context) {
                                                                                                                                                                                                                                for (const mirror of scene.mirrors) {
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.translate(mirror.x, mirror.y);
                                                                                                                                                                                                                                    // Support fork
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldDark;
                                                                                                                                                                                                                                    context.lineWidth = 4;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(0, 16);
                                                                                                                                                                                                                                    context.lineTo(0, 0);
                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                    // Grounded bronze & jade gimbal stand
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(-18, 30);
                                                                                                                                                                                                                                    context.lineTo(-10, 14);
                                                                                                                                                                                                                                    context.lineTo(10, 14);
                                                                                                                                                                                                                                    context.lineTo(18, 30);
                                                                                                                                                                                                                                    context.closePath();
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    // Grounded bronze & jade gimbal stand
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(-18, 30);
                                                                                                                                                                                                                                    context.lineTo(-10, 14);
                                                                                                                                                                                                                                    context.lineTo(10, 14);
                                                                                                                                                                                                                                    context.lineTo(18, 30);
                                                                                                                                                                                                                                    context.closePath();
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    // Rotate parabolic reflector dish around pivot
                                                                                                                                                                                                                                    context.rotate(mirror.angle);

                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                                    context.fillRect(-13, 26, 26, 4);
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldMid;
                                                                                                                                                                                                                                    context.fillRect(-13, 26, 26, 4);
                                                                                                                                                                                                                                    const { aperture, focalLength, vertexOffset } = mirror;

                                                                                                                                                                                                                                    // Support fork
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldDark;
                                                                                                                                                                                                                                    context.lineWidth = 4;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(0, 16);
                                                                                                                                                                                                                                    context.lineTo(0, 0);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    // Gimbal angle dial ring behind pivot
                                                                                                                                                                                                                                    context.strokeStyle = mirror.isPlayerTouching
                                                                                                                                                                                                                                        ? "rgba(255, 230, 148, 0.55)"
                                                                                                                                                                                                                                        : "rgba(229, 190, 99, 0.2)";
                                                                                                                                                                                                                                    context.lineWidth = 1.5;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(0, 0, mirror.aperture + 4, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    // Outer bronze parabolic shell (matches raycast parabola exactly)
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                    context.lineWidth = 8;
                                                                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                                                                    context.lineJoin = "round";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -3);
                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                    // Rotate parabolic reflector dish around pivot
                                                                                                                                                                                                                                    context.rotate(mirror.angle);
                                                                                                                                                                                                                                    // Support fork
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldDark;
                                                                                                                                                                                                                                    context.lineWidth = 4;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(0, 16);
                                                                                                                                                                                                                                    context.lineTo(0, 0);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    // Decorative golden rim
                                                                                                                                                                                                                                    context.strokeStyle = mirror.isLit ? PALETTE.goldBright : PALETTE.goldMid;
                                                                                                                                                                                                                                    context.lineWidth = 5;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -1.2);
                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                    const halfH = mirror.aperture;
                                                                                                                                                                                                                                    const tipX = mirror.depth * 0.65;
                                                                                                                                                                                                                                    const ctrlX = -mirror.depth * 1.35;
                                                                                                                                                                                                                                    // Rotate parabolic reflector dish around pivot
                                                                                                                                                                                                                                    context.rotate(mirror.angle);
                                                                                                                                                                                                                                    // Polished reflective inner parabolic surface
                                                                                                                                                                                                                                    const specGrad = context.createLinearGradient(0, -aperture, 0, aperture);
                                                                                                                                                                                                                                    specGrad.addColorStop(0, "#9be8d8");
                                                                                                                                                                                                                                    specGrad.addColorStop(0.5, "#ffffff");
                                                                                                                                                                                                                                    specGrad.addColorStop(1, "#79d8c4");
                                                                                                                                                                                                                                    context.strokeStyle = specGrad;
                                                                                                                                                                                                                                    context.lineWidth = 2.8;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    traceParabolicCurvePath(context, aperture - 1, focalLength, vertexOffset, 0.4);
                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                    // Outer bronze parabolic shell (concave face opens toward +X)
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                    context.lineWidth = 8;
                                                                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(tipX - 2, -halfH);
                                                                                                                                                                                                                                    context.quadraticCurveTo(ctrlX - 3, 0, tipX - 2, halfH);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    const { aperture, focalLength, vertexOffset } = mirror;
                                                                                                                                                                                                                                    // Focal collector pin inside the open concave side (+X)
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.lineWidth = 2;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(-vertexOffset + 1, 0);
                                                                                                                                                                                                                                    context.lineTo(14, 0);
                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                    // Decorative golden rim
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldMid;
                                                                                                                                                                                                                                    context.lineWidth = 5;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(tipX - 0.5, -halfH);
                                                                                                                                                                                                                                    context.quadraticCurveTo(ctrlX - 1, 0, tipX - 0.5, halfH);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    // Outer bronze parabolic shell (matches raycast parabola exactly)
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.bronzeDark;
                                                                                                                                                                                                                                    context.lineWidth = 8;
                                                                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                                                                    context.lineJoin = "round";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -3);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    context.fillStyle = mirror.isLit ? "#fff6bd" : PALETTE.jadeLight;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(15, 0, 3.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                                                    // Polished reflective inner parabolic surface
                                                                                                                                                                                                                                    const specGrad = context.createLinearGradient(0, -halfH, 0, halfH);
                                                                                                                                                                                                                                    specGrad.addColorStop(0, "#9be8d8");
                                                                                                                                                                                                                                    specGrad.addColorStop(0.5, "#ffffff");
                                                                                                                                                                                                                                    specGrad.addColorStop(1, "#79d8c4");
                                                                                                                                                                                                                                    context.strokeStyle = specGrad;
                                                                                                                                                                                                                                    context.lineWidth = 2.8;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(tipX + 1, -halfH + 1);
                                                                                                                                                                                                                                    context.quadraticCurveTo(ctrlX + 1.5, 0, tipX + 1, halfH - 1);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    // Decorative golden rim
                                                                                                                                                                                                                                    context.strokeStyle = mirror.isLit ? PALETTE.goldBright : PALETTE.goldMid;
                                                                                                                                                                                                                                    context.lineWidth = 5;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    traceParabolicCurvePath(context, aperture, focalLength, vertexOffset, -1.2);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    // Central pivot jewel at dish vertex
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(-vertexOffset, 0, 4, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                                                    // Focal collector pin inside the open concave side (+X)
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.lineWidth = 2;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(-4, 0);
                                                                                                                                                                                                                                    context.lineTo(13, 0);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    // Polished reflective inner parabolic surface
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

                                                                                                                                                                                                                                    context.fillStyle = PALETTE.jadeLight;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(14, 0, 3.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    // Focal collector pin inside the open concave side (+X)
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.lineWidth = 2;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(-vertexOffset + 1, 0);
                                                                                                                                                                                                                                    context.lineTo(14, 0);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    // Node label & angle badge on stand base
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.translate(mirror.x, mirror.y);
                                                                                                                                                                                                                                    context.fillStyle = mirror.isPlayerTouching ? "#fff6bd" : PALETTE.goldBright;
                                                                                                                                                                                                                                    context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                    context.textAlign = "center";
                                                                                                                                                                                                                                    const deg = Math.round((mirror.angle * 180) / Math.PI);
                                                                                                                                                                                                                                    context.fillText(`${mirror.label} ${deg}°`, 0, 41);

                                                                                                                                                                                                                                    // Central pivot jewel at dish vertex
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(-5, 0, 4, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    context.fillStyle = mirror.isLit ? "#fff6bd" : PALETTE.jadeLight;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(15, 0, 3.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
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

                                                                                                                                                                                                                            context.restore();
                                                                                                                                                                                                                            // Central pivot jewel at dish vertex
                                                                                                                                                                                                                            context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.arc(-vertexOffset, 0, 4, 0, Math.PI * 2);
                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                            function drawLightRays(context) {
                                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                                context.lineCap = "round";

                                                                                                                                                                                                                                // Sprite collision highlight ring when player touches this mirror
                                                                                                                                                                                                                                if (mirror.isPlayerTouching) {
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.translate(mirror.x, mirror.y);
                                                                                                                                                                                                                                    context.strokeStyle = "rgba(255, 230, 148, 0.9)";
                                                                                                                                                                                                                                    context.lineWidth = 2;
                                                                                                                                                                                                                                    context.setLineDash([5, 4]);
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(0, 0, mirror.aperture + 6, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    context.setLineDash([]);
                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                }
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                        }
                                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                                        // Subtle outer parabolic guide rays showing curvature reflection
                                                                                                                                                                                                                        for (const seg of focusSubRaySegments) {
                                                                                                                                                                                                                            context.strokeStyle = "rgba(255, 224, 128, 0.2)";
                                                                                                                                                                                                                            context.lineWidth = 1.6;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                            context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                            context.stroke();
                                                                                                                                                                                                                        }

                                                                                                                                                                                                                        function drawPlayerDust(context) {
                                                                                                                                                                                                                            // Node label & angle badge on stand base
                                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                                            for (const puff of playerDust) {
                                                                                                                                                                                                                                const alpha = Math.max(0, puff.life / puff.maxLife) * 0.55;
                                                                                                                                                                                                                                context.fillStyle = `rgba(255, 230, 148, ${alpha})`;
                                                                                                                                                                                                                                context.translate(mirror.x, mirror.y);
                                                                                                                                                                                                                                context.fillStyle = mirror.isPlayerTouching ? "#fff6bd" : PALETTE.goldBright;
                                                                                                                                                                                                                                context.font = "600 10px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                context.textAlign = "center";
                                                                                                                                                                                                                                const deg = Math.round((mirror.angle * 180) / Math.PI);
                                                                                                                                                                                                                                context.fillText(`${mirror.label} ${deg}°`, 0, 41);
                                                                                                                                                                                                                                // Primary concentrated solar rays
                                                                                                                                                                                                                                for (const seg of lightRaySegments) {
                                                                                                                                                                                                                                    context.strokeStyle = "rgba(255, 214, 96, 0.24)";
                                                                                                                                                                                                                                    context.lineWidth = 12;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                    context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                    if (mirror.isPlayerTouching) {
                                                                                                                                                                                                                                        context.strokeStyle = "rgba(255, 230, 148, 0.9)";
                                                                                                                                                                                                                                        context.lineWidth = 2;
                                                                                                                                                                                                                                        context.setLineDash([5, 4]);
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                        context.arc(0, 0, mirror.aperture + 9, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                        context.setLineDash([]);
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                }
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                            context.strokeStyle = "rgba(255, 234, 142, 0.78)";
                                                                                                                                                                                                                            context.lineWidth = 4.5;
                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                            context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                            context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                            context.stroke();

                                                                                                                                                                                                                            function drawPlayer(context) {
                                                                                                                                                                                                                                const stride = player.isGrounded ? Math.sin(player.walkCycle) : 0.45 * Math.sign(player.vy || 1);
                                                                                                                                                                                                                                const bob = player.isGrounded && Math.abs(player.vx) > 25 ? Math.abs(Math.cos(player.walkCycle)) * 2 : 0;
                                                                                                                                                                                                                                const scaleY = player.squashY;
                                                                                                                                                                                                                                const scaleX = 2 - scaleY;
                                                                                                                                                                                                                                function drawLightRays(context) {
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.lineCap = "round";
                                                                                                                                                                                                                                    context.strokeStyle = "#fffde8";
                                                                                                                                                                                                                                    context.lineWidth = 1.8;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                    context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                    context.stroke();

                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.translate(player.x, player.y);
                                                                                                                                                                                                                                    // Subtle outer parabolic guide rays showing curvature reflection
                                                                                                                                                                                                                                    for (const seg of focusSubRaySegments) {
                                                                                                                                                                                                                                        context.strokeStyle = "rgba(255, 224, 128, 0.2)";
                                                                                                                                                                                                                                        context.lineWidth = 1.6;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                        context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                    const segLen = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
                                                                                                                                                                                                                                    if (segLen > 12) {
                                                                                                                                                                                                                                        const ux = (seg.x2 - seg.x1) / segLen;
                                                                                                                                                                                                                                        const uy = (seg.y2 - seg.y1) / segLen;
                                                                                                                                                                                                                                        const spacing = 52;
                                                                                                                                                                                                                                        const travelOffset = (gameState.pulsePhase * 70) % spacing;

                                                                                                                                                                                                                                        // Ground shadow beneath player feet
                                                                                                                                                                                                                                        if (player.isGrounded) {
                                                                                                                                                                                                                                            context.fillStyle = "rgba(5, 18, 14, 0.45)";
                                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                                            context.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                        context.fillStyle = "rgba(255, 255, 240, 0.9)";
                                                                                                                                                                                                                                        for (let d = travelOffset; d < segLen - 6; d += spacing) {
                                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                                            context.arc(seg.x1 + ux * d, seg.y1 + uy * d, 2.2, 0, Math.PI * 2);
                                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                }

                                                                                                                                                                                                                                context.scale(player.facing * scaleX, scaleY);
                                                                                                                                                                                                                                context.translate(0, -bob);
                                                                                                                                                                                                                                // Specular flares at mirror reflections and receiver/platform impacts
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

                                                                                                                                                                                                                                    // Animated feet / boots
                                                                                                                                                                                                                                    context.fillStyle = "#182924";
                                                                                                                                                                                                                                    // Primary concentrated solar rays
                                                                                                                                                                                                                                    for (const seg of lightRaySegments) {
                                                                                                                                                                                                                                        // 1. Soft golden outer glow
                                                                                                                                                                                                                                        context.strokeStyle = "rgba(255, 214, 96, 0.24)";
                                                                                                                                                                                                                                        context.lineWidth = 12;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.ellipse(-4 + stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.ellipse(4 - stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                        context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                        context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                        context.fillStyle = flare;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.arc(pt.x, pt.y, flareRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                    // Flowing scholar robe
                                                                                                                                                                                                                                    const robeGrad = context.createLinearGradient(0, -30, 0, -5);
                                                                                                                                                                                                                                    robeGrad.addColorStop(0, "#2ea880");
                                                                                                                                                                                                                                    robeGrad.addColorStop(1, "#165441");
                                                                                                                                                                                                                                    context.fillStyle = robeGrad;
                                                                                                                                                                                                                                    // 2. Warm amber beam body
                                                                                                                                                                                                                                    context.strokeStyle = "rgba(255, 234, 142, 0.78)";
                                                                                                                                                                                                                                    context.lineWidth = 4.5;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.moveTo(-10, -28);
                                                                                                                                                                                                                                    context.lineTo(10, -28);
                                                                                                                                                                                                                                    context.lineTo(13 - stride * 1.5, -5);
                                                                                                                                                                                                                                    context.lineTo(-13 - stride * 1.5, -5);
                                                                                                                                                                                                                                    context.closePath();
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                    context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                    context.stroke();
                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                }

                                                                                                                                                                                                                                // Golden imperial sash & trim
                                                                                                                                                                                                                                context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                context.fillRect(-10, -20, 20, 3.5);
                                                                                                                                                                                                                                context.strokeStyle = PALETTE.goldMid;
                                                                                                                                                                                                                                context.lineWidth = 1.5;
                                                                                                                                                                                                                                // 3. Crisp bright white-gold core
                                                                                                                                                                                                                                context.strokeStyle = "#fffde8";
                                                                                                                                                                                                                                context.lineWidth = 1.8;
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.moveTo(-1, -28);
                                                                                                                                                                                                                                context.lineTo(-1, -6);
                                                                                                                                                                                                                                context.moveTo(seg.x1, seg.y1);
                                                                                                                                                                                                                                context.lineTo(seg.x2, seg.y2);
                                                                                                                                                                                                                                context.stroke();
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

                                                                                                                                                                                                                                // Small glowing jade tablet carried on side
                                                                                                                                                                                                                                context.fillStyle = "#8cffd9";
                                                                                                                                                                                                                                context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                context.lineWidth = 1.2;
                                                                                                                                                                                                                                context.fillRect(7, -21, 5, 7);
                                                                                                                                                                                                                                context.strokeRect(7, -21, 5, 7);
                                                                                                                                                                                                                                // Animated traveling photons along ray propagation direction
                                                                                                                                                                                                                                const segLen = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
                                                                                                                                                                                                                                if (segLen > 12) {
                                                                                                                                                                                                                                    const ux = (seg.x2 - seg.x1) / segLen;
                                                                                                                                                                                                                                    const uy = (seg.y2 - seg.y1) / segLen;
                                                                                                                                                                                                                                    const spacing = 52;
                                                                                                                                                                                                                                    const travelOffset = (gameState.pulsePhase * 70) % spacing;
                                                                                                                                                                                                                                    function drawMirrorPrompts(context) {
                                                                                                                                                                                                                                        if (gameState.mode !== GAME_STATES.PLAYING || gameState.puzzleCompleted || !player.activeMirror) {
                                                                                                                                                                                                                                            return;
                                                                                                                                                                                                                                        }

                                                                                                                                                                                                                                        // Head
                                                                                                                                                                                                                                        context.fillStyle = "#f4d1ae";
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.arc(0, -34, 8.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                        context.fillStyle = "rgba(255, 255, 240, 0.9)";
                                                                                                                                                                                                                                        for (let d = travelOffset; d < segLen - 6; d += spacing) {
                                                                                                                                                                                                                                            context.beginPath();
                                                                                                                                                                                                                                            context.arc(seg.x1 + ux * d, seg.y1 + uy * d, 2.2, 0, Math.PI * 2);
                                                                                                                                                                                                                                            context.fill();
                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                const mirror = player.activeMirror;
                                                                                                                                                                                                                                const deg = Math.round((mirror.angle * 180) / Math.PI);
                                                                                                                                                                                                                                const promptText = `Q ↺  ${mirror.label} (${deg}°)  ↻ E`;

                                                                                                                                                                                                                                // Hair & imperial scholar cap with jade pin
                                                                                                                                                                                                                                context.fillStyle = "#1a2024";
                                                                                                                                                                                                                                // Specular flares at mirror reflections and receiver/platform impacts
                                                                                                                                                                                                                                for (const pt of rayImpactPoints) {
                                                                                                                                                                                                                                    const flareRadius = pt.kind === "receiver" ? 16 : pt.kind === "reflect" ? 13 : 8;
                                                                                                                                                                                                                                    const flare = context.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, flareRadius);
                                                                                                                                                                                                                                    if (pt.kind === "receiver") {
                                                                                                                                                                                                                                        flare.addColorStop(0, "#ffffff");
                                                                                                                                                                                                                                        flare.addColorStop(0.4, "rgba(148, 255, 224, 0.85)");
                                                                                                                                                                                                                                        flare.addColorStop(1, "rgba(92, 226, 176, 0)");
                                                                                                                                                                                                                                    } else if (pt.kind === "reflect") {
                                                                                                                                                                                                                                        flare.addColorStop(0, "#ffffff");
                                                                                                                                                                                                                                        flare.addColorStop(0.4, "rgba(255, 232, 140, 0.85)");
                                                                                                                                                                                                                                        flare.addColorStop(1, "rgba(255, 214, 96, 0)");
                                                                                                                                                                                                                                    } else {
                                                                                                                                                                                                                                        flare.addColorStop(0, "rgba(255, 235, 170, 0.85)");
                                                                                                                                                                                                                                        flare.addColorStop(1, "rgba(255, 190, 80, 0)");
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    const boxW = 166;
                                                                                                                                                                                                                                    const boxH = 26;
                                                                                                                                                                                                                                    const boxX = Math.max(16, Math.min(CANVAS_WIDTH - boxW - 16, mirror.x - boxW / 2));
                                                                                                                                                                                                                                    const boxY = Math.max(58, mirror.y - mirror.aperture - 42);

                                                                                                                                                                                                                                    context.fillStyle = flare;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(-1, -36, 8.5, Math.PI * 0.9, Math.PI * 2.05);
                                                                                                                                                                                                                                    context.arc(pt.x, pt.y, flareRadius, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                context.fillStyle = "rgba(7, 20, 16, 0.88)";
                                                                                                                                                                                                                                context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                context.lineWidth = 1.5;
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.roundRect(boxX, boxY, boxW, boxH, 8);
                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                context.stroke();

                                                                                                                                                                                                                                context.fillStyle = "#1d5c48";
                                                                                                                                                                                                                                context.fillRect(-7, -43, 14, 4.5);
                                                                                                                                                                                                                                context.fillStyle = PALETTE.goldBright;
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
                                                                                                                                                                                                                            if (gameState.mode !== GAME_STATES.PLAYING || !player.activeMirror) {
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

                                                                                                                                                                                                                        function drawPlayerDust(context) {
                                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                                            for (const puff of playerDust) {
                                                                                                                                                                                                                                const alpha = Math.max(0, puff.life / puff.maxLife) * 0.55;
                                                                                                                                                                                                                                context.fillStyle = `rgba(255, 230, 148, ${alpha})`;
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.arc(0, -44.5, 2.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                context.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                            context.restore();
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

                                                                                                                                                                                                                        // Expressive eye facing movement direction
                                                                                                                                                                                                                        context.fillStyle = "#13221d";
                                                                                                                                                                                                                        function drawPlayer(context) {
                                                                                                                                                                                                                            const stride = player.isGrounded ? Math.sin(player.walkCycle) : 0.45 * Math.sign(player.vy || 1);
                                                                                                                                                                                                                            const bob = player.isGrounded && Math.abs(player.vx) > 25 ? Math.abs(Math.cos(player.walkCycle)) * 2 : 0;
                                                                                                                                                                                                                            const scaleY = player.squashY;
                                                                                                                                                                                                                            const scaleX = 2 - scaleY;
                                                                                                                                                                                                                            function drawPlayer(context) {
                                                                                                                                                                                                                                const stride = player.isGrounded ? Math.sin(player.walkCycle) : 0.45 * Math.sign(player.vy || 1);
                                                                                                                                                                                                                                const bob = player.isGrounded && Math.abs(player.vx) > 25 ? Math.abs(Math.cos(player.walkCycle)) * 2 : 0;
                                                                                                                                                                                                                                const scaleY = player.squashY;
                                                                                                                                                                                                                                const scaleX = 2 - scaleY;

                                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                                context.translate(player.x, player.y);
                                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                                context.translate(player.x, player.y);

                                                                                                                                                                                                                                if (player.isGrounded) {
                                                                                                                                                                                                                                    context.fillStyle = "rgba(5, 18, 14, 0.45)";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(3.5, -34, 1.4, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    if (player.isGrounded) {
                                                                                                                                                                                                                                        context.fillStyle = "rgba(5, 18, 14, 0.45)";
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                context.scale(player.facing * scaleX, scaleY);
                                                                                                                                                                                                                                context.translate(0, -bob);

                                                                                                                                                                                                                                function drawForegroundFrameAndMotes(context) {
                                                                                                                                                                                                                                    // Drifting golden sunlit dust motes
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    for (const mote of scene.dustMotes) {
                                                                                                                                                                                                                                        const alpha = 0.35 + 0.35 * Math.sin(gameState.pulsePhase * 1.8 + mote.phase);
                                                                                                                                                                                                                                        context.fillStyle = `rgba(255, 232, 148, ${alpha})`;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                    context.scale(player.facing * scaleX, scaleY);
                                                                                                                                                                                                                                    context.translate(0, -bob);
                                                                                                                                                                                                                                    context.fillStyle = "#182924";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.ellipse(-4 + stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.ellipse(4 - stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                                                    // Subtle inner imperial jade border framing the single screen
                                                                                                                                                                                                                                    context.strokeStyle = "rgba(229, 190, 99, 0.22)";
                                                                                                                                                                                                                                    context.lineWidth = 2;
                                                                                                                                                                                                                                    context.strokeRect(10, 50, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 60);
                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                }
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

                                                                                                                                                                                                                                function drawSubtleStatusBanner(context) {
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.fillStyle = "rgba(7, 16, 14, 0.65)";
                                                                                                                                                                                                                                    context.fillStyle = "rgba(7, 16, 14, 0.72)";
                                                                                                                                                                                                                                    context.strokeStyle = "rgba(92, 226, 176, 0.35)";
                                                                                                                                                                                                                                    context.lineWidth = 1;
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

                                                                                                                                                                                                                                    const boxW = 340;
                                                                                                                                                                                                                                    const collisionText = player.nearestInteractable
                                                                                                                                                                                                                                        ? `Touching: ${player.nearestInteractable}`
                                                                                                                                                                                                                                        : "Move: WASD / Arrows  •  Jump: W / Up / Space";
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

                                                                                                                                                                                                                                    const boxW = 480;
                                                                                                                                                                                                                                    const boxH = 28;
                                                                                                                                                                                                                                    const boxX = (CANVAS_WIDTH - boxW) / 2;
                                                                                                                                                                                                                                    const boxY = 56;
                                                                                                                                                                                                                                    context.fillStyle = "#8cffd9";
                                                                                                                                                                                                                                    context.strokeStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.lineWidth = 1.2;
                                                                                                                                                                                                                                    context.fillRect(7, -21, 5, 7);
                                                                                                                                                                                                                                    context.strokeRect(7, -21, 5, 7);
                                                                                                                                                                                                                                    context.fillStyle = "#f4d1ae";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(0, -34, 8.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                                                    context.fillStyle = "#f4d1ae";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(0, -34, 8.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    context.fillStyle = "#1a2024";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(-1, -36, 8.5, Math.PI * 0.9, Math.PI * 2.05);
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

                                                                                                                                                                                                                                    context.fillStyle = "#1d5c48";
                                                                                                                                                                                                                                    context.fillRect(-7, -43, 14, 4.5);
                                                                                                                                                                                                                                    context.fillStyle = PALETTE.goldBright;
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(0, -44.5, 2.5, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    context.fillStyle = "#13221d";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(3.5, -34, 1.4, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();

                                                                                                                                                                                                                                    context.fillStyle = "#13221d";
                                                                                                                                                                                                                                    context.beginPath();
                                                                                                                                                                                                                                    context.arc(3.5, -34, 1.4, 0, Math.PI * 2);
                                                                                                                                                                                                                                    context.fill();
                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                }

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

                                                                                                                                                                                                                                function drawForegroundFrameAndMotes(context) {
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    for (const mote of scene.dustMotes) {
                                                                                                                                                                                                                                        const alpha = 0.35 + 0.35 * Math.sin(gameState.pulsePhase * 1.8 + mote.phase);
                                                                                                                                                                                                                                        context.fillStyle = `rgba(255, 232, 148, ${alpha})`;
                                                                                                                                                                                                                                        context.beginPath();
                                                                                                                                                                                                                                        context.roundRect(boxX, boxY, boxW, boxH, 14);
                                                                                                                                                                                                                                        context.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
                                                                                                                                                                                                                                        context.fill();
                                                                                                                                                                                                                                        context.stroke();
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                    context.strokeStyle = "rgba(229, 190, 99, 0.22)";
                                                                                                                                                                                                                                    context.lineWidth = 2;
                                                                                                                                                                                                                                    context.strokeRect(10, 50, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 60);
                                                                                                                                                                                                                                    context.restore();
                                                                                                                                                                                                                                }

                                                                                                                                                                                                                                context.fillStyle = "#e8f5ef";
                                                                                                                                                                                                                                context.fillStyle = player.nearestInteractable ? PALETTE.goldBright : "#e8f5ef";
                                                                                                                                                                                                                                context.font = "12px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                context.textAlign = "center";
                                                                                                                                                                                                                                context.textBaseline = "middle";
                                                                                                                                                                                                                                context.fillText(
                                                                                                                                                                                                                                    `Imperial Terrace Garden  •  Time: ${gameState.elapsedTime.toFixed(1)}s  •  P / Esc: Pause`,
                                                                                                                                                                                                                                    `Pos: (${Math.round(player.x)}, ${Math.round(player.y)})  •  ${collisionText}`,
                                                                                                                                                                                                                                    CANVAS_WIDTH / 2,
                                                                                                                                                                                                                                    boxY + boxH / 2
                                                                                                                                                                                                                                );
                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                                context.strokeStyle = "rgba(229, 190, 99, 0.22)";
                                                                                                                                                                                                                                context.lineWidth = 2;
                                                                                                                                                                                                                                context.strokeRect(10, 50, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 60);
                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                            function drawSubtleStatusBanner(context) {
                                                                                                                                                                                                                                context.save();
                                                                                                                                                                                                                                context.fillStyle = "rgba(7, 16, 14, 0.72)";
                                                                                                                                                                                                                                context.strokeStyle = "rgba(92, 226, 176, 0.35)";
                                                                                                                                                                                                                                context.lineWidth = 1;

                                                                                                                                                                                                                                function drawSubtleStatusBanner(context) {
                                                                                                                                                                                                                                    context.save();
                                                                                                                                                                                                                                    context.fillStyle = "rgba(7, 16, 14, 0.72)";
                                                                                                                                                                                                                                    context.strokeStyle = "rgba(92, 226, 176, 0.35)";
                                                                                                                                                                                                                                    context.lineWidth = 1;
                                                                                                                                                                                                                                    const targetRec = scene.receivers.find((r) => r.isTarget);
                                                                                                                                                                                                                                    let statusText = "Aim M1 → M2 → Jade Receiver R1";
                                                                                                                                                                                                                                    if (gameState.puzzleCompleted) {
                                                                                                                                                                                                                                        statusText = "Jade Receiver Awakened! Puzzle Complete!";
                                                                                                                                                                                                                                    } else if (targetRec && targetRec.isLit) {
                                                                                                                                                                                                                                        statusText = `Charging Jade Receiver R1 (${Math.round(targetRec.charge * 100)}%)`;
                                                                                                                                                                                                                                    } else if (player.activeMirror) {
                                                                                                                                                                                                                                        statusText = `Hold Q / E to rotate ${player.activeMirror.label} (Shift: Fine Aim)`;
                                                                                                                                                                                                                                    } else if (player.nearestInteractable) {
                                                                                                                                                                                                                                        statusText = `Touching: ${player.nearestInteractable}`;
                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                    const allActive = scene.receivers.every((r) => r.isActive);
                                                                                                                                                                                                                                    let statusText = "Move: WASD / Arrows  •  Rotate Mirrors: Q / E";
                                                                                                                                                                                                                                    if (player.activeMirror) {
                                                                                                                                                                                                                                        statusText = `Hold Q / E to rotate ${player.activeMirror.label} (Shift: Fine Aim)`;
                                                                                                                                                                                                                                    } else if (player.nearestInteractable) {
                                                                                                                                                                                                                                        statusText = `Touching: ${player.nearestInteractable}`;
                                                                                                                                                                                                                                    } else if (allActive) {
                                                                                                                                                                                                                                        statusText = "All Solar Receivers Energized!";
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                    const boxW = 500;
                                                                                                                                                                                                                                    const boxH = 28;
                                                                                                                                                                                                                                    const boxX = (CANVAS_WIDTH - boxW) / 2;
                                                                                                                                                                                                                                    const boxY = 56;

                                                                                                                                                                                                                                    // Boot the application once the DOM is ready
                                                                                                                                                                                                                                    if (document.readyState === "loading") {
                                                                                                                                                                                                                                        document.addEventListener("DOMContentLoaded", init);
                                                                                                                                                                                                                                    } else {
                                                                                                                                                                                                                                        init();
                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                }) ();
                                                                                                                                                                                                                                const boxW = 500;
                                                                                                                                                                                                                                const boxH = 28;
                                                                                                                                                                                                                                const boxX = (CANVAS_WIDTH - boxW) / 2;
                                                                                                                                                                                                                                const boxY = 56;
                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.roundRect(boxX, boxY, boxW, boxH, 14);
                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                context.stroke();

                                                                                                                                                                                                                                context.beginPath();
                                                                                                                                                                                                                                context.roundRect(boxX, boxY, boxW, boxH, 14);
                                                                                                                                                                                                                                context.fill();
                                                                                                                                                                                                                                context.stroke();
                                                                                                                                                                                                                                context.fillStyle = gameState.puzzleCompleted || (targetRec && targetRec.isLit)
                                                                                                                                                                                                                                    ? "#94ffe0"
                                                                                                                                                                                                                                    : player.activeMirror
                                                                                                                                                                                                                                        ? PALETTE.goldBright
                                                                                                                                                                                                                                        : "#e8f5ef";
                                                                                                                                                                                                                                context.font = "12px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                                context.textAlign = "center";
                                                                                                                                                                                                                                context.textBaseline = "middle";
                                                                                                                                                                                                                                context.fillText(
                                                                                                                                                                                                                                    `Pos: (${Math.round(player.x)}, ${Math.round(player.y)})  •  ${statusText}`,
                                                                                                                                                                                                                                    CANVAS_WIDTH / 2,
                                                                                                                                                                                                                                    boxY + boxH / 2
                                                                                                                                                                                                                                );
                                                                                                                                                                                                                                context.restore();
                                                                                                                                                                                                                            }

                                                                                                                                                                                                                            context.fillStyle = allActive
                                                                                                                                                                                                                                ? "#94ffe0"
                                                                                                                                                                                                                                : player.activeMirror
                                                                                                                                                                                                                                    ? PALETTE.goldBright
                                                                                                                                                                                                                                    : "#e8f5ef";
                                                                                                                                                                                                                            context.font = "12px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                            context.textAlign = "center";
                                                                                                                                                                                                                            context.textBaseline = "middle";
                                                                                                                                                                                                                            context.fillText(
                                                                                                                                                                                                                                `Pos: (${Math.round(player.x)}, ${Math.round(player.y)})  •  ${statusText}`,
                                                                                                                                                                                                                                CANVAS_WIDTH / 2,
                                                                                                                                                                                                                                boxY + boxH / 2
                                                                                                                                                                                                                            );
                                                                                                                                                                                                                            context.restore();
                                                                                                                                                                                                                        }
                                                                                                                                                                                                                        function drawSuccessBanner(context) {
                                                                                                                                                                                                                            context.save();
                                                                                                                                                                                                                            const boxW = 420;
                                                                                                                                                                                                                            const boxH = 54;
                                                                                                                                                                                                                            const boxX = (CANVAS_WIDTH - boxW) / 2;
                                                                                                                                                                                                                            const boxY = 128;

                                                                                                                                                                                                                            // Boot the application once the DOM is ready
                                                                                                                                                                                                                            if (document.readyState === "loading") {
                                                                                                                                                                                                                                document.addEventListener("DOMContentLoaded", init);
                                                                                                                                                                                                                            } else {
                                                                                                                                                                                                                                init();
                                                                                                                                                                                                                            }
                                                                                                                                                                                                                        }) ();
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
                                                                                                                                                                                                                        context.fillText("Solar Alignment Complete!", CANVAS_WIDTH / 2, boxY + 22);

                                                                                                                                                                                                                        context.fillStyle = "#b8ffea";
                                                                                                                                                                                                                        context.font = "12px 'Segoe UI', system-ui, sans-serif";
                                                                                                                                                                                                                        context.fillText(`${gameState.completedPath}  •  Jade Receiver Awakened`, CANVAS_WIDTH / 2, boxY + 41);
                                                                                                                                                                                                                        context.restore();
                                                                                                                                                                                                                    }

                                                                                                                                                                                                                    // Boot the application once the DOM is ready
                                                                                                                                                                                                                    if (document.readyState === "loading") {
                                                                                                                                                                                                                        document.addEventListener("DOMContentLoaded", init);
                                                                                                                                                                                                                    } else {
                                                                                                                                                                                                                        init();
                                                                                                                                                                                                                    }
                                                                                                                                                                                                                }) ();
