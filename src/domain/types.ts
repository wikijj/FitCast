export type Category = 'top' | 'bottom' | 'outer_layer' | 'shoes';
export type LayerType = 'sweater' | 'jacket' | 'coat';

export const CATEGORIES: readonly Category[] = ['top', 'bottom', 'outer_layer', 'shoes'];
export const LAYER_TYPES: readonly LayerType[] = ['sweater', 'jacket', 'coat'];

export interface ClothingItem {
  id: string;
  imageFile: string;
  category: Category;
  name: string | null;
  minTempC: number;
  maxTempC: number;
  rainSuitable: boolean;
  layerType: LayerType | null;
  createdAt: number;
}

/** Validated data for a new item, without id, image and timestamp. */
export type ClothingDraft = Pick<
  ClothingItem,
  'category' | 'name' | 'minTempC' | 'maxTempC' | 'rainSuitable' | 'layerType'
>;

export interface WeatherHour {
  time: string;
  hour: number;
  temperatureC: number;
  precipitationProbability: number;
  weatherCode: number;
}

export interface Forecast {
  locationName: string;
  utcOffsetSeconds: number;
  fetchedAt: number;
  hours: WeatherHour[];
}

export interface LocationSelection {
  latitude: number;
  longitude: number;
  displayName: string;
  source: 'gps' | 'manual';
}

export interface OutfitSuggestion {
  topId: string;
  bottomId: string;
  shoesId: string;
  layerIds: string[];
  instructions: string[];
  warnings: string[];
  signature: string;
}

export type OutfitResult =
  | { kind: 'ok'; suggestion: OutfitSuggestion; index: number; total: number }
  | { kind: 'missing'; messages: string[] }
  | { kind: 'no_weather' };
