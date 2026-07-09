const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = __dirname;
const port = Number(process.env.PORT || 4173);
const botToken = process.env.BOT_TOKEN || "";
const publicBaseUrl = process.env.PUBLIC_BASE_URL || "";
const plategaApiUrl = process.env.PLATEGA_API_URL || "";
const plategaApiToken = process.env.PLATEGA_API_TOKEN || "";

const demoUsers = new Map();
const payments = new Map();

function defaultUser(id = 728184757, firstName = "Пользователь") {
  return {
    user: { id, first_name: firstName },
    balance: 0,
    serverId: "nl",
    referrals: { count: 0, earned: 0 },
    subscription: {
      status: "active",
      daysLeft: 21,
      devicesUsed: 0,
      devicesLimit: 5,
    },
  };
}

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

function send(res, status, body, contentType = "application/json; charset=utf-8") {
  const payload = typeof body === "string" ? body : JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, X-Telegram-Init-Data",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  });
  res.end(payload);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) {
        req.destroy();
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function verifyTelegramInitData(initData) {
  if (!botToken || !initData) return { ok: true, demo: true, user: null };

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  params.delete("hash");
  if (!hash) return { ok: false };

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secret = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const calculated = crypto.createHmac("sha256", secret).update(dataCheckString).digest("hex");
  const ok =
    hash.length === calculated.length &&
    crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(calculated, "hex"));

  let user = null;
  try {
    user = params.get("user") ? JSON.parse(params.get("user")) : null;
  } catch {
    user = null;
  }
  return { ok, user };
}

function mockCheckout(url) {
  const amount = url.searchParams.get("amount") || "200";
  const paymentId = url.searchParams.get("paymentId") || "demo";
  const payment = payments.get(paymentId);
  if (payment && payment.status !== "paid") {
    payment.status = "paid";
    const profile = demoUsers.get(String(payment.telegramUserId));
    if (profile) {
      profile.subscription.daysLeft += payment.days || 0;
    }
  }
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mock checkout</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#050712;color:#f6f8ff;font-family:system-ui,sans-serif}
    main{width:min(92vw,420px);border:1px solid rgba(180,205,255,.22);border-radius:12px;padding:24px;background:rgba(17,24,48,.88)}
    h1{margin:0 0 10px;font-size:24px} p{color:rgba(235,241,255,.72);line-height:1.5}
    a{display:inline-flex;margin-top:12px;color:#56d9d3}
  </style>
</head>
<body>
  <main>
    <h1>Тестовая оплата</h1>
    <p>Mock-счет ${paymentId} на ${amount} ₽ отмечен как оплаченный. В продакшене эта страница заменится confirmation_url от Platega, ЮKassa или другого провайдера.</p>
    <a href="/">Вернуться в Mini App</a>
  </main>
</body>
</html>`;
}

function originFrom(req) {
  return publicBaseUrl || `http://${req.headers.host || `localhost:${port}`}`;
}

function userIdFrom(auth, body = {}) {
  return String(auth.user?.id || body.telegramUserId || 728184757);
}

function profileFor(auth, body = {}) {
  const id = userIdFrom(auth, body);
  if (!demoUsers.has(id)) {
    demoUsers.set(id, defaultUser(Number(id), auth.user?.first_name || "Пользователь"));
  }
  return demoUsers.get(id);
}

function findPaymentUrl(data) {
  return (
    data.confirmationUrl ||
    data.confirmation_url ||
    data.paymentUrl ||
    data.payment_url ||
    data.invoiceUrl ||
    data.invoice_url ||
    data.url ||
    data.data?.confirmationUrl ||
    data.data?.confirmation_url ||
    data.data?.paymentUrl ||
    data.data?.payment_url ||
    data.data?.url
  );
}

async function createPlategaPayment(body, paymentId, origin) {
  if (!plategaApiUrl || !plategaApiToken) return null;

  const payload = {
    amount: Number(body.amount),
    currency: "RUB",
    order_id: paymentId,
    description: `Extend VPN: ${body.planId || "subscription"}`,
    return_url: `${origin}/`,
    callback_url: `${origin}/api/payments/webhook`,
    customer: {
      telegram_user_id: body.telegramUserId,
    },
    metadata: {
      planId: body.planId,
      method: body.method,
      telegramUserId: body.telegramUserId,
    },
  };

  const response = await fetch(plategaApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${plategaApiToken}`,
      "Idempotency-Key": paymentId,
    },
    body: JSON.stringify(payload),
  });
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!response.ok) {
    const message = data.error || data.message || `Platega API ${response.status}`;
    throw new Error(message);
  }
  return {
    paymentId: data.id || data.paymentId || paymentId,
    status: data.status || "pending",
    provider: "platega",
    amount: body.amount,
    confirmationUrl: findPaymentUrl(data),
    raw: data,
  };
}

async function handleApi(req, res, url) {
  const initData = req.headers["x-telegram-init-data"] || "";
  const auth = verifyTelegramInitData(initData);
  if (!auth.ok) return send(res, 401, { error: "Invalid Telegram initData" });

  if (req.method === "GET" && url.pathname === "/api/me") {
    return send(res, 200, {
      ...profileFor(auth),
      demo: auth.demo || false,
    });
  }

  if (req.method === "POST" && url.pathname === "/api/server/select") {
    const body = await readJson(req);
    const allowed = new Set(["nl", "de", "fi", "se", "ch", "us", "jp", "sg"]);
    if (!allowed.has(body.serverId)) return send(res, 400, { error: "Unknown serverId" });
    const profile = profileFor(auth, body);
    profile.serverId = body.serverId;
    return send(res, 200, { ok: true, serverId: profile.serverId });
  }

  if (req.method === "POST" && url.pathname === "/api/payments/create") {
    const body = await readJson(req);
    const profile = profileFor(auth, body);
    const paymentId = `pay_${Date.now()}`;
    const daysByPlan = { day: 1, month: 30, year: 365 };
    const payment = {
      paymentId,
      telegramUserId: profile.user.id,
      planId: body.planId,
      days: daysByPlan[body.planId] || 30,
      amount: Number(body.amount || 0),
      provider: body.method || "platega",
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    payments.set(paymentId, payment);

    if (body.method === "platega") {
      try {
        const livePayment = await createPlategaPayment(body, paymentId, originFrom(req));
        if (livePayment?.confirmationUrl) {
          payments.set(livePayment.paymentId, { ...payment, paymentId: livePayment.paymentId, provider: "platega" });
          return send(res, 200, livePayment);
        }
      } catch (error) {
        return send(res, 502, { error: error.message, provider: "platega" });
      }
    }

    return send(res, 200, {
      paymentId,
      status: "mock",
      provider: body.method || "platega",
      amount: body.amount,
      confirmationUrl: `${originFrom(req)}/mock-checkout?paymentId=${paymentId}&amount=${encodeURIComponent(body.amount || 0)}`,
    });
  }

  if (req.method === "POST" && url.pathname === "/api/payments/webhook") {
    const body = await readJson(req);
    const paymentId = body.paymentId || body.payment_id || body.order_id || body.id;
    if (paymentId && payments.has(paymentId)) {
      const payment = payments.get(paymentId);
      payment.status = body.status || "paid";
      const profile = demoUsers.get(String(payment.telegramUserId));
      if (profile && ["paid", "success", "succeeded", "done"].includes(String(payment.status).toLowerCase())) {
        profile.subscription.daysLeft += payment.days || 0;
      }
    }
    return send(res, 200, { ok: true });
  }

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, { ok: true, payments: plategaApiUrl ? "platega" : "mock" });
  }

  return send(res, 404, { error: "API route not found" });
}

function serveStatic(req, res, url) {
  const pathname = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const resolved = path.resolve(root, "." + pathname);
  if (!resolved.startsWith(root)) return send(res, 403, "Forbidden", "text/plain; charset=utf-8");

  fs.readFile(resolved, (error, data) => {
    if (error) return send(res, 404, "Not found", "text/plain; charset=utf-8");
    res.writeHead(200, {
      "Content-Type": mime[path.extname(resolved).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  try {
    if (req.method === "OPTIONS") return send(res, 204, "");
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
    if (url.pathname === "/mock-checkout") return send(res, 200, mockCheckout(url), "text/html; charset=utf-8");
    return serveStatic(req, res, url);
  } catch (error) {
    return send(res, 500, { error: error.message || "Internal error" });
  }
});

server.listen(port, () => {
  console.log(`Extend VPN Mini App: http://localhost:${port}`);
});
