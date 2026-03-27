import axios from 'axios';
import { config } from '../../../config/index.js';

const CLIENT_ID = config.icd.clientId;
const CLIENT_SECRET = config.icd.clientSecret;
const TOKEN_ENDPOINT = 'https://icdaccessmanagement.who.int/connect/token';
const SEARCH_ENDPOINT = 'https://id.who.int/icd/release/11/2024-01/mms/search';

let accessToken: string | null = null;
let tokenExpiry: number = 0;

/**
 * Fetches or refreshes the OAuth2 token from WHO ICD API
 */
async function getAccessToken(): Promise<string> {
  const now = Date.now();
  if (accessToken && now < tokenExpiry) {
    return accessToken;
  }

  try {
    const params = new URLSearchParams();
    params.append('client_id', CLIENT_ID || '');
    params.append('client_secret', CLIENT_SECRET || '');
    params.append('scope', 'icdapi_access');
    params.append('grant_type', 'client_credentials');

    const response = await axios.post(TOKEN_ENDPOINT, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    accessToken = response.data.access_token;
    tokenExpiry = now + (response.data.expires_in - 60) * 1000;
    
    return accessToken!;
  } catch (error: any) {
    console.error('Error fetching ICD access token:', error.response?.data || error.message);
    throw new Error('Failed to authenticate with ICD API');
  }
}

/**
 * Searches for ICD-11 codes via WHO API with custom ranking
 */
export async function searchICD(query: string, limit: number = 8, offset: number = 0) {
  if (!query || query.length < 2) return [];

  try {
    console.log(`[ICD] Searching for: "${query}" (limit: ${limit}, offset: ${offset})`);
    const token = await getAccessToken();
    console.log(`[ICD] Token obtained: ${!!token}`);

    const response = await axios.get(SEARCH_ENDPOINT, {
      params: { 
        q: query,
        useContext: 'true',
        showDepths: 'true'
      },
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Accept-Language': 'en',
        'API-Version': 'v2'
      }
    });

    console.log(`[ICD] API Response status: ${response.status}`);

    if (!response.data || !response.data.destinationEntities) {
      console.log(`[ICD] No destinationEntities found in response`);
      return [];
    }

    const rawResults = response.data.destinationEntities.map((entity: any) => ({
      code: entity.theCode || entity.id.split('/').pop(),
      description: entity.title.replace(/<[^>]*>?/gm, ''), // Remove HTML tags
      score: entity.score || 0,
      id: entity.id
    }));

    console.log(`[ICD] Found ${rawResults.length} raw results`);

    // Perform Custom Ranking
    const rankedResults = rawResults.sort((a: any, b: any) => {
      const aLower = a.description.toLowerCase();
      const bLower = b.description.toLowerCase();
      const queryLower = query.toLowerCase();

      const aExact = aLower === queryLower;
      const bExact = bLower === queryLower;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;

      const aStarts = aLower.startsWith(queryLower);
      const bStarts = bLower.startsWith(queryLower);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;

      return b.score - a.score;
    });

    const paginated = rankedResults.slice(offset, offset + limit);
    console.log(`[ICD] Returning ${paginated.length} results`);
    return paginated;
  } catch (error: any) {
    console.error('[ICD] Search Error:', error.response?.data || error.message);
    return [];
  }
}

/**
 * Gets details for a specific ICD code
 */
export async function getICDDetails(id: string) {
  try {
    const token = await getAccessToken();
    const response = await axios.get(id, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Accept-Language': 'en',
        'API-Version': 'v2'
      }
    });

    return response.data;
  } catch (error: any) {
    console.error('Error fetching ICD details:', error.response?.data || error.message);
    return null;
  }
}
