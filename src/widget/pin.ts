import { Alert } from 'react-native';
import { requestPinWidget } from 'react-native-android-widget';

/** Telefonun "widget ekle" penceresini açar; desteklemiyorsa elle ekleme adımlarını gösterir. */
export async function addWidgetToHome(): Promise<void> {
  let ok = false;
  try {
    ok = await requestPinWidget({ widgetName: 'FormulaWidget' });
  } catch {
    ok = false;
  }
  if (!ok) {
    Alert.alert('Widget ekle', "Ana ekranda boş bir yere uzun bas → Widget'lar → Soru Defteri'ni seç ve “Kart ve cevap” widget'ını ana ekrana sürükle.");
  }
}
