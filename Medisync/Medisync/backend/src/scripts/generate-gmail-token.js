import { google } from 'googleapis';
import readline from 'readline';

/**
 * 🛠️ MEDISYNC GMAIL REFRESH TOKEN GENERATOR
 * Run this script locally to get a fresh GOOGLE_REFRESH_TOKEN for your Render dashboard.
 */

// 1. YOUR MOBILE WEB CREDENTIALS (PRE-FILLED)
const CLIENT_ID = '926860185031-3s49s8ifpoqc67fb6k61m5a7h9q3nqf0.apps.googleusercontent.com';
const CLIENT_SECRET = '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';
const REDIRECT_URI = 'https://developers.google.com/oauthplayground'; 

const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

const SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.modify'
];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline', // IMPORTANT: This ensures we get a Refresh Token
  scope: SCOPES,
  prompt: 'consent' // IMPORTANT: Forces Google to show the consent screen again
});

console.log('\n🚀 MEDISYNC AUTHENTICATION PORTAL\n');
console.log('1. Open this URL in your browser:\n');
console.log(authUrl);
console.log('\n2. Sign in with your GSY Pharma Gmail account.');
console.log('3. You will be redirected to the OAuth Playground.');
console.log('4. COPY the "code" parameter from the URL in your browser address bar.');
console.log('   Example: https://developers.google.com/oauthplayground/?code=4/0Af... \n');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question('📋 Paste the "code" from the URL here: ', async (code) => {
  try {
    const { tokens } = await oauth2Client.getToken(code);
    console.log('\n✅ AUTHENTICATION SUCCESSFUL!\n');
    console.log('------------------------------------------------------------');
    console.log('🔑 YOUR NEW REFRESH TOKEN (COPY THIS TO RENDER):');
    console.log(tokens.refresh_token);
    console.log('------------------------------------------------------------\n');
    
    if (!tokens.refresh_token) {
      console.warn('⚠️ WARNING: No refresh token returned. Ensure you clicked "Consent" and are using a fresh code.');
    } else {
      console.log('🛡️  IMPORTANT: Update GOOGLE_REFRESH_TOKEN in your Render Environment Variables with the value above.');
    }
  } catch (err) {
    console.error('❌ ERROR exchanging code for token:', err.message);
  } finally {
    rl.close();
  }
});
