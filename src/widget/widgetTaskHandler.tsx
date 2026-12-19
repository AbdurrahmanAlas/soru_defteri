import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { bumpOffset, getOffset, getReveal, loadSettings, setReveal } from '../storage';
import { widgetCard } from '../plan';
import { reloadQuestions } from '../questions';
import { dayOf } from '../dates';
import { TodayWidget } from './TodayWidget';
import { renderFormula } from './refresh';

/** Widget'lar ayrı bir arka plan koşusunda çalışır: veriyi her seferinde diskten okur. */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const name = props.widgetInfo.widgetName;
  if (props.widgetAction === 'WIDGET_DELETED') return;

  if (name === 'FormulaWidget') {
    const [settings, all] = await Promise.all([loadSettings(), reloadQuestions()]);
    if (props.widgetAction === 'WIDGET_CLICK') {
      const a = props.clickAction;
      if (a === 'NEXT' || a === 'PREV') { await bumpOffset(a === 'NEXT' ? 1 : -1); await setReveal(null); }
      else if (a === 'REVEAL') {
        // O an ekrandaki sorunun cevabı açılır
        const { card } = widgetCard(all, settings, Date.now(), await getOffset());
        await setReveal(card?.id ?? null);
      } else if (a === 'HIDE') await setReveal(null);
      else return;
    }
    const [offset, reveal] = await Promise.all([getOffset(), getReveal()]);
    props.renderWidget(renderFormula(all, settings, offset, reveal, props.widgetInfo.width, props.widgetInfo.height));
    return;
  }

  if (name === 'TodayWidget') {
    if (props.widgetAction === 'WIDGET_CLICK') return;
    const [settings, all] = await Promise.all([loadSettings(), reloadQuestions()]);
    props.renderWidget(<TodayWidget all={all} settings={settings} today={dayOf()} />);
  }
}
