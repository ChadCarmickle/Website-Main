/* =========================================================
   1. NAVIGATION POINTS
   ========================================================= */

const hallwayNodes = {

    // KIOSK STARTING LOCATION
    reception: { x: 44.73, y: 40.76 },

    // DESTINATION LOCATIONS
    advising: { x: 53.26, y: 45.00 },
    "financial-aid": { x: 48.26, y: 38.48 },
    payments: { x: 59.59, y: 38.17 },
    testing: { x: 75.92, y: 40.65 },
    tutoring: { x: 73.64, y: 10.23 },
    library: { x: 73.12, y: 29.27 },
    "student-lounge": { x: 46.13, y: 45.62 },
    "it-department": { x: 69.30, y: 70.24 },


    // MAIN HORIZONTAL HALLWAY
    P1:  { x: 46.40, y: 40.60 },
    P2:  { x: 48.19, y: 40.60 },
    P3:  { x: 50.15, y: 40.60 },
    P4:  { x: 53.57, y: 40.60 },
    P5:  { x: 56.65, y: 40.60 },
    P6:  { x: 59.45, y: 40.60 },
    P7:  { x: 62.25, y: 40.60 },
    P8:  { x: 69.20, y: 40.60 },
    P9:  { x: 72.57, y: 40.60 },


    // RIGHT VERTICAL HALLWAY
    P10: { x: 62.25, y: 47.43 },
    P11: { x: 62.25, y: 53.58 },
    P12: { x: 62.25, y: 58.42 },
    P13: { x: 62.25, y: 64.27 },
    P14: { x: 62.25, y: 67.00 },


    // BOTTOM HORIZONTAL HALLWAY
    P15: { x: 67.27, y: 67.00 },
    P16: { x: 50.15, y: 67.00 },
    P17: { x: 56.80, y: 67.00 },


    // LEFT VERTICAL HALLWAY
    P18: { x: 50.15, y: 59.73 },
    P19: { x: 50.15, y: 50.15 },
    P20: { x: 50.15, y: 40.60 },
    // UPPER HALLWAY
    P21: { x: 73.36, y: 40.60 },
    P22: { x: 73.36, y: 33.77 },
    P23: { x: 73.36, y: 14.61 },

    // ADDITIONAL BOTTOM HALLWAY
    P27: { x: 53.50, y: 67.00 },

    // ADDITIONAL HALLWAY CHECKPOINTS
};


/* =========================================================
   2. HALLWAY CONNECTIONS
   ========================================================= */

const hallwayConnections = [

    // KIOSK CONNECTION
    ["reception", "P1"],


    // MAIN HORIZONTAL HALLWAY
    ["P1", "P2"],
    ["P2", "P3"],
    ["P3", "P4"],
    ["P4", "P5"],
    ["P5", "P6"],
    ["P6", "P7"],
    ["P7", "P8"],
    ["P8", "P9"],


    // RIGHT VERTICAL HALLWAY
    ["P7", "P10"],
    ["P10", "P11"],
    ["P11", "P12"],
    ["P12", "P13"],
    ["P13", "P14"],


    // BOTTOM HORIZONTAL HALLWAY
    ["P14", "P15"],
    ["P14", "P17"],
    ["P17", "P27"],
    ["P27", "P16"],

    // LEFT VERTICAL HALLWAY
    ["P16", "P18"],
    ["P18", "P19"],
    ["P19", "P3"],


    // P20 shares the same location as P3.
    // P3 is used as the main intersection.


    // ADDITIONAL HALLWAY CONNECTIONS

    // UPPER HALLWAY
    ["P9", "P21"],  
    ["P21", "P22"],
    ["P22", "P23"],


    // DESTINATION CONNECTIONS
    ["P6", "payments"],
    ["P9", "testing"],
    ["P2", "financial-aid"],
    ["P4", "advising"],
    ["P1", "student-lounge"],
    ["P15", "it-department"],
    ["P22", "library"],
    ["P23", "tutoring"],

];


/* =========================================================
   3. GRAPH INITIALIZATION
   ========================================================= */

function initializeHallwayGraph() {

    // Initialize empty connection arrays
    Object.values(hallwayNodes).forEach(node => {
        node.connections = [];
    });

    // Generate bidirectional connections
    hallwayConnections.forEach(([from, to]) => {

        // Validate both navigation points
        if (!hallwayNodes[from] || !hallwayNodes[to]) {

            console.warn(
                "[Map Routing] Invalid connection:",
                from,
                to
            );

            return;
        }

        // Prevent self-connections
        if (from === to) return;

        // Connect first point to second point
        if (!hallwayNodes[from].connections.includes(to)) {

            hallwayNodes[from].connections.push(to);
        }

        // Connect second point to first point
        if (!hallwayNodes[to].connections.includes(from)) {

            hallwayNodes[to].connections.push(from);
        }
    });

    console.log(
        "[Map Routing] Initialized",
        Object.keys(hallwayNodes).length,
        "navigation points and",
        hallwayConnections.length,
        "configured connections."
    );
}


/* =========================================================
   4. DISTANCE CALCULATION
   ========================================================= */

const MAP_WIDTH = 1472;
const MAP_HEIGHT = 1046;

function calculateNodeDistance(nodeA, nodeB) {

    const deltaX =
        (nodeA.x - nodeB.x) * MAP_WIDTH / 100;

    const deltaY =
        (nodeA.y - nodeB.y) * MAP_HEIGHT / 100;

    return Math.hypot(deltaX, deltaY);
}


/* =========================================================
   5. DIJKSTRA'S PATHFINDING ALGORITHM
   ========================================================= */

function findShortestPath(start, destination) {

    // Validate starting point and destination
    if (!hallwayNodes[start] || !hallwayNodes[destination]) {

        return [];
    }

    // Already at the destination
    if (start === destination) {

        return [start];
    }

    const distances = {};
    const previous = {};
    const unvisited = new Set(Object.keys(hallwayNodes));

    // Initialize all navigation points
    for (const node of unvisited) {

        distances[node] = Infinity;
        previous[node] = null;
    }

    distances[start] = 0;

    while (unvisited.size > 0) {

        let current = null;

        // Find the closest unvisited navigation point
        for (const node of unvisited) {

            if (
                current === null ||
                distances[node] < distances[current]
            ) {
                current = node;
            }
        }

        // No reachable navigation points remain
        if (
            current === null ||
            distances[current] === Infinity
        ) {
            break;
        }

        // Destination reached
        if (current === destination) {
            break;
        }

        unvisited.delete(current);

        // Evaluate connected navigation points
        for (const neighbor of hallwayNodes[current].connections) {

            if (!unvisited.has(neighbor)) continue;

            const distance =
                distances[current] +
                calculateNodeDistance(
                    hallwayNodes[current],
                    hallwayNodes[neighbor]
                );

            // Update route when a shorter path is found
            if (distance < distances[neighbor]) {

                distances[neighbor] = distance;
                previous[neighbor] = current;
            }
        }
    }

    // No available route
    if (distances[destination] === Infinity) {

        return [];
    }

    // Reconstruct the shortest path
    const path = [];

    let current = destination;

    while (current !== null) {

        path.unshift(current);
        current = previous[current];
    }

    return path;
}


/* =========================================================
   6. INITIALIZATION
   ========================================================= */

initializeHallwayGraph();