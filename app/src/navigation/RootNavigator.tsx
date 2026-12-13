import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSessionStore } from '@/state/sessionStore';
import { useSettingsStore } from '@/state/settingsStore';
import { useThemeColors } from '@/theme';
import type { RootStackParamList } from './types';

import { LanguageSelectScreen } from '@/screens/auth/LanguageSelectScreen';
import { WelcomeScreen } from '@/screens/auth/WelcomeScreen';
import { HomeScreen, MyRoomsScreen } from '@/screens/home/HomeScreen';
import { FriendsScreen } from '@/screens/friends/FriendsScreen';
import { PartyGamesScreen } from '@/screens/party/parts/PartyLists';
import { CreateRoomScreen } from '@/screens/room/CreateRoomScreen';
import { JoinRoomScreen } from '@/screens/room/JoinRoomScreen';
import { RoomScreen } from '@/screens/room/RoomScreen';
import { RoomHistoryScreen } from '@/screens/room/RoomHistoryScreen';
import { CallerScreen } from '@/screens/caller/CallerScreen';
import { ProfileScreen } from '@/screens/profile/ProfileScreen';
import { EditProfileScreen } from '@/screens/profile/EditProfileScreen';
import { StoreScreen } from '@/screens/profile/StoreScreen';
import { PremiumScreen } from '@/screens/profile/PremiumScreen';
import { LooksScreen } from '@/screens/profile/LooksScreen';
import { HowToPlayScreen } from '@/screens/profile/HowToPlayScreen';
import { GameHistoryScreen } from '@/screens/profile/GameHistoryScreen';
import { PartyCreateScreen, PartyIntroScreen, PartyJoinScreen } from '@/screens/party/PartyIntroScreen';
import { PartyScreen } from '@/screens/party/PartyScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const session = useSessionStore((s) => s.session);
  const hasSelectedLanguage = useSettingsStore((s) => s.hasSelectedLanguage);
  const { colors } = useThemeColors();

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'fade', animationDuration: 220 }}
    >
      {!hasSelectedLanguage ? (
        <Stack.Screen name="LanguageSelect" component={LanguageSelectScreen} />
      ) : !session ? (
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="CreateRoom" component={CreateRoomScreen} />
          <Stack.Screen name="JoinRoom" component={JoinRoomScreen} />
          <Stack.Screen name="Room" component={RoomScreen} />
          <Stack.Screen name="MyRooms" component={MyRoomsScreen} />
          <Stack.Screen name="Friends" component={FriendsScreen} />
          <Stack.Screen name="RoomHistory" component={RoomHistoryScreen} />
          <Stack.Screen name="Caller" component={CallerScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="Store" component={StoreScreen} />
          <Stack.Screen name="Premium" component={PremiumScreen} />
          <Stack.Screen name="Looks" component={LooksScreen} />
          <Stack.Screen name="HowToPlay" component={HowToPlayScreen} />
          <Stack.Screen name="GameHistory" component={GameHistoryScreen} />
          <Stack.Screen name="PartyIntro" component={PartyIntroScreen} />
          <Stack.Screen name="PartyCreate" component={PartyCreateScreen} />
          <Stack.Screen name="PartyJoin" component={PartyJoinScreen} />
          <Stack.Screen name="PartyGames" component={PartyGamesScreen} />
          <Stack.Screen name="Party" component={PartyScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
