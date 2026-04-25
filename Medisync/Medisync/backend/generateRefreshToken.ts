import { google } from "googleapis";
import readline from "readline";

// Your Google OAuth2 Credentials
const CLIENT_ID = "926860185031-3s49s8ifpoqc67fb6k61m5a7h9q3nqf0.apps.googleusercontent.com";
const CLIENT_SECRET = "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";
const REDIRECT_URI = "http://localhost";

const oauth2Client = new google.auth.OAuth2(
  CLIENT_ID,
  CLIENT_SECRET,
  REDIRECT_URI
);

const SCOPES = ["https://www.googleapis.com/auth/gmail.send"];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: "offline",
  scope: SCOPES,
  prompt: "consent", 
});

console.log("\n1. Visit this URL in your browser:");
console.log(authUrl);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log("\n2. After authorizing, you will be redirected to localhost.");
console.log("3. Copy the 'code' parameter from the URL in your browser address bar.");

rl.question("\nPaste the authorization code here: ", async (input) => {
  const code = input.trim();
  
  if (!code) {
    console.error("Error: You didn't paste a code!");
    rl.close();
    process.exit(1);
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    console.log("\n✅ Success!");
    console.log("Refresh Token:", tokens.refresh_token);
    console.log("\nCopy this Refresh Token into your .env file as GOOGLE_REFRESH_TOKEN.");
  } catch (error: any) {
    console.error("\n❌ Error retrieving token:", error.response?.data || error.message);
  } finally {
    rl.close();
  }
});
