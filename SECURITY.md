# Politique de sécurité — CS2 Life Sim

## Principes

- **Zéro secret côté client** : aucune clé privée, mot de passe ou token admin ne doit jamais être commité dans ce dépôt.
- **Supabase** : seule la clé publique `publishable` est exposée côté navigateur ; l'accès aux tables (`hof_scores`, `game_stats`) est protégé par **Row Level Security (RLS)**.
- **Anti-triche local** : l'import/export JSON de sauvegardes est volontairement désactivé pour éviter les abus entre joueurs.
- **Confidentialité** : aucune donnée personnelle sensible n'est collectée par le jeu.

## Signaler une vulnérabilité

En cas de découverte d'une faille de sécurité (exposition de clé, contournement RLS, XSS, injection, etc.) :

1. **Ne pas publier** le détail publiquement dans une Issue ouverte.
2. Ouvrir une **Security Advisory privée** sur GitHub ou contacter directement le mainteneur du dépôt.
3. Inclure les étapes de reproduction et l'impact estimé.
