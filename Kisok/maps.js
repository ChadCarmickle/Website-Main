/* Pfau Hall interactive map — user-calibrated locations. */
const ROUTE_STRAIGHTEN_TOLERANCE = 7;
const ROUTE_COLOR = "#0066ff";
const mapStage = document.querySelector(".map-stage");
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

/* Render in real image pixels so the arrows and strokes are not stretched. */

function distanceToRouteSegment(point, start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    if (!lengthSquared) return Math.hypot(point.x - start.x, point.y - start.y);
    const t = Math.max(0, Math.min(1,
        ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared
    ));
    return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
}

// Remove small calibration wiggles, but retain real corners and the final approach.
function simplifyRoutePoints(points) {
    if (points.length <= 2) return points;
    let furthest = 0;
    let maxDistance = 0;
    for (let i = 1; i < points.length - 1; i++) {
        const distance = distanceToRouteSegment(points[i], points[0], points[points.length - 1]);
        if (distance > maxDistance) {
            maxDistance = distance;
            furthest = i;
        }
    }
    if (maxDistance <= ROUTE_STRAIGHTEN_TOLERANCE) {
        return [points[0], points[points.length - 1]];
    }
    const first = simplifyRoutePoints(points.slice(0, furthest + 1));
    const second = simplifyRoutePoints(points.slice(furthest));
    return [...first.slice(0, -1), ...second];
}

function getDisplayRoute(path) {
    const points = path.map(id => ({
        x: hallwayNodes[id].x * MAP_WIDTH / 100,
        y: hallwayNodes[id].y * MAP_HEIGHT / 100
    }));
    if (points.length <= 3) return points;
    // Keep the kiosk connection and the final calibrated entrance segment intact.
    return [points[0], ...simplifyRoutePoints(points.slice(1, -1)), points[points.length - 1]];
}

/* =========================================================
   ROUTE RENDERING
   ========================================================= */

// Convert fixed screen-pixel sizes into original map units.
function renderVisibleRoute() {
    mapOverlay.replaceChildren();
    if (visibleRoutePoints.length < 2) return;

    const width = mapOverlay.getBoundingClientRect().width;
    if (!width) return;

    const scale = MAP_WIDTH / width;
    const points = visibleRoutePoints.map(p => `${p.x},${p.y}`).join(" ");
    const motionPath = `M ${points.split(" ").join(" L ")}`;
    const segments = [];
    let routeLength = 0;

    for (let i = 1; i < visibleRoutePoints.length; i++) {
        const a = visibleRoutePoints[i - 1];
        const b = visibleRoutePoints[i];
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        if (length === 0) continue;
        segments.push({ a, b, length, start: routeLength });
        routeLength += length;
    }
    if (!routeLength) return;

    // Static arrows remain visible even if animation is unsupported.
    const arrowShape = "-6,-5 7,0 -6,5 -3,0";
    const staticArrows = [];
    const arrowCount = Math.max(1, Math.floor(routeLength / (95 * scale)));

    for (let i = 0; i < arrowCount; i++) {
        const distance = routeLength * (i + 0.5) / arrowCount;
        const segment = segments.find(s => distance <= s.start + s.length);
        if (!segment) continue;
        const { a, b, length, start } = segment;
        const t = (distance - start) / length;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        staticArrows.push(`<polygon points="${arrowShape}"
            transform="translate(${x},${y}) rotate(${angle}) scale(${scale})"
            fill="${ROUTE_COLOR}" stroke="white" stroke-width="1.5"/>`);
    }

    const duration = Math.max(2, routeLength / (75 * scale));
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    mapOverlay.setAttribute("viewBox", `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`);
    mapOverlay.innerHTML = `
        <polyline points="${points}" fill="none" stroke="white"
            stroke-width="${6 * scale}" stroke-linejoin="miter" stroke-miterlimit="2"/>
        <polyline points="${points}" fill="none" stroke="${ROUTE_COLOR}"
            stroke-width="${3 * scale}" stroke-linejoin="miter" stroke-miterlimit="2"
            stroke-dasharray="${9 * scale} ${5 * scale}"/>
        ${staticArrows.join("")}
        ${animate ? `<g><polygon points="-10,-7 11,0 -10,7 -5,0"
            transform="scale(${scale})" fill="#0045d9" stroke="white" stroke-width="2"/>
            <animateMotion path="${motionPath}" dur="${duration}s"
                repeatCount="indefinite" rotate="auto"/>
        </g>` : ""}`;
}

function drawRouteTo(location) {
    const path = findShortestPath(MAP_ORIGIN_ID, location.id);
    visibleRoutePoints = path.length >= 2 ? getDisplayRoute(path) : [];
    renderVisibleRoute();
    return visibleRoutePoints.length >= 2;
}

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
        const leader = label.nextElementSibling;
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
    mapOverlay.replaceChildren();
    scheduleMapLayout();
    document.querySelectorAll(".map-location-btn, .map-pin:not(.you-are-here)").forEach(el => {
        el.classList.remove("active");
        if (el.tagName === "BUTTON") el.setAttribute("aria-pressed", "false");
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
const mapLayoutObserver = new ResizeObserver(() => {
    renderVisibleRoute();
    scheduleMapLayout();
});
mapLayoutObserver.observe(mapStage);