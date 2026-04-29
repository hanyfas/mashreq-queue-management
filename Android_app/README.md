# Mashreq Queue Management System - Android App

This is the Android version of the Mashreq Bank Queue Management System, built using Capacitor to wrap the web application as a native Android app.

## Prerequisites

Before building the Android app, make sure you have the following installed:

1. **Node.js** (v16 or higher) - [Download](https://nodejs.org/)
2. **Android Studio** - [Download](https://developer.android.com/studio)
3. **Java Development Kit (JDK)** - JDK 11 or higher
4. **Android SDK** - Installed via Android Studio

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Sync Capacitor

This will create the Android project structure:

```bash
npm run sync
```

### 3. Open in Android Studio

```bash
npm run open:android
```

Or manually:
- Open Android Studio
- Select "Open an Existing Project"
- Navigate to the `android` folder in this directory

### 4. Build the APK

In Android Studio:
1. Go to **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
2. Wait for the build to complete
3. The APK will be located at: `android/app/build/outputs/apk/debug/app-debug.apk`

### 5. Build a Signed Release APK (for production)

1. In Android Studio, go to **Build** → **Generate Signed Bundle / APK**
2. Select **APK**
3. Create or select a keystore
4. Fill in the keystore information
5. Select **release** build variant
6. Click **Finish**

## Development

### Making Changes

1. Edit `index.html` in the root directory
2. Copy it to `www/` directory: `cp index.html www/`
3. Run `npm run sync` to sync changes to Android
4. Rebuild in Android Studio

**Tip:** You can edit `index.html` directly in the `www/` directory, but remember to keep the root `index.html` in sync for version control.

### Testing on Device

1. Enable **Developer Options** on your Android device
2. Enable **USB Debugging**
3. Connect your device via USB
4. In Android Studio, click the **Run** button (green play icon)
5. Select your device from the list

## Project Structure

```
Android_app/
├── index.html          # Main web app file (source)
├── www/                # Web assets directory (for Capacitor)
│   └── index.html      # Copied from root (sync this when making changes)
├── package.json        # Node.js dependencies
├── capacitor.config.ts # Capacitor configuration
├── android/            # Android project (generated)
│   ├── app/
│   │   ├── src/
│   │   │   └── main/
│   │   │       ├── AndroidManifest.xml
│   │   │       ├── java/
│   │   │       └── res/
│   │   └── build.gradle
│   └── build.gradle
└── README.md
```

**Note:** When you edit `index.html`, make sure to copy it to the `www/` directory or run `npm run sync` to update the Android project.

## Features

- ✅ Native Android app wrapper
- ✅ Firebase integration
- ✅ API connectivity
- ✅ Local storage support
- ✅ Full-screen display
- ✅ Status bar customization
- ✅ Splash screen

## Configuration

### App ID and Name

Edit `capacitor.config.ts` to change:
- `appId`: Your app's unique identifier (e.g., `com.mashreq.queue`)
- `appName`: Display name of the app

### Permissions

The app requires internet permission for API calls and Firebase connectivity. This is automatically configured.

## Troubleshooting

### Build Errors

- **Gradle sync failed**: Make sure Android Studio has the latest Gradle plugin
- **SDK not found**: Install required SDK versions via Android Studio's SDK Manager
- **Build tools missing**: Install Android Build Tools via SDK Manager

### Runtime Issues

- **White screen**: Check that `index.html` is in the root directory
- **API calls failing**: Verify network permissions in AndroidManifest.xml
- **Firebase not working**: Ensure internet permission is granted

## Support

For issues or questions, please refer to:
- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Android Developer Guide](https://developer.android.com/guide)

