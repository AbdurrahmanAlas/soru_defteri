import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { Question, dueOn } from '../questions';
import { Settings } from '../storage';
import { themeOf } from '../theme';
import { subjectEmoji } from '../subjects';

type Hex = `#${string}`;

/** Widget'ta gösterilecek özet: bugün bekleyen kart sayısı ve en çok bekleyen ders. */
export function widgetSummary(all: Question[], today: number) {
  const due = dueOn(all, today);
  const by = new Map<string, number>();
  due.forEach((q) => by.set(q.subject, (by.get(q.subject) ?? 0) + 1));
  const top = [...by.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { count: due.length, top, total: all.filter((q) => !q.learned).length };
}

/** Ana ekran widget'ı: "Bugün 7 kart bekliyor". Dokununca uygulama Bugün ekranında açılır. */
export function TodayWidget({ all, settings, today }: { all: Question[]; settings: Settings; today: number }) {
  const t = themeOf(settings.theme);
  const { count, top, total } = widgetSummary(all, today);
  const title = count > 0 ? `${count} kart` : total > 0 ? 'Bugün boş' : 'Defter boş';
  const sub = count > 0 ? 'bugün tekrar bekliyor' : total > 0 ? 'Tüm tekrarlar tamam ✓' : 'Hazır kartları eklemek için dokun';
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent', width: 'match_parent', borderRadius: 24, padding: 16,
        backgroundGradient: { from: t.bg1 as Hex, to: t.bg2 as Hex, orientation: 'TL_BR' },
        justifyContent: 'center',
      }}
    >
      <TextWidget text="📘 Soru Defteri" style={{ fontSize: 13, color: '#FFFFFFB3', fontWeight: '700' }} />
      <TextWidget text={title} style={{ fontSize: 30, color: '#FFFFFF', fontWeight: 'bold', marginTop: 4 }} />
      <TextWidget text={sub} style={{ fontSize: 13, color: '#FFFFFFCC' }} />
      {count > 0 && top ? (
        <TextWidget text={`${subjectEmoji(top)} En çok: ${top}`} style={{ fontSize: 13, color: t.accent as Hex, fontWeight: '700', marginTop: 6 }} />
      ) : null}
    </FlexWidget>
  );
}
