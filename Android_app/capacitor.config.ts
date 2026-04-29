import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.quescreens.camp',
  appName: 'Queue Screens',
  webDir: 'www',
  server: {
    androidScheme: 'https',
    allowNavigation: [
      'https://digital.mashreq.com',
      'https://www.gstatic.com',
      'https://fonts.googleapis.com',
      'https://api.allorigins.win',
      'https://studio-4604355629-9a458.web.app',
      'https://studio-4604355629-9a458.firebaseapp.com',
      'https://us-central1-studio-4604355629-9a458.cloudfunctions.net',
      'https://europe-west1-studio-4604355629-9a458.cloudfunctions.net',
      'https://cdn.jsdelivr.net',
      'http://localhost:8787',
      'http://127.0.0.1:8787',
      'http://10.0.2.2:8787'
    ]
  },
  android: {
    allowMixedContent: true,
    buildOptions: {
      keystorePath: undefined,
      keystoreAlias: undefined,
    }
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: "#ff5e00",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true
    },
    StatusBar: {
      style: "dark",
      backgroundColor: "#ff5e00"
    }
  }
};

export default config;

