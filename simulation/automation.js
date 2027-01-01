// /simulation/automation.js
// 12-department automation system with 6 customizable presets (Section 24).

import { DEPARTMENTS, AUTOMATION_MODES, AUTOMATION_PRESETS } from "../data/football/presets.js";

export function createAutomationState(presetName = "Academy Director") {
  const base = AUTOMATION_PRESETS[presetName] || AUTOMATION_PRESETS["Academy Director"];
  return { ...base };
}

export function applyAutomationPreset(state, presetName) {
  const preset = AUTOMATION_PRESETS[presetName];
  if (!preset) return { ok: false, reason: "unknown_preset" };
  state.settings.preset = presetName;
  state.settings.automation = { ...preset };
  state.settings.sandbox = presetName === "Sandbox";
  return { ok: true, preset: presetName, automation: state.settings.automation };
}

export function setDepartmentAutomation(state, department, mode) {
  if (!DEPARTMENTS.includes(department)) return { ok: false, reason: "unknown_department" };
  if (!AUTOMATION_MODES.includes(mode)) return { ok: false, reason: "unknown_mode" };
  state.settings.automation[department] = mode;
  return { ok: true, department, mode };
}
