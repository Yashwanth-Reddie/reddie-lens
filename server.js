"use strict";

/*
 * Yash Lens Flow backend
 * - POST /api/enquiries  -> data/enquiries.jsonl
 * - POST /api/bookings   -> data/bookings.jsonl
 * - GET  /api/health     -> health check
 * - GET  /api/admin/submissions (requires x-admin-key header)
 *
 * Uses only Node.js built-in modules. Node.js 18+ is recommended.
 */

const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");

loadEnvFile();
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 20 * 1024;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 12;
const rateBuckets = new Map();
const ADMIN_KEY = process.env.ADMIN_KEY || "";

function loadEnvFile() {
  // Small .env reader to avoid requiring third-party packages.
  try {
    const contents = require("node:fs").readFileSync(path.join(ROOT, ".env"), "utf8");
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match || match[1] in process.env) continue;
      let value = match[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      process.env[match[1]] = value;
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}


const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".mp4": "video/mp4",
  ".webp": "image/webp",
  ".gif": "image/gif"
};


const PUBLIC_FILES = new Set([
  "/", "/index.html", "/booking.html", "/admin.html",
  "/style.css", "/app.js", "/booking.js", "/admin.js"
]);

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(body);
}

function cleanText(value, maxLength = 1000) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\u0000/g, "").slice(0, maxLength);
}

function isValidPhone(value) {
  const phone = cleanText(value, 30);
  const digits = phone.replace(/\D/g, "");
  return /^[+\d][\d\s()+-]{6,19}$/.test(phone) && digits.length >= 7 && digits.length <= 15;
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return value >= todayKey;
}

async function readJsonBody(req) {
  const contentType = String(req.headers["content-type"] || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    const error = new Error("Content-Type must be application/json.");
    error.statusCode = 415;
    throw error;
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error("Request is too large.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid JSON object.");
    return parsed;
  } catch {
    const error = new Error("Please submit a valid form.");
    error.statusCode = 400;
    throw error;
  }
}

function enforceRateLimit(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.socket.remoteAddress) || "unknown";
  const now = Date.now();
  const recent = (rateBuckets.get(ip) || []).filter(timestamp => now - timestamp < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) return false;
  recent.push(now);
  rateBuckets.set(ip, recent);
  return true;
}

async function saveRecord(fileName, record) {
  await fs.mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  const filePath = path.join(DATA_DIR, fileName);
  await fs.appendFile(filePath, `${JSON.stringify(record)}\n`, { encoding: "utf8", mode: 0o600 });
}

async function loadRecords(fileName) {
  try {
    const content = await fs.readFile(path.join(DATA_DIR, fileName), "utf8");
    return content.split(/\r?\n/).filter(Boolean).slice(-500).reverse().map(line => {
      try { return JSON.parse(line); } catch { return null; }
    }).filter(Boolean);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function handleEnquiry(req, res) {
  const body = await readJsonBody(req);
  if (cleanText(body.website, 200)) return sendJson(res, 201, { ok: true }); // honeypot

  const name = cleanText(body.name, 100);
  const mobile = cleanText(body.mobile, 30);
  const project = cleanText(body.project, 100);
  const date = cleanText(body.date, 10);
  const venue = cleanText(body.venue, 160);
  const hours = cleanText(body.hours, 80);
  const budget = cleanText(body.budget, 80);
  const details = cleanText(body.details, 2000);

  if (name.length < 2) return sendJson(res, 400, { error: "Please enter your name." });
  if (!isValidPhone(mobile)) return sendJson(res, 400, { error: "Please enter a valid mobile number." });
  if (!project) return sendJson(res, 400, { error: "Please select a project type." });
  if (date && !isValidDate(date)) return sendJson(res, 400, { error: "Please enter a valid event date that is not in the past." });

  const record = {
    id: crypto.randomUUID(),
    type: "enquiry",
    createdAt: new Date().toISOString(),
    name, mobile, project,
    date: date || null,
    venue: venue || null,
    hours: hours || null,
    budget: budget || null,
    details: details || null
  };

  await saveRecord("enquiries.jsonl", record);
  return sendJson(res, 201, { ok: true, id: record.id, message: "Enquiry received." });
}

async function handleBooking(req, res) {
  const body = await readJsonBody(req);
  if (cleanText(body.website, 200)) return sendJson(res, 201, { ok: true }); // honeypot

  const name = cleanText(body.name, 100);
  const mobile = cleanText(body.mobile, 30);
  const date = cleanText(body.date, 10);
  const project = cleanText(body.project, 100);
  const venue = cleanText(body.venue, 160);
  const hours = cleanText(body.hours, 80);
  const budget = cleanText(body.budget, 80);
  const details = cleanText(body.details, 2000);

  if (name.length < 2) return sendJson(res, 400, { error: "Please enter your name." });
  if (!isValidPhone(mobile)) return sendJson(res, 400, { error: "Please enter a valid mobile number." });
  if (!isValidDate(date)) return sendJson(res, 400, { error: "Please select a valid future date." });
  if (!project) return sendJson(res, 400, { error: "Please select a project type." });
  if (venue.length < 2) return sendJson(res, 400, { error: "Please enter the venue or location." });

  const record = {
    id: crypto.randomUUID(),
    type: "booking-request",
    createdAt: new Date().toISOString(),
    date, name, mobile, project, venue,
    hours: hours || null,
    budget: budget || null,
    details: details || null,
    status: "pending"
  };

  await saveRecord("bookings.jsonl", record);
  return sendJson(res, 201, { ok: true, id: record.id, message: "Booking request received." });
}


async function serveStatic(req, res, pathname) {
  const isAllowedPage = PUBLIC_FILES.has(pathname);
  const isAssetRequest = pathname.startsWith("/assets/");

  if (!isAllowedPage && !isAssetRequest) {
    return sendJson(res, 404, { error: "Not found." });
  }

  const requestedPath =
    pathname === "/" ? "index.html" : pathname.slice(1);

  const filePath = path.resolve(ROOT, requestedPath);

  // Allow images only from the assets folder.
  if (isAssetRequest) {
    const assetsRoot =
      path.resolve(ROOT, "assets") + path.sep;

    if (!filePath.startsWith(assetsRoot)) {
      return sendJson(res, 403, { error: "Access denied." });
    }
  }

  try {
    const content = await fs.readFile(filePath);

    const extension = path.extname(filePath).toLowerCase();
    const contentType =
      MIME_TYPES[extension] || "application/octet-stream";

    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": content.length,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin"
    });

    if (req.method === "HEAD") {
      return res.end();
    }

    return res.end(content);

  } catch (error) {
    if (error.code === "ENOENT") {
      return sendJson(res, 404, {
        error: "Image or page not found."
      });
    }

    throw error;
  }
}


const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const pathname = decodeURIComponent(url.pathname);

    if (req.method === "GET" && pathname === "/api/health") {
      return sendJson(res, 200, { ok: true, service: "Yash Lens Flow API" });
    }

    if (req.method === "POST" && (pathname === "/api/enquiries" || pathname === "/api/bookings")) {
      if (!enforceRateLimit(req)) return sendJson(res, 429, { error: "Too many submissions. Please try again later." });
      return pathname === "/api/enquiries" ? await handleEnquiry(req, res) : await handleBooking(req, res);
    }

    if (req.method === "GET" && pathname === "/api/admin/submissions") {
      if (!ADMIN_KEY) return sendJson(res, 503, { error: "Admin access is not configured. Set ADMIN_KEY in your .env file." });
      const suppliedKey = req.headers["x-admin-key"] || "";
      const a = Buffer.from(String(suppliedKey));
      const b = Buffer.from(ADMIN_KEY);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return sendJson(res, 401, { error: "Invalid admin key." });
      const [enquiries, bookings] = await Promise.all([
        loadRecords("enquiries.jsonl"),
        loadRecords("bookings.jsonl")
      ]);
      return sendJson(res, 200, { enquiries, bookings });
    }

    if (req.method === "GET" || req.method === "HEAD") return await serveStatic(req, res, pathname);
    return sendJson(res, 405, { error: "Method not allowed." });
  } catch (error) {
    console.error("Request error:", error);
    if (!res.headersSent) sendJson(res, error.statusCode || 500, { error: error.statusCode ? error.message : "Server error. Please try again." });
    else res.end();
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Yash Lens Flow is running at http://localhost:${PORT}`);
  console.log(`Admin page: http://localhost:${PORT}/admin.html`);
  if (!ADMIN_KEY) console.warn("ADMIN_KEY is not set. Create a .env file to enable the submissions dashboard.");
});
