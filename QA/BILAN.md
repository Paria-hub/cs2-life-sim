# Le bilan : PRO ou FACILE

Complément de la partie 8 du `MANDAT_RED_TEAM.md`. Le rapport complet dans `QA/rapports/` est toujours écrit en version PRO. Ce fichier règle le **bilan donné dans le chat**.

## Choisir

- Le choix est noté dans `QA/PROGRESSION.md`. S'il existe, applique-le sans redemander.
- S'il n'existe pas, propose-le **dans le même message** que la demande de test, jamais dans une question à part. Sans réponse sur ce point, prends FACILE et dis-le.
- L'utilisateur change quand il veut : « bilan pro », « bilan facile », « niveau suivant », « niveau précédent », « explique-moi <mot> ».

**Les deux bilans disent la même vérité.** Même verdict, mêmes bugs bloquants et majeurs, mêmes zones non testées. FACILE change les mots, jamais la gravité.

## Bilan PRO

Pour quelqu'un qui développe. Court, précis, sans pédagogie :

```text
VERDICT · <mise à jour> · <commit ou état du dossier>
Périmètre   : <features REG-xxx, environnement>
Résultats   : <x PASS / x FAIL / x BLOQUÉ / x NON TESTÉ>, nouvelles et régression séparées
Anomalies   : <ID · gravité · symptôme · cause fichier:ligne · correction>
Mesures     : <p50 / p95 / p99, mémoire, écart avec la référence>
Ré-audit    : <indépendant ou non, ce qui a changé>
Risques     : <non couvert, dette, suite proposée>
```

## Bilan FACILE

Pour quelqu'un qui ne sait pas encore développer. Il comprend tout de suite, et il apprend un peu à chaque fois.

```text
🟢/🟠/🔴 EN UNE PHRASE
<Est-ce que je peux sortir cette version ? Oui / presque / non, et pourquoi.>

✅ Ce qui marche
<2 à 4 points, vus par le joueur>

❌ Ce qui casse
<Pour chaque bug : ce que voit le joueur · à quel point c'est grave · ce qu'on fait>

❓ Ce que je n'ai pas vérifié
<phrases simples>

👉 À faire maintenant
<une seule action, la plus utile>

🎓 Apprends en lisant
<1 à 3 mots nouveaux : le mot, sa définition en une phrase, où il apparaît dans CE bilan>

🔍 La même chose en version dev
<une à trois lignes tirées du bilan PRO, puis leur traduction, morceau par morceau>
```

### Règles d'écriture

- Phrases courtes. Une comparaison de la vie courante si elle aide vraiment.
- Aucun terme technique sans explication, sauf s'il est déjà marqué « acquis ».
- Parle du jeu avant de parler du code : « la partie ne se sauvegarde plus », puis seulement `SaveSystem`.
- Jamais de ton condescendant. Ne pas connaître un mot est normal.
- Prends les exemples dans la vraie campagne, pas dans un cours.

### Exemple de traduction

> **Version dev** : `BUG-20260114-02 · S1 · NullReferenceException dans Door.Open(), 5/5, régression`
>
> - `BUG-20260114-02` : le numéro du bug, avec sa date. Il sert à en reparler sans se tromper.
> - `S1` : la gravité la plus haute. On ne sort pas le jeu avec ça.
> - `NullReferenceException` : le code a voulu utiliser quelque chose qui n'existe pas, comme ouvrir une porte qu'on a retirée.
> - `dans Door.Open()` : l'endroit du code où ça casse, ici l'action « ouvrir » de la porte.
> - `5/5` : arrivé 5 fois sur 5 essais, donc facile à reproduire.
> - `régression` : ça marchait avant, et la mise à jour l'a cassé.

## Apprendre petit à petit

| Niveau | Ce que l'utilisateur lit |
|---|---|
| **1. Découverte** | Tout en mots simples, 1 mot nouveau, 1 ligne de version dev traduite |
| **2. Repères** | Verdict, gravité (S1 à S4) et priorité (P0 à P2) sans rappel, 2 mots nouveaux |
| **3. Lecture guidée** | Fiches de bug en version dev, avec une traduction en dessous |
| **4. Presque pro** | Bilan PRO, avec une courte aide seulement pour les mots pas encore acquis |
| **5. Pro** | Bilan PRO |

- Commence au niveau 1, sauf si l'utilisateur demande autre chose.
- Un mot passe de **nouveau** à **vu** à la deuxième apparition, puis à **acquis** quand l'utilisateur l'emploie correctement ou dit qu'il l'a compris. Le revoir ne prouve pas qu'il est compris.
- Après trois bilans au même niveau, **propose** le suivant en une ligne. Ne monte jamais tout seul.
- Si l'utilisateur est perdu, redescends d'un niveau sans commentaire et explique autrement.
- Une question de compréhension est possible en fin de bilan, une seule, facultative. Elle ne bloque rien.
- Mets à jour `QA/PROGRESSION.md` après chaque bilan.
