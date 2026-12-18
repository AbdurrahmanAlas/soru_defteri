import React from 'react';
import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';
import { Question } from '../questions';
import { Settings } from '../storage';
import { themeOf } from '../theme';
import { subjectEmoji } from '../subjects';

type Hex = `#${string}`;

function Arrow({ label, action }: { label: string; action: 'PREV' | 'NEXT' }) {
  return (
    <FlexWidget clickAction={action} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF2E', alignItems: 'center', justifyContent: 'center' }}>
      <TextWidget text={label} style={{ fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' }} />
    </FlexWidget>
  );
}

/**
 * Formül widget'ı: kartın başlığı ve formül resmi. Kart, ayarlanan aralıkta kendiliğinden değişir;
 * oklarla ileri/geri gidilir. Resme dokununca uygulama açılır.
 * `image` = kartın küçük kopyasının data: adresi (images.ts thumbDataUri).
 */
export function FormulaWidget({ card, image, index, total, settings, widthDp = 300, heightDp = 200 }: {
  card: Question | null; image: string | null; index: number; total: number; settings: Settings; widthDp?: number; heightDp?: number;
}) {
  const t = themeOf(settings.theme);
  const bg = { backgroundGradient: { from: t.bg1 as Hex, to: t.bg2 as Hex, orientation: 'TL_BR' as const } };
  if (!card) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ height: 'match_parent', width: 'match_parent', borderRadius: 24, padding: 16, justifyContent: 'center', alignItems: 'center', ...bg }}>
        <TextWidget text="🧮 Formül kartı yok" style={{ fontSize: 16, color: '#FFFFFF', fontWeight: 'bold' }} />
        <TextWidget text="Soru ekle → Formül kartı ile ilk kartını ekle" style={{ fontSize: 12, color: '#FFFFFFB3', marginTop: 4 }} />
      </FlexWidget>
    );
  }
  const imgW = Math.max(60, widthDp - 24);
  const imgH = Math.max(40, heightDp - 70);
  return (
    <FlexWidget style={{ height: 'match_parent', width: 'match_parent', borderRadius: 24, padding: 12, ...bg }}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent' }}>
        <FlexWidget clickAction="OPEN_APP" style={{ flex: 1 }}>
          <TextWidget text={`${subjectEmoji(card.subject)} ${card.title || card.topic || card.subject}`} maxLines={1} truncate="END" style={{ fontSize: 15, color: '#FFFFFF', fontWeight: 'bold' }} />
          <TextWidget text={`${card.subject} · ${index + 1}/${total}`} style={{ fontSize: 11, color: '#FFFFFFAA' }} />
        </FlexWidget>
        <Arrow label="‹" action="PREV" />
        <FlexWidget style={{ width: 8 }} />
        <Arrow label="›" action="NEXT" />
      </FlexWidget>
      <FlexWidget clickAction="OPEN_APP" style={{ flex: 1, width: 'match_parent', marginTop: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderRadius: 14 }}>
        {image ? (
          <ImageWidget image={image as `data:image${string}`} imageWidth={imgW} imageHeight={imgH} radius={14} resizeMode="contain" />
        ) : (
          <TextWidget text="Resim yüklenemedi" style={{ fontSize: 12, color: '#333333' }} />
        )}
      </FlexWidget>
    </FlexWidget>
  );
}
