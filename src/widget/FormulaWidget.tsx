import React from 'react';
import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';
import { Question } from '../questions';
import { Settings } from '../storage';
import { themeOf } from '../theme';
import { subjectEmoji } from '../subjects';

type Hex = `#${string}`;
type DataUri = `data:image${string}`;

function Arrow({ label, action }: { label: string; action: 'PREV' | 'NEXT' }) {
  return (
    <FlexWidget clickAction={action} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF2E', alignItems: 'center', justifyContent: 'center' }}>
      <TextWidget text={label} style={{ fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' }} />
    </FlexWidget>
  );
}

/**
 * Büyük kart widget'ı: tek bilgi kartı büyük ve net görünür.
 *  - Yazıyla kartta soru (mavi) ve cevap (yeşil) aynı anda, üst üste görünür.
 *  - Oklarla önceki/sonraki kart; ayarlanan sürede kendiliğinden de değişir.
 *  - Karta dokununca uygulama açılır.
 * `image` / `solution` = resimlerin data: adresi (images.ts thumbDataUri).
 * (Bileşen adı eski sürümle uyum için FormulaWidget kaldı; ana ekrandaki widget'lar bozulmasın.)
 */
export function FormulaWidget({ card, image, solution, revealed, index, total, settings, widthDp = 300, heightDp = 300 }: {
  card: Question | null; image: string | null; solution: string | null; revealed: boolean;
  index: number; total: number; settings: Settings; widthDp?: number; heightDp?: number;
}) {
  const t = themeOf(settings.theme);
  const bg = { backgroundGradient: { from: t.bg1 as Hex, to: t.bg2 as Hex, orientation: 'TL_BR' as const } };
  if (!card) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ height: 'match_parent', width: 'match_parent', borderRadius: 24, padding: 16, justifyContent: 'center', alignItems: 'center', ...bg }}>
        <TextWidget text="📘 Henüz soru yok" style={{ fontSize: 18, color: '#FFFFFF', fontWeight: 'bold' }} />
        <TextWidget text="Uygulamada Ekle → Soru" style={{ fontSize: 13, color: '#FFFFFFB3', marginTop: 4 }} />
      </FlexWidget>
    );
  }
  const isQ = card.kind === 'soru';
  const textCard = !isQ && !!card.back;
  const hasSol = isQ && !!card.solutionImage;
  const name = isQ ? `Soru ${card.no}` : card.title || card.topic || `Kart ${card.no}`;
  const showSolution = revealed && !!solution;
  const shown = showSolution ? solution : image;
  const footer = hasSol ? 52 : 0;
  const imgW = Math.max(60, widthDp - 24);
  const imgH = Math.max(60, heightDp - 64 - footer);

  return (
    <FlexWidget style={{ height: 'match_parent', width: 'match_parent', borderRadius: 24, padding: 12, ...bg }}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent' }}>
        <FlexWidget clickAction="OPEN_APP" style={{ flex: 1 }}>
          <TextWidget text={`${subjectEmoji(card.subject)} ${card.subject} · ${name}`} maxLines={1} truncate="END" style={{ fontSize: 16, color: '#FFFFFF', fontWeight: 'bold' }} />
          <TextWidget text={`${index + 1} / ${total}${showSolution ? ' · Çözüm' : ''}`} style={{ fontSize: 12, color: '#FFFFFFAA' }} />
        </FlexWidget>
        <Arrow label="‹" action="PREV" />
        <FlexWidget style={{ width: 8 }} />
        <Arrow label="›" action="NEXT" />
      </FlexWidget>

      {textCard ? (
        <FlexWidget clickAction="OPEN_APP" style={{ flex: 1, width: 'match_parent', marginTop: 8 }}>
          <FlexWidget style={{ flex: 1, width: 'match_parent', alignItems: 'center', justifyContent: 'center', backgroundColor: '#DBEAFE', borderRadius: 16, padding: 10 }}>
            <TextWidget text="SORU / BİLGİ" style={{ fontSize: 11, color: '#1D4ED8', fontWeight: 'bold' }} />
            <TextWidget text={card.title} maxLines={4} truncate="END"
              style={{ fontSize: card.title.length > 60 ? 18 : card.title.length > 30 ? 22 : 26, color: '#1E3A8A', fontWeight: 'bold', textAlign: 'center', marginTop: 4 }} />
          </FlexWidget>
          <FlexWidget style={{ height: 8 }} />
          <FlexWidget style={{ flex: 1, width: 'match_parent', alignItems: 'center', justifyContent: 'center', backgroundColor: '#D1FAE5', borderRadius: 16, padding: 10 }}>
            <TextWidget text="CEVAP" style={{ fontSize: 11, color: '#047857', fontWeight: 'bold' }} />
            <TextWidget text={card.back} maxLines={4} truncate="END"
              style={{ fontSize: card.back.length > 90 ? 15 : card.back.length > 50 ? 18 : 22, color: '#064E3B', fontWeight: 'bold', textAlign: 'center', marginTop: 4 }} />
          </FlexWidget>
        </FlexWidget>
      ) : (
      <FlexWidget clickAction="OPEN_APP" style={{ flex: 1, width: 'match_parent', marginTop: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderRadius: 16 }}>
        {shown ? (
          <ImageWidget image={shown as DataUri} imageWidth={imgW} imageHeight={imgH} radius={16} />
        ) : (
          <TextWidget text="Resim yüklenemedi" style={{ fontSize: 13, color: '#333333' }} />
        )}
      </FlexWidget>
      )}

      {hasSol ? (
        revealed ? (
          <FlexWidget clickAction="HIDE" style={{ width: 'match_parent', height: 44, marginTop: 8, borderRadius: 14, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center' }}>
            <TextWidget text="Soruya dön" style={{ fontSize: 17, color: '#FFFFFF', fontWeight: 'bold' }} />
          </FlexWidget>
        ) : (
          <FlexWidget clickAction="REVEAL" style={{ width: 'match_parent', height: 44, marginTop: 8, borderRadius: 14, backgroundColor: t.accent as Hex, alignItems: 'center', justifyContent: 'center' }}>
            <TextWidget text="Çözümü göster" style={{ fontSize: 17, color: '#FFFFFF', fontWeight: 'bold' }} />
          </FlexWidget>
        )
      ) : null}
    </FlexWidget>
  );
}
