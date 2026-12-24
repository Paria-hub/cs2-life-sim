# Relais entre les chats

Chaque chat qui finit un changement laisse une note ici, sans qu'on le lui demande. La QA lit la note : elle ne relit ni la conversation, ni les documents.

```text
### AAAA-MM-JJ · <sujet> · à tester
Fait     : <ce qui a changé pour le joueur>
Fichiers : <fichiers et fonctions touchés>
Décidé   : <choix de l'utilisateur dans le chat, qui ne sont écrits nulle part ailleurs>
Attendu  : <comment on sait que ça marche>
Fragile  : <ce qui m'inquiète, ce que je n'ai pas essayé>
```

## Règles

- 8 lignes au plus par note. Écris-la de mémoire : tu viens de faire le travail.
- **Fragile** est la ligne la plus utile. « Rien » est rarement vrai.
- Jamais de mot de passe, de clé ni d'information personnelle.
- Après la campagne, la QA garde seulement une ligne : date, sujet, verdict, lien du rapport.
- La note dit où chercher. Elle ne prouve pas que ça marche : seul un test exécuté le prouve.

## Notes en attente

*Aucune.*

## Déjà testé

*Rien pour l'instant.*
