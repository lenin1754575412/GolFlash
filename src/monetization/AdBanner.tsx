import React from 'react';
import { Platform, View } from 'react-native';
import {
  BannerAd,
  BannerAdSize,
  TestIds,
} from 'react-native-google-mobile-ads';

import { useMonetization } from './MonetizationProvider';
import {
  ADMOB_BANNER_AD_UNIT_ID,
  ADMOB_USE_TEST_ADS,
} from './config';

export default function AdBanner() {
  const { isPremium, adsReady, billingLoading } = useMonetization();

  if (Platform.OS === 'web') return null;
  if (isPremium || !adsReady || billingLoading) return null;

  const unitId = ADMOB_USE_TEST_ADS
    ? TestIds.BANNER
    : ADMOB_BANNER_AD_UNIT_ID;

  if (!unitId) return null;

  return (
    <View
      style={{
        minHeight: 54,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#101710',
        paddingVertical: 2,
      }}
    >
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.BANNER}
      />
    </View>
  );
}
