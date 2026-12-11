import { findWorldBadges } from '../services/worldBadges';
import { SvgUri } from 'react-native-svg';
import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const memory = new Map<string, string>();

const aliases: Record<string, string[]> = {
  'azamfc': ['Azam FC', 'Azam F.C.', 'Azam'],
  'pkrsvayrieng': [
    'Preah Khan Reach Svay Rieng FC',
    'Svay Rieng FC',
    'Svay Rieng'
  ],
  'kitcheesc': ['Kitchee SC', 'Kitchee'],
  'phnompenhcrown': [
    'Phnom Penh Crown FC',
    'Phnom Penh Crown'
  ],
  'gangwonfc': ['Gangwon FC', 'Gangwon'],
  'kuchingcityfc': ['Kuching City FC', 'Kuching FA'],
  'durbancity': ['Durban City FC', 'Durban City']
};

function clean(value: string) {
  return value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function normalize(value?: string) {
  if (!value) return undefined;
  const url = value.trim();
  if (url.startsWith('//')) return 'https:' + url;
  if (/^http:\/\//i.test(url)) {
    return url.replace(/^http:/i, 'https:');
  }
  return /^https:\/\//i.test(url) ? url : undefined;
}

async function json(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(url, {
      signal: controller.signal
    });

    return response.ok ? await response.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function* alternativeBadges(name: string) {
  const names = Array.from(new Set([
    ...(aliases[clean(name)] || []),
    name,
    name.replace(/\s+(FC|SC|CF|AC)$/i, '')
  ])).filter(Boolean);

  const validNames = names.map(clean);

  for (const query of names) {
    const data = await json(
      'https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=' +
      encodeURIComponent(query)
    );

    const teams = Array.isArray(data?.teams)
      ? data.teams : [];

    for (const team of teams) {
      if (team.strSport !== 'Soccer') continue;

      if (!validNames.includes(clean(team.strTeam || '')) &&
          !validNames.includes(clean(team.strTeamShort || ''))) {
        continue;
      }

      const badge = normalize(
        team.strBadge || team.strTeamBadge
      );

      if (badge) yield badge;
    }
  }

  for (const query of names) {
    for (const language of ['en', 'es']) {
      const data = await json(
        'https://' + language +
        '.wikipedia.org/w/api.php?action=query' +
        '&format=json&redirects=1&origin=*' +
        '&prop=pageimages|description' +
        '&piprop=thumbnail&pithumbsize=256' +
        '&titles=' + encodeURIComponent(query)
      );

      const pages = Object.values(
        data?.query?.pages || {}
      ) as any[];

      for (const page of pages) {
        const description = String(page.description || '');

        if (!/football club|soccer club|club de f.tbol/i.test(description)) {
          continue;
        }

        const badge = normalize(page.thumbnail?.source);
        if (badge) yield badge;
      }
    }
  }
}

type Props = {
  url?: string;
  name?: string;
  teamId?: string;
  source?: string;
  size?: number;
};

export default function TeamBadge(props: Props) {
  const localBadges: Record<string, number> = {
    duklapragueii: require('../../assets/team-badges/dukla-praha.png'),
    duklapragueb: require('../../assets/team-badges/dukla-praha.png'),
    duklaprahab: require('../../assets/team-badges/dukla-praha.png'),
    fkduklaprahab: require('../../assets/team-badges/dukla-praha.png'),
    fkduklaprague: require('../../assets/team-badges/dukla-praha.png'),
    duklapraha: require('../../assets/team-badges/dukla-praha.png'),
    duklaprague: require('../../assets/team-badges/dukla-praha.png'),
    fkduklapraha: require('../../assets/team-badges/dukla-praha.png'),
  };

  const localBadge = localBadges[clean(props.name || '')];

  if (localBadge) {
    return (
      <Image
        source={localBadge}
        style={{
          width: props.size || 40,
          height: props.size || 40
        }}
        resizeMode="contain"
      />
    );
  }

  const identity = [
    props.name, props.teamId, props.source, props.url
  ].join('|');

  return <BadgeLoader key={identity} {...props} />;
}

function BadgeLoader({
  url,
  name = '',
  teamId,
  source,
  size = 40
}: Props) {
  const [uri, setUri] = useState<string>();
  const [failed, setFailed] = useState<string[]>([]);
  const cacheKey = '@golflash/badge-v3/' +
    (source || '') + '/' + (teamId || clean(name));

  useEffect(() => {
    let active = true;

    async function load() {
      const saved = await AsyncStorage.getItem(cacheKey)
        .catch(() => null);

      const candidates = [
        memory.get(cacheKey),
        saved || undefined,
        normalize(url),
        source === 'ESPN' && teamId
          ? 'https://a.espncdn.com/i/teamlogos/soccer/500/' +
            teamId + '.png'
          : undefined
      ];

      for (const candidate of candidates) {
        if (!active) return;

        if (candidate && !failed.includes(candidate)) {
          setUri(candidate);
          return;
        }
      }

      if (!name) return;

      for (const badge of findWorldBadges(name)) {
        if (!active) return;

        if (!failed.includes(badge)) {
          setUri(badge);
          return;
        }
      }

      for await (const badge of alternativeBadges(name)) {
        if (!active) return;

        if (!failed.includes(badge)) {
          setUri(badge);
          return;
        }
      }
    }

    load().catch(() => {});

    return () => {
      active = false;
    };
  }, [failed, cacheKey, name, teamId, source, url]);

  return (
    <View style={{
      width: size,
      height: size,
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      {uri && /\.svg(?:\?|$)/i.test(uri) ? (
        <SvgUri
          key={uri}
          uri={uri}
          width={size}
          height={size}
          onError={() => {
            memory.delete(cacheKey);
            AsyncStorage.removeItem(cacheKey)
              .catch(() => {});
            setUri(undefined);
            setFailed(previous =>
              previous.includes(uri)
                ? previous
                : [...previous, uri]
            );
          }}
        />
      ) : uri ? (
        <Image
          key={uri}
          source={{ uri }}
          style={{ width: size, height: size }}
          resizeMode="contain"
          accessibilityLabel={'Escudo de ' + name}
          onLoad={() => {
            memory.set(cacheKey, uri);

            AsyncStorage.setItem(cacheKey, uri)
              .catch(() => {});
          }}
          onError={() => {
            memory.delete(cacheKey);

            AsyncStorage.removeItem(cacheKey)
              .catch(() => {});

            setUri(undefined);

            setFailed(previous =>
              previous.includes(uri)
                ? previous
                : [...previous, uri]
            );
          }}
        />
      ) : (
        <Ionicons
          name="shield-outline"
          size={size * 0.65}
          color="#9CA3AF"
        />
      )}
    </View>
  );
}