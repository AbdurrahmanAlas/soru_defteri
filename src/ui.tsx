import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from './theme';

export function Card({ title, hint, icon, children }: {
  title?: string; hint?: string; icon?: keyof typeof Ionicons.glyphMap; children?: React.ReactNode;
}) {
  // Kart ekrana yumuşakça süzülerek gelir
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v]);
  return (
    <Animated.View style={[u.card, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }]}>
      {title || hint ? (
        <View style={u.head}>
          {icon ? (
            <View style={u.iconBox}><Ionicons name={icon} size={20} color="#fff" /></View>
          ) : null}
          <View style={{ flex: 1 }}>
            {title ? <Text style={u.cardTitle}>{title}</Text> : null}
            {hint ? <Text style={u.cardHint}>{hint}</Text> : null}
          </View>
        </View>
      ) : null}
      {children ? <View style={{ marginTop: title || hint ? 14 : 0 }}>{children}</View> : null}
    </Animated.View>
  );
}

export function Chip({ label, on, onPress, accent, block }: { label: string; on: boolean; onPress: () => void; accent: string; block?: boolean }) {
  // Dokununca hafifçe küçülüp geri yaylanır
  const sc = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(sc, { toValue: v, friction: 5, tension: 220, useNativeDriver: true }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => to(0.93)} onPressOut={() => to(1)} style={block ? { alignSelf: 'stretch' } : undefined}>
      <Animated.View style={[u.chip, block && { alignItems: 'center', paddingHorizontal: 8 }, on && { backgroundColor: accent, borderColor: accent, shadowColor: accent, shadowOpacity: 0.5, shadowRadius: 10, elevation: 4 }, { transform: [{ scale: sc }] }]}>
        <Text style={[u.chipText, on && { color: '#fff' }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export function Stepper({ label, valueText, onMinus, onPlus }: {
  label?: string; valueText: string; onMinus: () => void; onPlus: () => void;
}) {
  return (
    <View style={{ flex: 1 }}>
      {label ? <Text style={u.stepLabel}>{label}</Text> : null}
      <View style={u.stepRow}>
        <Pressable style={u.stepBtn} onPress={onMinus}><Text style={u.stepBtnText}>−</Text></Pressable>
        <Text style={u.stepValue}>{valueText}</Text>
        <Pressable style={u.stepBtn} onPress={onPlus}><Text style={u.stepBtnText}>+</Text></Pressable>
      </View>
    </View>
  );
}

export function Swatches({ colors, value, onPick }: { colors: string[]; value?: string; onPick: (c: string) => void }) {
  return (
    <View style={u.swatches}>
      {colors.map((c) => (
        <Pressable key={c} onPress={() => onPick(c)}
          style={[u.swatch, { backgroundColor: c }, value?.toUpperCase() === c.toUpperCase() && u.swatchOn]} />
      ))}
    </View>
  );
}

/** Her sayfanın üstündeki tutarlı başlık. */
export function ScreenHeader({ title, subtitle, emoji }: { title: string; subtitle?: string; emoji?: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v]);
  return (
    <Animated.View style={{ marginTop: 8, marginBottom: 18, flexDirection: 'row', alignItems: 'center', opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }] }}>
      <View style={{ flex: 1 }}>
        <Text style={u.h1}>{title}</Text>
        {subtitle ? <Text style={u.h1sub}>{subtitle}</Text> : null}
      </View>
      {emoji ? <Text style={u.headEmoji}>{emoji}</Text> : null}
    </Animated.View>
  );
}

/** İki ya da üç seçenekli, tek seçimlik anahtar (örn. Sadece kelime | Kelime + cümle). */
export function Segmented<T extends string>({ options, value, onChange, accent }: {
  options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; accent: string;
}) {
  return (
    <View style={u.seg}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => onChange(o.id)} style={[u.segItem, on && { backgroundColor: accent }]}>
            <Text style={[u.segText, on && { color: '#fff' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Düğme satırı. cols verilirse düğmeler eşit genişlikte, düzgün bir ızgara olur (2, 3 ya da 4 sütun). */
export function Row({ children, cols }: { children: React.ReactNode; cols?: number }) {
  if (!cols) return <View style={u.chips}>{children}</View>;
  const w = `${(100 - (cols - 1) * 3) / cols}%` as `${number}%`;
  return (
    <View style={u.chips}>
      {React.Children.toArray(children).map((c, i) => (
        <View key={i} style={{ width: w }}>
          {React.isValidElement(c) ? React.cloneElement(c as React.ReactElement<any>, { block: true }) : c}
        </View>
      ))}
    </View>
  );
}

export const u = StyleSheet.create({
  headEmoji: { fontSize: 46, marginLeft: 10 },
  h1: { color: C.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  h1sub: { color: C.muted, fontSize: 14, marginTop: 4, lineHeight: 20 },
  seg: { flexDirection: 'row', backgroundColor: C.chip, borderRadius: 16, padding: 4, borderWidth: 1, borderColor: C.cardBorder },
  segItem: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  segText: { color: 'rgba(255,255,255,0.75)', fontWeight: '700', fontSize: 14 },
  card: { backgroundColor: C.card, borderRadius: 26, padding: 20, borderWidth: 1, borderColor: C.cardBorder, borderTopColor: 'rgba(255,255,255,0.22)', marginBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  cardHint: { color: C.muted, fontSize: 13, marginTop: 4, lineHeight: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, backgroundColor: C.chip, borderWidth: 1, borderColor: C.cardBorder },
  chipText: { color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  stepLabel: { color: C.muted, fontSize: 13, marginBottom: 8 },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.chip, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, padding: 6 },
  stepBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { color: C.text, fontSize: 22, fontWeight: '700' },
  stepValue: { color: C.text, fontSize: 17, fontWeight: '700' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)' },
  swatchOn: { borderColor: '#fff', transform: [{ scale: 1.12 }] },
});
