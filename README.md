# Les Jeux Magiques

Petits jeux de lecture et de maths de la petite section de maternelle au CP, en Angular et TypeScript.

| Lecture                       | Mathématiques                   |
| ----------------------------- | ------------------------------- |
| Les couleurs (PS, MS)         | Les formes (PS, MS)             |
|                               | Les nombres de 1 à 5 (PS, MS)   |
|                               | Le plus grand trait (PS, MS)    |
| Où est mon prénom ? (PS)      | Petit, moyen, grand (PS, MS)    |
| Pareil, pas pareil (PS, MS)   | Où est le chat ? (MS)           |
| Les cris des animaux (PS, MS) |                                 |
| Le memory (MS, GS)            |                                 |
| Les lettres                   | Combien j'en vois ?             |
| Dessiner les lettres          | La boîte à 10                   |
| Le tambour des syllabes       | Le marchand                     |
| Le son du début, et les rimes | Qui en a le plus ?              |
| Lettre et son                 | Le collier de perles            |
| Mon prénom en morceaux        | Le chemin des nombres           |
| L'imagier, et l'intrus        |                                 |
| Lire des syllabes (CP)        | Additions et soustractions (CP) |
| Lire un mot (CP)              | Dizaines et unités (CP)         |

Le cadenas du menu ouvre un **espace parent** : points à travailler en lecture et en maths, planning adapté proposé, calendrier des activités, notions difficiles, réussite par jeu, temps de jeu par jour, export en PDF avec l'évolution de l'enfant, planning d'entraînement facultatif, notes datées, activités détaillées avec de vrais objets, export et import des données, date d'effacement d'un groupe, et tutoriel pour enregistrer sa voix. Une multiplication en protège l'accès.

## Lancer le projet

Il faut [Node.js](https://nodejs.org) en version 22.22.3 ou plus récente dans la branche 22, 24.15 ou plus récente dans la branche 24, ou 26 et plus.

```bash
npm install     # la première fois
npm start       # puis ouvrir http://localhost:4200
npm test        # tests automatiques
npm run build   # version à mettre en ligne, dans dist/
npm run appli   # version à installer sur cet ordinateur
```

## Installer l'application

**Sur cet ordinateur.** Lancer `npm run appli`. La page `http://localhost:4300` s'ouvre dans le navigateur : si ce n'est pas Chrome ou Edge, copier l'adresse dans l'un des deux. Cliquer sur l'icône d'installation, à droite de la barre d'adresse. L'application a ensuite son icône et sa fenêtre. Le terminal peut être fermé : elle fonctionne sans serveur et sans Internet.

**Sur une tablette ou un téléphone.** Il faut d'abord mettre l'application en ligne (voir plus bas). Ouvrir ensuite son adresse :

- sur Android, dans Chrome : menu ⋮, puis « Ajouter à l'écran d'accueil » ou « Installer l'application » ;
- sur iPad ou iPhone, dans Safari : bouton Partager, puis « Sur l'écran d'accueil ».

**Après une modification du code.** Continuer à développer avec `npm start`, qui montre toujours le dernier code. Pour mettre à jour l'application installée, relancer `npm run appli` (sur l'ordinateur) ou envoyer le code sur GitHub (pour la version en ligne), puis ouvrir l'application. Elle télécharge la nouvelle version en arrière-plan et l'affiche au prochain retour au menu. Les profils et les résultats sont gardés.

**Des données séparées.** Le navigateur range les données par adresse. L'application installée (`localhost:4300`), la version de développement (`localhost:4200`) et chaque tablette ont donc leurs propres profils, résultats et voix enregistrées. Garder toujours la même adresse évite de repartir de zéro. Pour passer de l'une à l'autre : espace parent, onglet « Enfants », « Exporter » d'un côté et « Importer » de l'autre. La voix a son propre fichier, dans l'onglet « Ta voix ».

## Mettre en ligne avec GitHub Pages

Le fichier `.github/workflows/publier.yml` fait le travail : à chaque envoi du code sur la branche `main`, GitHub lance les tests, construit l'application et la publie. Si un test échoue, la version précédente reste en ligne.

La première fois, avec [GitHub Desktop](https://desktop.github.com) :

1. Sur github.com, dans **Settings**, puis **Emails**, cocher **Keep my email addresses private**. Dans GitHub Desktop, se connecter, puis vérifier dans **File > Options > Git** que l'adresse se termine par `users.noreply.github.com` : le nom et l'adresse affichés là seront publics.
2. Choisir **File > Add local repository** et le dossier du projet. GitHub Desktop propose d'y créer un dépôt : accepter, sans ajouter de README ni de `.gitignore`, car le projet a déjà les siens.
3. Cliquer sur **Publish repository**. Donner un nom, par exemple `jeux-magiques`, et décocher **Keep this code private** : avec un compte gratuit, GitHub Pages demande un dépôt public.
4. Sur github.com, dans le dépôt, ouvrir **Settings**, puis **Pages**. Sous **Build and deployment**, choisir **GitHub Actions** comme source.
5. Dans l'onglet **Actions**, ouvrir « Tester et publier » et cliquer sur **Run workflow**. Le tout premier essai, lancé avant l'étape 4, a pu échouer : c'est normal.

L'application est ensuite à l'adresse `https://<compte>.github.io/jeux-magiques/`.

Les fois suivantes, il suffit de décrire la modification dans GitHub Desktop, puis de cliquer sur **Commit to main** et **Push origin**.

**Ce qui est public.** Le code et l'application, mais aucune donnée : les prénoms, les résultats et les voix enregistrées au micro restent sur chaque appareil. Les fichiers MP3 de `public/sons/` sont exclus par `.gitignore`. Attention à ne pas écrire de vrai prénom dans le code, par exemple dans `donnees/famille.ts`.

### Essayer sur une tablette simulée

Dans Chrome ou Edge, ouvrir l'application, puis `F12` et `Ctrl` + `Maj` + `M`. Choisir ensuite un modèle de tablette dans la liste en haut de la page, par exemple « iPad Air ». La taille de l'écran et le toucher sont simulés, mais la voix reste celle de l'ordinateur.

## Comment c'est organisé

```
src/app/
  moteur/       règles communes : questions, score, bilan. Aucun code Angular.
  exercices/    règles de chaque jeu. Aucun code Angular.
  donnees/      mots illustrés, noms des lettres, mots de la famille
  suivi/        profils, groupes, statistiques, points à travailler, dates, planning, album et rapport PDF. Aucun code Angular.
  services/     voix, petits sons, stockage, lien entre le moteur et l'écran
  chateau/      « Le château », un jeu à part : histoire, épreuves, dessins en pixels
  vues/         affichage propre à chaque jeu
  ecrans/       menu, écran commun à tous les jeux, « Qui joue ? », album, espace parent
  catalogue.ts  liste des jeux
```

Quand l'enfant répond :

1. la **vue** du jeu transmet la réponse au service `PartieEnCours` ;
2. le service la passe à la `Partie`, qui demande à l'**exercice** de corriger et met le score à jour ;
3. le service fait parler la voix et publie le nouvel état ;
4. Angular redessine ce qui a changé.

## Les choix techniques

**Un moteur séparé de l'écran.** Les dossiers `moteur` et `exercices` n'importent rien d'Angular. Les règles se testent donc sans navigateur, et elles resteraient valables avec un autre affichage.

**Un contrat commun, `Exercice<Q, R, N, M>`.** Chaque jeu choisit la forme de ses questions (`Q`), de ses réponses (`R`), de ses niveaux (`N`) et de ses modes (`M`). La réponse peut être un nombre choisi parmi quatre ou des coups frappés sur un tambour : le moteur ne fait pas la différence.

**Un affichage partagé quand c'est possible.** Les lettres, le son du début et l'imagier demandent tous de choisir une carte. Leurs règles diffèrent, mais ils utilisent la même vue, `VueCartes`.

**« Chiffre » ou « nombre » ?** Un chiffre est un signe, de 0 à 9. Un nombre dit une quantité ou une place, et s'écrit avec un ou plusieurs chiffres. « Le chemin des nombres » demande donc « Quel chiffre manque ? » quand tout s'écrit avec un seul signe, et « Quel nombre manque ? » dès que 10 peut apparaître.

**Des premiers sons faciles à entendre.** `donnees/premier-son.ts` calcule, à partir du mot, s'il commence par une consonne suivie d'une voyelle (« mouton », mais pas « crocodile »), et si deux mots partagent leur première syllabe (« chapeau » et « chat »). Un mot ajouté à la banque suit donc ces règles tout seul.

**Ajouter une façon de jouer sans perdre les anciens résultats.** « La boîte à 10 » a deux modes : la boîte bien rangée, et « Compléter une collection », un sac de billes en désordre. Les parties d'avant n'avaient pas de nom de mode. Le mode marqué `dOrigine` continue donc à s'enregistrer sans nom, et l'enfant garde son niveau et ses révisions.

**Des questions qui se suivent.** Dans « Lettre et son », l'enfant range six images dans les mêmes boîtes, d'abord à l'oreille, puis avec les lettres. À l'oreille, la méthode facultative `preparation` lui demande d'abord d'écouter chaque boîte jusqu'au bout : la première image reste bloquée en attendant. Chaque image reste une question, pour savoir quelle lettre est difficile. La méthode facultative `serieEnCours` du contrat prévient le moteur : il attend la fin de la série pour changer de niveau ou proposer une révision.

**Un niveau qui s'adapte.** En mode automatique, trois réussites de suite du premier coup font monter d'un niveau, et deux questions ratées de suite font redescendre. « Qui en a le plus ? » en demande cinq : avec deux choix, on réussit trop facilement par hasard.

**Une aide après plusieurs erreurs.** Après deux erreurs, ou une seule s'il ne resterait qu'une carte, le jeu dit un indice : une suite d'étapes, chacune avec une phrase et une cible (`moteur/indice.ts`). Le service `PartieEnCours` dit la phrase et expose la cible dans un signal, et la vue l'éclaire. Le moteur ne sait donc pas s'il s'agit d'un point de dé ou d'une image.

**Un album sans rien enregistrer de plus.** Chaque jeu donne un autocollant par jour, à la première partie finie, pour encourager à varier. Dans le menu, il reste collé sur la case du jeu jusqu'au lendemain. L'album se déduit des parties déjà enregistrées (`suivi/album.ts`) : il n'y a pas de deuxième compteur qui pourrait se décaler.

**Un planning qui peut guider.** Le planning est facultatif et ne bloque rien. Avec l'option « Seulement les jeux prévus », propre à chaque enfant, les autres jeux sont grisés jusqu'à ce que ceux du jour soient terminés, puis débloqués en récompense. La règle tient dans une fonction, `jeuxOuverts` (`suivi/planning.ts`).

**Des révisions espacées.** Une question ratée revient le lendemain, puis 3 et 7 jours plus tard tant qu'elle est réussie. C'est le moteur qui s'en charge : il tire des questions jusqu'à en trouver une sur la bonne notion, si bien qu'aucun jeu n'a de code à écrire pour cela.

**Un geste suivi, pas une image comparée.** Pour dessiner une lettre, l'enfant parcourt les points du modèle dans l'ordre (`donnees/traces.ts`). Le jeu vérifie ainsi le sens du tracé, et pas seulement la forme finale.

**Un hasard remplaçable.** Les fonctions reçoivent leur source de hasard en paramètre. Les tests peuvent ainsi en fournir une prévisible.

**Des signaux pour l'état.** Un signal est une valeur qu'Angular surveille : quand elle change, seuls les affichages qui la lisent sont mis à jour.

**Un service par partie.** `PartieEnCours` est fourni par l'écran de jeu, et non par toute l'application. Quitter l'écran détruit la partie et coupe la voix.

**Trois voix possibles.** Chaque phrase utilise la voix du parent enregistrée au micro, sinon le fichier `public/sons/<clé>.mp3`, sinon la synthèse vocale du navigateur. Les cris d'animaux font exception : ces sons sont fournis dans `public/cris/`, où `SOURCES.md` donne l'auteur et la licence de chacun. Le prénom d'un enfant aussi : son fichier n'est jamais cherché, car l'adresse demandée enverrait le prénom à l'hébergeur du site. Tant qu'un fichier manque, la console du navigateur affiche une erreur 404 : c'est attendu. Chaque jeu déclare ses `paroles` : l'espace parent en tire la liste des phrases à enregistrer, et un test vérifie qu'il n'en manque aucune.

**Des silences coupés.** Une phrase est souvent un assemblage de plusieurs enregistrements. Le silence au début et à la fin de chacun est donc retiré (`services/son.ts`), sinon la phrase serait hachée.

**Des points à travailler, sans jamais juger l'enfant.** `suivi/points.ts` dit où l'enfant en est en lecture et en mathématiques sur les 30 derniers jours : « à travailler » ou « à l'aise », selon des repères qui montent au fil de l'année scolaire (`suivi/seuils.ts`) : moins de 50 % et au moins 70 % de réussite du premier coup de septembre à décembre, 60 % et 75 % de janvier à mars, 70 % et 80 % ensuite. L'adulte peut modifier ces pourcentages pour tout l'appareil, et revenir à ceux de base. Une bulle le prévient deux semaines avant chaque changement, jusqu'à ce qu'il l'ait lue. Ils sont plus hauts quand il n'y a que deux réponses possibles (`deuxChoix`), car on réussit alors une fois sur deux par hasard. Il ne conclut rien avant 3 parties et 20 questions. Il ignore les erreurs faites au plus haut niveau quand l'enfant y est arrivé tout seul : elles montrent qu'il a avancé. `suivi/proposition.ts` en tire une semaine de jeux de sa classe, du lundi au vendredi, qui finit chaque jour par un jeu réussi. Rien n'est enregistré avant l'accord de l'adulte.

**Des bases à revoir.** Quand un jeu reste difficile après au moins trois parties sur deux jours, `suivi/bases.ts` propose un jeu d'une classe précédente qui entraîne ce qu'il demande de savoir. Les liens entre les jeux sont dans `donnees/bases.ts` : à compléter à chaque nouveau jeu, à partir de la moyenne section.

**Aider un enfant qui bloque.** `suivi/aides.ts` propose alors à l'adulte, dans l'ordre : l'activité avec de vrais objets, le jeu d'une classe précédente, et un réglage plus simple du même jeu (le mode marqué `simple`, ou le niveau en dessous si l'adulte avait imposé le sien). Quand les premiers essais d'un jeu sont à 30 % ou moins, il propose de revoir la pratique avec l'enfant.

**Les données et le RGPD.** L'onglet « Données » de l'espace parent dit à l'adulte ce que l'application garde, où et combien de temps, ce qu'une école doit faire avant de l'utiliser, et prépare un mot aux parents en PDF (`suivi/mot-parents.ts`). Ces textes décrivent le code : ils sont à relire dès qu'une donnée de plus est enregistrée ou envoyée. La voix de l'ordinateur est choisie d'abord parmi celles de l'appareil, car une voix en ligne reçoit les phrases à lire.

**Des couleurs pour l'adulte, jamais pour l'enfant.** L'espace parent et le PDF utilisent des couleurs douces, toujours avec un mot ou une image, pour repérer vite qui a besoin d'aide. Rien de tout cela n'apparaît sur les écrans de jeu.

**Des notes datées.** L'adulte peut écrire ses observations sur chaque enfant, les modifier et les supprimer (`suivi/note.ts`). Elles suivent l'export, l'import et l'effacement. Le PDF reprend celles de la période, dans l'ordre chronologique, sauf si l'adulte décoche la case. La version 4 de la base ajoute leur rangement sans toucher au reste : un test part d'une base de la version 3 et vérifie que tout est encore là.

**Une évolution qui tient compte du niveau.** Le PDF montre la réussite semaine par semaine, puis compare les premières et les dernières parties de chaque jeu (`suivi/evolution.ts`). Passer à un niveau plus difficile compte comme un progrès, même si la réussite baisse pour un temps.

**Des résultats gardés sur l'appareil.** Chaque question trouvée est enregistrée dans IndexedDB, la base de données du navigateur : une partie abandonnée compte donc aussi. Rien n'est envoyé sur Internet. En contrepartie, effacer les données du navigateur efface le suivi, et deux appareils ne partagent leurs résultats que par un fichier exporté.

**Un profil par enfant.** Chaque partie porte l'identifiant de l'enfant, comme une clé étrangère. Un index permet de lire seulement ses parties. La base est passée de la version 1 à la version 2 sans rien perdre : le premier profil créé reçoit les parties jouées avant l'arrivée des profils. Aucun prénom n'est écrit dans le code.

**Un nom de famille facultatif.** Il sert à distinguer deux enfants qui ont le même prénom. L'espace parent et le PDF l'affichent en entier. Les écrans des enfants n'ajoutent que l'initiale, et seulement si deux joueurs ont le même prénom (`nomAffiche`, dans `suivi/profil.ts`).

**L'écran ne remplace pas les mains.** L'onglet « Activités » de l'espace parent propose, pour chaque jeu, une activité avec de vrais objets, en commençant par ce qui reste difficile pour l'enfant. C'est le conseil d'un enseignant de grande section.

**Des jeux classés par classe.** Chaque jeu indique les classes où il est le plus utile (`classes`), et chaque profil peut avoir la sienne. Le menu montre d'abord les jeux de cette classe, et ceux des classes voisines restent accessibles dessous (la grande section garde aussi ceux de petite section) : un enfant de petite section ne voit pas les jeux de lecture du CP. Un enfant sans classe voit tous les jeux. Les deux listes sont rangées par classe : un jeu qui convient à plusieurs classes n'y apparaît qu'une fois, dans la plus petite (`parClasse`). En CP, les jeux déjà connus de la grande section commencent un niveau plus haut (`moteur/classe.ts`). Un niveau peut aussi être réservé à une classe : « Le chemin des nombres » s'arrête à 10 en grande section et va jusqu'à 20 en CP (`niveauxPour`).

**Des groupes facultatifs.** Une classe peut séparer ses enfants par année scolaire. La version 3 de la base ajoute les groupes, et chaque profil porte l'identifiant du sien. Une famille ne voit qu'un bouton de plus dans l'onglet « Enfants ».

**Des difficultés calculées, pas devinées.** Chaque jeu nomme ce que sa question fait travailler, comme « la lettre B ». Une notion est signalée si elle a été vue au moins 3 fois et trouvée du premier coup moins de 7 fois sur 10.

**Une barrière, pas une sécurité.** La multiplication arrête un jeune enfant, mais les données ne sont pas chiffrées.

**Un fichier exporté illisible sans son mot de passe.** `suivi/coffre.ts` transforme le mot de passe en clé (PBKDF2, 600 000 tours : chaque essai est lent pour qui voudrait le deviner), puis chiffre le contenu avec AES-GCM, qui détecte aussi la moindre modification. Tout est fourni par le navigateur (Web Crypto), l'équivalent de `javax.crypto` en Java. Personne ne peut retrouver un mot de passe oublié. Les voix enregistrées ont leur propre fichier.

**Un import qui ajoute, sans jamais effacer.** `suivi/sauvegarde.ts` prépare la liste de ce qu'il faut écrire, puis une seule transaction écrit tout, ou rien. Un enfant déjà présent garde sa fiche, et seules ses parties manquantes sont ajoutées : importer deux fois le même fichier ne change rien.

**Des groupes qui s'effacent à la date choisie.** Un site n'est pas réveillé quand il est fermé : le service `Echeances` compare donc les dates à chaque changement d'écran, au retour sur la tablette et toutes les heures sur le menu, jamais pendant une partie. Il prévient un mois avant dans l'espace parent, puis par un message une semaine avant et la veille. L'effacement suit la date de l'appareil.

**Un PDF chargé à la demande.** La bibliothèque jsPDF n'est téléchargée que lors du premier export. Ses modules facultatifs, inutiles ici, sont exclus dans `angular.json`.

**Tout sur un écran.** Les tailles du menu et des jeux utilisent une unité commune, `--u`, calculée d'après la hauteur de la fenêtre (`src/styles.css`). Sur un écran bas, tout rétrécit ensemble au lieu de déborder. Pendant une partie, chaque jeu annonce sa largeur et sa hauteur, et le navigateur l'agrandit pour remplir la place libre (`.scene` et `.a-l-echelle`). Le zoom du navigateur (`Ctrl` et `+`) ne fait donc rien sortir de l'écran. Écarter deux doigts, sur un pavé ou un écran tactile, n'agrandit pas la page (`services/pincement.ts` et `touch-action`). Dans l'espace parent, chaque rubrique a son onglet, et seul son contenu défile s'il est long.

**Un composant par rubrique.** `EspaceParent` ne garde que le cadre : à gauche l'enfant choisi et ses rubriques (résultats, planning, activités, notes), à droite ce qui est général (enfants, voix). Les titres, les boutons et les textes d'aide ont le même style partout, dans `onglet.css`. Les onglets partagent un petit service, `SuiviAffiche`, créé à l'ouverture de l'espace parent. Il retient l'enfant, la période et le jour choisis d'un onglet à l'autre.

**Une application installable.** Le fichier `public/manifest.webmanifest` donne le nom, l'icône et la fenêtre de l'application. Un _service worker_, fourni par Angular et réglé dans `ngsw-config.json`, garde tous ses fichiers sur l'appareil : elle s'ouvre donc sans Internet. Il est désactivé avec `npm start`, sinon il montrerait une ancienne version du code pendant le développement.

**Une mise à jour qui n'interrompt pas l'enfant.** Une nouvelle version se télécharge pendant que l'ancienne continue. Le service `AppliInstallee` attend le retour au menu pour l'afficher. Le code est remplacé, pas les données, qui sont dans IndexedDB.

**Une police embarquée.** Andika, conçue pour l'apprentissage de la lecture, est livrée avec l'application au lieu d'être chargée depuis Internet.

## Si tu viens de Java

| Ici                               | Équivalent en Java                             |
| --------------------------------- | ---------------------------------------------- |
| `interface Exercice<Q, R, N, M>`  | une interface générique                        |
| `COMBIEN`, `SYLLABES`, etc.       | des implémentations uniques de cette interface |
| `@Injectable()` et `inject(Voix)` | `@Service` et l'injection de Spring            |
| `Promise` et `await`              | `CompletableFuture`                            |
| Vitest                            | JUnit                                          |
| _service worker_                  | un cache local placé devant le serveur         |

## Personnaliser

Les prénoms se gèrent dans l'espace parent, onglet « Enfants ». Les mots de la famille (papa, maman…) sont dans `donnees/famille.ts`. Pour ajouter un mot illustré, il suffit d'une ligne dans `donnees/mots.ts`.

## Enregistrer sa voix

Dans l'espace parent, « Ta voix dans les jeux » permet d'enregistrer chaque phrase au micro. Ces enregistrements restent dans le navigateur (IndexedDB). On peut aussi déposer des fichiers MP3 dans `public/sons/` : il faut alors relancer `npm start` pour qu'ils soient pris en compte.

**Une copie de secours.** « Sauvegarder ma voix » met tous les enregistrements du micro dans un seul fichier, et « Remettre ma voix » les reprend, sur cet appareil ou sur un autre (`suivi/sauvegarde-voix.ts`). Une phrase déjà enregistrée ici est gardée, sauf si l'adulte coche la case pour la remplacer, et tout est écrit en une seule transaction. Ce fichier n'a pas de mot de passe : un oubli ferait perdre la seule copie. Il se garde donc hors du projet, et `.gitignore` l'exclut par précaution.

## Ajouter un jeu

1. Écrire ses règles dans `exercices/`, en remplissant le contrat `Exercice`.
2. Réutiliser `VueCartes`, ou écrire un affichage dans `vues/`, avec la classe `a-l-echelle` et ses dimensions `--largeur` et `--hauteur`, en appelant `injecterPartie()` pour lire la question et envoyer la réponse.
3. Ajouter une ligne dans `catalogue.ts`.
4. Ajouter une activité avec de vrais objets dans `donnees/activites.ts` : son but, le matériel, les étapes dans l'ordre et un conseil. Un test vérifie que chaque jeu a la sienne.

Le menu, les niveaux, les étoiles, le score, le « bravo » et le bilan fonctionnent alors sans autre changement.

## Le jeu du château

**Masqué au départ.** L'adulte l'active pour chaque enfant, dans l'onglet « Planning » de l'espace parent (`chateau` dans le profil). Sinon il n'apparaît pas au menu et son adresse ramène au menu (`gardeChateau`). Le masquer n'efface pas l'histoire commencée.

Une aventure en pixels qui vérifie les bases de grande section en neuf épreuves. Tout est dans `chateau/`, à part du catalogue. Le reste de l'application n'y touche qu'à quelques endroits : la route, `CaseChateau` dans le menu, `ResultatsChateau` et le rapport PDF, les phrases à enregistrer, et la sauvegarde (`Suivi.lireChateau`, export et import).

- L'ordre des épreuves est dans `histoire.ts`, et l'écran de chacune dans `epreuves.ts`.
- `serie.ts` fait jouer quelques questions d'un jeu existant dans une scène : pour une nouvelle épreuve, il suffit souvent d'un exercice et d'une `scene-*.ts`.
- Un enfant qui répond au hasard fait un détour (`detour` dans les options de `Serie`) : le cachot (`cachot.ts`) ou les gardes (`epreuve-gardes.ts`). Il retrouve ensuite une autre question, et l'aide arrive dès l'erreur suivante.
- Les personnages sont écrits en texte, un caractère par pixel, dans `personnage.ts` et `compagnons.ts`.

## La suite

- Ajouter les tests de bout en bout avec Playwright.
