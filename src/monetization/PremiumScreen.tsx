import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { PurchasesPackage } from 'react-native-purchases';

import { useMonetization } from './MonetizationProvider';

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function PremiumScreen({ visible, onClose }: Props) {
  const {
    isPremium,
    billingConfigured,
    billingLoading,
    packages,
    buy,
    restore,
    refreshBilling,
  } = useMonetization();

  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');

  const purchase = async (item: PurchasesPackage) => {
    setBusy(item.identifier);
    setMessage('');

    try {
      const activated = await buy(item);
      setMessage(
        activated
          ? '¡GolFlash Premium está activo! Ya no verás los banners de AdMob.'
          : 'La compra terminó, pero el acceso Premium aún no aparece. Actualiza el estado o restaura la compra.',
      );
    } catch (error) {
      const cancelled = Boolean(
        (error as { userCancelled?: boolean })?.userCancelled,
      );

      if (!cancelled) {
        setMessage(
          'No se pudo completar la compra. Comprueba Google Play y vuelve a intentarlo.',
        );
      }
    } finally {
      setBusy('');
    }
  };

  const restorePurchases = async () => {
    setBusy('restore');
    setMessage('');

    try {
      const restored = await restore();
      setMessage(
        restored
          ? 'Tu suscripción Premium fue restaurada.'
          : 'No encontramos una suscripción activa en esta cuenta de Google Play.',
      );
    } catch {
      setMessage(
        'No se pudieron restaurar las compras. Inténtalo nuevamente.',
      );
    } finally {
      setBusy('');
    }
  };

  const refresh = async () => {
    setBusy('refresh');
    setMessage('');

    try {
      await refreshBilling();
      setMessage('Estado de Premium actualizado.');
    } catch {
      setMessage('No se pudo consultar RevenueCat en este momento.');
    } finally {
      setBusy('');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: '#101710',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 19,
            paddingVertical: 17,
            borderBottomWidth: 1,
            borderBottomColor: '#2B382C',
          }}
        >
          <Pressable onPress={onClose} style={{ padding: 5, marginRight: 12 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 25 }}>‹</Text>
          </Pressable>

          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 21,
              fontWeight: '800',
            }}
          >
            GolFlash Premium
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={{
            padding: 20,
            paddingBottom: 42,
          }}
        >
          <View
            style={{
              alignItems: 'center',
              paddingVertical: 23,
              paddingHorizontal: 18,
              borderRadius: 20,
              backgroundColor: '#1D3023',
              borderWidth: 1,
              borderColor: '#456C3D',
            }}
          >
            <Text style={{ fontSize: 42, color: '#83E442' }}>★</Text>
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 27,
                fontWeight: '900',
                marginTop: 7,
              }}
            >
              GOL<Text style={{ color: '#83E442' }}>FLASH</Text>
            </Text>
            <Text
              style={{
                color: '#C3D0C3',
                fontSize: 14,
                textAlign: 'center',
                marginTop: 8,
              }}
            >
              Tu fútbol, en tiempo real y sin banners publicitarios.
            </Text>
          </View>

          <Text
            style={{
              color: '#83E442',
              fontSize: 13,
              fontWeight: '900',
              letterSpacing: 1,
              marginTop: 25,
              marginBottom: 12,
            }}
          >
            BENEFICIO PREMIUM
          </Text>

          <View
            style={{
              backgroundColor: '#202820',
              borderRadius: 15,
              padding: 16,
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>
              ✓ Experiencia sin anuncios de AdMob
            </Text>
            <Text
              style={{
                color: '#B7C2B7',
                fontSize: 12,
                lineHeight: 19,
                marginTop: 7,
              }}
            >
              Tu suscripción ayuda a mantener y mejorar GolFlash. Las funciones
              gratuitas de resultados y favoritos siguen disponibles.
            </Text>
          </View>

          {billingLoading ? (
            <ActivityIndicator
              color="#83E442"
              size="large"
              style={{ marginTop: 28 }}
            />
          ) : null}

          {!billingLoading && isPremium ? (
            <View
              style={{
                marginTop: 22,
                padding: 17,
                borderRadius: 14,
                backgroundColor: '#1D3023',
                borderWidth: 1,
                borderColor: '#83E442',
              }}
            >
              <Text style={{ color: '#83E442', fontSize: 17, fontWeight: '900' }}>
                Premium activo
              </Text>
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 13,
                  marginTop: 7,
                  lineHeight: 19,
                }}
              >
                Gracias por apoyar GolFlash. Los banners publicitarios están
                desactivados en esta cuenta.
              </Text>

              <Pressable
                onPress={() => {
                  Linking.openURL('https://play.google.com/store/account/subscriptions')
                    .catch(() => setMessage('No se pudo abrir Google Play.'));
                }}
                style={{
                  padding: 13,
                  borderRadius: 10,
                  backgroundColor: '#83E442',
                  alignItems: 'center',
                  marginTop: 15,
                }}
              >
                <Text style={{ color: '#14200F', fontWeight: '900' }}>
                  Gestionar suscripción en Google Play
                </Text>
              </Pressable>
            </View>
          ) : null}

          {!billingLoading && !isPremium && !billingConfigured ? (
            <View
              style={{
                marginTop: 22,
                padding: 15,
                borderRadius: 13,
                backgroundColor: '#2A2A20',
              }}
            >
              <Text style={{ color: '#F2D27B', fontWeight: '800' }}>
                Falta configurar RevenueCat
              </Text>
              <Text
                style={{
                  color: '#E0D8C2',
                  fontSize: 12,
                  lineHeight: 19,
                  marginTop: 7,
                }}
              >
                Coloca la clave pública de Android en
                src/monetization/config.ts y configura el producto y el
                entitlement en el panel de RevenueCat.
              </Text>
            </View>
          ) : null}

          {!billingLoading && !isPremium && billingConfigured ? (
            <View style={{ marginTop: 22 }}>
              <Text
                style={{
                  color: '#83E442',
                  fontSize: 13,
                  fontWeight: '900',
                  letterSpacing: 1,
                  marginBottom: 12,
                }}
              >
                ELIGE TU PLAN
              </Text>

              {packages.length === 0 ? (
                <View
                  style={{
                    padding: 15,
                    borderRadius: 13,
                    backgroundColor: '#202820',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
                    No hay planes disponibles todavía.
                  </Text>
                  <Text
                    style={{
                      color: '#B7C2B7',
                      fontSize: 12,
                      lineHeight: 18,
                      marginTop: 6,
                    }}
                  >
                    Crea los productos de suscripción en Google Play Console,
                    vincúlalos en RevenueCat y publícalos en la oferta default.
                  </Text>
                  <Pressable
                    onPress={refresh}
                    style={{
                      backgroundColor: '#83E442',
                      padding: 12,
                      borderRadius: 9,
                      alignItems: 'center',
                      marginTop: 13,
                    }}
                  >
                    <Text style={{ color: '#14200F', fontWeight: '900' }}>
                      Actualizar planes
                    </Text>
                  </Pressable>
                </View>
              ) : (
                packages.map(item => (
                  <View
                    key={item.identifier}
                    style={{
                      backgroundColor: '#202820',
                      borderRadius: 14,
                      padding: 16,
                      marginBottom: 12,
                      borderWidth: 1,
                      borderColor: '#3A4A3A',
                    }}
                  >
                    <Text
                      style={{
                        color: '#FFFFFF',
                        fontSize: 16,
                        fontWeight: '900',
                      }}
                    >
                      {item.product.title || 'GolFlash Premium'}
                    </Text>
                    <Text
                      style={{
                        color: '#83E442',
                        fontSize: 22,
                        fontWeight: '900',
                        marginTop: 7,
                      }}
                    >
                      {item.product.priceString}
                    </Text>
                    {item.product.description ? (
                      <Text
                        style={{
                          color: '#B7C2B7',
                          fontSize: 12,
                          marginTop: 5,
                        }}
                      >
                        {item.product.description}
                      </Text>
                    ) : null}

                    <Pressable
                      disabled={Boolean(busy)}
                      onPress={() => void purchase(item)}
                      style={{
                        backgroundColor: '#83E442',
                        padding: 13,
                        borderRadius: 10,
                        alignItems: 'center',
                        marginTop: 14,
                        opacity: busy ? 0.6 : 1,
                      }}
                    >
                      {busy === item.identifier ? (
                        <ActivityIndicator color="#14200F" />
                      ) : (
                        <Text style={{ color: '#14200F', fontWeight: '900' }}>
                          Elegir este plan
                        </Text>
                      )}
                    </Pressable>
                  </View>
                ))
              )}
            </View>
          ) : null}

          {message ? (
            <Text
              style={{
                color: '#D9E8D4',
                fontSize: 13,
                lineHeight: 19,
                marginTop: 15,
                textAlign: 'center',
              }}
            >
              {message}
            </Text>
          ) : null}

          <Pressable
            disabled={!billingConfigured || Boolean(busy)}
            onPress={() => void restorePurchases()}
            style={{
              borderWidth: 1,
              borderColor: '#83E442',
              padding: 13,
              borderRadius: 10,
              alignItems: 'center',
              marginTop: 22,
              opacity: billingConfigured ? 1 : 0.45,
            }}
          >
            {busy === 'restore' ? (
              <ActivityIndicator color="#83E442" />
            ) : (
              <Text style={{ color: '#83E442', fontWeight: '800' }}>
                Restaurar compras
              </Text>
            )}
          </Pressable>

          <Text
            style={{
              color: '#929D92',
              fontSize: 11,
              lineHeight: 17,
              textAlign: 'center',
              marginTop: 18,
            }}
          >
            El precio, la duración y la renovación se muestran en la ventana de
            compra de Google Play. Las suscripciones se renuevan según las
            condiciones del plan hasta que las canceles desde Google Play.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
