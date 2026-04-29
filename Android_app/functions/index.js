"use strict";

/**
 * Deploy (Blaze plan required for Functions):
 *   firebase functions:secrets:set SCREEN_API_KEY
 *   (paste the same API key string your Firebase Extension uses — one shared secret.)
 *   firebase deploy --only functions:screenApi,hosting
 *
 * Alternative auth env (Cloud Run / Console → screenApi → Variables): EXTENSION_API_KEY
 *
 * App: leave "Screen backend URL" empty to use the same host as "Update check URL"
 * (Firebase Hosting → /api/... rewrite). Set "Screen backend API key" to the same value as SCREEN_API_KEY.
 */

const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const app = require("./screenApiApp");

const screenApiKey = defineSecret("SCREEN_API_KEY");

exports.screenApi = onRequest(
  {
    region: "europe-west1",
    secrets: [screenApiKey],
    cors: true,
    invoker: "public",
    memory: "512MiB",
    timeoutSeconds: 120,
  },
  app
);
