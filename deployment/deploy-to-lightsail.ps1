# deployment/deploy-to-lightsail.ps1
# Deployment script for AWS Lightsail (Windows PowerShell)

Write-Host "🚀 Starting GMS deployment to AWS Lightsail..." -ForegroundColor Green

# Set deployment variables
$SERVICE_NAME = "gms-app"
$CONTAINER_NAME = "gms-container"
$IMAGE_NAME = "gms:latest"

try {
    # Build the Docker image
    Write-Host "📦 Building Docker image..." -ForegroundColor Yellow
    docker build -t $IMAGE_NAME .
    
    if ($LASTEXITCODE -ne 0) {
        throw "Docker build failed!"
    }

    # Create or update the container service
    Write-Host "🔄 Updating Lightsail container service..." -ForegroundColor Yellow
    aws lightsail create-container-service-deployment --service-name $SERVICE_NAME --cli-input-json file://deployment/lightsail-config.json

    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Deployment successful!" -ForegroundColor Green
        Write-Host "🌐 Your app should be available at: https://gms-app.lightsail.aws.com" -ForegroundColor Cyan
        Write-Host "📊 Check status with: aws lightsail get-container-services --service-name $SERVICE_NAME" -ForegroundColor Cyan
    } else {
        throw "Deployment failed!"
    }

    Write-Host "🎉 GMS deployment completed!" -ForegroundColor Green
}
catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}