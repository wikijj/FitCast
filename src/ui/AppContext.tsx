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
    };

const Ctx = createContext<AppState>({ phase: 'loading' });

const weatherService = createWeatherService({ http: fetchHttp });

/** D15 – one context: DB, services, location and the in-memory forecast (D13). */
export function AppProvider({ children }: { children: ReactNode }) {
  const [services, setServices] = useState<Services | null>(null);
  const [failed, setFailed] = useState(false);
  const [location, setLoc] = useState<LocationSelection | null>(null);
  const [weather, setWeather] = useState<WeatherState>({ status: 'idle' });
  const requestId = useRef(0);

  const loadWeather = useCallback(async (loc: LocationSelection) => {
    const id = ++requestId.current;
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

  const value = useMemo<AppState>(() => {
    if (failed) return { phase: 'error' };
    if (!services) return { phase: 'loading' };
    return {
      phase: 'ready',
      services,
      location,
      weather,
      setLocation: async (loc) => {
        await services.location.save(loc);
        setLoc(loc);
        void loadWeather(loc);
      },
      reloadWeather: () => {
        if (location) void loadWeather(location);
      },
    };
  }, [failed, services, location, weather, loadWeather]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  return useContext(Ctx);
}
