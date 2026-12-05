import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { C, R, SP } from './theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function Button({
  title,
  onPress,
  disabled,
  variant = 'primary',
  icon,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  icon?: IconName;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        primary ? styles.btnPrimary : styles.btnSecondary,
        disabled && styles.btnDisabled,
        pressed && !disabled && { opacity: 0.85 },
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={primary ? '#fff' : C.accent} />}
      <Text style={[styles.btnText, { color: primary ? '#fff' : C.accent }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Notice({ text, tone = 'warn' }: { text: string; tone?: 'warn' | 'info' }) {
  const warn = tone === 'warn';
  return (
    <View style={[styles.notice, { backgroundColor: warn ? C.warnSoft : C.accentSoft }]}>
      <Ionicons name={warn ? 'alert-circle-outline' : 'information-circle-outline'} size={18} color={warn ? C.warn : C.accent} />
      <Text style={[styles.noticeText, { color: warn ? C.warn : C.accent }]}>{text}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={C.accent} />
    </View>
  );
}

/** Photo with a placeholder when the file is missing (§9). */
export function ItemPhoto({ uri, size }: { uri: string; size: number | '100%' }) {
  const [broken, setBroken] = useState(false);
  const box = { width: size, aspectRatio: 1, borderRadius: R.m } as const;
  if (broken) {
    return (
      <View style={[box, styles.placeholder]}>
        <Ionicons name="shirt-outline" size={32} color={C.muted} />
      </View>
    );
  }
  return <Image source={{ uri }} style={[box, { backgroundColor: C.placeholder }]} onError={() => setBroken(true)} />;
}

export const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SP.s,
    paddingVertical: 14,
    paddingHorizontal: SP.l,
    borderRadius: R.m,
  },
  btnPrimary: { backgroundColor: C.accent },
  btnSecondary: { backgroundColor: C.accentSoft },
  btnDisabled: { opacity: 0.4 },
  btnText: { fontSize: 16, fontWeight: '600' },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  chipSelected: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { color: C.text, fontSize: 14 },
  chipTextSelected: { color: '#fff', fontWeight: '600' },
  card: { backgroundColor: C.card, borderRadius: R.l, padding: SP.l, borderWidth: 1, borderColor: C.border },
  notice: { flexDirection: 'row', gap: SP.s, padding: SP.m, borderRadius: R.m, alignItems: 'flex-start' },
  noticeText: { flex: 1, fontSize: 14, lineHeight: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SP.xl, backgroundColor: C.bg },
  placeholder: { backgroundColor: C.placeholder, alignItems: 'center', justifyContent: 'center' },
  h2: { fontSize: 13, fontWeight: '700', color: C.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  body: { fontSize: 15, color: C.text, lineHeight: 22 },
  muted: { fontSize: 14, color: C.muted },
  error: { fontSize: 13, color: C.danger, marginTop: SP.xs },
});
