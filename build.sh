#!/bin/bash
# build.sh

USER=zsutthirak
REPO=project
VERSION=v2

echo "🚀 Build & Push Backend..."
docker build -t $USER/$REPO:backend-$VERSION ./backend
docker push $USER/$REPO:backend-$VERSION

echo "🚀 Build & Push Frontend..."
docker build -t $USER/$REPO:frontend-$VERSION ./frontend
docker push $USER/$REPO:frontend-$VERSION

echo "🚀 Build & Push Nginx..."
docker build -t $USER/$REPO:nginx-$VERSION ./nginx
docker push $USER/$REPO:nginx-$VERSION

echo "✅ Done! All images pushed to Docker Hub under $USER/$REPO."
