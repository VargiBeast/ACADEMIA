// /data/football/positions.js
// Positions, tactical roles, attribute weights, physical profiles, and 7v7/11v11 formations.

export const POSITIONS = {
  GK: {
    code: "GK", name: "Goalkeeper", line: "GK",
    heightMean: 187, heightStd: 5, weightMean: 80, weightStd: 6,
    roles: ["Sweeper Keeper", "Shot Stopper", "Distributor"],
    weights: {
      technical: { firstTouch: 0.7, passing: 0.8, kicking: 1.0, freeKicks: 0.3, weakFoot: 0.5 },
      mental: { positioning: 1.5, concentration: 1.4, composure: 1.3, decisions: 1.3, anticipation: 1.4, leadership: 1.1 },
      physical: { agility: 1.4, jumping: 1.4, balance: 1.1, strength: 1.0, acceleration: 0.9, naturalFitness: 1.0, injuryResistance: 1.1 },
    },
  },
  CB: {
    code: "CB", name: "Center Back", line: "DF",
    heightMean: 185, heightStd: 5, weightMean: 79, weightStd: 6,
    roles: ["Ball-Playing Defender", "Stopper", "Sweeper"],
    weights: {
      technical: { tackling: 1.5, marking: 1.5, heading: 1.4, passing: 0.9, firstTouch: 0.8 },
      mental: { positioning: 1.5, anticipation: 1.3, concentration: 1.3, composure: 1.1, aggression: 1.2, leadership: 1.1, decisions: 1.2 },
      physical: { strength: 1.4, jumping: 1.4, pace: 1.0, acceleration: 0.9, stamina: 1.0, balance: 1.0 },
    },
  },
  LB: {
    code: "LB", name: "Left Back", line: "DF",
    heightMean: 177, heightStd: 5, weightMean: 72, weightStd: 5,
    roles: ["Wing-Back", "Inverted Full-Back", "Defensive Full-Back"],
    weights: {
      technical: { tackling: 1.3, marking: 1.2, crossing: 1.3, passing: 1.1, dribbling: 1.0, firstTouch: 1.0 },
      mental: { positioning: 1.2, workRate: 1.4, decisions: 1.1, anticipation: 1.1, teamwork: 1.2 },
      physical: { pace: 1.3, acceleration: 1.3, stamina: 1.4, agility: 1.1, balance: 1.0 },
    },
  },
  RB: {
    code: "RB", name: "Right Back", line: "DF",
    heightMean: 177, heightStd: 5, weightMean: 72, weightStd: 5,
    roles: ["Wing-Back", "Inverted Full-Back", "Defensive Full-Back"],
    weights: {
      technical: { tackling: 1.3, marking: 1.2, crossing: 1.3, passing: 1.1, dribbling: 1.0, firstTouch: 1.0 },
      mental: { positioning: 1.2, workRate: 1.4, decisions: 1.1, anticipation: 1.1, teamwork: 1.2 },
      physical: { pace: 1.3, acceleration: 1.3, stamina: 1.4, agility: 1.1, balance: 1.0 },
    },
  },
  DM: {
    code: "DM", name: "Defensive Midfielder", line: "MF",
    heightMean: 180, heightStd: 5, weightMean: 75, weightStd: 5,
    roles: ["Anchor", "Deep-Lying Playmaker", "Ball-Winning Midfielder"],
    weights: {
      technical: { tackling: 1.4, marking: 1.3, passing: 1.3, firstTouch: 1.2, technique: 1.1, longShots: 0.9 },
      mental: { positioning: 1.4, decisions: 1.3, anticipation: 1.3, teamwork: 1.3, workRate: 1.3, composure: 1.2, vision: 1.1 },
      physical: { stamina: 1.3, strength: 1.2, balance: 1.1, pace: 0.9, agility: 1.0 },
    },
  },
  CM: {
    code: "CM", name: "Central Midfielder", line: "MF",
    heightMean: 178, heightStd: 5, weightMean: 73, weightStd: 5,
    roles: ["Box-to-Box", "Mezzala", "Controller", "Playmaker"],
    weights: {
      technical: { passing: 1.5, firstTouch: 1.4, technique: 1.3, dribbling: 1.1, tackling: 1.0, longShots: 1.0, weakFoot: 1.0 },
      mental: { vision: 1.4, decisions: 1.4, teamwork: 1.3, workRate: 1.3, composure: 1.2, creativity: 1.2, positioning: 1.1 },
      physical: { stamina: 1.4, balance: 1.1, agility: 1.1, acceleration: 1.0, pace: 1.0 },
    },
  },
  AM: {
    code: "AM", name: "Attacking Midfielder", line: "MF",
    heightMean: 176, heightStd: 5, weightMean: 70, weightStd: 5,
    roles: ["Number 10", "Shadow Striker", "Advanced Playmaker"],
    weights: {
      technical: { passing: 1.4, dribbling: 1.4, firstTouch: 1.4, technique: 1.4, finishing: 1.2, longShots: 1.2, freeKicks: 1.1 },
      mental: { vision: 1.5, creativity: 1.5, decisions: 1.3, composure: 1.3, anticipation: 1.2, teamwork: 1.1 },
      physical: { agility: 1.3, balance: 1.3, acceleration: 1.2, stamina: 1.1, pace: 1.1 },
    },
  },
  LW: {
    code: "LW", name: "Left Winger", line: "FW",
    heightMean: 175, heightStd: 5, weightMean: 69, weightStd: 5,
    roles: ["Inverted Winger", "Touchline Winger", "Inside Forward"],
    weights: {
      technical: { dribbling: 1.5, crossing: 1.3, finishing: 1.2, firstTouch: 1.3, technique: 1.3, passing: 1.1 },
      mental: { creativity: 1.3, decisions: 1.1, anticipation: 1.2, composure: 1.1, workRate: 1.1 },
      physical: { acceleration: 1.5, pace: 1.5, agility: 1.4, balance: 1.2, stamina: 1.2 },
    },
  },
  RW: {
    code: "RW", name: "Right Winger", line: "FW",
    heightMean: 175, heightStd: 5, weightMean: 69, weightStd: 5,
    roles: ["Inverted Winger", "Touchline Winger", "Inside Forward"],
    weights: {
      technical: { dribbling: 1.5, crossing: 1.3, finishing: 1.2, firstTouch: 1.3, technique: 1.3, passing: 1.1 },
      mental: { creativity: 1.3, decisions: 1.1, anticipation: 1.2, composure: 1.1, workRate: 1.1 },
      physical: { acceleration: 1.5, pace: 1.5, agility: 1.4, balance: 1.2, stamina: 1.2 },
    },
  },
  ST: {
    code: "ST", name: "Striker", line: "FW",
    heightMean: 182, heightStd: 6, weightMean: 77, weightStd: 6,
    roles: ["Poacher", "Complete Forward", "False Nine", "Target Forward"],
    weights: {
      technical: { finishing: 1.6, firstTouch: 1.3, dribbling: 1.2, heading: 1.2, technique: 1.2, penalties: 1.2, longShots: 1.0 },
      mental: { composure: 1.4, anticipation: 1.5, decisions: 1.2, determination: 1.2, positioning: 1.1 },
      physical: { acceleration: 1.3, pace: 1.3, strength: 1.2, jumping: 1.2, balance: 1.1, agility: 1.1 },
    },
  },
};

export const POSITION_CODES = Object.freeze(Object.keys(POSITIONS));

export const POSITION_DISTRIBUTION = [
  { code: "GK", weight: 10 },
  { code: "CB", weight: 16 },
  { code: "LB", weight: 9 },
  { code: "RB", weight: 9 },
  { code: "DM", weight: 10 },
  { code: "CM", weight: 15 },
  { code: "AM", weight: 8 },
  { code: "LW", weight: 7 },
  { code: "RW", weight: 7 },
  { code: "ST", weight: 9 },
];

export const FORMATIONS = {
  // 7-a-side youth formations
  "7v7-2-3-1": { size: 7, name: "2-3-1 Youth", slots: ["GK", "CB", "CB", "CM", "LW", "RW", "ST"] },
  "7v7-3-2-1": { size: 7, name: "3-2-1 Solid", slots: ["GK", "LB", "CB", "RB", "CM", "CM", "ST"] },
  "7v7-2-2-2": { size: 7, name: "2-2-2 Attack", slots: ["GK", "CB", "CB", "DM", "AM", "ST", "ST"] },
  "7v7-1-3-2": { size: 7, name: "1-3-2 Diamond", slots: ["GK", "CB", "LB", "CM", "RB", "LW", "ST"] },
  // 11-a-side formations
  "11v11-4-3-3": { size: 11, name: "4-3-3", slots: ["GK", "LB", "CB", "CB", "RB", "DM", "CM", "CM", "LW", "RW", "ST"] },
  "11v11-4-4-2": { size: 11, name: "4-4-2", slots: ["GK", "LB", "CB", "CB", "RB", "LW", "CM", "CM", "RW", "ST", "ST"] },
  "11v11-4-2-3-1": { size: 11, name: "4-2-3-1", slots: ["GK", "LB", "CB", "CB", "RB", "DM", "DM", "LW", "AM", "RW", "ST"] },
  "11v11-3-5-2": { size: 11, name: "3-5-2", slots: ["GK", "CB", "CB", "CB", "LB", "DM", "CM", "AM", "RB", "ST", "ST"] },
};

export const PERSONALITIES = [
  "Model Professional",
  "Driven",
  "Resolute",
  "Ambitious",
  "Fairly Loyal",
  "Spirited",
  "Balanced",
  "Light-Hearted",
  "Perfectionist",
  "Leader",
  "mercurial",
  "Temperamental",
].map((p) => (p === "mercurial" ? "Mercurial" : p));

export const PLAYING_STYLES = {
  GK: ["Sweeper Keeper", "Line Guardian", "Long Distributor"],
  DF: ["Ball-Playing Defender", "Aggressive Stopper", "Attacking Wing-Back", "Tactical Reader"],
  MF: ["Tempo Controller", "Box-to-Box Engine", "Creative Playmaker", "Midfield Destroyer"],
  FW: ["Clinical Poacher", "Direct Dribbler", "Pressing Forward", "Target Man", "False Nine"],
};
