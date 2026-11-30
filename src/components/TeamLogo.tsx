import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGolTheme, gfColor, gfStyle } from '../services/globalTheme';

type TeamLogoProps = {
  url?: string;
  size?: number;
};

/** Escudo de equipo con alternativa visual cuando la fuente no tiene imagen. */
export default function TeamLogo({ url, size = 32 }: TeamLogoProps) {
  const isDark = useGolTheme();

  if (url && /^https:\/\//.test(url)) {
    return (
      <Image
        source={{ uri: url }}
        style={gfStyle({ width: size, height: size }, isDark)}
        resizeMode="contain"
        accessibilityLabel="Escudo del equipo"
      />
    );
  }

  return (
    <View style={gfStyle([styles.emptyLogo, { width: size, height: size }], isDark)}>
      <Ionicons
        name="shield-outline"
        size={size * 0.62}
        color={gfColor('#ABABAB', isDark, 'text')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  emptyLogo: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
