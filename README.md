# QR Fast Kitchen — Module commande cuisine (tablette)

Application tablette pour la cuisine : elle transforme les plats vendus via
QR Fast en suggestions de commande fournisseur. **Pas de gestion de stock,
pas de comptage** — uniquement les ventes, les recettes et une commande facile.

```text
Commandes QR Fast -> Plats vendus -> Ingrédients consommés -> Commande fournisseur
```

## Lancer l'application

C'est un site statique, sans installation :

- Ouvrir `index.html` dans un navigateur, **ou**
- Servir le dossier : `npx serve .` puis ouvrir l'adresse affichée.

L'application démarre en **mode démo** avec des commandes d'exemple d'un
service de midi, basées sur la vraie carte QR Fast.

## Les 4 pages

1. **Résumé du service** — à gauche les plats sortis (entrées, chauds,
   froids, desserts — boissons exclues), à droite les ingrédients consommés
   calculés d'après les recettes, avec le détail du calcul.
2. **Suggestions** — pour chaque ingrédient consommé : quantité consommée,
   quantité suggérée (arrondie au format fournisseur supérieur), bouton
   « Ajouter ». Un bouton « Tout ajouter » remplit la commande en un geste.
3. **Commande manuelle** — catalogue complet des ingrédients par catégorie,
   recherche, boutons + / −. Le cuisinier garde la main.
4. **Envoi fournisseurs** — la commande est rangée automatiquement par
   fournisseur (boucherie, poissonnerie, primeur, boulangerie, grossiste).
   Chaque commande peut être copiée, envoyée par WhatsApp, puis validée.
   Un historique des commandes envoyées s'affiche en bas.

## Logique de calcul

- **Ventes** : le module additionne les plats de toutes les commandes.
- **Consommation** : `quantité recette × nombre de plats vendus`.
  Exemple : 30 burgers × 160 g de steak = 4,8 kg consommés.
- **Arrondi** : toujours au format fournisseur **supérieur**.
  - `4,8 kg -> 5 kg` (vendu au kilo)
  - `22 avocats -> 30 pièces` (vendu par lot de 10)
  - `1,35 kg de mascarpone -> 3 pots de 500 g`

  Formule : `suggestion = arrondi_supérieur(consommé / taille_format / lot) × lot`

## Structure des fichiers

| Fichier      | Rôle |
|--------------|------|
| `index.html` | Coquille de la page (en-tête, onglets) |
| `styles.css` | Styles tablette |
| `data.js`    | Fournisseurs, ingrédients, recettes, commandes de démo |
| `app.js`     | Calculs, arrondi, panier, envoi fournisseur, liaison QR Fast |

Le panier et l'historique d'envoi sont conservés dans le navigateur
(`localStorage`), donc rien n'est perdu si la tablette se rafraîchit.

## Liaison avec QR Fast

QR Fast expose déjà `GET /api/orders` (commandes actives) et un flux
temps réel `GET /api/stream` (Server-Sent Events). La liaison a été
**testée de bout en bout** avec le vrai serveur QR Fast : une commande
client apparaît en cuisine sans rafraîchir la page.

Deux façons de connecter le module :

1. **Sans toucher au code** : ouvrir la page avec
   `?api=https://<site-qrfast>/api/orders` — l'adresse est mémorisée
   sur la tablette (`localStorage`).
2. **En dur** : dans `app.js`, remplacer
   `const QR_FAST_API_HARDCODED = null;` par l'URL de l'API.

Comportement de la liaison :

- Les articles QR Fast sont reconnus par leur **nom exact** (champ
  `qrfastName` dans `data.js`, aligné sur `menu.csv` de QR Fast).
- Les articles inconnus du catalogue cuisine (**boissons**, vins…) sont
  ignorés automatiquement.
- Les commandes **refusées** par le serveur (`status: "rejected"`) ne
  sont pas comptées.
- **Temps réel** : le module écoute `/api/stream` et se met à jour dès
  qu'une commande arrive, plus une relecture de secours toutes les 60 s.
- Le serveur QR Fast autorise déjà tous les domaines (CORS `*`) : rien
  à configurer côté QR Fast.
- Si la liaison échoue, le module retombe automatiquement sur les
  données de démo (jamais d'écran vide en cuisine).

## Données nécessaires côté QR Fast (version complète)

- **Plats** : nom, catégorie (entrée / chaud / froid / dessert), recette.
- **Recettes** : plat -> liste (ingrédient, quantité).
- **Ingrédients** : unité de consommation, format de commande, lot,
  fournisseur par défaut.
- **Fournisseurs** : nom, type, contact (WhatsApp / email).

## MVP vs version avancée

**MVP (cette application)** : résumé du service, suggestions arrondies,
commande manuelle, regroupement par fournisseur, envoi WhatsApp / copie.

**Version avancée (plus tard)** : filtres jour / semaine / mois,
comparaison avec la semaine précédente, quantités habituelles par
fournisseur, export PDF, alertes de plats qui partent plus vite que
d'habitude, règles d'arrondi personnalisables, droits d'accès
(cuisine / manager / admin), édition des recettes depuis l'interface.
