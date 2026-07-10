/* =========================================================
   QR Fast Kitchen — Données du catalogue cuisine
   ---------------------------------------------------------
   - SUPPLIERS   : les fournisseurs du restaurant
   - INGREDIENTS : chaque ingrédient, son unité, son format
                   de commande et son fournisseur
   - DISHES      : chaque plat de la carte QR Fast et sa recette
   - DEMO_ORDERS : commandes d'exemple (remplacées par les vraies
                   commandes QR Fast quand la liaison sera faite)
   ========================================================= */

const SUPPLIERS = {
  boucherie: {
    name: "Boucherie Martin",
    type: "Boucherie",
    contact: "+41 79 000 00 01",
    emoji: "🥩",
  },
  poissonnerie: {
    name: "Poissonnerie du Léman",
    type: "Poissonnerie",
    contact: "+41 79 000 00 02",
    emoji: "🐟",
  },
  primeur: {
    name: "Primeur Rochat",
    type: "Primeur",
    contact: "+41 79 000 00 03",
    emoji: "🥬",
  },
  boulangerie: {
    name: "Boulangerie Centrale",
    type: "Boulangerie",
    contact: "+41 79 000 00 04",
    emoji: "🥖",
  },
  grossiste: {
    name: "FoodPro",
    type: "Grossiste",
    contact: "+41 79 000 00 05",
    emoji: "📦",
  },
};

/*
  Champs d'un ingrédient :
  - unit      : unité de consommation en cuisine ("g", "pce", "tranche")
  - orderUnit : nom du format vendu par le fournisseur ("kg", "sac de 2,5 kg"…)
  - orderSize : combien d'unités de consommation contient 1 format de commande
                (ex : 1 kg = 1000 g  ->  orderSize = 1000)
  - lot       : le fournisseur vend par multiples de ce nombre de formats
                (ex : pains vendus par 50 -> orderSize 1, lot 50)
  - cat       : catégorie affichée dans la commande manuelle
*/
const INGREDIENTS = {
  /* ---- Viandes ---- */
  entrecote:   { name: "Entrecôte de bœuf",   cat: "viandes", supplier: "boucherie", unit: "g", orderUnit: "kg", orderSize: 1000, lot: 1 },
  lardons:     { name: "Lardons fumés",        cat: "viandes", supplier: "boucherie", unit: "g", orderUnit: "paquet de 500 g", orderSize: 500, lot: 1 },
  charcuterie: { name: "Charcuterie planchette", cat: "viandes", supplier: "boucherie", unit: "g", orderUnit: "kg", orderSize: 1000, lot: 1 },

  /* ---- Poissons & mer ---- */
  moules:    { name: "Moules fraîches",        cat: "mer", supplier: "poissonnerie", unit: "g", orderUnit: "kg", orderSize: 1000, lot: 1 },
  perche:    { name: "Filets de perche",       cat: "mer", supplier: "poissonnerie", unit: "g", orderUnit: "kg", orderSize: 1000, lot: 1 },
  thon:      { name: "Thon rouge",             cat: "mer", supplier: "poissonnerie", unit: "g", orderUnit: "kg", orderSize: 1000, lot: 1 },
  vongole:   { name: "Vongole",                cat: "mer", supplier: "poissonnerie", unit: "g", orderUnit: "kg", orderSize: 1000, lot: 1 },
  fruitsmer: { name: "Mélange fruits de mer",  cat: "mer", supplier: "poissonnerie", unit: "g", orderUnit: "kg", orderSize: 1000, lot: 1 },

  /* ---- Fruits & légumes ---- */
  salade:     { name: "Salade verte",          cat: "legumes", supplier: "primeur", unit: "g",   orderUnit: "caisse de 2 kg", orderSize: 2000, lot: 1 },
  roquette:   { name: "Roquette",              cat: "legumes", supplier: "primeur", unit: "g",   orderUnit: "sachet de 500 g", orderSize: 500, lot: 1 },
  tomcerises: { name: "Tomates cerises",       cat: "legumes", supplier: "primeur", unit: "g",   orderUnit: "barquette de 250 g", orderSize: 250, lot: 1 },
  pasteque:   { name: "Pastèque",              cat: "legumes", supplier: "primeur", unit: "g",   orderUnit: "pièce (~4 kg)", orderSize: 4000, lot: 1 },
  avocat:     { name: "Avocats",               cat: "legumes", supplier: "primeur", unit: "pce", orderUnit: "pièce", orderSize: 1, lot: 10 },
  citron:     { name: "Citrons",               cat: "legumes", supplier: "primeur", unit: "pce", orderUnit: "pièce", orderSize: 1, lot: 10 },
  pimientos:  { name: "Pimientos de Padrón",   cat: "legumes", supplier: "primeur", unit: "g",   orderUnit: "caisse de 1 kg", orderSize: 1000, lot: 1 },

  /* ---- Boulangerie ---- */
  pain:      { name: "Pain de campagne", cat: "boulangerie", supplier: "boulangerie", unit: "tranche", orderUnit: "pain (20 tranches)", orderSize: 20, lot: 1 },
  paintoast: { name: "Pain toast",       cat: "boulangerie", supplier: "boulangerie", unit: "tranche", orderUnit: "paquet de 24", orderSize: 24, lot: 1 },

  /* ---- Crèmerie & fromages ---- */
  burrata:     { name: "Burrata",              cat: "cremerie", supplier: "grossiste", unit: "pce", orderUnit: "carton de 12", orderSize: 12, lot: 1 },
  feta:        { name: "Feta",                 cat: "cremerie", supplier: "grossiste", unit: "g",   orderUnit: "kg", orderSize: 1000, lot: 1 },
  chevre:      { name: "Fromage de chèvre",    cat: "cremerie", supplier: "grossiste", unit: "g",   orderUnit: "bûche de 300 g", orderSize: 300, lot: 1 },
  parmesan:    { name: "Parmesan",             cat: "cremerie", supplier: "grossiste", unit: "g",   orderUnit: "kg", orderSize: 1000, lot: 1 },
  mascarpone:  { name: "Mascarpone",           cat: "cremerie", supplier: "grossiste", unit: "g",   orderUnit: "pot de 500 g", orderSize: 500, lot: 1 },
  fromrape:    { name: "Fromage râpé",         cat: "cremerie", supplier: "grossiste", unit: "g",   orderUnit: "sachet de 1 kg", orderSize: 1000, lot: 1 },
  fromplanche: { name: "Fromages planchette",  cat: "cremerie", supplier: "grossiste", unit: "g",   orderUnit: "kg", orderSize: 1000, lot: 1 },
  beurre:      { name: "Beurre",               cat: "cremerie", supplier: "grossiste", unit: "g",   orderUnit: "kg", orderSize: 1000, lot: 1 },
  oeufs:       { name: "Œufs",                 cat: "cremerie", supplier: "grossiste", unit: "pce", orderUnit: "plateau de 30", orderSize: 30, lot: 1 },

  /* ---- Épicerie & surgelé ---- */
  frites:       { name: "Frites surgelées",   cat: "epicerie", supplier: "grossiste", unit: "g",   orderUnit: "sac de 2,5 kg", orderSize: 2500, lot: 1 },
  chips:        { name: "Chips tortilla",     cat: "epicerie", supplier: "grossiste", unit: "g",   orderUnit: "carton de 2 kg", orderSize: 2000, lot: 1 },
  saucemex:     { name: "Sauce mexicaine",    cat: "epicerie", supplier: "grossiste", unit: "g",   orderUnit: "pot de 1 kg", orderSize: 1000, lot: 1 },
  saucetartare: { name: "Sauce tartare",      cat: "epicerie", supplier: "grossiste", unit: "g",   orderUnit: "pot de 500 g", orderSize: 500, lot: 1 },
  arancini:     { name: "Arancini surgelés",  cat: "epicerie", supplier: "grossiste", unit: "pce", orderUnit: "carton de 50", orderSize: 50, lot: 1 },
  spaghetti:    { name: "Spaghetti",          cat: "epicerie", supplier: "grossiste", unit: "g",   orderUnit: "paquet de 500 g", orderSize: 500, lot: 1 },
  pates:        { name: "Pâtes courtes",      cat: "epicerie", supplier: "grossiste", unit: "g",   orderUnit: "paquet de 500 g", orderSize: 500, lot: 1 },
  nuggets:      { name: "Nuggets de poulet",  cat: "epicerie", supplier: "grossiste", unit: "pce", orderUnit: "carton de 100", orderSize: 100, lot: 1 },
  miel:         { name: "Miel",               cat: "epicerie", supplier: "grossiste", unit: "g",   orderUnit: "pot de 500 g", orderSize: 500, lot: 1 },

  /* ---- Desserts ---- */
  trilece:  { name: "Trileçe (parts)",     cat: "desserts", supplier: "grossiste", unit: "pce", orderUnit: "plateau de 12", orderSize: 12, lot: 1 },
  biscuits: { name: "Biscuits cuillère",   cat: "desserts", supplier: "grossiste", unit: "g",   orderUnit: "paquet de 400 g", orderSize: 400, lot: 1 },
  cacao:    { name: "Cacao en poudre",     cat: "desserts", supplier: "grossiste", unit: "g",   orderUnit: "boîte de 250 g", orderSize: 250, lot: 1 },
};

const INGREDIENT_CATS = {
  viandes:     "Viandes",
  mer:         "Poissons & mer",
  legumes:     "Fruits & légumes",
  boulangerie: "Boulangerie",
  cremerie:    "Crèmerie & fromages",
  epicerie:    "Épicerie & surgelé",
  desserts:    "Desserts",
};

/*
  Les plats reprennent la vraie carte QR Fast (menu.csv).
  - qrfastName : nom exact de l'article côté QR Fast, pour relier
                 automatiquement les commandes quand la liaison sera faite.
  - cat        : entree | chaud | froid | dessert (les boissons sont exclues)
  - recipe     : [idIngrédient, quantité en unité de consommation]
*/
const DISHES = {
  nachos:     { name: "Nachos à partager",        qrfastName: "Nachos à partager",        cat: "entree",  recipe: [["chips", 200], ["saucemex", 150], ["fromrape", 80]] },
  arancini:   { name: "Mini arancini",            qrfastName: "Mini arancini",            cat: "entree",  recipe: [["arancini", 6]] },
  planchette: { name: "Planchette maison",        qrfastName: "Planchette maison",        cat: "froid",   recipe: [["charcuterie", 120], ["fromplanche", 120], ["pain", 4]] },
  pimientos:  { name: "Pimientos de Padrón frits", qrfastName: "Pimientos de Padrón frits", cat: "entree", recipe: [["pimientos", 150]] },

  moules:    { name: "Moules marinières",        qrfastName: "Moules marinières",        cat: "chaud", recipe: [["moules", 800], ["frites", 250]] },
  perche:    { name: "Filets de perche meunière", qrfastName: "Filets de perche meunière", cat: "chaud", recipe: [["perche", 180], ["frites", 250], ["saucetartare", 60], ["salade", 40], ["beurre", 30]] },
  insalata:  { name: "Insalata di mare",         qrfastName: "Insalata di mare",         cat: "froid", recipe: [["fruitsmer", 200], ["citron", 1], ["salade", 60]] },
  entrecote: { name: "Entrecôte de bœuf",        qrfastName: "Entrecôte de bœuf",        cat: "chaud", recipe: [["entrecote", 220], ["frites", 250], ["beurre", 20]] },
  tartare:   { name: "Tartare de thon avocat",   qrfastName: "Tartare de thon avocat",   cat: "froid", recipe: [["thon", 150], ["avocat", 1], ["frites", 200], ["paintoast", 2], ["citron", 1]] },

  tricolore: { name: "Salade Tricolore",     qrfastName: "Salade Tricolore",     cat: "froid", recipe: [["roquette", 60], ["tomcerises", 80], ["burrata", 1]] },
  pastfeta:  { name: "Pastèque & feta",      qrfastName: "Pastèque & feta",      cat: "froid", recipe: [["pasteque", 250], ["feta", 80]] },
  salverte:  { name: "Salade verte",         qrfastName: "Salade verte",         cat: "froid", recipe: [["salade", 80]] },
  salmelee:  { name: "Salade mêlée",         qrfastName: "Salade mêlée",         cat: "froid", recipe: [["salade", 60], ["tomcerises", 40]] },
  chevrech:  { name: "Salade chèvre chaud",  qrfastName: "Salade chèvre chaud",  cat: "froid", recipe: [["chevre", 100], ["salade", 80], ["pain", 2], ["miel", 15]] },

  carbonara: { name: "Carbonara",              qrfastName: "Carbonara",              cat: "chaud", recipe: [["spaghetti", 120], ["lardons", 60], ["oeufs", 2], ["parmesan", 30]] },
  vongolesp: { name: "Spaghetti alle vongole", qrfastName: "Spaghetti alle vongole", cat: "chaud", recipe: [["spaghetti", 120], ["vongole", 250], ["citron", 1]] },

  nuggetsk:  { name: "Chicken nuggets",  qrfastName: "Chicken nuggets",  cat: "chaud", recipe: [["nuggets", 6], ["frites", 150]] },
  patesb:    { name: "Pâtes au beurre",  qrfastName: "Pâtes au beurre",  cat: "chaud", recipe: [["pates", 100], ["beurre", 20], ["parmesan", 10]] },

  trilecep:  { name: "Trileçe",   qrfastName: "Trileçe",  cat: "dessert", recipe: [["trilece", 1]] },
  tiramisu:  { name: "Tiramisu",  qrfastName: "Tiramisu", cat: "dessert", recipe: [["mascarpone", 150], ["biscuits", 40], ["oeufs", 1], ["cacao", 5]] },
};

const DISH_CATS = {
  entree:  "Entrée",
  chaud:   "Plat chaud",
  froid:   "Plat froid",
  dessert: "Dessert",
};

/*
  Commandes d'exemple d'un service de midi.
  Quand la liaison avec QR Fast sera active, ces données seront
  remplacées par les vraies commandes de l'API QR Fast.
*/
const DEMO_ORDERS = [
  { table: 3,  time: "11:48", items: [["nachos", 1], ["entrecote", 2], ["carbonara", 1]] },
  { table: 7,  time: "11:55", items: [["pimientos", 1], ["moules", 2], ["tiramisu", 2]] },
  { table: 1,  time: "12:02", items: [["tricolore", 1], ["perche", 2], ["trilecep", 1]] },
  { table: 9,  time: "12:05", items: [["planchette", 1], ["vongolesp", 2], ["salverte", 1]] },
  { table: 4,  time: "12:08", items: [["nuggetsk", 2], ["patesb", 1], ["entrecote", 1], ["salmelee", 1]] },
  { table: 12, time: "12:11", items: [["arancini", 2], ["tartare", 2], ["tiramisu", 1]] },
  { table: 6,  time: "12:14", items: [["nachos", 1], ["pastfeta", 2], ["carbonara", 2]] },
  { table: 2,  time: "12:19", items: [["chevrech", 1], ["perche", 1], ["entrecote", 1], ["trilecep", 2]] },
  { table: 8,  time: "12:23", items: [["pimientos", 1], ["moules", 1], ["insalata", 1], ["tiramisu", 2]] },
  { table: 11, time: "12:27", items: [["tricolore", 2], ["vongolesp", 1], ["carbonara", 1]] },
  { table: 5,  time: "12:31", items: [["nachos", 2], ["entrecote", 2], ["nuggetsk", 1], ["trilecep", 1]] },
  { table: 10, time: "12:36", items: [["planchette", 1], ["perche", 2], ["pastfeta", 1]] },
  { table: 3,  time: "12:42", items: [["tiramisu", 2], ["trilecep", 1]] },
  { table: 14, time: "12:47", items: [["arancini", 1], ["tartare", 1], ["carbonara", 2], ["salverte", 1]] },
  { table: 7,  time: "12:52", items: [["chevrech", 2], ["moules", 1], ["entrecote", 1]] },
  { table: 1,  time: "12:58", items: [["pimientos", 2], ["perche", 1], ["vongolesp", 1], ["tiramisu", 1]] },
  { table: 9,  time: "13:04", items: [["nachos", 1], ["tricolore", 1], ["entrecote", 2], ["trilecep", 2]] },
  { table: 13, time: "13:09", items: [["pastfeta", 2], ["insalata", 1], ["carbonara", 1]] },
  { table: 4,  time: "13:15", items: [["nuggetsk", 2], ["patesb", 2], ["tiramisu", 1]] },
  { table: 6,  time: "13:22", items: [["planchette", 1], ["moules", 2], ["chevrech", 1]] },
  { table: 2,  time: "13:28", items: [["arancini", 1], ["tartare", 1], ["perche", 2], ["trilecep", 1]] },
  { table: 8,  time: "13:35", items: [["tricolore", 1], ["entrecote", 1], ["carbonara", 1], ["salmelee", 1]] },
  { table: 12, time: "13:44", items: [["nachos", 1], ["vongolesp", 1], ["pastfeta", 1], ["tiramisu", 1]] },
  { table: 5,  time: "13:53", items: [["chevrech", 1], ["moules", 1], ["trilecep", 1]] },
];
