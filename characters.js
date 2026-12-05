// ==========================================================================
// 1. STATE & ORBITAL GEOMETRY (Matches SVG: cx=-120, cy=280, r=245)
// ==========================================================================
let allResonators = [];
let filteredResonators = [];
let activeIndex = 0;
let currentPos = 0; // Fractional wheel position during active dragging
let lastWheelTime = 0;

// Drag state
let isPointerDown = false;
let isDragging = false;
let suppressClick = false;
let dragStartY = 0;
let dragStartPos = 0;

const ARC_CONFIG = {
    cx: -120,            // Circle center X (same as SVG)
    cy: 280,             // Circle center Y (same as SVG)
    radius: 245,         // Orbital track radius (same as SVG)
    iconHalfSize: 27,    // Half of 54px portrait so icons sit dead-center on the line
    stepDeg: 19,         // Angular spacing between characters along the curve
    maxVisibleOffset: 3, // Show 3 characters above + 3 below the active center
    pixelsPerStep: 80    // Vertical drag distance (px) to advance 1 character
};

// ==========================================================================
// 2. DOM REFERENCES
// ==========================================================================
const stage = document.querySelector(".roster-stage");
const arcRail = document.getElementById("arc-rail");
const arcTicks = document.getElementById("arc-ticks");
const arcList = document.getElementById("arc-list");
const arcCounter = document.getElementById("arc-counter");
const prevBtn = document.getElementById("arc-prev");
const nextBtn = document.getElementById("arc-next");
const filterButtons = document.querySelectorAll(".element-roster");
const echoSlotsContainer = document.getElementById("dossier-echo-slots");

// ==========================================================================
// 3. LOAD ROSTER FROM JSON (Supports Pages CMS Root Object)
// ==========================================================================
async function loadRoster() {
    try {
        const response = await fetch("data/roster.json");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        allResonators = Array.isArray(data) ? data : (data.resonators || []);
        filteredResonators = [...allResonators];

        const defaultIndex = filteredResonators.findIndex((r) => r.id === "phrolova");
        activeIndex = defaultIndex !== -1 ? defaultIndex : 0;
        currentPos = activeIndex;

        buildArcItems();
        updateView();
    } catch (err) {
        console.error("Failed to load data/roster.json:", err);
        arcList.innerHTML = `
            <li class="arc-empty-msg">
                Could not load data/roster.json.<br>
                Open with VS Code Live Server (or GitHub Pages) instead of double-clicking the HTML file.
            </li>
        `;
    }
}

// ==========================================================================
// 4. BUILD PORTRAIT ITEMS DYNAMICALLY
// ==========================================================================
function buildArcItems() {
    arcList.innerHTML = "";

    if (filteredResonators.length === 0) {
        arcList.innerHTML = `<li class="arc-empty-msg">NO RESONATORS FOUND FOR THIS ELEMENT.</li>`;
        arcCounter.textContent = "00 / 00";
        prevBtn.disabled = true;
        nextBtn.disabled = true;
        return;
    }

    filteredResonators.forEach((char, index) => {
        const li = document.createElement("li");
        li.className = "arc-item";
        li.setAttribute("data-id", char.id);
        li.setAttribute("data-name", char.name);

        const img = document.createElement("img");
        img.src = char.icon;
        img.alt = char.name;
        img.loading = "lazy";
        img.draggable = false;

        li.appendChild(img);

        li.addEventListener("click", () => {
            if (suppressClick) return;
            if (activeIndex !== index) {
                activeIndex = index;
                currentPos = index;
                updateView();
            }
        });

        arcList.appendChild(li);
    });
}

// ==========================================================================
// 5. POSITION ITEMS + ROTATE TICK SCALE (SUPPORTS FRACTIONAL POSITIONS)
// ==========================================================================
function positionWheel(pos) {
    if (filteredResonators.length === 0) return;

    const items = arcList.querySelectorAll(".arc-item");
    const nearestIndex = Math.max(
        0,
        Math.min(filteredResonators.length - 1, Math.round(pos))
    );

    if (arcTicks) {
        const wheelAngle = -pos * ARC_CONFIG.stepDeg;
        arcTicks.style.transform = `rotate(${wheelAngle.toFixed(2)}deg)`;
    }

    items.forEach((item, index) => {
        const offset = index - pos;
        const absOffset = Math.abs(offset);

        const clampedOffset = Math.max(
            -(ARC_CONFIG.maxVisibleOffset + 1),
            Math.min(ARC_CONFIG.maxVisibleOffset + 1, offset)
        );
        const angleRad = (clampedOffset * ARC_CONFIG.stepDeg * Math.PI) / 180;

        const x = ARC_CONFIG.cx + ARC_CONFIG.radius * Math.cos(angleRad) - ARC_CONFIG.iconHalfSize;
        const y = ARC_CONFIG.cy + ARC_CONFIG.radius * Math.sin(angleRad) - ARC_CONFIG.iconHalfSize;

        item.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        item.classList.toggle("active", index === nearestIndex);

        if (absOffset > ARC_CONFIG.maxVisibleOffset + 0.35) {
            item.style.opacity = "0";
            item.style.pointerEvents = "none";
            item.style.zIndex = "1";
        } else {
            const fade = absOffset < 0.15 ? 1 : Math.max(0.4, 1 - absOffset * 0.18);
            item.style.opacity = fade.toFixed(2);
            item.style.pointerEvents = "auto";
            item.style.zIndex = String(Math.max(1, 10 - Math.round(absOffset)));
        }
    });

    const currentNum = String(nearestIndex + 1).padStart(2, "0");
    const totalNum = String(filteredResonators.length).padStart(2, "0");
    arcCounter.textContent = `${currentNum} / ${totalNum}`;
    prevBtn.disabled = nearestIndex === 0;
    nextBtn.disabled = nearestIndex === filteredResonators.length - 1;
}

function updateView() {
    if (filteredResonators.length === 0) return;
    currentPos = activeIndex;
    positionWheel(currentPos);
    renderDossier(filteredResonators[activeIndex]);
}

function renderDossier(char) {
    if (!char) return;

    stage.style.setProperty("--theme-color", char.color);
    stage.style.setProperty("--theme-glow", char.glow);

    const artEl = document.getElementById("dossier-img");
    artEl.src = char.art;
    artEl.alt = `${char.name} Splash Art`;

    document.getElementById("dossier-name").textContent = char.name;
    document.getElementById("dossier-element-icon").src = char.elementIcon;
    document.getElementById("dossier-element-text").textContent = char.element;
    document.getElementById("dossier-weapon-type").textContent = char.weaponType;
    document.getElementById("dossier-level").textContent = char.level;
    document.getElementById("dossier-stars").textContent = char.stars;
    document.getElementById("dossier-sequence").textContent = char.sequence;

    document.getElementById("dossier-weapon-icon").src = char.weaponIcon || char.elementIcon;
    document.getElementById("dossier-weapon-name").textContent = char.weaponName;
    document.getElementById("dossier-weapon-lvl").textContent = char.weaponLvl;
    document.getElementById("dossier-cr").textContent = `${char.critRate}%`;
    document.getElementById("dossier-cd").textContent = char.critDmg;
    document.getElementById("dossier-atk").textContent = char.atk;
    document.getElementById("dossier-er").textContent = char.er;
    document.getElementById("dossier-echo-icon").src = char.elementIcon;
    document.getElementById("dossier-echo-set").textContent = char.echoSet;

    const clampedCrit = Math.min(Math.max(char.critRate, 0), 100);
    document.getElementById("dossier-cr-arc").setAttribute("stroke-dasharray", `${clampedCrit} 100`);
    document.getElementById("dossier-atk-bar").style.width = `${char.atkPercent}%`;

    document.getElementById("dossier-echo-banner-icon").src = char.elementIcon;
    document.getElementById("dossier-echo-banner-title").textContent = char.echoBanner;
    document.getElementById("dossier-dmg-bonus").textContent = char.dmgBonus;

    echoSlotsContainer.innerHTML = "";
    (char.echoes || []).forEach((echo, i) => {
        const slot = document.createElement("div");
        slot.className = "echo-slot";
        slot.innerHTML = `
            <img src="${echo.icon}" alt="Echo ${i + 1}">
            <span class="echo-cost">${echo.cost}</span>
        `;
        echoSlotsContainer.appendChild(slot);
    });
}

// ==========================================================================
// 6. CLICK-AND-DRAG ROTATION (MOUSE + TOUCH)
// ==========================================================================
arcRail.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".arc-nav-btn")) return;
    if (filteredResonators.length <= 1) return;

    isPointerDown = true;
    isDragging = false;
    dragStartY = e.clientY;
    dragStartPos = currentPos;
});

window.addEventListener("pointermove", (e) => {
    if (!isPointerDown) return;

    const deltaY = e.clientY - dragStartY;

    if (!isDragging && Math.abs(deltaY) > 5) {
        isDragging = true;
        suppressClick = true;
        arcRail.classList.add("dragging");
    }

    if (!isDragging) return;

    const maxIndex = filteredResonators.length - 1;
    let rawPos = dragStartPos - deltaY / ARC_CONFIG.pixelsPerStep;

    if (rawPos < 0) {
        rawPos = rawPos * 0.25;
    } else if (rawPos > maxIndex) {
        rawPos = maxIndex + (rawPos - maxIndex) * 0.25;
    }

    currentPos = rawPos;
    positionWheel(currentPos);

    const nearest = Math.max(0, Math.min(maxIndex, Math.round(currentPos)));
    if (nearest !== activeIndex) {
        activeIndex = nearest;
        renderDossier(filteredResonators[activeIndex]);
    }
});

function endDrag() {
    if (!isPointerDown) return;
    isPointerDown = false;

    if (isDragging) {
        isDragging = false;
        arcRail.classList.remove("dragging");

        const maxIndex = filteredResonators.length - 1;
        activeIndex = Math.max(0, Math.min(maxIndex, Math.round(currentPos)));
        updateView();

        setTimeout(() => {
            suppressClick = false;
        }, 0);
    }
}

window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);

// ==========================================================================
// 7. MOUSE WHEEL, BUTTONS, KEYBOARD & ELEMENT FILTERS
// ==========================================================================
function stepSelection(direction) {
    if (filteredResonators.length === 0) return;
    const nextIndex = activeIndex + direction;
    if (nextIndex >= 0 && nextIndex < filteredResonators.length) {
        activeIndex = nextIndex;
        updateView();
    }
}

arcRail.addEventListener("wheel", (e) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastWheelTime < 90) return;
    lastWheelTime = now;

    if (e.deltaY > 0) {
        stepSelection(1);
    } else if (e.deltaY < 0) {
        stepSelection(-1);
    }
}, { passive: false });

prevBtn.addEventListener("click", () => stepSelection(-1));
nextBtn.addEventListener("click", () => stepSelection(1));

document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
        e.preventDefault();
        stepSelection(1);
    } else if (e.key === "ArrowUp") {
        e.preventDefault();
        stepSelection(-1);
    }
});

filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        const selectedElement = btn.getAttribute("data-element");

        filterButtons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        filteredResonators =
            selectedElement === "ALL"
                ? [...allResonators]
                : allResonators.filter((char) => char.element === selectedElement);

        activeIndex = 0;
        currentPos = 0;
        buildArcItems();
        updateView();
    });
});

// Initialize
loadRoster();