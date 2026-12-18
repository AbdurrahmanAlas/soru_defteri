import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { bumpOffset, getOffset, loadSettings } from '../storage';
import { reloadQuestions } from '../questions';
import { dayOf } from '../dates';
import { TodayWidget } from './TodayWidget';
import { renderFormula } from './refresh';

/** Widget'lar ayrı bir arka plan koşusunda çalışır: veriyi her seferinde diskten okur. */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const name = props.widgetInfo.widgetName;
  if (props.widgetAction === 'WIDGET_DELETED') return;

  if (name === 'FormulaWidget') {
    if (props.widgetAction === 'WIDGET_CLICK') {
      if (props.clickAction === 'NEXT') await bumpOffset(1);
      else if (props.clickAction === 'PREV') await bumpOffset(-1);
      else return;
    }
    const [settings, all, offset] = await Promise.all([loadSettings(), reloadQuestions(), getOffset()]);
    props.renderWidget(renderFormula(all, settings, offset, props.widgetInfo.width, props.widgetInfo.height));
    return;
  }

  if (name === 'TodayWidget') {
    if (props.widgetAction === 'WIDGET_CLICK') return;
    const [settings, all] = await Promise.all([loadSettings(), reloadQuestions()]);
    props.renderWidget(<TodayWidget all={all} settings={settings} today={dayOf()} />);
  }
}
