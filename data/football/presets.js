// /data/football/presets.js
// Rarity tiers, automation departments & presets, facility stages, coaching licenses.

export const SCHEMA_VERSION = "2.1.0";

export const RARITY_TIERS = [
  { id: "common", label: "Common", minScore: 0, color: "#94a3b8", rewardCash: 500 },
  { id: "promising", label: "Promising", minScore: 78, color: "#60a5fa", rewardCash: 1500 },
  { id: "talented", label: "Talented", minScore: 98, color: "#34d399", rewardCash: 3500 },
  { id: "elite", label: "Elite", minScore: 120, color: "#a78bfa", rewardCash: 8000 },
  { id: "star", label: "Star", minScore: 140, color: "#f59e0b", rewardCash: 18000 },
  { id: "world_class", label: "World-class", minScore: 158, color: "#f97316", rewardCash: 40000 },
  { id: "generational", label: "Generational", minScore: 176, color: "#ec4899", rewardCash: 85000 },
  { id: "icon", label: "Icon", minScore: 192, careerRequired: true, color: "#eab308", rewardCash: 150000 },
  { id: "immortal", label: "Immortal", minScore: 205, careerRequired: true, color: "#ef4444", rewardCash: 300000 },
];

export const DEPARTMENTS = [
  "training",
  "recruitment",
  "scouting",
  "admissions",
  "finances",
  "transfers",
  "contracts",
  "tactics",
  "staff",
  "construction",
  "sponsorships",
  "youthDevelopment",
];

export const AUTOMATION_MODES = ["manual", "assisted", "automatic"];

export const AUTOMATION_PRESETS = {
  Casual: {
    training: "automatic", recruitment: "automatic", scouting: "automatic",
    admissions: "assisted", finances: "automatic", transfers: "assisted",
    contracts: "automatic", tactics: "assisted", staff: "automatic",
    construction: "assisted", sponsorships: "automatic", youthDevelopment: "automatic",
  },
  "Academy Director": {
    training: "assisted", recruitment: "manual", scouting: "manual",
    admissions: "manual", finances: "assisted", transfers: "manual",
    contracts: "assisted", tactics: "automatic", staff: "manual",
    construction: "manual", sponsorships: "assisted", youthDevelopment: "manual",
  },
  "Head Coach": {
    training: "manual", recruitment: "assisted", scouting: "assisted",
    admissions: "automatic", finances: "automatic", transfers: "assisted",
    contracts: "automatic", tactics: "manual", staff: "assisted",
    construction: "automatic", sponsorships: "automatic", youthDevelopment: "manual",
  },
  Owner: {
    training: "automatic", recruitment: "assisted", scouting: "assisted",
    admissions: "automatic", finances: "manual", transfers: "manual",
    contracts: "manual", tactics: "automatic", staff: "manual",
    construction: "manual", sponsorships: "manual", youthDevelopment: "assisted",
  },
  Hardcore: {
    training: "manual", recruitment: "manual", scouting: "manual",
    admissions: "manual", finances: "manual", transfers: "manual",
    contracts: "manual", tactics: "manual", staff: "manual",
    construction: "manual", sponsorships: "manual", youthDevelopment: "manual",
  },
  Sandbox: {
    training: "assisted", recruitment: "assisted", scouting: "assisted",
    admissions: "assisted", finances: "automatic", transfers: "assisted",
    contracts: "automatic", tactics: "assisted", staff: "assisted",
    construction: "assisted", sponsorships: "automatic", youthDevelopment: "assisted",
  },
};

export const COACHING_LICENSES = [
  { level: 0, name: "Grassroots", bonus: 0, cost: 0 },
  { level: 1, name: "National C", bonus: 6, cost: 4000 },
  { level: 2, name: "Continental B", bonus: 13, cost: 15000 },
  { level: 3, name: "Continental A", bonus: 22, cost: 45000 },
  { level: 4, name: "Pro License", bonus: 32, cost: 120000 },
];

export const APPLICANT_CHANNELS = [
  { id: "walk_in", label: "Walk-in application", minReputation: 0, qualityBonus: 0 },
  { id: "school_partnership", label: "School partnership", minReputation: 15, qualityBonus: 5 },
  { id: "open_trial", label: "Open trials", minReputation: 10, qualityBonus: 4 },
  { id: "regional_reputation", label: "Regional reputation", minReputation: 25, qualityBonus: 8 },
  { id: "scout", label: "Scout recommendation", minReputation: 20, qualityBonus: 12 },
  { id: "club_recommendation", label: "Club recommendation", minReputation: 35, qualityBonus: 14 },
  { id: "former_graduate", label: "Former graduate referral", minReputation: 30, qualityBonus: 16 },
  { id: "international_partnership", label: "International partnership", minReputation: 55, qualityBonus: 20 },
];

export const TRAINING_FOCUSES = {
  balanced: { label: "Balanced Development", groups: ["technical", "mental", "physical"], multiplier: 1.0 },
  technical: { label: "Technical Mastery", groups: ["technical"], multiplier: 1.35 },
  tactical: { label: "Tactical Intelligence", groups: ["mental"], multiplier: 1.35 },
  physical: { label: "Athletic Conditioning", groups: ["physical"], multiplier: 1.35 },
  finishing: { label: "Attacking & Finishing", attrs: ["finishing", "composure", "dribbling", "firstTouch", "anticipation"], multiplier: 1.45 },
  defending: { label: "Defensive Organization", attrs: ["tackling", "marking", "positioning", "heading", "concentration"], multiplier: 1.45 },
  recovery: { label: "Rest & Education Focus", groups: ["mental"], multiplier: 0.55, fatigueRecovery: 28, educationBoost: 6 },
};

export const STAFF_ROLES = {
  coach: { id: "coach", label: "Youth Coach", baseSalary: 220, hireFeeMult: 6, defaultZone: "pitch_sideline", defaultActivity: "coaching" },
  scout: { id: "scout", label: "Talent Scout", baseSalary: 190, hireFeeMult: 5, defaultZone: "reception", defaultActivity: "observing" },
  medical: { id: "medical", label: "Physio & Medical", baseSalary: 210, hireFeeMult: 6, defaultZone: "medical_tent", defaultActivity: "treating" },
  analyst: { id: "analyst", label: "Performance Analyst", baseSalary: 200, hireFeeMult: 5, defaultZone: "clubhouse", defaultActivity: "analyzing" },
  receptionist: { id: "receptionist", label: "Admissions Receptionist", baseSalary: 160, hireFeeMult: 4, defaultZone: "reception", defaultActivity: "welcoming" },
  groundskeeper: { id: "groundskeeper", label: "Groundskeeper", baseSalary: 150, hireFeeMult: 4, defaultZone: "pitch_edge", defaultActivity: "maintaining" },
};

// Maps country codes to Grok 1's exact THEMES and LOCATIONS constants (world/logic/constants.js)
export const COUNTRY_WORLD_DEFAULTS = {
  NO: { theme: "scandinavian", location: "rural-trondheim" },
  SE: { theme: "scandinavian", location: "norwegian-mountain" },
  DK: { theme: "scandinavian", location: "rural-trondheim" },
  ES: { theme: "mediterranean", location: "coastal-barcelona" },
  PT: { theme: "mediterranean", location: "coastal-barcelona" },
  IT: { theme: "historic", location: "coastal-barcelona" },
  GB: { theme: "europeanElite", location: "london" },
  DE: { theme: "europeanElite", location: "swiss-alps" },
  FR: { theme: "europeanElite", location: "london" },
  NL: { theme: "europeanElite", location: "london" },
  HR: { theme: "mediterranean", location: "coastal-barcelona" },
  BR: { theme: "brazilian", location: "rio" },
  AR: { theme: "brazilian", location: "rio" },
  UY: { theme: "brazilian", location: "rio" },
  CO: { theme: "brazilian", location: "rio" },
  US: { theme: "manhattan", location: "central-manhattan" },
  MX: { theme: "brazilian", location: "rio" },
  JP: { theme: "japanese", location: "tokyo" },
  KR: { theme: "futuristic", location: "tokyo" },
  MA: { theme: "middleEasternLuxury", location: "dubai" },
  NG: { theme: "brazilian", location: "rio" },
  SN: { theme: "brazilian", location: "rio" },
  GH: { theme: "brazilian", location: "rio" },
  AU: { theme: "mediterranean", location: "private-island" },
};
