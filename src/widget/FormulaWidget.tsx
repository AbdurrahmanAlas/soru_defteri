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
 * Büyük soru widget'ı: tek soru ya da bilgi kartı büyük ve net görünür.
 *  - Yazıyla kartta önce ön yüz büyük yazılır, "Cevabı göster" ile arka yüz açılır.
 *  - Altta "Cevabı göster": dokununca doğru şık büyük yazılır; çözüm fotoğrafı varsa soru yerine o görünür.
 *  - Oklarla önceki/sonraki soru; ayarlanan sürede kendiliğinden de değişir.
 *  - Soruya dokununca uygulama açılır.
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
        <TextWidget text="Uygulamada Ekle → Fotoğraf çek" style={{ fontSize: 13, color: '#FFFFFFB3', marginTop: 4 }} />
      </FlexWidget>
    );
  }
  const isCard = card.kind === 'kart';
  const textCard = isCard && !!card.back;
  const name = isCard ? card.title || card.topic || `Kart ${card.no}` : `Soru ${card.no}`;
  const showSolution = revealed && !!solution;
  const shown = showSolution ? solution : image;
  const hasFooter = !isCard || textCard;
  const footer = hasFooter ? 52 : 0;
  const imgW = Math.max(60, widthDp - 24);
  const imgH = Math.max(60, heightDp - 64 - footer);
  const answerText = card.answer ? `Cevap: ${card.answer}` : 'Kayıtlı cevap yok';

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
        <FlexWidget clickAction="OPEN_APP" style={{ flex: 1, width: 'match_parent', marginTop: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: revealed ? '#ECFDF5' : '#FFFFFF', borderRadius: 16, padding: 12 }}>
          <TextWidget text={revealed ? 'CEVAP' : 'ÖN YÜZ'} style={{ fontSize: 12, color: revealed ? '#059669' : '#2563EB', fontWeight: 'bold' }} />
          <TextWidget text={revealed ? card.back : card.title} maxLines={6} truncate="END"
            style={{ fontSize: (revealed ? card.back : card.title).length > 60 ? 20 : 28, color: '#111827', fontWeight: 'bold', textAlign: 'center', marginTop: 6 }} />
          {revealed ? <TextWidget text={card.title} maxLines={1} truncate="END" style={{ fontSize: 13, color: '#6B7280', marginTop: 8 }} /> : null}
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

      {hasFooter ? (
        revealed ? (
          <FlexWidget clickAction="HIDE" style={{ width: 'match_parent', height: 44, marginTop: 8, borderRadius: 14, backgroundColor: textCard || card.answer ? '#10B981' : '#FFFFFF2E', alignItems: 'center', justifyContent: 'center' }}>
            <TextWidget text={textCard ? 'Ön yüze dön' : answerText} style={{ fontSize: textCard ? 16 : 20, color: '#FFFFFF', fontWeight: 'bold' }} />
          </FlexWidget>
        ) : (
          <FlexWidget clickAction="REVEAL" style={{ width: 'match_parent', height: 44, marginTop: 8, borderRadius: 14, backgroundColor: t.accent as Hex, alignItems: 'center', justifyContent: 'center' }}>
            <TextWidget text="Cevabı göster" style={{ fontSize: 17, color: '#FFFFFF', fontWeight: 'bold' }} />
          </FlexWidget>
        )
      ) : null}
    </FlexWidget>
  );
}
