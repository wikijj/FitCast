import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { itemLabel, LAYER_LABEL } from '../domain/labels';
import { currentHours } from '../domain/forecast';
import { generateOutfit } from '../domain/outfitEngine';
import type { ClothingItem } from '../domain/types';
import { systemClock } from '../platform/systemClock';
import { S } from '../strings';
import { useApp } from '../ui/AppContext';
import { Button, Card, ItemPhoto, Loading, Notice, styles as ui } from '../ui/components';
import { C, SP } from '../ui/theme';

export default function OutfitScreen() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ClothingItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [info, setInfo] = useState<string | null>(null);

  const wardrobe = app.phase === 'ready' ? app.services.wardrobe : null;
  useFocusEffect(
    useCallback(() => {
      if (wardrobe) void wardrobe.list().then(setItems);
    }, [wardrobe]),
  );

  const forecast = app.phase === 'ready' && app.weather.status === 'ok' ? app.weather.forecast : null;
  const tick = app.phase === 'ready' ? app.tick : 0;
  // P7 – the window is trimmed again at the time of use; `items` is reloaded on every focus.
  const result = useMemo(() => {
    void tick;
    const hours = forecast ? currentHours(forecast, systemClock.now()) : [];
    return items ? generateOutfit(items, hours, index) : null;
  }, [items, forecast, index, tick]);

  if (app.phase !== 'ready' || !wardrobe || !result) return <Loading />;

  const pad = { padding: SP.l, gap: SP.l, paddingBottom: SP.xl + insets.bottom };

  if (result.kind === 'no_weather') {
    return (
      <View style={[ui.center, { gap: SP.l }]}>
        <Notice text={S.needWeather} />
        <Button title={S.tabHome} variant="secondary" onPress={() => router.back()} />
      </View>
    );
  }

  if (result.kind === 'missing') {
    return (
      <ScrollView contentContainerStyle={pad}>
        {result.messages.map((m) => (
          <Notice key={m} text={m} />
        ))}
        <Button title={S.toWardrobe} icon="shirt-outline" onPress={() => router.navigate('/wardrobe')} />
      </ScrollView>
    );
  }

  const byId = new Map(items!.map((i) => [i.id, i]));
  const s = result.suggestion;
  const pieces: { role: string; item: ClothingItem }[] = [
    ...s.layerIds.map((id) => {
      const it = byId.get(id)!;
      return { role: it.layerType ? LAYER_LABEL[it.layerType] : S.partLayer, item: it };
    }),
    { role: S.partTop, item: byId.get(s.topId)! },
    { role: S.partBottom, item: byId.get(s.bottomId)! },
    { role: S.partShoes, item: byId.get(s.shoesId)! },
  ];

  const another = () => {
    if (result.total <= 1) {
      setInfo(S.noAlternative);
      return;
    }
    setInfo(null);
    setIndex(result.index + 1);
  };

  return (
    <ScrollView contentContainerStyle={pad}>
      <View style={st.grid}>
        {pieces.map(({ role, item }) => (
          <View key={item.id} style={st.piece}>
            <ItemPhoto uri={wardrobe.imageUri(item)} size="100%" />
            <Text style={ui.h2}>{role}</Text>
            <Text style={st.pieceName} numberOfLines={1}>
              {itemLabel(item)}
            </Text>
          </View>
        ))}
      </View>

      <Card style={{ gap: SP.s }}>
        <Text style={ui.h2}>{S.duringDay}</Text>
        {s.instructions.map((t) => (
          <Text key={t} style={ui.body}>
            • {t}
          </Text>
        ))}
      </Card>

      {s.warnings.length > 0 && (
        <View style={{ gap: SP.s }}>
          <Text style={ui.h2}>{S.warnings}</Text>
          {s.warnings.map((w) => (
            <Notice key={w} text={w} />
          ))}
        </View>
      )}

      <Button title={S.anotherOutfit} icon="shuffle" variant="secondary" onPress={another} />
      <Text style={[ui.muted, { textAlign: 'center' }]}>{S.suggestionOf(result.index + 1, result.total)}</Text>
      {info && <Notice text={info} tone="info" />}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SP.m },
  piece: { width: '47%', gap: SP.xs },
  pieceName: { fontSize: 15, fontWeight: '600', color: C.text },
});
