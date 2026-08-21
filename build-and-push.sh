#!/usr/bin/env bash
#
# build-and-push.sh — Build Pentoolkit images locally and push to ECR (staging tag)
#
# Usage:
#   ./build-and-push.sh backend      # Build & push backend
#   ./build-and-push.sh frontend     # Build & push frontend
#   ./build-and-push.sh runners      # Build & push all 4 container runners (web, cms, injection, network)
#   ./build-and-push.sh all          # Build & push everything

set -euo pipefail

ECR_REGISTRY="443370715886.dkr.ecr.ap-south-1.amazonaws.com"
AWS_REGION="ap-south-1"
STAGING_URL="https://staging.pentoolkit.com"

SERVICE="${1:-}"

if [[ "$SERVICE" != "backend" && "$SERVICE" != "frontend" && "$SERVICE" != "runners" && "$SERVICE" != "all" ]]; then
  echo "Usage: $0 [backend|frontend|runners|all]"
  exit 1
fi

# --- Auth to ECR ---
echo "[1/3] Authenticating Docker to ECR..."
aws ecr get-login-password --region "${AWS_REGION}" | docker login --username AWS --password-stdin "${ECR_REGISTRY}"

# --- Build & Push Functions ---
build_and_push_backend() {
  local img="${ECR_REGISTRY}/pentoolkit-backend:staging"
  echo "[2/3] Building backend image: ${img}..."
  docker build -t "${img}" .
  echo "[3/3] Pushing backend to ECR..."
  docker push "${img}"
}

build_and_push_frontend() {
  local img="${ECR_REGISTRY}/pentoolkit-frontend:staging"
  echo "[2/3] Building frontend image: ${img}..."
  docker build \
    --build-arg NEXT_PUBLIC_PTK_URL="${STAGING_URL}" \
    --build-arg NEXT_PUBLIC_API_URL="${STAGING_URL}" \
    --build-arg NODE_ENV=production \
    -t "${img}" \
    .
  echo "[3/3] Pushing frontend to ECR..."
  docker push "${img}"
}

build_and_push_runners() {
  echo "[2/3] Building all 4 container runner images..."
  local runners=("web" "cms" "injection" "network")
  for r in "${runners[@]}"; do
    local img="${ECR_REGISTRY}/pentoolkit-runner-${r}:staging"
    local dockerfile="docker/runners/Dockerfile.${r}"
    echo "  -> Building ${img} from ${dockerfile}..."
    docker build -f "${dockerfile}" -t "${img}" -t "pentoolkit/runner-${r}:latest" .
    echo "  -> Pushing ${img} to ECR..."
    docker push "${img}"
  done
}

# --- Execute Target ---
case "${SERVICE}" in
  backend)
    build_and_push_backend
    ;;
  frontend)
    build_and_push_frontend
    ;;
  runners)
    build_and_push_runners
    ;;
  all)
    build_and_push_backend
    build_and_push_frontend
    build_and_push_runners
    ;;
esac

echo "=================================================="
echo " Done. Pushed target: ${SERVICE}"
echo " Next: run deploy-staging.sh on the EC2 instance."
echo "=================================================="