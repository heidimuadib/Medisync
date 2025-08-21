# MediSync Network Setup Guide

This guide explains how to run MediSync with network access so you can access the web app from your mobile device's Chrome browser.

## 🚀 Quick Start

### Option 1: Start Both Servers (Recommended)
Run the comprehensive startup script that starts both backend and web app:

**Windows Batch:**
```bash
start-both-servers.bat
```

**PowerShell:**
```powershell
.\start-both-servers.ps1
```

### Option 2: Start Servers Individually

**Backend Server:**
```bash
cd backend
start-network.bat
# or
.\start-network.ps1
```

**Web App:**
```bash
cd web
start-network.bat
# or
.\start-network.ps1
```

## 📱 Mobile Access

Once both servers are running, you can access the web app from your mobile device:

1. **Make sure your phone is on the same WiFi network as your computer**
2. **Open Chrome on your phone**
3. **Navigate to:** `http://[YOUR_COMPUTER_IP]:5173`

The startup scripts will automatically detect and display your computer's IP address.

## 🔧 What These Scripts Do

### Automatic IP Detection
- Automatically detects your computer's local IP address
- Works with WiFi, Ethernet, and other network interfaces
- Falls back to a default IP if detection fails

### Environment Variables
The scripts set these environment variables automatically:

**Backend:**
- `CORS_ORIGINS`: Allows access from detected IP addresses
- `CORS_ALLOW_ALL`: Enables CORS for development
- `LOCAL_IP_ADDRESS`: Stores the detected IP

**Web App:**
- `VITE_API_URL`: Points API calls to your backend
- `VITE_SOCKET_URL`: Points socket connections to your backend

### Network Configuration
- **Backend**: Runs on port 3001 with network access
- **Web App**: Runs on port 5173 with network access
- **CORS**: Configured to allow connections from detected IPs

## 🌐 Network Ports

| Service | Port | Access |
|---------|------|---------|
| Backend API | 3001 | `http://[IP]:3001` |
| Web App | 5173 | `http://[IP]:5173` |
| Socket.IO | 4000 | `http://[IP]:4000` |

## 🔒 Security Notes

- These scripts are for **development only**
- They enable CORS for all origins on your local network
- Do not use in production without proper security configuration
- Make sure your firewall allows connections on the required ports

## 🐛 Troubleshooting

### Can't Access from Mobile?
1. **Check WiFi**: Ensure both devices are on the same network
2. **Check Firewall**: Windows Firewall may block connections
3. **Check Antivirus**: Some antivirus software blocks network access
4. **Check Ports**: Ensure ports 3001 and 5173 are not blocked

### IP Detection Issues?
1. **Run as Administrator**: Some network commands require admin privileges
2. **Check Network Interface**: Ensure you have an active network connection
3. **Manual IP**: You can manually set the IP in the script if needed

### Port Already in Use?
1. **Stop other services** that might be using the ports
2. **Change ports** in the configuration files if needed
3. **Check Task Manager** for processes using the ports

## 📋 Manual Configuration

If you prefer to set the IP manually, you can edit the scripts and replace the automatic detection with your static IP address.

## 🎯 Next Steps

After running the startup scripts:
1. Open the web app in your phone's browser
2. Test the login functionality
3. Verify that API calls work from mobile
4. Test real-time features like chat and notifications

The web app should now be fully accessible from your mobile device's Chrome browser!

