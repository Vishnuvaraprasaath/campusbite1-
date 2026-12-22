import type { HostelZone } from "@/types";

export interface GatePinInfo {
  code: HostelZone;
  label: string;
  shortTag: string;
  subtitle: string;
  x: number;
  y: number;
  anchor: "center" | "left";
  nearbyHighlights: string;
}

export type LandmarkCategory =
  | "Hostels & Quarters"
  | "Academic Blocks"
  | "Dining & Sports";

export interface CampusLandmark {
  id: string;
  name: string;
  category: LandmarkCategory;
  recommendedGate: HostelZone;
  walkMins: number;
  x: number;
  y: number;
  routePoints: Array<[number, number]>;
  routeNote: string;
}

export const GATE_PINS: Record<HostelZone, GatePinInfo> = {
  GATE_A: {
    code: "GATE_A",
    label: "Gate A",
    shortTag: "A",
    subtitle: "North-East Entrance",
    x: 77.5,
    y: 6.5,
    anchor: "center",
    nearbyHighlights:
      "Research Park, School of Computing, AS Block, Training Academy & Boys Hostel",
  },
  GATE_B: {
    code: "GATE_B",
    label: "Gate B",
    shortTag: "B",
    subtitle: "North-West Entrance",
    x: 3,
    y: 21.5,
    anchor: "left",
    nearbyHighlights:
      "IB Block, Indoor Sports Complex, Football Ground, Quarters Area & Agri Farming",
  },
  GATE_C: {
    code: "GATE_C",
    label: "Gate C",
    shortTag: "C",
    subtitle: "South-West Entrance",
    x: 3,
    y: 71.5,
    anchor: "left",
    nearbyHighlights:
      "Girls Hostel, Cafeteria, Learning Centre, Main Auditorium & Cricket Ground",
  },
};

export const CAMPUS_LANDMARKS: CampusLandmark[] = [
  // Hostels & Quarters
  {
    id: "girls-hostel",
    name: "Girls Hostel",
    category: "Hostels & Quarters",
    recommendedGate: "GATE_C",
    walkMins: 2,
    x: 34,
    y: 85.5,
    routePoints: [
      [34, 85.5],
      [34, 71.5],
      [5.5, 71.5],
    ],
    routeNote: "Walk north to the main road and head straight west to Gate C.",
  },
  {
    id: "boys-hostel",
    name: "Boys Hostel",
    category: "Hostels & Quarters",
    recommendedGate: "GATE_A",
    walkMins: 4,
    x: 91,
    y: 71.5,
    routePoints: [
      [91, 71.5],
      [77.5, 71.5],
      [77.5, 5.5],
    ],
    routeNote:
      "Step onto the East avenue and walk straight north past School of Computing to Gate A.",
  },
  {
    id: "quarters-area",
    name: "Quarters Area",
    category: "Hostels & Quarters",
    recommendedGate: "GATE_B",
    walkMins: 2,
    x: 31,
    y: 12,
    routePoints: [
      [31, 12],
      [31, 21.5],
      [7.5, 21.5],
    ],
    routeNote: "Step down onto the Gate B avenue and head west to Gate B.",
  },

  // Academic Blocks
  {
    id: "ib-block",
    name: "IB Block",
    category: "Academic Blocks",
    recommendedGate: "GATE_B",
    walkMins: 2,
    x: 47.5,
    y: 41,
    routePoints: [
      [47.5, 41],
      [37.5, 41],
      [37.5, 21.5],
      [7.5, 21.5],
    ],
    routeNote:
      "Exit west past Indoor Sports Complex onto the Gate B road.",
  },
  {
    id: "as-block",
    name: "AS Block (Snacks Canteen)",
    category: "Academic Blocks",
    recommendedGate: "GATE_A",
    walkMins: 3,
    x: 64.5,
    y: 41,
    routePoints: [
      [64.5, 41],
      [77.5, 41],
      [77.5, 5.5],
    ],
    routeNote:
      "Home to Shivam Canteen, Kasthuri Bakes & Smily Snacks — head east and north to Gate A.",
  },
  {
    id: "sunflower-block",
    name: "Sunflower Block (Hema Delights)",
    category: "Academic Blocks",
    recommendedGate: "GATE_A",
    walkMins: 3,
    x: 70,
    y: 30,
    routePoints: [
      [70, 30],
      [77.5, 30],
      [77.5, 5.5],
    ],
    routeNote:
      "Home to Hema Delights — walk east to the main avenue and head north to Gate A.",
  },
  {
    id: "school-of-computing",
    name: "School of Computing",
    category: "Academic Blocks",
    recommendedGate: "GATE_A",
    walkMins: 3,
    x: 87.5,
    y: 46,
    routePoints: [
      [87.5, 46],
      [77.5, 46],
      [77.5, 5.5],
    ],
    routeNote: "Walk straight north along the East avenue to Gate A.",
  },
  {
    id: "school-of-mechanical",
    name: "Mechanical Block (Shop 1)",
    category: "Academic Blocks",
    recommendedGate: "GATE_A",
    walkMins: 3,
    x: 87.5,
    y: 53,
    routePoints: [
      [87.5, 53],
      [77.5, 53],
      [77.5, 5.5],
    ],
    routeNote: "Walk straight north along the East avenue to Gate A.",
  },
  {
    id: "research-park",
    name: "Research Park / Admin Block",
    category: "Academic Blocks",
    recommendedGate: "GATE_A",
    walkMins: 2,
    x: 86.5,
    y: 27,
    routePoints: [
      [86.5, 27],
      [77.5, 27],
      [77.5, 5.5],
    ],
    routeNote: "Step onto the East avenue and head north past Main Parking to Gate A.",
  },
  {
    id: "learning-centre",
    name: "Learning Centre",
    category: "Academic Blocks",
    recommendedGate: "GATE_C",
    walkMins: 3,
    x: 57,
    y: 67.5,
    routePoints: [
      [57, 67.5],
      [57, 71.5],
      [5.5, 71.5],
    ],
    routeNote: "Exit south to the road and walk west past Staff Parking to Gate C.",
  },
  {
    id: "main-auditorium",
    name: "Main Auditorium",
    category: "Academic Blocks",
    recommendedGate: "GATE_C",
    walkMins: 3,
    x: 57,
    y: 61.5,
    routePoints: [
      [57, 61.5],
      [57, 71.5],
      [5.5, 71.5],
    ],
    routeNote: "Walk south past Learning Centre, then west to Gate C.",
  },
  {
    id: "training-academy",
    name: "Training Academy",
    category: "Academic Blocks",
    recommendedGate: "GATE_A",
    walkMins: 1,
    x: 86,
    y: 9.5,
    routePoints: [
      [86, 9.5],
      [77.5, 9.5],
      [77.5, 5.5],
    ],
    routeNote: "Right next to Gate A — just 1 minute north.",
  },

  // Dining & Sports
  {
    id: "cafeteria",
    name: "Cafeteria (Shops 1, 2 & 3)",
    category: "Dining & Sports",
    recommendedGate: "GATE_C",
    walkMins: 3,
    x: 66.5,
    y: 77,
    routePoints: [
      [66.5, 77],
      [66.5, 71.5],
      [5.5, 71.5],
    ],
    routeNote: "Walk north onto the South avenue and head west to Gate C.",
  },
  {
    id: "indoor-sports",
    name: "Indoor Sports Complex",
    category: "Dining & Sports",
    recommendedGate: "GATE_B",
    walkMins: 1,
    x: 31,
    y: 26,
    routePoints: [
      [31, 26],
      [31, 21.5],
      [7.5, 21.5],
    ],
    routeNote: "Right beside the Gate B entrance road.",
  },
  {
    id: "football-ground",
    name: "Football Ground",
    category: "Dining & Sports",
    recommendedGate: "GATE_B",
    walkMins: 2,
    x: 26,
    y: 37,
    routePoints: [
      [26, 37],
      [31, 37],
      [31, 21.5],
      [7.5, 21.5],
    ],
    routeNote: "Walk north past Indoor Sports Complex and turn west to Gate B.",
  },
  {
    id: "cricket-ground",
    name: "Cricket Ground",
    category: "Dining & Sports",
    recommendedGate: "GATE_C",
    walkMins: 2,
    x: 26,
    y: 55.5,
    routePoints: [
      [26, 55.5],
      [20, 55.5],
      [20, 71.5],
      [5.5, 71.5],
    ],
    routeNote: "Walk south past Staff Parking and turn west to Gate C.",
  },
];
