import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ShopSettings } from '@shared/settings';
import { DEFAULT_SETTINGS } from '@shared/settings';
import { api } from '@/lib/api';
import { waLink } from '@shared/whatsapp';

interface SettingsContextValue {
  settings: ShopSettings;
  loaded: boolean;
  /** Lien WhatsApp (null tant que le numéro officiel n'est pas sélectionné dans l'admin). */
  whatsapp: (text: string) => string | null;
  whatsappConfigured: boolean;
  refresh: () => Promise<void>;
}

const Ctx = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  loaded: false,
  whatsapp: () => null,
  whatsappConfigured: false,
  refresh: async () => {},
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const load = useCallback(() => api.get<ShopSettings>('/api/settings').then(setSettings).catch(() => undefined).finally(() => setLoaded(true)), []);
  useEffect(() => {
    void load();
  }, [load]);
  const value = useMemo<SettingsContextValue>(() => {
    const number = settings.whatsapp.number;
    return {
      settings,
      loaded,
      whatsapp: (text) => waLink(number, text),
      whatsappConfigured: number.replace(/\D/g, '').length >= 8,
      refresh: load,
    };
  }, [settings, loaded, load]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
