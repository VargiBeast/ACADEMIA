/** Staff roster helpers for the world view. Hiring emits events; it does not write simulation state. */

export function staffRole(member = {}) {
  const role = String(member.role || "staff").toLowerCase();
  if (role.includes("scout")) return "scout";
  if (role.includes("coach") || role.includes("mentor")) return "coach";
  return "staff";
}

export function staffNpcPlan(staff = []) {
  return staff.map((member, index) => ({
    id: member.id || `staff-${index + 1}`,
    name: member.name || "Staff",
    role: staffRole(member),
    ability: member.ability ?? 40,
    appearance: member.appearance || null,
    positionHint: member.positionHint || null,
    activity: member.activity || "",
    siteId: member.siteId || null,
  }));
}

export function hireCandidates(seed = 1) {
  const names = ["Ada Holm", "Luis Ortega", "Mina Sato", "Noah Berg", "Priya Shah", "Owen Clarke"];
  const roles = ["coach", "scout", "staff"];
  return names.map((name, i) => ({
    id: `cand-${seed}-${i + 1}`,
    name,
    role: roles[i % roles.length],
    ability: 38 + ((seed + i * 7) % 20),
    salaryWeekly: 160 + i * 15,
  }));
}

export function applyHireView(roster, candidate) {
  if (!candidate || roster.some((member) => member.id === candidate.id)) return roster;
  return [...roster, { ...candidate }];
}

export function applyFireView(roster, staffId) {
  return roster.filter((member) => member.id !== staffId);
}
