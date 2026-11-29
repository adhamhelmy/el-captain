import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * app.json, plus the runtime version, which depends on where the app runs:
 * - Store builds (eas.json sets EL_CAPTAIN_STORE=1) follow the app version, so an update only reaches builds it was made for.
 * - Otherwise it stays pinned to the Expo SDK, which is what Expo Go accepts: partners test updates on the "partners" branch in Expo Go.
 */
export default function appConfig({ config }: ConfigContext): ExpoConfig {
  return {
    ...(config as ExpoConfig),
    runtimeVersion: process.env.EL_CAPTAIN_STORE === '1' ? { policy: 'appVersion' } : 'exposdk:58.0.0',
  };
}
