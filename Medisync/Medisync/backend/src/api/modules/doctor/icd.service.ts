import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const CLIENT_ID = process.env.ICD_CLIENT_ID;
const CLIENT_SECRET = process.env.ICD_CLIENT_SECRET;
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
    // Buffer of 60 seconds before actual expiry
    tokenExpiry = now + (response.data.expires_in - 60) * 1000;
    
    return accessToken!;
  } catch (error: any) {
    console.error('Error fetching ICD access token:', error.response?.data || error.message);
    throw new Error('Failed to authenticate with ICD API');
  }
}

/**
 * Searches for ICD-11 codes based on a query string
 */
export async function searchICD(query: string) {
  if (!query || query.length < 2) return [];

  try {
    const token = await getAccessToken();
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

    // Process WHO ICD-11 search results
    // The response has a 'destinationEntities' property with matches
    if (response.data && response.data.destinationEntities) {
      return response.data.destinationEntities.map((entity: any) => ({
        code: entity.theCode || entity.id.split('/').pop(),
        description: entity.title.replace(/<[^>]*>?/gm, ''), // Remove HTML tags like <b> from title
        score: entity.score,
        id: entity.id
      }));
    }

    return [];
  } catch (error: any) {
    console.error('Error searching ICD codes:', error.response?.data || error.message);
    // Return empty array instead of throwing to prevent crashing the UI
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
