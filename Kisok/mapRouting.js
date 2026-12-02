/* Pfau Hall calibration — coordinates refer to the full original image. */
const MAP_WIDTH = 1582;
const MAP_HEIGHT = 2048;
const MAP_ORIGIN_ID = "kiosk-origin";
const hallwayNodes = {
  "reception": {
    "x": 39.36,
    "y": 56.75
  },
  "advising": {
    "x": 52.49,
    "y": 61.25
  },
  "payments": {
    "x": 57.54,
    "y": 57.34
  },
  "dual-credit": {
    "x": 65.55,
    "y": 57.23
  },
  "testing": {
    "x": 76.63,
    "y": 59.06
  },
  "tutoring": {
    "x": 74.49,
    "y": 38.35
  },
  "library": {
    "x": 74.03,
    "y": 50.03
  },
  "student-lounge": {
    "x": 41.5,
    "y": 62.24
  },
  "it-department": {
    "x": 69.53,
    "y": 80.77
  },
  "ivy-threads": {
    "x": 63.95,
    "y": 81.12
  },
  "food-pantry": {
    "x": 64.18,
    "y": 74.93
  },
  "kiosk-origin": {
    "x": 37.3,
    "y": 58.58
  },
  "financial-aid": {
    "x": 48.8,
    "y": 57.26
  },
  "P1": {
    "x": 33.43,
    "y": 77.01
  },
  "P2": {
    "x": 46.33,
    "y": 76.91
  },
  "P3": {
    "x": 50.43,
    "y": 76.98
  },
  "P4": {
    "x": 61.29,
    "y": 77.13
  },
  "P5": {
    "x": 61.13,
    "y": 59.0
  },
  "P6": {
    "x": 46.13,
    "y": 58.75
  },
  "P7": {
    "x": 36.91,
    "y": 58.35
  },
  "P8": {
    "x": 33.53,
    "y": 59.85
  },
  "P9": {
    "x": 35.51,
    "y": 61.64
  },
  "P10": {
    "x": 33.71,
    "y": 63.62
  },
  "P11": {
    "x": 33.44,
    "y": 67.78
  },
  "P12": {
    "x": 32.92,
    "y": 71.9
  },
  "P13": {
    "x": 27.9,
    "y": 75.21
  },
  "P14": {
    "x": 17.6,
    "y": 83.42
  },
  "P15": {
    "x": 41.91,
    "y": 58.51
  },
  "P16": {
    "x": 41.66,
    "y": 44.82
  },
  "P17": {
    "x": 38.92,
    "y": 45.69
  },
  "P18": {
    "x": 38.37,
    "y": 47.43
  },
  "P19": {
    "x": 49.22,
    "y": 44.54
  },
  "P20": {
    "x": 61.25,
    "y": 44.49
  },
  "P21": {
    "x": 61.25,
    "y": 36.63
  },
  "P22": {
    "x": 50.28,
    "y": 86.18
  },
  "P23": {
    "x": 61.37,
    "y": 85.99
  },
  "P24": {
    "x": 33.59,
    "y": 85.87
  },
  "P25": {
    "x": 73.64,
    "y": 59.01
  },
  "P26": {
    "x": 73.79,
    "y": 51.69
  },
  "P27": {
    "x": 76.29,
    "y": 49.74
  },
  "P28": {
    "x": 76.35,
    "y": 41.57
  },
  "P29": {
    "x": 74.65,
    "y": 39.01
  },
  "P30": {
    "x": 69.47,
    "y": 76.93
  },
  "P31": {
    "x": 69.59,
    "y": 81.21
  },
  "P32": {
    "x": 39.84,
    "y": 60.46
  },
  "P33": {
    "x": 41.6,
    "y": 61.83
  },
  "P34": {
    "x": 39.8,
    "y": 59.22
  },
  "P35": {
    "x": 41.57,
    "y": 60.63
  },
  "P36": {
    "x": 57.8,
    "y": 58.86
  },
  "P37": {
    "x": 57.99,
    "y": 57.17
  },
  "P38": {
    "x": 67.34,
    "y": 54.25
  },
  "P39": {
    "x": 67.55,
    "y": 44.61
  },
  "P40": {
    "x": 61.28,
    "y": 54.07
  },
  "P41": {
    "x": 62.22,
    "y": 82.86
  },
  "P42": {
    "x": 61.28,
    "y": 83.02
  },
  "P43": {
    "x": 61.1,
    "y": 74.98
  },
  "P44": {
    "x": 65.52,
    "y": 58.94
  },
  "P45": {
    "x": 42.05,
    "y": 57.45
  },
  "P46": {
    "x": 45.51,
    "y": 57.43
  },
  "P47": {
    "x": 48.36,
    "y": 57.5
  },
  "P48": {
    "x": 49.11,
    "y": 58.89
  },
  "P49": {
    "x": 49.34,
    "y": 60.42
  },
  "P50": {
    "x": 50.92,
    "y": 62.81
  },
  "P51": {
    "x": 53.62,
    "y": 64.9
  }
};
const hallwayConnections = [
    ["P12", "P13"],
    ["P13", "P14"],
    ["P12", "P1"],
    ["P1", "P2"],
    ["P2", "P3"],
    ["P2", "P6"],
    ["P12", "P11"],
    ["P11", "P10"],
    ["P10", "P9"],
    ["P9", "P7"],
    ["P7", "P6"],
    ["P15", "P16"],
    ["P16", "P17"],
    ["P17", "P18"],
    ["P16", "P19"],
    ["P19", "P20"],
    ["P20", "P5"],
    ["P5", "P6"],
    ["P5", "P4"],
    ["P3", "P4"],
    ["P1", "P24"],
    ["P3", "P22"],
    ["P4", "P23"],
    ["P5", "P25"],
    ["P25", "P26"],
    ["P26", "P27"],
    ["P27", "P28"],
    ["P28", "P29"],
    ["P20", "P21"],
    ["P4", "P30"],
    ["P30", "P31"],
    ["P33", "P35"],
    ["P35", "P32"],
    ["P32", "P34"],
    ["P34", "P7"],
    ["P34", "P15"],
    ["P6", "P36"],
    ["P36", "P37"],
    ["P20", "P39"],
    ["P38", "P39"],
    ["P38", "P40"],
    ["testing", "P25"],
    ["P41", "ivy-threads"],
    ["P41", "P42"],
    ["P42", "P4"],
    ["P42", "P23"],
    ["P8", "P7"],
    ["P43", "food-pantry"],
    ["P43", "P4"],
    ["P31", "it-department"],
    ["P44", "P5"],
    ["P44", "dual-credit"],
    ["P26", "library"],
    ["P29", "tutoring"],
    ["P15", "reception"],
    ["P7", "reception"],
    ["P15", "P45"],
    ["P45", "P46"],
    ["P46", "P47"],
    ["P46", "financial-aid"],
    ["P48", "P49"],
    ["P49", "advising"],
    ["P49", "P50"],
    ["P50", "P51"],
    ["payments", "P37"],
    ["student-lounge", "P33"],
    ["P48", "P6"],
    ["P48", "P36"],
    ["kiosk-origin", "P7"]
];

function initializeHallwayGraph() {
    for (const node of Object.values(hallwayNodes)) node.connections = [];
    for (const [from, to] of hallwayConnections) {
        if (!hallwayNodes[from] || !hallwayNodes[to] || from === to) continue;
        if (!hallwayNodes[from].connections.includes(to)) hallwayNodes[from].connections.push(to);
        if (!hallwayNodes[to].connections.includes(from)) hallwayNodes[to].connections.push(from);
    }
}

function calculateNodeDistance(a, b) {
    return Math.hypot((a.x-b.x)*MAP_WIDTH/100, (a.y-b.y)*MAP_HEIGHT/100);
}

function findShortestPath(start, destination) {
    if (!hallwayNodes[start] || !hallwayNodes[destination]) return [];
    const unvisited = new Set(Object.keys(hallwayNodes));
    const distances = Object.fromEntries([...unvisited].map(id => [id, Infinity]));
    const previous = {};
    distances[start] = 0;
    while (unvisited.size) {
        let current = null;
        for (const id of unvisited) {
            if (current === null || distances[id] < distances[current]) current = id;
        }
        if (current === null || !Number.isFinite(distances[current])) break;
        if (current === destination) {
            const path = [];
            for (let id = destination; id !== undefined; id = previous[id]) path.unshift(id);
            return path;
        }
        unvisited.delete(current);
        for (const neighbor of hallwayNodes[current].connections) {
            if (!unvisited.has(neighbor)) continue;
            const cost = distances[current] + calculateNodeDistance(hallwayNodes[current], hallwayNodes[neighbor]);
            if (cost < distances[neighbor]) {
                distances[neighbor] = cost;
                previous[neighbor] = current;
            }
        }
    }
    return [];
}
initializeHallwayGraph();
