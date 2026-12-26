# Politique de sécurité — CS2 Life Sim

## Principes

- **Zéro secret côté client** : aucune clé privée (`service_role`), aucun mot de passe ni token admin ne doit être commité dans ce dépôt.
- **Supabase** : seule la clé publique `publishable` est exposée côté navigateur ; l'accès aux tables (`profiles`, `cloud_saves`, `hof_scores`, `game_stats`, `online_presence`) est contrôlé par **Row Level Security (RLS)** et des privilèges minimaux.
  - `hof_scores` et `game_stats` : lecture publique uniquement (écriture directe désactivée côté client).
  - `profiles` et `cloud_saves` : accès réservé à l'utilisateur connecté propriétaire (`auth.uid()`).
  - `online_presence` : aucun accès direct à la table, uniquement via la fonction RPC bornée `ping_online_presence`.
- **Import/export JSON — distinction claire** :
  - L'**import/export brut de sauvegardes** (permettant de charger une partie modifiée) est **désactivé**.
  - L'onglet `Hall of Fame` (`HofTab`) propose uniquement un **export de fiche résumé en lecture seule** (`.json` / `.md`) et un **comparateur de stats face-à-face** (`parseCareerJsonExport`, limité à `64 Ko`, validé et non importé dans les sauvegardes jouables).
- **Limites connues** : la simulation solo (argent, Elo, progression locale) s'exécute dans le navigateur ; elle n'est pas sécurisée contre une modification locale par le joueur.
- **Confidentialité** : aucune donnée personnelle sensible n'est collectée volontairement par le jeu.

## Signaler une vulnérabilité

En cas de découverte d'une faille de sécurité (exposition de clé, contournement RLS, XSS, injection, etc.) :

1. **Ne pas publier** le détail publiquement dans une Issue ouverte.
2. Ouvrir une **Security Advisory privée** sur GitHub ou contacter directement le mainteneur du dépôt.
3. Inclure les étapes de reproduction et l'impact estimé.
