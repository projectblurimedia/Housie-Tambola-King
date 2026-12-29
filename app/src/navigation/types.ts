import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  LanguageSelect: undefined;
  Welcome: undefined;
  Home: undefined;
  CreateRoom: undefined;
  /** auto: opened from a shared room link — send the join request straight away. */
  JoinRoom: { code?: string; auto?: boolean } | undefined;
  Room: { roomId: string };
  /** Every room I am in or was in (Home → My rooms → See all). A screen, so Back from a room returns here. */
  MyRooms: undefined;
  /** invite: opened from a room / party game's Invite friends → each friend gets an Invite button */
  Friends: { invite?: { kind: 'room' | 'party'; targetId: string; memberIds: string[] } } | undefined;
  /** A room this player left: standings + game-by-game, read only. */
  RoomHistory: { roomId: string; title: string; stakeMode?: 'free' | 'coins' | 'amount' };
  Caller: undefined;
  Profile: undefined;
  EditProfile: undefined;
  Store: undefined;
  Premium: undefined;
  /** Profile → one look picker (theme, ticket, ring, celebration, Show back, Spy card) on its own page. */
  /** game: open the boards picker on that one game (from its Create screen). */
  Looks: { which: import('@/screens/profile/LooksScreen').LooksKind; game?: import('@/state/settingsStore').GameBoardKind };
  HowToPlay: undefined;
  /** Profile → Games / Prizes: every game I played or prize I won, with filters. */
  GameHistory: { mode: 'games' | 'prizes' } | undefined;
  /** A party game's details: create (rounds) or join with a code. */
  PartyIntro: { kind: import('@/services/partyService').PartyKind };
  /** A party game's Create screen (all options, public / private), like Housie's Create Room. */
  PartyCreate: { kind: import('@/services/partyService').PartyKind };
  /** Join a party game: code + public games (like Housie's Join Room). */
  PartyJoin: { kind: import('@/services/partyService').PartyKind };
  /** kind (when known) themes the screen in the game's colours before it has loaded. */
  /** Every game of one party kind I played (game page → Your games → See all). */
  PartyGames: { kind: import('@/services/partyService').PartyKind };
  Party: { partyId: string; kind?: import('@/services/partyService').PartyKind };
};

export type ScreenProps<K extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, K>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
