# SWEET CAROLINA — Boutique de parfumerie en ligne

Application e-commerce complète (boutique publique + administration) pour SWEET CAROLINA / SWEET CAROLITA SHOP (Bénin).

## Stack

| Couche | Technologie |
|---|---|
| Interface | React 19, Vite 8, TypeScript, Tailwind CSS 4, Motion, Lucide React |
| 3D | Three.js, React Three Fiber, drei (scène du hero, avec replacement si WebGL indisponible) |
| Serveur | Node.js, Hono (`@hono/node-server`), Zod (validation) |
| Base de données | Prisma 6 — **SQLite par défaut** (zéro configuration), portable vers **PostgreSQL** |
| Paiement | Aucun paiement simulé : paiement à la livraison, Mobile Money manuel, commande WhatsApp. Intégration en ligne préparée (désactivée sans clés) |

## Démarrage

```bash
corepack enable && corepack prepare pnpm@latest --activate   # ou : npm i -g pnpm
pnpm install
cp .env.example .env
pnpm db:push          # crée data/app.db
pnpm db:seed          # données initiales (catalogue relevé de l'affiche, pages, paramètres)
pnpm admin:create     # crée le premier administrateur (aucun identifiant codé en dur)
pnpm dev              # http://localhost:3000 (Vite + API en rechargement automatique)
```

Production :

```bash
pnpm build            # génère le client (dist/) et l'API (dist-server/)
SITE_URL=https://votre-domaine.bj pnpm build   # URLs absolues dans sitemap.xml / robots.txt
pnpm start            # sert le front + l'API sur le PORT (3000 par défaut)
```

> Les variables d'environnement réelles priment sur `.env`. Si votre shell définit déjà `DATABASE_URL`,
> exportez explicitement `DATABASE_URL="file:./data/app.db"` pour le développement local.

## Structure

```
prisma/            schéma + seed
server/            API (routes publiques, routes admin, services, authentification)
shared/            types, paramètres, utilitaires WhatsApp partagés client/serveur
src/
  components/      layout (header, footer, panier…), three (scène 3D), ui, home, shop
  pages/           pages publiques (accueil, boutique, fiche, panier, commande, suivi, compte…)
  admin/           administration (tableau de bord, produits, commandes, clients, avis, contenus, paramètres)
  hooks/           useCart, useSettings, useAuth, useToast, useApi…
  lib/             api, formatage, SEO, markdown sûr
public/brand/      logo officiel (fichier original + déclinaisons favicon, jamais redessiné)
public/images/     visuels d'illustration générés (signalés comme tels sur le site)
```

## Administration (`/admin`)

- **Tableau de bord** : chiffre d'affaires encaissé, commandes par statut, clients, produits, ruptures, produits les plus vendus, revenus 14 jours — calculés depuis la base.
- **Produits** : créer, modifier, publier/masquer, supprimer, prix, prix barré, stock, références, catégories, marques, notes olfactives, images (téléversement + médiathèque).
- **Commandes** : détails client, articles, changement de statut (attente → confirmée → livraison → livrée / annulée), paiement (non payée / payée / remboursée), note interne, réactivation avec réajustement du stock, contact WhatsApp du client.
- **Clients** : commandes par client, coordonnées, comptes clients.
- **Avis** : modération (approuver / rejeter / supprimer) — seuls les avis approuvés sont publiés.
- **Contenus & pages** : offres promotionnelles (compte à rebours uniquement si une échéance est renseignée), publications des réseaux sociaux (liens réels uniquement), pages Markdown (FAQ, livraison, conditions, confidentialité, à propos).
- **Paramètres** : nom commercial, **sélection du numéro WhatsApp officiel**, réseaux sociaux, coordonnées, livraison, paiement, textes de l'accueil, SEO, mot de passe administrateur.

Sécurité : sessions en base (empreinte SHA-256 du jeton, cookie `HttpOnly` + `SameSite=Strict`), mots de passe hachés avec `scrypt`, vérification des autorisations côté serveur sur chaque route `/api/admin/*`, validation Zod de toutes les entrées, limitation de débit sur les connexions et les commandes, refus des requêtes cross-site sur l'API.

## Configurations externes encore nécessaires

1. **Numéro WhatsApp officiel** : deux numéros figurent sur des affiches différents (`+229 01 92 59 66 91` et `+229 07 49 24 62 88`). Aucun n'est imposé : sélectionnez-le dans *Administration → Paramètres → WhatsApp*. Tant qu'aucun n'est choisi, les boutons WhatsApp orientent vers le canal officiel.
2. **Prix des parfums** : les 15 références masculines relevées sur l'affiche sont créées **sans prix** (« prix sur demande », commande via WhatsApp). Renseignez les prix dans l'administration.
3. **Frais de livraison** : par défaut « confirmés par le vendeur ». Configurez des frais fixes ou par ville dans les paramètres.
4. **Mobile Money en ligne (optionnel)** : l'intégration Kkiapay est préparée mais **non activée** ; renseignez `KKIAPAY_PUBLIC_KEY`, `KKIAPAY_PRIVATE_KEY`, `KKIAPAY_SECRET_KEY` dans `.env`, puis branchez le prestataire dans `server/services/payments.ts`. Aucun paiement n'est simulé sans cette configuration.
5. **Nom commercial** : le logo officiel est conservé tel quel ; le nom affiché (SWEET CAROLINA / SWEET CAROLITA SHOP) se règle dans les paramètres.

## Passer à PostgreSQL

1. Dans `prisma/schema.prisma`, remplacer `provider = "sqlite"` par `provider = "postgresql"`.
2. `DATABASE_URL="postgresql://user:password@host:5432/sweet_carolina"` dans `.env`.
3. `pnpm prisma migrate dev --name init` puis `pnpm db:seed`.

Le schéma n'utilise ni types natifs ni énumérations spécifiques à SQLite : il est directement portable.

## Données initiales (issues des affiches)

- Collection hommes : 301, 302, 304, 320, 322, 333, 394, 3140, 3147, 3150, 3155, 3157, 001, 094, FR49 (marquées « à vérifier » dans l'admin ; les références 301 et 001 restent distinctes).
- Vente flash « 260 parfums 3 ml » : demi-douzaine 6 000 FCFA, douzaine 12 000 FCFA — 260 est le nombre de références, jamais affiché comme un prix.
- Réseaux : canal WhatsApp, Facebook, TikTok officiels.

## Notes

- Les images produits sont des **visuels d'illustration** générés, signalés comme tels ; elles ne se présentent pas comme des photographies des produits réels. Remplacez-les par vos photos dans l'administration.
- Aucun avis client n'est pré-rempli : les avis sont soumis puis modérés.
