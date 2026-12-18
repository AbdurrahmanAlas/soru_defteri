import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from './theme';

const { width: W, height: H } = Dimensions.get('window');

/** Sürekli yavaşça gidip gelen değer (0 → 1 → 0). */
function useLoop(duration: number, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration, delay]);
  return v;
}

function Orb({ colors, size, style, dx, dy, duration }: {
  colors: [string, string]; size: number; style: object; dx: number; dy: number; duration: number;
}) {
  const v = useLoop(duration);
  return (
    <Animated.View
      style={[
        { position: 'absolute', width: size, height: size },
        style,
        { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, dy] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] },
      ]}
    >
      <LinearGradient colors={colors} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ flex: 1, borderRadius: size }} />
    </Animated.View>
  );
}

// Yukarı doğru süzülen, soluk şıklar ve semboller (ders çalışma havası)
const GLYPHS = ['A', 'B', 'C', 'D', 'E', '∑', 'π', '√', '∫', 'Δ', '?', '✓', '%', '∞'];

function Glyph({ ch, left, size, duration, delay }: { ch: string; left: number; size: number; duration: number; delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v, duration, delay]);
  return (
    <Animated.Text
      style={{
        position: 'absolute', left, bottom: -60, fontSize: size, fontWeight: '800', color: '#FFFFFF',
        opacity: v.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 0.07, 0.07, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -(H + 120)] }) },
          { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 18, -10] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '12deg'] }) },
        ],
      }}
    >
      {ch}
    </Animated.Text>
  );
}

/** Arka planda hareket eden ışık küreleri ve süzülen semboller (temaya göre renk değiştirir). */
export function Backdrop({ t }: { t: Theme }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Orb colors={[`${t.g1}66`, `${t.g1}00`]} size={360} style={{ top: -140, right: -120 }} dx={-40} dy={50} duration={9000} />
      <Orb colors={[`${t.g2}4D`, `${t.g2}00`]} size={420} style={{ bottom: -180, left: -160 }} dx={60} dy={-40} duration={12000} />
      <Orb colors={[`${t.accent}33`, `${t.accent}00`]} size={240} style={{ top: H * 0.38, left: -100 }} dx={90} dy={30} duration={15000} />
      {GLYPHS.map((ch, i) => (
        <Glyph key={i} ch={ch} left={(i * (W / GLYPHS.length)) % (W - 30)} size={28 + ((i * 7) % 5) * 8} duration={20000 + ((i * 3137) % 14000)} delay={(i * 1900) % 17000} />
      ))}
    </View>
  );
}
