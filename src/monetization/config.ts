/**
 * Configuracion publica de monetizacion de GolFlash.
 *
 * Las claves publicas de RevenueCat se obtienen desde su panel.
 * Los IDs de AdMob se obtienen desde AdMob.
 * Durante el desarrollo se usan anuncios de prueba de Google.
 */

export const PREMIUM_ENTITLEMENT_ID = 'golflash_premium';

// Reemplaza con la clave PUBLICA de Android de RevenueCat.
// Debe comenzar con goog_. Nunca coloques aqui una clave secreta de servidor.
export const REVENUECAT_ANDROID_API_KEY =
  'goog_REPLACE_WITH_YOUR_REVENUECAT_ANDROID_PUBLIC_KEY';

// Solo si mas adelante publicas tambien para iOS.
export const REVENUECAT_IOS_API_KEY =
  'appl_REPLACE_WITH_YOUR_REVENUECAT_IOS_PUBLIC_KEY';

// Mantener true mientras desarrollas y pruebas.
// Antes de publicar, cambia a false y coloca tu ID real de unidad Banner.
export const ADMOB_USE_TEST_ADS = true;

// Ejemplo de formato: ca-app-pub-1234567890123456/1234567890
// No inventes este ID: copialo desde tu cuenta de AdMob.
export const ADMOB_BANNER_AD_UNIT_ID = '';
