"use strict";

const path = require("path");
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");

function initFirebaseAdmin() {
  if (admin.apps.length) return;
  const bucket = process.env.FIREBASE_STORAGE_BUCKET;
  const opts = {};
  if (bucket) opts.storageBucket = bucket;

  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (json) {
    admin.initializeApp({
      ...opts,
      credential: admin.credential.cert(JSON.parse(json)),
    });
    return;
  }
  const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (keyFile) {
    const abs = path.isAbsolute(keyFile)
      ? keyFile
      : path.resolve(process.cwd(), keyFile);
    admin.initializeApp({
      ...opts,
      credential: admin.credential.cert(require(abs)),
    });
    return;
  }
  admin.initializeApp(opts);
}

function requireApiKey(req, res, next) {
  const key = (process.env.SCREEN_API_KEY || process.env.API_KEY || "").trim();
  if (!key) {
    res.status(500).json({ error: "Server misconfigured: SCREEN_API_KEY or API_KEY missing" });
    return;
  }
  const auth = (req.headers.authorization || "").trim();
  const rawToken = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7) : "";
  const token = String(rawToken).trim();
  if (token !== key) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

function branchRef(db, accountId, branchId) {
  return db
    .collection("accounts")
    .doc(accountId)
    .collection("branches")
    .doc(branchId);
}

function lastSeenAtToMillis(ls) {
  if (!ls) return 0;
  if (typeof ls.toMillis === "function") return ls.toMillis();
  if (typeof ls === "object") {
    const s = ls._seconds != null ? ls._seconds : ls.seconds;
    if (s != null && s !== "") {
      const n = typeof s === "number" ? s : parseInt(String(s), 10);
      if (!Number.isNaN(n)) return n * 1000;
    }
  }
  if (typeof ls === "string") {
    const t = Date.parse(ls);
    return Number.isNaN(t) ? 0 : t;
  }
  return 0;
}

async function findScreenDocRef(db, accountId, branchId, screenId) {
  const col = branchRef(db, accountId, branchId).collection("screens");
  const raw = decodeURIComponent(String(screenId ?? "").trim());
  if (!raw) return null;

  const tryVal = async (val) => {
    const q = await col.where("screenId", "==", val).limit(1).get();
    if (!q.empty) return q.docs[0].ref;
    return null;
  };

  let ref = await tryVal(raw);
  if (ref) return ref;

  const n = Number(raw);
  if (!Number.isNaN(n) && Number.isFinite(n) && String(n) === raw) {
    ref = await tryVal(n);
    if (ref) return ref;
  }

  const byDoc = col.doc(raw);
  const snap = await byDoc.get();
  if (snap.exists) return byDoc;

  return null;
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "20mb" }));

const PORT = Number(process.env.PORT || 8787);

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api", requireApiKey);

app.get("/api/accounts/:accountId/branches", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const accountId = req.params.accountId;
    const snap = await db.collection("accounts").doc(accountId).collection("branches").get();
    const branches = snap.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));
    branches.sort((a, b) => String(a.id).localeCompare(String(b.id)));
    res.json({ branches });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.get("/api/accounts/:accountId/branches/:branchId", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const snap = await branchRef(db, req.params.accountId, req.params.branchId).get();
    if (!snap.exists) {
      res.status(404).json({ error: "Branch not found" });
      return;
    }
    res.json({ id: snap.id, ...snap.data() });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.patch("/api/accounts/:accountId/branches/:branchId", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const ref = branchRef(db, req.params.accountId, req.params.branchId);
    const patch = {};
    if (req.body && req.body.customMessage !== undefined)
      patch.customMessage = req.body.customMessage;
    if (Object.keys(patch).length === 0) {
      res.status(400).json({ error: "No supported fields (customMessage)" });
      return;
    }
    patch.updatedAt = admin.firestore.FieldValue.serverTimestamp();
    await ref.set(patch, { merge: true });
    const snap = await ref.get();
    res.json({ id: snap.id, ...snap.data() });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.get("/api/accounts/:accountId/branches/:branchId/screens", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const col = branchRef(db, req.params.accountId, req.params.branchId).collection("screens");
    const snap = await col.get();
    const screens = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ screens });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.post("/api/accounts/:accountId/branches/:branchId/screens", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const col = branchRef(db, req.params.accountId, req.params.branchId).collection("screens");
    const body = req.body || {};
    if (body.screenId === undefined || body.screenId === "") {
      res.status(400).json({ error: "screenId required" });
      return;
    }
    const existing = await col.where("screenId", "==", String(body.screenId)).limit(1).get();
    if (!existing.empty) {
      res.status(409).json({ error: "Screen with this screenId already exists", id: existing.docs[0].id });
      return;
    }
    const doc = {
      screenId: String(body.screenId),
      status: (body.status || "off").toLowerCase(),
      agent: body.agent || "",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    const ref = await col.add(doc);
    const created = await ref.get();
    res.status(201).json({ id: created.id, ...created.data() });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.patch("/api/accounts/:accountId/branches/:branchId/screens/:screenId", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const ref = await findScreenDocRef(db, req.params.accountId, req.params.branchId, req.params.screenId);
    if (!ref) {
      res.status(404).json({ error: "Screen not found" });
      return;
    }
    const body = req.body || {};
    const patch = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
    if (body.status !== undefined) patch.status = String(body.status).toLowerCase().trim();
    if (body.agent !== undefined) patch.agent = body.agent;
    if (body.screenshotRequested !== undefined) patch.screenshotRequested = !!body.screenshotRequested;
    await ref.set(patch, { merge: true });
    const snap = await ref.get();
    res.json({ id: snap.id, ...snap.data() });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.delete("/api/accounts/:accountId/branches/:branchId/screens/:screenId", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const ref = await findScreenDocRef(
      db,
      req.params.accountId,
      req.params.branchId,
      req.params.screenId
    );
    if (!ref) {
      res.status(404).json({ error: "Screen not found" });
      return;
    }
    await ref.delete();
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.get("/api/accounts/:accountId/branches/:branchId/telemetry", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const col = branchRef(db, req.params.accountId, req.params.branchId).collection("telemetry");
    const snap = await col.limit(200).get();
    const devices = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ devices });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.delete("/api/accounts/:accountId/branches/:branchId/telemetry/:deviceCode", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const deviceCode = String(req.params.deviceCode || "").trim();
    if (!deviceCode) {
      res.status(400).json({ error: "deviceCode required" });
      return;
    }
    let windowMinutes = parseInt(String(req.query.windowMinutes || "15"), 10);
    if (Number.isNaN(windowMinutes)) windowMinutes = 15;
    windowMinutes = Math.min(1440, Math.max(1, windowMinutes));
    const windowMs = windowMinutes * 60 * 1000;

    const ref = branchRef(db, req.params.accountId, req.params.branchId)
      .collection("telemetry")
      .doc(deviceCode);
    const snap = await ref.get();
    if (!snap.exists) {
      res.status(404).json({ error: "Telemetry doc not found" });
      return;
    }
    const data = snap.data() || {};
    const lastMs = lastSeenAtToMillis(data.lastSeenAt);
    if (lastMs > 0 && Date.now() - lastMs <= windowMs) {
      res.status(409).json({
        error: "Device still within online window; only stale (offline) rows can be removed.",
      });
      return;
    }
    await ref.delete();
    res.json({ ok: true, deleted: deviceCode });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.post("/api/accounts/:accountId/branches/:branchId/telemetry/heartbeat", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const body = req.body || {};
    if (!body.deviceCode) {
      res.status(400).json({ error: "deviceCode required" });
      return;
    }
    const ref = branchRef(db, req.params.accountId, req.params.branchId)
      .collection("telemetry")
      .doc(String(body.deviceCode));
    await ref.set(
      {
        deviceCode: String(body.deviceCode),
        screenId: body.screenId != null ? String(body.screenId) : "",
        appVersion: body.appVersion || "",
        screenStatus: body.screenStatus || "",
        lastSeenAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.post("/api/accounts/:accountId/branches/:branchId/telemetry/screenshot", async (req, res) => {
  try {
    initFirebaseAdmin();
    const db = admin.firestore();
    const body = req.body || {};
    const screenId = body.screenId != null ? String(body.screenId) : "";
    if (!screenId) {
      res.status(400).json({ error: "screenId required" });
      return;
    }
    const screenRef = await findScreenDocRef(db, req.params.accountId, req.params.branchId, screenId);
    if (!screenRef) {
      res.status(404).json({ error: "Screen not found" });
      return;
    }

    if (body.error) {
      await screenRef.set(
        {
          screenshotRequested: false,
          lastScreenshotError: String(body.error).slice(0, 500),
          lastScreenshotAt: admin.firestore.FieldValue.serverTimestamp(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      res.json({ ok: true, cleared: true });
      return;
    }

    const raw = body.imageBase64 || "";
    const b64 = raw.includes(",") ? raw.split(",").pop() : raw;
    if (!b64) {
      res.status(400).json({ error: "imageBase64 required unless sending error" });
      return;
    }

    const buf = Buffer.from(b64, "base64");
    const bucketName =
      process.env.FIREBASE_STORAGE_BUCKET || admin.app().options.storageBucket;
    if (!bucketName) {
      res.status(500).json({ error: "storage bucket not configured" });
      return;
    }
    const bucket = admin.storage().bucket(bucketName);
    const safeBranch = encodeURIComponent(req.params.branchId);
    const objectPath = `screen-captures/${req.params.accountId}/${safeBranch}/screen-${screenId}/${Date.now()}.png`;
    const file = bucket.file(objectPath);
    await file.save(buf, {
      contentType: "image/png",
      resumable: false,
      metadata: { cacheControl: "public, max-age=300" },
    });
    try {
      await file.makePublic();
    } catch (_) {
      /* bucket may use uniform access; public URL may still work via token */
    }
    let publicUrl = `https://storage.googleapis.com/${bucket.name}/${objectPath}`;
    try {
      const [meta] = await file.getMetadata();
      if (meta.mediaLink) publicUrl = meta.mediaLink;
    } catch (_) {}

    await screenRef.set(
      {
        screenshotRequested: false,
        lastScreenshotPath: objectPath,
        lastScreenshotUrl: publicUrl,
        lastScreenshotAt: admin.firestore.FieldValue.serverTimestamp(),
        lastScreenshotError: admin.firestore.FieldValue.delete(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    res.json({ ok: true, path: objectPath, url: publicUrl });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.listen(PORT, () => {
  console.log("screen-control-backend listening on " + PORT);
});
