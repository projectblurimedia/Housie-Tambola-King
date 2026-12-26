import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BRAND_GRADIENT, ConfirmModal } from './ConfirmModal';
import { supabase } from '@/lib/supabase';
import { linkedGoogleEmail, startGoogle, useGoogleAuth } from '@/services/googleAuth';
import { useSettingsStore } from '@/state/settingsStore';
import { showToast } from '@/state/toastStore';

/**
 * Mobile + PIN sign-in is gone (owner, 2026-12-26). A player still signed in with an old PIN account
 * is asked on every app start to link Google, so they can sign in again after logging out.
 */
export function GoogleLinkPrompt() {
  const { t } = useTranslation();
  const language = useSettingsStore((s) => s.language);
  const linkedTick = useGoogleAuth((s) => s.linked);
  const busy = useGoogleAuth((s) => s.busy === 'link');
  const error = useGoogleAuth((s) => s.error);
  const [needed, setNeeded] = useState(false);
  const [later, setLater] = useState(false);

  useEffect(() => {
    let live = true;
    const tm = setTimeout(async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (!data.user || data.user.is_anonymous) return;
        const email = await linkedGoogleEmail();
        if (live) setNeeded(email === null);
      } catch {
        // offline: ask next time
      }
    }, linkedTick ? 0 : 4000);
    return () => {
      live = false;
      clearTimeout(tm);
    };
  }, [linkedTick]);

  useEffect(() => {
    if (!error || !needed) return;
    showToast({ variant: 'error', title: t(`errors.${error}`, { defaultValue: t('errors.GOOGLE_SIGNIN_FAILED') }) });
    useGoogleAuth.setState({ error: null });
  }, [error, needed, t]);

  return (
    <ConfirmModal
      visible={needed && !later}
      icon="logo-google"
      gradient={BRAND_GRADIENT}
      title={t('auth.linkPromptTitle')}
      message={t('auth.linkPromptMsg')}
      confirmLabel={t('auth.linkPromptGo')}
      cancelLabel={t('common.later')}
      loading={busy}
      onConfirm={() => startGoogle('link', language)}
      onCancel={() => setLater(true)}
    />
  );
}
