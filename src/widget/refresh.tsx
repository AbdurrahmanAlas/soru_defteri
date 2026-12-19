import React from 'react';
import { Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { Settings, getOffset, getReveal } from '../storage';
import { Question, loadQuestions } from '../questions';
import { dayOf } from '../dates';
import { thumbDataUri } from '../images';
import { widgetCard } from '../plan';
import { TodayWidget } from './TodayWidget';
import { FormulaWidget } from './FormulaWidget';

/** Büyük soru widget'ının çizimi (uygulama ve arka plan koşusu ortak kullanır). */
export function renderFormula(all: Question[], settings: Settings, offset: number, revealId: string | null, widthDp: number, heightDp: number) {
  const { card, index, total } = widgetCard(all, settings, Date.now(), offset);
  const revealed = !!card && card.id === revealId;
  // Eski sorularda widget kopyası yoksa asıl fotoğraf kullanılır
  const image = thumbDataUri(card ? card.thumb ?? card.image : null);
  const solution = revealed ? thumbDataUri(card?.solutionImage ?? null) : null;
  return <FormulaWidget card={card} image={image} solution={solution} revealed={revealed} index={index} total={total} settings={settings} widthDp={widthDp} heightDp={heightDp} />;
}

export async function refreshWidgets(settings: Settings) {
  if (Platform.OS !== 'android') return;
  const all = await loadQuestions();
  try {
    await requestWidgetUpdate({
      widgetName: 'TodayWidget',
      renderWidget: () => <TodayWidget all={all} settings={settings} today={dayOf()} />,
    });
  } catch {}
  try {
    const [offset, reveal] = await Promise.all([getOffset(), getReveal()]);
    await requestWidgetUpdate({
      widgetName: 'FormulaWidget',
      renderWidget: (info) => renderFormula(all, settings, offset, reveal, info.width, info.height),
    });
  } catch {}
}
