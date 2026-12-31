# 0003 · Verrous pré-alpha explicites (`hard`, `Coach`, défis historiques)
Date : 2026-12-31 · État : acceptée

## Contexte
En version `0.0.1`, certaines features structurantes (mode Difficile/Realism+, rôle Coach, 5 défis historiques `#cs2-challenge`) ne sont pas encore équilibrées de bout en bout.

## Décision
Les garder visibles mais verrouillées (`disabled` / `locked: true`) jusqu'à validation explicite du créateur, avec garde-fous côté moteur (`createNewCareer`).

## Conséquences
- Mieux : évite d'exposer des modes incomplets ou cassés aux testeurs.
- Moins bien : les tests unitaires et E2E doivent maintenir ces verrous jusqu'à l'ouverture officielle.
