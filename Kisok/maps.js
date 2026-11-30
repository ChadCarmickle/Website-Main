/* =========================================================
   INTERACTIVE MAP OVERLAY
   ========================================================= */

// Developer animation override
const FORCE_MAP_ANIMATION = true;

const KIOSK_ORIGIN = {
    x: hallwayNodes.reception.x,
    y: hallwayNodes.reception.y,
    label: "YOU ARE HERE"
};

const MAP_LOCATIONS = [
    {
        id: "advising",
        label: "Academic Advising",
        description: "Academic Advising Office",
        actionType: "resource",
        actionTarget: "Academic Advising"
    },
    {
        id: "financial-aid",
        label: "Financial Aid",
        description: "Financial Aid Office",
        actionType: "resource",
        actionTarget: "Financial Aid"
    },
    {
        id: "reception",
        label: "Admissions",
        description: "You are currently here.",
        actionType: null,
        actionTarget: null
    },
    {
        id: "payments",
        label: "Payments",
        description: "Campus Payments Office",
        actionType: "resource",
        actionTarget: "Bursar/Payments"
    },
    {
        id: "testing",
        label: "Testing Center",
        description: "Campus Testing Center",
        actionType: "resource",
        actionTarget: "Testing Services"
    },
    {
        id: "tutoring",
        label: "Tutoring",
        description: "Campus Tutoring Center",
        actionType: "resource",
        actionTarget: "Tutoring"
    },
    {
        id: "library",
        label: "Library",
        description: "Campus Library",
        actionType: null,
        actionTarget: null
    },
    {
        id: "student-lounge",
        label: "Student Lounge",
        description: "Student Lounge",
        actionType: null,
        actionTarget: null
    },
    {
        id: "it-department",
        label: "IT Department",
        description: "Information Technology Department",
        actionType: null,
        actionTarget: null
    }
].map(location => ({
    ...location,
    x: hallwayNodes[location.id].x,
    y: hallwayNodes[location.id].y
}));

let selectedMapLocation = null;

const mapMarkerLayer = document.getElementById("map-marker-layer");
const mapLocationList = document.getElementById("map-location-list");
const mapOverlay = document.getElementById("map-overlay");
const mapSelectedTitle = document.getElementById("map-selected-title");
const mapSelectedText = document.getElementById("map-selected-text");
const mapActionBtn = document.getElementById("map-action-btn");

function createMapPin(x, y, label, extraClass = "") {
    const wrapper = document.createElement("div");

    const pin = document.createElement("button");
    pin.className = `map-pin ${extraClass}`.trim();
    pin.style.left = `${x}%`;
    pin.style.top = `${y}%`;
    pin.setAttribute("aria-label", label);

    const text = document.createElement("div");
    text.className = "map-label";
    text.textContent = label;
    text.style.left = `${x}%`;
    text.style.top = `${y}%`;

    wrapper.appendChild(pin);
    wrapper.appendChild(text);

    return { wrapper, pin };
}

function drawRouteTo(location) {
    mapOverlay.innerHTML = "";

    if (location.id === "reception") {
        return;
    }

    const path = findShortestPath("reception", location.id);

    // Only display routes with configured hallway connections
    if (path.length < 2) {
        console.log("[Maps] Route not configured:", location.label);
        return;
    }

    const points = path.map(nodeId => {
        const node = hallwayNodes[nodeId];
        return `${node.x},${node.y}`;
    }).join(" ");

       mapOverlay.innerHTML = `
        <defs>
            <marker id="arrowhead"
                    markerWidth="4"
                    markerHeight="4"
                    refX="6"
                    refY="3"
                    viewBox="0 0 6 6"
                    orient="auto">
                <polygon points="0 0, 6 3, 0 6"
                         fill="#0066ff"/>
            </marker>
        </defs>

<polyline
    points="${points}"
    fill="none"
    stroke="#0066ff"
    stroke-width="0.32"
    stroke-linejoin="round"
    stroke-linecap="round"
    stroke-dasharray="1.3 0.65"
    marker-end="url(#arrowhead)"
/>

${FORCE_MAP_ANIMATION || !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? `
    <polygon
        points="-0.9,-0.6 0.9,0 -0.9,0.6"
        fill="#0066ff"
        stroke="white"
        stroke-width="0.08">

        <animateMotion
            path="M ${points.split(" ").join(" L ")}"
            dur="3s"
            repeatCount="indefinite"
            rotate="auto"
        />

    </polygon>
` : ""}
    `;
}
function setActiveLocation(location) {
    selectedMapLocation = location;

    document.querySelectorAll(".map-location-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.id === location.id);
    });

    document.querySelectorAll(".map-pin").forEach(pin => {
        if (!pin.classList.contains("you-are-here")) {
            pin.classList.remove("active");
        }
    });

    const selectedPin = document.querySelector(`.map-pin[data-id="${location.id}"]`);
    if (selectedPin) {
        selectedPin.classList.add("active");
    }

    drawRouteTo(location);

    mapSelectedTitle.textContent = location.label;
    mapSelectedText.textContent = location.description;

    if (location.actionType === "resource") {
        mapActionBtn.classList.remove("hidden");
        mapActionBtn.textContent = `Open ${location.label}`;
        mapActionBtn.onclick = () => {
            openStudentServiceFromMap(location.actionTarget);
        };
    } else {
        mapActionBtn.classList.add("hidden");
        mapActionBtn.onclick = null;
    }
}

function renderMapMarkers() {
    mapMarkerLayer.innerHTML = "";

    // You are here marker
    const originMarker = createMapPin(
        KIOSK_ORIGIN.x,
        KIOSK_ORIGIN.y,
        KIOSK_ORIGIN.label,
        "you-are-here"
    );
    mapMarkerLayer.appendChild(originMarker.wrapper);

    // Destination markers
    MAP_LOCATIONS.forEach(location => {
        const marker = createMapPin(location.x, location.y, location.label);
        marker.pin.dataset.id = location.id;
        marker.pin.addEventListener("click", () => setActiveLocation(location));
        mapMarkerLayer.appendChild(marker.wrapper);
    });
}

function renderMapLocationButtons() {
    mapLocationList.innerHTML = "";

    MAP_LOCATIONS.forEach(location => {
        const btn = document.createElement("button");
        btn.className = "map-location-btn";
        btn.textContent = location.label;
        btn.dataset.id = location.id;

        btn.addEventListener("click", () => {
            setActiveLocation(location);
        });

        mapLocationList.appendChild(btn);
    });
}

function initializeInteractiveMap() {
    renderMapMarkers();
    renderMapLocationButtons();
}


/* =========================================================
   OPEN MAP FROM STUDENT SERVICES
   ========================================================= */

function openMapFromResource(locationId) {

    const location = MAP_LOCATIONS.find(
        item => item.id === locationId
    );

    if (!location) return;

    // Close the current Student Services popup
    closeModal("map_navigation");

    // Open the interactive Pfau Hall map
    currentModalMode = "map";
    currentMap = 0;

    modalContent.innerHTML = "";

    mapControls.classList.remove("hidden");
    generalModalControls.classList.add("hidden");

    showMap();

    // Automatically select the destination
    setActiveLocation(location);

    modalOverlay.classList.remove("hidden");

    resetModalTimer();
}


/* Create a button linking a page to the map */

function addViewMapButton(locationId) {

    const button = document.createElement("button");

    button.type = "button";
    button.className = "view-map-btn";
    button.textContent = "📍 Click to view in map";

    button.addEventListener("click", () => {
        openMapFromResource(locationId);
    });

    modalContent.appendChild(button);
}


// Open a student service resource from the map overlay
function openStudentServiceFromMap(resourceLabel) {

    const matchesResource = resource =>
        resource.label === resourceLabel;

    let pageToUse = 1;
    let resourceIndex = CampusResources.findIndex(matchesResource);

    if (resourceIndex === -1) {
        resourceIndex = MoreResources.findIndex(matchesResource);
        pageToUse = 2;
    }

    if (resourceIndex === -1) {
        console.warn("Resource not found:", resourceLabel);
        return;
    }

    closeModal();

    currentModalMode = "resources";
    currentResourcePage = pageToUse;
    currentResource = resourceIndex;

    modalBox.classList.add("resource-mode");
    modalImage.classList.add("hidden");

    resourceControls.classList.remove("hidden");
    generalModalControls.classList.add("hidden");

    buildResourceJumpLinks();
    showResource();

    modalOverlay.classList.remove("hidden");
    resetModalTimer();
}
/* =========================================================
   DEVELOPER HALLWAY CALIBRATION MODE
   ========================================================= */

const MAP_CALIBRATION_MODE = false;

const campusMapImage =
    document.getElementById("campus-map-image");

const calibrationPoints = {};

let pointNumber = 21;

if (MAP_CALIBRATION_MODE) {

    campusMapImage.style.cursor = "crosshair";

    campusMapImage.addEventListener("click", event => {

        const rect = campusMapImage.getBoundingClientRect();

        const x = Number(
            ((event.clientX - rect.left) / rect.width * 100)
            .toFixed(2)
        );

        const y = Number(
            ((event.clientY - rect.top) / rect.height * 100)
            .toFixed(2)
        );

        const pointId = `P${pointNumber++}`;

        calibrationPoints[pointId] = { x, y };

        console.log(`${pointId}: { x: ${x}, y: ${y} },`);

        console.table(calibrationPoints);

        resetModalTimer();
    });
}

initializeInteractiveMap();