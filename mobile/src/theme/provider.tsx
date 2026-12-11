import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { storage } from '@/api/storage';
import { useColorScheme } from '@/hooks/use-color-scheme';
export type ThemePreference = 'system' | 'light' | 'dark';
const Context = createContext<{ preference: ThemePreference; setPreference: (value: ThemePreference) => void }>({ preference: 'system', setPreference: () => undefined });
export function AppThemeProvider({ children }: PropsWithChildren) {
  const [preference, setValue] = useState<ThemePreference>('system');
  useEffect(() => { void storage.getItem('campusmate:theme').then(value => {
    if (value === 'light' || value === 'dark' || value === 'system') setValue(value);
  }); }, []);
  const setPreference = (value: ThemePreference) => { setValue(value); void storage.setItem('campusmate:theme', value); };
  return <Context.Provider value={{ preference, setPreference }}>{children}</Context.Provider>;
}
export function useThemePreference() { return useContext(Context); }
export function useThemeMode() {
  const { preference } = useContext(Context);
  const scheme = useColorScheme();
  return preference === 'system' ? (scheme === 'dark' ? 'dark' : 'light') : preference;
}
