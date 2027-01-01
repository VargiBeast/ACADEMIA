// /data/football/countries.js
// Original simulated football nations, regions, cities and youth profiles.
// Clearly marked as simulated game data (not real-world historical statistics).

export const COUNTRIES = [
  {
    code: "NO", name: "Norway", region: "Nordics", continent: "Europe",
    youthRating: 78, footballCulture: 82, costIndex: 1.15,
    cities: ["Trondheim", "Oslo", "Bergen", "Stavanger", "Tromsø", "Molde", "Bodø", "Kristiansand"],
    dualNationalityPool: ["SE", "DK", "GB", "MA", "NG", "PL", "BA"],
  },
  {
    code: "SE", name: "Sweden", region: "Nordics", continent: "Europe",
    youthRating: 80, footballCulture: 83, costIndex: 1.1,
    cities: ["Stockholm", "Gothenburg", "Malmö", "Uppsala", "Linköping", "Örebro"],
    dualNationalityPool: ["NO", "DK", "FI", "BA", "IQ", "SO"],
  },
  {
    code: "DK", name: "Denmark", region: "Nordics", continent: "Europe",
    youthRating: 83, footballCulture: 85, costIndex: 1.12,
    cities: ["Copenhagen", "Aarhus", "Odense", "Aalborg", "Esbjerg", "Herning"],
    dualNationalityPool: ["NO", "SE", "DE", "TR", "MA"],
  },
  {
    code: "ES", name: "Spain", region: "Southern Europe", continent: "Europe",
    youthRating: 95, footballCulture: 96, costIndex: 1.0,
    cities: ["Barcelona", "Madrid", "Valencia", "Seville", "Bilbao", "San Sebastián", "Villarreal"],
    dualNationalityPool: ["AR", "CO", "MA", "FR", "PT", "UY"],
  },
  {
    code: "GB", name: "England", region: "Western Europe", continent: "Europe",
    youthRating: 92, footballCulture: 97, costIndex: 1.2,
    cities: ["London", "Manchester", "Liverpool", "Birmingham", "Leeds", "Newcastle", "Southampton"],
    dualNationalityPool: ["IE", "NG", "JM", "GH", "FR", "NO"],
  },
  {
    code: "DE", name: "Germany", region: "Western Europe", continent: "Europe",
    youthRating: 93, footballCulture: 95, costIndex: 1.08,
    cities: ["Munich", "Dortmund", "Berlin", "Hamburg", "Leipzig", "Stuttgart", "Frankfurt"],
    dualNationalityPool: ["TR", "PL", "AT", "HR", "GH", "NG"],
  },
  {
    code: "FR", name: "France", region: "Western Europe", continent: "Europe",
    youthRating: 96, footballCulture: 94, costIndex: 1.08,
    cities: ["Paris", "Lyon", "Marseille", "Lille", "Rennes", "Monaco", "Bordeaux"],
    dualNationalityPool: ["SN", "MA", "DZ", "CM", "CI", "PT"],
  },
  {
    code: "IT", name: "Italy", region: "Southern Europe", continent: "Europe",
    youthRating: 90, footballCulture: 96, costIndex: 1.02,
    cities: ["Milan", "Turin", "Rome", "Naples", "Florence", "Bergamo", "Bologna"],
    dualNationalityPool: ["AR", "BR", "CH", "CI", "GH", "AL"],
  },
  {
    code: "NL", name: "Netherlands", region: "Western Europe", continent: "Europe",
    youthRating: 91, footballCulture: 92, costIndex: 1.1,
    cities: ["Amsterdam", "Rotterdam", "Eindhoven", "Utrecht", "Alkmaar", "Groningen"],
    dualNationalityPool: ["MA", "SR", "CW", "GH", "BE", "DE"],
  },
  {
    code: "PT", name: "Portugal", region: "Southern Europe", continent: "Europe",
    youthRating: 91, footballCulture: 94, costIndex: 0.9,
    cities: ["Lisbon", "Porto", "Braga", "Guimarães", "Faro", "Coimbra"],
    dualNationalityPool: ["BR", "CV", "AO", "FR", "ES"],
  },
  {
    code: "HR", name: "Croatia", region: "Southeastern Europe", continent: "Europe",
    youthRating: 88, footballCulture: 91, costIndex: 0.8,
    cities: ["Zagreb", "Split", "Rijeka", "Osijek", "Zadar"],
    dualNationalityPool: ["BA", "DE", "AT", "CH", "SI"],
  },
  {
    code: "BR", name: "Brazil", region: "South America", continent: "South America",
    youthRating: 97, footballCulture: 99, costIndex: 0.65,
    cities: ["Rio de Janeiro", "São Paulo", "Belo Horizonte", "Porto Alegre", "Santos", "Salvador", "Curitiba"],
    dualNationalityPool: ["PT", "IT", "ES", "JP", "AR"],
  },
  {
    code: "AR", name: "Argentina", region: "South America", continent: "South America",
    youthRating: 96, footballCulture: 99, costIndex: 0.62,
    cities: ["Buenos Aires", "Rosario", "Córdoba", "La Plata", "Mendoza", "Tucumán"],
    dualNationalityPool: ["IT", "ES", "UY", "CL", "BR"],
  },
  {
    code: "UY", name: "Uruguay", region: "South America", continent: "South America",
    youthRating: 89, footballCulture: 96, costIndex: 0.68,
    cities: ["Montevideo", "Salto", "Paysandú", "Maldonado"],
    dualNationalityPool: ["AR", "ES", "IT", "BR"],
  },
  {
    code: "CO", name: "Colombia", region: "South America", continent: "South America",
    youthRating: 87, footballCulture: 92, costIndex: 0.6,
    cities: ["Medellín", "Bogotá", "Cali", "Barranquilla", "Cartagena"],
    dualNationalityPool: ["ES", "US", "VE", "AR"],
  },
  {
    code: "US", name: "United States", region: "North America", continent: "North America",
    youthRating: 82, footballCulture: 75, costIndex: 1.25,
    cities: ["New York", "Los Angeles", "Chicago", "Dallas", "Atlanta", "Seattle", "Miami"],
    dualNationalityPool: ["MX", "GB", "DE", "CO", "BR", "NG"],
  },
  {
    code: "MX", name: "Mexico", region: "North America", continent: "North America",
    youthRating: 84, footballCulture: 92, costIndex: 0.72,
    cities: ["Mexico City", "Guadalajara", "Monterrey", "Pachuca", "Tijuana"],
    dualNationalityPool: ["US", "ES", "AR", "CO"],
  },
  {
    code: "JP", name: "Japan", region: "East Asia", continent: "Asia",
    youthRating: 86, footballCulture: 85, costIndex: 1.05,
    cities: ["Tokyo", "Osaka", "Yokohama", "Nagoya", "Sapporo", "Fukuoka", "Kawasaki"],
    dualNationalityPool: ["BR", "US", "DE", "KR"],
  },
  {
    code: "KR", name: "South Korea", region: "East Asia", continent: "Asia",
    youthRating: 85, footballCulture: 86, costIndex: 0.98,
    cities: ["Seoul", "Busan", "Incheon", "Daegu", "Suwon", "Ulsan"],
    dualNationalityPool: ["JP", "US", "DE"],
  },
  {
    code: "MA", name: "Morocco", region: "North Africa", continent: "Africa",
    youthRating: 86, footballCulture: 91, costIndex: 0.58,
    cities: ["Casablanca", "Rabat", "Tangier", "Marrakesh", "Fez"],
    dualNationalityPool: ["FR", "NL", "ES", "BE", "NO"],
  },
  {
    code: "NG", name: "Nigeria", region: "West Africa", continent: "Africa",
    youthRating: 88, footballCulture: 93, costIndex: 0.52,
    cities: ["Lagos", "Abuja", "Port Harcourt", "Kano", "Ibadan", "Enugu"],
    dualNationalityPool: ["GB", "US", "DE", "NO", "NL"],
  },
  {
    code: "SN", name: "Senegal", region: "West Africa", continent: "Africa",
    youthRating: 87, footballCulture: 92, costIndex: 0.54,
    cities: ["Dakar", "Thiès", "Saint-Louis", "Ziguinchor", "Touba"],
    dualNationalityPool: ["FR", "ES", "IT", "GB"],
  },
  {
    code: "GH", name: "Ghana", region: "West Africa", continent: "Africa",
    youthRating: 85, footballCulture: 91, costIndex: 0.53,
    cities: ["Accra", "Kumasi", "Tamale", "Takoradi", "Cape Coast"],
    dualNationalityPool: ["GB", "NL", "DE", "US"],
  },
  {
    code: "AU", name: "Australia", region: "Oceania", continent: "Oceania",
    youthRating: 79, footballCulture: 74, costIndex: 1.12,
    cities: ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide"],
    dualNationalityPool: ["GB", "HR", "IT", "GR", "JP"],
  },
];

export const COUNTRY_MAP = Object.freeze(
  Object.fromEntries(COUNTRIES.map((c) => [c.code, c]))
);

export function getCountry(code) {
  return COUNTRY_MAP[code] || COUNTRY_MAP.NO;
}
