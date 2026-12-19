import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card, Chip, Row, ScreenHeader, Segmented } from '../ui';
import { C, TAG_COLOR } from '../theme';
import { Kind, Question, TAG_LABEL, Tag, displayName } from '../questions';
import { imageUri } from '../images';
import { subjectEmoji } from '../subjects';
import { AdBanner } from '../ads';
import { ScreenProps } from './types';

type TagFilter = 'all' | Tag;

export function dueLabel(q: Question, today: number): string {
  if (q.learned) return 'Öğrenildi ✓';
  const d = q.due - today;
  return d <= 0 ? 'Bugün' : d === 1 ? 'Yarın' : `${d} gün sonra`;
}

export function Notebook({ st, t, pro, questions, today, openDetail }: ScreenProps) {
  const [kind, setKind] = useState<Kind>('soru');
  const [subject, setSubject] = useState<string | null>(null);
  const [tag, setTag] = useState<TagFilter>('all');
  const [learned, setLearned] = useState(false);
  const [q, setQ] = useState('');

  const subjects = [...new Set([...st.subjects, ...questions.map((x) => x.subject)])].filter((x) => questions.some((y) => y.subject === x));
  const needle = q.trim().toLocaleLowerCase('tr');
  const list = questions
    .filter((x) => x.kind === kind && x.learned === learned)
    .filter((x) => !subject || x.subject === subject)
    .filter((x) => kind === 'kart' || tag === 'all' || x.tag === tag)
    .filter((x) => !needle || `${x.subject} ${x.topic} ${x.title} ${x.back} ${x.note} ${x.no}`.toLocaleLowerCase('tr').includes(needle))
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <View>
      <ScreenHeader title="Defterim" subtitle={`${questions.length} soru`} emoji="📒" />

      {questions.length === 0 ? (
        <Card title="Henüz soru yok" hint="Soru ekle sekmesinden ilk sorunun fotoğrafını çek." icon="document-text" />
      ) : (
        <>
          <View style={{ marginBottom: 12 }}>
            <Segmented<Kind> options={[{ id: 'soru', label: `📸 Sorular · ${questions.filter((x) => x.kind === 'soru').length}` }, { id: 'kart', label: `💡 Kartlar · ${questions.filter((x) => x.kind === 'kart').length}` }]} value={kind} onChange={setKind} accent={t.accent} />
          </View>
          <TextInput value={q} onChangeText={setQ} placeholder="Ara: konu, not, soru no" placeholderTextColor={C.muted} style={s.search} />
          <View style={{ marginBottom: 10 }}>
            <Row>
              <Chip label="Tümü" on={!subject} onPress={() => setSubject(null)} accent={t.accent} />
              {subjects.map((x) => (
                <Chip key={x} label={`${x} · ${questions.filter((y) => y.subject === x).length}`} on={subject === x} onPress={() => setSubject(subject === x ? null : x)} accent={t.accent} />
              ))}
            </Row>
          </View>
          {kind === 'soru' ? <View style={{ marginBottom: 10 }}>
            <Segmented options={[{ id: 'all', label: 'Hepsi' }, { id: 'yanlis', label: 'Yanlış' }, { id: 'onemli', label: 'Önemli' }]} value={tag} onChange={setTag} accent={t.accent} />
          </View> : null}
          <View style={{ marginBottom: 14 }}>
            <Segmented options={[{ id: 'active', label: 'Tekrarda' }, { id: 'learned', label: 'Öğrenilenler' }]} value={learned ? 'learned' : 'active'} onChange={(v) => setLearned(v === 'learned')} accent={t.accent} />
          </View>

          {list.length === 0 ? <Text style={s.empty}>Bu filtrede soru yok.</Text> : null}
          {list.map((x) => (
            <Pressable key={x.id} style={s.item} onPress={() => openDetail(x.id)}>
              {x.image ? <Image source={{ uri: imageUri(x.image) }} style={s.thumb} /> : (
                <View style={[s.thumb, s.textThumb, { borderColor: t.accent }]}><Text style={{ fontSize: 26 }}>💡</Text></View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={s.title}>{subjectEmoji(x.subject)} {x.subject} · {displayName(x)}</Text>
                {x.back ? <Text style={s.topic} numberOfLines={1}>{x.back}</Text> : x.topic && x.topic !== x.title ? <Text style={s.topic} numberOfLines={1}>{x.topic}</Text> : null}
                <View style={s.meta}>
                  {x.kind === 'soru' ? <Text style={[s.tag, { color: TAG_COLOR[x.tag], borderColor: TAG_COLOR[x.tag] }]}>{TAG_LABEL[x.tag]}</Text> : null}
                  {!x.learned ? <Boxes box={x.box} accent={t.accent} /> : null}
                  <Text style={s.due}>{dueLabel(x, today)}</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </>
      )}
      <AdBanner pro={pro} />
    </View>
  );
}

/** Leitner kutusu: 5 noktadan kaçı dolu. */
export function Boxes({ box, accent }: { box: number; accent: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: i <= box ? accent : 'rgba(255,255,255,0.18)' }} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  search: { backgroundColor: C.chip, borderRadius: 16, borderWidth: 1, borderColor: C.cardBorder, color: C.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, marginBottom: 12 },
  empty: { color: C.muted, textAlign: 'center', marginVertical: 20 },
  item: { flexDirection: 'row', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.cardBorder, padding: 10, marginBottom: 10, alignItems: 'center' },
  textThumb: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, backgroundColor: 'rgba(255,255,255,0.06)' },
  thumb: { width: 72, height: 72, borderRadius: 12, backgroundColor: '#000' },
  title: { color: C.text, fontSize: 15, fontWeight: '700' },
  topic: { color: C.muted, fontSize: 13, marginTop: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  tag: { fontSize: 11, fontWeight: '800', borderWidth: 1, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1 },
  due: { color: C.muted, fontSize: 12 },
});
