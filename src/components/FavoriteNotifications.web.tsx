import React from 'react';
import { View, Text } from 'react-native';

export default function FavoriteNotifications(
  props: { testVisible?: boolean }
) {
  if (!props.testVisible) return null;

  return (
    <View style={{ padding: 14 }}>
      <Text style={{ color: '#83BC65' }}>
        Los avisos nativos estan disponibles
        en la aplicacion Android compatible.
      </Text>
    </View>
  );
}