// Shared data types for the Stylist app.

export type Fit = "menswear" | "womenswear" | "both";

export interface Profile {
  name: string;
  shopsFor: Fit;
  sizes: { top: string; bottom: string; dress: string; shoe: string };
  fitNotes: string; // e.g. "broad shoulders, like a relaxed fit"
  budget: { min: number; max: number }; // per item, USD
  priceTiers: string[]; // "budget" | "mid-range" | "premium" | "luxury" | "secondhand"
  favoriteStores: string;
  avoidStores: string;
  colorsLove: string;
  colorsAvoid: string;
  location: string; // for weather / season
  lifestyle: string; // work, weekends, events
  styleWords: string; // how they'd describe their style
  noGos: string; // things they never wear
  styleDna?: string; // Claude-written summary of their taste
  styleDnaAt?: string;
  updatedAt?: string;
}

export const emptyProfile: Profile = {
  name: "",
  shopsFor: "both",
  sizes: { top: "", bottom: "", dress: "", shoe: "" },
  fitNotes: "",
  budget: { min: 0, max: 200 },
  priceTiers: ["mid-range"],
  favoriteStores: "",
  avoidStores: "",
  colorsLove: "",
  colorsAvoid: "",
  location: "",
  lifestyle: "",
  styleWords: "",
  noGos: "",
};

export type AnalysisStatus = "analyzing" | "ready" | "error";

export interface ItemAnalysis {
  name: string;
  category: string;
  subcategory: string;
  colors: string[];
  pattern: string;
  material: string;
  fit: string;
  formality: string;
  seasons: string[];
  styleTags: string[];
  notes: string;
}

export interface WardrobeItem {
  id: string;
  image: string; // filename in uploads
  createdAt: string;
  status: AnalysisStatus;
  error?: string;
  analysis?: ItemAnalysis;
}

export interface InspoAnalysis {
  vibe: string;
  styleTags: string[];
  keyPieces: string[];
  colors: string[];
  silhouettes: string[];
  notes: string;
}

export interface InspoItem {
  id: string;
  image: string;
  createdAt: string;
  status: AnalysisStatus;
  error?: string;
  analysis?: InspoAnalysis;
}

export interface WeekRequest {
  vibe: string; // the style they feel like this week
  occasions: string; // what's on this week
  notes: string;
  budgetMax?: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  store: string;
  url: string;
  price: number | null;
  originalPrice: number | null; // set when on sale
  currency: string;
  category: string;
  imageUrl: string | null;
  why: string;
  pairsWith: string[]; // wardrobe item ids
  trendNote: string;
}

export interface Outfit {
  title: string;
  occasion: string;
  description: string;
  ownedItemIds: string[];
  productIds: string[];
  stylingTip: string;
}

export interface WeekResult {
  theme: string;
  summary: string;
  trendNotes: string[];
  outfits: Outfit[];
  products: Product[];
}

export type FeedbackValue = "love" | "nope" | "bought";

export interface Week {
  id: string;
  createdAt: string;
  request: WeekRequest;
  status: "working" | "ready" | "error";
  progress: string[]; // human-readable log while working
  error?: string;
  result?: WeekResult;
  feedback: Record<string, FeedbackValue>; // productId -> value
}

// ---------------------------------------------------------------- radar

export interface WatchEntry {
  id: string;
  name: string; // "Kith", "Salomon XT-6", "Uniqlo U"
  kind: "store" | "item";
  notes: string; // e.g. "only in black, size 10"
  createdAt: string;
}

export type RadarType = "drop" | "restock" | "collab" | "sale" | "release" | "event";

export interface RadarItem {
  id: string;
  title: string;
  brand: string;
  type: RadarType;
  date: string | null; // YYYY-MM-DD when known
  time: string; // free text, e.g. "10am ET"; "" when unknown
  dateText: string; // as reported, e.g. "late November", "Black Friday"
  url: string;
  summary: string;
  why: string; // why it matters to this client
  price: string; // free text, "" if unknown
  watchId: string | null; // which watchlist entry this came from; null = suggested
  imageUrl: string | null;
  foundAt: string;
  updatedAt: string;
  status: "new" | "saved" | "dismissed";
}

export interface RadarScan {
  status: "idle" | "working" | "error";
  progress: string[];
  error?: string;
  lastScanAt?: string;
}

export interface DB {
  profile: Profile;
  wardrobe: WardrobeItem[];
  inspo: InspoItem[];
  weeks: Week[];
  watchlist: WatchEntry[];
  radar: RadarItem[];
  radarScan: RadarScan;
}
