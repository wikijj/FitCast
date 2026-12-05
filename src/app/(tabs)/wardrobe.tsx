import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORY_LABEL, LAYER_LABEL } from '../../domain/labels';
import type { Category, ClothingItem } from '../../domain/types';
import { S } from '../../strings';
import { useApp } from '../../ui/AppContext';
import { Chip, ItemPhoto, Loading, Notice, styles as ui } from '../../ui/components';
import { C, R, SP } from '../../ui/theme';

const FILTERS: { key: Category | null; label: string }[] = [
  { key: null, label: S.filterAll },
  { key: 'top', label: S.filterTop },
  { key: 'bottom', label: S.filterBottom },
  { key: 'outer_layer', label: S.filterOuter },
  { key: 'shoes', label: S.filterShoes },
];

export default function WardrobeScreen() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Category | null>(null);
  const [items, setItems] = useState<ClothingItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [removeError, setRemoveError] = useState(false);

  const wardrobe = app.phase === 'ready' ? app.services.wardrobe : null;

  const reload = useCallback(async () => {
    if (!wardrobe) return;
    const all = await wardrobe.list();
    setTotal(all.length);
    setItems(filter ? all.filter((i) => i.category === filter) : all);
  }, [wardrobe, filter]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  if (app.phase === 'error') {
    return (
      <View style={ui.center}>
        <Notice text={S.dbError} />
      </View>
    );
  }
  if (!wardrobe || items === null) return <Loading />;

  const confirmDelete = (item: ClothingItem) => {
    Alert.alert(S.deleteTitle, S.deleteText, [
      { text: S.cancel, style: 'cancel' },
      {
        text: S.delete,
        style: 'destructive',
        onPress: async () => {
          setRemoveError(false);
          try {
            await wardrobe.remove(item.id);
          } catch {
            setRemoveError(true);
          }
          await reload();
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1 }}>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.filters}>
          {FILTERS.map((f) => (
            <Chip key={f.label} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </ScrollView>
      </View>

      {removeError && (
        <View style={{ paddingHorizontal: SP.l, paddingBottom: SP.s }}>
          <Notice text={S.removeFailed} />
        </View>
      )}

      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        numColumns={2}
        columnWrapperStyle={{ gap: SP.m }}
        contentContainerStyle={[st.grid, { paddingBottom: 96 + insets.bottom }]}
        ListEmptyComponent={
          <View style={st.empty}>
            <Ionicons name="shirt-outline" size={48} color={C.muted} />
            <Text style={[ui.body, { textAlign: 'center' }]}>
              {total === 0 ? S.wardrobeEmpty : S.wardrobeEmptyFilter}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={st.cell}>
            <ItemPhoto uri={wardrobe.imageUri(item)} size="100%" />
            <View style={st.meta}>
              <View style={{ flex: 1 }}>
                <Text style={st.name} numberOfLines={1}>
                  {item.name ?? (item.layerType ? LAYER_LABEL[item.layerType] : CATEGORY_LABEL[item.category])}
                </Text>
                <Text style={ui.muted} numberOfLines={1}>
                  {item.layerType ? `${CATEGORY_LABEL[item.category]} · ${LAYER_LABEL[item.layerType]}` : CATEGORY_LABEL[item.category]}
                </Text>
                <Text style={ui.muted}>
                  {S.rangeOf(item.minTempC, item.maxTempC)}
                  {item.rainSuitable ? ' · ☂' : ''}
                </Text>
              </View>
              <Pressable
                onPress={() => confirmDelete(item)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={S.delete}
              >
                <Ionicons name="trash-outline" size={20} color={C.danger} />
              </Pressable>
            </View>
          </View>
        )}
      />

      <Pressable
        style={[st.fab, { bottom: SP.l + insets.bottom }]}
        onPress={() => router.push('/add-clothing')}
        accessibilityRole="button"
        accessibilityLabel={S.addClothing}
      >
        <Ionicons name="add" size={22} color="#fff" />
        <Text style={st.fabText}>{S.addClothing}</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  filters: { paddingHorizontal: SP.l, paddingVertical: SP.m, gap: SP.s },
  grid: { paddingHorizontal: SP.l, gap: SP.m, flexGrow: 1 },
  cell: { flex: 1, maxWidth: '50%', backgroundColor: C.card, borderRadius: R.l, padding: SP.s, borderWidth: 1, borderColor: C.border },
  meta: { flexDirection: 'row', alignItems: 'flex-start', gap: SP.s, paddingTop: SP.s, paddingHorizontal: SP.xs },
  name: { fontSize: 15, fontWeight: '600', color: C.text },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SP.m, paddingTop: 80, paddingHorizontal: SP.xl },
  fab: {
    position: 'absolute',
    right: SP.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SP.s,
    backgroundColor: C.accent,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 999,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
