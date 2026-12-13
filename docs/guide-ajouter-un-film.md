# Ajouter un film sur NGOMA

Guide pour l'équipe contenu. Durée : environ 10 minutes par film, une fois les fichiers prêts.

## Avant de commencer

Rassemblez :

| Élément | Format | Obligatoire pour publier |
|---|---|---|
| Titre, année, durée, genres, pays | — | Titre, au moins un genre et un pays |
| Synopsis | Quelques phrases | Oui |
| Affiche | Image **verticale** (format 2:3, ex. 800 × 1200), JPEG, PNG ou WebP, 5 Mo max | Oui |
| Bandeau | Image **horizontale** (format 16:9, ex. 1920 × 1080), JPEG, PNG ou WebP, 5 Mo max | Oui |
| Vidéo | Fichier **MP4** (4 Go maximum), ou lien `.m3u8` / `.mp4` fourni par l'équipe technique | Au moins une qualité |
| Distribution, sous-titres, bande-annonce | — | Non |

Deux façons d'ajouter une vidéo :

- **Envoyer le fichier MP4** directement depuis le back-office (le plus simple). Un même fichier peut servir pour
  plusieurs qualités ; idéalement, une version par qualité (240p légère pour la 3G, 480p, 1080p).
- **Coller un lien** fourni par l'équipe technique : manifeste HLS `.m3u8` (recommandé : une seule vidéo contient toutes
  les résolutions et s'adapte à la connexion), ou adresse d'un fichier `.mp4`.

## 1. Ouvrir le back-office

1. Connectez-vous avec votre compte administrateur.
2. Cliquez sur **Administration** dans le bandeau du haut (le bouton n'apparaît que pour les administrateurs).
3. Cliquez sur **+ Ajouter un film**.

## 2. Remplir les informations

- **Titre** : tel qu'il doit apparaître sur le site. L'adresse de la page du film (`/film/…`) est créée
  automatiquement à partir du titre lors du premier enregistrement, et **ne change plus ensuite**, même si vous
  corrigez le titre : les liens déjà partagés continuent de fonctionner.
- **Synopsis court** : une phrase d'accroche. **Synopsis** : le résumé complet (obligatoire pour publier).
- **Genres** et **Pays** : cochez au moins un de chaque.
- **Gratuit** : le film est visible sans pass. **Exclusivité** : affiche le badge « Exclusivité ».

Cliquez sur **Enregistrer le brouillon**. Le film existe maintenant, mais il est **invisible pour le public**.

## 3. Ajouter les images

Après le premier enregistrement, la section **Images** devient active.

1. **Affiche** → *Envoyer une image* → choisissez le fichier. Une barre de progression s'affiche.
2. **Bandeau** → même chose.

Les images sont enregistrées dès l'envoi (pas besoin de cliquer sur « Enregistrer »). Pour changer une image,
cliquez sur *Remplacer*.

## 4. Distribution, vidéos, sous-titres

- **Distribution** : *+ Ajouter une personne*, puis nom, fonction (acteur, réalisation…) et rôle. L'ordre des
  lignes est l'ordre d'affichage. Une personne déjà connue (même nom) est réutilisée automatiquement.
  Sur la fiche publique, la section **Distribution** (sous le synopsis) affiche la réalisation, le scénario et la
  production sur une ligne, puis les acteurs avec leur rôle. Pensez à cliquer sur **Enregistrer le brouillon** :
  sans cela, la distribution n'est pas sauvegardée.
- **Vidéos** : pour chaque qualité (240p, 480p, 1080p), cliquez sur **Envoyer un fichier MP4** ou glissez le fichier
  sur la zone de la qualité. Une barre de progression s'affiche (bouton *Annuler* pour interrompre) ; à la fin, le lien se
  remplit tout seul et la taille du fichier s'affiche. Vous pouvez aussi coller un lien `.m3u8` ou `.mp4`. Au moins une
  qualité est nécessaire pour publier. L'envoi d'un gros film peut prendre plusieurs minutes : gardez la page ouverte.
- **Sous-titres** : une ligne par langue. Renseignez le code de langue (`fr`, `en`, `wo`…) et le libellé affiché
  aux spectateurs (« Français »), puis cliquez sur **Envoyer un .vtt ou .srt**. Les fichiers `.srt` sont convertis
  automatiquement, accents compris. Vous pouvez aussi coller le lien d'un fichier `.vtt`. Les spectateurs choisissent
  ensuite la langue sous la vidéo (ou les désactivent) ; leur choix est mémorisé.

Cliquez sur **Enregistrer le brouillon**.

## 5. Publier

Cliquez sur **Publier**. Si quelque chose manque, un message l'indique, par exemple
« Le film ne peut pas être publié : il manque l'affiche, le bandeau. » — complétez puis réessayez.
La ligne « Pour publier, il manque : … » au-dessus des boutons vous le signale à l'avance.

Une fois publié, le film apparaît dans le catalogue, l'accueil (Nouveautés…) et la recherche.
Le bouton **Voir dans le catalogue** ouvre sa page publique.

## Ajouter une série

Une série se crée comme un film (étapes 1 à 3 : informations, genres, pays, affiche, bandeau), avec deux différences :
les vidéos et les sous-titres sont rattachés à **chaque épisode**, et la durée se renseigne par épisode.

1. Dans **Type**, choisissez **Série**, puis cliquez sur **Enregistrer le brouillon**. La section
   **Saisons et épisodes** apparaît à la place des sections Vidéos et Sous-titres.
2. Cliquez sur **+ Ajouter la saison 1**. Un petit formulaire s'ouvre : titre de la saison (« Le retour »),
   année et résumé. **Tout est facultatif** : sans titre, la saison s'affiche simplement « Saison 1 ».
   Cliquez sur **Créer la saison et ajouter les épisodes**.
3. Ajoutez les épisodes à la suite : titre, durée en minutes, case **Offert**, puis **Ajouter** (ou la touche Entrée).
   Le champ se vide pour l'épisode suivant, en gardant la même durée. Cliquez sur **Terminer** à la fin de la saison.
4. Cliquez sur le titre d'un épisode pour ouvrir son panneau :
   - **Vignette** : image horizontale (16:9) affichée dans la liste des épisodes. Facultative.
   - **Résumé** de l'épisode, facultatif.
   - **Épisode offert** : visible sans pass. Offrez le premier épisode pour faire découvrir la série.
     Si la série entière est cochée **Gratuit**, tous ses épisodes sont visibles sans pass.
   - **Vidéos** : comme pour un film, **Envoyer un MP4** par qualité, ou collez un lien `.m3u8` / `.mp4`.
   - **Sous-titres** : code de langue, libellé, puis **Envoyer un .vtt ou .srt**.

   Vignette, vidéos et sous-titres sont enregistrés dès l'envoi ; cliquez sur **Enregistrer l'épisode** pour le
   titre, la durée, le résumé et la case *Offert*.
5. Les flèches ↑ ↓ changent l'ordre des épisodes (ils sont renumérotés automatiquement). Le crayon d'une saison
   modifie son titre, son année et son résumé ; la corbeille supprime la saison et tous ses épisodes.
6. **Publier** : il faut l'affiche, le bandeau, le synopsis et **au moins un épisode avec une vidéo**.

Bon à savoir :

- Un épisode **sans vidéo** (mention « Sans vidéo ») n'apparaît pas pour le public : vous pouvez préparer les
  épisodes à l'avance et ajouter les vidéos au fur et à mesure. Une saison dont aucun épisode n'a de vidéo est masquée.
- Une série qui a des saisons ne peut pas redevenir un film : supprimez d'abord ses saisons.
- Côté spectateur, la fiche affiche la liste des épisodes par saison. Le bouton principal propose « Regarder S1 É1 »,
  puis « Reprendre S1 É3 » ou l'épisode suivant. À la fin d'un épisode, le suivant démarre après 10 secondes
  (le spectateur peut annuler).

## Modifier, retirer ou supprimer un film

Depuis **Administration → Films** :

- **Modifier** : ouvre le formulaire. Sur un film publié, les modifications enregistrées sont **visibles
  immédiatement** par le public.
- **Dépublier** : retire le film du catalogue sans rien perdre ; il redevient un brouillon.
- **Supprimer** : efface définitivement le film, ses images, sa distribution et l'historique de visionnage.
  Préférez *Dépublier* en cas de doute.

La recherche et le filtre « Brouillon / Publié » aident à retrouver un film.

## En cas de message d'erreur

| Message | Que faire |
|---|---|
| « Ce film a été modifié entre-temps… » | Quelqu'un (ou vous, dans un autre onglet) a enregistré ce film. Cliquez sur **Recharger le film**, puis refaites vos modifications. |
| « L'image doit être un fichier JPEG, PNG ou WebP de 5 Mo maximum. » | Réexportez l'image dans un de ces formats ou réduisez sa taille. |
| « Lien invalide : un fichier .m3u8 ou .mp4… » | Vérifiez le lien (il doit finir par `.m3u8` ou `.mp4`). |
| « Choisissez un fichier vidéo MP4 de 4 Go maximum. » / « Le fichier doit être une vidéo MP4. » | Exportez la vidéo en MP4 (H.264), par exemple avec HandBrake, en réduisant la taille si besoin. |
| « Seule une série peut avoir des saisons et des épisodes… » | Choisissez le type **Série** et enregistrez le brouillon avant d'ajouter une saison. |
| Le type « Film » est grisé | La série a des saisons : supprimez-les d'abord si c'est vraiment un film. |
| « Veuillez vous connecter » / retour à la page de connexion | Votre session a expiré : reconnectez-vous. Les modifications non enregistrées sont perdues. |
| « Accès interdit » | Votre compte n'est pas administrateur : demandez l'accès à un responsable. |
