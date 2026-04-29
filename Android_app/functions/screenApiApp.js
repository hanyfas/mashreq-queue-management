"use strict";

const { randomUUID } = require("crypto");
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");

function ensureAdmin() {
  if (admin.apps.length) return;
  const explicit = process.env.FIREBASE_STORAGE_BUCKET;
  const projectId = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT;
  const fallbackBucket = projectId ? `${projectId}.firebasestorage.app` : undefined;
  const storageBucket = explicit || fallbackBucket;
  admin.initializeApp(storageBucket ? { storageBucket } : {});
}

function requireApiKey(req, res, next) {
  const key = String(
    process.env.SCREEN_API_KEY ||
      process.env.EXTENSION_API_KEY ||
      process.env.API_KEY ||
      ""
  ).trim();
  if (!key) {
    res
      .status(500)
      .json({
        error:
          "Server misconfigured: set secret SCREEN_API_KEY or env EXTENSION_API_KEY",
      });
    return;
  }
  const auth = (req.headers.authorization || "").trim();
  const rawToken = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7) : "";
  const token = String(rawToken).trim();
  if (token !== key) {
    res.status(401).json({
      error: "Unauthorized",
      hint:
        "Send header Authorization: Bearer <value> exactly matching secret SCREEN_API_KEY (or env EXTENSION_API_KEY).",
    });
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
app.use(cors({ origin: true }));
app.use(express.json({ limit: "20mb" }));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "screenApi" });
});

app.use("/api", requireApiKey);

app.get("/api/accounts/:accountId/branches", async (req, res) => {
  try {
    ensureAdmin();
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
    ensureAdmin();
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
    ensureAdmin();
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
    ensureAdmin();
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
    ensureAdmin();
    const db = admin.firestore();
    const col = branchRef(db, req.params.accountId, req.params.branchId).collection("screens");
    const body = req.body || {};
    if (body.screenId === undefined || body.screenId === "") {
      res.status(400).json({ error: "screenId required" });
      return;
    }
    const existing = await col.where("screenId", "==", String(body.screenId)).limit(1).get();
    if (!existing.empty) {
      res.status(409).json({
        error: "Screen with this screenId already exists",
        id: existing.docs[0].id,
      });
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
    ensureAdmin();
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
    const body = req.body || {};
    const patch = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
    if (body.status !== undefined) patch.status = String(body.status).toLowerCase().trim();
    if (body.agent !== undefined) patch.agent = body.agent;
    await ref.set(patch, { merge: true });
    const snap = await ref.get();
    res.json({ id: snap.id, ...snap.data() });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.delete("/api/accounts/:accountId/branches/:branchId/screens/:screenId", async (req, res) => {
  try {
    ensureAdmin();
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
    ensureAdmin();
    const db = admin.firestore();
    const col = branchRef(db, req.params.accountId, req.params.branchId).collection("telemetry");
    const snap = await col.limit(200).get();
    const devices = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    res.json({ devices });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.get("/api/accounts/:accountId/branches/:branchId/telemetry/:deviceCode", async (req, res) => {
  try {
    ensureAdmin();
    const db = admin.firestore();
    const ref = branchRef(db, req.params.accountId, req.params.branchId)
      .collection("telemetry")
      .doc(String(req.params.deviceCode));
    const snap = await ref.get();
    if (!snap.exists) {
      res.status(404).json({ error: "Telemetry doc not found" });
      return;
    }
    res.json({ id: snap.id, ...snap.data() });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.get("/api/accounts/:accountId/branches/:branchId/telemetry-folders", async (req, res) => {
  try {
    ensureAdmin();
    const db = admin.firestore();
    const snap = await branchRef(db, req.params.accountId, req.params.branchId)
      .collection("telemetryFolders")
      .get();
    const folders = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => {
        const oa = typeof a.sortOrder === "number" ? a.sortOrder : 0;
        const ob = typeof b.sortOrder === "number" ? b.sortOrder : 0;
        if (oa !== ob) return oa - ob;
        return String(a.name || "").localeCompare(String(b.name || ""));
      });
    res.json({ folders });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.post("/api/accounts/:accountId/branches/:branchId/telemetry-folders", async (req, res) => {
  try {
    ensureAdmin();
    const db = admin.firestore();
    const name = String((req.body && req.body.name) || "").trim();
    if (!name) {
      res.status(400).json({ error: "name required" });
      return;
    }
    const col = branchRef(db, req.params.accountId, req.params.branchId).collection("telemetryFolders");
    const ref = await col.add({
      name: name.slice(0, 120),
      sortOrder: Date.now(),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    const created = await ref.get();
    res.status(201).json({ id: created.id, ...created.data() });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.delete("/api/accounts/:accountId/branches/:branchId/telemetry-folders/:folderId", async (req, res) => {
  try {
    ensureAdmin();
    const db = admin.firestore();
    const folderId = String(req.params.folderId || "").trim();
    if (!folderId) {
      res.status(400).json({ error: "folderId required" });
      return;
    }
    const bRef = branchRef(db, req.params.accountId, req.params.branchId);
    const folderRef = bRef.collection("telemetryFolders").doc(folderId);
    const fSnap = await folderRef.get();
    if (!fSnap.exists) {
      res.status(404).json({ error: "Folder not found" });
      return;
    }
    const telemSnap = await bRef.collection("telemetry").limit(500).get();
    let batch = db.batch();
    let ops = 0;
    let cleared = 0;
    for (const doc of telemSnap.docs) {
      const data = doc.data() || {};
      if (String(data.cmsFolderId || "") === folderId) {
        batch.update(doc.ref, {
          cmsFolderId: admin.firestore.FieldValue.delete(),
          cmsUpdatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        ops++;
        cleared++;
        if (ops >= 450) {
          await batch.commit();
          batch = db.batch();
          ops = 0;
        }
      }
    }
    if (ops > 0) await batch.commit();
    await folderRef.delete();
    res.json({ ok: true, deletedFolderId: folderId, devicesUnassigned: cleared });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.delete("/api/accounts/:accountId/branches/:branchId/telemetry/:deviceCode", async (req, res) => {
  try {
    ensureAdmin();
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
        hint: "Increase “online window” minutes in CMS to match this check, or wait until the device stops heartbeating.",
      });
      return;
    }
    await ref.delete();
    res.json({ ok: true, deleted: deviceCode });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.patch("/api/accounts/:accountId/branches/:branchId/telemetry/:deviceCode", async (req, res) => {
  try {
    ensureAdmin();
    const db = admin.firestore();
    const deviceCode = String(req.params.deviceCode || "").trim();
    if (!deviceCode) {
      res.status(400).json({ error: "deviceCode required" });
      return;
    }
    const ref = branchRef(db, req.params.accountId, req.params.branchId)
      .collection("telemetry")
      .doc(deviceCode);
    const body = req.body || {};
    const patch = {
      cmsUpdatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    if (Object.prototype.hasOwnProperty.call(body, "cmsAssignedScreenId")) {
      const v = body.cmsAssignedScreenId;
      if (v === null || v === undefined || String(v).trim() === "") {
        patch.cmsAssignedScreenId = admin.firestore.FieldValue.delete();
      } else {
        const n = parseInt(String(v).trim(), 10);
        if (Number.isNaN(n) || n < 1) {
          res.status(400).json({ error: "cmsAssignedScreenId must be a positive integer or empty to clear" });
          return;
        }
        patch.cmsAssignedScreenId = String(n);
      }
    }

    if (Object.prototype.hasOwnProperty.call(body, "cmsNotes")) {
      const notes = body.cmsNotes == null ? "" : String(body.cmsNotes);
      patch.cmsNotes = notes.slice(0, 2000);
    }

    if (Object.prototype.hasOwnProperty.call(body, "cmsDisplayName")) {
      const nm = body.cmsDisplayName == null ? "" : String(body.cmsDisplayName).trim();
      if (nm === "") {
        patch.cmsDisplayName = admin.firestore.FieldValue.delete();
      } else {
        patch.cmsDisplayName = nm.slice(0, 120);
      }
    }

    if (Object.prototype.hasOwnProperty.call(body, "cmsLayoutType")) {
      const lt = body.cmsLayoutType == null ? "" : String(body.cmsLayoutType).trim().toLowerCase();
      if (lt === "" || lt === "clear") {
        patch.cmsLayoutType = admin.firestore.FieldValue.delete();
      } else {
        const allowed = new Set(["normal", "ultrawide", "vertical", "split"]);
        if (!allowed.has(lt)) {
          res.status(400).json({
            error: "cmsLayoutType must be one of: normal, ultrawide, vertical, split, or empty to clear",
          });
          return;
        }
        patch.cmsLayoutType = lt;
      }
    }

    if (Object.prototype.hasOwnProperty.call(body, "cmsWaitingTickerVisible")) {
      const v = body.cmsWaitingTickerVisible;
      if (v === null || v === undefined || v === "") {
        patch.cmsWaitingTickerVisible = admin.firestore.FieldValue.delete();
      } else if (v === true || v === "true" || v === 1 || v === "1") {
        patch.cmsWaitingTickerVisible = true;
      } else if (v === false || v === "false" || v === 0 || v === "0") {
        patch.cmsWaitingTickerVisible = false;
      } else {
        res.status(400).json({
          error: "cmsWaitingTickerVisible must be true, false, or empty to clear",
        });
        return;
      }
    }

    if (Object.prototype.hasOwnProperty.call(body, "cmsFolderId")) {
      const v = body.cmsFolderId;
      if (v === null || v === undefined || String(v).trim() === "") {
        patch.cmsFolderId = admin.firestore.FieldValue.delete();
      } else {
        const fid = String(v).trim();
        const folderSnap = await branchRef(db, req.params.accountId, req.params.branchId)
          .collection("telemetryFolders")
          .doc(fid)
          .get();
        if (!folderSnap.exists) {
          res.status(400).json({ error: "cmsFolderId: folder not found for this branch" });
          return;
        }
        patch.cmsFolderId = fid;
      }
    }

    if (Object.keys(patch).length <= 1) {
      res.status(400).json({
        error:
          "No supported fields to patch. Use cmsDisplayName, cmsAssignedScreenId, cmsLayoutType, cmsWaitingTickerVisible, cmsNotes, and/or cmsFolderId.",
      });
      return;
    }

    await ref.set(patch, { merge: true });
    const snap = await ref.get();
    res.json({ ok: true, id: snap.id, ...snap.data() });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

app.post(
  "/api/accounts/:accountId/branches/:branchId/telemetry/:deviceCode/screenshot-request",
  async (req, res) => {
    try {
      ensureAdmin();
      const db = admin.firestore();
      const token = randomUUID();
      const ref = branchRef(db, req.params.accountId, req.params.branchId)
        .collection("telemetry")
        .doc(String(req.params.deviceCode));
      await ref.set(
        {
          screenshotCaptureToken: token,
          screenshotCaptureRequestedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      res.json({ ok: true, token });
    } catch (e) {
      res.status(500).json({ error: String(e.message || e) });
    }
  }
);

app.post("/api/accounts/:accountId/branches/:branchId/telemetry/heartbeat", async (req, res) => {
  try {
    ensureAdmin();
    const db = admin.firestore();
    const body = req.body || {};
    if (!body.deviceCode) {
      res.status(400).json({ error: "deviceCode required" });
      return;
    }
    const ref = branchRef(db, req.params.accountId, req.params.branchId)
      .collection("telemetry")
      .doc(String(body.deviceCode));
    const offline =
      body.offline === true ||
      body.offline === "true" ||
      body.offline === 1 ||
      body.offline === "1";
    if (offline) {
      await ref.set(
        {
          deviceCode: String(body.deviceCode),
          screenId: body.screenId != null ? String(body.screenId) : "",
          appVersion: body.appVersion || "",
          screenStatus: body.screenStatus || "",
          lastSeenAt: admin.firestore.Timestamp.fromMillis(0),
          offlineNotifiedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      res.json({ ok: true, offline: true });
      return;
    }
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
    ensureAdmin();
    const db = admin.firestore();
    const body = req.body || {};
    const deviceCode = body.deviceCode != null ? String(body.deviceCode) : "";
    if (!deviceCode) {
      res.status(400).json({ error: "deviceCode required" });
      return;
    }
    const telRef = branchRef(db, req.params.accountId, req.params.branchId)
      .collection("telemetry")
      .doc(deviceCode);
    const telSnap = await telRef.get();
    if (!telSnap.exists) {
      res.status(404).json({ error: "Telemetry doc not found for deviceCode" });
      return;
    }
    const telData = telSnap.data() || {};
    const expectedToken = telData.screenshotCaptureToken || "";
    const deliverToken = body.deliverToken != null ? String(body.deliverToken) : "";

    if (body.error) {
      if (!expectedToken || deliverToken !== expectedToken) {
        res.status(403).json({ error: "deliverToken must match active screenshotCaptureToken" });
        return;
      }
      await telRef.set(
        {
          lastScreenshotError: String(body.error).slice(0, 500),
          lastScreenshotAt: admin.firestore.FieldValue.serverTimestamp(),
          screenshotLastDeliveredToken: deliverToken,
          lastScreenshotUrl: admin.firestore.FieldValue.delete(),
          lastScreenshotPath: admin.firestore.FieldValue.delete(),
        },
        { merge: true }
      );
      res.json({ ok: true, cleared: true });
      return;
    }

    if (!expectedToken || deliverToken !== expectedToken) {
      res.status(403).json({ error: "deliverToken must match screenshotCaptureToken on telemetry doc" });
      return;
    }

    const raw = body.imageBase64 || "";
    const b64 = raw.includes(",") ? raw.split(",").pop() : raw;
    if (!b64) {
      res.status(400).json({ error: "imageBase64 required" });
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
    const safeDev = encodeURIComponent(deviceCode);
    const objectPath = `screen-captures/${req.params.accountId}/${safeBranch}/device-${safeDev}/${Date.now()}.png`;
    const file = bucket.file(objectPath);
    await file.save(buf, {
      contentType: "image/png",
      resumable: false,
      metadata: { cacheControl: "public, max-age=300" },
    });
    try {
      await file.makePublic();
    } catch (_) {}
    let publicUrl = `https://storage.googleapis.com/${bucket.name}/${objectPath}`;
    try {
      const [meta] = await file.getMetadata();
      if (meta.mediaLink) publicUrl = meta.mediaLink;
    } catch (_) {}

    await telRef.set(
      {
        lastScreenshotPath: objectPath,
        lastScreenshotUrl: publicUrl,
        lastScreenshotAt: admin.firestore.FieldValue.serverTimestamp(),
        screenshotLastDeliveredToken: deliverToken,
        lastScreenshotError: admin.firestore.FieldValue.delete(),
      },
      { merge: true }
    );

    res.json({ ok: true, path: objectPath, url: publicUrl });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
});

module.exports = app;
