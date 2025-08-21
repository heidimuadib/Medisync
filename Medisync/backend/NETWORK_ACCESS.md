# Network Access Configuration for MediSync Backend

This guide explains how to configure the MediSync backend to be accessible from external devices on your network.

## 🚀 Quick Start

### Option 1: Use the provided scripts (Recommended)

**Windows (Command Prompt):**
```bash
start-network.bat
```

**Windows (PowerShell):**
```powershell
.\start-network.ps1
```

### Option 2: Manual setup

```bash
# Set environment variables
set CORS_ORIGINS=http://localhost:8081,http://10.219.159.86:8081
set CORS_ALLOW_ALL=false

# Start the backend
npm run dev
```

## 🌐 What This Enables

- **Localhost access**: `http://localhost:3001` ✅
- **Network IP access**: `http://10.219.159.86:3001` ✅
- **External device access**: Any device on your network can access the backend ✅

## 🔧 Configuration Details

### Backend Changes Made

1. **Server listening on all interfaces**: `0.0.0.0:3001`
2. **CORS enabled for network IPs**: Allows `10.x.x.x`, `192.168.x.x`, `172.x.x.x`
3. **Socket.IO CORS**: Configured for external network access

### Frontend Changes Made

1. **Automatic IP detection**: Frontend automatically detects if accessing from external IP
2. **Dynamic backend URL**: Uses current hostname for backend API calls
3. **Network status indicator**: Shows whether accessing from localhost or external IP
4. **Connection testing**: Built-in tool to test backend connectivity

## 🛡️ Security Considerations

### For Development
- ✅ CORS allows specific network ranges
- ✅ Rate limiting enabled
- ✅ Helmet security headers

### For Production
- ⚠️ Consider restricting CORS to specific domains
- ⚠️ Implement proper authentication
- ⚠️ Use HTTPS
- ⚠️ Restrict network access to trusted IPs

## 🔍 Troubleshooting

### Backend won't start
```bash
# Check if port 3001 is already in use
netstat -an | findstr :3001

# Kill process using port 3001 (Windows)
netstat -ano | findstr :3001
taskkill /PID [PID] /F
```

### Can't connect from external device
1. **Check firewall**: Ensure port 3001 is allowed
2. **Check backend logs**: Look for CORS errors
3. **Test connection**: Use the "Test Connection" button in the frontend
4. **Verify IP address**: Make sure you're using the correct network IP

### CORS errors
```bash
# Check if backend is running
curl http://localhost:3001/api/health

# Check if external IP is accessible
curl http://10.219.159.86:3001/api/health
```

## 📱 Mobile Access

### React Native Web
- Access via: `http://10.219.159.86:8081`
- Backend automatically detected as: `http://10.219.159.86:3001`

### Mobile Devices
- Ensure mobile device is on the same network
- Use network IP: `http://10.219.159.86:8081`
- Backend will be accessible at: `http://10.219.159.86:3001`

## 🔄 Environment Variables

Create a `.env` file in the backend directory:

```env
# Network Configuration
CORS_ORIGINS=http://localhost:8081,http://10.219.159.86:8081
CORS_ALLOW_ALL=false

# Backend Configuration
PORT=3001
JWT_SECRET=your-secret-key

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USER=your_user
DB_PASSWORD=your_password
DB_NAME=medisync
```

## 📋 Checklist

- [ ] Backend starts without errors
- [ ] Can access `http://localhost:3001/api/health`
- [ ] Can access `http://10.219.159.86:3001/api/health`
- [ ] Frontend loads at `http://10.219.159.86:8081`
- [ ] "Test Connection" button works
- [ ] Authentication works from external IP
- [ ] No CORS errors in browser console

## 🆘 Need Help?

If you encounter issues:

1. Check the backend console for error messages
2. Use the "Test Connection" button in the frontend
3. Verify firewall settings
4. Ensure both frontend and backend are running
5. Check network connectivity between devices

## 🔗 Useful Commands

```bash
# Check network interfaces
ipconfig (Windows)
ifconfig (Linux/Mac)

# Test network connectivity
ping 10.219.159.86

# Check if ports are open
telnet 10.219.159.86 3001
telnet 10.219.159.86 8081
```
