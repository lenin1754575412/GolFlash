import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import Purchases, {
  type CustomerInfo,
  type PurchasesPackage,
} from 'react-native-purchases';
import mobileAds, { AdsConsent } from 'react-native-google-mobile-ads';

import {
  PREMIUM_ENTITLEMENT_ID,
  REVENUECAT_ANDROID_API_KEY,
  REVENUECAT_IOS_API_KEY,
} from './config';

type MonetizationContextValue = {
  isPremium: boolean;
  adsReady: boolean;
  billingConfigured: boolean;
  billingLoading: boolean;
  packages: PurchasesPackage[];
  buy: (item: PurchasesPackage) => Promise<boolean>;
  restore: () => Promise<boolean>;
  refreshBilling: () => Promise<void>;
};

const MonetizationContext =
  createContext<MonetizationContextValue | undefined>(undefined);

let purchasesConfigured = false;

function hasPremium(info: CustomerInfo): boolean {
  return typeof info.entitlements.active[PREMIUM_ENTITLEMENT_ID] !== 'undefined';
}

function getPlatformApiKey(): string {
  if (Platform.OS === 'android') return REVENUECAT_ANDROID_API_KEY;
  if (Platform.OS === 'ios') return REVENUECAT_IOS_API_KEY;
  return '';
}

function isConfiguredKey(value: string): boolean {
  return Boolean(value) && !value.includes('REPLACE_WITH');
}

export function MonetizationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isPremium, setIsPremium] = useState(false);
  const [adsReady, setAdsReady] = useState(false);
  const [billingConfigured, setBillingConfigured] = useState(false);
  const [billingLoading, setBillingLoading] = useState(false);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);

  // UMP actualiza y solicita el consentimiento antes de inicializar AdMob.
  useEffect(() => {
    let alive = true;

    const startAds = async () => {
      if (Platform.OS === 'web') return;

      try {
        const consent = await AdsConsent.gatherConsent();

        if (!alive) return;

        if (consent.canRequestAds) {
          await mobileAds().initialize();
          if (alive) setAdsReady(true);
        }
      } catch (error) {
        console.warn('[GolFlash] No se pudo inicializar AdMob:', error);
      }
    };

    void startAds();

    return () => {
      alive = false;
    };
  }, []);

  // RevenueCat verifica la suscripcion real; no se confia en un booleano local.
  useEffect(() => {
    let alive = true;
    let listener: ((info: CustomerInfo) => void) | null = null;

    const apiKey = getPlatformApiKey().trim();

    if (!isConfiguredKey(apiKey)) {
      setBillingLoading(false);
      return () => {
        alive = false;
      };
    }

    setBillingLoading(true);

    const initializePurchases = async () => {
      try {
        if (!purchasesConfigured) {
          if (__DEV__) {
            Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
          }

          Purchases.configure({ apiKey });
          purchasesConfigured = true;
        }

        if (alive) setBillingConfigured(true);

        listener = (info: CustomerInfo) => {
          if (alive) setIsPremium(hasPremium(info));
        };

        Purchases.addCustomerInfoUpdateListener(listener);

        const [customerInfo, offerings] = await Promise.all([
          Purchases.getCustomerInfo(),
          Purchases.getOfferings(),
        ]);

        if (!alive) return;

        setIsPremium(hasPremium(customerInfo));
        setPackages(offerings.current?.availablePackages ?? []);
      } catch (error) {
        console.warn('[GolFlash] Error al iniciar RevenueCat:', error);
        if (alive) setPackages([]);
      } finally {
        if (alive) setBillingLoading(false);
      }
    };

    void initializePurchases();

    return () => {
      alive = false;
      if (listener) {
        Purchases.removeCustomerInfoUpdateListener(listener);
      }
    };
  }, []);

  const buy = useCallback(async (item: PurchasesPackage) => {
    const result = await Purchases.purchaseStoreProduct(item.product);
    const active = hasPremium(result.customerInfo);
    setIsPremium(active);
    return active;
  }, []);

  const restore = useCallback(async () => {
    const customerInfo = await Purchases.restorePurchases();
    const active = hasPremium(customerInfo);
    setIsPremium(active);
    return active;
  }, []);

  const refreshBilling = useCallback(async () => {
    if (!billingConfigured) return;

    setBillingLoading(true);
    try {
      const [customerInfo, offerings] = await Promise.all([
        Purchases.getCustomerInfo(),
        Purchases.getOfferings(),
      ]);

      setIsPremium(hasPremium(customerInfo));
      setPackages(offerings.current?.availablePackages ?? []);
    } finally {
      setBillingLoading(false);
    }
  }, [billingConfigured]);

  const value = useMemo(
    () => ({
      isPremium,
      adsReady,
      billingConfigured,
      billingLoading,
      packages,
      buy,
      restore,
      refreshBilling,
    }),
    [
      isPremium,
      adsReady,
      billingConfigured,
      billingLoading,
      packages,
      buy,
      restore,
      refreshBilling,
    ],
  );

  return (
    <MonetizationContext.Provider value={value}>
      {children}
    </MonetizationContext.Provider>
  );
}

export function useMonetization(): MonetizationContextValue {
  const context = useContext(MonetizationContext);

  if (!context) {
    throw new Error(
      'useMonetization debe usarse dentro de MonetizationProvider.',
    );
  }

  return context;
}
