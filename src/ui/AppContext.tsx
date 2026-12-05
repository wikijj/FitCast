import { AppState as RNAppState } from 'react-native';
import { FORECAST_MAX_AGE_MS } from '../config';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { openExpoDb } from '../db/expoDb';
import { runMigrations } from '../db/migrations';
import type { Forecast, LocationSelection } from '../domain/types';
import { createExpoImageStore } from '../platform/expoImageStore';
import { fetchHttp } from '../platform/fetchHttp';
import { newId } from '../platform/idGen';
import { systemClock } from '../platform/systemClock';
import { createLocationService, type LocationService } from '../services/locationService';
import { createWardrobeService, type WardrobeService } from '../services/wardrobeService';
import { createWeatherService, type WeatherError } from '../services/weatherService';

export type WeatherState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ok'; forecast: Forecast }
  | { status: 'error'; error: WeatherError };

interface Services {
  wardrobe: WardrobeService;
  location: LocationService;
}

type AppState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | {
      phase: 'ready';
      services: Services;
      location: LocationSelection | null;
      weather: WeatherState;
      setLocation: (loc: LocationSelection) => Promise<void>;
      reloadWeather: () => void;
      /** Changes whenever the app returns to the foreground, so screens re-trim the day window (P7). */
      tick: number;
    };

const Ctx = createContext<AppState>({ phase: 'loading' });

const weatherService = createWeatherService({ http: fetchHttp });

/** D15 – one context: DB, services, location and the in-memory forecast (D13). */
export function AppProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useState<Services | null>(null);
  const [failed, setFailed] = useState(false);
  const [location, setLoc] = useState<LocationSelection | null>(null);
  const [weather, setWeather] = useState<WeatherState>({ status: 'idle' });
  const [tick, setTick] = useState(0);
  const requestId = useRef(0);
  const locationRef = useRef<LocationSelection | null>(null);
  const lastFetchAt = useRef<number | null>(null);

  const loadWeather = useCallback(async (loc: LocationSelection) => {
    const id = ++requestId.current;
    locationRef.current = loc;
    lastFetchAt.current = systemClock.now();
    setWeather({ status: 'loading' }); // D13: the old forecast is dropped immediately
    const r = await weatherService.fetchForecast(loc, systemClock.now());
    if (id !== requestId.current) return; // a newer request won
    setWeather(r.ok ? { status: 'ok', forecast: r.forecast } : { status: 'error', error: r.error });
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const db = await openExpoDb();
        await runMigrations(db);
        const s: Services = {
          wardrobe: createWardrobeService({ db, images: createExpoImageStore(), clock: systemClock, newId }),
          location: createLocationService({ db, http: fetchHttp }),
        };
        const saved = await s.location.load();
        if (cancelled) return;
        setServices(s);
        setLoc(saved);
        if (saved) void loadWeather(saved);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadWeather]);

  // D13 – reload when returning to the foreground and the forecast is older than FORECAST_MAX_AGE_MS.
  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      setTick((t) => t + 1);
      const loc = locationRef.current;
      const last = lastFetchAt.current;
      if (loc && last !== null && systemClock.now() - last > FORECAST_MAX_AGE_MS) void loadWeather(loc);
    });
    return () => sub.remove();
  }, [loadWeather]);

  const value = useMemo<AppState>(() => {
    if (failed) return { phase: 'error' };
    if (!services) return { phase: 'loading' };
    return {
      phase: 'ready',
      services,
      location,
      weather,
      tick,
      setLocation: async (loc) => {
        await services.location.save(loc);
        setLoc(loc);
        void loadWeather(loc);
      },
      reloadWeather: () => {
        if (location) void loadWeather(location);
      },
    };
  }, [failed, services, location, weather, tick, loadWeather]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  return useContext(Ctx);
}
