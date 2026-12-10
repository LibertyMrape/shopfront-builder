import type { Currency, Location } from "../schema";

export type Region = {
  country: string;
  timezone: string;
  currency: Currency;
  /** Rough price-level multiplier applied to template USD prices. */
  priceFactor: number;
  /** Country calling code, used for WhatsApp hints. */
  dialCode: string;
  cities: string[];
};

/**
 * Indicative exchange rates — owners can edit the rate in the admin editor.
 * They are deliberately not fetched live so the demo is deterministic and offline.
 */
export const REGIONS: Region[] = [
  {
    country: "Zimbabwe",
    timezone: "Africa/Harare",
    currency: { code: "ZWG", symbol: "ZiG", ratePerUsd: 26.8 },
    priceFactor: 1,
    dialCode: "+263",
    cities: ["Harare", "Bulawayo", "Mutare", "Gweru", "Masvingo", "Chitungwiza", "Kwekwe", "Victoria Falls"],
  },
  {
    country: "South Africa",
    timezone: "Africa/Johannesburg",
    currency: { code: "ZAR", symbol: "R", ratePerUsd: 18.2 },
    priceFactor: 1.1,
    dialCode: "+27",
    cities: ["Johannesburg", "Soweto", "Cape Town", "Durban", "Pretoria", "Gqeberha", "Polokwane"],
  },
  {
    country: "Zambia",
    timezone: "Africa/Lusaka",
    currency: { code: "ZMW", symbol: "K", ratePerUsd: 26.5 },
    priceFactor: 0.95,
    dialCode: "+260",
    cities: ["Lusaka", "Ndola", "Kitwe", "Livingstone"],
  },
  {
    country: "Kenya",
    timezone: "Africa/Nairobi",
    currency: { code: "KES", symbol: "KSh", ratePerUsd: 129 },
    priceFactor: 0.95,
    dialCode: "+254",
    cities: ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret"],
  },
  {
    country: "Nigeria",
    timezone: "Africa/Lagos",
    currency: { code: "NGN", symbol: "₦", ratePerUsd: 1550 },
    priceFactor: 0.85,
    dialCode: "+234",
    cities: ["Lagos", "Abuja", "Ibadan", "Kano", "Port Harcourt"],
  },
  {
    country: "Ghana",
    timezone: "Africa/Accra",
    currency: { code: "GHS", symbol: "GH₵", ratePerUsd: 12.4 },
    priceFactor: 0.9,
    dialCode: "+233",
    cities: ["Accra", "Kumasi", "Tamale", "Takoradi"],
  },
  {
    country: "Uganda",
    timezone: "Africa/Kampala",
    currency: { code: "UGX", symbol: "USh", ratePerUsd: 3700 },
    priceFactor: 0.85,
    dialCode: "+256",
    cities: ["Kampala", "Entebbe", "Gulu", "Mbarara"],
  },
  {
    country: "Tanzania",
    timezone: "Africa/Dar_es_Salaam",
    currency: { code: "TZS", symbol: "TSh", ratePerUsd: 2550 },
    priceFactor: 0.85,
    dialCode: "+255",
    cities: ["Dar es Salaam", "Arusha", "Dodoma", "Mwanza", "Zanzibar"],
  },
  {
    country: "Botswana",
    timezone: "Africa/Gaborone",
    currency: { code: "BWP", symbol: "P", ratePerUsd: 13.6 },
    priceFactor: 1.05,
    dialCode: "+267",
    cities: ["Gaborone", "Francistown", "Maun"],
  },
  {
    country: "Mozambique",
    timezone: "Africa/Maputo",
    currency: { code: "MZN", symbol: "MT", ratePerUsd: 64 },
    priceFactor: 0.9,
    dialCode: "+258",
    cities: ["Maputo", "Beira", "Nampula"],
  },
  {
    country: "Malawi",
    timezone: "Africa/Blantyre",
    currency: { code: "MWK", symbol: "MK", ratePerUsd: 1750 },
    priceFactor: 0.8,
    dialCode: "+265",
    cities: ["Lilongwe", "Blantyre", "Mzuzu"],
  },
];

export const DEFAULT_REGION = REGIONS[0];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Find a known city (or country) in free text. Falls back to Harare, Zimbabwe. */
export function detectRegion(text: string): { region: Region; location: Location } {
  const lower = text.toLowerCase();
  for (const region of REGIONS) {
    for (const city of region.cities) {
      if (new RegExp(`\\b${escape(city.toLowerCase())}\\b`).test(lower)) {
        return { region, location: { city, country: region.country, timezone: region.timezone } };
      }
    }
  }
  for (const region of REGIONS) {
    if (lower.includes(region.country.toLowerCase())) {
      return {
        region,
        location: { city: region.cities[0], country: region.country, timezone: region.timezone },
      };
    }
  }
  return {
    region: DEFAULT_REGION,
    location: {
      city: DEFAULT_REGION.cities[0],
      country: DEFAULT_REGION.country,
      timezone: DEFAULT_REGION.timezone,
    },
  };
}

export function regionForCountry(country: string): Region {
  return REGIONS.find((r) => r.country.toLowerCase() === country.toLowerCase()) ?? DEFAULT_REGION;
}
