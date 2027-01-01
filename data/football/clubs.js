// /data/football/clubs.js
// Original fictional professional clubs and rival academies for the living football universe.
// All clubs and figures are explicitly simulated (type: "simulated") and distinct from real-world verified stats.

export const SIMULATED_CLUBS = [
  // Nordic / Regional (compatible with existing ACADEMIA v1 names + expanded world)
  { id: "club_fjord_fc", name: "Fjord FC", country: "NO", tier: 2, reputation: 58, style: "High press", budget: 2400000, isRivalAcademy: true },
  { id: "club_viking_bay", name: "Viking Bay", country: "NO", tier: 2, reputation: 62, style: "Balanced", budget: 3100000, isRivalAcademy: true },
  { id: "club_northside", name: "Northside Athletic", country: "NO", tier: 3, reputation: 48, style: "Counterattack", budget: 1100000, isRivalAcademy: true },
  { id: "club_polar_athletic", name: "Polar Athletic", country: "NO", tier: 2, reputation: 55, style: "Low block", budget: 1900000, isRivalAcademy: true },
  { id: "club_harbor_town", name: "Harbor Town", country: "NO", tier: 3, reputation: 44, style: "Balanced", budget: 850000, isRivalAcademy: true },
  { id: "club_forest_united", name: "Forest United", country: "NO", tier: 3, reputation: 46, style: "High press", budget: 900000, isRivalAcademy: true },
  { id: "club_sundvik", name: "Sundvik BK", country: "NO", tier: 3, reputation: 42, style: "Low block", budget: 700000, isRivalAcademy: true },
  { id: "club_glacier_04", name: "Glacier 04", country: "NO", tier: 2, reputation: 60, style: "High press", budget: 2800000, isRivalAcademy: true },
  { id: "club_aurora_fc", name: "Aurora FC", country: "NO", tier: 1, reputation: 72, style: "Possession", budget: 6500000, isRivalAcademy: true },
  { id: "club_storm_fk", name: "Storm FK", country: "NO", tier: 2, reputation: 57, style: "Counterattack", budget: 2100000, isRivalAcademy: true },
  { id: "club_midnight_sun", name: "Midnight Sun SC", country: "NO", tier: 2, reputation: 61, style: "High press", budget: 2600000, isRivalAcademy: true },
  { id: "club_bergstrand", name: "Bergstrand IF", country: "NO", tier: 3, reputation: 45, style: "Balanced", budget: 950000, isRivalAcademy: true },

  // Nordic Giants
  { id: "club_nordkapp_elite", name: "Nordkapp Crown", country: "SE", tier: 1, reputation: 75, style: "Possession", budget: 12000000, isRivalAcademy: true },
  { id: "club_oresund_city", name: "Øresund City", country: "DK", tier: 1, reputation: 77, style: "High press", budget: 15000000, isRivalAcademy: true },
  { id: "club_skagen_united", name: "Skagen Youth", country: "DK", tier: 2, reputation: 64, style: "Possession", budget: 4500000, isRivalAcademy: true },
  { id: "club_malmo_harbor", name: "Baltic Harbor FC", country: "SE", tier: 2, reputation: 66, style: "Counterattack", budget: 5200000, isRivalAcademy: false },

  // European Elite & Tier 1-2
  { id: "club_catalan_sol", name: "Sol de Catalunya", country: "ES", tier: 1, reputation: 94, style: "Possession", budget: 95000000, isRivalAcademy: true },
  { id: "club_madrid_corona", name: "Real Corona", country: "ES", tier: 1, reputation: 96, style: "Balanced", budget: 120000000, isRivalAcademy: false },
  { id: "club_valencia_mar", name: "Marítimo CF", country: "ES", tier: 1, reputation: 82, style: "Counterattack", budget: 35000000, isRivalAcademy: true },
  { id: "club_thames_royal", name: "Thames Royal", country: "GB", tier: 1, reputation: 93, style: "High press", budget: 110000000, isRivalAcademy: true },
  { id: "club_mersey_foundry", name: "Foundry Athletic", country: "GB", tier: 1, reputation: 91, style: "High press", budget: 90000000, isRivalAcademy: false },
  { id: "club_albion_north", name: "Albion North", country: "GB", tier: 1, reputation: 84, style: "Balanced", budget: 48000000, isRivalAcademy: true },
  { id: "club_bavaria_stern", name: "Stern Süd", country: "DE", tier: 1, reputation: 95, style: "High press", budget: 105000000, isRivalAcademy: true },
  { id: "club_ruhr_stahler", name: "Ruhr Stahl 09", country: "DE", tier: 1, reputation: 88, style: "Counterattack", budget: 65000000, isRivalAcademy: true },
  { id: "club_seine_lumiere", name: "Lumière Paris", country: "FR", tier: 1, reputation: 92, style: "Possession", budget: 115000000, isRivalAcademy: true },
  { id: "club_rhone_olympique", name: "Olympique Rhône", country: "FR", tier: 1, reputation: 83, style: "Balanced", budget: 38000000, isRivalAcademy: true },
  { id: "club_lombardia_nero", name: "Lombardia Calcio", country: "IT", tier: 1, reputation: 90, style: "Low block", budget: 78000000, isRivalAcademy: false },
  { id: "club_bergamo_giovani", name: "Orobica Giovani", country: "IT", tier: 1, reputation: 85, style: "High press", budget: 42000000, isRivalAcademy: true },
  { id: "club_amstel_academy", name: "Amstel 1900", country: "NL", tier: 1, reputation: 87, style: "Possession", budget: 52000000, isRivalAcademy: true },
  { id: "club_maas_rood", name: "Maas Sport", country: "NL", tier: 1, reputation: 81, style: "High press", budget: 29000000, isRivalAcademy: true },
  { id: "club_tejo_aguias", name: "Águias do Tejo", country: "PT", tier: 1, reputation: 86, style: "Possession", budget: 46000000, isRivalAcademy: true },
  { id: "club_douro_azul", name: "Douro Azul", country: "PT", tier: 1, reputation: 84, style: "Counterattack", budget: 40000000, isRivalAcademy: true },
  { id: "club_zagreb_plavi", name: "Plavi Dinamo", country: "HR", tier: 1, reputation: 79, style: "Balanced", budget: 18000000, isRivalAcademy: true },

  // South America
  { id: "club_guanabara_fc", name: "Guanabara Rubro", country: "BR", tier: 1, reputation: 88, style: "Possession", budget: 45000000, isRivalAcademy: true },
  { id: "club_paulista_estrela", name: "Estrela Paulista", country: "BR", tier: 1, reputation: 86, style: "High press", budget: 38000000, isRivalAcademy: true },
  { id: "club_plata_oro", name: "Atlético del Plata", country: "AR", tier: 1, reputation: 87, style: "High press", budget: 34000000, isRivalAcademy: true },
  { id: "club_rosario_cantera", name: "Cantera Rosario", country: "AR", tier: 2, reputation: 76, style: "Counterattack", budget: 12000000, isRivalAcademy: true },
  { id: "club_montevideo_celeste", name: "Celeste Oriental", country: "UY", tier: 1, reputation: 78, style: "Low block", budget: 14000000, isRivalAcademy: true },
  { id: "club_medellin_verde", name: "Valle Verde FC", country: "CO", tier: 1, reputation: 76, style: "Counterattack", budget: 13000000, isRivalAcademy: true },

  // North America, Asia, Africa, Oceania
  { id: "club_manhattan_met", name: "Manhattan Metro", country: "US", tier: 1, reputation: 80, style: "Balanced", budget: 36000000, isRivalAcademy: true },
  { id: "club_azteca_joven", name: "Pachuca Sol", country: "MX", tier: 1, reputation: 79, style: "High press", budget: 22000000, isRivalAcademy: true },
  { id: "club_tokyo_rising", name: "Kanto Rising", country: "JP", tier: 1, reputation: 81, style: "Possession", budget: 28000000, isRivalAcademy: true },
  { id: "club_seoul_phoenix", name: "Han River FC", country: "KR", tier: 1, reputation: 78, style: "High press", budget: 21000000, isRivalAcademy: true },
  { id: "club_atlas_lions", name: "Atlas Académie", country: "MA", tier: 1, reputation: 77, style: "Counterattack", budget: 15000000, isRivalAcademy: true },
  { id: "club_lagos_eagles", name: "Lagos Rising", country: "NG", tier: 2, reputation: 73, style: "Counterattack", budget: 9000000, isRivalAcademy: true },
  { id: "club_dakar_generation", name: "Génération Dakar", country: "SN", tier: 2, reputation: 75, style: "High press", budget: 11000000, isRivalAcademy: true },
  { id: "club_accra_stars", name: "Gold Coast Academy", country: "GH", tier: 2, reputation: 72, style: "Balanced", budget: 8000000, isRivalAcademy: true },
  { id: "club_sydney_harbour", name: "Harbour Wanderers", country: "AU", tier: 1, reputation: 74, style: "Balanced", budget: 16000000, isRivalAcademy: true },
];

export const DATA_PROVENANCE = Object.freeze({
  mode: "simulated",
  license: "Original fictional dataset created for ACADEMIA (MIT-compatible)",
  note: "All clubs, players, and future events are simulated. External open datasets (e.g., OpenFootball / Wikidata) may be plugged in by Codex with attribution preserved.",
});
