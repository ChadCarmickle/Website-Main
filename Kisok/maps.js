/* Pfau Hall interactive map — user-calibrated locations. */
const ROUTE_COLOR = "#0066ff";
const ROUTE_ANIMATION_MODE = "always"; // Set to "system" to honor reduced motion.
console.info("[Map] Route renderer v3 loaded");
const mapStage = document.querySelector(".map-stage");

const mapCanvas = document.querySelector(".map-canvas");
const mapViewEl = document.getElementById("map-view");

const mapZoomIn = document.getElementById("map-zoom-in");
const mapZoomOut = document.getElementById("map-zoom-out");
const mapZoomReset = document.getElementById("map-zoom-reset");
const mapZoomLevel = document.getElementById("map-zoom-level");

const MAP_CROP = { x: .08, y: .34, width: .80, height: .56 };
const MAP_MAX_ZOOM = 2.5;
const MAP_AUTO_ZOOM = 1.85;

const routeReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);

let mapZoom = 1;
let mapCenter = { x: .48, y: .62 };
let routeAnimationTimer = 0;
let mapDrag = null;
let suppressMapClick = false;
const MAP_LOCATIONS = [
  {
    "id": "reception",
    "label": "Admissions",
    "description": "Admissions / Enrollment Center",
    "actionType": "resource",
    "actionTarget": "Admissions"
  },
  {
    "id": "advising",
    "label": "Academic Advising",
    "description": "Advising Center",
    "actionType": "resource",
    "actionTarget": "Academic Advising"
  },
  {
    "id": "financial-aid",
    "label": "Financial Aid",
    "description": "Financial Aid Office",
    "actionType": "resource",
    "actionTarget": "Financial Aid"
  },
  {
    "id": "payments",
    "label": "Payments",
    "description": "Bursar Office",
    "actionType": "resource",
    "actionTarget": "Bursar/Payments"
  },
  {
    "id": "dual-credit",
    "label": "Dual Credit",
    "description": "Dual Credit",
    "actionType": "resource",
    "actionTarget": "Dual Credit"
  },
  {
    "id": "testing",
    "label": "Testing Center",
    "description": "Testing Center",
    "actionType": "resource",
    "actionTarget": "Testing Services"
  },
  {
    "id": "tutoring",
    "label": "Tutoring",
    "description": "Tutoring",
    "actionType": "resource",
    "actionTarget": "Tutoring"
  },
  {
    "id": "library",
    "label": "Library",
    "description": "Ogle Commons Library",
    "actionType": "resource",
    "actionTarget": "Library"
  },
  {
    "id": "student-lounge",
    "label": "Student Life",
    "description": "Student Life Center",
    "actionType": "resource",
    "actionTarget": "Student Life"
  },
  {
    "id": "it-department",
    "label": "Treehouse",
    "description": "The Treehouse",
    "actionType": "resource",
    "actionTarget": "Treehouse"
  },
  {
    "id": "ivy-threads",
    "label": "Ivy Threads",
    "description": "Ivy Threads Boutique",
    "actionType": "resource",
    "actionTarget": "Ivy Threads"
  },
  {
    "id": "food-pantry",
    "label": "Food Pantry",
    "description": "Ivy Market / Food Pantry",
    "actionType": "resource",
    "actionTarget": "Food Pantry"
  }
].map(location => ({...location, x: hallwayNodes[location.id].x, y: hallwayNodes[location.id].y}));
const mapMarkerLayer = document.getElementById("map-marker-layer");
const mapLocationList = document.getElementById("map-location-list");
const mapOverlay = document.getElementById("map-overlay");
const mapSelectedTitle = document.getElementById("map-selected-title");
const mapSelectedText = document.getElementById("map-selected-text");
const mapActionBtn = document.getElementById("map-action-btn");
let selectedMapLocation = null;
let visibleRoutePoints = [];
let layoutFrame = 0;

function createMapPin(point, label, id, origin = false) {
    const wrapper = document.createElement("div");
    const pin = document.createElement(origin ? "span" : "button");
    pin.className = origin ? "map-pin you-are-here" : "map-pin";
    pin.style.left = `${point.x}%`;
    pin.style.top = `${point.y}%`;
    pin.dataset.id = id;
    pin.setAttribute("aria-label", label);
    if (!origin) pin.type = "button";
    const text = document.createElement("span");
    text.className = "map-label";
    text.textContent = label;
    text.style.left = `${point.x}%`;
    text.style.top = `${point.y}%`;
    const leader = document.createElement("span");
    leader.className = "map-label-leader";
    leader.setAttribute("aria-hidden", "true");
    wrapper.append(pin, text, leader);
    return {wrapper, pin};
}

/* Align shared corridor centerlines in the display layer only.
   Destination pins, graph connections and pathfinding stay unchanged.
   Values are provisional until checked against the original map artwork. */
const DISPLAY_HALLWAY_POINTS = Object.fromEntries(
    Object.entries(hallwayNodes).map(([id, point]) => [id, { x: point.x, y: point.y }])
);

function alignHallway(axis, ids, center = null) {
    const points = ids.map(id => DISPLAY_HALLWAY_POINTS[id]);
    const value = center ?? points.reduce((sum, p) => sum + p[axis], 0) / points.length;
    points.forEach(p => { p[axis] = value; });
}

// Shared horizontal corridor centerlines.
alignHallway("y", ["P7", "P6", "P48", "P36", "P5", "P44", "P25", "P15"], 58.8);
alignHallway("y", ["P1", "P2", "P3", "P4", "P30"]);
alignHallway("y", ["P16", "P19", "P20", "P39"]);
alignHallway("y", ["P38", "P40"]);
alignHallway("y", ["P45", "P46", "P47"]);
alignHallway("y", ["P41", "P42"]);
alignHallway("y", ["P32", "P35"]);

// Shared vertical corridor centerlines. Diagonal edges are not flattened.
alignHallway("x", ["P5", "P20", "P21", "P40", "P4", "P42", "P23", "P43"]);
alignHallway("x", ["P1", "P10", "P11", "P12", "P24"]);
alignHallway("x", ["P2", "P6"]);
alignHallway("x", ["P3", "P22"]);
alignHallway("x", ["P15", "P16", "P45"]);
alignHallway("x", ["P25", "P26"]);
alignHallway("x", ["P27", "P28"]);
alignHallway("x", ["P30", "P31"]);
alignHallway("x", ["P32", "P34"]);
alignHallway("x", ["P33", "P35"]);
alignHallway("x", ["P36", "P37"]);
alignHallway("x", ["P38", "P39"]);
alignHallway("x", ["P48", "P49"]);

function getDisplayRoute(path) {
    // Keep the exact start/end marker coordinates; preserve real hallway turns.
    const points = path.map(id => ({
        x: DISPLAY_HALLWAY_POINTS[id].x * MAP_WIDTH / 100,
        y: DISPLAY_HALLWAY_POINTS[id].y * MAP_HEIGHT / 100
    }));
    return points.filter((p, i) => i === 0 ||
        p.x !== points[i - 1].x || p.y !== points[i - 1].y);
}

/* =========================================================
   ROUTE RENDERING
   ========================================================= */

function stopRouteAnimation() {
    clearInterval(routeAnimationTimer);
    routeAnimationTimer = 0;
}

function renderVisibleRoute() {
    stopRouteAnimation();
    mapOverlay.replaceChildren();

    if (visibleRoutePoints.length < 2 || document.hidden) return;

    const width = mapOverlay.getBoundingClientRect().width;

    if (!width) return;

    const scale = MAP_WIDTH / width;

    const points = visibleRoutePoints
        .map(p => `${p.x},${p.y}`)
        .join(" ");

    const segments = [];
    let routeLength = 0;

    for (let i = 1; i < visibleRoutePoints.length; i++) {
        const a = visibleRoutePoints[i - 1];
        const b = visibleRoutePoints[i];

        const length = Math.hypot(
            b.x - a.x,
            b.y - a.y
        );

        if (!length) continue;

        segments.push({
            a,
            b,
            length,
            start: routeLength,
            angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI
        });

        routeLength += length;
    }

    if (!routeLength) return;

    mapOverlay.setAttribute(
        "viewBox", `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`
    );

    mapOverlay.innerHTML = `
        <polyline points="${points}" fill="none"
            stroke="white"
            stroke-width="${13 * scale}"
            stroke-linejoin="round"
            stroke-linecap="round"/>

        <polyline points="${points}" fill="none"
            stroke="${ROUTE_COLOR}"
            stroke-width="${9 * scale}"
            stroke-linejoin="round"
            stroke-linecap="round"/>`;

    const margin = Math.min(
        13 * scale, routeLength * .23
    );

    const travel = routeLength - 2 * margin;

    const count = Math.max(
        1, Math.floor(travel / (60 * scale))
    );

    const arrowSize = Math.min(
        scale, routeLength / 25
    );

    const arrows = Array.from({ length: count }, () => {
        const group = document.createElementNS(
            "http://www.w3.org/2000/svg", "g"
        );

        group.setAttribute("class", "route-chevron");

        group.innerHTML = `
            <path d="M -6 0 H 2 M -2 -3 L 2 0 L -2 3"
                fill="none"
                stroke="white"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"/>`;

        mapOverlay.appendChild(group);

        return group;
    });

    function placeArrows(offset, moving) {
        arrows.forEach((arrow, i) => {

            const phase = ((i + .5) / count + offset) % 1;
            const distance = margin + phase * travel;

            const segment = segments.find(
                s => distance <= s.start + s.length
            ) || segments[segments.length - 1];

            const t = Math.max(0, Math.min(
                1,
                (distance - segment.start) / segment.length
            ));

            const x = segment.a.x +
                (segment.b.x - segment.a.x) * t;

            const y = segment.a.y +
                (segment.b.y - segment.a.y) * t;

            arrow.setAttribute(
                "transform",
                `translate(${x},${y})
                rotate(${segment.angle})
                scale(${arrowSize})`
            );

            const fade = Math.min(
                .15, 10 * scale / travel
            );

            arrow.setAttribute(
                "opacity",
                moving
                    ? Math.min(1, phase / fade, (1 - phase) / fade)
                    : 1
            );
        });
    }

    placeArrows(0, false);

    if (ROUTE_ANIMATION_MODE === "system" &&
        routeReducedMotion.matches) return;

    const startTime = performance.now();
    const duration = Math.max(750, travel / (80 * scale) * 1000);

    routeAnimationTimer = setInterval(() => {
        if (
            document.hidden ||
            mapViewEl.classList.contains("hidden") ||
            modalOverlay.classList.contains("hidden")
        ) {
            stopRouteAnimation();
            return;
        }

        const elapsed = performance.now() - startTime;
        placeArrows((elapsed % duration) / duration, true);
    }, 33); // About 30 updates per second.
}

function drawRouteTo(location) {
    const path = findShortestPath(MAP_ORIGIN_ID, location.id);

    visibleRoutePoints = path.length >= 2
        ? getDisplayRoute(path)
        : [];

    if (visibleRoutePoints.length >= 2)
        fitMapToRoute();
    else
        resetMapViewport();

    return visibleRoutePoints.length >= 2;
}

/* =========================================================
   MAP ZOOM AND TOUCH PANNING
   ========================================================= */

function updateMapViewport(redraw = true) {
    const cropWidth = MAP_CROP.width / mapZoom;
    const cropHeight = MAP_CROP.height / mapZoom;

    const clamp = (v, min, max) =>
        Math.max(min, Math.min(max, v));

    mapCenter.x = clamp(
        mapCenter.x,
        cropWidth / 2,
        1 - cropWidth / 2
    );

    mapCenter.y = clamp(
        mapCenter.y,
        cropHeight / 2,
        1 - cropHeight / 2
    );

    mapCanvas.style.width =
        `${100 / cropWidth}%`;

    mapCanvas.style.left =
        `${(0.5 - mapCenter.x / cropWidth) * 100}%`;

    mapCanvas.style.top =
        `${(0.5 - mapCenter.y / cropHeight) * 100}%`;

    mapZoomLevel.textContent =
        `${Math.round(mapZoom * 100)}%`;

    mapZoomIn.disabled =
        mapZoom >= MAP_MAX_ZOOM - .001;

    mapZoomOut.disabled =
        mapZoom <= 1.001;

    mapStage.classList.toggle(
        "map-zoomed", mapZoom > 1.001
    );

    if (redraw) {
        renderVisibleRoute();
        scheduleMapLayout();
    }
} 

function resetMapViewport() {
    mapZoom = 1;

    mapCenter = {
        x: MAP_CROP.x + MAP_CROP.width / 2,
        y: MAP_CROP.y + MAP_CROP.height / 2
    };

    updateMapViewport();
}

function fitMapToRoute() {
    const xs = visibleRoutePoints.map(
        p => p.x / MAP_WIDTH
    );

    const ys = visibleRoutePoints.map(
        p => p.y / MAP_HEIGHT
    );

    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);

    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const fitX =
        MAP_CROP.width / (maxX - minX + .18);

    const fitY =
        MAP_CROP.height / (maxY - minY + .13);

    mapZoom = Math.max(
        1, Math.min(MAP_AUTO_ZOOM, fitX, fitY)
    );

    mapCenter = {
        x: (minX + maxX) / 2,
        y: (minY + maxY) / 2
    };

    updateMapViewport();
}

function changeMapZoom(factor) {
    mapZoom = Math.max(
        1, Math.min(MAP_MAX_ZOOM, mapZoom * factor)
    );

    if (mapZoom <= 1.001)
        resetMapViewport();
    else
        updateMapViewport();

    resetModalTimer();
}

mapZoomIn.addEventListener("click", () =>
    changeMapZoom(1.25)
);

mapZoomOut.addEventListener("click", () =>
    changeMapZoom(1 / 1.25)
);

mapZoomReset.addEventListener("click", () => {
    resetMapViewport();
    resetModalTimer();
});

mapStage.addEventListener("pointerdown", event => {

    if (
        mapZoom <= 1.001 ||
        !event.isPrimary ||
        event.button !== 0
    ) return;

    suppressMapClick = false;

    mapDrag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        center: { ...mapCenter },
        moved: false
    };
});

mapStage.addEventListener("pointermove", event => {

    if (!mapDrag || event.pointerId !== mapDrag.id)
        return;

    const dx = event.clientX - mapDrag.x;
    const dy = event.clientY - mapDrag.y;

    if (!mapDrag.moved && Math.hypot(dx, dy) < 7)
        return;

    if (!mapDrag.moved) {
        mapDrag.moved = true;

        mapStage.setPointerCapture(event.pointerId);

        mapStage.classList.add("map-dragging");
    }

    const width = mapStage.clientWidth;
    const height = mapStage.clientHeight;

    if (!width || !height) return;

    mapCenter = {
        x: mapDrag.center.x -
            dx / width * MAP_CROP.width / mapZoom,

        y: mapDrag.center.y -
            dy / height * MAP_CROP.height / mapZoom
    };

    updateMapViewport(false);

    resetModalTimer();
});


function finishMapDrag(event) {
    if (!mapDrag || event.pointerId !== mapDrag.id)
        return;

    suppressMapClick = mapDrag.moved;

    if (mapStage.hasPointerCapture(event.pointerId))
        mapStage.releasePointerCapture(event.pointerId);

    mapDrag = null;

    mapStage.classList.remove("map-dragging");

    scheduleMapLayout();
}

mapStage.addEventListener("pointerup", finishMapDrag);

mapStage.addEventListener("pointercancel", finishMapDrag);

mapStage.addEventListener("lostpointercapture", finishMapDrag);

mapStage.addEventListener("click", event => {
    if (!suppressMapClick) return;

    suppressMapClick = false;

    event.preventDefault();
    event.stopImmediatePropagation();
}, true);


/* =========================================================
   LABEL PLACEMENT
   ========================================================= */

function boxesOverlap(a, b, gap = 0) {
    return a.left < b.right + gap && a.right > b.left - gap &&
        a.top < b.bottom + gap && a.bottom > b.top - gap;
}

function labelBox(x, y, width, height) {
    return { left: x - width / 2, right: x + width / 2,
        top: y - height / 2, bottom: y + height / 2 };
}

// Sample each visible segment in screen coordinates, not image percentages.
function sampleVisibleRoute(canvas) {
    const points = visibleRoutePoints.map(p => ({
        x: canvas.left + p.x / MAP_WIDTH * canvas.width,
        y: canvas.top + p.y / MAP_HEIGHT * canvas.height
    }));
    const samples = [];
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3));
        for (let j = 0; j <= steps; j++) {
            samples.push({ x: a.x + (b.x - a.x) * j / steps,
                y: a.y + (b.y - a.y) * j / steps });
        }
    }
    return samples;
}

function positionMapLabels() {
    const canvas = mapMarkerLayer.getBoundingClientRect();
    const stage = mapStage.getBoundingClientRect();
    if (!canvas.width || !canvas.height || !stage.width) return;

    const route = sampleVisibleRoute(canvas);
    const occupied = [];
    const pinBoxes = [...mapMarkerLayer.querySelectorAll(".map-pin")]
        .map(pin => pin.getBoundingClientRect());
    const labels = [...mapMarkerLayer.querySelectorAll(".map-label")];
    const priority = label => label.previousElementSibling.matches(".active, .you-are-here") ? 0 : 1;
    labels.sort((a, b) => priority(a) - priority(b));


    for (const label of labels) {
        const pin = label.previousElementSibling.getBoundingClientRect();
        const px = (pin.left + pin.right) / 2;
        const py = (pin.top + pin.bottom) / 2;

        const leader = label.nextElementSibling;

        const onScreen =
            px >= stage.left &&
            px <= stage.right &&
            py >= stage.top &&
            py <= stage.bottom;

        label.style.visibility = onScreen ? "" : "hidden";
        leader.style.visibility = onScreen ? "" : "hidden";

        if (!onScreen) continue;

        const w = label.offsetWidth;
        const h = label.offsetHeight;


        const gap = Math.max(pin.width, pin.height) / 2 + 5;
        const minX = stage.left + w / 2 + 4;
        const maxX = stage.right - w / 2 - 4;
        const minY = stage.top + h / 2 + 4;
        const maxY = stage.bottom - h / 2 - 4;
        const clampX = x => Math.max(minX, Math.min(maxX, x));
        const clampY = y => Math.max(minY, Math.min(maxY, y));
        const candidates = [];

        // Start near the pin. Expand outward only when necessary.
        for (let extra = 0; extra <= 100; extra += 10) {
            const dx = w / 2 + gap + extra;
            const dy = h / 2 + gap + extra;
            candidates.push([px, py - dy], [px, py + dy],
                [px + dx, py], [px - dx, py],
                [px + dx, py - dy], [px - dx, py - dy],
                [px + dx, py + dy], [px - dx, py + dy]);
        }
        // Full-stage fallback for crowded areas.
        for (let y = minY; y <= maxY; y += 12) {
            for (let x = minX; x <= maxX; x += 12) candidates.push([x, y]);
        }

        let best = null;
        let bestScore = Infinity;
        const seen = new Set();
        for (const [cx, cy] of candidates) {
            const x = clampX(cx);
            const y = clampY(cy);
            const key = `${Math.round(x)},${Math.round(y)}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const box = labelBox(x, y, w, h);
            const touchesRoute = route.some(p => p.x >= box.left - 13 &&
                p.x <= box.right + 13 && p.y >= box.top - 13 && p.y <= box.bottom + 13);
            const collisions = occupied.filter(other => boxesOverlap(box, other, 3)).length;
            const coveredPins = pinBoxes.filter(other => boxesOverlap(box, other, 3)).length;
            // Prioritize a clear route over every other placement preference.
            const score = (touchesRoute ? 1000000 : 0) + collisions * 10000 +
                coveredPins * 1000 + Math.hypot(x - px, y - py);
            if (score < bestScore) {
                bestScore = score;
                best = { x, y, box };
            }
        }
        if (!best) continue;
        occupied.push(best.box);
        label.style.left = `${(best.x - canvas.left) / canvas.width * 100}%`;
        label.style.top = `${(best.y - canvas.top) / canvas.height * 100}%`;

        // A subtle leader keeps displaced names associated with their pins.
        const dx = best.x - px;
        const dy = best.y - py;
        leader.style.left = `${(px - canvas.left) / canvas.width * 100}%`;
        leader.style.top = `${(py - canvas.top) / canvas.height * 100}%`;
        leader.style.width = `${Math.hypot(dx, dy)}px`;
        leader.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    }
}

function scheduleMapLayout() {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(() => {
        positionMapLabels();
    });
}

/* =========================================================
   DESTINATION SELECTION AND STUDENT SERVICES INTEGRATION
   ========================================================= */

function setActiveLocation(location) {
    selectedMapLocation = location;
    modalTitle.textContent = location.label;
    document.querySelectorAll(".map-location-btn, .map-pin:not(.you-are-here)").forEach(el => {
        const active = el.dataset.id === location.id;
        el.classList.toggle("active", active);
        if (el.tagName === "BUTTON") el.setAttribute("aria-pressed", String(active));
    });
    mapSelectedTitle.textContent = location.description;
    const routeAvailable = drawRouteTo(location);
    scheduleMapLayout();
    document.getElementById("map-view").classList.toggle("route-active", routeAvailable);
    mapSelectedText.textContent = routeAvailable ? "Follow the blue route from the red YOU ARE HERE marker." : "Directions are not available for this location.";
    const resourceAvailable = location.actionType === "resource" && [...CampusResources, ...MoreResources].some(item => item.label === location.actionTarget);
    mapActionBtn.classList.toggle("hidden", !resourceAvailable);
    mapActionBtn.textContent = "Click for more Info:";
    mapActionBtn.onclick = resourceAvailable ? () => openStudentServiceFromMap(location.actionTarget) : null;
    window.analytics.logEvent("map_view", {label: location.label, title: "Pfau Hall"});
    resetModalTimer();
}
function resetMapSelection() {
    document.getElementById("map-view").classList.remove("route-active");

    selectedMapLocation = null;
    visibleRoutePoints = [];

    resetMapViewport();

    document.querySelectorAll(".map-location-btn, .map-pin:not(.you-are-here)").forEach(el => {
        el.classList.remove("active");

        if (el.tagName === "BUTTON")
            el.setAttribute("aria-pressed", "false");
    });

    mapSelectedTitle.textContent = "Select a location";
    mapSelectedText.textContent = "Choose a destination below the map.";

    mapActionBtn.classList.add("hidden");
    mapActionBtn.onclick = null;
}

function initializeInteractiveMap() {
    mapMarkerLayer.replaceChildren();
    mapLocationList.replaceChildren();
    const origin = createMapPin(hallwayNodes[MAP_ORIGIN_ID], "YOU ARE HERE", MAP_ORIGIN_ID, true);
    mapMarkerLayer.append(origin.wrapper);
    for (const location of MAP_LOCATIONS) {
        const marker = createMapPin(location, location.label, location.id);
        marker.pin.addEventListener("click", () => setActiveLocation(location));
        mapMarkerLayer.append(marker.wrapper);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "map-location-btn";
        button.dataset.id = location.id;
        button.textContent = location.label;
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => setActiveLocation(location));
        mapLocationList.append(button);
    }
    resetMapSelection();
}

function openMapFromResource(locationId) {
    const location = MAP_LOCATIONS.find(item => item.id === locationId);
    if (!location) return;
    closeModal("map_navigation");
    currentModalMode = "map";
    currentMap = 0;
    modalContent.innerHTML = "";
    mapControls.classList.remove("hidden");
    generalModalControls.classList.add("hidden");
    showMap();
    modalOverlay.classList.remove("hidden");
    setActiveLocation(location);
}

function addViewMapButton(locationId) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "view-map-btn";
    button.textContent = "📍 Click to view in map";
    button.addEventListener("click", () => openMapFromResource(locationId));
    modalContent.appendChild(button);
}

function openStudentServiceFromMap(resourceLabel) {
    let page = 1;
    let index = CampusResources.findIndex(item => item.label === resourceLabel);
    if (index === -1) {
        page = 2;
        index = MoreResources.findIndex(item => item.label === resourceLabel);
    }
    if (index === -1) return;
    closeModal("map_navigation");
    currentModalMode = "resources";
    currentResourcePage = page;
    currentResource = index;
    modalBox.classList.add("resource-mode");
    modalImage.classList.add("hidden");
    resourceControls.classList.remove("hidden");
    generalModalControls.classList.add("hidden");
    buildResourceJumpLinks();
    showResource();
    modalOverlay.classList.remove("hidden");
    resetModalTimer();
}
initializeInteractiveMap();

// Recalculate labels and screen-sized arrows when the map becomes visible or resizes.
let lastRouteWidth = 0;
const mapLayoutObserver = new ResizeObserver(() => {
    const width = mapOverlay.getBoundingClientRect().width;
    if (Math.abs(width - lastRouteWidth) > 0.5) {
        lastRouteWidth = width;
        renderVisibleRoute();
    }
    scheduleMapLayout();
});
mapLayoutObserver.observe(mapStage);

document.addEventListener(
    "visibilitychange", renderVisibleRoute
);

if (routeReducedMotion.addEventListener) {
    routeReducedMotion.addEventListener(
        "change", renderVisibleRoute
    );
} else if (routeReducedMotion.addListener) {
    routeReducedMotion.addListener(
        renderVisibleRoute
    );
}