import React from 'react';
import {
  View,
  Text,
  Pressable,
  Linking,
  Alert,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import {
  useGolTheme,
  gfStyle,
  gfColor,
} from '../services/globalTheme';

const channels = [
  {
    name: 'UEFA TV',
    description: 'Contenido oficial UEFA',
    url: 'https://www.uefa.tv/',
  },
  {
    name: 'FIFA',
    description: 'Canal oficial de futbol',
    url: 'https://www.youtube.com/@fifa',
  },
  {
    name: 'L1 MAX',
    description: 'Futbol peruano',
    url: 'https://www.l1max.com/es',
  },
];

export default function TVPlayer() {

  const dark = useGolTheme();

  async function openChannel(url: string) {

    try {

      await Linking.openURL(url);

    } catch {

      Alert.alert(
        'GolFlash TV',
        'No se pudo abrir la plataforma.'
      );
    }
  }

  return (

    <View style={gfStyle(s.card, dark)}>

      <View style={s.header}>

        <Ionicons
          name="tv-outline"
          size={28}
          color={gfColor('#8BDD4B', dark)}
        />

        <Text style={gfStyle(s.title, dark)}>
          GOLFLASH TV
        </Text>

      </View>

      <Text style={gfStyle(s.description, dark)}>
        Plataformas oficiales de futbol
      </Text>

      {channels.map(channel => (

        <Pressable
          key={channel.name}
          style={gfStyle(s.channel, dark)}
          onPress={() => openChannel(channel.url)}
        >

          <Ionicons
            name="play-circle-outline"
            size={34}
            color={gfColor('#8BDD4B', dark)}
          />

          <View style={{ flex: 1 }}>

            <Text style={gfStyle(s.name, dark)}>
              {channel.name}
            </Text>

            <Text style={gfStyle(s.description, dark)}>
              {channel.description}
            </Text>

          </View>

          <Ionicons
            name="open-outline"
            size={20}
            color={gfColor('#8BDD4B', dark)}
          />

        </Pressable>

      ))}

      <Text style={gfStyle(s.description, dark)}>
        La disponibilidad depende de la plataforma,
        tu pais y tu conexion a Internet.
      </Text>

    </View>
  );
}

const s = StyleSheet.create({

  card: {
    backgroundColor: '#151D18',
    borderRadius: 18,
    padding: 15,
    gap: 13,
    marginBottom: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  title: {
    color: '#8BDD4B',
    fontSize: 19,
    fontWeight: '900',
  },

  description: {
    color: '#ABABAB',
    fontSize: 12,
    lineHeight: 19,
  },

  channel: {
    backgroundColor: '#263029',
    padding: 15,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  name: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

});