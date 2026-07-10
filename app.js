/* =========================================================
   QR Fast Kitchen — Logique de l'application
   ========================================================= */

/* ---------------------------------------------------------
   LIAISON QR FAST
   ---------------------------------------------------------
   Quand les deux sites seront reliés, remplacer null par
   l'URL de l'API QR Fast, par exemple :
   "https://clickone-menu.onrender.com/api/orders"

   Le module lit les vraies commandes du service sur l'API
   QR Fast. Si elle est injoignable, il retombe automatiquement
   sur les données de démo (jamais d'écran vide en cuisine).

   Pour viser un autre serveur sans toucher au code, ouvrir la
   page avec ?api=https://<site-qrfast>/api/orders
   L'adresse est alors mémorisée sur la tablette.
--------------------------------------------------------- */
const QR_FAST_API_HARDCODED = "https://clickone-menu.onrender.com/api/orders";

const apiParam = new URLSearchParams(location.search).get("api");
if (apiParam) localStorage.setItem("qrfk_api", apiParam);
const QR_FAST_API_URL =
  apiParam || localStorage.getItem("qrfk_api") || QR_FAST_API_HARDCODED;

/* ---------------------------------------------------------
   RÈGLE MÉTIER : la cuisine ne travaille QUE sur les
   commandes ACCEPTÉES par le serveur / restaurant.

   Statuts QR Fast (champ `status` de /api/orders) :
   - "pending"  : envoyée par le client, pas encore validée -> IGNORÉE
   - "accepted" : validée par le restaurant                 -> COMPTÉE
   - "rejected" : refusée                                   -> IGNORÉE

   Les autres statuts de la liste n'existent pas encore dans
   QR Fast : ils sont prévus au cas où le système évolue
   (préparation, prêt, servi…). "pending" n'y figurera JAMAIS.
--------------------------------------------------------- */
const ACCEPTED_STATUSES = [
  "accepted",
  "confirmed",
  "validated",
  "approved",
  "preparing",
  "ready",
  "served",
];

/* ---------------------------------------------------------
   REMISE À ZÉRO DU SERVICE
   ---------------------------------------------------------
   Le bouton « Remettre à zéro » enregistre l'heure du reset
   sur la tablette (localStorage). Ensuite, toutes les commandes
   créées AVANT cette heure sont ignorées par tous les calculs :
   plats sortis, ingrédients, suggestions, tables. Elles ne
   reviennent pas après un rafraîchissement de la page.
   L'historique des commandes fournisseurs envoyées est conservé.
--------------------------------------------------------- */
const RESET_KEY = "qrfk_resetAt";
const getResetAt = () => Number(localStorage.getItem(RESET_KEY) || 0);

/* En mode démo, les commandes d'exemple reçoivent l'heure du jour
   correspondant à leur champ time : le reset fonctionne donc aussi. */
function demoOrdersAfterReset() {
  const resetAt = getResetAt();
  if (!resetAt) return DEMO_ORDERS;
  return DEMO_ORDERS.filter((o) => {
    const [h, m] = o.time.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.getTime() >= resetAt;
  });
}

/* Table de correspondance : nom d'article QR Fast -> plat du catalogue */
const QRFAST_NAME_TO_DISH = {};
for (const [id, dish] of Object.entries(DISHES)) {
  QRFAST_NAME_TO_DISH[dish.qrfastName.toLowerCase()] = id;
}

async function loadOrders() {
  if (!QR_FAST_API_URL) return { orders: demoOrdersAfterReset(), live: false, pendingCount: 0 };
  try {
    const res = await fetch(QR_FAST_API_URL);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const raw = await res.json();
    const resetAt = getResetAt();
    const rawOrders = (Array.isArray(raw) ? raw : raw.orders || [])
      // Service remis à zéro : les commandes d'avant le reset sont ignorées.
      .filter((o) => !o.createdAt || o.createdAt >= resetAt);
    // Les commandes en attente sont juste comptées pour information :
    // elles n'entrent dans AUCUN calcul tant qu'elles ne sont pas acceptées.
    const pendingCount = rawOrders.filter((o) => o.status === "pending").length;
    const orders = rawOrders
      .filter((o) => ACCEPTED_STATUSES.includes(o.status))
      .map((o) => ({
        table: o.table ?? o.table_number ?? "?",
        time: o.createdAt
          ? new Date(o.createdAt).toLocaleTimeString("fr-CH", { hour: "2-digit", minute: "2-digit" })
          : o.time ?? (o.created_at ? String(o.created_at).slice(11, 16) : ""),
        items: (o.items || [])
          .map((it) => {
            const dishId = QRFAST_NAME_TO_DISH[String(it.article ?? it.name ?? "").toLowerCase()];
            // Les articles inconnus du catalogue cuisine (boissons, vins…)
            // sont ignorés : seule la nourriture est comptée.
            return dishId ? [dishId, Number(it.qty ?? it.quantity ?? 1)] : null;
          })
          .filter(Boolean),
      }))
      .filter((o) => o.items.length > 0);
    return { orders, live: true, pendingCount };
  } catch (err) {
    console.warn("Liaison QR Fast indisponible, données de démo utilisées.", err);
    return { orders: DEMO_ORDERS, live: false, pendingCount: 0 };
  }
}

/* ---------------------------------------------------------
   État de l'application
--------------------------------------------------------- */
const state = {
  orders: [],
  live: false,
  pendingCount: 0,
  page: "resume",
  manualCat: "all",
  manualSearch: "",
  // Panier : { idIngrédient: quantité en unités de commande }
  cart: loadJSON("qrfk_cart", {}),
  // Commandes envoyées aujourd'hui : [{supplier, lines, time}]
  sent: loadJSON("qrfk_sent", []),
};

function loadJSON(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
function persist() {
  localStorage.setItem("qrfk_cart", JSON.stringify(state.cart));
  localStorage.setItem("qrfk_sent", JSON.stringify(state.sent));
}

/* ---------------------------------------------------------
   Calculs : ventes -> ingrédients -> suggestions
--------------------------------------------------------- */

/* Plats vendus : { idPlat: quantité } */
function computeSales() {
  const sales = {};
  for (const order of state.orders) {
    for (const [dishId, qty] of order.items) {
      if (!DISHES[dishId]) continue;
      sales[dishId] = (sales[dishId] || 0) + qty;
    }
  }
  return sales;
}

/* Ingrédients consommés : { idIngrédient: { total, parts: [{dishId, dishQty, per}] } } */
function computeConsumption(sales) {
  const used = {};
  for (const [dishId, dishQty] of Object.entries(sales)) {
    for (const [ingId, per] of DISHES[dishId].recipe) {
      if (!used[ingId]) used[ingId] = { total: 0, parts: [] };
      used[ingId].total += per * dishQty;
      used[ingId].parts.push({ dishId, dishQty, per });
    }
  }
  return used;
}

/* Arrondi au format fournisseur supérieur.
   Ex : 4 800 g consommés, format kg (1000), lot 1 -> 5 kg
        22 avocats, format pièce, lot 10        -> 30 pièces */
function suggestOrderQty(ing, consumed) {
  const packs = Math.ceil(consumed / ing.orderSize / ing.lot) * ing.lot;
  return Math.max(packs, ing.lot);
}

/* ---------------------------------------------------------
   Formatage
--------------------------------------------------------- */
const fmtNum = (n) =>
  Number(n.toFixed(2)).toLocaleString("fr-CH", { maximumFractionDigits: 2 });

function fmtConsumed(ing, qty) {
  if (ing.unit === "g") {
    return qty >= 1000 ? fmtNum(qty / 1000) + " kg" : fmtNum(qty) + " g";
  }
  if (ing.unit === "tranche") return fmtNum(qty) + " tranches";
  return fmtNum(qty) + " pcs";
}

function fmtOrderQty(ing, packs) {
  const u = ing.orderUnit;
  if (u === "kg") return fmtNum(packs) + " kg";
  if (u === "pièce") return fmtNum(packs) + " pièces";
  return packs + " × " + u;
}

function consumptionDetail(ing, data) {
  const parts = [...data.parts].sort((a, b) => b.per * b.dishQty - a.per * a.dishQty);
  const top = parts.slice(0, 2).map((p) => {
    const perTxt = ing.unit === "g" ? p.per + " g" : p.per + (ing.unit === "tranche" ? " tr." : " pce");
    return perTxt + " × " + p.dishQty + " " + DISHES[p.dishId].name;
  });
  if (parts.length > 2) top.push("+" + (parts.length - 2) + " autres plats");
  return top.join(" · ");
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------------------------------------------------------
   Navigation
--------------------------------------------------------- */
function go(page) {
  state.page = page;
  render();
}

function cartCount() {
  return Object.keys(state.cart).length;
}

function renderTabs() {
  const tabs = [
    ["resume", "1. Résumé du service"],
    ["suggestions", "2. Suggestions"],
    ["manuel", "3. Commande manuelle"],
    ["envoi", "4. Envoi fournisseurs"],
  ];
  return tabs
    .map(([id, label]) => {
      const badge =
        id === "envoi" && cartCount() > 0 ? `<span class="badge">${cartCount()}</span>` : "";
      return `<button class="tab ${state.page === id ? "active" : ""}" data-go="${id}">${label}${badge}</button>`;
    })
    .join("");
}

/* ---------------------------------------------------------
   Page 1 — Résumé du service
--------------------------------------------------------- */
function renderResume() {
  const sales = computeSales();
  const used = computeConsumption(sales);

  const dishRows = Object.entries(sales)
    .sort((a, b) => b[1] - a[1])
    .map(([dishId, qty], i) => {
      const d = DISHES[dishId];
      return `
        <div class="row">
          <span class="rank">${i + 1}</span>
          <div><span class="main">${esc(d.name)}</span><span class="meta">${DISH_CATS[d.cat]}</span></div>
          <span class="qty">${qty}<small>sortis</small></span>
        </div>`;
    })
    .join("");

  const ingRows = Object.entries(used)
    .sort((a, b) => {
      const ga = INGREDIENTS[a[0]].unit === "g" ? a[1].total : a[1].total * 100;
      const gb = INGREDIENTS[b[0]].unit === "g" ? b[1].total : b[1].total * 100;
      return gb - ga;
    })
    .map(([ingId, data]) => {
      const ing = INGREDIENTS[ingId];
      return `
        <div class="row">
          <span class="rank blue">${esc(ing.name[0].toUpperCase())}</span>
          <div><span class="main">${esc(ing.name)}</span><span class="meta">${esc(consumptionDetail(ing, data))}</span></div>
          <span class="qty">${fmtConsumed(ing, data.total)}<small>utilisés</small></span>
        </div>`;
    })
    .join("");

  const totalDishes = Object.values(sales).reduce((a, b) => a + b, 0);
  const totalTables = new Set(state.orders.map((o) => o.table)).size;

  return `
    <section class="page">
      <div class="section-head">
        <div>
          <h2>Résumé du service</h2>
          <p class="hint">Tous les plats sortis de la cuisine : entrées, plats chauds, plats froids et desserts. Les boissons ne sont pas comptées.</p>
        </div>
        <div class="head-pills">
          <span class="pill hot">${totalDishes} plats sortis</span>
          <span class="pill">${totalTables} table${totalTables > 1 ? "s" : ""}</span>
          ${state.pendingCount > 0 ? `<span class="pill">⏳ ${state.pendingCount} en attente — non comptée${state.pendingCount > 1 ? "s" : ""}</span>` : ""}
          <button class="reset-btn" data-reset>↺ Remettre à zéro</button>
        </div>
      </div>

      <div class="summary-grid">
        <div class="panel">
          <div class="panel-title"><h3>Plats sortis</h3><span class="count">entrées, chauds, froids, desserts</span></div>
          <div class="list">${dishRows || emptyState("Aucun plat sorti pour le moment.")}</div>
        </div>
        <div class="divider" aria-hidden="true"></div>
        <div class="panel">
          <div class="panel-title"><h3>Ingrédients consommés</h3><span class="count">calcul exact d'après recettes</span></div>
          <div class="list">${ingRows || emptyState("Les ingrédients apparaîtront dès les premières commandes.")}</div>
        </div>
      </div>
    </section>`;
}

/* ---------------------------------------------------------
   Page 2 — Suggestions
--------------------------------------------------------- */
function renderSuggestions() {
  const used = computeConsumption(computeSales());

  const rows = Object.entries(used)
    .map(([ingId, data]) => {
      const ing = INGREDIENTS[ingId];
      const packs = suggestOrderQty(ing, data.total);
      return { ingId, ing, data, packs };
    })
    .sort((a, b) => {
      const ga = a.ing.unit === "g" ? a.data.total : a.data.total * 100;
      const gb = b.ing.unit === "g" ? b.data.total : b.data.total * 100;
      return gb - ga;
    });

  const list = rows
    .map(({ ingId, ing, data, packs }) => {
      const inCart = state.cart[ingId] != null;
      const sup = SUPPLIERS[ing.supplier];
      return `
        <div class="suggest-row">
          <div>
            <span class="main">${esc(ing.name)}</span>
            <span class="meta">${sup.emoji} ${esc(sup.name)} · ${esc(consumptionDetail(ing, data))}</span>
          </div>
          <span class="sold">${fmtConsumed(ing, data.total)}</span>
          <span class="rounded">${fmtOrderQty(ing, packs)}</span>
          <button class="primary ${inCart ? "added" : ""}" data-add="${ingId}" data-packs="${packs}">
            ${inCart ? "Ajouté ✓" : "Ajouter"}
          </button>
        </div>`;
    })
    .join("");

  return `
    <section class="page">
      <div class="section-head">
        <div>
          <h2>Suggestions de commande</h2>
          <p class="hint">QR Fast regarde les ingrédients consommés par les plats vendus, puis arrondit toujours au format fournisseur supérieur.</p>
        </div>
        <div class="head-pills">
          <span class="pill hot">Arrondi supérieur</span>
          <button class="primary" id="add-all">Tout ajouter (${rows.length})</button>
        </div>
      </div>

      <div class="suggestions">
        <div class="suggest-list">
          <div class="suggest-row head">
            <span>Ingrédient</span><span>Consommé</span><span>Suggestion</span><span>Action</span>
          </div>
          ${list || emptyState("Aucune consommation à analyser pour l'instant.")}
        </div>

        <aside class="why">
          <h3>Comment ça marche</h3>
          <div class="note">Le système ne parle pas de stock. Il regarde ce qui est parti pendant le service, puis propose une commande propre, arrondie au format du fournisseur.</div>
          <div class="supplier-block"><h3>Exemple poids</h3><p>4,8 kg d'entrecôte consommés deviennent une suggestion de 5 kg.</p></div>
          <div class="supplier-block"><h3>Exemple pièces</h3><p>22 avocats consommés deviennent 30 pièces, car le primeur vend par 10.</p></div>
          <div class="supplier-block"><h3>Ensuite</h3><p>Chaque produit ajouté est rangé automatiquement chez son fournisseur dans la page « Envoi fournisseurs ».</p></div>
        </aside>
      </div>
    </section>`;
}

/* ---------------------------------------------------------
   Page 3 — Commande manuelle
--------------------------------------------------------- */
function renderManuel() {
  const cats = Object.entries(INGREDIENT_CATS);
  const counts = { all: Object.keys(INGREDIENTS).length };
  for (const ing of Object.values(INGREDIENTS)) counts[ing.cat] = (counts[ing.cat] || 0) + 1;

  const catButtons =
    `<button class="cat ${state.manualCat === "all" ? "active" : ""}" data-cat="all"><span>Tous les ingrédients</span><strong>${counts.all}</strong></button>` +
    cats
      .map(
        ([id, label]) =>
          `<button class="cat ${state.manualCat === id ? "active" : ""}" data-cat="${id}"><span>${label}</span><strong>${counts[id] || 0}</strong></button>`
      )
      .join("");

  const search = state.manualSearch.trim().toLowerCase();
  const cards = Object.entries(INGREDIENTS)
    .filter(([, ing]) => state.manualCat === "all" || ing.cat === state.manualCat)
    .filter(([, ing]) => !search || ing.name.toLowerCase().includes(search))
    .map(([ingId, ing]) => {
      const qty = state.cart[ingId] || 0;
      const sup = SUPPLIERS[ing.supplier];
      return `
        <div class="ingredient-card ${qty > 0 ? "selected" : ""}">
          <div class="ingredient-top">
            <div><span class="main">${esc(ing.name)}</span><span class="meta">Format : ${esc(ing.orderUnit)}${ing.lot > 1 ? " · vendu par " + ing.lot : ""}</span></div>
            <span class="supplier">${sup.emoji} ${esc(sup.name)}</span>
          </div>
          <div class="stepper">
            <button class="btn" data-step="${ingId}" data-dir="-1" ${qty === 0 ? "disabled" : ""}>−</button>
            <div class="amount">${qty > 0 ? fmtOrderQty(ing, qty) : "—"}</div>
            <button class="btn" data-step="${ingId}" data-dir="1">+</button>
          </div>
        </div>`;
    })
    .join("");

  return `
    <section class="page">
      <div class="section-head">
        <div>
          <h2>Commande manuelle</h2>
          <p class="hint">Le cuisinier choisit lui-même les ingrédients à commander. Les fournisseurs sont déjà reliés aux produits.</p>
        </div>
        <span class="pill">Commande libre</span>
      </div>

      <div class="command-grid">
        <aside class="categories">${catButtons}</aside>
        <div class="manual">
          <div class="manual-head">
            <div><h3>Ajouter des produits</h3><p class="subtitle">Quantités modifiables avant envoi fournisseur</p></div>
            <input class="search" id="search" type="search" placeholder="Rechercher un ingrédient…" value="${esc(state.manualSearch)}">
          </div>
          <div class="manual-list">${cards || emptyState("Aucun ingrédient ne correspond à la recherche.")}</div>
          <div class="send-bar">
            <div>
              <span class="main">${cartCount()} produit${cartCount() > 1 ? "s" : ""} dans la commande</span>
              <span class="meta">QR Fast sépare automatiquement par fournisseur à l'envoi.</span>
            </div>
            <button class="primary" data-go="envoi" ${cartCount() === 0 ? "disabled" : ""}>Voir la commande fournisseurs →</button>
          </div>
        </div>
      </div>
    </section>`;
}

/* ---------------------------------------------------------
   Page 4 — Envoi fournisseurs
--------------------------------------------------------- */
function cartBySupplier() {
  const groups = {};
  for (const [ingId, packs] of Object.entries(state.cart)) {
    const ing = INGREDIENTS[ingId];
    if (!groups[ing.supplier]) groups[ing.supplier] = [];
    groups[ing.supplier].push({ ingId, ing, packs });
  }
  return groups;
}

function supplierMessage(supId, lines) {
  const sup = SUPPLIERS[supId];
  const today = new Date().toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long" });
  return (
    `Bonjour ${sup.name},\n\nCommande du restaurant (${today}) :\n` +
    lines.map((l) => `- ${l.ing.name} : ${fmtOrderQty(l.ing, l.packs)}`).join("\n") +
    `\n\nMerci !\nEnvoyé via QR Fast Kitchen`
  );
}

function renderEnvoi() {
  const groups = cartBySupplier();
  const supIds = Object.keys(groups);

  const cards = supIds
    .map((supId) => {
      const sup = SUPPLIERS[supId];
      const lines = groups[supId];
      const rows = lines
        .map(
          (l) => `
          <div class="order-line">
            <span class="main">${esc(l.ing.name)}</span>
            <div class="stepper small">
              <button class="btn" data-step="${l.ingId}" data-dir="-1">−</button>
              <div class="amount">${fmtOrderQty(l.ing, l.packs)}</div>
              <button class="btn" data-step="${l.ingId}" data-dir="1">+</button>
            </div>
            <button class="remove" data-remove="${l.ingId}" title="Retirer">✕</button>
          </div>`
        )
        .join("");
      const msg = supplierMessage(supId, lines);
      return `
        <div class="panel supplier-card">
          <div class="panel-title">
            <h3>${sup.emoji} ${esc(sup.name)}</h3>
            <span class="count">${sup.type} · ${lines.length} produit${lines.length > 1 ? "s" : ""}</span>
          </div>
          <div class="order-lines">${rows}</div>
          <div class="supplier-actions">
            <button class="ghost" data-copy="${supId}">📋 Copier</button>
            <a class="ghost" href="https://wa.me/${sup.contact.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">💬 WhatsApp</a>
            <button class="primary" data-send="${supId}">Valider et envoyer</button>
          </div>
        </div>`;
    })
    .join("");

  const sentRows = state.sent
    .slice()
    .reverse()
    .map(
      (s) => `
      <div class="row">
        <span class="rank green">✓</span>
        <div><span class="main">${SUPPLIERS[s.supplier].emoji} ${esc(SUPPLIERS[s.supplier].name)}</span>
        <span class="meta">${s.lines.map((l) => esc(l.name) + " : " + esc(l.qty)).join(" · ")}</span></div>
        <span class="qty">${esc(s.time)}<small>envoyée</small></span>
      </div>`
    )
    .join("");

  return `
    <section class="page">
      <div class="section-head">
        <div>
          <h2>Envoi fournisseurs</h2>
          <p class="hint">La commande est rangée automatiquement par fournisseur. Le cuisinier vérifie, ajuste, puis valide chaque envoi.</p>
        </div>
        <span class="pill hot">${cartCount()} produit${cartCount() > 1 ? "s" : ""} à commander</span>
      </div>

      ${supIds.length ? `<div class="supplier-grid">${cards}</div>` : emptyState("La commande est vide. Ajoutez des produits depuis les Suggestions ou la Commande manuelle.")}

      ${state.sent.length ? `
        <div class="panel">
          <div class="panel-title"><h3>Commandes envoyées aujourd'hui</h3><span class="count">${state.sent.length}</span></div>
          <div class="list">${sentRows}</div>
        </div>` : ""}
    </section>`;
}

function emptyState(text) {
  return `<div class="empty">${esc(text)}</div>`;
}

function showToast(text) {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

/* ---------------------------------------------------------
   Rendu global + événements
--------------------------------------------------------- */
function render() {
  document.getElementById("tabs").innerHTML = renderTabs();
  const pages = {
    resume: renderResume,
    suggestions: renderSuggestions,
    manuel: renderManuel,
    envoi: renderEnvoi,
  };
  document.getElementById("content").innerHTML = pages[state.page]();

  const badge = document.getElementById("mode-pill");
  badge.textContent = state.live ? "🟢 Connecté à QR Fast" : "🟠 Démo — données d'exemple";

  const today = new Date().toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long" });
  document.getElementById("date-pill").textContent = today[0].toUpperCase() + today.slice(1);
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-go],[data-add],[data-step],[data-cat],[data-remove],[data-send],[data-copy],[data-reset],#add-all");
  if (!t) return;

  if (t.dataset.go) return go(t.dataset.go);

  if (t.dataset.reset != null) {
    const ok = confirm("Remettre le service à zéro ? Les commandes déjà comptées seront ignorées pour ce service.");
    if (!ok) return;
    localStorage.setItem(RESET_KEY, String(Date.now()));
    // Nouveau service : le panier fournisseur en cours repart de zéro.
    // L'historique des commandes déjà envoyées est conservé.
    state.cart = {};
    persist();
    loadOrders().then(({ orders, live, pendingCount }) => {
      state.orders = orders;
      state.live = live;
      state.pendingCount = pendingCount;
      render();
      showToast("Service remis à zéro");
    });
    return;
  }

  if (t.dataset.cat) {
    state.manualCat = t.dataset.cat;
    return render();
  }

  if (t.dataset.add) {
    const id = t.dataset.add;
    if (state.cart[id] == null) state.cart[id] = Number(t.dataset.packs);
    else delete state.cart[id];
    persist();
    return render();
  }

  if (t.id === "add-all") {
    const used = computeConsumption(computeSales());
    for (const [ingId, data] of Object.entries(used)) {
      if (state.cart[ingId] == null) {
        state.cart[ingId] = suggestOrderQty(INGREDIENTS[ingId], data.total);
      }
    }
    persist();
    return render();
  }

  if (t.dataset.step) {
    const id = t.dataset.step;
    const ing = INGREDIENTS[id];
    const cur = state.cart[id] || 0;
    const next = cur + Number(t.dataset.dir) * ing.lot;
    if (next <= 0) delete state.cart[id];
    else state.cart[id] = next;
    persist();
    return render();
  }

  if (t.dataset.remove) {
    delete state.cart[t.dataset.remove];
    persist();
    return render();
  }

  if (t.dataset.copy) {
    const supId = t.dataset.copy;
    const lines = cartBySupplier()[supId] || [];
    navigator.clipboard?.writeText(supplierMessage(supId, lines));
    t.textContent = "✓ Copié";
    setTimeout(() => render(), 1200);
    return;
  }

  if (t.dataset.send) {
    const supId = t.dataset.send;
    const lines = cartBySupplier()[supId] || [];
    if (!lines.length) return;
    state.sent.push({
      supplier: supId,
      time: new Date().toLocaleTimeString("fr-CH", { hour: "2-digit", minute: "2-digit" }),
      lines: lines.map((l) => ({ name: l.ing.name, qty: fmtOrderQty(l.ing, l.packs) })),
    });
    for (const l of lines) delete state.cart[l.ingId];
    persist();
    return render();
  }
});

document.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    state.manualSearch = e.target.value;
    const cursor = e.target.selectionStart;
    render();
    const el = document.getElementById("search");
    el.focus();
    el.setSelectionRange(cursor, cursor);
  }
});

/* ---------------------------------------------------------
   Mise à jour en temps réel
   ---------------------------------------------------------
   QR Fast diffuse chaque nouvelle commande sur /api/stream
   (Server-Sent Events). Dès qu'un événement arrive, le module
   relit les commandes : la cuisine voit la commande sans
   rafraîchir la page. Une relecture toutes les 60 s sert de
   filet de sécurité si le flux se coupe.
--------------------------------------------------------- */
async function refreshOrders() {
  const { orders, live, pendingCount } = await loadOrders();
  if (
    JSON.stringify(orders) === JSON.stringify(state.orders) &&
    live === state.live &&
    pendingCount === state.pendingCount
  ) return;
  state.orders = orders;
  state.live = live;
  state.pendingCount = pendingCount;
  render();
}

function connectLiveUpdates() {
  if (!QR_FAST_API_URL) return;
  const base = QR_FAST_API_URL.replace(/\/api\/orders.*$/, "");
  try {
    const stream = new EventSource(base + "/api/stream");
    stream.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (["snapshot", "order", "ordersCleared"].includes(msg.type)) refreshOrders();
      } catch { /* ping ou message inconnu : ignoré */ }
    };
  } catch (err) {
    console.warn("Flux temps réel indisponible, relecture périodique seule.", err);
  }
  setInterval(refreshOrders, 60000);
}

/* ---------------------------------------------------------
   Démarrage
--------------------------------------------------------- */
(async function start() {
  const { orders, live, pendingCount } = await loadOrders();
  state.orders = orders;
  state.live = live;
  state.pendingCount = pendingCount;
  render();
  connectLiveUpdates();
})();
