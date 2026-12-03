import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { LocationSelection } from '../domain/types';
import { S } from '../strings';
import { useApp } from '../ui/AppContext';
import { Button, Card, Notice, styles as ui } from '../ui/components';
import { C, R, SP } from '../ui/theme';

export default function LocationScreen() {
  const app = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSelection[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<'gps' | 'search' | null>(null);

  if (app.phase !== 'ready') return null;

  const choose = async (loc: LocationSelection) => {
    await app.setLocation(loc);
    router.back();
  };

  const useGps = async () => {
    setMessage(null);
    setBusy('gps');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setMessage(S.gpsDenied);
        return;
      }
      const pos =
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null)) ??
        (await Location.getLastKnownPositionAsync());
      if (!pos) {
        setMessage(S.gpsFailed);
        return;
      }
      await choose({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        displayName: S.myLocation,
        source: 'gps',
      });
    } catch {
      setMessage(S.gpsFailed);
    } finally {
      setBusy(null);
    }
  };

  const search = async () => {
    setMessage(null);
    setResults([]);
    if (query.trim().length < 2) return;
    setBusy('search');
    const r = await app.services.location.searchCity(query);
    setBusy(null);
    if (!r.ok) setMessage(S.searchFailed);
    else if (r.results.length === 0) setMessage(S.cityNotFound);
    else setResults(r.results);
  };

  return (
    <ScrollView contentContainerStyle={st.content} keyboardShouldPersistTaps="handled">
      <Card style={{ gap: SP.m }}>
        <Text style={ui.body}>{S.gpsExplain}</Text>
        <Button title={S.useMyLocation} icon="navigate-outline" disabled={busy !== null} onPress={useGps} />
        {busy === 'gps' && <ActivityIndicator color={C.accent} />}
      </Card>

      <Text style={[ui.h2, { textAlign: 'center' }]}>{S.orCity}</Text>

      <View style={st.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={search}
          returnKeyType="search"
          placeholder={S.cityPlaceholder}
          placeholderTextColor={C.muted}
          style={st.input}
          autoCorrect={false}
        />
        <Button title={S.search} disabled={busy !== null || query.trim().length < 2} onPress={search} />
      </View>

      {busy === 'search' && <ActivityIndicator color={C.accent} />}
      {message && <Notice text={message} />}

      {results.map((r) => (
        <Pressable
          key={`${r.latitude},${r.longitude}`}
          style={({ pressed }) => [st.result, pressed && { backgroundColor: C.accentSoft }]}
          onPress={() => choose(r)}
          accessibilityRole="button"
        >
          <Text style={ui.body}>{r.displayName}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  content: { padding: SP.l, gap: SP.l },
  searchRow: { flexDirection: 'row', gap: SP.s, alignItems: 'center' },
  input: {
    flex: 1,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: R.s,
    paddingHorizontal: SP.m,
    paddingVertical: 12,
    fontSize: 16,
    color: C.text,
  },
  result: { padding: SP.l, backgroundColor: C.card, borderRadius: R.m, borderWidth: 1, borderColor: C.border },
});
