/* ==========================================================================
   Jade Tablet Catoptric — Game Script
   Phase 1: Core Setup & Game Loop
   Phase 2: Imperial Terrace Garden Environment & Catoptric Objects
   Phase 3: Player Character, Smooth Movement & Sprite Collision Detection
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

    const GAME_STATES = Object.freeze({
        MENU: "MENU",
        PLAYING: "PLAYING",
        PAUSED: "PAUSED"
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
    const hud = document.getElementById("hud");

    const startBtn = document.getElementById("start-btn");
    const pauseBtn = document.getElementById("pause-btn");
    const resumeBtn = document.getElementById("resume-btn");
    const menuBtn = document.getElementById("menu-btn");

    const hudLevelEl = document.getElementById("hud-level");
    const hudScoreEl = document.getElementById("hud-score");
    const hudPosEl = document.getElementById("hud-pos");
    const hudStateEl = document.getElementById("hud-state");

    // --------------------------------------------------------------------------
    // Game State & Scene Data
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

    const inputState = {
        left: false,
        right: false,
        up: false,
        down: false,
        jumpQueued: false,
        dropQueued: false
    };

    const player = createPlayerState();
    const playerDust = [];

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
            nearestInteractable: null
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

        // Parabolic reflector mirrors placed clearly on platforms/terrace
        const mirrors = [
            {
                id: "mirror-1",
                x: 195,
                y: 374,
                angle: -0.62, // radians, facing direction of concave dish opening
                aperture: 32,
                depth: 15,
                label: "M1"
            },
            {
                id: "mirror-2",
                x: 475,
                y: 416,
                angle: -0.95,
                aperture: 34,
                depth: 16,
                label: "M2"
            },
            {
                id: "mirror-3",
                x: 485,
                y: 214,
                angle: 0.48,
                aperture: 30,
                depth: 14,
                label: "M3"
            }
        ];

        // Solar receivers (Jade Tablet shrines) awaiting sunlight
        const receivers = [
            {
                id: "receiver-1",
                x: 768,
                y: 334,
                radius: 22,
                charge: 0.35,
                isActive: false,
                label: "R1"
            },
            {
                id: "receiver-2",
                x: 842,
                y: 482,
                radius: 20,
                charge: 0,
                isActive: false,
                label: "R2"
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
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", clearInputs);

        syncUI();
        startLoop();
    }

    function clearInputs() {
        inputState.left = false;
        inputState.right = false;
        inputState.up = false;
        inputState.down = false;
        inputState.jumpQueued = false;
        inputState.dropQueued = false;
    }

    function handleKeyDown(event) {
            const key = event.key;

            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) {
                event.preventDefault();
            }

            if (key === "Enter" && gameState.mode === GAME_STATES.MENU) {
                startGame();
                return;
            }

            if (event.key === "p" || event.key === "P" || event.key === "Escape") {
                if (key === "p" || key === "P" || key === "Escape") {
                    if (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.PAUSED) {
                        togglePause();
                    }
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
                }
            }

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
                clearInputs();
                resetPlayer();
                setGameState(GAME_STATES.PLAYING);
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
                if (hudPosEl) {
                    hudPosEl.textContent = `${Math.round(player.x)}, ${Math.round(player.y)}`;
                }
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
                if (gameState.mode !== GAME_STATES.PAUSED) {
                    gameState.pulsePhase += dt * 1.6;
                    updateDustMotes(dt);
                }

                if (gameState.mode === GAME_STATES.PLAYING) {
                    gameState.elapsedTime += dt;
                    updatePlayer(dt);
                    updatePlayerDust(dt);
                    if (hudPosEl) {
                        hudPosEl.textContent = `${Math.round(player.x)}, ${Math.round(player.y)}`;
                    }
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

            function updatePlayer(dt) {
                player.prevX = player.x;
                player.prevY = player.y;

                // Horizontal movement with snappy acceleration/deceleration
                const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
                if (moveDir !== 0) {
                    player.facing = moveDir;
                }

                const targetVx = moveDir * PLAYER_CONFIG.moveSpeed;
                const accel = player.isGrounded ? PLAYER_CONFIG.groundAccel : PLAYER_CONFIG.airAccel;
                const decel = player.isGrounded ? PLAYER_CONFIG.groundDecel : PLAYER_CONFIG.airDecel;
                const rate = moveDir !== 0 ? accel : decel;
                player.vx = moveToward(player.vx, targetVx, rate * dt);

                // Coyote time & jump buffering for responsive puzzle platforming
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

                // Variable jump height when key is released early
                if (!inputState.up && player.vy < -180) {
                    player.vy += PLAYER_CONFIG.gravity * 1.4 * dt;
                }

                // Apply gravity
                player.vy = Math.min(PLAYER_CONFIG.maxFallSpeed, player.vy + PLAYER_CONFIG.gravity * dt);

                // Integrate position
                player.x += player.vx * dt;
                player.y += player.vy * dt;

                // Enforce screen boundaries & resolve platform/floor collisions
                enforceScreenBoundaries();
                resolvePlatformCollisions();
                detectSpriteCollisions();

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

                // Elevated jade stone platforms (landing from above)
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

            function detectSpriteCollisions() {
                const pBounds = getPlayerBounds();
                player.collidingObjects = [];
                player.nearestInteractable = null;

                let closestDistSq = Infinity;

                // Parabolic reflector mirror sprite bounding boxes
                for (const mirror of scene.mirrors) {
                    const mirrorBox = {
                        left: mirror.x - 24,
                        right: mirror.x + 24,
                        top: mirror.y - mirror.aperture,
                        bottom: mirror.y + 30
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
                    }
                }

                // Solar receiver sprite bounding boxes
                for (const rec of scene.receivers) {
                    const receiverBox = {
                        left: rec.x - 24,
                        right: rec.x + 24,
                        top: rec.y - rec.radius - 8,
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

                if (gameState.mode === GAME_STATES.PLAYING) {
                    drawSubtleStatusBanner(context);
                }
            }

            function drawSkyAndSun(context) {
                const skyGrad = context.createLinearGradient(0, 0, 0, TERRACE_FLOOR_Y);
                skyGrad.addColorStop(0, PALETTE.skyTop);
                skyGrad.addColorStop(0.48, PALETTE.skyMid);
                skyGrad.addColorStop(0.84, PALETTE.skyHorizon);
                skyGrad.addColorStop(1, PALETTE.skyGlow);

                context.fillStyle = skyGrad;
                context.fillRect(0, 0, CANVAS_WIDTH, TERRACE_FLOOR_Y);

                // Warm sun halo
                const { x, y, radius } = scene.sun;
                const pulse = Math.sin(gameState.pulsePhase) * 3;
                const halo = context.createRadialGradient(x, y, radius * 0.3, x, y, radius * 5.2 + pulse);
                halo.addColorStop(0, "rgba(255, 245, 195, 0.95)");
                halo.addColorStop(0.25, "rgba(252, 212, 114, 0.45)");
                halo.addColorStop(0.6, "rgba(229, 168, 76, 0.14)");
                halo.addColorStop(1, "rgba(229, 168, 76, 0)");

                context.fillStyle = halo;
                context.beginPath();
                context.arc(x, y, radius * 5.2 + pulse, 0, Math.PI * 2);
                context.fill();

                // Crisp golden sun disc
                const discGrad = context.createRadialGradient(x - 6, y - 6, 4, x, y, radius);
                discGrad.addColorStop(0, "#fffbe0");
                discGrad.addColorStop(0.7, "#ffe082");
                discGrad.addColorStop(1, "#f2b64b");

                context.fillStyle = discGrad;
                context.beginPath();
                context.arc(x, y, radius, 0, Math.PI * 2);
                context.fill();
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
            }

            function drawPalaceArchitecture(context) {
                // Central grand three-tiered imperial pagoda silhouette in mid-ground
                drawPagodaTower(context, 480, 435, 1.0);

                // Left & right imperial side pavilions
                drawSidePavilion(context, 168, 435, 0.88);
                drawSidePavilion(context, 795, 435, 0.92);

                // Stone courtyard retaining wall behind balustrade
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

                // Stone base dais
                context.fillStyle = PALETTE.stoneDark;
                context.fillRect(-120, -24, 240, 24);
                context.fillStyle = PALETTE.stoneMid;
                context.fillRect(-108, -32, 216, 8);

                // Tier 1 body + pillars + warm palace windows
                context.fillStyle = PALETTE.palaceWall;
                context.fillRect(-86, -92, 172, 60);
                drawPalaceWindows(context, -66, -78, 3, 44, 28, 30);
                drawCurvedRoof(context, 0, -92, 232, 34);

                // Tier 2 body + roof
                context.fillStyle = PALETTE.palaceWall;
                context.fillRect(-62, -156, 124, 46);
                drawPalaceWindows(context, -42, -144, 2, 46, 24, 24);
                drawCurvedRoof(context, 0, -156, 178, 28);

                // Tier 3 spire pavilion + roof + golden finial
                context.fillStyle = PALETTE.palaceWall;
                context.fillRect(-38, -206, 76, 36);
                drawCurvedRoof(context, 0, -206, 122, 24);

                // Golden imperial finial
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

                // Crimson pillars
                context.fillStyle = PALETTE.palacePillar;
                for (const px of [-60, -20, 20, 60]) {
                    context.fillRect(px - 4, -74, 8, 58);
                }

                // Back lattice screen
                context.fillStyle = "rgba(38, 22, 18, 0.85)";
                context.fillRect(-52, -70, 104, 52);

                // Hanging warm paper lantern inside pavilion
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

                // Jade-glazed curved imperial roof
                context.fillStyle = PALETTE.palaceRoof;
                context.beginPath();
                context.moveTo(cx - half, eaveY);
                context.quadraticCurveTo(cx - half * 0.45, eaveY - height * 0.35, cx, eaveY - height);
                context.quadraticCurveTo(cx + half * 0.45, eaveY - height * 0.35, cx + half, eaveY);
                context.quadraticCurveTo(cx, eaveY + 6, cx - half, eaveY);
                context.closePath();
                context.fill();

                // Golden roof ridge & upturned eave trim
                context.strokeStyle = PALETTE.palaceRoofTrim;
                context.lineWidth = 2.5;
                context.beginPath();
                context.moveTo(cx - half - 4, eaveY - 4);
                context.quadraticCurveTo(cx - half * 0.5, eaveY + 6, cx, eaveY + 3);
                context.quadraticCurveTo(cx + half * 0.5, eaveY + 6, cx + half + 4, eaveY - 4);
                context.stroke();
            }

            function drawGoldenSunbeams(context) {
                context.save();
                const { x: sx, y: sy } = scene.sun;
                const shimmer = 0.06 + 0.02 * Math.sin(gameState.pulsePhase * 0.9);

                const beamTargets = [
                    { x1: 160, x2: 330 },
                    { x1: 390, x2: 600 },
                    { x1: 640, x2: 870 }
                ];

                for (const beam of beamTargets) {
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

            function drawTerraceBalustrade(context) {
                const railY = 442;
                const baseY = 480;

                // Carved jade-marble railing top & bottom bars
                context.fillStyle = PALETTE.stoneLight;
                context.fillRect(0, railY, CANVAS_WIDTH, 7);
                context.fillStyle = PALETTE.stoneMid;
                context.fillRect(0, baseY - 10, CANVAS_WIDTH, 10);

                // Balusters
                for (let x = 24; x < CANVAS_WIDTH; x += 48) {
                    context.fillStyle = "#629481";
                    context.fillRect(x - 5, railY + 7, 10, baseY - railY - 17);
                }

                // Major carved posts with jade lotus finials
                for (let x = 74; x < CANVAS_WIDTH; x += 140) {
                    context.fillStyle = PALETTE.stoneLight;
                    context.fillRect(x - 8, railY - 8, 16, baseY - railY + 8);
                    context.fillStyle = PALETTE.goldMid;
                    context.beginPath();
                    context.arc(x, railY - 12, 5, 0, Math.PI * 2);
                    context.fill();
                }

                // Stone terrace lanterns
                for (const lantern of scene.lanterns) {
                    drawStoneLantern(context, lantern.x, lantern.y);
                }
            }

            function drawStoneLantern(context, x, y) {
                const flicker = 0.78 + 0.22 * Math.sin(gameState.pulsePhase * 3 + x);
                context.save();

                // Pedestal & fire-box
                context.fillStyle = PALETTE.stoneMid;
                context.fillRect(x - 9, y + 10, 18, 10);
                context.fillStyle = PALETTE.stoneDark;
                context.fillRect(x - 7, y - 6, 14, 16);

                // Warm amber glow inside lantern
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

                // Curved cap
                context.fillStyle = PALETTE.stoneLight;
                context.beginPath();
                context.moveTo(x - 14, y - 6);
                context.quadraticCurveTo(x, y - 18, x + 14, y - 6);
                context.closePath();
                context.fill();

                context.restore();
            }

            function drawGardenFoliage(context) {
                // Bamboo stalks framing the left and right edges of the terrace
                drawBambooCluster(context, 28, TERRACE_FLOOR_Y, 5, 1);
                drawBambooCluster(context, 932, TERRACE_FLOOR_Y, 5, -1);

                // Decorative courtyard bonsai pines on terrace corners
                drawBonsaiTree(context, 62, TERRACE_FLOOR_Y);
                drawBonsaiTree(context, 902, TERRACE_FLOOR_Y);
            }

            function drawBambooCluster(context, baseX, baseY, count, dir) {
                context.save();
                for (let i = 0; i < count; i++) {
                    const bx = baseX + i * 7 * dir;
                    const height = 160 + (i % 3) * 42;
                    const bend = (i % 2 === 0 ? 1 : -0.5) * 10 * dir;

                    context.strokeStyle = i % 2 === 0 ? "#2d7c58" : "#1f5b41";
                    context.lineWidth = 4;
                    context.beginPath();
                    context.moveTo(bx, baseY);
                    context.quadraticCurveTo(bx + bend * 0.5, baseY - height * 0.5, bx + bend, baseY - height);
                    context.stroke();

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

            function drawBonsaiTree(context, x, y) {
                context.save();
                // Carved stone planter pot
                context.fillStyle = PALETTE.stoneDark;
                context.fillRect(x - 22, y - 18, 44, 18);
                context.fillStyle = PALETTE.goldMid;
                context.fillRect(x - 24, y - 21, 48, 4);

                // Twisted trunk
                context.strokeStyle = "#4d3326";
                context.lineWidth = 6;
                context.lineCap = "round";
                context.beginPath();
                context.moveTo(x, y - 21);
                context.bezierCurveTo(x - 12, y - 42, x + 14, y - 55, x - 4, y - 72);
                context.stroke();

                // Layered emerald foliage pads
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

            function drawTerraceFloorAndPool(context) {
                // Main terrace stone floor strip
                const floorGrad = context.createLinearGradient(0, TERRACE_FLOOR_Y, 0, 548);
                floorGrad.addColorStop(0, "#46806c");
                floorGrad.addColorStop(1, "#1e4438");
                context.fillStyle = floorGrad;
                context.fillRect(0, TERRACE_FLOOR_Y, CANVAS_WIDTH, 32);

                // Floor tile seams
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

                // Foreground lotus reflecting pool
                const poolGrad = context.createLinearGradient(0, 548, 0, CANVAS_HEIGHT);
                poolGrad.addColorStop(0, "#0f3331");
                poolGrad.addColorStop(0.5, "#164642");
                poolGrad.addColorStop(1, "#091f1e");
                context.fillStyle = poolGrad;
                context.fillRect(0, 548, CANVAS_WIDTH, CANVAS_HEIGHT - 548);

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

                // Lotus pads & blossoms
                for (const lotus of scene.lotuses) {
                    drawLotus(context, lotus);
                }
            }

            function drawLotus(context, lotus) {
                const bob = Math.sin(gameState.pulsePhase * 1.1 + lotus.phase) * 1.5;
                context.save();
                context.translate(lotus.x, lotus.y + bob);
                context.scale(lotus.scale, lotus.scale);

                // Jade lily pad
                context.fillStyle = "#227556";
                context.beginPath();
                context.ellipse(0, 4, 22, 7, 0, 0.25, Math.PI * 1.9);
                context.lineTo(0, 4);
                context.closePath();
                context.fill();

                // Blossom petals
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

                    // Supporting carved pillar if grounded to terrace floor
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
                        context.beginPath();
                        context.ellipse(plat.x + plat.width / 2, plat.y + plat.height + 8, plat.width * 0.52, 14, 0, 0, Math.PI * 2);
                        context.fill();
                    }

                    // Main jade stone platform body
                    const slabGrad = context.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
                    slabGrad.addColorStop(0, PALETTE.jadeLight);
                    slabGrad.addColorStop(0.25, PALETTE.jadeMid);
                    slabGrad.addColorStop(1, PALETTE.jadeDark);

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

                    // Carved jade border & gold geometric fretwork inlay
                    context.strokeStyle = PALETTE.jadeInlay;
                    context.lineWidth = 1.5;
                    context.strokeRect(plat.x + 8, plat.y + 6, plat.width - 16, plat.height - 12);

                    context.restore();
                }
            }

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

                    context.fillStyle = PALETTE.goldMid;
                    context.fillRect(-17, 13, 34, 5);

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

                    // Outer golden solar ring
                    context.strokeStyle = PALETTE.goldBright;
                    context.lineWidth = 3;
                    context.beginPath();
                    context.arc(0, -4, rec.radius, 0, Math.PI * 2);
                    context.stroke();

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

                    // Inner faceted Jade Tablet crystal core
                    const coreGrad = context.createRadialGradient(-3, -7, 2, 0, -4, rec.radius - 5);
                    coreGrad.addColorStop(0, "#b8ffea");
                    coreGrad.addColorStop(0.55, "#32c490");
                    coreGrad.addColorStop(1, "#125742");
                    context.fillStyle = coreGrad;
                    context.beginPath();
                    context.arc(0, -4, rec.radius - 5, 0, Math.PI * 2);
                    context.fill();

                    // Subtle charge arc indicator
                    if (rec.charge > 0) {
                        context.strokeStyle = "#fff1a8";
                        context.lineWidth = 2.5;
                        context.beginPath();
                        context.arc(0, -4, rec.radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rec.charge);
                        context.stroke();
                    }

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

                    context.restore();
                }
            }

            function drawParabolicMirrors(context) {
                for (const mirror of scene.mirrors) {
                    context.save();
                    context.translate(mirror.x, mirror.y);

                    // Grounded bronze & jade gimbal stand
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

                    // Support fork
                    context.strokeStyle = PALETTE.goldDark;
                    context.lineWidth = 4;
                    context.beginPath();
                    context.moveTo(0, 16);
                    context.lineTo(0, 0);
                    context.stroke();

                    // Rotate parabolic reflector dish around pivot
                    context.rotate(mirror.angle);

                    const halfH = mirror.aperture;
                    const tipX = mirror.depth * 0.65;
                    const ctrlX = -mirror.depth * 1.35;

                    // Outer bronze parabolic shell (concave face opens toward +X)
                    context.strokeStyle = PALETTE.bronzeDark;
                    context.lineWidth = 8;
                    context.lineCap = "round";
                    context.beginPath();
                    context.moveTo(tipX - 2, -halfH);
                    context.quadraticCurveTo(ctrlX - 3, 0, tipX - 2, halfH);
                    context.stroke();

                    // Decorative golden rim
                    context.strokeStyle = PALETTE.goldMid;
                    context.lineWidth = 5;
                    context.beginPath();
                    context.moveTo(tipX - 0.5, -halfH);
                    context.quadraticCurveTo(ctrlX - 1, 0, tipX - 0.5, halfH);
                    context.stroke();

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

                    // Focal collector pin inside the open concave side (+X)
                    context.strokeStyle = PALETTE.goldBright;
                    context.lineWidth = 2;
                    context.beginPath();
                    context.moveTo(-4, 0);
                    context.lineTo(13, 0);
                    context.stroke();

                    context.fillStyle = PALETTE.jadeLight;
                    context.beginPath();
                    context.arc(14, 0, 3.5, 0, Math.PI * 2);
                    context.fill();

                    // Central pivot jewel at dish vertex
                    context.fillStyle = PALETTE.goldBright;
                    context.beginPath();
                    context.arc(-5, 0, 4, 0, Math.PI * 2);
                    context.fill();

                    context.restore();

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
                const stride = player.isGrounded ? Math.sin(player.walkCycle) : 0.45 * Math.sign(player.vy || 1);
                const bob = player.isGrounded && Math.abs(player.vx) > 25 ? Math.abs(Math.cos(player.walkCycle)) * 2 : 0;
                const scaleY = player.squashY;
                const scaleX = 2 - scaleY;

                context.save();
                context.translate(player.x, player.y);

                // Ground shadow beneath player feet
                if (player.isGrounded) {
                    context.fillStyle = "rgba(5, 18, 14, 0.45)";
                    context.beginPath();
                    context.ellipse(0, 0, 13, 3.5, 0, 0, Math.PI * 2);
                    context.fill();
                }

                context.scale(player.facing * scaleX, scaleY);
                context.translate(0, -bob);

                // Animated feet / boots
                context.fillStyle = "#182924";
                context.beginPath();
                context.ellipse(-4 + stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                context.ellipse(4 - stride * 5, -3, 4.5, 3, 0, 0, Math.PI * 2);
                context.fill();

                // Flowing scholar robe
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

                // Golden imperial sash & trim
                context.fillStyle = PALETTE.goldBright;
                context.fillRect(-10, -20, 20, 3.5);
                context.strokeStyle = PALETTE.goldMid;
                context.lineWidth = 1.5;
                context.beginPath();
                context.moveTo(-1, -28);
                context.lineTo(-1, -6);
                context.stroke();

                // Small glowing jade tablet carried on side
                context.fillStyle = "#8cffd9";
                context.strokeStyle = PALETTE.goldBright;
                context.lineWidth = 1.2;
                context.fillRect(7, -21, 5, 7);
                context.strokeRect(7, -21, 5, 7);

                // Head
                context.fillStyle = "#f4d1ae";
                context.beginPath();
                context.arc(0, -34, 8.5, 0, Math.PI * 2);
                context.fill();

                // Hair & imperial scholar cap with jade pin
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

                // Expressive eye facing movement direction
                context.fillStyle = "#13221d";
                context.beginPath();
                context.arc(3.5, -34, 1.4, 0, Math.PI * 2);
                context.fill();

                context.restore();
            }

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

                // Subtle inner imperial jade border framing the single screen
                context.strokeStyle = "rgba(229, 190, 99, 0.22)";
                context.lineWidth = 2;
                context.strokeRect(10, 50, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 60);
                context.restore();
            }

            function drawSubtleStatusBanner(context) {
                context.save();
                context.fillStyle = "rgba(7, 16, 14, 0.65)";
                context.fillStyle = "rgba(7, 16, 14, 0.72)";
                context.strokeStyle = "rgba(92, 226, 176, 0.35)";
                context.lineWidth = 1;

                const boxW = 340;
                const collisionText = player.nearestInteractable
                    ? `Touching: ${player.nearestInteractable}`
                    : "Move: WASD / Arrows  •  Jump: W / Up / Space";

                const boxW = 480;
                const boxH = 28;
                const boxX = (CANVAS_WIDTH - boxW) / 2;
                const boxY = 56;

                context.beginPath();
                context.roundRect(boxX, boxY, boxW, boxH, 14);
                context.fill();
                context.stroke();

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
            }

            // Boot the application once the DOM is ready
            if (document.readyState === "loading") {
                document.addEventListener("DOMContentLoaded", init);
            } else {
                init();
            }
        }) ();
