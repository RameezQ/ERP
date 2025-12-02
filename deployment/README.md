# GMS Lightsail Deployment Guide

## Fixed Issues

### ✅ Environment Variable Error

**Problem**: `TypeError: Cannot read properties of null (reading 'useContext')` and `Missing required environment variables: NEXTAUTH_SECRET`

**Solution**:

1. Modified `src/lib/config/env.js` to skip strict validation during build time
2. Updated Lightsail configuration with proper environment variables
3. Fixed router import in reports page

### Environment Variables Required for Lightsail

Make sure these are set in your Lightsail container service:

```bash
NODE_ENV=production
MONGODB_URI=mongodb+srv://hashdecodes:xktir65MFVMM1GZk@cluster0.ksdv4.mongodb.net/gms?retryWrites=true&w=majority
NEXTAUTH_URL=https://gms-app.lightsail.aws.com
NEXTAUTH_SECRET=a3e2b7c3c2f6d4a8c1e7b2a9d7e4f6c3a2b1c4d5e6f7a8b9c0d1e2f3a4b5c6d7
SMARTIN_API_BASE_URL=http://ngcloud.zapto.org:2027/SmartInAPI/api/v1
```

## Deployment Steps

### Prerequisites

1. AWS CLI installed and configured
2. Docker installed
3. Lightsail container service created

### Option 1: Manual Deployment

```bash
# Build the application
npm run build

# Build Docker image
docker build -t gms:latest .

# Deploy to Lightsail
aws lightsail create-container-service-deployment \
    --service-name gms-app \
    --cli-input-json file://deployment/lightsail-config.json
```

### Option 2: Using Deployment Scripts

**On Linux/Mac:**

```bash
chmod +x deployment/deploy-to-lightsail.sh
./deployment/deploy-to-lightsail.sh
```

**On Windows:**

```powershell
PowerShell -ExecutionPolicy Bypass -File deployment/deploy-to-lightsail.ps1
```

### Monitoring Deployment

```bash
# Check deployment status
aws lightsail get-container-services --service-name gms-app

# View logs
aws lightsail get-container-log --service-name gms-app --container-name gms-container
```

## Troubleshooting

### Environment Variables Not Loading

- Ensure all required env vars are set in Lightsail configuration
- Check container logs for environment validation messages
- Verify NEXTAUTH_SECRET is at least 32 characters

### Build Failures

- The app now skips strict environment validation during build
- Check Docker build logs for specific errors
- Ensure all dependencies are properly installed

### Runtime Errors

- Check container logs in Lightsail console
- Verify MongoDB connection string is accessible from Lightsail
- Ensure NextAuth URL matches your domain

## Security Notes

🔒 **Important**: The environment variables in this repository contain sensitive information. For production:

1. Use AWS Secrets Manager or Lightsail environment variables
2. Generate a new NEXTAUTH_SECRET for production
3. Update MongoDB connection with production credentials
4. Use HTTPS for NEXTAUTH_URL in production

## Health Check

The application includes a health check endpoint: `/api/health-check`
This is configured in the Lightsail deployment for monitoring.
