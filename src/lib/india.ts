/**
 * States and union territories, with a schematic tile position.
 *
 * IMPORTANT: this is a deliberately non-geographic tile cartogram, not a
 * political or boundary map. It avoids asserting any boundary at all — the
 * archive is not an authority on territorial questions, and a schematic grid
 * can be read by a screen reader and rendered on any device without shipping a
 * disputed outline. Each tile is keyboard focusable and has a table equivalent.
 */
export interface IndiaState {
  code: string;
  slug: string;
  nameEn: string;
  nameHi: string;
  isUnionTerritory: boolean;
  /** Tile position in a 12 x 9 schematic grid. */
  tile: { col: number; row: number };
}

export const indiaStates: IndiaState[] = [
  { code: "IN-JK", slug: "jammu-and-kashmir", nameEn: "Jammu & Kashmir", nameHi: "जम्मू और कश्मीर", isUnionTerritory: true, tile: { col: 3, row: 1 } },
  { code: "IN-LA", slug: "ladakh", nameEn: "Ladakh", nameHi: "लद्दाख", isUnionTerritory: true, tile: { col: 5, row: 1 } },
  { code: "IN-HP", slug: "himachal-pradesh", nameEn: "Himachal Pradesh", nameHi: "हिमाचल प्रदेश", isUnionTerritory: false, tile: { col: 3, row: 2 } },
  { code: "IN-PB", slug: "punjab", nameEn: "Punjab", nameHi: "पंजाब", isUnionTerritory: false, tile: { col: 2, row: 2 } },
  { code: "IN-UK", slug: "uttarakhand", nameEn: "Uttarakhand", nameHi: "उत्तराखंड", isUnionTerritory: false, tile: { col: 5, row: 2 } },
  { code: "IN-HR", slug: "haryana", nameEn: "Haryana", nameHi: "हरियाणा", isUnionTerritory: false, tile: { col: 2, row: 3 } },
  { code: "IN-CH", slug: "chandigarh", nameEn: "Chandigarh", nameHi: "चंडीगढ़", isUnionTerritory: true, tile: { col: 4, row: 2 } },
  { code: "IN-DL", slug: "delhi", nameEn: "Delhi", nameHi: "दिल्ली", isUnionTerritory: true, tile: { col: 4, row: 3 } },
  { code: "IN-RJ", slug: "rajasthan", nameEn: "Rajasthan", nameHi: "राजस्थान", isUnionTerritory: false, tile: { col: 1, row: 3 } },
  { code: "IN-UP", slug: "uttar-pradesh", nameEn: "Uttar Pradesh", nameHi: "उत्तर प्रदेश", isUnionTerritory: false, tile: { col: 6, row: 3 } },
  { code: "IN-SK", slug: "sikkim", nameEn: "Sikkim", nameHi: "सिक्किम", isUnionTerritory: false, tile: { col: 8, row: 2 } },
  { code: "IN-AR", slug: "arunachal-pradesh", nameEn: "Arunachal Pradesh", nameHi: "अरुणाचल प्रदेश", isUnionTerritory: false, tile: { col: 10, row: 2 } },
  { code: "IN-GJ", slug: "gujarat", nameEn: "Gujarat", nameHi: "गुजरात", isUnionTerritory: false, tile: { col: 1, row: 4 } },
  { code: "IN-MP", slug: "madhya-pradesh", nameEn: "Madhya Pradesh", nameHi: "मध्य प्रदेश", isUnionTerritory: false, tile: { col: 3, row: 4 } },
  { code: "IN-BR", slug: "bihar", nameEn: "Bihar", nameHi: "बिहार", isUnionTerritory: false, tile: { col: 7, row: 3 } },
  { code: "IN-NL", slug: "nagaland", nameEn: "Nagaland", nameHi: "नागालैंड", isUnionTerritory: false, tile: { col: 10, row: 3 } },
  { code: "IN-DN", slug: "dadra-and-nagar-haveli-and-daman-and-diu", nameEn: "Dadra & Nagar Haveli and Daman & Diu", nameHi: "दादरा और नगर हवेली तथा दमन और दीव", isUnionTerritory: true, tile: { col: 1, row: 5 } },
  { code: "IN-MH", slug: "maharashtra", nameEn: "Maharashtra", nameHi: "महाराष्ट्र", isUnionTerritory: false, tile: { col: 2, row: 5 } },
  { code: "IN-CG", slug: "chhattisgarh", nameEn: "Chhattisgarh", nameHi: "छत्तीसगढ़", isUnionTerritory: false, tile: { col: 5, row: 4 } },
  { code: "IN-JH", slug: "jharkhand", nameEn: "Jharkhand", nameHi: "झारखंड", isUnionTerritory: false, tile: { col: 7, row: 4 } },
  { code: "IN-WB", slug: "west-bengal", nameEn: "West Bengal", nameHi: "पश्चिम बंगाल", isUnionTerritory: false, tile: { col: 8, row: 4 } },
  { code: "IN-AS", slug: "assam", nameEn: "Assam", nameHi: "असम", isUnionTerritory: false, tile: { col: 9, row: 3 } },
  { code: "IN-ML", slug: "meghalaya", nameEn: "Meghalaya", nameHi: "मेघालय", isUnionTerritory: false, tile: { col: 9, row: 4 } },
  { code: "IN-MN", slug: "manipur", nameEn: "Manipur", nameHi: "मणिपुर", isUnionTerritory: false, tile: { col: 10, row: 4 } },
  { code: "IN-TR", slug: "tripura", nameEn: "Tripura", nameHi: "त्रिपुरा", isUnionTerritory: false, tile: { col: 9, row: 5 } },
  { code: "IN-MZ", slug: "mizoram", nameEn: "Mizoram", nameHi: "मिज़ोरम", isUnionTerritory: false, tile: { col: 10, row: 5 } },
  { code: "IN-GA", slug: "goa", nameEn: "Goa", nameHi: "गोवा", isUnionTerritory: false, tile: { col: 1, row: 6 } },
  { code: "IN-KA", slug: "karnataka", nameEn: "Karnataka", nameHi: "कर्नाटक", isUnionTerritory: false, tile: { col: 2, row: 6 } },
  { code: "IN-TS", slug: "telangana", nameEn: "Telangana", nameHi: "तेलंगाना", isUnionTerritory: false, tile: { col: 4, row: 5 } },
  { code: "IN-AP", slug: "andhra-pradesh", nameEn: "Andhra Pradesh", nameHi: "आंध्र प्रदेश", isUnionTerritory: false, tile: { col: 4, row: 6 } },
  { code: "IN-OD", slug: "odisha", nameEn: "Odisha", nameHi: "ओडिशा", isUnionTerritory: false, tile: { col: 6, row: 5 } },
  { code: "IN-PY", slug: "puducherry", nameEn: "Puducherry", nameHi: "पुदुचेरी", isUnionTerritory: true, tile: { col: 4, row: 7 } },
  { code: "IN-KL", slug: "kerala", nameEn: "Kerala", nameHi: "केरल", isUnionTerritory: false, tile: { col: 2, row: 7 } },
  { code: "IN-TN", slug: "tamil-nadu", nameEn: "Tamil Nadu", nameHi: "तमिलनाडु", isUnionTerritory: false, tile: { col: 3, row: 7 } },
  { code: "IN-LD", slug: "lakshadweep", nameEn: "Lakshadweep", nameHi: "लक्षद्वीप", isUnionTerritory: true, tile: { col: 1, row: 7 } },
  { code: "IN-AN", slug: "andaman-and-nicobar-islands", nameEn: "Andaman & Nicobar Islands", nameHi: "अंडमान और निकोबार द्वीपसमूह", isUnionTerritory: true, tile: { col: 7, row: 8 } },
];

export const stateByCode = new Map(indiaStates.map((s) => [s.code, s]));
export const stateBySlug = new Map(indiaStates.map((s) => [s.slug, s]));

export function stateName(code: string | null | undefined): string {
  if (!code) return "Location not specified";
  return stateByCode.get(code)?.nameEn ?? code;
}
