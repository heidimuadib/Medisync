# Network Troubleshooting Guide

## Current Issue
The mobile app is unable to connect to the backend server, resulting in a "Network Error" when trying to fetch doctors.

## Quick Fixes

### 1. IP Address Mismatch (FIXED)
- **Problem**: IP addresses didn't match between AuthContext (`10.210.26.86`) and networkConfig (`10.225.26.86`)
- **Solution**: Updated `Medisync/mobile/src/utils/networkConfig.ts` to use the correct IP address

### 2. Backend Server Status
Check if your backend server is running:

```bash
cd Medisync/backend
npm run dev
```

The server should start on port 3001. Look for:
```
Server is running on port 3001
Database connected successfully
```

### 3. Network Connectivity Test
From your mobile device/emulator, test if you can reach the backend:

```bash
# Test if the backend is reachable
curl http://10.210.26.86:3001/health
# or
ping 10.210.26.86
```

### 4. Mobile Development Setup

#### For Physical Device:
1. Ensure your phone and computer are on the same WiFi network
2. Check that your computer's firewall isn't blocking port 3001
3. Your computer's IP address should be `10.210.26.86`

#### For Android Emulator:
```bash
# Forward ports for emulator
adb reverse tcp:3001 tcp:3001
adb reverse tcp:8081 tcp:8081
```

#### For iOS Simulator:
- Should work automatically if on the same network

### 5. Firewall Settings
Make sure Windows Firewall allows Node.js/npm through:
1. Windows Security → Firewall & network protection
2. Allow an app through firewall
3. Find Node.js and check both Private and Public networks

### 6. Alternative IP Detection
If IP address is wrong, find your correct IP:

```bash
# Windows
ipconfig | findstr IPv4

# Should show something like:
# IPv4 Address. . . . . . . . . . . : 10.210.26.86
```

Then update `Medisync/mobile/src/utils/networkConfig.ts` with the correct IP.

## Current App Behavior
The app now includes:
- ✅ Network error detection
- ✅ Mock data display when network fails
- ✅ Visual network status banner
- ✅ Retry connection button
- ✅ Proper fallback UI with sample doctors

## Testing the Fix
1. Start backend server: `cd Medisync/backend && npm run dev`
2. Update IP addresses if needed
3. Restart mobile app
4. Check console logs for connection attempts
5. The UI should now show either real data or sample data with clear error messages

## Sample Data
When network fails, the app shows 3 sample doctors:
- Dr. John Smith (Cardiology)
- Dr. Sarah Johnson (Dermatology)
- Dr. Michael Brown (General Medicine)

This ensures the UI is never empty and users can see the app's functionality.
