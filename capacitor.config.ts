import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Determine if building for a remote production environment (e.g., Render HTTPS backend).
 * Production mode is triggered when:
 *   1. NODE_ENV === 'production' OR
 *   2. CAPACITOR_ENV === 'production' OR
 *   3. VITE_API_BASE_URL starts with 'https://' (and does not target localhost)
 * When in production mode:
 *   - cleartext traffic is strictly disabled (cleartext: false)
 *   - mixed-content is strictly disabled (allowMixedContent: false)
 *   - WebView debugging is disabled (webContentsDebuggingEnabled: false)
 * In local development:
 *   - cleartext and mixed-content are permitted to support local ADB reverse loopbacks
 */
const isProduction =
  process.env.NODE_ENV === 'production' ||
  process.env.CAPACITOR_ENV === 'production' ||
  (typeof process.env.VITE_API_BASE_URL === 'string' &&
    process.env.VITE_API_BASE_URL.startsWith('https://') &&
    !process.env.VITE_API_BASE_URL.includes('localhost'));

const config: CapacitorConfig = {
  appId: 'com.atithi.thegatekeeper',
  appName: 'ATITHI — THE GATEKEEPER',
  webDir: 'dist',
  backgroundColor: '#FFFFFF',
  server: {
    androidScheme: isProduction ? 'https' : 'http',
    hostname: 'localhost',
    cleartext: !isProduction,
  },
  android: {
    allowMixedContent: !isProduction,
    captureInput: true,
    webContentsDebuggingEnabled: !isProduction,
    backgroundColor: '#FFFFFF',
  },
};

export default config;
