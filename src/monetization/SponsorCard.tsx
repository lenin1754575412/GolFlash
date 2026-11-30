import React from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  Text,
  View,
} from 'react-native';

import { SPONSORS, type SponsorPlacement } from './sponsors';

export default function SponsorCard({
  placement,
}: {
  placement: SponsorPlacement;
}) {
  const sponsor = SPONSORS.find(
    item => item.active && item.placements.includes(placement),
  );

  if (!sponsor) return null;

  const openSponsor = async () => {
    if (!/^https:\/\/.+/i.test(sponsor.url)) {
      Alert.alert('GolFlash', 'El enlace del patrocinador no es válido.');
      return;
    }

    try {
      await Linking.openURL(sponsor.url);
    } catch {
      Alert.alert('GolFlash', 'No se pudo abrir el enlace.');
    }
  };

  return (
    <View
      style={{
        marginHorizontal: 14,
        marginBottom: 13,
        padding: 14,
        borderRadius: 16,
        backgroundColor: '#1D3023',
        borderWidth: 1,
        borderColor: '#456C3D',
      }}
    >
      <Text
        style={{
          color: '#A6E66A',
          fontSize: 10,
          fontWeight: '900',
          letterSpacing: 1.2,
          marginBottom: 8,
        }}
      >
        CONTENIDO PATROCINADO
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {sponsor.imageUrl ? (
          <Image
            source={{ uri: sponsor.imageUrl }}
            style={{
              width: 58,
              height: 58,
              borderRadius: 10,
              backgroundColor: '#263B2B',
            }}
            resizeMode="contain"
          />
        ) : null}

        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 15,
              fontWeight: '800',
            }}
          >
            {sponsor.brand}
          </Text>

          <Text
            style={{
              color: '#C3D0C3',
              fontSize: 12,
              lineHeight: 18,
              marginTop: 4,
            }}
          >
            {sponsor.description}
          </Text>

          <Pressable
            onPress={openSponsor}
            style={{
              alignSelf: 'flex-start',
              backgroundColor: '#83E442',
              paddingHorizontal: 13,
              paddingVertical: 8,
              borderRadius: 9,
              marginTop: 10,
            }}
          >
            <Text
              style={{
                color: '#14200F',
                fontSize: 12,
                fontWeight: '900',
              }}
            >
              {sponsor.cta || 'Conocer más'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
