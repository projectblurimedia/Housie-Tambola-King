import { useSettingsStore } from '@/state/settingsStore';

/**
 * The signed-in player may use premium looks: the admin, or a player the admin gave premium
 * preview (admin site → Players). Premium looks are a preview until the store opens.
 */
export const useIsAdmin = () => useSettingsStore((s) => s.lastMe?.role === 'admin' || !!s.lastMe?.premiumPreview);

/** The real admin account only (ultra packs are the admin's alone — not premium preview accounts). */
export const useIsRealAdmin = () => useSettingsStore((s) => s.lastMe?.role === 'admin' || !!s.lastMe?.ultraAccess);
