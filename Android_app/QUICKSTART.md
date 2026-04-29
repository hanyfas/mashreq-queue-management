# Quick Start Guide

## First Time Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Open Android Studio:**
   ```bash
   npm run android
   ```
   
   This will:
   - Copy `index.html` to `www/`
   - Sync Capacitor
   - Open the project in Android Studio

## Building Your First APK

1. In Android Studio, wait for Gradle sync to complete
2. Go to **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
3. Find your APK at: `android/app/build/outputs/apk/debug/app-debug.apk`

## Testing on Your Phone

1. Enable Developer Options on your Android device:
   - Go to Settings → About Phone
   - Tap "Build Number" 7 times
   
2. Enable USB Debugging:
   - Go to Settings → Developer Options
   - Enable "USB Debugging"

3. Connect your phone via USB

4. In Android Studio, click the green **Run** button (▶️)

5. Select your device and click OK

## Making Changes to Your App

After editing `index.html`:

```bash
npm run build
```

Then rebuild in Android Studio.

## Common Commands

- `npm run build` - Copy HTML and sync to Android
- `npm run sync` - Sync Capacitor (without copying HTML)
- `npm run android` - Build and open in Android Studio
- `npm run copy-html` - Just copy index.html to www/

## Need Help?

See the full [README.md](README.md) for detailed instructions.

