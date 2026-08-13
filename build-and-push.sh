#!/usr/bin/env bash
#
# build-and-push.sh — Build a Pentoolkit image locally and push to ECR (staging tag)
#
# Usage:
#   ./build-and-push.sh backend
#   ./build-and-push.sh frontend
#
# Run this from the ROOT of the respective repo (ptk-backend or ptk-frontend),
# i.e. wherever that repo's Dockerfile lives.

set -euo pipefail

ECR_REGISTRY="443370715886.dkr.ecr.ap-south-1.amazonaws.com"
AWS_REGION="ap-south-1"
STAGING_URL="https://staging.pentoolkit.com"

SERVICE="${1:-}"

if [[ "$SERVICE" != "backend" && "$SERVICE" != "frontend" ]]; then
  echo "Usage: $0 [backend|frontend]"
  exit 1
fi

IMAGE="${ECR_REGISTRY}/pentoolkit-${SERVICE}:staging"

echo "=================================================="
echo " Building: ${SERVICE}"
echo " Image:    ${IMAGE}"
echo " Context:  $(pwd)"
echo "=================================================="

# --- Auth to ECR ---
echo "[1/3] Authenticating Docker to ECR..."
aws ecr get-login-password --region "${AWS_REGION}" | docker login --username AWS --password-stdin "${ECR_REGISTRY}"

# --- Build ---
echo "[2/3] Building image..."
if [[ "$SERVICE" == "frontend" ]]; then
  # Frontend bakes NEXT_PUBLIC_* vars at build time — no /api suffix here,
  # the frontend code appends /api/v1 or /api/v2 itself.
  docker build \
    --build-arg NEXT_PUBLIC_PTK_URL="${STAGING_URL}" \
    --build-arg NEXT_PUBLIC_API_URL="${STAGING_URL}" \
    --build-arg NODE_ENV=production \
    -t "${IMAGE}" \
    .
else
  docker build \
    -t "${IMAGE}" \
    .
fi

# --- Push ---
echo "[3/3] Pushing to ECR..."
docker push "${IMAGE}"

echo "=================================================="
echo " Done. Pushed: ${IMAGE}"
echo " Next: run deploy-staging.sh on the EC2 instance."
echo "=================================================="