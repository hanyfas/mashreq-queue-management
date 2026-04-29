#!/bin/bash
# Deploys the web app from www/ plus update artifacts to Firebase Hosting (firebase.json public: www).

set -e
cd "$(dirname "$0")"

echo "🚀 Preparing Firebase Hosting (www/)..."

# Keep hosting root in sync with the app entrypoint
if [ -f "index.html" ]; then
  cp index.html www/index.html
  echo "✅ Copied index.html → www/index.html"
fi
if [ -f "cms.html" ]; then
  cp cms.html www/cms.html
  echo "✅ Copied cms.html → www/cms.html"
fi

if [ -f "version.json" ]; then
  cp version.json www/version.json
  echo "✅ Copied version.json → www/version.json"
fi

# Copy APK into www so OTA URLs stay the same
if [ -f "QueueScreens-v1.08.apk" ]; then
    cp QueueScreens-v1.08.apk www/QueueScreens.apk
    echo "✅ APK copied to www/QueueScreens.apk"
else
    echo "⚠️  QueueScreens-v1.08.apk not found; skip www/QueueScreens.apk (place APK or adjust script)"
fi

echo "📤 Deploying Hosting + screen API (Cloud Function screenApi)..."
firebase deploy --only hosting,functions:screenApi

echo "✅ Deployment complete!"
echo ""
echo "Your site (from www/) is served at:"
echo "  - https://studio-4604355629-9a458.web.app/"
echo "  - https://studio-4604355629-9a458.web.app/version.json"
echo "  - https://studio-4604355629-9a458.web.app/QueueScreens.apk"

