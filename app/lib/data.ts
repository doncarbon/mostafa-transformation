// ============================================================
// Données du programme — entraînement, nutrition, suppléments
// Programme adapté pour El Mostafa, 60 ans (recomposition)
// ============================================================

export const START_DATE = '2026-06-08'; // Lundi 8 juin 2026
export const TOTAL_DAYS = 84; // 12 semaines
export const START_WEIGHT = 84;
export const TARGET_WEIGHT = 78;

export type WorkoutType = 'HAUT1' | 'BAS1' | 'HAUT2' | 'BAS2' | 'REST';

// Horaire selon le jour de la semaine (0 = Dimanche … 6 = Samedi).
// Entraînement Lun/Mar/Jeu/Ven à 8h30. Mercredi + week-end = repos actif (marche).
export const DOW_SCHEDULE: Record<number, WorkoutType> = {
  0: 'REST',   // Dimanche - repos
  1: 'HAUT1',  // Lundi - Haut du corps
  2: 'BAS1',   // Mardi - Bas du corps
  3: 'REST',   // Mercredi - repos actif (marche)
  4: 'HAUT2',  // Jeudi - Haut du corps
  5: 'BAS2',   // Vendredi - Bas du corps + abdos
  6: 'REST',   // Samedi - repos actif (marche)
};

// Cigarettes : non concerné (laissé à 0, non affiché de manière proéminente)
export const SMOKING_TARGETS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

// Sommeil : minuit → 8h (8 heures, déjà excellent). On le maintient.
export const SLEEP_TARGETS = Array.from({ length: 12 }, () => ({ bed: '00:00', wake: '08:00' }));

export interface Exercise {
  name: string;
  sets: number;
  reps: string;
  rest: number;
  cue?: string;
}

export interface WorkoutPlan {
  title: string;
  sub: string;
  exercises: Exercise[];
}

export const WORKOUTS: Record<string, WorkoutPlan> = {
  HAUT1: {
    title: 'Haut du corps A', sub: 'Pectoraux, Dos, Épaules, Bras',
    exercises: [
      { name: 'Échauffement épaules (élastique)', sets: 1, reps: '5 min', rest: 30, cue: 'Rotations des épaules et tractions à l\'élastique. Indispensable à 60 ans pour protéger les articulations avant de charger.' },
      { name: 'Développé couché haltères', sets: 3, reps: '10-12', rest: 90, cue: 'Allongé sur le banc, descendez les haltères lentement jusqu\'à la poitrine. Ne verrouillez jamais les coudes en haut. Mouvement contrôlé.' },
      { name: 'Tirage horizontal machine', sets: 3, reps: '12', rest: 90, cue: 'Dos droit, tirez la poignée vers le nombril en serrant les omoplates. Relâchez lentement. Excellent pour la posture.' },
      { name: 'Développé épaules haltères (assis)', sets: 3, reps: '12', rest: 90, cue: 'Dossier bien droit, poussez les haltères vers le haut sans cambrer le dos. Arrêtez juste avant le verrouillage des coudes.' },
      { name: 'Tirage vertical (poulie haute)', sets: 3, reps: '12', rest: 90, cue: 'Tirez la barre vers le haut de la poitrine, coudes vers le bas. Évitez de tirer derrière la nuque (mauvais pour les épaules).' },
      { name: 'Élévations latérales', sets: 3, reps: '15', rest: 60, cue: 'Charge légère. Montez les bras sur les côtés jusqu\'à hauteur d\'épaule, coude légèrement fléchi. Pas d\'élan.' },
      { name: 'Curl biceps haltères', sets: 3, reps: '12', rest: 60, cue: 'Coudes collés au corps, montez sans balancer. Serrez le biceps en haut, descendez en 2 secondes.' },
      { name: 'Extension triceps à la poulie', sets: 3, reps: '12', rest: 60, cue: 'Coudes fixes contre les côtes, tendez les bras vers le bas. Mouvement isolé, sans bouger les épaules.' },
    ],
  },
  BAS1: {
    title: 'Bas du corps A', sub: 'Cuisses, Ischios, Mollets, Gainage',
    exercises: [
      { name: 'Échauffement (vélo + mobilité hanches)', sets: 1, reps: '5-7 min', rest: 30, cue: 'Vélo doux puis cercles de hanches et fentes au poids du corps. Préparez les genoux et les hanches.' },
      { name: 'Presse à cuisses', sets: 3, reps: '12-15', rest: 120, cue: 'Pieds largeur d\'épaules sur la plateforme. Descendez en contrôle, ne bloquez pas les genoux en haut. Plus sûr que le squat lourd à 60 ans.' },
      { name: 'Goblet squat (haltère)', sets: 3, reps: '10-12', rest: 90, cue: 'Tenez un haltère contre la poitrine. Descendez entre les hanches, dos droit, talons au sol. Amplitude confortable.' },
      { name: 'Soulevé de terre roumain (haltères)', sets: 3, reps: '12', rest: 90, cue: 'Charge modérée, jambes presque tendues. Poussez les fesses vers l\'arrière, sentez l\'étirement des ischios. Dos toujours droit.' },
      { name: 'Leg extension (quadriceps)', sets: 3, reps: '12-15', rest: 60, cue: 'Serrez les quadriceps en haut, 1 seconde de pause. Descente lente. Idéal pour renforcer autour du genou.' },
      { name: 'Leg curl (ischios)', sets: 3, reps: '12-15', rest: 60, cue: 'Ramenez les talons vers les fesses en contrôle. Pause brève en contraction. Pas d\'à-coups.' },
      { name: 'Mollets debout', sets: 4, reps: '15', rest: 45, cue: 'Étirement complet en bas, montée explosive sur la pointe des pieds, pause 1 seconde en haut.' },
      { name: 'Gainage (planche)', sets: 3, reps: '30-45s', rest: 60, cue: 'Corps aligné de la tête aux talons. Serrez les abdos et les fessiers. Pas de creux dans le bas du dos. Respirez.' },
    ],
  },
  HAUT2: {
    title: 'Haut du corps B', sub: 'Dos, Pectoraux, Épaules, Bras',
    exercises: [
      { name: 'Échauffement épaules (élastique)', sets: 1, reps: '5 min', rest: 30, cue: 'Rotations et tractions à l\'élastique. Mobilisez bien les épaules avant de commencer.' },
      { name: 'Tirage vertical prise large', sets: 3, reps: '10-12', rest: 90, cue: 'Tirez la barre vers le haut de la poitrine. Concentrez-vous sur le dos, pas les bras. Élargit le dos.' },
      { name: 'Développé incliné haltères', sets: 3, reps: '10-12', rest: 90, cue: 'Banc incliné à 30°. Poussez les haltères vers le haut. Travaille le haut des pectoraux. Descente contrôlée.' },
      { name: 'Rowing haltère un bras', sets: 3, reps: '12 / bras', rest: 75, cue: 'Appui sur le banc, dos plat. Tirez l\'haltère vers la hanche avec le dos. Étirement complet en bas.' },
      { name: 'Oiseau (arrière des épaules)', sets: 3, reps: '15', rest: 60, cue: 'Buste penché, montez les haltères sur les côtés. Travaille l\'arrière des épaules, essentiel pour la posture.' },
      { name: 'Curl marteau', sets: 3, reps: '12', rest: 60, cue: 'Paumes face à face (pouces vers le haut). Travaille le biceps et l\'avant-bras. Sans balancer.' },
      { name: 'Dips assistés / triceps au banc', sets: 3, reps: '10-12', rest: 75, cue: 'Buste droit pour cibler les triceps. Descendez en contrôle, ne forcez pas trop bas sur les épaules.' },
      { name: 'Gainage latéral', sets: 2, reps: '30s / côté', rest: 45, cue: 'Sur le coude, corps aligné. Renforce les obliques et soutient le bas du dos. Maintenez la position.' },
    ],
  },
  BAS2: {
    title: 'Bas du corps B + Abdos', sub: 'Jambes, Fessiers, Mollets, Ceinture abdominale',
    exercises: [
      { name: 'Échauffement (vélo + mobilité)', sets: 1, reps: '5-7 min', rest: 30, cue: 'Vélo doux et mobilité des hanches/chevilles. Préparez bien les articulations.' },
      { name: 'Presse à cuisses', sets: 3, reps: '15', rest: 120, cue: 'Amplitude complète et contrôlée. Ne bloquez pas les genoux. La base de jambes solides.' },
      { name: 'Fentes statiques (haltères légers)', sets: 3, reps: '10 / jambe', rest: 90, cue: 'Grand pas, descendez le genou arrière vers le sol. Buste droit, poussez sur le talon avant. Tenez un appui si besoin d\'équilibre.' },
      { name: 'Soulevé de terre roumain (haltères)', sets: 3, reps: '12', rest: 90, cue: 'Fessiers vers l\'arrière, dos droit. Sentez les ischios. Charge modérée, technique avant tout.' },
      { name: 'Hip thrust / pont fessier', sets: 3, reps: '15', rest: 75, cue: 'Dos appuyé sur un banc, poussez les hanches vers le haut. Serrez les fessiers 1 seconde en haut. Excellent pour la silhouette.' },
      { name: 'Mollets assis ou debout', sets: 4, reps: '15-20', rest: 45, cue: 'Amplitude complète, contraction marquée en haut. Mouvement lent.' },
      { name: 'Relevé de genoux (abdos)', sets: 3, reps: '12-15', rest: 60, cue: 'Suspendu ou sur chaise romaine. Remontez les genoux vers la poitrine sans élan. Cible le bas des abdominaux.' },
      { name: 'Crunch au sol', sets: 3, reps: '15-20', rest: 45, cue: 'Mouvement court et contrôlé en enroulant le buste. Ne tirez pas sur la nuque. Soufflez en montant.' },
    ],
  },
};

export interface MealInfo {
  name: string;
  time: string;
  foods: string[];
  cal: number;
  p: number;
  c: number;
  f: number;
}

// Jeûne intermittent : fenêtre d'alimentation 14h00 → 23h00. Sans pâtes.
// Jours d'entraînement (un peu plus de glucides pour la récupération).
export const MEALS_TRAINING: MealInfo[] = [
  { name: 'Repas 1 : Rupture du jeûne', time: '14h00', foods: ['3 œufs entiers + 2 blancs (omelette)', '50g flocons d\'avoine + 1 banane', 'Café noir ou thé vert sans sucre'], cal: 480, p: 33, c: 50, f: 16 },
  { name: 'Repas 2 : Déjeuner principal', time: '16h30', foods: ['180g blanc de poulet grillé', '180g riz basmati ou patate douce', 'Grande salade + 1 c.à.s d\'huile d\'olive', 'Vinaigre de cidre après le repas'], cal: 580, p: 50, c: 62, f: 13 },
  { name: 'Repas 3 : Dîner', time: '20h00', foods: ['200g poisson (sardine, merlan, dorade) ou viande maigre', 'Légumes vapeur / tajine léger (sans friture)', '1 c.à.s d\'huile d\'olive', 'Vinaigre de cidre après le repas'], cal: 500, p: 48, c: 22, f: 22 },
  { name: 'Repas 4 : Avant le coucher', time: '22h30', foods: ['200g yaourt grec 0% ou fromage blanc', '1 mesure de whey', '15g amandes + cannelle'], cal: 340, p: 44, c: 14, f: 12 },
];

// Jours de repos (moins de glucides).
export const MEALS_REST: MealInfo[] = [
  { name: 'Repas 1 : Rupture du jeûne', time: '14h00', foods: ['3 œufs entiers + 2 blancs (omelette)', '40g flocons d\'avoine + 1 pomme', 'Café noir ou thé vert sans sucre'], cal: 430, p: 32, c: 38, f: 16 },
  { name: 'Repas 2 : Déjeuner principal', time: '16h30', foods: ['180g blanc de poulet ou dinde', '120g riz basmati ou légumineuses (lentilles)', 'Grande salade + 1 c.à.s d\'huile d\'olive', 'Vinaigre de cidre après le repas'], cal: 500, p: 48, c: 42, f: 13 },
  { name: 'Repas 3 : Dîner', time: '20h00', foods: ['200g poisson ou viande maigre', 'Légumes vapeur / tajine léger', '1 c.à.s d\'huile d\'olive', 'Vinaigre de cidre après le repas'], cal: 480, p: 47, c: 18, f: 22 },
  { name: 'Repas 4 : Avant le coucher', time: '22h30', foods: ['200g yaourt grec 0% ou fromage blanc', '1 mesure de whey', '10g noix + cannelle'], cal: 320, p: 43, c: 12, f: 11 },
];

export const SUPPS = [
  { group: 'Avant l\'entraînement (8h00, à jeun)', items: ['Café noir (optionnel)', 'EAA / BCAA — 8-10g (optionnel, protège les muscles à l\'entraînement à jeun)'] },
  { group: 'Rupture du jeûne (14h00)', items: ['Vitamine D3 — 4000 UI', 'Oméga-3 — 2 capsules', 'Multivitamines — 1 dose'] },
  { group: 'Dîner (20h00)', items: ['Créatine monohydrate — 5g (sûre et excellente à 60 ans)', 'Oméga-3 — 2 capsules', 'Collagène + Vitamine C (articulations, optionnel)'] },
  { group: 'Avant le coucher (23h00)', items: ['Magnésium glycinate — 400mg (sommeil, muscles)', 'Vinaigre de cidre (habitude déjà en place)'] },
];

export const GROCERY: Record<string, string[]> = {
  'Protéines': ['Blanc de poulet — 1,5 kg', 'Œufs — 30', 'Poisson : sardine / merlan / dorade — 1 kg', 'Viande maigre (veau / dinde) — 600g', 'Thon au naturel — 4 boîtes', 'Yaourt grec 0% — 7 × 200g', 'Fromage blanc — 1 kg'],
  'Glucides': ['Flocons d\'avoine — 500g', 'Riz basmati — 1 kg', 'Patate douce — 1,5 kg', 'Lentilles — 500g', 'Pois chiches — 500g', 'Bananes — 7', 'Pommes — 7'],
  'Lipides & Fruits secs': ['Huile d\'olive extra vierge — 500ml', 'Amandes — 200g', 'Noix — 150g', 'Avocat — 2-3'],
  'Légumes': ['Brocoli — 500g', 'Courgette — 500g', 'Haricots verts — 400g', 'Tomates — 1 kg', 'Concombre — 4', 'Poivrons — 4', 'Salade verte — 2', 'Épinards — 300g', 'Carottes — 500g', 'Citrons — 5'],
  'Épicerie': ['Épices (cumin, curcuma, paprika, poivre, gingembre)', 'Thé vert — 1 boîte', 'Café — 250g', 'Vinaigre de cidre — 1 bouteille', 'Cannelle', 'Ail, oignon, persil, coriandre'],
};
