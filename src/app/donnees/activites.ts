/** Une étape d'une activité. L'ordre compte : la première prépare la suivante. */
export interface Etape {
  titre: string;
  texte: string;
}

/** De quoi apprendre loin de l'écran, avec des objets de la maison ou de la classe. */
export interface Activite {
  /** Ce que l'enfant comprend en manipulant. */
  but: string;
  materiel: string;
  etapes: readonly Etape[];
  /** Ce que l'adulte doit savoir pour bien accompagner. */
  conseil: string;
}

/** Une activité par jeu, rangée sous l'identifiant du jeu. */
export const ACTIVITES: Record<string, Activite> = {
  couleurs: {
    but: "Comprendre qu'une couleur se retrouve sur des objets très différents : une tomate, une voiture et un pull peuvent être rouges tous les trois.",
    materiel: 'Des bouchons ou des jouets de plusieurs couleurs, et une assiette par couleur.',
    etapes: [
      {
        titre: 'Trier deux couleurs',
        texte:
          "Commencer avec deux couleurs bien différentes, comme le rouge et le bleu. L'enfant prend un objet, le pose dans la bonne assiette, et l'adulte dit la couleur : « Oui, il est rouge. »",
      },
      {
        titre: 'Ajouter des couleurs',
        texte:
          "Ajouter une assiette à la fois. L'enfant dit maintenant la couleur lui-même en posant l'objet.",
      },
      {
        titre: 'Partir à la chasse',
        texte: '« Trouve quelque chose de rouge dans la pièce. » Puis échanger les rôles.',
      },
    ],
    conseil:
      "Un enfant sait trier les couleurs bien avant de savoir les nommer. S'il se trompe de mot, redire simplement la bonne couleur, sans le reprendre.",
  },
  'mon-prenom': {
    but: "Reconnaître son prénom écrit. C'est souvent le premier mot qu'un enfant sait « lire », parce qu'il parle de lui.",
    materiel:
      'Des étiquettes de la même taille et de la même couleur, avec les prénoms de la famille ou des amis écrits en majuscules.',
    etapes: [
      {
        titre: 'Découvrir son étiquette',
        texte:
          "Montrer à l'enfant son prénom, le lire en le suivant du doigt, et regarder ensemble la première lettre.",
      },
      {
        titre: "La retrouver parmi d'autres",
        texte:
          "Poser deux étiquettes, puis trois, puis cinq. L'enfant cherche la sienne et montre ce qui l'a aidé : la première lettre, ou la longueur du mot.",
      },
      {
        titre: "S'en servir pour de vrai",
        texte:
          'Chaque jour, il place son étiquette à table, au portemanteau ou sur son dessin. Il peut ensuite distribuer celles des autres.',
      },
    ],
    conseil:
      "Pas de photo ni de dessin sur l'étiquette : l'enfant reconnaîtrait l'image, et non son prénom.",
  },
  pareil: {
    but: "Observer, comparer, et dire avec des mots ce qui est pareil et ce qui ne l'est pas.",
    materiel: 'Des paires de chaussettes, mélangées dans un panier.',
    etapes: [
      {
        titre: 'Retrouver les paires',
        texte:
          "Commencer avec trois paires très différentes. L'enfant pose les deux chaussettes l'une à côté de l'autre pour vérifier qu'elles vont ensemble.",
      },
      {
        titre: 'Expliquer',
        texte:
          'Lui demander pourquoi elles sont pareilles : la couleur, la taille, le dessin, la matière.',
      },
      {
        titre: 'Chercher la petite différence',
        texte:
          "Glisser deux chaussettes qui se ressemblent beaucoup : « Qu'est-ce qui n'est pas pareil ? »",
      },
    ],
    conseil:
      "Laisser l'enfant toucher et retourner les objets aussi longtemps qu'il en a besoin : c'est en les comparant dans ses mains qu'il voit les différences.",
  },
  cris: {
    but: "Apprendre à écouter avec attention. Pour entendre plus tard les sons dans les mots, l'oreille s'entraîne d'abord avec les bruits de tous les jours.",
    materiel: 'Des animaux en plastique ou en peluche, et des objets qui font du bruit.',
    etapes: [
      {
        titre: 'Faire connaissance',
        texte: 'Prendre chaque animal en main, dire son nom, et imiter son cri ensemble.',
      },
      {
        titre: "Attraper l'animal qui crie",
        texte:
          "Poser trois animaux devant l'enfant. L'adulte imite un cri, l'enfant attrape le bon. Puis c'est à l'enfant de faire le cri.",
      },
      {
        titre: 'Écouter les yeux fermés',
        texte:
          "Montrer d'abord les objets et leur bruit : des clés, du papier froissé, une cuillère dans un verre. L'enfant ferme ensuite les yeux et devine lequel on entend.",
      },
    ],
    conseil:
      "Laisser un petit silence avant chaque bruit : l'enfant apprend aussi à se préparer à écouter.",
  },
  memory: {
    but: "Se souvenir de l'endroit où se trouve une carte, attendre son tour, et reconnaître un chiffre d'une carte à l'autre.",
    materiel:
      "Un jeu de 52 cartes, dont on garde les As, 2, 3, 4 et 5 rouges. L'As compte pour 1. Chaque carte a sa jumelle, comme le 3 de cœur et le 3 de carreau. Pour la première étape, trois gobelets et trois petits objets.",
    etapes: [
      {
        titre: 'Les objets cachés',
        texte:
          "Pour commencer plus simplement, cacher trois objets sous trois gobelets, devant l'enfant. Lui demander où est la voiture, par exemple : il soulève pour vérifier.",
      },
      {
        titre: 'Regarder les cartes',
        texte:
          "Choisir trois paires et les poser face visible. L'enfant touche les cartes, compte les cœurs ou les carreaux, dit le chiffre, et retrouve les paires.",
      },
      {
        titre: 'Jouer face cachée',
        texte:
          'Mélanger, puis poser les cartes face cachée, bien alignées. Les paires ne sont pas côte à côte. Chacun retourne deux cartes en disant leur chiffre : si elles vont ensemble, il les garde, sinon il les recache au même endroit.',
      },
      {
        titre: 'Ajouter une paire',
        texte:
          "Quand trois paires deviennent faciles, en ajouter une, puis une autre, jusqu'à cinq.",
      },
    ],
    conseil:
      "Laisser les cartes retournées quelques secondes, et ne jamais les déplacer : c'est leur place que l'enfant apprend à retenir.",
  },
  lettres: {
    but: "Comprendre comment une lettre est faite. En la fabriquant lui-même, l'enfant sent où elle est droite, où elle tourne, et combien de morceaux il faut.",
    materiel:
      'De la pâte à modeler, de la pâte à papier ou un autre matériel de modelage, puis des lettres aimantées et un support en métal.',
    etapes: [
      {
        titre: 'La pâte à modeler',
        texte:
          "Rouler des boudins de pâte et fabriquer la lettre à côté d'un modèle, ou directement dessus. Suivre ensuite sa forme du doigt et dire son nom. Commencer par les lettres de son prénom.",
      },
      {
        titre: 'Les lettres aimantées',
        texte:
          "L'enfant retrouve les lettres qu'il a déjà fabriquées, les prend en main et les place dans le bon sens. Il compose son prénom avec un modèle, puis des mots affectifs : papa, maman, famille, le prénom d'un frère, d'une sœur ou d'un ami.",
      },
    ],
    conseil:
      "Il est important de faire la première étape avant la deuxième : l'enfant doit faire lui-même la lettre pour la comprendre. Une lettre aimantée est déjà faite, il ne peut que la reconnaître.",
  },
  tracer: {
    but: "Apprendre le geste : où commence la lettre, dans quel sens va la main, et où elle s'arrête.",
    materiel:
      'Un grand modèle de la lettre sur une feuille, des gommettes vertes et rouges, un feutre pour les flèches, et un plateau avec une fine couche de semoule ou de sable.',
    etapes: [
      {
        titre: 'Préparer le modèle avec ses repères',
        texte:
          'Le début : une gommette verte, ou un point. La fin : une gommette rouge, ou une croix. Entre les deux, tracer le trajet et ajouter des flèches pour montrer le sens. Si la lettre a plusieurs traits, numéroter chaque départ.',
      },
      {
        titre: 'Suivre avec le doigt',
        texte:
          "L'adulte montre lentement, en disant le geste : « Je pars du vert, je descends, je m'arrête au rouge. » L'enfant repasse ensuite plusieurs fois avec son doigt sur le modèle.",
      },
      {
        titre: 'Tracer dans la semoule',
        texte:
          "Garder le modèle sous les yeux. L'enfant trace la lettre avec le doigt dans la semoule. Pour recommencer, il suffit de secouer le plateau : rien n'est jamais raté.",
      },
      {
        titre: 'Passer au crayon',
        texte:
          "Tracer en grand, d'abord sur le modèle fléché, puis juste en dessous. Enlever les repères un par un : les flèches, puis la fin, et le début en dernier.",
      },
    ],
    conseil:
      "Regarder le geste plutôt que le résultat. Une lettre un peu tordue, tracée dans le bon sens, vaut mieux qu'une belle lettre commencée par la fin.",
  },
  syllabes: {
    but: "Entendre qu'un mot se découpe en morceaux. L'enfant les sent dans ses mains avant de savoir les compter dans sa tête.",
    materiel: 'Ses mains, puis quelques jetons ou bouchons.',
    etapes: [
      {
        titre: 'Taper les prénoms',
        texte:
          "Dire son prénom en tapant une fois dans ses mains à chaque syllabe, puis ceux de la famille. L'adulte le fait d'abord, l'enfant le fait avec lui, puis tout seul.",
      },
      {
        titre: 'Taper les mots de la pièce',
        texte:
          "« La-pin », clap, clap. L'enfant choisit un objet, dit son nom et le tape. On peut aussi sauter ou faire un pas à chaque syllabe.",
      },
      {
        titre: 'Poser un jeton par syllabe',
        texte:
          "Redire le mot en posant un jeton à chaque morceau, puis compter les jetons. L'enfant voit ainsi que « chocolat » est plus long que « chat ».",
      },
    ],
    conseil:
      "Choisir des mots clairs à l'oral, comme lapin, mouton ou chocolat. Garder pour plus tard les mots qui finissent par un e, comme pomme : on ne les découpe pas partout pareil.",
  },
  'son-debut': {
    but: "Entendre le premier son d'un mot, sans s'occuper de son écriture.",
    materiel:
      'Des images imprimées ou prises dans un magazine, puis découpées. Des paires comme mouton et maison, bateau et bouche, lapin et loup, chat et chien.',
    etapes: [
      {
        titre: "Lire l'image avec l'enfant",
        texte:
          "Avant de parler des sons, prendre chaque image et demander : « Qu'est-ce que tu vois ? » Se mettre d'accord sur le mot. Il faut être sûr qu'il ne confond pas un chat avec un chien : s'il pense à un autre mot, il cherchera un autre son.",
      },
      {
        titre: 'Écouter le début',
        texte:
          "Dire le mot en faisant durer le début : « mmmmouton ». L'enfant le répète et sent ce que fait sa bouche.",
      },
      {
        titre: 'Chercher celui qui commence pareil',
        texte:
          "Poser deux ou trois images. En prendre une, et chercher celle qui commence par le même son. L'enfant redit toujours les deux mots pour vérifier.",
      },
      {
        titre: 'Coller les paires',
        texte:
          "Coller ensemble les images qui commencent pareil. L'enfant peut aider à découper et ajouter ses propres trouvailles.",
      },
    ],
    conseil:
      "Choisir des sons simples : une consonne suivie d'une voyelle, comme dans mouton. Éviter les mots comme crocodile, où deux consonnes se suivent, et les paires comme chapeau et chat, qui partagent toute leur première syllabe.",
  },
  'lettre-son': {
    but: "Faire le lien entre un son que l'on entend et la lettre qui l'écrit.",
    materiel:
      'Trois boîtes, des objets ou des images découpées, et trois étiquettes avec une lettre, comme M, S et L.',
    etapes: [
      {
        titre: 'Nommer les objets',
        texte:
          "Prendre chaque objet en main et se mettre d'accord sur son nom, pour que l'enfant écoute le bon mot.",
      },
      {
        titre: "Ranger à l'oreille",
        texte:
          "Les boîtes n'ont pas encore de lettre. Faire d'abord écouter le son de chaque boîte, pour que l'enfant ne range pas au hasard. Dire ensuite un son, « ssss », et chercher tous les objets qui commencent par ce son : savon, sac, souris. Ils vont dans la même boîte.",
      },
      {
        titre: 'Découvrir la lettre',
        texte:
          "Une fois la boîte remplie, y coller l'étiquette : « Ce son, on l'écrit avec cette lettre. » L'enfant la suit du doigt en disant le son.",
      },
      {
        titre: 'Ranger avec les lettres',
        texte:
          "Tout vider, garder les étiquettes, et recommencer : l'enfant regarde la lettre et choisit la bonne boîte.",
      },
    ],
    conseil:
      "Le jeu reprend ces étapes avec des images : « Ranger à l'oreille », la lettre qui apparaît quand la boîte est remplie, puis « Ranger avec les lettres ». Dire le son, et non le nom de la lettre : « ffff » pour fourchette, et pas « effe ». C'est ce son qui servira à lire.",
  },
  'lire-syllabes': {
    but: 'Comprendre que deux sons collés ensemble en font un nouveau : « mmm » et « a » font « ma ».',
    materiel:
      'Des lettres sur des cartons ou des bouchons : les voyelles a, i, o, u, et quelques consonnes qui durent, comme m, s, l et f.',
    etapes: [
      {
        titre: 'Dire chaque son',
        texte:
          "Prendre une lettre à la fois et dire son son. Ne garder que celles que l'enfant connaît bien.",
      },
      {
        titre: 'Faire glisser',
        texte:
          "Faire glisser la consonne vers la voyelle en faisant durer son son, sans s'arrêter : « mmmma ! » La voix se colle en même temps que les cartons se touchent.",
      },
      {
        titre: 'Changer une seule lettre',
        texte:
          'Garder la consonne et changer la voyelle : ma, mi, mo, mu. Ensuite, garder la voyelle et changer la consonne : ma, sa, la.',
      },
      {
        titre: 'Fabriquer des mots',
        texte:
          "Mettre deux syllabes côte à côte : « mo » et « to », cela fait « moto ». L'enfant lit un vrai mot.",
      },
    ],
    conseil:
      "Commencer par des consonnes que l'on peut faire durer. Les sons p, t et d sont plus difficiles à coller, car ils s'arrêtent tout de suite.",
  },
  'lire-mot': {
    but: "Lire un mot en entier et montrer qu'on l'a compris, parce que lire sert à comprendre.",
    materiel:
      "Des étiquettes avec des mots simples, qui se lisent comme ils s'écrivent : moto, vélo, tapis, sac, lavabo.",
    etapes: [
      {
        titre: 'Lire en suivant du doigt',
        texte:
          "L'enfant lit une étiquette syllabe par syllabe en la suivant du doigt, puis redit le mot d'un seul coup.",
      },
      {
        titre: 'Poser sur le bon objet',
        texte:
          "Il va poser l'étiquette sur l'objet. S'il hésite, il relit l'étiquette et compare avec ce qu'il voit.",
      },
      {
        titre: 'Suivre un message',
        texte:
          "Cacher un petit mot dans la maison : « sac ». L'enfant le lit et va y chercher l'étiquette suivante, comme dans une chasse au trésor.",
      },
    ],
    conseil:
      "Lui laisser du temps, sans lire à sa place. Entourer ou griser les lettres qu'on n'entend pas, comme le s de tapis.",
  },
  prenom: {
    but: 'Savoir quelles lettres composent son prénom, et surtout dans quel ordre elles se rangent.',
    materiel:
      "Les lettres du prénom de l'enfant, chacune sur un carton, et un modèle du prénom entier, de la même taille.",
    etapes: [
      {
        titre: 'Placer le modèle au bon endroit',
        texte:
          "Le modèle reste toujours visible, au-dessus de l'endroit où l'enfant travaille. Le décaler à gauche pour un droitier, et à droite pour un gaucher : ainsi, sa main ne le cache pas.",
      },
      {
        titre: 'Poser les lettres une par une',
        texte:
          "Mélanger les cartons. L'enfant regarde la première lettre du modèle, la cherche, puis la pose juste en dessous. Il avance de gauche à droite, en disant le nom de chaque lettre.",
      },
      {
        titre: 'Vérifier',
        texte:
          "Il suit du doigt le modèle, puis son prénom, lettre par lettre. S'il y a une différence, il la trouve et la corrige lui-même.",
      },
      {
        titre: 'Le garder',
        texte:
          'Coller le prénom terminé sur une feuille ou sur la porte de la chambre. Il servira de modèle la prochaine fois.',
      },
    ],
    conseil:
      "Si le prénom est long, commencer par les trois ou quatre premières lettres et poser les autres pour lui, dans l'ordre.",
  },
  imagier: {
    but: "Apprendre des mots, et comprendre qu'ils se rangent en familles : une pomme et une banane sont des fruits.",
    materiel: 'Un panier, avec des jouets, des fruits et des vêtements.',
    etapes: [
      {
        titre: 'Nommer',
        texte:
          "Sortir les objets un par un. L'enfant les touche, dit leur nom et à quoi ils servent. L'adulte ajoute un mot nouveau : la peau, la manche, le noyau.",
      },
      {
        titre: 'Ranger par famille',
        texte:
          "Faire un tas de fruits, un tas de vêtements et un tas de jouets. L'enfant explique pourquoi chaque objet va dans son tas.",
      },
      {
        titre: "Trouver l'intrus",
        texte:
          "Glisser une chaussette au milieu des fruits. L'enfant la cherche et dit pourquoi elle n'a rien à faire là.",
      },
    ],
    conseil:
      "Il peut proposer un autre rangement, comme tout ce qui est rouge. S'il l'explique, c'est aussi une bonne réponse.",
  },
  formes: {
    but: 'Sentir ce qui fait une forme : des bords droits ou ronds, des coins ou pas de coin.',
    materiel:
      'Des objets de la maison : une assiette, un livre, une serviette pliée en carré puis en triangle, un dessous de verre. Un sac en tissu.',
    etapes: [
      {
        titre: 'Suivre le bord du doigt',
        texte:
          "L'enfant fait le tour de chaque objet avec son doigt et dit ce qu'il sent : « Ça tourne », « Ça pique, il y a un coin. »",
      },
      {
        titre: 'Compter les coins et ranger',
        texte:
          'Compter les coins ensemble, puis mettre les formes pareilles au même endroit : les ronds, les carrés, les triangles, les rectangles.',
      },
      {
        titre: 'Reconnaître sans voir',
        texte:
          "Glisser un petit objet dans le sac. L'enfant met la main dedans, le touche, et devine sa forme avant de le sortir.",
      },
    ],
    conseil:
      "Tourner les objets : un carré posé sur un coin reste un carré. L'enfant le comprend en le faisant tourner lui-même.",
  },
  'petits-nombres': {
    but: "Comprendre qu'un nombre dit combien il y a d'objets, puis qu'un chiffre est le signe qui l'écrit.",
    materiel:
      'Cinq assiettes, une quinzaine de bouchons, et les chiffres de 1 à 5 sur des cartons.',
    etapes: [
      {
        titre: 'Remplir les assiettes',
        texte:
          "Mettre un bouchon dans la première assiette, deux dans la suivante, et continuer jusqu'à cinq. À chaque assiette, on ajoute un bouchon : « Deux, et encore un, ça fait trois. »",
      },
      {
        titre: 'Donner la bonne quantité',
        texte:
          "« Donne-moi trois bouchons. » L'enfant les prend un par un, puis montre trois avec ses doigts. Essayer avec d'autres objets : trois cuillères, trois chaussettes, c'est toujours trois.",
      },
      {
        titre: 'Poser le chiffre',
        texte:
          "Quand la quantité est bien comprise, montrer les cartons : « Ce signe, c'est le chiffre 3, il veut dire trois. » L'enfant pose chaque chiffre devant la bonne assiette.",
      },
    ],
    conseil:
      "Réciter « un, deux, trois » n'est pas encore compter. L'enfant sait vraiment quand il donne trois objets et s'arrête.",
  },
  traits: {
    but: 'Comparer deux longueurs, et découvrir la règle importante : il faut partir du même endroit.',
    materiel:
      'Des ficelles, des pailles ou des crayons de longueurs différentes, et une règle posée comme un mur.',
    etapes: [
      {
        titre: 'Comparer deux longueurs',
        texte:
          "Mettre un bout des deux ficelles au même endroit, contre la règle, et bien les tendre. L'enfant voit laquelle dépasse.",
      },
      {
        titre: 'Se laisser tromper',
        texte:
          "Décaler une ficelle : laquelle semble la plus longue ? L'enfant donne son avis, puis la remet contre la règle pour vérifier.",
      },
      {
        titre: 'Ranger',
        texte:
          'En ranger trois, puis quatre, puis cinq, de la plus courte à la plus longue, comme un escalier.',
      },
    ],
    conseil:
      "Utiliser les mots plus long, plus court, et aussi long que. L'enfant les reprendra peu à peu.",
  },
  tailles: {
    but: "Comparer des tailles, et comprendre qu'un objet est petit ou grand par rapport à un autre.",
    materiel:
      'Trois bols, trois cuillères ou trois boîtes de tailles différentes, et trois peluches.',
    etapes: [
      {
        titre: 'Le plus petit et le plus grand',
        texte:
          "Commencer avec deux bols seulement. L'enfant les prend, essaie de mettre l'un dans l'autre, et dit lequel est le plus grand.",
      },
      {
        titre: "Raconter Boucle d'or",
        texte:
          'Avec trois bols, donner le petit au petit ours, le moyen à la maman et le grand au papa. Recommencer avec les cuillères.',
      },
      {
        titre: 'Empiler',
        texte:
          "Empiler les boîtes de la plus grande à la plus petite. Si la tour tombe, l'enfant cherche lui-même ce qui ne va pas.",
      },
    ],
    conseil:
      "Moyen est le mot le plus difficile. Montrer qu'il change : le bol moyen devient le plus grand dès qu'on enlève le grand.",
  },
  chat: {
    but: 'Comprendre et utiliser les mots qui disent où sont les choses : sur, sous, dans, devant, derrière, à côté.',
    materiel: 'Une peluche et une boîte en carton.',
    etapes: [
      {
        titre: 'Avec son corps',
        texte:
          "L'enfant va lui-même sous la table, derrière la porte, à côté de la chaise. On dit le mot pendant qu'il y est.",
      },
      {
        titre: 'Placer la peluche',
        texte:
          '« Mets le chat dans la boîte », « sous la boîte ». Commencer par deux mots très différents, puis en ajouter.',
      },
      {
        titre: 'Dire où elle est',
        texte:
          "Cacher la peluche : l'enfant la trouve et dit où elle était. Ensuite, c'est lui qui donne les consignes et l'adulte qui obéit.",
      },
    ],
    conseil:
      "Devant et derrière sont plus difficiles, car ils dépendent de l'endroit où l'on se trouve. Se placer à côté de l'enfant, et non en face de lui.",
  },
  combien: {
    but: "Reconnaître une petite quantité d'un seul coup d'œil, et savoir qu'elle ne change pas si on déplace les objets.",
    materiel: 'Un gros dé, des cubes ou des bouchons, puis un jeu de plateau.',
    etapes: [
      {
        titre: 'Toucher et compter',
        texte:
          "L'enfant lance le dé et pose un cube sur chaque point, ou à côté, en comptant. Un point, un cube : rien n'est oublié, rien n'est compté deux fois.",
      },
      {
        titre: "D'un coup d'œil",
        texte:
          'Relancer le dé et dire tout de suite combien il y a de points, sans compter. Vérifier ensuite avec les cubes.',
      },
      {
        titre: 'Jouer avec un plateau',
        texte:
          "Le jeu de l'oie et les petits chevaux sont parfaits : l'enfant avance d'autant de cases que de points, en touchant chaque case.",
      },
    ],
    conseil:
      "Déplacer les cubes et demander s'il y en a toujours autant. S'il recompte, c'est normal : il est en train de le découvrir.",
  },
  boite10: {
    but: 'Voir et sentir ce qui manque pour arriver à dix. Cela servira ensuite pour tous les calculs.',
    materiel:
      'Une boîte de dix œufs vide et dix bouchons. Ensuite, un petit sac et une quinzaine de billes, ou de gros jetons pour les plus petits.',
    etapes: [
      {
        titre: 'Remplir la boîte',
        texte:
          'Poser un bouchon par case en comptant. Quand la boîte est pleine, il y en a dix, toujours dix.',
      },
      {
        titre: 'Combien en manque-t-il ?',
        texte:
          "Vider la boîte, puis remplir sept cases. L'enfant touche les cases vides et les compte : il en manque trois.",
      },
      {
        titre: 'Deviner, puis vérifier',
        texte:
          "Il dit d'abord combien il en manque, puis ajoute les bouchons un par un pour voir s'il avait raison. L'adulte peut dire : « Sept, et encore trois, ça fait dix. »",
      },
      {
        titre: 'Compléter une collection',
        texte:
          "Compter six billes avec l'enfant et les mettre dans le sac. « Il en faut dix. Ajoute celles qui manquent. » Il en prend autant qu'il veut dans la réserve, puis dit quand il a fini. Vider alors le sac et compter ensemble : s'il y en a trop ou pas assez, il corrige lui-même.",
      },
    ],
    conseil:
      "Pour commencer plus simplement, couper la boîte et jouer avec cinq cases, ou demander cinq billes. Le sac vient après la boîte : sans cases vides à regarder, l'enfant doit garder le nombre en tête. Laisser toujours plus de billes qu'il n'en faut, pour qu'il décide lui-même de s'arrêter.",
  },
  marchand: {
    but: "Prendre exactement la quantité demandée. C'est difficile, car il faut compter tout en se souvenant du moment où s'arrêter.",
    materiel:
      'Des fruits ou des objets en grande quantité, un panier et une liste de courses dessinée.',
    etapes: [
      {
        titre: 'Servir le client',
        texte:
          "« Je voudrais quatre pommes. » L'enfant les pose une par une dans le panier en comptant, et s'arrête à quatre. Il y a toujours plus de pommes que nécessaire.",
      },
      {
        titre: 'Vérifier ensemble',
        texte:
          "Le client recompte à voix haute. S'il y a une erreur : « J'en voulais quatre, tu m'en as donné cinq. Que peut-on faire ? »",
      },
      {
        titre: 'Suivre une liste',
        texte:
          "Dessiner deux pommes et trois carottes sur une liste. L'enfant fait ses courses tout seul, puis échange les rôles.",
      },
    ],
    conseil:
      "Demander de petites quantités au début. Placer le panier un peu loin oblige à garder le nombre en tête : c'est un bon défi pour plus tard.",
  },
  plus: {
    but: 'Comparer deux quantités sans avoir besoin de compter, en associant les objets un à un.',
    materiel:
      'Des jetons de deux couleurs différentes, par exemple bleus et rouges, tous de la même taille.',
    etapes: [
      {
        titre: 'Qui en a le plus ?',
        texte:
          "Donner cinq jetons bleus à l'un et sept jetons rouges à l'autre, en tas. L'enfant regarde et dit, à son avis, qui en a le plus.",
      },
      {
        titre: 'Associer les couleurs',
        texte:
          "Il met un jeton bleu avec un jeton rouge, puis encore un bleu avec un rouge, jusqu'à ce qu'on ne puisse plus faire de paire.",
      },
      {
        titre: 'Regarder ce qui reste',
        texte:
          "À la fin, l'enfant voit les jetons qui restent tout seuls. Il reste des rouges : c'est donc le rouge qui en a le plus. S'il ne reste rien, il y en a autant.",
      },
      {
        titre: 'Qui en a le moins ?',
        texte:
          "Refaire exactement la même chose, avec la même démarche. La couleur qui n'a plus de jeton pour faire une paire est celle qui en a le moins.",
      },
    ],
    conseil:
      "Laisser l'enfant tirer la conclusion lui-même. Étaler ensuite un des tas : il prend plus de place, mais il n'y en a pas plus. L'enfant peut refaire les paires pour s'en assurer.",
  },
  collier: {
    but: "Trouver la règle d'une suite, la continuer, puis en inventer une.",
    materiel:
      "Deux sortes d'éléments suffisent : des grosses pâtes à enfiler sur une ficelle, la moitié coloriées au feutre, ou des briques de deux couleurs à aligner.",
    etapes: [
      {
        titre: 'Copier',
        texte:
          "Montrer une suite, « rouge, bleu, rouge, bleu ». L'enfant fait la même juste en dessous.",
      },
      {
        titre: 'Continuer',
        texte:
          "Dire la suite à voix haute, en touchant chaque élément : la voix aide à entendre ce qui revient. L'enfant enfile les suivants.",
      },
      {
        titre: 'Inventer',
        texte:
          "Il crée sa propre suite, et c'est à l'adulte de la continuer. Essayer ensuite « rouge, rouge, bleu ». Pour finir, il peut colorier la même suite sur des perles dessinées.",
      },
    ],
    conseil:
      "Montrer au moins deux fois le motif en entier avant de demander la suite. Avec une seule fois, l'enfant ne peut pas deviner la règle.",
  },
  chemin: {
    but: "Comprendre que les nombres se suivent toujours dans le même ordre, et que chacun vaut un de plus que celui d'avant.",
    materiel:
      'Des ronds en papier numérotés pour la chenille et une tête dessinée. Plus tard, une craie, ou des feuilles à poser au sol.',
    etapes: [
      {
        titre: 'La chenille',
        texte:
          "Chaque rond du corps porte un chiffre, de 1 à 5. L'enfant place la tête, puis range les ronds dans l'ordre en les disant. Cacher ensuite un rond : quel chiffre manque ? Quand c'est facile, allonger la chenille jusqu'à 10.",
      },
      {
        titre: 'La marelle',
        texte:
          "Une fois la chenille bien connue, dessiner la marelle au sol. L'enfant saute de case en case en disant chaque nombre. Il essaie ensuite de s'arrêter sur la case demandée, puis de revenir à reculons.",
      },
    ],
    conseil:
      "Ne pas commencer par la marelle : sauter, garder son équilibre et compter en même temps, cela fait trop de choses à la fois. Avec la chenille, il ne pense qu'à l'ordre. Un chiffre est un signe, de 0 à 9. Le nombre 10 s'écrit avec deux chiffres, un 1 et un 0.",
  },
  calculs: {
    but: "Donner du sens au plus et au moins : ajouter, c'est réunir, et soustraire, c'est enlever ou chercher ce qui manque.",
    materiel: 'Une dizaine de jetons et un gobelet.',
    etapes: [
      {
        titre: 'Réunir',
        texte:
          "Mettre trois jetons d'un côté et deux de l'autre, puis les rapprocher. L'enfant compte le tout, et dit : « Trois plus deux, ça fait cinq. »",
      },
      {
        titre: 'Enlever',
        texte: "Partir de cinq jetons et en retirer deux. L'enfant compte ceux qui restent.",
      },
      {
        titre: 'Chercher ce qui est caché',
        texte:
          "Compter les jetons ensemble, puis en cacher quelques-uns sous le gobelet. L'enfant regarde ceux qui restent, dit combien sont cachés, puis soulève pour vérifier.",
      },
      {
        titre: 'Écrire le calcul',
        texte:
          "Seulement quand le geste est compris, écrire ce qu'on vient de faire : 3 + 2 = 5. L'enfant refait le calcul avec ses jetons.",
      },
    ],
    conseil:
      "Compter sur ses doigts est une vraie étape, pas une mauvaise habitude. L'enfant s'en passera quand il sera prêt.",
  },
  dizaines: {
    but: "Comprendre qu'un paquet de dix compte pour une dizaine, et que la place d'un chiffre change sa valeur.",
    materiel:
      'Une trentaine de pailles ou de bâtonnets, des élastiques, et des chiffres sur des cartons.',
    etapes: [
      {
        titre: 'Faire des paquets de dix',
        texte:
          "Compter dix pailles et les attacher avec un élastique. Recommencer tant qu'on le peut. Celles qui restent sont les unités.",
      },
      {
        titre: 'Compter les paquets',
        texte:
          "« Dix, vingt, et quatre toutes seules : vingt-quatre. » L'enfant défait un paquet s'il en doute : il y a bien dix pailles dedans.",
      },
      {
        titre: 'Écrire le nombre',
        texte:
          "Poser le chiffre 2 sous les paquets et le chiffre 4 sous les pailles seules : le nombre 24 s'écrit avec deux chiffres. Échanger les cartons, et fabriquer 42 pour voir la différence.",
      },
    ],
    conseil:
      "Laisser l'enfant faire les paquets lui-même : c'est en serrant l'élastique qu'il comprend que dix pailles deviennent une dizaine.",
  },
};
