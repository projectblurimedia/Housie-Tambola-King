import { useSettingsStore } from '@/state/settingsStore';

/** The signed-in player is the admin (premium looks are an admin preview until the store opens). */
export const useIsAdmin = () => useSettingsStore((s) => s.lastMe?.role === 'admin');
