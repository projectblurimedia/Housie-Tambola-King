import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card, Screen } from '@/components/ui';
import { AppThemePicker } from '@/components/AppThemePicker';
import { TicketStylePicker } from '@/components/TicketStylePicker';
import { FramePicker } from '@/components/FramePicker';
import { BadgePicker } from '@/components/BadgePicker';
import { CelebrationPicker } from '@/components/CelebrationPicker';
import { PremiumCardsPicker } from '@/components/PremiumCards';
import { GameBoardsPicker } from '@/screens/party/parts/GameBoards';
import { useAfterOpen } from '@/hooks/useAfterOpen';
import type { ScreenProps } from '@/navigation/types';

export type LooksKind = 'theme' | 'ticket' | 'frame' | 'badge' | 'celebration' | 'showBack' | 'spyCard' | 'boards';

export const LOOKS_TITLE: Record<LooksKind, string> = {
  theme: 'appTheme.title',
  ticket: 'ticketStyle.title',
  frame: 'premium.frameTitle',
  badge: 'premium.badgeTitle',
  celebration: 'premium.celebrationTitle',
  showBack: 'premium.showBackTitle',
  spyCard: 'premium.spyCardTitle',
  boards: 'boards.title',
};

/**
 * Profile → one look picker on its own page (owner, 2026-12-11: Profile hung on open because every
 * picker — themes, tickets, rings, celebrations, card backs — was drawn on it at once). The picker
 * mounts only after the page has opened, and long pickers reveal their tiles a few at a time.
 */
export function LooksScreen({ route }: ScreenProps<'Looks'>) {
  const { t } = useTranslation();
  const which = route.params.which;
  const opened = useAfterOpen(350);
  return (
    <Screen scroll title={which === 'boards' && route.params.game ? t(`party.${route.params.game}.title`) : t(LOOKS_TITLE[which])}>
      <Card>
        {!opened ? (
          <View style={{ height: 220, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color="#F5B700" />
          </View>
        ) : which === 'theme' ? (
          <AppThemePicker />
        ) : which === 'ticket' ? (
          <TicketStylePicker />
        ) : which === 'frame' ? (
          <FramePicker />
        ) : which === 'badge' ? (
          <BadgePicker />
        ) : which === 'celebration' ? (
          <CelebrationPicker />
        ) : which === 'boards' ? (
          <GameBoardsPicker only={route.params.game} />
        ) : (
          <PremiumCardsPicker which={which} />
        )}
      </Card>
    </Screen>
  );
}
