# Firebase Storage Setup for App Updates

## Issue: 403 Permission Denied Error

If you're getting a `403 Permission denied` error when trying to access update files, you need to configure Firebase Storage security rules to allow public read access.

## Solution: Update Firebase Storage Rules

### Step 1: Open Firebase Console
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `studio-4604355629-9a458`

### Step 2: Navigate to Storage Rules
1. Click on **Storage** in the left sidebar
2. Click on the **Rules** tab

### Step 3: Update Security Rules
Replace the existing rules with the following:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      // Allow public read access for update files
      allow read: if true;
      // Require authentication for writes
      allow write: if request.auth != null;
    }
  }
}
```

### Step 4: Publish Rules
1. Click **Publish** to save the rules
2. Wait a few seconds for the rules to propagate

## File Structure in Firebase Storage

Upload these files to the root of your Firebase Storage bucket:

```
gs://studio-4604355629-9a458.firebasestorage.app/
├── version.json          (Update version information)
└── QueueScreens.apk     (APK file for distribution)
```

## version.json Format

Example `version.json` content:

```json
{
  "version": "1.09",
  "versionCode": 3,
  "downloadUrl": "https://firebasestorage.googleapis.com/v0/b/studio-4604355629-9a458.firebasestorage.app/o/QueueScreens.apk?alt=media",
  "releaseNotes": "Bug fixes and improvements",
  "minVersionCode": 1
}
```

## Testing

After updating the rules:
1. Try accessing the file directly in a browser:
   ```
   https://firebasestorage.googleapis.com/v0/b/studio-4604355629-9a458.firebasestorage.app/o/version.json?alt=media
   ```
2. You should see the JSON content, not a 403 error
3. Test the update check in the app

## Security Note

The rules above allow **public read access** to all files in your Storage bucket. This is necessary for the update feature to work without authentication. If you need more restrictive access, you can modify the rules to only allow specific files:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Allow public read for version.json and APK files only
    match /version.json {
      allow read: if true;
    }
    match /QueueScreens.apk {
      allow read: if true;
    }
    // Require authentication for all other files
    match /{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
  }
}
```

