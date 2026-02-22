import Constants from 'expo-constants';

/**
 * Fetches TURN server credentials from Metered.ca REST API
 * More secure than hardcoding credentials in the app
 */
export async function getTurnServers(): Promise<RTCIceServer[]> {
  try {
    // Expo reliably exposes EXPO_PUBLIC_* vars at runtime/build time.
    // Keep legacy/fallback lookups to avoid breaking existing local setups.
    const apiKey =
      process.env.EXPO_PUBLIC_METERED_API_KEY ||
      process.env.METERED_API_KEY ||
      (Constants?.expoConfig?.extra as { meteredApiKey?: string } | undefined)?.meteredApiKey;

    if (!apiKey) {
      console.warn(
        '[TURN] No Metered API key found (EXPO_PUBLIC_METERED_API_KEY / METERED_API_KEY / expo.extra.meteredApiKey). Falling back to public STUN.'
      );
      return [{ urls: 'stun:stun.l.google.com:19302' }];
    }

    console.log('[TURN] Fetching credentials from Metered.ca API...');
    const response = await fetch(
      `https://gsypharma.metered.live/api/v1/turn/credentials?apiKey=${apiKey}`
    );

    if (!response.ok) {
      throw new Error(`TURN API responded with ${response.status}: ${response.statusText}`);
    }

    const iceServers = await response.json();
    console.log('[TURN] Successfully fetched TURN credentials:', {
      serverCount: iceServers.length,
      hasTurn: iceServers.some((s: RTCIceServer) => s.urls?.includes('turn')),
      hasStun: iceServers.some((s: RTCIceServer) => s.urls?.includes('stun'))
    });

    return iceServers;
  } catch (error) {
    console.error('[TURN] Failed to fetch TURN credentials:', error);
    // Fallback to public STUN if API fails
    return [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ];
  }
}
