import React from 'react';
import {
  View,
  Text,
  Pressable,
  Linking,
  StyleSheet
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

const channels = [
  {
    name: 'FIFA',
    url: 'https://www.youtube.com/@fifa'
  },
  {
    name: 'UEFA TV',
    url: 'https://www.uefa.tv/'
  },
  {
    name: 'L1 MAX',
    url: 'https://www.l1max.com/es'
  }
];

export default function TVPlayer() {

  return (
    <View style={s.card}>

      <Ionicons
        name="tv-outline"
        size={42}
        color="#83E442"
      />

      <Text style={s.title}>
        GOLFLASH TV
      </Text>

      <Text style={s.info}>
        Plataformas deportivas oficiales
      </Text>

      {channels.map(channel => (

        <Pressable
          key={channel.name}
          style={s.button}
          onPress={() => {
            Linking.openURL(channel.url)
              .catch(() => {});
          }}
        >

          <Ionicons
            name="play-circle-outline"
            size={25}
            color="#83E442"
          />

          <Text style={s.name}>
            {channel.name}
          </Text>

          <Ionicons
            name="open-outline"
            size={20}
            color="#83E442"
          />

        </Pressable>

      ))}

      <Text style={s.info}>
        Disponibilidad segun tu dispositivo y pais.
      </Text>

    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: '#17251A',
    borderRadius: 18,
    padding: 20,
    gap: 15,
    alignItems: 'center'
  },
  title: {
    color: '#83E442',
    fontSize: 22,
    fontWeight: '800'
  },
  info: {
    color: '#BBBBBB',
    fontSize: 13,
    textAlign: 'center'
  },
  button: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    backgroundColor: '#25382A',
    gap: 12
  },
  name: {
    color: '#FFFFFF',
    flex: 1,
    fontWeight: '700'
  }
});