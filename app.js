const CONFIG = {
  serverOrigin: window.location.protocol === "file:" ? "http://localhost:4173" : window.location.origin,
  apiBase: window.location.protocol === "file:" ? "http://localhost:4173/api" : "/api",
  botUsername: "extendvpn_bot",
  supportUsername: "extendvpn_support",
  appDomain: window.location.protocol === "file:" ? "http://localhost:4173" : window.location.origin,
  referralBonus: 50,
};

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (typeof tg.versionAtLeast === "function" && tg.versionAtLeast("6.1")) {
    tg.setHeaderColor("#050712");
    tg.setBackgroundColor("#050712");
  }
}

const userFromTelegram = tg?.initDataUnsafe?.user;
const state = {
  screen: "home",
  user: {
    id: userFromTelegram?.id || 728184757,
    firstName: userFromTelegram?.first_name || "Пользователь",
    username: userFromTelegram?.username || "",
  },
  balance: 0,
  selectedServer: "nl",
  selectedPlan: "month",
  selectedMethod: "platega",
  selectedPlatform: "android",
  referral: {
    count: 0,
    earned: 0,
  },
  subscription: {
    daysLeft: 21,
    devicesUsed: 0,
    devicesLimit: 5,
  },
};

const servers = [
  { id: "nl", code: "NL", city: "Амстердам", country: "Нидерланды", lat: 52.37, lon: 4.9, ping: 18, load: 31 },
  { id: "de", code: "DE", city: "Франкфурт", country: "Германия", lat: 50.11, lon: 8.68, ping: 12, load: 24 },
  { id: "fi", code: "FI", city: "Хельсинки", country: "Финляндия", lat: 60.17, lon: 24.94, ping: 28, load: 39 },
  { id: "se", code: "SE", city: "Стокгольм", country: "Швеция", lat: 59.33, lon: 18.07, ping: 38, load: 35 },
  { id: "ch", code: "CH", city: "Цюрих", country: "Швейцария", lat: 47.37, lon: 8.54, ping: 34, load: 29 },
  { id: "us", code: "US", city: "Нью-Йорк", country: "США", lat: 40.71, lon: -74.0, ping: 89, load: 46 },
  { id: "jp", code: "JP", city: "Токио", country: "Япония", lat: 35.68, lon: 139.69, ping: 142, load: 42 },
  { id: "sg", code: "SG", city: "Сингапур", country: "Сингапур", lat: 1.35, lon: 103.82, ping: 167, load: 37 },
];

const plans = [
  { id: "day", label: "1 день", days: 1, price: 29, note: "тест доступа" },
  { id: "month", label: "30 дней", days: 30, price: 200, note: "популярный" },
  { id: "year", label: "365 дней", days: 365, price: 1800, note: "экономия 25%" },
];

const methods = [
  { id: "platega", label: "Platega" },
  { id: "sbp", label: "СБП" },
  { id: "card", label: "Карта" },
  { id: "stars", label: "Telegram Stars" },
];

const earthTexture = new Image();
earthTexture.decoding = "async";
window.__earthTextureReady = { loaded: false, width: 0, height: 0 };
earthTexture.addEventListener("load", () => {
  window.__earthTextureReady = {
    loaded: true,
    width: earthTexture.naturalWidth,
    height: earthTexture.naturalHeight,
  };
});
earthTexture.addEventListener("error", () => {
  window.__earthTextureReady = { loaded: false, width: 0, height: 0, error: true };
});
earthTexture.src = window.EARTH_NASA_TEXTURE || "earth-nasa.jpg";

const platforms = {
  android: {
    label: "Android",
    protocol: "Xray",
    copy: "Установите клиент из Google Play или APK, затем добавьте ссылку подписки одной кнопкой.",
    apps: [
      { name: "Happ", meta: "Xray · Google Play / APK", mark: "Ha", links: [{ label: "GP", url: "https://play.google.com/store/apps/details?id=com.happproxy" }, { label: "APK", url: "https://github.com/Happ-proxy/happ-android/releases/latest" }] },
      { name: "Karing", meta: "sing-box · Android", mark: "Kr", links: [{ label: "APK", url: "https://github.com/KaringX/karing/releases/latest" }] },
      { name: "Hiddify", meta: "sing-box · Android", mark: "Hf", links: [{ label: "APK", url: "https://github.com/hiddify/hiddify-app/releases/latest" }] },
    ],
  },
  ios: {
    label: "iOS",
    protocol: "Xray",
    copy: "Откройте приложение из App Store и импортируйте подписку по ссылке.",
    apps: [
      { name: "INCY", meta: "Xray · доступен в RU App Store", mark: "In", links: [{ label: "App", url: "https://apps.apple.com/ru/app/incy/id6756943388" }] },
      { name: "Karing", meta: "sing-box · iOS", mark: "Kr", links: [{ label: "App", url: "https://apps.apple.com/us/app/karing/id6472431552" }] },
      { name: "v2RayTun", meta: "Xray · iOS", mark: "vT", links: [{ label: "App", url: "https://apps.apple.com/us/app/v2raytun/id6476628951" }] },
    ],
  },
  windows: {
    label: "Windows",
    protocol: "Mihomo",
    copy: "Скачайте клиент, импортируйте ссылку подписки и выберите нужный сервер.",
    apps: [
      { name: "Hiddify", meta: "Windows installer", mark: "Hf", links: [{ label: "EXE", url: "https://github.com/hiddify/hiddify-app/releases/latest" }] },
      { name: "Clash Verge", meta: "Mihomo · Windows", mark: "CV", links: [{ label: "Git", url: "https://github.com/clash-verge-rev/clash-verge-rev/releases/latest" }] },
    ],
  },
  macos: {
    label: "macOS",
    protocol: "sing-box",
    copy: "Установите клиент для macOS и добавьте подписку через импорт URL.",
    apps: [
      { name: "Karing", meta: "Mac App Store", mark: "Kr", links: [{ label: "App", url: "https://apps.apple.com/us/app/karing/id6472431552" }] },
      { name: "Hiddify", meta: "macOS DMG", mark: "Hf", links: [{ label: "DMG", url: "https://github.com/hiddify/hiddify-app/releases/latest" }] },
    ],
  },
  linux: {
    label: "Linux",
    protocol: "sing-box",
    copy: "Скачайте пакет под дистрибутив, импортируйте подписку и включите туннель.",
    apps: [
      { name: "Hiddify", meta: "AppImage / deb", mark: "Hf", links: [{ label: "Git", url: "https://github.com/hiddify/hiddify-app/releases/latest" }] },
      { name: "Clash Verge", meta: "deb / rpm", mark: "CV", links: [{ label: "Git", url: "https://github.com/clash-verge-rev/clash-verge-rev/releases/latest" }] },
    ],
  },
};

const historyItems = [
  { title: "Подписка 30 дней", date: "Сегодня, 17:49", amount: "-200 ₽" },
  { title: "Реферальный бонус", date: "Ожидает первого приглашения", amount: "+0 ₽" },
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function selectedServer() {
  return servers.find((server) => server.id === state.selectedServer) || servers[0];
}

function selectedPlan() {
  return plans.find((plan) => plan.id === state.selectedPlan) || plans[1];
}

function subUrl() {
  return `${CONFIG.appDomain}/sub/${state.user.id}`;
}

function referralUrl() {
  return `https://t.me/${CONFIG.botUsername}?start=ref_${state.user.id}`;
}

function safeOpen(url) {
  const normalized = url.startsWith("/") ? new URL(url, CONFIG.serverOrigin).toString() : url;
  if (tg?.openLink) {
    tg.openLink(normalized);
    return;
  }
  window.open(normalized, "_blank", "noopener");
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function copyText(value, message) {
  const fallback = () => {
    const input = document.createElement("textarea");
    input.value = value;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  };

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(value).catch(fallback);
  } else {
    fallback();
  }
  showToast(message);
}

function openModal(content) {
  $("#modal-content").innerHTML = content;
  $("#modal").classList.add("open");
  $("#modal").setAttribute("aria-hidden", "false");
}

function closeModal() {
  $("#modal").classList.remove("open");
  $("#modal").setAttribute("aria-hidden", "true");
}

function nav(screen) {
  if (!$("#" + screen)) return;
  state.screen = screen;
  $$(".screen").forEach((item) => item.classList.toggle("active", item.id === screen));
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.screenTarget === screen));
  const title = $("#" + screen)?.dataset.title || "Extend VPN";
  if (tg?.MainButton) tg.MainButton.hide();
  $(".brand span:last-child").textContent = title === "Extend VPN" ? "Extend VPN" : title;
}

function renderUser() {
  const firstLetter = (state.user.firstName || "U").trim()[0] || "U";
  $("#avatar").textContent = firstLetter.toUpperCase();
  $("#profile-name").textContent = state.user.firstName;
  $("#profile-id").textContent = state.user.username ? `@${state.user.username}` : `Telegram ID ${state.user.id}`;
  $("#subscription-id").textContent = `#${state.user.id}`;
  $("#balance-value").textContent = state.balance;
  $("#profile-devices").textContent = `${state.subscription.devicesUsed} / ${state.subscription.devicesLimit}`;
  $("#ref-link").value = referralUrl();
  $("#sub-link").value = subUrl();
}

function renderServers() {
  const active = selectedServer();
  $("#home-server-code").textContent = active.code;
  $("#home-server-name").textContent = active.city;
  $("#home-server-meta").textContent = `${active.country} · ${active.ping} ms · нагрузка ${active.load}%`;
  $("#selected-server-title").textContent = active.city;
  $("#selected-server-country").textContent = active.country;
  $("#selected-server-ping").textContent = `${active.ping} ms`;
  $("#selected-server-load").textContent = `${active.load}%`;
  $("#profile-server").textContent = active.city;

  $("#server-list").innerHTML = servers.map((server) => `
    <button class="server-item ${server.id === state.selectedServer ? "active" : ""}" data-server-id="${server.id}">
      <span class="server-badge">${server.code}</span>
      <span>
        <h3>${server.city}</h3>
        <p>${server.country} · нагрузка ${server.load}%</p>
      </span>
      <span class="server-ping">${server.ping} ms</span>
    </button>
  `).join("");
}

function renderPlans() {
  $("#plan-grid").innerHTML = plans.map((plan) => `
    <button class="plan-card ${plan.id === state.selectedPlan ? "active" : ""}" data-plan-id="${plan.id}">
      <small>${plan.note}</small>
      <b>${plan.days}</b>
      <span>${plan.label}</span>
      <span>${plan.price} ₽</span>
    </button>
  `).join("");

  const plan = selectedPlan();
  $("#checkout-total").textContent = `${plan.price} ₽`;
  $("#pay-button span").textContent = `Оплатить ${plan.price} ₽`;
}

function renderMethods() {
  $("#method-grid").innerHTML = methods.map((method) => `
    <button class="method-button ${method.id === state.selectedMethod ? "active" : ""}" data-method-id="${method.id}">
      ${method.label}
    </button>
  `).join("");
  const active = methods.find((method) => method.id === state.selectedMethod);
  $("#pay-provider-pill").textContent = active?.label || "Оплата";
}

function renderInstall() {
  $("#platform-tabs").innerHTML = Object.entries(platforms).map(([key, platform]) => `
    <button class="platform-tab ${key === state.selectedPlatform ? "active" : ""}" data-platform-id="${key}">
      ${platform.label}
    </button>
  `).join("");

  const platform = platforms[state.selectedPlatform];
  $("#install-title").textContent = platform.label;
  $("#install-protocol").textContent = platform.protocol;
  $("#install-copy").textContent = platform.copy;
  $("#app-list").innerHTML = platform.apps.map((app) => `
    <article class="app-row">
      <span class="app-mark">${app.mark}</span>
      <span class="app-info">
        <h3>${app.name}</h3>
        <p>${app.meta}</p>
      </span>
      <span class="app-actions">
        ${app.links.map((link) => `<a class="store-link" href="${link.url}" target="_blank" rel="noopener">${link.label}</a>`).join("")}
      </span>
    </article>
  `).join("");
}

function renderHistory() {
  $("#history-list").innerHTML = historyItems.map((item) => `
    <article class="history-item">
      <span>
        <b>${item.title}</b>
        <small>${item.date}</small>
      </span>
      <span class="history-amount">${item.amount}</span>
    </article>
  `).join("");
}

function renderDates() {
  const expires = new Date();
  expires.setDate(expires.getDate() + state.subscription.daysLeft);
  const date = expires.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  $("#subscription-meta").textContent = `Подписка активна до ${date}`;
  $("#profile-expire").textContent = date;
  $("#profile-days").textContent = state.subscription.daysLeft;
}

function renderReferral() {
  $("#ref-count").textContent = state.referral.count;
  $("#ref-earned").textContent = `${state.referral.earned} ₽`;
}

function render() {
  renderUser();
  renderServers();
  renderPlans();
  renderMethods();
  renderInstall();
  renderHistory();
  renderDates();
  renderReferral();
}

async function api(path, payload) {
  const headers = { "Content-Type": "application/json" };
  if (tg?.initData) headers["X-Telegram-Init-Data"] = tg.initData;
  const response = await fetch(CONFIG.apiBase + path, {
    method: payload ? "POST" : "GET",
    headers,
    body: payload ? JSON.stringify(payload) : undefined,
  });
  if (!response.ok) throw new Error(`API ${response.status}`);
  return response.json();
}

async function loadProfile() {
  try {
    const data = await api("/me");
    if (data.user) {
      state.user.id = data.user.id ?? state.user.id;
      state.user.firstName = data.user.first_name || data.user.firstName || state.user.firstName;
      state.user.username = data.user.username || state.user.username;
    }
    state.balance = data.balance ?? state.balance;
    state.referral.count = data.referrals?.count ?? state.referral.count;
    state.referral.earned = data.referrals?.earned ?? state.referral.earned;
    state.selectedServer = data.serverId ?? state.selectedServer;
    state.subscription.daysLeft = data.subscription?.daysLeft ?? state.subscription.daysLeft;
    state.subscription.devicesUsed = data.subscription?.devicesUsed ?? state.subscription.devicesUsed;
    state.subscription.devicesLimit = data.subscription?.devicesLimit ?? state.subscription.devicesLimit;
    render();
  } catch {
    render();
  }
}

async function createPayment() {
  const plan = selectedPlan();
  const method = methods.find((item) => item.id === state.selectedMethod);
  const payload = {
    planId: plan.id,
    amount: plan.price,
    days: plan.days,
    method: state.selectedMethod,
    telegramUserId: state.user.id,
  };

  $("#pay-button").disabled = true;
  $("#pay-button span").textContent = "Создаю счет...";
  try {
    const result = await api("/payments/create", payload);
    if (result.invoiceLink && state.selectedMethod === "stars" && tg?.openInvoice) {
      tg.openInvoice(result.invoiceLink);
    } else if (result.confirmationUrl) {
      safeOpen(result.confirmationUrl);
    } else {
      throw new Error("No payment URL");
    }
  } catch {
    openModal(`
      <h2>Платежный сценарий готов</h2>
      <p>Выбран тариф ${plan.label} за ${plan.price} ₽ через ${method?.label || "платежную систему"}. После подключения backend endpoint <b>/api/payments/create</b> вернет ссылку оплаты Platega, ЮKassa, СБП или Telegram Stars.</p>
    `);
  } finally {
    $("#pay-button").disabled = false;
    $("#pay-button span").textContent = `Оплатить ${plan.price} ₽`;
  }
}

function bindEvents() {
  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-screen-target]");
    if (target) nav(target.dataset.screenTarget);

    const server = event.target.closest("[data-server-id]");
    if (server) {
      state.selectedServer = server.dataset.serverId;
      renderServers();
      focusGlobeOnSelected();
    }

    const plan = event.target.closest("[data-plan-id]");
    if (plan) {
      state.selectedPlan = plan.dataset.planId;
      renderPlans();
    }

    const method = event.target.closest("[data-method-id]");
    if (method) {
      state.selectedMethod = method.dataset.methodId;
      renderMethods();
    }

    const platform = event.target.closest("[data-platform-id]");
    if (platform) {
      state.selectedPlatform = platform.dataset.platformId;
      renderInstall();
    }
  });

  $('[data-action="back"]').addEventListener("click", () => nav("home"));
  $("#modal-close").addEventListener("click", closeModal);
  $("#modal").addEventListener("click", (event) => {
    if (event.target.id === "modal") closeModal();
  });
  $("#pay-button").addEventListener("click", createPayment);
  $("#connect-server").addEventListener("click", () => {
    const server = selectedServer();
    api("/server/select", { serverId: server.id }).catch(() => null);
    showToast(`${server.city}: сервер выбран`);
    nav("install");
  });
  $("#speed-test").addEventListener("click", () => {
    const server = selectedServer();
    showToast(`${server.city}: ${server.ping} ms`);
  });
  $("#support-button").addEventListener("click", () => safeOpen(`https://t.me/${CONFIG.supportUsername}`));
  $("[data-copy-ref]").addEventListener("click", () => copyText(referralUrl(), "Реферальная ссылка скопирована"));
  $("[data-copy-sub]").addEventListener("click", () => copyText(subUrl(), "Ссылка подписки скопирована"));
  $("#open-sub-link").addEventListener("click", () => safeOpen(`happ://add/${btoa(subUrl()).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")}`));
  $("#show-qr").addEventListener("click", () => {
    openModal(`
      <h2>QR-код подписки</h2>
      <p>Код показывает ссылку подписки. После подключения backend можно заменить блок на QR, который генерируется сервером без сторонних API.</p>
      <div class="qr-box"><span>${subUrl()}</span></div>
    `);
  });
  $("#vpn-toggle").addEventListener("change", (event) => {
    const on = event.target.checked;
    $("#vpn-status").textContent = on ? "активен" : "выключен";
    $("#connection-label").textContent = on ? "VPN подключен" : "VPN выключен";
  });
  $("#white-toggle").addEventListener("change", (event) => {
    $("#white-status").textContent = event.target.checked ? "включен" : "выключен";
  });
}

function drawSpace() {
  const canvas = $("#space-canvas");
  const ctx = canvas.getContext("2d");
  const stars = Array.from({ length: 150 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.35 + Math.random() * 1.25,
    a: 0.2 + Math.random() * 0.7,
    p: Math.random() * Math.PI * 2,
  }));
  let width = 0;
  let height = 0;
  let t = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function starCore(x, y, size, phase) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 9);
    glow.addColorStop(0, "rgba(210,235,255,0.72)");
    glow.addColorStop(0.18, "rgba(86,145,255,0.24)");
    glow.addColorStop(1, "rgba(86,145,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, size * 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(phase);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      const ray = ctx.createLinearGradient(0, 0, size * 18, 0);
      ray.addColorStop(0, "rgba(180,220,255,0.54)");
      ray.addColorStop(1, "rgba(79,124,255,0)");
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size * 18, size * 0.8);
      ctx.lineTo(size * 18, -size * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function frame() {
    t += 0.006;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#030511";
    ctx.fillRect(0, 0, width, height);

    const pathX = width * (0.5 + Math.cos(t * 0.72) * 0.42);
    const pathY = height * (0.38 + Math.sin(t * 0.72) * 0.24);
    const orbitCx = width * 0.5;
    const orbitCy = height * 0.38;
    const orbitRx = width * 0.42;
    const orbitRy = height * 0.24;
    const ambient = ctx.createRadialGradient(pathX, pathY, 0, pathX, pathY, Math.max(width, height) * 0.72);
    ambient.addColorStop(0, "rgba(79,124,255,0.16)");
    ambient.addColorStop(0.4, "rgba(86,217,211,0.06)");
    ambient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = ambient;
    ctx.beginPath();
    ctx.arc(pathX, pathY, Math.max(width, height) * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = "rgba(88,145,255,0.12)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 16]);
    ctx.beginPath();
    ctx.ellipse(orbitCx, orbitCy, orbitRx, orbitRy, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 1; i <= 10; i += 1) {
      const tailT = t * 0.72 - i * 0.045;
      const tailX = width * (0.5 + Math.cos(tailT) * 0.42);
      const tailY = height * (0.38 + Math.sin(tailT) * 0.24);
      ctx.fillStyle = `rgba(105,170,255,${0.22 * (1 - i / 11)})`;
      ctx.beginPath();
      ctx.arc(tailX, tailY, 4 * (1 - i / 12), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    starCore(pathX, pathY, Math.max(5, Math.min(width, height) * 0.012), t * 0.4);

    for (const star of stars) {
      const alpha = Math.max(0.08, star.a * (0.58 + Math.sin(t * 2 + star.p) * 0.42));
      ctx.fillStyle = `rgba(230,240,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  frame();
}

const globe = {
  rotY: -0.55,
  rotX: -0.18,
  targetY: null,
  dragging: false,
  lastX: 0,
  lastY: 0,
  dots: [],
};

function projectPoint(lat, lon, radius, cx, cy) {
  const phi = lat * Math.PI / 180;
  const theta = lon * Math.PI / 180 + globe.rotY;
  let x = Math.cos(phi) * Math.sin(theta);
  let y = Math.sin(phi);
  let z = Math.cos(phi) * Math.cos(theta);

  const cosX = Math.cos(globe.rotX);
  const sinX = Math.sin(globe.rotX);
  const y2 = y * cosX - z * sinX;
  const z2 = y * sinX + z * cosX;
  return { x: cx + x * radius, y: cy - y2 * radius, visible: z2 > -0.08, depth: z2 };
}

function drawGlobeTo(canvas, compact = false) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const radius = compact ? size * 0.39 : size * 0.42;
  ctx.clearRect(0, 0, size, size);

  const sphere = ctx.createRadialGradient(cx - radius * 0.28, cy - radius * 0.3, radius * 0.1, cx, cy, radius);
  sphere.addColorStop(0, "rgba(110,170,255,0.42)");
  sphere.addColorStop(0.45, "rgba(38,70,150,0.54)");
  sphere.addColorStop(1, "rgba(5,11,32,0.92)");
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  if (earthTexture.complete && earthTexture.naturalWidth > 0) {
    const diameter = radius * 2;
    const textureWidth = diameter * 2;
    const shift = (((globe.rotY / (Math.PI * 2)) % 1) + 1) % 1 * textureWidth;
    ctx.save();
    ctx.filter = "brightness(1.55) contrast(1.18) saturate(1.35)";
    for (let i = -1; i <= 2; i += 1) {
      ctx.globalAlpha = 0.93;
      ctx.drawImage(earthTexture, cx - radius - shift + i * textureWidth, cy - radius, textureWidth, diameter);
    }
    ctx.restore();
    const shade = ctx.createRadialGradient(cx - radius * 0.34, cy - radius * 0.34, radius * 0.12, cx, cy, radius);
    shade.addColorStop(0, "rgba(150,210,255,0.18)");
    shade.addColorStop(0.46, "rgba(18,35,92,0.06)");
    shade.addColorStop(1, "rgba(0,0,0,0.48)");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const limb = ctx.createRadialGradient(cx - radius * 0.1, cy - radius * 0.15, radius * 0.3, cx, cy, radius);
  limb.addColorStop(0.7, "rgba(255,255,255,0)");
  limb.addColorStop(0.92, "rgba(86,217,211,0.1)");
  limb.addColorStop(1, "rgba(120,185,255,0.28)");
  ctx.fillStyle = limb;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(150,215,255,0.22)";
  ctx.lineWidth = compact ? 0.8 : 1;

  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    let started = false;
    for (let lon = -180; lon <= 180; lon += 4) {
      const p = projectPoint(lat, lon, radius, cx, cy);
      if (!p.visible) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(p.x, p.y);
        started = true;
      } else {
        ctx.lineTo(p.x, p.y);
      }
    }
    ctx.stroke();
  }

  for (let lon = -150; lon <= 180; lon += 30) {
    ctx.beginPath();
    let started = false;
    for (let lat = -80; lat <= 80; lat += 4) {
      const p = projectPoint(lat, lon, radius, cx, cy);
      if (!p.visible) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(p.x, p.y);
        started = true;
      } else {
        ctx.lineTo(p.x, p.y);
      }
    }
    ctx.stroke();
  }

  const active = selectedServer();
  const user = projectPoint(55.75, 37.62, radius, cx, cy);
  const target = projectPoint(active.lat, active.lon, radius, cx, cy);
  if (user.visible && target.visible) {
    ctx.strokeStyle = "rgba(62,231,143,0.62)";
    ctx.lineWidth = compact ? 1.4 : 2;
    ctx.beginPath();
    ctx.moveTo(user.x, user.y);
    const mx = (user.x + target.x) / 2;
    const my = (user.y + target.y) / 2 - radius * 0.28;
    ctx.quadraticCurveTo(mx, my, target.x, target.y);
    ctx.stroke();
  }

  globe.dots = [];
  for (const server of servers) {
    const p = projectPoint(server.lat, server.lon, radius, cx, cy);
    if (!p.visible) continue;
    const activeDot = server.id === state.selectedServer;
    const dotRadius = activeDot ? (compact ? 5 : 7) : (compact ? 3.4 : 4.8);
    ctx.fillStyle = activeDot ? "#3ee78f" : "#56d9d3";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = activeDot ? 18 : 9;
    ctx.beginPath();
    ctx.arc(p.x, p.y, dotRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (!compact) globe.dots.push({ id: server.id, x: p.x, y: p.y, r: 18 });
  }

  ctx.restore();
  ctx.strokeStyle = "rgba(180,205,255,0.22)";
  ctx.lineWidth = compact ? 1 : 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function focusGlobeOnSelected() {
  const server = selectedServer();
  globe.targetY = -server.lon * Math.PI / 180;
}

function drawGlobes() {
  if (!globe.dragging && globe.targetY === null) globe.rotY += 0.002;
  if (globe.targetY !== null && !globe.dragging) {
    let diff = globe.targetY - globe.rotY;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    globe.rotY += diff * 0.04;
    if (Math.abs(diff) < 0.01) globe.targetY = null;
  }
  drawGlobeTo($("#globe-canvas"));
  drawGlobeTo($("#globe-preview"), true);
  requestAnimationFrame(drawGlobes);
}

function bindGlobe() {
  const canvas = $("#globe-canvas");
  const localPoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    return {
      x: (event.clientX - rect.left) * scale,
      y: (event.clientY - rect.top) * scale,
    };
  };

  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    globe.dragging = true;
    globe.lastX = event.clientX;
    globe.lastY = event.clientY;
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!globe.dragging) return;
    const dx = event.clientX - globe.lastX;
    const dy = event.clientY - globe.lastY;
    globe.rotY += dx * 0.006;
    globe.rotX = Math.max(-0.8, Math.min(0.8, globe.rotX + dy * 0.004));
    globe.lastX = event.clientX;
    globe.lastY = event.clientY;
    globe.targetY = null;
  });

  canvas.addEventListener("pointerup", (event) => {
    globe.dragging = false;
    const p = localPoint(event);
    const hit = globe.dots.find((dot) => Math.hypot(dot.x - p.x, dot.y - p.y) <= dot.r);
    if (hit) {
      state.selectedServer = hit.id;
      renderServers();
      $("#server-detail").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  canvas.addEventListener("pointercancel", () => {
    globe.dragging = false;
  });
}

render();
bindEvents();
bindGlobe();
drawSpace();
drawGlobes();
loadProfile();

const initialScreen = new URLSearchParams(window.location.search).get("screen");
if (initialScreen) nav(initialScreen);
