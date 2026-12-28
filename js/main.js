/* -------------------------------------------------------------------------
   Mobile Navigation
   ------------------------------------------------------------------------- */
const menuBtn = document.querySelector(".menu-btn");
const navLinks = document.querySelector(".nav-links");

if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
        const isOpen = navLinks.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.addEventListener("click", (event) => {
        if (event.target.classList.contains("nav-link")) {
            navLinks.classList.remove("is-open");
            menuBtn.setAttribute("aria-expanded", "false");
        }
    });
}

/* -------------------------------------------------------------------------
   Chennai Live Clock
   ------------------------------------------------------------------------- */
function updateChennaiTime() {
    const timeElement = document.getElementById("chennai-time");
    if (!timeElement) return;

    const options = {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    };

    timeElement.textContent = new Date().toLocaleTimeString("en-US", options);
}

updateChennaiTime();
setInterval(updateChennaiTime, 30000);

/* -------------------------------------------------------------------------
   About Card Tabs
   ------------------------------------------------------------------------- */
const cardTabs = document.querySelectorAll(".card-tab");
const tabPanels = document.querySelectorAll(".tab-panel");

cardTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
        const targetId = tab.dataset.target;
        const targetPanel = document.getElementById(targetId);
        if (!targetPanel) return;

        cardTabs.forEach((t) => {
            t.classList.remove("is-active");
            t.setAttribute("aria-selected", "false");
        });

        tabPanels.forEach((panel) => {
            panel.classList.remove("is-active");
        });

        tab.classList.add("is-active");
        tab.setAttribute("aria-selected", "true");
        targetPanel.classList.add("is-active");
    });
});

/* -------------------------------------------------------------------------
   Magnetic Dot Grid (<canvas>) + Physics-Driven Polaroid Hang
   ------------------------------------------------------------------------- */
(() => {
    "use strict";

    const canvas = document.getElementById("dot-grid-canvas");
    const hero = document.getElementById("home");
    const polaroidEl = document.getElementById("polaroid-card");
    const polaroidFrame = document.getElementById("polaroid-frame");
    if (!canvas || !hero || !polaroidEl || !polaroidFrame) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const finePointerQuery = window.matchMedia("(pointer: fine)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* Dot grid physics parameters */
    const GRID_SPACING = 28;
    const BASE_RADIUS = 1.15;
    const EXTRA_RADIUS = 1.15;
    const POINTER_RADIUS = 140;
    const MAX_PUSH = 8;
    const DOT_STIFFNESS = 185; // Spring stiffness (s^-2)
    const DOT_DAMPING = 20;    // Damping ratio ~0.74 for smooth return

    const REST_RGB = [204, 198, 186];
    const GREEN_RGB = [52, 76, 59];
    const TERRA_RGB = [184, 93, 67];

    /* Radial ripple parameters */
    const RIPPLE_SPEED = 450;
    const RIPPLE_BAND = 72;
    const RIPPLE_PUSH = 7.5;
    const RIPPLE_DECAY = 1.45; // Exponential decay rate (s^-1)

    /* Polaroid pendulum parameters */
    const POLAROID_STIFFNESS = 42; // ~0.97s natural oscillation period
    const POLAROID_DAMPING = 2.6;  // Damping ratio ~0.20 (3 to 4 gentle swings)
    const CLICK_IMPULSE = 52;      // Angular velocity kick (deg/s)
    const BASE_SHADOW_X = 8;
    const BASE_SHADOW_Y = 16;

    let viewW = 0;
    let viewH = 0;
    let dpr = 1;
    let dots = [];
    let ripples = [];
    let rafId = null;
    let lastTime = 0;
    let swingDir = 1;
    let dprQuery = null;

    const pointer = { x: 0, y: 0, active: false };
    const polaroidCenter = { x: 0, y: 0 };

    function getRestAngle() {
        return window.innerWidth <= 640 ? -1.8 : -2.5;
    }

    const polaroid = {
        angle: getRestAngle(),
        vel: 0,
        tiltX: 0,
        tiltY: 0,
        shadowX: BASE_SHADOW_X,
        shadowY: BASE_SHADOW_Y
    };

    function clamp(v, min, max) {
        return v < min ? min : v > max ? max : v;
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function updatePolaroidCenter() {
        const rect = polaroidEl.getBoundingClientRect();
        polaroidCenter.x = rect.left + rect.width * 0.5;
        polaroidCenter.y = rect.top + rect.height * 0.5;
    }

    function buildGrid() {
        dots = [];
        const cols = Math.floor(viewW / GRID_SPACING) + 1;
        const rows = Math.floor(viewH / GRID_SPACING) + 1;
        const offsetX = (viewW - (cols - 1) * GRID_SPACING) * 0.5;
        const offsetY = (viewH - (rows - 1) * GRID_SPACING) * 0.5;

        for (let r = 0; r < rows; r++) {
            const baseY = offsetY + r * GRID_SPACING;
            for (let c = 0; c < cols; c++) {
                const baseX = offsetX + c * GRID_SPACING;
                dots.push({
                    baseX,
                    baseY,
                    x: baseX,
                    y: baseY,
                    vx: 0,
                    vy: 0,
                    mix: 0,
                    accent: (r + c) % 2 === 0 ? GREEN_RGB : TERRA_RGB
                });
            }
        }
    }

    function resizeCanvas() {
        const nextW = hero.clientWidth;
        const nextH = hero.clientHeight;
        const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

        if (nextW === 0 || nextH === 0) return;
        if (nextW === viewW && nextH === viewH && nextDpr === dpr) {
            updatePolaroidCenter();
            return;
        }

        viewW = nextW;
        viewH = nextH;
        dpr = nextDpr;

        canvas.width = Math.round(viewW * dpr);
        canvas.height = Math.round(viewH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        buildGrid();
        updatePolaroidCenter();
        drawFrame();
    }

    function watchDpr() {
        if (dprQuery) {
            dprQuery.removeEventListener("change", onDprChange);
        }
        dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
        dprQuery.addEventListener("change", onDprChange);
    }

    function onDprChange() {
        resizeCanvas();
        watchDpr();
    }

    function drawFrame() {
        ctx.clearRect(0, 0, viewW, viewH);

        for (let i = 0; i < dots.length; i++) {
            const dot = dots[i];
            const m = dot.mix;

            if (m < 0.01) {
                ctx.fillStyle = `rgb(${REST_RGB[0]}, ${REST_RGB[1]}, ${REST_RGB[2]})`;
            } else {
                const r = Math.round(lerp(REST_RGB[0], dot.accent[0], m * 0.85));
                const g = Math.round(lerp(REST_RGB[1], dot.accent[1], m * 0.85));
                const b = Math.round(lerp(REST_RGB[2], dot.accent[2], m * 0.85));
                ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
            }

            ctx.beginPath();
            ctx.arc(dot.x, dot.y, BASE_RADIUS + m * EXTRA_RADIUS, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function applyPolaroidStyles() {
        polaroidEl.style.transform =
            `perspective(950px) rotateZ(${polaroid.angle.toFixed(3)}deg) ` +
            `rotateX(${polaroid.tiltX.toFixed(3)}deg) rotateY(${polaroid.tiltY.toFixed(3)}deg)`;

        polaroidFrame.style.setProperty("--shadow-x", `${polaroid.shadowX.toFixed(2)}px`);
        polaroidFrame.style.setProperty("--shadow-y", `${polaroid.shadowY.toFixed(2)}px`);
    }

    function resetToRestingPose() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        ripples = [];
        pointer.active = false;

        for (let i = 0; i < dots.length; i++) {
            const d = dots[i];
            d.x = d.baseX;
            d.y = d.baseY;
            d.vx = 0;
            d.vy = 0;
            d.mix = 0;
        }

        polaroid.angle = getRestAngle();
        polaroid.vel = 0;
        polaroid.tiltX = 0;
        polaroid.tiltY = 0;
        polaroid.shadowX = BASE_SHADOW_X;
        polaroid.shadowY = BASE_SHADOW_Y;
        polaroidEl.style.transform = "";
        polaroidFrame.style.removeProperty("--shadow-x");
        polaroidFrame.style.removeProperty("--shadow-y");

        drawFrame();
    }

    function step(now) {
        if (reducedMotionQuery.matches) {
            resetToRestingPose();
            return;
        }

        const rawDt = (now - lastTime) / 1000;
        lastTime = now;
        const dt = Math.min(Math.max(rawDt, 0.001), 0.033);
        const substeps = dt > 0.018 ? 2 : 1;
        const subDt = dt / substeps;

        // Convert viewport pointer into hero-local coordinates once per frame
        const heroRect = hero.getBoundingClientRect();
        const ptrX = pointer.x - heroRect.left;
        const ptrY = pointer.y - heroRect.top;
        const maxRippleRadius = Math.hypot(viewW, viewH) * 0.92;
        const useFinePointer = finePointerQuery.matches;
        const nearHeroPointer =
            useFinePointer &&
            pointer.active &&
            ptrX >= -POINTER_RADIUS &&
            ptrX <= viewW + POINTER_RADIUS &&
            ptrY >= -POINTER_RADIUS &&
            ptrY <= viewH + POINTER_RADIUS;

        let isActive = false;

        for (let i = ripples.length - 1; i >= 0; i--) {
            ripples[i].age += dt;
            if (ripples[i].age * RIPPLE_SPEED > maxRippleRadius + RIPPLE_BAND) {
                ripples.splice(i, 1);
            }
        }
        if (ripples.length > 0) isActive = true;

        const lerpAlpha = 1 - Math.exp(-10 * dt);
        const ptrRadSq = POINTER_RADIUS * POINTER_RADIUS;

        for (let i = 0; i < dots.length; i++) {
            const dot = dots[i];
            let targetX = dot.baseX;
            let targetY = dot.baseY;
            let targetMix = 0;

            if (nearHeroPointer) {
                const dx = dot.baseX - ptrX;
                const dy = dot.baseY - ptrY;
                const distSq = dx * dx + dy * dy;

                if (distSq < ptrRadSq && distSq > 0.0001) {
                    const dist = Math.sqrt(distSq);
                    const t = 1 - dist / POINTER_RADIUS;
                    const smooth = t * t * (3 - 2 * t);
                    const centerFade = Math.min(1, dist / 18);
                    const push = Math.min(MAX_PUSH, smooth * centerFade * MAX_PUSH);
                    targetX += (dx / dist) * push;
                    targetY += (dy / dist) * push;
                    targetMix = Math.max(targetMix, smooth);
                }
            }

            for (let r = 0; r < ripples.length; r++) {
                const rip = ripples[r];
                const rx = dot.baseX - rip.x;
                const ry = dot.baseY - rip.y;
                const rDist = Math.hypot(rx, ry);
                const diff = rDist - rip.age * RIPPLE_SPEED;

                if (Math.abs(diff) < RIPPLE_BAND && rDist > 0.001) {
                    const bell = Math.cos((diff / RIPPLE_BAND) * Math.PI * 0.5);
                    const wave = bell * bell * Math.exp(-rip.age * RIPPLE_DECAY);
                    const push = wave * RIPPLE_PUSH;
                    targetX += (rx / rDist) * push;
                    targetY += (ry / rDist) * push;
                    targetMix = Math.max(targetMix, wave * 0.95);
                }
            }

            const offX = targetX - dot.baseX;
            const offY = targetY - dot.baseY;
            const offLen = Math.hypot(offX, offY);
            if (offLen > 11) {
                const scale = 11 / offLen;
                targetX = dot.baseX + offX * scale;
                targetY = dot.baseY + offY * scale;
            }

            for (let s = 0; s < substeps; s++) {
                const ax = (targetX - dot.x) * DOT_STIFFNESS - dot.vx * DOT_DAMPING;
                const ay = (targetY - dot.y) * DOT_STIFFNESS - dot.vy * DOT_DAMPING;
                dot.vx += ax * subDt;
                dot.vy += ay * subDt;
                dot.x += dot.vx * subDt;
                dot.y += dot.vy * subDt;
            }

            dot.mix += (targetMix - dot.mix) * lerpAlpha;

            if (
                Math.abs(targetX - dot.x) > 0.02 ||
                Math.abs(targetY - dot.y) > 0.02 ||
                Math.abs(dot.vx) > 0.08 ||
                Math.abs(dot.vy) > 0.08 ||
                Math.abs(dot.mix - targetMix) > 0.005
            ) {
                isActive = true;
            }
        }

        drawFrame();

        const restAngle = getRestAngle();
        let targetAngle = restAngle;
        let targetTiltX = 0;
        let targetTiltY = 0;
        let targetShadowX = BASE_SHADOW_X;
        let targetShadowY = BASE_SHADOW_Y;

        if (useFinePointer && pointer.active) {
            const nx = clamp((pointer.x - polaroidCenter.x) / Math.max(viewW * 0.5, 1), -1, 1);
            const ny = clamp((pointer.y - polaroidCenter.y) / Math.max(viewH * 0.5, 1), -1, 1);
            targetAngle = restAngle - nx * 2.6;
            targetTiltX = -ny * 1.8;
            targetTiltY = nx * 2.0;
            targetShadowX = BASE_SHADOW_X - nx * 7;
            targetShadowY = BASE_SHADOW_Y - ny * 5;
        }

        for (let s = 0; s < substeps; s++) {
            const angAcc =
                (targetAngle - polaroid.angle) * POLAROID_STIFFNESS -
                polaroid.vel * POLAROID_DAMPING;
            polaroid.vel += angAcc * subDt;
            polaroid.angle += polaroid.vel * subDt;
        }

        const followAlpha = 1 - Math.exp(-8 * dt);
        polaroid.tiltX += (targetTiltX - polaroid.tiltX) * followAlpha;
        polaroid.tiltY += (targetTiltY - polaroid.tiltY) * followAlpha;
        polaroid.shadowX += (targetShadowX - polaroid.shadowX) * followAlpha;
        polaroid.shadowY += (targetShadowY - polaroid.shadowY) * followAlpha;

        applyPolaroidStyles();

        if (
            Math.abs(targetAngle - polaroid.angle) > 0.01 ||
            Math.abs(polaroid.vel) > 0.04 ||
            Math.abs(targetTiltX - polaroid.tiltX) > 0.01 ||
            Math.abs(targetTiltY - polaroid.tiltY) > 0.01 ||
            Math.abs(targetShadowX - polaroid.shadowX) > 0.05 ||
            Math.abs(targetShadowY - polaroid.shadowY) > 0.05
        ) {
            isActive = true;
        }

        if (isActive) {
            rafId = requestAnimationFrame(step);
        } else {
            rafId = null;
        }
    }

    function startLoop() {
        if (reducedMotionQuery.matches || rafId !== null) return;
        lastTime = performance.now();
        rafId = requestAnimationFrame(step);
    }

    function triggerPolaroidSwing(clientX) {
        if (reducedMotionQuery.matches) return;
        updatePolaroidCenter();
        if (typeof clientX === "number") {
            swingDir = clientX < polaroidCenter.x ? -1 : 1;
        } else {
            swingDir *= -1;
        }
        polaroid.vel += swingDir * CLICK_IMPULSE;
        startLoop();
    }

    window.addEventListener("pointermove", (e) => {
        if (!finePointerQuery.matches || reducedMotionQuery.matches) return;
        if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;

        const rect = hero.getBoundingClientRect();
        if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
            if (pointer.active) {
                pointer.active = false;
                startLoop();
            }
            return;
        }

        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
        startLoop();
    }, { passive: true });

    document.addEventListener("pointerleave", () => {
        pointer.active = false;
        startLoop();
    });

    window.addEventListener("blur", () => {
        pointer.active = false;
        startLoop();
    });

    hero.addEventListener("click", (e) => {
        if (!finePointerQuery.matches || reducedMotionQuery.matches) return;
        const rect = hero.getBoundingClientRect();
        ripples.push({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            age: 0
        });
        startLoop();
    });

    polaroidEl.addEventListener("click", (e) => {
        triggerPolaroidSwing(e.clientX);
    });

    polaroidEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerPolaroidSwing();
        }
    });

    window.addEventListener("scroll", updatePolaroidCenter, { passive: true });
    window.addEventListener("resize", resizeCanvas, { passive: true });

    if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(resizeCanvas);
        ro.observe(hero);
    }

    reducedMotionQuery.addEventListener("change", (e) => {
        if (e.matches) resetToRestingPose();
    });

    finePointerQuery.addEventListener("change", (e) => {
        if (!e.matches) {
            pointer.active = false;
            ripples = [];
            startLoop();
        }
    });

    resizeCanvas();
    watchDpr();
    if (reducedMotionQuery.matches) {
        resetToRestingPose();
    }
})();