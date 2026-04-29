# Firebase Hosting Deployment Instructions

## Quick Start

### Step 1: Login to Firebase
```bash
firebase login --reauth
```
This will open a browser window for authentication.

### Step 2: Copy APK File
```bash
cp QueueScreens-v1.08.apk public/QueueScreens.apk
```

Or use the deployment script:
```bash
./deploy-updates.sh
```

### Step 3: Deploy
```bash
firebase deploy --only hosting
```

## Your Files Will Be Available At:
- ✅ `https://studio-4604355629-9a458.web.app/version.json`
- ✅ `https://studio-4604355629-9a458.web.app/QueueScreens.apk`

## What's Already Set Up:
- ✅ `firebase.json` - Hosting configuration
- ✅ `.firebaserc` - Project configuration
- ✅ `public/version.json` - Version file ready
- ✅ App code updated to use Firebase Hosting URLs

## Updating Files in the Future:

1. **Update version.json:**
   ```bash
   # Edit public/version.json with new version
   firebase deploy --only hosting
   ```

2. **Update APK:**
   ```bash
   # Copy new APK
   cp QueueScreens-v1.09.apk public/QueueScreens.apk
   firebase deploy --only hosting
   ```

3. **Or use the script:**
   ```bash
   ./deploy-updates.sh
   ```

## Testing

After deployment, test the URLs:
```bash
curl https://studio-4604355629-9a458.web.app/version.json
```

You should see the JSON content directly (no metadata).

## Troubleshooting

**If deployment fails:**
- Make sure you're logged in: `firebase login --reauth`
- Check project ID: `firebase use studio-4604355629-9a458`
- Verify files exist: `ls -la public/`

**If files aren't accessible:**
- Wait a few seconds for CDN propagation
- Check Firebase Console > Hosting for deployment status
- Verify CORS headers in firebase.json

