#!/usr/bin/env bash
set -euo pipefail

ECR_REGISTRY="443370715886.dkr.ecr.ap-south-1.amazonaws.com"
# Dedicated staging repository (matches docker-compose.staging.yml and frontend-staging.yml);
# never the production repository "pentoolkit-frontend".
REPO="pentoolkit-frontend-staging"
TAG="latest"
REGION="ap-south-1"

echo "==> Logging in to ECR..."
aws ecr get-login-password --region "$REGION" | \
  docker login --username AWS --password-stdin "$ECR_REGISTRY"

echo "==> Building image..."
docker build --no-cache --platform linux/amd64 \
  --build-arg NEXT_PUBLIC_PTK_URL=https://staging.pentoolkit.com \
  --build-arg NEXT_PUBLIC_API_URL=https://staging.pentoolkit.com \
  --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4AAAAAAFPOLA69R-ccC9fv \
  --build-arg NEXT_PUBLIC_AIP_V2_ENABLED=true \
  --build-arg NODE_ENV=production \
  -t "$REPO:$TAG" .

echo "==> Tagging..."
docker tag "$REPO:$TAG" "$ECR_REGISTRY/$REPO:$TAG"

echo "==> Pushing to ECR..."
docker push "$ECR_REGISTRY/$REPO:$TAG"

echo ""
echo "Done. Image pushed: $ECR_REGISTRY/$REPO:$TAG"
