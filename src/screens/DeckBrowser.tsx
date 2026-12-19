import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../ui';
import { C, Theme } from '../theme';
import { Question, addDecks, removeDeck } from '../questions';
import { DECKS, decksFor } from '../decks';
import { Deck } from '../decks/types';
import { subjectEmoji, examLabel } from '../subjects';
import { Settings } from '../storage';

/** Hazır desteler: sınava göre önerilenler tek dokunuşla eklenir; her deste tek tek de eklenip kaldırılabilir. */
export function DeckBrowser({ st, t, update, questions, today }: {
  st: Settings; t: Theme; update: (p: Partial<Settings>) => Promise<void>; questions: Question[]; today: number;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const added = new Set(questions.filter((q) => q.deck).map((q) => q.deck as string));
  const list = decksFor(st.exam);
  const missing = list.filter((d) => !added.has(d.id));
  const subjects = [...new Set(list.map((d) => d.subject))];

  /** Destenin dersi öğrencinin ders listesinde yoksa eklenir (Defterim süzgeci ve bildirim ayarı için). */
  const ensureSubjects = async (ds: Deck[]) => {
    const extra = [...new Set(ds.map((d) => d.subject))].filter((x) => !st.subjects.includes(x));
    if (extra.length) await update({ subjects: [...st.subjects, ...extra] });
  };

  const add = async (ds: Deck[], key: string) => {
    setBusy(key);
    await ensureSubjects(ds);
    const n = await addDecks(ds, today);
    setBusy(null);
    if (n) Alert.alert('Eklendi ✓', `${n} kart eklendi. Her gün birkaç yeni kart tekrara girer; widget ve bildirimde de görünür.`);
  };

  const remove = (d: Deck) => Alert.alert('Deste kaldırılsın mı?', `“${d.title}” destesinin kartları ve ilerlemesi silinir.`, [
    { text: 'Vazgeç' },
    { text: 'Kaldır', style: 'destructive', onPress: async () => { setBusy(d.id); await removeDeck(d.id); setBusy(null); } },
  ]);

  return (
    <View>
      {missing.length ? (
        <Pressable style={[s.all, { backgroundColor: t.accent }]} onPress={() => add(missing, 'all')} disabled={!!busy}>
          {busy === 'all' ? <ActivityIndicator color="#fff" /> : (
            <>
              <Text style={s.allTitle}>{examLabel(st.exam)} kartlarının hepsini ekle</Text>
              <Text style={s.allHint}>{missing.length} deste · {missing.reduce((n, d) => n + d.cards.length, 0)} kart · hiçbir şey yüklemen gerekmez</Text>
            </>
          )}
        </Pressable>
      ) : (
        <View style={[s.done, { borderColor: C.success }]}>
          <Text style={s.doneText}>✓ {examLabel(st.exam)} için önerilen tüm desteler ekli</Text>
        </View>
      )}

      {subjects.map((sub) => (
        <Card key={sub} title={`${subjectEmoji(sub)} ${sub}`}>
          {list.filter((d) => d.subject === sub).map((d) => {
            const on = added.has(d.id);
            const expanded = open === d.id;
            return (
              <View key={d.id} style={s.deck}>
                <Pressable style={s.deckRow} onPress={() => setOpen(expanded ? null : d.id)}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.deckTitle}>{d.title}</Text>
                    <Text style={s.deckMeta}>{d.cards.length} kart · örnekleri gör {expanded ? '▴' : '▾'}</Text>
                  </View>
                  {busy === d.id ? <ActivityIndicator color={t.accent} /> : on ? (
                    <Pressable onPress={() => remove(d)} hitSlop={8} style={[s.pill, { borderColor: C.success }]}>
                      <Ionicons name="checkmark" size={16} color={C.success} /><Text style={[s.pillText, { color: C.success }]}>Ekli</Text>
                    </Pressable>
                  ) : (
                    <Pressable onPress={() => add([d], d.id)} hitSlop={8} style={[s.pill, { borderColor: t.accent, backgroundColor: `${t.accent}22` }]}>
                      <Ionicons name="add" size={16} color={t.accent} /><Text style={[s.pillText, { color: t.accent }]}>Ekle</Text>
                    </Pressable>
                  )}
                </Pressable>
                {expanded ? (
                  <View style={s.samples}>
                    {d.cards.slice(0, 4).map(([f, b]) => (
                      <View key={f} style={s.sample}>
                        <Text style={s.sampleFront}>{f}</Text>
                        <Text style={s.sampleBack}>{b}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Card>
      ))}

      <Text style={s.note}>
        Kartlar sınav konularındaki temel bilgilere göre hazırlandı. Hatalı bir kart görürsen Defterim'de karta girip düzeltebilir ya da silebilirsin.
        {DECKS.length > list.length ? ' Diğer sınavların desteleri için Ayarlar’dan sınavını değiştirebilirsin.' : ''}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  all: { borderRadius: 22, padding: 18, marginBottom: 14, alignItems: 'center' },
  allTitle: { color: '#fff', fontSize: 17, fontWeight: '900', textAlign: 'center' },
  allHint: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 4, textAlign: 'center' },
  done: { borderWidth: 1.5, borderRadius: 18, padding: 14, marginBottom: 14, backgroundColor: 'rgba(52,211,153,0.10)' },
  doneText: { color: '#fff', fontWeight: '800', textAlign: 'center' },
  deck: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)', paddingVertical: 10 },
  deckRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  deckTitle: { color: C.text, fontSize: 15, fontWeight: '700' },
  deckMeta: { color: C.muted, fontSize: 12, marginTop: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 },
  pillText: { fontWeight: '800', fontSize: 13 },
  samples: { marginTop: 10, gap: 8 },
  sample: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 12, padding: 10 },
  sampleFront: { color: '#fff', fontWeight: '800', fontSize: 14 },
  sampleBack: { color: C.muted, fontSize: 13, marginTop: 2 },
  note: { color: C.muted, fontSize: 12, lineHeight: 17, textAlign: 'center', marginTop: 4, marginBottom: 10 },
});
