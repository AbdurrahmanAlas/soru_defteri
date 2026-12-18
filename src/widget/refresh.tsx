import React from 'react';
import { Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { Settings, getOffset } from '../storage';
import { Question, loadQuestions } from '../questions';
import { dayOf } from '../dates';
import { thumbDataUri } from '../images';
import { widgetCard } from '../plan';
import { TodayWidget } from './TodayWidget';
import { FormulaWidget } from './FormulaWidget';

/** Formül widget'ının çizimi (uygulama ve arka plan koşusu ortak kullanır). */
export function renderFormula(all: Question[], settings: Settings, offset: number, widthDp: number, heightDp: number) {
  const { card, index, total } = widgetCard(all, settings, Date.now(), offset);
  return <FormulaWidget card={card} image={thumbDataUri(card?.thumb ?? null)} index={index} total={total} settings={settings} widthDp={widthDp} heightDp={heightDp} />;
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
    const offset = await getOffset();
    await requestWidgetUpdate({
      widgetName: 'FormulaWidget',
      renderWidget: (info) => renderFormula(all, settings, offset, info.width, info.height),
    });
  } catch {}
}
