import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CATEGORY_LABEL, LAYER_LABEL } from '../domain/labels';
import { CATEGORIES, LAYER_TYPES, type Category, type LayerType } from '../domain/types';
import { MSG, validateDraft } from '../domain/validation';
import { S } from '../strings';
import { useApp } from '../ui/AppContext';
import { Button, Chip, Notice, styles as ui } from '../ui/components';
import { C, R, SP } from '../ui/theme';

export default function AddClothingScreen() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [layerType, setLayerType] = useState<LayerType | null>(null);
  const [minTemp, setMinTemp] = useState('');
  const [maxTemp, setMaxTemp] = useState('');
  const [rainSuitable, setRainSuitable] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [minTouched, setMinTouched] = useState(false);
  const [maxTouched, setMaxTouched] = useState(false);

  const { errors, draft } = validateDraft({ photoUri, category, layerType, minTemp, maxTemp, rainSuitable, name });

  const pick = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!r.canceled && r.assets.length > 0) {
        setPhotoUri(r.assets[0].uri);
        setDirty(true);
      }
    } catch {
      setFailure(S.pickFailed);
    }
  };

  const save = async () => {
    if (!draft || !photoUri || app.phase !== 'ready') return;
    setSaving(true);
    setFailure(null);
    try {
      await app.services.wardrobe.add(draft, photoUri);
      router.back();
    } catch {
      setFailure(S.saveFailed);
      setSaving(false);
    }
  };

  // §9: V3/V4/V7 right after typing into a field; V1, V2, V6 once any field was changed.
  const minErr = errors.minTemp && (minTouched || (errors.minTemp === MSG.range && maxTouched)) ? errors.minTemp : undefined;
  const maxErr = errors.maxTemp && maxTouched ? errors.maxTemp : undefined;
  const photoErr = dirty ? errors.photo : undefined;
  const categoryErr = dirty ? errors.category : undefined;
  const layerErr = dirty ? errors.layerType : undefined;
  const hasVisibleError = !!(minErr || maxErr || photoErr || categoryErr || layerErr || errors.name);
  const keyboard = Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric';

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[st.content, { paddingBottom: SP.xl + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <Pressable onPress={pick} style={st.photo} accessibilityRole="button" accessibilityLabel={S.pickPhoto}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} />
          ) : (
            <View style={{ alignItems: 'center', gap: SP.s }}>
              <Ionicons name="images-outline" size={36} color={C.accent} />
              <Text style={st.photoText}>{S.pickPhoto}</Text>
            </View>
          )}
        </Pressable>
        {photoErr && <Text style={ui.error}>{photoErr}</Text>}
        {photoUri && <Button title={S.changePhoto} variant="secondary" icon="images-outline" onPress={pick} />}

        <Section title={S.category}>
          <View style={st.wrap}>
            {CATEGORIES.map((c) => (
              <Chip key={c} label={CATEGORY_LABEL[c]} selected={category === c} onPress={() => { setCategory(c); setDirty(true); }} />
            ))}
          </View>
          {categoryErr && <Text style={ui.error}>{categoryErr}</Text>}
        </Section>

        {category === 'outer_layer' && (
          <Section title={S.layerType}>
            <View style={st.wrap}>
              {LAYER_TYPES.map((t) => (
                <Chip key={t} label={LAYER_LABEL[t]} selected={layerType === t} onPress={() => { setLayerType(t); setDirty(true); }} />
              ))}
            </View>
            {layerErr && <Text style={ui.error}>{layerErr}</Text>}
          </Section>
        )}

        <View style={st.row}>
          <View style={{ flex: 1 }}>
            <Section title={S.tempFrom}>
              <TextInput value={minTemp} onChangeText={(v) => { setMinTemp(v); setMinTouched(true); setDirty(true); }} keyboardType={keyboard} style={st.input} placeholder="5" placeholderTextColor={C.muted} />
              {minErr && <Text style={ui.error}>{minErr}</Text>}
            </Section>
          </View>
          <View style={{ flex: 1 }}>
            <Section title={S.tempTo}>
              <TextInput value={maxTemp} onChangeText={(v) => { setMaxTemp(v); setMaxTouched(true); setDirty(true); }} keyboardType={keyboard} style={st.input} placeholder="20" placeholderTextColor={C.muted} />
              {maxErr && <Text style={ui.error}>{maxErr}</Text>}
            </Section>
          </View>
        </View>

        <View style={st.switchRow}>
          <Text style={ui.body}>{S.rainSuitable}</Text>
          <Switch value={rainSuitable} onValueChange={(v) => { setRainSuitable(v); setDirty(true); }} trackColor={{ true: C.accent }} />
        </View>

        <Section title={S.nameOptional}>
          <TextInput value={name} onChangeText={(v) => { setName(v); setDirty(true); }} style={st.input} placeholder={S.namePlaceholder} placeholderTextColor={C.muted} maxLength={60} />
          {errors.name && <Text style={ui.error}>{errors.name}</Text>}
        </Section>

        {failure && <Notice text={failure} />}
        {!draft && !hasVisibleError && <Text style={ui.muted}>{S.formHint}</Text>}

        <Button title={S.save} icon="checkmark" disabled={!draft || saving} onPress={save} />
        <Button title={S.cancel} variant="secondary" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: SP.s }}>
      <Text style={ui.h2}>{title}</Text>
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  content: { padding: SP.l, gap: SP.l },
  photo: {
    aspectRatio: 1,
    width: '70%',
    alignSelf: 'center',
    borderRadius: R.l,
    backgroundColor: C.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoText: { color: C.accent, fontWeight: '600', fontSize: 15 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SP.s },
  row: { flexDirection: 'row', gap: SP.m },
  input: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: R.s,
    paddingHorizontal: SP.m,
    paddingVertical: 12,
    fontSize: 16,
    color: C.text,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
