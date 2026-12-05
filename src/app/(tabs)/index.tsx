import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { currentHours, formatDayPart, summarizeDayParts } from '../../domain/forecast';
import { weatherCodeLabel } from '../../domain/labels';
import type { WeatherHour } from '../../domain/types';
import { systemClock } from '../../platform/systemClock';
import { S } from '../../strings';
import { useApp } from '../../ui/AppContext';
import { Button, Card, Loading, Notice, styles as ui } from '../../ui/components';
import { C, R, SP } from '../../ui/theme';

export default function HomeScreen() {
  const app = useApp();
  const [focusTick, setFocusTick] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setFocusTick((t) => t + 1); // re-trim the day window when the screen regains focus (P7)
    }, []),
  );
  if (app.phase === 'loading') return <Loading />;
  if (app.phase === 'error') {
    return (
      <View style={ui.center}>
        <Notice text={S.dbError} />
      </View>
    );
  }

  const { location, weather, reloadWeather } = app;

  if (!location) {
    return (
      <View style={[ui.center, { gap: SP.l }]}>
        <Text style={st.title}>{S.noLocationTitle}</Text>
        <Text style={[ui.body, { textAlign: 'center' }]}>{S.noLocationText}</Text>
        <Button title={S.setLocation} icon="location-outline" onPress={() => router.push('/location')} />
      </View>
    );
  }

  void focusTick;
  const hours = weather.status === 'ok' ? currentHours(weather.forecast, systemClock.now()) : [];
  const empty = weather.status === 'ok' && hours.length === 0;

  return (
    <ScrollView
      contentContainerStyle={st.content}
      refreshControl={<RefreshControl refreshing={weather.status === 'loading'} onRefresh={reloadWeather} />}
    >
      <View style={st.locRow}>
        <Text style={st.locName} numberOfLines={1}>
          {location.displayName}
        </Text>
        <Text style={st.link} onPress={() => router.push('/location')} accessibilityRole="link">
          {S.change}
        </Text>
      </View>

      {weather.status === 'loading' && <Loading />}

      {weather.status === 'error' && (
        <View style={{ gap: SP.m }}>
          <Notice text={weather.error === 'offline' ? S.weatherOffline : S.weatherBad} />
          <Button title={S.retry} variant="secondary" icon="refresh" onPress={reloadWeather} />
        </View>
      )}

      {empty && <Notice text={S.weatherEmpty} />}

      {hours.length > 0 && (
        <>
          <Card style={{ gap: SP.s }}>
            <Text style={ui.h2}>{S.todayTitle}</Text>
            {summarizeDayParts(hours).map((p) => (
              <Text key={p.part} style={st.part}>
                {formatDayPart(p)}
              </Text>
            ))}
          </Card>

          <Text style={ui.h2}>{S.hourlyTitle}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: SP.s }}>
            {hours.map((h) => (
              <HourCell key={h.time} h={h} />
            ))}
          </ScrollView>
        </>
      )}

      <Button
        title={S.suggestOutfit}
        icon="sparkles-outline"
        disabled={hours.length === 0}
        onPress={() => router.push('/outfit')}
      />
    </ScrollView>
  );
}

function HourCell({ h }: { h: WeatherHour }) {
  const rainy = h.precipitationProbability >= 50;
  return (
    <View style={st.hour}>
      <Text style={ui.muted}>{h.time.slice(11, 16)}</Text>
      <Text style={st.hourTemp}>{Math.round(h.temperatureC)}°</Text>
      <Text style={[st.hourRain, rainy && { color: C.accent, fontWeight: '700' }]}>{h.precipitationProbability} %</Text>
      <Text style={st.hourCode} numberOfLines={1}>
        {weatherCodeLabel(h.weatherCode)}
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  content: { padding: SP.l, gap: SP.l },
  title: { fontSize: 24, fontWeight: '700', color: C.text },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: SP.m },
  locName: { flex: 1, fontSize: 20, fontWeight: '700', color: C.text },
  link: { color: C.accent, fontSize: 15, fontWeight: '600', padding: SP.xs },
  part: { fontSize: 17, color: C.text },
  hour: {
    width: 76,
    alignItems: 'center',
    gap: 2,
    paddingVertical: SP.m,
    backgroundColor: C.card,
    borderRadius: R.m,
    borderWidth: 1,
    borderColor: C.border,
  },
  hourTemp: { fontSize: 20, fontWeight: '700', color: C.text },
  hourRain: { fontSize: 13, color: C.muted },
  hourCode: { fontSize: 11, color: C.muted, paddingHorizontal: 4 },
});
