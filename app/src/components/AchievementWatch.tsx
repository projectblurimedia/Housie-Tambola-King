import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useMe } from '@/hooks/useMe';
import { achievementsKey, useAchievements } from './AchievementList';
import { showToast } from '@/state/toastStore';

/**
 * "New badge unlocked!" (owner, 2026-12-16): when my games / prizes go up, the achievements are
 * checked again; a badge earned since last time shows a toast once. The first check on a phone
 * only remembers what is already earned (one gentle note if any), so old players are not flooded.
 */
export function AchievementWatch() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const me = useMe().data;
  const uid = me?.id;
  const q = useAchievements(!!uid);
  const games = me?.gamesPlayed ?? 0;
  const prizes = me?.prizesWon ?? 0;

  useEffect(() => {
    if (uid) qc.invalidateQueries({ queryKey: achievementsKey });
  }, [uid, games, prizes, qc]);

  useEffect(() => {
    if (!uid || !q.data) return;
    const key = `ach.seen.${uid}`;
    const earned = q.data.filter((a) => a.earned).map((a) => a.code);
    let cancelled = false;
    (async () => {
      const raw = await AsyncStorage.getItem(key).catch(() => null);
      if (cancelled) return;
      if (raw == null) {
        await AsyncStorage.setItem(key, JSON.stringify(earned)).catch(() => undefined);
        if (earned.length) showToast({ variant: 'success', title: t('achievements.haveSome', { count: earned.length }), message: t('achievements.wearHint') });
        return;
      }
      const seen = new Set<string>(JSON.parse(raw) as string[]);
      const fresh = earned.filter((c) => !seen.has(c));
      if (!fresh.length) return;
      await AsyncStorage.setItem(key, JSON.stringify(earned)).catch(() => undefined);
      for (const c of fresh) {
        showToast({ variant: 'success', title: t('achievements.unlocked'), message: `${t(`premium.badges.${c}`)} — ${t('achievements.wearHint')}` });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uid, q.data, t]);

  return null;
}
