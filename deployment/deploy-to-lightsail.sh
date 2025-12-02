#!/bin/bash
# deployment/deploy-to-lightsail.sh
# Deployment script for AWS Lightsail

echo "🚀 Starting GMS deployment to AWS Lightsail..."

# Set deployment variables
SERVICE_NAME="gms-app"
CONTAINER_NAME="gms-container"
IMAGE_NAME="gms:latest"

# Build the Docker image
echo "📦 Building Docker image..."
docker build -t $IMAGE_NAME .

if [ $? -ne 0 ]; then
    echo "❌ Docker build failed!"
    exit 1
fi

# Upload image to Lightsail (you'll need to push to a registry first)
echo "📤 Uploading image to container service..."

# Create or update the container service
echo "🔄 Updating Lightsail container service..."
aws lightsail create-container-service-deployment \
    --service-name $SERVICE_NAME \
    --cli-input-json file://deployment/lightsail-config.json

if [ $? -eq 0 ]; then
    echo "✅ Deployment successful!"
    echo "🌐 Your app should be available at: https://gms-app.lightsail.aws.com"
    echo "📊 Check status with: aws lightsail get-container-services --service-name $SERVICE_NAME"
else
    echo "❌ Deployment failed!"
    exit 1
fi

echo "🎉 GMS deployment completed!"