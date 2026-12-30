import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Button, Row, Stepper, T } from '@/components/ui';
import type { PartyOptions, ShowItem } from '@/services/partyService';
import { usePartyStore, type CustomCategory } from '@/state/partyStore';
import { useSettingsStore } from '@/state/settingsStore';
import { useNavigation } from '@react-navigation/native';
import { fonts, heroGradient, radius, spacing, useThemeColors } from '@/theme';
import { mixHex } from '@/theme/colors';
import { FIXED_SHAPE_SCALE } from '@/utils/fontScaleCap';
import { GOLD_EDGE } from './Premium';
import { ShowCard, useShowLook } from './ShowCard';

export { showItem } from './showItems';

export type ShowChoice = { category: string; items?: ShowItem[]; title?: string };

/**
 * Show's cards (owner 2026-12-30): chosen on the Create game screen and changed by the host in the lobby.
 * Three big tiles — Colours, Symbols, Own names (Premium) — each with a little fan of real cards in my
 * theme. Own names: the host says how many players and types one name each (the seats follow the names).
 */
export function CategoryPicker({
  options,
  isHost,
  players,
  onPick,
}: {
  options: PartyOptions;
  isHost: boolean;
  /** players already in (lobby) — the names can never be fewer */
  players: number;
  onPick: (category: string, items: ShowItem[] | null, title: string | null) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useThemeColors();
  const look = useShowLook();
  const saved = usePartyStore((s) => s.categories);
  const remove = usePartyStore((s) => s.remove);
  const [editing, setEditing] = useState<CustomCategory | null>(null);
  const [deleting, setDeleting] = useState<CustomCategory | null>(null);
  const current = options.category ?? 'colors';
  // Own names are a Premium feature (the server checks too: PREMIUM_ONLY).
  const premium = useSettingsStore((s) => !!s.lastMe?.isPremium || s.lastMe?.role === 'admin' || !!s.lastMe?.premiumPreview);
  const navigation = useNavigation<any>();
  const minNames = Math.max(3, players);
  const items = current === 'custom' ? (options.items ?? []) : [];
  const tooFew = current === 'custom' && items.length < players;

  const newList = (): CustomCategory => {
    const count = Math.max(minNames, items.length || 4);
    const base = current === 'custom' ? items : [];
    return { id: String(Date.now()), title: current === 'custom' ? (options.title ?? '') : '', items: Array.from({ length: count }, (_, i) => base[i] ?? { n: '' }) };
  };
  const openOwn = () => {
    if (!premium) {
      navigation.navigate('Premium');
      return;
    }
    setEditing(newList());
  };

  const fan = (cat: string, sample?: ShowItem[]) => (
    <View style={styles.fan}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.fanCard, { transform: [{ translateX: (i - 1) * 20 }, { rotate: `${(i - 1) * 10}deg` }, { translateY: i === 1 ? -2 : 3 }], zIndex: i === 1 ? 2 : 1 }]}>
          <ShowCard n={i * 3} options={cat === 'custom' ? { category: 'custom', items: sample?.length ? sample : [{ n: 'Rama' }, { n: 'Krishna' }, { n: 'Arjuna' }, { n: 'Bheema' }, { n: 'Karna' }, { n: 'Nala' }, { n: 'Hari' }] } : { category: cat }} width={36} look={look} />
        </View>
      ))}
    </View>
  );

  const tile = (key: string, title: string, sub: string, selected: boolean, onPress: () => void, extra?: React.ReactNode) => (
    <Pressable key={key} onPress={onPress} disabled={!isHost} style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <LinearGradient colors={selected ? GOLD_EDGE : ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.06)']} style={styles.tileEdge}>
        <LinearGradient colors={[mixHex(heroGradient[2], '#FFFFFF', 0.06), heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tile}>
          {fan(key, key === 'custom' ? items : undefined)}
          <T variant="smallBold" color={selected ? '#FDE68A' : '#FFFFFF'} numberOfLines={1} style={{ marginTop: 6 }}>
            {title}
          </T>
          <T variant="tiny" color="rgba(255,255,255,0.7)" numberOfLines={1}>
            {sub}
          </T>
          {extra}
          {selected ? (
            <LinearGradient colors={['#FFF1A8', '#F5B700']} style={styles.tick}>
              <Ionicons name="checkmark" size={13} color="#3B1D00" />
            </LinearGradient>
          ) : null}
        </LinearGradient>
      </LinearGradient>
    </Pressable>
  );

  return (
    <View style={{ gap: spacing.sm }}>
      <Row gap={spacing.sm}>
        {tile('colors', t('party.cat.colors'), t('party.show.catColorsSub'), current === 'colors', () => onPick('colors', null, null))}
        {tile('symbols', t('party.cat.symbols'), t('party.show.catSymbolsSub'), current === 'symbols', () => onPick('symbols', null, null))}
        {tile(
          'custom',
          current === 'custom' && options.title ? options.title : t('party.show.catOwn'),
          current === 'custom' ? t('party.show.namesN', { count: items.length }) : t('party.show.catOwnSub'),
          current === 'custom',
          openOwn,
          <View style={styles.premiumTag}>
            <Ionicons name="diamond" size={9} color="#3B1D00" />
            <T style={styles.premiumText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
              {t('party.show.premium')}
            </T>
          </View>,
        )}
      </Row>

      {/* the names in use (host: tap to edit) */}
      {current === 'custom' ? (
        <Pressable disabled={!isHost} onPress={() => setEditing(newList())} style={[styles.namesBox, { borderColor: tooFew ? colors.error : 'rgba(253,230,138,0.45)' }]}>
          <View style={styles.namesWrap}>
            {items.map((it, i) => (
              <View key={i} style={styles.nameChip}>
                <T style={styles.nameNo} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                  {i + 1}
                </T>
                <T variant="tiny" color="#FFFFFF" numberOfLines={1}>
                  {it.e ? `${it.e} ` : ''}
                  {it.n}
                </T>
              </View>
            ))}
          </View>
          {isHost ? (
            <Row gap={6} style={{ marginTop: 8, alignSelf: 'center' }}>
              <Ionicons name="create" size={14} color="#FDE68A" />
              <T variant="tiny" color="#FDE68A" style={{ fontFamily: fonts.semibold }}>
                {t('party.show.editNames')}
              </T>
            </Row>
          ) : null}
        </Pressable>
      ) : null}
      {tooFew ? (
        <T variant="tiny" color={colors.error}>
          {t('party.needItems', { count: players })}
        </T>
      ) : null}

      {/* lists I made before (tap = use, long-press = delete) */}
      {isHost && premium && saved.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {saved.map((c) => (
            <Pressable key={c.id} onPress={() => onPick('custom', c.items, c.title)} onLongPress={() => setDeleting(c)} style={[styles.savedChip, current === 'custom' && options.title === c.title && { borderColor: '#F5B700' }]}>
              <Ionicons name="albums" size={12} color="#FDE68A" />
              <T variant="tiny" color="#FFFFFF" numberOfLines={1}>
                {c.title} · {c.items.length}
              </T>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <NamesEditor
        value={editing}
        minNames={minNames}
        onCancel={() => setEditing(null)}
        onSave={(c) => {
          usePartyStore.getState().save(c);
          onPick('custom', c.items, c.title);
          setEditing(null);
        }}
      />
      <ConfirmModal
        visible={deleting !== null}
        icon="trash"
        title={t('party.deleteCategory')}
        message={deleting?.title ?? ''}
        confirmLabel={t('common.delete')}
        onConfirm={() => {
          if (deleting) remove(deleting.id);
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </View>
  );
}

/**
 * Only an emoji may go in the emoji box: keeps the last emoji typed (with its skin tone / joiners) and drops
 * letters, digits and spaces.
 */
function lastEmoji(v: string): string {
  const isPic = (c: number) => c >= 0x1f000 || (c >= 0x2190 && c <= 0x2bff) || c === 0xa9 || c === 0xae || (c >= 0x3030 && c <= 0x303d) || c === 0x3297 || c === 0x3299;
  const isJoin = (c: number) => c === 0x200d || (c >= 0xfe00 && c <= 0xfe0f) || (c >= 0x1f3fb && c <= 0x1f3ff) || c === 0x20e3 || (c >= 0xe0020 && c <= 0xe007f);
  const clusters: string[] = [];
  let prevZwj = false;
  for (const ch of Array.from(v)) {
    const c = ch.codePointAt(0) ?? 0;
    if (isJoin(c)) {
      if (clusters.length) clusters[clusters.length - 1] += ch;
      prevZwj = c === 0x200d;
    } else if (isPic(c)) {
      if (prevZwj && clusters.length) clusters[clusters.length - 1] += ch;
      else clusters.push(ch);
      prevZwj = false;
    } else prevZwj = false;
  }
  return clusters[clusters.length - 1] ?? '';
}

/** Own names: how many players (3–10), then one name each (optional emoji), with a live card preview. */
function NamesEditor({ value, minNames, onCancel, onSave }: { value: CustomCategory | null; minNames: number; onCancel: () => void; onSave: (c: CustomCategory) => void }) {
  const { t } = useTranslation();
  const look = useShowLook();
  const [draft, setDraft] = useState<CustomCategory | null>(value);
  const [focus, setFocus] = useState(0);
  React.useEffect(() => {
    setDraft(value);
    setFocus(0);
  }, [value]);
  if (!draft) return null;
  const items = draft.items;
  const count = items.length;
  const setCount = (n: number) => setDraft({ ...draft, items: Array.from({ length: n }, (_, i) => items[i] ?? { n: '' }) });
  const setItem = (i: number, patch: Partial<ShowItem>) => setDraft({ ...draft, items: items.map((it, k) => (k === i ? { ...it, ...patch } : it)) });
  const valid = draft.title.trim().length > 0 && items.every((i) => i.n.trim()) && count >= Math.max(3, minNames) && count <= 10;
  const preview = { category: 'custom', items: items.map((i, k) => ({ e: i.e?.trim() || undefined, n: i.n.trim() || t('party.itemName', { n: k + 1 }) })) };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <LinearGradient colors={GOLD_EDGE} style={styles.sheetEdge}>
          <LinearGradient colors={[heroGradient[2], heroGradient[1], heroGradient[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sheet}>
            {/* header: icon, title and a close button in one bar; the card being typed beside the hint */}
            <Row gap={10} style={styles.head}>
              <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={styles.headIcon}>
                <Ionicons name="albums" size={17} color="#3B1D00" />
              </LinearGradient>
              <T variant="h3" color="#FFFFFF" style={{ flex: 1 }} numberOfLines={1}>
                {t('party.show.ownTitle')}
              </T>
              <Pressable onPress={onCancel} hitSlop={10} style={styles.closeBtn}>
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </Pressable>
            </Row>
            <Row gap={spacing.md} style={{ alignItems: 'center', marginTop: spacing.md }}>
              <T variant="small" color="rgba(255,255,255,0.8)" style={{ flex: 1 }}>
                {t('party.show.ownHint')}
              </T>
              <ShowCard n={Math.min(focus, count - 1)} options={preview} width={64} look={look} />
            </Row>

            <TextInput
              value={draft.title}
              onChangeText={(v) => setDraft({ ...draft, title: v.slice(0, 20) })}
              placeholder={t('party.show.listName')}
              placeholderTextColor="rgba(255,255,255,0.5)"
              style={[styles.input, { marginTop: spacing.md }]}
            />

            {/* how many players → that many names */}
            <Row style={styles.countRow}>
              <Row gap={8} style={{ flex: 1 }}>
                <Ionicons name="people" size={18} color="#FDE68A" />
                <View style={{ flex: 1 }}>
                  <T variant="smallBold" color="#FFFFFF">
                    {t('party.show.howMany')}
                  </T>
                  <T variant="tiny" color="rgba(255,255,255,0.7)" numberOfLines={1}>
                    {t('party.show.oneNameEach')}
                  </T>
                </View>
              </Row>
              <Stepper value={count} min={Math.max(3, minNames)} max={10} onChange={setCount} />
            </Row>

            <ScrollView style={{ maxHeight: 300 }} contentContainerStyle={{ gap: 8, paddingVertical: spacing.sm }} keyboardShouldPersistTaps="handled">
              {items.map((it, i) => (
                <Row key={i} gap={8} style={[styles.nameRow, focus === i && { borderColor: '#F5B700' }]}>
                  <LinearGradient colors={['#FFF1A8', '#F5B700', '#B87400']} style={styles.rowNo}>
                    <T style={styles.rowNoText} maxFontSizeMultiplier={FIXED_SHAPE_SCALE}>
                      {i + 1}
                    </T>
                  </LinearGradient>
                  <TextInput
                    value={it.e ?? ''}
                    onFocus={() => setFocus(i)}
                    onChangeText={(v) => setItem(i, { e: lastEmoji(v) })}
                    placeholder="🙂"
                    maxLength={16}
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    style={[styles.input, styles.emojiInput]}
                  />
                  <TextInput
                    value={it.n}
                    onFocus={() => setFocus(i)}
                    onChangeText={(v) => setItem(i, { n: v.slice(0, 16) })}
                    placeholder={t('party.itemName', { n: i + 1 })}
                    placeholderTextColor="rgba(255,255,255,0.45)"
                    style={[styles.input, { flex: 1 }]}
                  />
                </Row>
              ))}
            </ScrollView>
            <Button
              title={t('party.show.saveNames')}
              variant="gold"
              icon="checkmark"
              disabled={!valid}
              onPress={() => onSave({ ...draft, title: draft.title.trim(), items: items.map((i) => ({ e: i.e?.trim() || undefined, n: i.n.trim() })) })}
            />
          </LinearGradient>
        </LinearGradient>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tileEdge: { borderRadius: radius.lg + 2, padding: 1.5 },
  tile: { borderRadius: radius.lg, alignItems: 'center', paddingTop: 12, paddingBottom: 10, paddingHorizontal: 6, minHeight: 138, overflow: 'hidden' },
  fan: { width: 92, height: 60, alignItems: 'center', justifyContent: 'center' },
  fanCard: { position: 'absolute', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  tick: { position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  premiumTag: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 5, paddingHorizontal: 7, height: 16, borderRadius: 8, backgroundColor: '#F5B700' },
  premiumText: { fontFamily: fonts.bold, fontSize: 9, lineHeight: 12, color: '#3B1D00' },
  namesBox: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.sm, backgroundColor: 'rgba(0,0,0,0.25)' },
  namesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  nameChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 3, paddingRight: 9, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)', maxWidth: '48%' },
  nameNo: { width: 18, height: 18, borderRadius: 9, textAlign: 'center', backgroundColor: '#F5B700', color: '#3B1D00', fontFamily: fonts.bold, fontSize: 10, lineHeight: 18, overflow: 'hidden' },
  savedChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 28, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(255,255,255,0.06)' },
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.md, backgroundColor: 'rgba(0,0,0,0.65)' },
  sheetEdge: { borderRadius: radius.xl + 2, padding: 1.5 },
  sheet: { borderRadius: radius.xl, padding: spacing.md, overflow: 'hidden' },
  headIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  head: { alignItems: 'center', paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: 'rgba(253,230,138,0.35)' },
  closeBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  input: { height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', backgroundColor: 'rgba(0,0,0,0.28)', paddingHorizontal: spacing.md, fontFamily: fonts.regular, fontSize: 14, color: '#FFFFFF' },
  emojiInput: { width: 48, paddingHorizontal: 0, paddingVertical: 0, textAlign: 'center', textAlignVertical: 'center', fontSize: 20, includeFontPadding: false },
  countRow: { marginTop: spacing.md, padding: spacing.sm, borderRadius: radius.md, backgroundColor: 'rgba(0,0,0,0.22)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)', alignItems: 'center' },
  nameRow: { alignItems: 'center', padding: 6, borderRadius: radius.md, borderWidth: 1, borderColor: 'transparent', backgroundColor: 'rgba(255,255,255,0.05)' },
  rowNo: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  rowNoText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, color: '#3B1D00' },
});
