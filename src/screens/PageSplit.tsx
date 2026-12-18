import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, LayoutChangeEvent, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Chip, Row, Segmented } from '../ui';
import { C, Theme } from '../theme';
import { CHOICES, Tag, addQuestion } from '../questions';
import { deletePhoto, storeCrop } from '../images';
import { Cell, Edge, PRESETS, DEFAULT_SPLIT, dragCell, gridCells, questionRect, solutionRect } from '../pageGrid';
import { Settings } from '../storage';

type Page = { uri: string; width: number; height: number };
const HANDLE = 30;   // tutamağın dokunma alanı (px); Android çerçeve dışındaki dokunuşu almadığı için içeride durur
const Q_COLOR = '#60A5FA';
const S_COLOR = '#34D399';

/** Sürüklenebilir görünmez tutamak. Başlangıçta onStart, sürüklerken piksel kaymasıyla onMove çağrılır. */
function Handle({ style, onStart, onMove, children }: {
  style: object; onStart: () => void; onMove: (dx: number, dy: number) => void; children?: React.ReactNode;
}) {
  const cb = useRef({ onStart, onMove });
  cb.current = { onStart, onMove };
  const pr = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => cb.current.onStart(),
    onPanResponderMove: (_e, g) => cb.current.onMove(g.dx, g.dy),
  })).current;
  return <View {...pr.panHandlers} style={style}>{children}</View>;
}

/**
 * Sayfadan çoklu soru: sayfa fotoğrafı ızgaraya bölünür; her çerçevenin üstü soru, ayırma çizgisinin altı çözüm.
 * Kaydedince her çerçeve ayrı bir soru olur, çözüm kısmı o sorunun çözüm fotoğrafı olur.
 */
export function PageSplit({ page, st, t, update, today, remaining, onClose }: {
  page: Page; st: Settings; t: Theme; update: (p: Partial<Settings>) => Promise<void>; today: number;
  remaining: number; onClose: (saved: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const [cells, setCells] = useState<Cell[]>(() => gridCells(2, 2));
  const [preset, setPreset] = useState('2x2');
  const [sel, setSel] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [subject, setSubject] = useState(st.subjects[0] ?? 'Genel');
  const [topic, setTopic] = useState('');
  const [tag, setTag] = useState<Tag>('yanlis');
  const [saving, setSaving] = useState(false);
  const startRef = useRef<Cell | null>(null);

  // Sayfa, ayrılan alana sığacak şekilde (contain) çizilir
  const ratio = page.width / page.height;
  const dispW = box.w && box.h ? Math.min(box.w, box.h * ratio) : 0;
  const dispH = dispW / ratio;
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  const applyPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)!;
    setPreset(id);
    setCells(gridCells(p.cols, p.rows));
    setSel(0);
  };
  const patchSel = (patch: Partial<Cell>) => setCells((cs) => cs.map((c, i) => (i === sel ? { ...c, ...patch } : c)));
  const removeSel = () => {
    if (cells.length <= 1) return;
    setCells((cs) => cs.filter((_, i) => i !== sel));
    setSel(0);
  };
  const addCell = () => {
    setCells((cs) => [...cs, { x: 0.3, y: 0.3, w: 0.4, h: 0.3, split: DEFAULT_SPLIT, answer: null }]);
    setSel(cells.length);
  };

  const handle = (i: number, edge: Edge) => ({
    onStart: () => { setSel(i); startRef.current = cells[i]; },
    onMove: (dx: number, dy: number) => {
      const start = startRef.current;
      if (!start || !dispW) return;
      const next = dragCell(start, edge, dx / dispW, dy / dispH);
      setCells((cs) => cs.map((c, k) => (k === i ? next : c)));
    },
  });

  const save = async () => {
    if (saving) return;
    if (cells.length > remaining) {
      Alert.alert('Soru hakkın yetmiyor', `${cells.length} soru eklemek istiyorsun ama ${remaining} hakkın kaldı. Çerçeve sil ya da Daha fazla sekmesinden hak kazan.`);
      return;
    }
    setSaving(true);
    let saved = 0;
    try {
      for (const c of cells) {
        const id = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
        const image = await storeCrop(page, questionRect(c), id);
        const solRect = solutionRect(c);
        let sol: string | null = null;
        try {
          sol = solRect ? await storeCrop(page, solRect, `${id}_c`) : null;
          await addQuestion({ kind: 'soru', title: '', thumb: null, subject, topic: topic.trim(), tag, image, answer: c.answer, solutionImage: sol, note: '' }, today, id);
        } catch (e) {
          deletePhoto(image); deletePhoto(sol);
          throw e;
        }
        saved++;
      }
    } catch {
      setSaving(false);
      Alert.alert('Kaydedilemedi', saved ? `${saved} soru kaydedildi, kalanlar kaydedilemedi.` : 'Kırpma sırasında bir sorun oldu, tekrar dene.');
      onClose(saved);
      return;
    }
    setSaving(false);
    onClose(saved);
  };

  const cur = cells[sel];

  return (
    <Modal visible animationType="slide" onRequestClose={() => onClose(0)} statusBarTranslucent>
      <LinearGradient colors={[t.bg1, t.bg2]} style={{ flex: 1, paddingTop: insets.top }}>
        <View style={s.top}>
          <Pressable onPress={() => onClose(0)} hitSlop={12}><Ionicons name="close" size={28} color="#fff" /></Pressable>
          <Text style={s.topTitle}>Sayfayı soruya böl</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.presets}>
          {PRESETS.map((p) => <Chip key={p.id} label={p.label} on={preset === p.id} onPress={() => applyPreset(p.id)} accent={t.accent} />)}
          <Chip label="+ Çerçeve" on={false} onPress={addCell} accent={t.accent} />
        </ScrollView>

        <View style={s.pageArea} onLayout={onLayout}>
          {dispW > 0 ? (
            <View style={{ width: dispW, height: dispH }}>
              <Image source={{ uri: page.uri }} style={{ width: dispW, height: dispH }} />
              {cells.map((c, i) => {
                const L = c.x * dispW, T = c.y * dispH, W = c.w * dispW, H = c.h * dispH;
                const on = i === sel;
                const splitY = c.split == null ? H : H * c.split;
                return (
                  <View key={i} style={{ position: 'absolute', left: L, top: T, width: W, height: H }} pointerEvents="box-none">
                    {/* Soru kısmı */}
                    <View style={[s.area, { height: splitY, borderColor: Q_COLOR, backgroundColor: on ? 'rgba(96,165,250,0.18)' : 'rgba(96,165,250,0.08)' }]} pointerEvents="none" />
                    {/* Çözüm kısmı */}
                    {c.split != null ? (
                      <View style={[s.area, { top: splitY, height: H - splitY, borderColor: S_COLOR, backgroundColor: on ? 'rgba(52,211,153,0.18)' : 'rgba(52,211,153,0.08)' }]} pointerEvents="none">
                        <Text style={[s.areaLabel, { color: S_COLOR }]}>Çözüm</Text>
                      </View>
                    ) : null}
                    {/* Gövde: dokununca seçer, sürükleyince taşır */}
                    <Handle style={StyleSheet.absoluteFill} {...handle(i, 'move')}>
                      <View style={[s.badge, { backgroundColor: on ? t.accent : 'rgba(0,0,0,0.6)' }]}><Text style={s.badgeText}>{i + 1}</Text></View>
                    </Handle>
                    {on ? (
                      <>
                        <Handle style={[s.hEdge, { left: 0, top: H / 2 - HANDLE / 2 }]} {...handle(i, 'left')}><View style={s.knob} /></Handle>
                        <Handle style={[s.hEdge, { left: W - HANDLE, top: H / 2 - HANDLE / 2 }]} {...handle(i, 'right')}><View style={s.knob} /></Handle>
                        <Handle style={[s.hEdge, { left: W / 2 - HANDLE / 2, top: 0 }]} {...handle(i, 'top')}><View style={s.knob} /></Handle>
                        <Handle style={[s.hEdge, { left: W / 2 - HANDLE / 2, top: H - HANDLE }]} {...handle(i, 'bottom')}><View style={s.knob} /></Handle>
                        {c.split != null ? (
                          <Handle style={[s.hSplit, { top: splitY - HANDLE / 2, width: W }]} {...handle(i, 'split')}>
                            <View style={[s.splitLine, { backgroundColor: S_COLOR }]} />
                            <View style={[s.splitKnob, { backgroundColor: S_COLOR }]}><Ionicons name="swap-vertical" size={14} color="#04120D" /></View>
                          </Handle>
                        ) : null}
                      </>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 + insets.bottom }} keyboardShouldPersistTaps="handled">
          {cur ? (
            <Card title={`Soru ${sel + 1}`} hint="Mavi kısım soru, yeşil kısım çözüm. Kenarlardaki noktaları ve yeşil çizgiyi sürükleyerek ayarla.">
              <Segmented options={[{ id: 'sol', label: 'Çözüm var' }, { id: 'none', label: 'Çözüm yok' }]} value={cur.split == null ? 'none' : 'sol'}
                onChange={(v) => patchSel({ split: v === 'none' ? null : DEFAULT_SPLIT })} accent={t.accent} />
              <Text style={s.small}>Doğru cevap (isteğe bağlı)</Text>
              <Row cols={5}>
                {CHOICES.map((ch) => <Chip key={ch} label={ch} on={cur.answer === ch} onPress={() => patchSel({ answer: cur.answer === ch ? null : ch })} accent={t.accent} />)}
              </Row>
              {cells.length > 1 ? <Pressable onPress={removeSel}><Text style={s.remove}>Bu çerçeveyi sil</Text></Pressable> : null}
            </Card>
          ) : null}

          <Card title="Tüm sorular için">
            <Segmented options={[{ id: 'yanlis', label: '❌ Yanlış' }, { id: 'onemli', label: '⭐ Önemli' }]} value={tag} onChange={setTag} accent={t.accent} />
            <View style={{ height: 12 }} />
            <Row>
              {st.subjects.map((x) => <Chip key={x} label={x} on={subject === x} onPress={() => setSubject(x)} accent={t.accent} />)}
            </Row>
            <TextInput value={topic} onChangeText={setTopic} placeholder="Konu (isteğe bağlı), örn. Üslü ifadeler" placeholderTextColor={C.muted} style={s.input} />
          </Card>

          <Pressable style={[s.primary, { backgroundColor: t.accent }]} onPress={save} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>{cells.length} soruyu kaydet</Text>}
          </Pressable>
        </ScrollView>
      </LinearGradient>
    </Modal>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  topTitle: { color: '#fff', fontSize: 17, fontWeight: '800' },
  presets: { gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  pageArea: { flex: 1.3, marginHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  area: { position: 'absolute', left: 0, right: 0, top: 0, borderWidth: 2 },
  areaLabel: { position: 'absolute', right: 4, bottom: 2, fontSize: 10, fontWeight: '800' },
  badge: { position: 'absolute', left: 4, top: 4, minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  hEdge: { position: 'absolute', width: HANDLE, height: HANDLE, alignItems: 'center', justifyContent: 'center' },
  knob: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#fff', borderWidth: 2, borderColor: Q_COLOR },
  hSplit: { position: 'absolute', left: 0, height: HANDLE, justifyContent: 'center', alignItems: 'center' },
  splitLine: { position: 'absolute', left: 0, right: 0, height: 2 },
  splitKnob: { width: 26, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  small: { color: C.muted, fontSize: 13, marginTop: 12, marginBottom: 8 },
  remove: { color: C.danger, fontWeight: '700', marginTop: 12 },
  input: { backgroundColor: C.chip, borderRadius: 14, borderWidth: 1, borderColor: C.cardBorder, color: C.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, marginTop: 12 },
  primary: { borderRadius: 20, paddingVertical: 16, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
