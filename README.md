# Ghost Hands — app Android

App d'entraînement à la batterie, au piano, à la guitare et au violon sur les morceaux de @ghosthands.music.

Batterie : notes qui tombent par élément (charley,
caisse claire, toms, grosse caisse…), couleur par membre (main gauche, main droite, pied gauche, pied droit), choix de
ce qu'on joue (tout, mains, pieds, un seul membre), tempo de 10 % à 190 % (barre), boucle sur une section ou de A à B, métronome,
« Mute my part » pour jouer sa partie par-dessus l'app.

Éditeur de morceaux (« My songs », tout compte connecté) pour les quatre instruments — grille où le temps descend et chaque colonne est
un élément de batterie ou une note (une octave à la fois, flèches pour changer d'octave ; main droite ou mélodie au-dessus
du do 4 au piano, du mi 3 à la guitare ; une note tient jusqu'à la suivante de la même main) ; nuances (ghost, normal, accent), annuler/rétablir, mesures à dupliquer, triolets,
enregistrement automatique, écoute en boucle sans blanc, puis entraînement dans le lecteur. Une composition peut être
proposée pour les comptes Ghost Hands (accord explicite de l'auteur, nom à créditer) ; la sélection se fait dans
l'admin de music.chapote.fr (onglet Propositions).
Un morceau se partage par lien (`music.chapote.fr/g/<jeton>`, ouvert dans l'app par `ghosthands://shared/<jeton>`) et se
remixe (copie dans « My songs », Créateur). Onglet « Feed » : les publications (likes Top/New) et les élus du jour.

Forfaits (droits comptés par l'API) : sans abonnement, morceaux connus en extrait de 25 s, 1 partage par mois ; Joueur :
tout en entier, boucle de section et « Mute my part », 3 partages par mois ; Créateur : partages illimités, remix,
imports photo/PDF/audio modifiables (aperçu sinon). Les morceaux de la communauté sont jouables en entier par tous.

Jeu de rythme (`src/game/`, écran `/game/[id]`, icône manette sur la fiche d'un morceau) : les notes de l'élève
deviennent des fantômes qui tombent sur quatre couloirs (batterie : par famille d'élément ; autres instruments : le
couloir suit le contour de la mélodie). Le menu fait choisir le jeu, Tuiles ou Glisse, puis le
niveau ; les deux ont les mêmes niveaux et les mêmes règles d'accès, avec des classements et un essai du jour séparés :
Facile et Normal (ouverts à tous, connecté ou non), Difficile (accords à deux doigts, touches pendant une note tenue ;
abonnés, sinon une partie gratuite par jour pour un compte connecté, comptée par l'API), Deathmatch (Difficile, la
première erreur termine la partie) et Speedrun (jusqu'à 100 tuiles sans tempo, elles avancent à chaque touche, au
chrono, +1 s par erreur), ces deux derniers pour les abonnés. Glisse (`src/game/slide/`) : une piste vue à la première
personne, un couloir par main, 2 mains en Facile, 3 en Normal, 4 ensuite ; un décor fixe par morceau parmi onze, celui
de sa vidéo s'il en a une. Une note longue
devient une tuile à tenir. Chaque touche réussie joue la vraie note, le reste du morceau est joué par l'app. Score,
séries (jusqu'à ×4), étoiles, record sur le téléphone, classement par morceau et mode
(`/api/music/app/sheets/{id}/game`, contrat dans `docs/GHOSTHANDS_SOCIAL.md` de ChatBot_SASS). Synchro du son
(Réglages et menu du jeu, `/settings/latency`) : 12 clics à suivre au toucher, la médiane des écarts
(`src/game/calibrate.ts`) décale le temps du jeu et le dessin des tuiles du retard du téléphone et des écouteurs.

Sens de l'écran (`gameScreen` des préférences, `ScreenSwitch` du menu) : vertical ou horizontal, retenu pour tous les
morceaux. En horizontal, la partie et son score passent en paysage, le menu reste en portrait ; les tuiles prennent toute
la hauteur sous le bandeau du score, et l'œil de la Glisse descend pour garder chaque cible au-dessus de sa zone de tap.

Widgets (série, morceau du jour, ma semaine ; série aussi sur l'écran verrouillé de l'iPhone) : l'app écrit un état
déjà traduit avec les 14 prochains jours calculés (`src/widget/model.ts`), le module `modules/home-widgets` le range, les
vues sont en Kotlin (`modules/home-widgets/android`) et en SwiftUI (`targets/widget`, extension ajoutée par
`@bacons/apple-targets`). Changer la forme de l'état se fait des trois côtés. Le morceau du jour est lu par le widget
lui-même (`/api/music/app/widget/song`). Sur iPhone, l'état passe par un trousseau partagé, sans App Group.

Écoute (`src/listen/`) : bouton play sur l'image des cartes (15 s : extrait du son de la vidéo, sinon les notes à partir
du thème) et de la fiche (tout ce que le compte peut écouter, barre de lecture déplaçable) ; son de la vidéo lu en flux
par `expo-audio`, sinon notes rejouées par les échantillons du lecteur ; une seule écoute à la fois, coupée en quittant
l'écran. Niveau 1 à 5 calculé par l'API (filtre et tri dans la Library et Feed), ajustable d'un cran par le
créateur à la publication ; image carrée d'une composition (recadrage du système) ; icônes Instagram, YouTube, TikTok
des posts de la vidéo sur la fiche.

Réseau social (`src/social/` : client d'API, types, textes, composants ; contrat dans `docs/GHOSTHANDS_SOCIAL.md` de
ChatBot_SASS) : @pseudo (`/profile`), profil public (`/u/<pseudo>`), commentaires, signaler et bloquer, amis et
messages (`/inbox`, demandes de message façon Instagram), morceau d'origine d'une reprise et « Versions de la
communauté » sur la fiche d'un morceau, envoi d'un morceau à un ami.

Mode attente (`src/hear/`, réglage « M'attendre » du lecteur) : le morceau s'arrête juste avant chaque note de l'élève
(sa partie est coupée) et reprend quand il la joue sur son instrument. Micro : hauteur par YIN (`pitch.ts`, même nom de
note à l'octave près) et attaques pour la batterie ; clavier MIDI USB : la note exacte, par le module local
`modules/midi-input` (Android `android.media.midi`, iOS CoreMIDI, lié par l'autolinking d'Expo). Logique pure dans `wait.ts`.

Hors ligne (`src/offline/`, `expo-file-system`) : le dernier catalogue reçu et les notes des morceaux en favori sont
gardés dans les documents de l'app (`offline/<id>-full|preview.json`), téléchargés à la connexion et à l'ajout d'un
favori, effacés quand il est retiré ; sans réseau, le catalogue et ces morceaux s'ouvrent depuis le téléphone.

Progression (`src/progress/`, ouverte depuis les Réglages) : temps réellement joué dans le lecteur et le jeu (`PracticeMeter`, pauses
exclues), envoyé à `/api/music/app/practice` en quittant l'écran ; série de jours (60 s par jour), 7 derniers jours,
morceaux maîtrisés (joués en entier, sans boucle, à 100 % du tempo) et meilleur tempo par morceau.

Nouvelle version sur le store (`src/updates/StoreUpdate.tsx`) : à l'ouverture, si `/api/music/app/release` (build
publié, saisi dans l'admin music, onglet « Santé de l'app ») est plus récent que le build installé, une fenêtre propose
d'ouvrir le store.

L'écran ne se met pas en veille tant que l'app est ouverte (`useKeepAwake` du layout racine).

Navigation : Accueil, Morceaux, Créer, Feed et Moi (`/me`, sa propre page publique) dans la barre du bas ; l'avatar en haut
à droite ouvre les Réglages (`/settings` : compte, préférences, avis, abonnement). Feuilles du bas : 90 % de l'écran au
plus, contenu dans `SheetScroll` pour qu'il défile.

Accueil guidé et pseudo (`src/onboarding/`, écrans `/handle` et `/onboarding`) : un compte connecté sans @pseudo doit
d'abord le choisir (pas de « Plus tard », seule sortie : se déconnecter), puis voit l'accueil (instrument, niveau, trois
morceaux) si la version en cours (`ONBOARDING_VERSION`) n'a été vue ni par le compte (`onboarding_version` du profil
sur l'API) ; sans compte, la version vue est gardée sur le téléphone. Sans compte, chaque lancement propose d'abord de
se connecter (`/welcome?launch=1` : Apple, Google, e-mail), après la fenêtre du store s'il y en a une ; « Plus tard » la
ferme et laisse place à l'accueil. Une fois ces étapes passées, le numéro d'inscrit du compte (`src/members/`, `member`
de `/me`) est annoncé une seule fois sur `/joined`, puis reste affiché dans les Réglages avec
le rang sur la plateforme du téléphone. L'annonce est un film 3D rendu d'avance (`assets/joined/`), où le numéro est
dessiné en direct, chiffre par chiffre, à la place calculée avec le film (`src/members/track.ts`). Monter la version remontre
l'accueil à tous.

Tout changement se voit aussitôt sur l'écran ouvert et sur les autres : likes, commentaires, amis, blocages et @pseudo
passent par `src/social/live.ts` (les fonctions de `src/social/api.ts` le tiennent à jour, les listes le lisent avec
`useLivePosts`), les favoris par `src/favorites/store.ts`, les compositions par `src/lib/mySongs.ts`, la série par
`src/progress/store.ts`. Une couleur ou un réglage lu par un dessin du fil de l'interface lui est passé en paramètre,
jamais par un tableau modifié sur place.

Accessibilité et confort (Réglages) : couleurs pour daltoniens (`src/lib/palettes.ts`, palette d'Okabe et Ito que
`usePalette` de `src/ui/palette.ts` donne aux couloirs du jeu, membres, mains et cordes) ; décompte d'une mesure avant le
départ du lecteur (`src/lib/countin.ts`, pas aux boucles ni aux déplacements) ; une tablette Android (plus petit côté
≥ 600 dp, `src/lib/orientation.ts`) tourne librement, un téléphone reste en portrait hors du plein écran.

Parrainage (`src/referral/`, écran `/invite` depuis les Réglages) : le code est le @pseudo ; un compte de moins de 30 jours
saisit celui d'un ami, et les deux reçoivent un mois de Joueur dès que l'invité a joué une minute dans la journée.

Partage du score (`src/scoreshare/`, bouton de l'écran de fin du jeu) : image 1080 × 1920 (format story) dessinée par
Skia hors écran (titre, mode, étoiles, score, rang, lien de la fiche du morceau), partagée par `expo-sharing`.

Plantages et usage (`src/telemetry/`) : plantages (gestionnaire global, écran de secours `ErrorBoundary`, un plantage
fatal est gardé sur le téléphone et envoyé au lancement suivant) et événements d'une liste fermée, envoyés par lots à
`/api/music/app/telemetry` ; lus dans l'onglet « Santé de l'app » de music.chapote.fr/admin.

Avis des testeurs (`src/feedback/`) : « Donner mon avis » dans les Réglages et sur la fiche d'un morceau (bug, idée ou autre,
capture facultative ; version, téléphone, écran et morceau joints), avec ses avis passés et leur discussion avec l'équipe ; onglet Avis du
mode admin. Après une heure d'utilisation (comptée par l'API), trois notes sont demandées une seule fois, à un
lancement où rien d'autre ne s'ouvre (`src/lib/launch.ts`).

- Expo SDK 58, expo-router, paquet `fr.chapote.ghosthands`, schéma de retour `ghosthands://`.
- API : `https://music.chapote.fr/api/music/app/*` (dépôt Naltpom/ChatBot_SASS, `api/src/routers/music_app.py`).
- Rendu : `@shopify/react-native-skia` + Reanimated (`src/ui/Highway.tsx`) ; son : `react-native-audio-api`
  (`src/lib/drums.ts`), échantillons tirés de FluidR3_GM (licence MIT) dans `assets/drums/`.
- Piano, guitare, violon : un dossier par instrument dans `src/instruments/` (`model.ts` : lecture des notes,
  placement de secours, logique pure testée ; `sounds.ts` : échantillons `assets/sounds/`, rendus par
  `tools/sounds/render.py`). Le piano a son clavier (`piano/`, notes qui tombent sur les touches, cadrage qui suit les
  notes ; une couleur par main, et autant de mains que la partition en donne : pianiste 2, 3…) ; guitare et violon partagent le manche (`strings/`, notes de la couleur de leur corde, doigt posé, archet).
  Trois vues par instrument (1 3D, 2 épuré, 3 parcours), choisies dans Préférences ou dans les réglages d'entraînement du
  lecteur, le même réglage (`src/ui/ViewPicker.tsx`), avec au violon le doigt (par défaut) ou le nom écrit sur les notes. Le dessin d'une image est une fonction pure (`draw.ts`) appelée par la vue. Placement des notes donné par l'API (`docs/MUSIC.md` de ChatBot_SASS),
  calculé par le modèle quand il manque.
- Accompagnement (`src/backing/`) : les notes hors de la partie de l'élève, chacune avec le son de son instrument
  (programme General MIDI donné par l'API ; au piano s'il manque). `Band` les joue dans le contexte audio et sur l'horloge
  du lecteur, 24 voix et 10 percussions au plus. Volumes gardés dans les préférences, 30 % par défaut quand l'instrument de l'élève est à
  100 % : un curseur commun et un par instrument, onglet Son de l'entraînement. Ils valent aussi pour le jeu, le fil et les
  pistes d'une composition. Le mode attente coupe l'accompagnement, que le micro prendrait pour l'élève.
- Réglages d'entraînement : cinq onglets (passage, vitesse, ma partie, son, vue) dans la feuille du lecteur. Passage
  (`src/practice/PassageBar.tsx`) : A et B se glissent sur la frise du morceau, accrochés aux mesures et aux parties ;
  lâcher joue le passage en boucle. Toucher une partie y pose A et B.
- Vue parcours (`src/ride/`), celle des vidéos « parcours » : l'instrument descend une piste dans un décor de la Glisse
  (celui de la vidéo du morceau, sinon tiré au hasard ; choix dans les réglages d'entraînement), chaque note arrive sur la
  ligne de jeu. Le monde (fond, sol, objets) est partagé avec la Glisse (`src/game/slide/world.ts`) ; batterie, guitare
  et violon sont des calques rendus d'avance (`tools/ride/`), le clavier du piano est dessiné en direct. `view.ts` et
  `tools/ride/calques.js` décrivent la même caméra : changer l'une oblige à changer l'autre. Dans l'aperçu du fil et pour
  les pistes d'accompagnement de la vue orchestre, la 3D la remplace.
- Abonnement : Google Play Billing (`expo-iap`), produit `ghosthands_pro`, offres de base `monthly` et `yearly` ;
  l'API vérifie et acquitte chaque achat.
- Langues : anglais et français (`src/lib/i18n.ts`), langue du téléphone par défaut, choix dans Réglages. Tout texte
  affiché passe par une clé : `const { t } = useT()` puis `t('play.tempo')` ou `t('play.loop', { name })` ; une clé
  ajoutée à `en` doit l'être à `fr` (vérifié par `tsc` et `src/lib/i18n.test.ts`).

## Vérifications

`npm ci && npm run typecheck && npm test` ; `npx expo config --type public`.

## Build

APK de test : `eas build -p android --profile preview`. Store : `eas build -p android --profile production` puis
`eas submit -p android --profile production` (piste interne, brouillon), avec l'accord de Nathan.

iOS : `eas build -p ios --profile production`, puis `eas submit -p ios --profile production --id <build>` (TestFlight, groupe
interne Expo en distribution automatique), puis `node tools/testflight-beta.mjs <buildNumber> "<what to test>"` pour le
groupe externe « Bêta » (clé API App Store Connect en base64 dans `ASC_API_KEY_P8_B64`).

## Mise à jour à distance (EAS Update)

Un changement de JavaScript ou d'assets (sons, images) part sans build :
`eas update --channel production --platform android --message "<résumé>"` puis la même commande avec
`--platform ios` (sans `--platform`, l'export web échoue). L'app la télécharge au lancement et au retour au premier
plan, puis ouvre une fenêtre au centre dont la seule issue est « Reload » (`src/updates/`). Pendant une partie, un
entraînement, une saisie ou un achat, la fenêtre attend le retour à un écran calme (`interrupt.ts`),
sans feuille ouverte. Le canal `production` est celui des builds du store, `preview` celui des APK de test. La version
d'exécution suit `version` d'`app.json` : un changement natif (paquet natif, plugin, permission, config) exige un build
et une nouvelle `version`, sinon une mise à jour pourrait viser des builds qui n'ont pas le code natif attendu.

## À faire dans la Play Console (Nathan)

1. Créer l'app `fr.chapote.ghosthands`.
2. Abonnement `ghosthands_pro` avec deux offres de base : `monthly` et `yearly` (essai gratuit en option sur `yearly`).
3. Compte de service Google Cloud avec accès à l'API Android Publisher, invité dans la Play Console (droits
   « Voir les données financières » et « Gérer les commandes et les abonnements ») ; sa clé JSON va dans
   `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` de l'API.
4. Notifications en temps réel : sujet Pub/Sub avec un abonnement push vers
   `https://music.chapote.fr/api/music/app/billing/google/rtdn?token=<GOOGLE_PLAY_RTDN_TOKEN>`.
5. Sécurité des données, URL de suppression du compte : `https://music.chapote.fr/account/delete` (dans l'app :
   Réglages, « Delete account », qui supprime le compte sans quitter l'app).
