# TaskFlow — Gestionnaire de tâches minimaliste & avancé

Application web complète de gestion de tâches et de productivité conçue en **HTML5, CSS3 et JavaScript pur (Vanilla JS)** — sans framework ni dépendance externe — pensée pour être présentée dans un portfolio développeur.

## Fonctionnalités

### Organisation & Productivité
- **Double vue Liste & Kanban** : bascule instantanée entre une vue liste dense et un tableau Kanban à 3 colonnes (*À faire*, *En cours*, *Terminé*).
- **Drag & Drop natif** : réorganisation des tâches en vue Liste et glisser-déposer inter-colonnes en vue Kanban (doublé de contrôles clavier `Alt+↑/↓` et flèches de colonne).
- **Tâches enrichies** : titre, description/notes, priorité (*Basse*, *Moyenne*, *Haute*), catégorie (*Projet*, *Travail*, *Cours*, *Perso*, *Autre*), date d'échéance avec détection automatique (*En retard*, *Aujourd'hui*, *Demain*), épinglage en haut de liste et **sous-tâches (checklist)** dépliables directement dans la liste.
- **Tableau de bord en temps réel** : compteurs (*Total*, *En cours*, *Terminées*, *En retard*) et barre de progression native (`<progress>`).
- **Recherche, filtres multi-critères & tri** : recherche instantanée insensible aux accents (titre, description, catégorie et sous-tâches), filtres cumulables (statut, priorité, catégorie) et 5 modes de tri.
- **Minuteur Pomodoro intégré** : modes *Focus (25 min)*, *Pause courte (5 min)* et *Pause longue (15 min)*, anneau de progression SVG, tâche associée, compteur de sessions du jour, affichage en direct dans le titre de l'onglet et signal sonore généré via **Web Audio API**.

### Fiabilité & Confort d'utilisation
- **Historique Annuler / Rétablir (Undo / Redo)** : pile jusqu'à 40 états (`Ctrl+Z` / `Ctrl+Y`) et notifications toast avec bouton *Annuler*.
- **Import / Export** : sauvegarde complète au format **JSON** (import avec validation stricte du schéma en mode *Fusionner* ou *Remplacer*), export **CSV** compatible Excel (UTF-8 BOM) et jeu de données de démonstration chargeable en 1 clic.
- **Persistance & synchronisation** : sauvegarde automatique dans `localStorage` et synchronisation temps réel entre onglets (`storage` event).
- **Thème clair / sombre sans flash** : suit la préférence système (`color-scheme` + `light-dark()`) avec bascule manuelle mémorisée.

## Raccourcis clavier

| Raccourci | Action |
| :--- | :--- |
| `N` | Créer une nouvelle tâche |
| `/` | Rechercher dans les tâches |
| `V` | Basculer entre Liste et Kanban |
| `P` | Ouvrir le minuteur Pomodoro |
| `T` | Changer de thème (clair / sombre) |
| `Ctrl+Z` / `Ctrl+Y` | Annuler / Rétablir |
| `Alt+↑` / `Alt+↓` | Réordonner une tâche au clavier |
| `?` | Afficher l'aide des raccourcis |

## Points techniques mis en avant (Portfolio / BTS SIO)

- **Sécurité front-end (anti-XSS & validation)** : aucune utilisation de `innerHTML` ; tout le DOM et les icônes SVG sont générés via `createElement`, `createElementNS` et `textContent`. Les imports JSON et les lectures `localStorage` passent par une normalisation stricte des champs.
- **Standards HTML/CSS modernes** : modales natives `<dialog closedby="any">` (avec fallback JS pour Safari), confinement du scroll via `overscroll-behavior: contain`, notifications `popover="manual"`, `light-dark()` avec fallbacks `@media (prefers-color-scheme: dark)`.
- **Accessibilité (WCAG / RGAA)** : balises sémantiques (`<header>`, `<main>`, `<search>`, `<footer>`, `<progress>`, `<dialog>`), `aria-labelledby`, libellés disambiguïsés, annonces dynamiques (`ariaNotify` / `aria-live`), cibles tactiles adaptées et respect de `prefers-reduced-motion`.
- **Zéro dépendance & hors ligne** : ouvre instantanément en local (`index.html`) comme sur GitHub Pages.

## Lancer le projet

Ouvrir directement `index.html` dans un navigateur, ou démarrer un serveur local :

```bash
python -m http.server 8000
```
