import { Platform, Alert } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const APK_URL =
  'https://github.com/lenin1754575412/GolFlash/releases/latest/download/GolFlash.apk';

let sharing = false;

export async function shareGolFlash() {

  if (sharing) return;

  if (Platform.OS !== 'android') {
    Alert.alert('GolFlash', 'El APK es para Android.');
    return;
  }

  sharing = true;

  try {

    if (!(await Sharing.isAvailableAsync())) {
      throw new Error('Compartir no disponible.');
    }

    Alert.alert(
      'GolFlash',
      'Preparando el archivo APK para compartir.'
    );

    const destination = new File(
      Paths.cache,
      'GolFlash.apk'
    );

    if (destination.exists) {
      destination.delete();
    }

    const apk = await File.downloadFileAsync(
      APK_URL,
      destination
    );

    if (!apk.exists || !apk.size) {
      throw new Error('Descarga incompleta.');
    }

    await Sharing.shareAsync(apk.uri, {
      mimeType: 'application/vnd.android.package-archive',
      dialogTitle: 'Compartir GolFlash APK',
    });

  } catch (error) {

    Alert.alert(
      'GolFlash',
      'No se pudo compartir el APK. Comprueba tu conexion y que exista una version publicada.'
    );

  } finally {

    sharing = false;

  }
}