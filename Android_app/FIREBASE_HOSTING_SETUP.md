# Firebase Hosting Setup (Recommended)

Firebase Hosting is the easiest way to serve your update files. It provides simple, direct URLs without metadata issues.

## Quick Setup

### 1. Install Firebase CLI
```bash
npm install -g firebase-tools
```

### 2. Login to Firebase
```bash
firebase login
```

### 3. Initialize Hosting
```bash
cd /path/to/your/project
firebase init hosting
```

When prompted:
- Select your Firebase project: `studio-4604355629-9a458`
- Public directory: `public` (or create a new folder)
- Single-page app: No
- GitHub deployments: No (optional)

### 4. Create Public Directory Structure
```bash
mkdir -p public
```

### 5. Add Your Files
Copy your files to the `public` directory:
```bash
cp version.json public/
cp QueueScreens.apk public/
```

### 6. Deploy
```bash
firebase deploy --only hosting
```

## Your URLs Will Be:
- `https://studio-4604355629-9a458.web.app/version.json`
- `https://studio-4604355629-9a458.web.app/QueueScreens.apk`

Or with custom domain:
- `https://your-custom-domain.com/version.json`
- `https://your-custom-domain.com/QueueScreens.apk`

## Update App Code

Change in `index.html`:

```javascript
// Change this:
this.updateCheckUrl = "https://firebasestorage.googleapis.com/v0/b/studio-4604355629-9a458.firebasestorage.app/o/";
this.useFirebaseStorage = true;

// To this:
this.updateCheckUrl = "https://studio-4604355629-9a458.web.app/";
this.useFirebaseStorage = false;
```

## Updating Files

To update files:
1. Replace files in `public/` directory
2. Run: `firebase deploy --only hosting`
3. Files are live immediately

## Advantages

✅ **Simple URLs** - No encoding, no metadata  
✅ **Direct file access** - Files served as-is  
✅ **Fast CDN** - Global content delivery  
✅ **Free tier** - 10 GB storage, 360 MB/day transfer  
✅ **Easy updates** - Just deploy new files  
✅ **No CORS issues** - Works everywhere  

## File Size Limits

- Free tier: 10 GB total storage
- Individual file: No specific limit (APK files are fine)
- Transfer: 360 MB/day (should be plenty for updates)

## Alternative: Simple HTTP Server

If you prefer a simple HTTP server:

1. Upload files to your web server
2. Update `updateCheckUrl` to your domain
3. Set `useFirebaseStorage = false`

Example:
```javascript
this.updateCheckUrl = "https://yourdomain.com/";
this.useFirebaseStorage = false;
```

