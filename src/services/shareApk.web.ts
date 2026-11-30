import { Linking } from 'react-native';

export async function shareGolFlash() {
  await Linking.openURL(
    'https://github.com/lenin1754575412/GolFlash/releases/latest'
  );
}