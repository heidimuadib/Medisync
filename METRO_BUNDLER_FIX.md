# Metro Bundler Fix for Expo React Native Projects

## Problem Description

When starting an Expo project with `npx expo start`, you may encounter the following error:

```
Error: Cannot find module 'metro/src/ModuleGraph/worker/importLocationsPlugin'
```

This error typically occurs due to version incompatibilities between Metro bundler, `@expo/metro-config`, and the Expo CLI, especially when using Expo SDK 53 or newer.

## Root Cause

The issue stems from:
1. **Version mismatches** between Metro and `@expo/metro-config`
2. **Expo CLI internal dependencies** that conflict with project dependencies
3. **Peer dependency conflicts** between React, React Native, and Expo packages
4. **Missing or outdated Metro plugins** required by newer Expo versions

## Solution Steps

### Step 1: Clean Dependencies

First, remove existing node_modules and package-lock.json to start fresh:

```powershell
# Windows PowerShell
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json

# macOS/Linux
rm -rf node_modules package-lock.json
```

### Step 2: Update Package.json Dependencies

Update your `package.json` with compatible versions for Expo SDK 53:

```json
{
  "dependencies": {
    "@expo/metro-config": "~0.20.0",
    "expo": "^53.0.0",
    "expo-notifications": "~0.31.4",
    "expo-secure-store": "~14.2.3",
    "metro": "^0.82.0",
    "metro-config": "^0.80.4",
    "metro-runtime": "^0.80.4",
    "react": "19.0.0",
    "react-native": "0.79.5",
    "react-native-gesture-handler": "~2.24.0",
    "react-native-reanimated": "~3.17.4",
    "react-native-safe-area-context": "5.4.0",
    "react-native-screens": "~4.11.1"
  }
}
```

### Step 3: Use Expo's Dependency Fixer

Run Expo's built-in dependency resolver:

```bash
npx expo install --fix
```

If this command fails with peer dependency errors, proceed to Step 4.

### Step 4: Install with Legacy Peer Dependencies

If you encounter peer dependency conflicts, install with the legacy flag:

```bash
npm install --legacy-peer-deps
```

This resolves conflicts between React 19 and older React Native packages.

### Step 5: Update Expo CLI (Optional)

Ensure you have the latest Expo CLI:

```bash
npm install -g @expo/cli@latest
```

### Step 6: Test the Fix

Start your Expo development server:

```bash
npx expo start
```

You should see:
- Metro bundler starting successfully
- QR code for Expo Go
- No module resolution errors

## Alternative Solutions

### If the Issue Persists

1. **Create a metro.config.js file** (if it doesn't exist):

```javascript
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

module.exports = config;
```

2. **Clear Expo cache**:

```bash
npx expo start --clear
```

3. **Reinstall Expo CLI locally**:

```bash
npm install @expo/cli --save-dev
npx expo start
```

## Version Compatibility Matrix

| Expo SDK | Metro Version | @expo/metro-config | React | React Native |
|----------|---------------|-------------------|-------|--------------|
| 53.x     | ^0.82.0       | ~0.20.0           | 19.0.0| 0.79.5       |
| 52.x     | ^0.80.0       | ~0.18.0           | 18.3.1| 0.75.1       |
| 51.x     | ^0.80.0       | ~0.17.0           | 18.2.0| 0.74.x       |

## Prevention Tips

1. **Use `expo install`** instead of `npm install` for Expo-related packages
2. **Keep dependencies in sync** with Expo SDK requirements
3. **Avoid mixing Metro versions** - let Expo manage Metro internally
4. **Use exact versions** (with `~`) for Expo packages as specified in their docs
5. **Regular updates**: Update Expo SDK and dependencies together

## Common Warnings (Safe to Ignore)

After fixing, you may see these warnings which are safe to ignore:

```
The following packages should be updated for best compatibility:
  @types/react@18.2.79 - expected version: ~19.0.10
  typescript@5.9.2 - expected version: ~5.8.3
```

These won't affect functionality but can be updated if desired.

## Troubleshooting

### If you still get Metro errors:

1. Check if you have multiple versions of Metro installed globally
2. Clear npm cache: `npm cache clean --force`
3. Try using Yarn instead of npm
4. Check for conflicting global Expo installations

### For Windows users:

- Use PowerShell or Command Prompt as Administrator
- Ensure Node.js version is 16+ and npm is updated
- Consider using Windows Subsystem for Linux (WSL) for better compatibility

## Summary

This Metro bundler issue is primarily caused by version incompatibilities in the Expo ecosystem. The key is ensuring all packages are aligned with the Expo SDK version you're using, and using `--legacy-peer-deps` when necessary to resolve React version conflicts.

The fix involves cleaning dependencies, updating to compatible versions, and reinstalling with proper flags. After applying this fix, your Expo development server should start successfully without Metro bundler errors.
