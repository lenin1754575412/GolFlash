import { Alert, Linking } from 'react-native';

/** Abre únicamente enlaces HTTPS válidos y muestra un mensaje si no se puede. */
export async function openExternalLink(url?: string): Promise<void> {
  if (!url || !/^https:\/\//i.test(url)) {
    Alert.alert(
      'Enlace no disponible',
      'Esta fuente no proporcionó un enlace válido.',
    );
    return;
  }

  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(
      'No se pudo abrir',
      'Comprueba tu conexión e inténtalo de nuevo.',
    );
  }
}
