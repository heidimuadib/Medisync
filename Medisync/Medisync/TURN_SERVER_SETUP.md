# WebRTC TURN Server Setup Guide

Your WebRTC implementation now includes TURN server support for production deployment. This guide explains your options for setting up TURN servers.

## Why You Need TURN Servers

- **STUN servers** only work for direct peer-to-peer connections
- **~80% of real-world connections** require TURN servers due to NAT/firewalls
- Works locally without TURN because devices are on the same network
- **Will fail in production** without TURN servers

## Current Configuration

The code is pre-configured with **Metered.ca's free TURN servers** as a fallback. This will work immediately but has limitations.

## Option 1: Metered.ca (Recommended for Testing)

**Pros:**
- Free tier available (50 GB/month)
- No setup required - works out of the box
- Good for development and testing

**Cons:**
- Limited bandwidth on free tier
- Shared infrastructure

**Setup:**
1. Sign up at https://www.metered.ca/tools/openrelay/
2. Get your credentials (or use the default `metered:metered` for testing)
3. Update `.env`:
```bash
TURN_USERNAME=your-metered-username
TURN_CREDENTIAL=your-metered-credential
TURN_URLS=turn:a.relay.metered.ca:80,turn:a.relay.metered.ca:443
```

## Option 2: Self-Hosted coturn (Recommended for Production)

**Pros:**
- Full control
- No bandwidth limits
- Better privacy
- Cost-effective for high volume

**Cons:**
- Requires server setup and maintenance
- Need to manage security

### coturn Setup (Ubuntu/Debian)

#### 1. Install coturn
```bash
sudo apt update
sudo apt install coturn
```

#### 2. Configure coturn
Edit `/etc/turnserver.conf`:
```bash
# Basic configuration
listening-port=3478
tls-listening-port=5349

# Your server's public IP
external-ip=YOUR_SERVER_PUBLIC_IP

# Realm (your domain)
realm=yourdomain.com

# Authentication
user=medisync:your-strong-password
lt-cred-mech

# Logging
verbose
log-file=/var/log/turnserver.log

# Security
fingerprint
no-multicast-peers

# Performance
max-bps=1000000
bps-capacity=0

# SSL certificates (for TLS)
cert=/etc/letsencrypt/live/yourdomain.com/fullchain.pem
pkey=/etc/letsencrypt/live/yourdomain.com/privkey.pem
```

#### 3. Enable and start coturn
```bash
# Enable coturn
sudo sed -i 's/#TURNSERVER_ENABLED=1/TURNSERVER_ENABLED=1/' /etc/default/coturn

# Start service
sudo systemctl enable coturn
sudo systemctl start coturn

# Check status
sudo systemctl status coturn
```

#### 4. Open firewall ports
```bash
sudo ufw allow 3478/tcp
sudo ufw allow 3478/udp
sudo ufw allow 5349/tcp
sudo ufw allow 5349/udp
sudo ufw allow 49152:65535/udp  # TURN relay ports
```

#### 5. Get SSL certificate (for TURN over TLS)
```bash
sudo apt install certbot
sudo certbot certonly --standalone -d yourdomain.com
```

#### 6. Update your `.env`
```bash
TURN_USERNAME=medisync
TURN_CREDENTIAL=your-strong-password
TURN_URLS=turn:yourdomain.com:3478,turn:yourdomain.com:3478?transport=tcp,turns:yourdomain.com:5349
```

### Testing Your TURN Server

Use Trickle ICE test: https://webrtc.github.io/samples/src/content/peerconnection/trickle-ice/

1. Add your TURN server URL
2. Add username and credential
3. Click "Gather candidates"
4. Look for `relay` candidates - if you see them, TURN is working!

## Option 3: Twilio TURN (Recommended for Enterprise)

**Pros:**
- Extremely reliable
- Global infrastructure
- Managed service
- Great for production

**Cons:**
- Paid service
- More expensive for high volume

**Setup:**
1. Sign up at https://www.twilio.com/
2. Go to Console > Video > Testing Tools
3. Get your TURN credentials
4. Update `.env`:
```bash
TURN_USERNAME=your-twilio-username
TURN_CREDENTIAL=your-twilio-credential
TURN_URLS=turn:global.turn.twilio.com:3478?transport=udp,turn:global.turn.twilio.com:3478?transport=tcp,turn:global.turn.twilio.com:443?transport=tcp
```

## Option 4: Xirsys (Alternative Managed Service)

**Pros:**
- Free tier available
- Managed service
- Good documentation

**Cons:**
- Limited free tier

**Setup:**
1. Sign up at https://xirsys.com/
2. Create a channel
3. Get ICE servers from dashboard
4. Update `.env` with provided credentials

## Deployment Checklist

Before deploying to production:

- [ ] **HTTPS is enabled** (required for getUserMedia)
- [ ] **TURN server is configured** (use one of the options above)
- [ ] **Environment variables are set** in your hosting platform
- [ ] **Firewall ports are open** (if self-hosting)
- [ ] **SSL certificates are valid** (for TURNS)
- [ ] **Test with Trickle ICE** to verify TURN is working
- [ ] **Test from different networks** (mobile data, corporate WiFi, etc.)

## Environment Variables for Different Platforms

### Vercel/Netlify
Add in dashboard under "Environment Variables"

### Docker
```bash
docker run -e TURN_USERNAME=xxx -e TURN_CREDENTIAL=xxx -e TURN_URLS=xxx ...
```

### Heroku
```bash
heroku config:set TURN_USERNAME=xxx
heroku config:set TURN_CREDENTIAL=xxx
heroku config:set TURN_URLS=xxx
```

### AWS/Azure/GCP
Add to environment configuration in your deployment settings

## Monitoring and Troubleshooting

### Check if TURN is being used
Look for these logs in browser console:
```
[WebRTC] ICE candidate: relay udp
```

If you only see `host` and `srflx` candidates, TURN is not working.

### Common Issues

1. **No relay candidates**
   - Check TURN credentials
   - Verify firewall ports are open
   - Test with Trickle ICE

2. **Connection still fails**
   - Check HTTPS is enabled
   - Verify both peers can reach TURN server
   - Check TURN server logs

3. **High latency**
   - Use TURN server geographically close to users
   - Consider multiple TURN servers in different regions

## Cost Estimation

### Self-hosted coturn
- Server: $5-20/month (DigitalOcean, AWS, etc.)
- Bandwidth: Usually included
- **Total: ~$10/month**

### Metered.ca
- Free: 50 GB/month
- Paid: $29/month for 500 GB
- **Good for small-medium apps**

### Twilio
- Pay per minute of relay usage
- ~$0.0015 per minute per participant
- **Best for enterprise/high-quality needs**

## Recommended Setup by Scale

- **Development/Testing**: Metered.ca free tier
- **Small app (<1000 users)**: Metered.ca paid or self-hosted coturn
- **Medium app (1000-10000 users)**: Self-hosted coturn with monitoring
- **Large app (>10000 users)**: Twilio or multiple coturn servers with load balancing

## Next Steps

1. Choose your TURN server option
2. Update `.env` file with credentials
3. Test with Trickle ICE
4. Deploy with HTTPS
5. Test calls from different networks
6. Monitor connection success rate

Your WebRTC implementation is now production-ready with connection monitoring and automatic reconnection! 🎉
