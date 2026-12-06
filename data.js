/* Cooldown — content data: workouts, muscles, stretch library with demo poses. */

const MUSCLES = {
  neck: 'Neck',
  upperBack: 'Upper back',
  shoulders: 'Shoulders',
  chest: 'Chest',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  lats: 'Lats',
  abs: 'Abs',
  obliques: 'Obliques',
  lowerBack: 'Lower back',
  glutes: 'Glutes',
  hipFlexors: 'Hip flexors',
  quads: 'Quads',
  adductors: 'Inner thighs',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
};

/* Weight = how hard the workout loads the muscle (0–3). Drives routine tailoring. */
const WORKOUTS = {
  run:   { label: 'Run',        noun: 'run',        load: { calves: 3, hamstrings: 3, quads: 3, hipFlexors: 3, glutes: 2, adductors: 1, lowerBack: 1 } },
  walk:  { label: 'Walk / hike', noun: 'walk',     load: { calves: 2, hamstrings: 2, glutes: 2, hipFlexors: 2, quads: 1, lowerBack: 1 } },
  incline: { label: 'Incline walk', noun: 'incline walk', load: { calves: 3, glutes: 3, hamstrings: 2, quads: 2, hipFlexors: 2, lowerBack: 1 } },
  stairs: { label: 'StairMaster', noun: 'stair climb', load: { quads: 3, glutes: 3, calves: 3, hipFlexors: 2, hamstrings: 2, lowerBack: 1 } },
  elliptical: { label: 'Elliptical', noun: 'elliptical session', load: { quads: 3, glutes: 2, hamstrings: 2, calves: 2, hipFlexors: 2, lowerBack: 1, shoulders: 1, forearms: 1 } },
  cycle: { label: 'Cycle',      noun: 'ride',       load: { quads: 3, hipFlexors: 3, glutes: 2, hamstrings: 2, lowerBack: 2, calves: 1, neck: 1, shoulders: 1, forearms: 1 } },
  row:   { label: 'Rowing / erg', noun: 'row',      load: { quads: 3, lats: 3, upperBack: 3, glutes: 2, hamstrings: 2, lowerBack: 2, biceps: 2, forearms: 2, shoulders: 1, hipFlexors: 1, calves: 1 } },
  swim:  { label: 'Swim',       noun: 'swim',       load: { shoulders: 3, lats: 3, chest: 2, triceps: 2, upperBack: 1, abs: 1, quads: 1, hipFlexors: 1, neck: 1, lowerBack: 1 } },
  climb: { label: 'Climbing', noun: 'climb', load: { forearms: 3, lats: 3, biceps: 2, shoulders: 2, upperBack: 2, hipFlexors: 2, calves: 1, abs: 1, glutes: 1, quads: 1 } },
  strength: { label: 'Strength', noun: 'strength session', load: { glutes: 2, quads: 2, hamstrings: 2, lowerBack: 2, chest: 2, lats: 2, shoulders: 2, upperBack: 2, triceps: 1, biceps: 1, forearms: 1, abs: 1 } },
  hiit:  { label: 'Full body / HIIT', noun: 'full-body session', load: { quads: 2, hamstrings: 2, glutes: 2, calves: 2, hipFlexors: 2, shoulders: 2, chest: 1, lats: 1, obliques: 1, abs: 1, lowerBack: 1 } },
  racquet: { label: 'Tennis / pickleball', noun: 'racquet session', load: { shoulders: 3, forearms: 3, obliques: 2, calves: 2, quads: 2, hamstrings: 2, chest: 1, triceps: 1, hipFlexors: 1, glutes: 1, lowerBack: 1 } },
  team: { label: 'Soccer / basketball', noun: 'game', load: { hamstrings: 3, quads: 3, adductors: 3, calves: 3, hipFlexors: 2, glutes: 2, lowerBack: 1 } },
  boxing: { label: 'Boxing / kickboxing', noun: 'boxing session', load: { shoulders: 3, obliques: 3, chest: 2, triceps: 2, forearms: 2, abs: 2, calves: 2, hipFlexors: 2, upperBack: 1, neck: 1, lowerBack: 1 } },
  yoga: { label: 'Yoga / Pilates', noun: 'practice', load: { abs: 2, glutes: 2, obliques: 1, hipFlexors: 1, hamstrings: 1, lowerBack: 1, upperBack: 1, shoulders: 1 } },
};

/* hi: body segments coloured on the demo figure (see PARTS in figure.js).
   Pose helpers. Joints: h head, n neck/shoulder, m mid-back (optional), p pelvis,
   le/lh left elbow/hand, re/rh right elbow/hand, lk/lf left knee/foot, rk/rf right knee/foot.
   "side" view faces right; "left" limbs are the far side (drawn lighter). */
const STAND_SIDE = {
  h: [100, 40], n: [100, 58], p: [100, 110],
  le: [97, 84], lh: [96, 108], re: [103, 84], rh: [104, 108],
  lk: [99, 145], lf: [98, 180], rk: [101, 145], rf: [102, 180],
};
const STAND_FRONT = {
  h: [100, 40], n: [100, 58], p: [100, 110],
  le: [84, 86], lh: [82, 110], re: [116, 86], rh: [118, 110],
  lk: [94, 145], lf: [93, 180], rk: [106, 145], rf: [107, 180],
};
const pose = (base, o) => Object.assign({}, base, o);

const STRETCHES = [
  {
    id: 'quad', name: 'Standing quad stretch', position: 'standing', view: 'side', bilateral: true,
    muscles: ['quads', 'hipFlexors'],
    hi: ['rThigh'],
    steps: [
      'Stand tall. Hold a wall or chair if you need balance.',
      'Bend one knee and hold that ankle behind you.',
      'Keep knees together and tuck your hips under slightly. Feel the front of the thigh.',
    ],
    a: pose(STAND_SIDE, { le: [112, 78], lh: [128, 80] }),
    b: pose(STAND_SIDE, { le: [114, 76], lh: [130, 78], re: [94, 88], rh: [86, 116], rk: [100, 148], rf: [86, 118] }),
  },
  {
    id: 'hamstring', name: 'Standing hamstring hinge', position: 'standing', view: 'side', bilateral: true,
    muscles: ['hamstrings', 'calves'],
    hi: ['rThigh', 'rShin'],
    steps: [
      'Step one foot forward, heel down, toes up.',
      'Bend the back knee slightly and hinge forward from the hips.',
      'Keep your back flat. Reach toward the front shin until you feel the back of the leg.',
    ],
    a: STAND_SIDE,
    b: pose(STAND_SIDE, { p: [92, 112], n: [128, 78], h: [140, 66], le: [136, 104], lh: [144, 132], re: [134, 104], rh: [142, 134], rk: [118, 146], rf: [136, 178], lk: [88, 148], lf: [92, 180] }),
  },
  {
    id: 'calf', name: 'Wall calf stretch', position: 'standing', view: 'side', bilateral: true,
    muscles: ['calves'],
    hi: ['lShin'],
    steps: [
      'Face a wall and put both hands on it at shoulder height.',
      'Step one foot back and keep that leg straight.',
      'Press the back heel into the floor and lean in until the calf stretches.',
    ],
    a: pose(STAND_SIDE, { le: [118, 72], lh: [140, 66], re: [118, 74], rh: [140, 68] }),
    b: pose(STAND_SIDE, { p: [94, 110], n: [110, 60], h: [116, 42], le: [128, 70], lh: [146, 64], re: [128, 72], rh: [146, 66], rk: [118, 142], rf: [124, 180], lk: [76, 146], lf: [60, 180] }),
  },
  {
    id: 'lunge', name: 'Low lunge hip opener', position: 'kneeling', view: 'side', bilateral: true,
    muscles: ['hipFlexors', 'quads'],
    hi: ['lThigh', 'pelvis'],
    steps: [
      'Kneel on one knee with the other foot flat in front. Pad the knee if needed.',
      'Shift your hips forward until you feel the front of the back hip.',
      'Lift your arms overhead and keep your ribs down. Don’t arch your lower back.',
    ],
    a: { h: [98, 60], n: [98, 78], p: [100, 130], le: [110, 104], lh: [126, 124], re: [110, 104], rh: [128, 126], rk: [130, 132], rf: [132, 180], lk: [98, 178], lf: [70, 180] },
    b: { h: [106, 68], n: [106, 86], p: [106, 138], le: [108, 60], lh: [110, 36], re: [110, 60], rh: [112, 36], rk: [136, 136], rf: [136, 180], lk: [84, 178], lf: [56, 180] },
  },
  {
    id: 'figure4', name: 'Figure-four glute stretch', position: 'lying', view: 'side', bilateral: true,
    muscles: ['glutes', 'lowerBack'],
    hi: ['pelvis', 'rThigh'],
    steps: [
      'Lie on your back with knees bent and feet flat.',
      'Cross one ankle over the opposite knee.',
      'Hold behind the bottom thigh and gently pull it toward your chest.',
    ],
    a: { h: [36, 166], n: [54, 170], p: [104, 172], le: [78, 172], lh: [100, 174], re: [78, 172], rh: [100, 174], lk: [126, 140], lf: [146, 176], rk: [128, 141], rf: [148, 176] },
    b: { h: [36, 166], n: [54, 170], p: [104, 172], le: [94, 150], lh: [116, 140], re: [96, 152], rh: [118, 142], lk: [124, 130], lf: [148, 148], rk: [130, 156], rf: [124, 132] },
  },
  {
    id: 'fold', name: 'Seated forward fold', position: 'seated', view: 'side', bilateral: false,
    muscles: ['hamstrings', 'lowerBack'],
    hi: ['rThigh', 'lThigh', 'torsoL'],
    steps: [
      'Sit with both legs straight out in front of you.',
      'Sit tall, then hinge forward from your hips.',
      'Reach toward your feet. Let your knees bend a little if your back rounds a lot.',
    ],
    a: { h: [80, 104], n: [80, 122], p: [80, 174], le: [81, 98], lh: [82, 74], re: [81, 98], rh: [83, 74], lk: [122, 176], lf: [164, 176], rk: [124, 176], rf: [166, 176] },
    b: { h: [132, 132], n: [116, 138], p: [80, 174], le: [130, 158], lh: [160, 170], re: [132, 158], rh: [162, 170], lk: [122, 176], lf: [164, 176], rk: [124, 176], rf: [166, 176] },
  },
  {
    id: 'butterfly', name: 'Butterfly stretch', position: 'seated', view: 'front', bilateral: false,
    muscles: ['adductors', 'hipFlexors'],
    hi: ['lThigh', 'rThigh'],
    steps: [
      'Sit up tall and press the soles of your feet together.',
      'Hold your feet and let your knees drop toward the floor.',
      'For a deeper stretch, hinge forward a little with a long spine.',
    ],
    a: { h: [100, 100], n: [100, 118], p: [100, 168], le: [80, 140], lh: [96, 170], re: [120, 140], rh: [104, 170], lk: [76, 146], lf: [97, 174], rk: [124, 146], rf: [103, 174] },
    b: { h: [100, 108], n: [100, 126], p: [100, 168], le: [78, 150], lh: [96, 172], re: [122, 150], rh: [104, 172], lk: [62, 164], lf: [97, 174], rk: [138, 164], rf: [103, 174] },
  },
  {
    id: 'child', name: 'Child’s pose', position: 'kneeling', view: 'side', bilateral: false,
    muscles: ['lats', 'lowerBack', 'shoulders'],
    hi: ['torsoU', 'torsoL', 'rUpper', 'lUpper'],
    steps: [
      'Kneel with your big toes touching and knees apart.',
      'Sit your hips back toward your heels.',
      'Walk your hands forward, rest your forehead down and breathe into your back.',
    ],
    a: { h: [100, 58], n: [100, 76], p: [100, 128], le: [100, 100], lh: [100, 124], re: [101, 100], rh: [101, 124], lk: [100, 176], lf: [70, 178], rk: [101, 176], rf: [71, 178] },
    b: { h: [148, 164], n: [130, 160], p: [82, 158], le: [154, 170], lh: [180, 174], re: [155, 170], rh: [181, 174], lk: [108, 176], lf: [76, 178], rk: [109, 176], rf: [77, 178] },
  },
  {
    id: 'catcow', name: 'Cat–cow', position: 'kneeling', view: 'side', bilateral: false, flow: true,
    muscles: ['lowerBack', 'abs', 'upperBack'],
    hi: ['torsoU', 'torsoL'],
    steps: [
      'Start on hands and knees, hands under shoulders, knees under hips.',
      'Breathe in: drop your belly and lift your chest (cow).',
      'Breathe out: round your back toward the ceiling (cat). Move slowly with your breath.',
    ],
    a: { h: [156, 116], n: [140, 132], m: [112, 146], p: [84, 132], le: [140, 156], lh: [140, 180], re: [141, 156], rh: [141, 180], lk: [84, 178], lf: [58, 180], rk: [85, 178], rf: [59, 180] },
    b: { h: [150, 144], n: [140, 132], m: [112, 112], p: [84, 132], le: [140, 156], lh: [140, 180], re: [141, 156], rh: [141, 180], lk: [84, 178], lf: [58, 180], rk: [85, 178], rf: [59, 180] },
  },
  {
    id: 'crossbody', name: 'Cross-body shoulder stretch', position: 'standing', view: 'front', bilateral: true,
    muscles: ['shoulders', 'upperBack'],
    hi: ['rUpper', 'shoulderBar'],
    steps: [
      'Stand or sit tall with your shoulders relaxed.',
      'Bring one arm straight across your chest.',
      'Use the other forearm to pull it closer. Keep the shoulder down, away from your ear.',
    ],
    a: STAND_FRONT,
    b: pose(STAND_FRONT, { re: [96, 70], rh: [72, 70], le: [80, 86], lh: [94, 74] }),
  },
  {
    id: 'triceps', name: 'Overhead triceps stretch', position: 'standing', view: 'front', bilateral: true,
    muscles: ['triceps', 'lats'],
    hi: ['rUpper'],
    steps: [
      'Raise one arm and bend the elbow so your hand drops behind your head.',
      'With the other hand, gently press the elbow back and toward your head.',
      'Keep your chin up and your ribs down.',
    ],
    a: STAND_FRONT,
    b: pose(STAND_FRONT, { re: [118, 30], rh: [104, 52], le: [86, 42], lh: [114, 32] }),
  },
  {
    id: 'chest', name: 'Clasped-hands chest opener', position: 'standing', view: 'side', bilateral: false,
    muscles: ['chest', 'shoulders', 'biceps'],
    hi: ['torsoU', 'rUpper', 'lUpper'],
    steps: [
      'Stand tall and clasp your hands behind your back.',
      'Straighten your arms and draw your shoulder blades together.',
      'Lift your hands slightly away from your back and open across the chest.',
    ],
    a: STAND_SIDE,
    b: pose(STAND_SIDE, { h: [103, 40], n: [101, 58], le: [88, 80], lh: [74, 102], re: [89, 80], rh: [75, 102] }),
  },
  {
    id: 'neck', name: 'Neck side stretch', position: 'seated', view: 'front', bilateral: true,
    muscles: ['neck', 'upperBack'],
    hi: ['neck'],
    steps: [
      'Sit or stand tall with both shoulders relaxed.',
      'Tilt one ear toward the same shoulder.',
      'Rest that hand lightly on your head. Don’t pull. Let the weight of your hand do the work.',
    ],
    a: STAND_FRONT,
    b: pose(STAND_FRONT, { h: [114, 44], re: [124, 44], rh: [114, 30], le: [84, 88], lh: [80, 114] }),
  },
  {
    id: 'wrist', name: 'Forearm & wrist stretch', position: 'standing', view: 'side', bilateral: true,
    muscles: ['forearms', 'biceps'],
    hi: ['rFore'],
    steps: [
      'Hold one arm straight out in front, palm facing away.',
      'With the other hand, gently pull your fingers back toward you.',
      'Keep the elbow straight. Feel it along the inside of the forearm.',
    ],
    a: STAND_SIDE,
    b: pose(STAND_SIDE, { re: [124, 62], rh: [148, 62], le: [118, 80], lh: [146, 54] }),
  },
  {
    id: 'twist', name: 'Lying spinal twist', position: 'lying', view: 'front', lying: true, bilateral: true,
    muscles: ['lowerBack', 'obliques', 'glutes'],
    hi: ['torsoL', 'pelvis'],
    steps: [
      'Lie on your back with your arms out in a T.',
      'Bring one knee to your chest, then let it fall across your body.',
      'Keep both shoulders on the floor. Turn your head the other way if that feels good.',
    ],
    a: pose(STAND_FRONT, { le: [76, 60], lh: [52, 58], re: [124, 60], rh: [148, 58] }),
    b: pose(STAND_FRONT, { h: [92, 40], le: [76, 60], lh: [52, 58], re: [124, 60], rh: [148, 58], rk: [86, 128], rf: [70, 148] }),
  },
  {
    id: 'sidebend', name: 'Standing side bend', position: 'standing', view: 'front', bilateral: true,
    muscles: ['obliques', 'lats'],
    hi: ['torsoU', 'torsoL'],
    steps: [
      'Stand with feet hip-width apart and reach both arms overhead.',
      'Hold one wrist and lean slowly to the opposite side.',
      'Keep your hips still and your chest facing forward.',
    ],
    a: pose(STAND_FRONT, { le: [90, 36], lh: [92, 12], re: [110, 36], rh: [108, 12] }),
    b: pose(STAND_FRONT, { n: [92, 60], h: [84, 43], le: [76, 40], lh: [70, 16], re: [98, 36], rh: [80, 16] }),
  },
  {
    id: 'downdog', name: 'Downward dog', position: 'kneeling', view: 'side', bilateral: false,
    muscles: ['calves', 'hamstrings', 'shoulders'],
    hi: ['rShin', 'lShin', 'rThigh', 'lThigh'],
    steps: [
      'Start in a high plank with your hands under your shoulders.',
      'Push your hips up and back into an upside-down V.',
      'Press your heels toward the floor and let your head hang between your arms.',
    ],
    a: { h: [158, 138], n: [144, 142], p: [100, 148], le: [144, 162], lh: [144, 180], re: [145, 162], rh: [145, 180], lk: [70, 164], lf: [40, 180], rk: [71, 164], rf: [41, 180] },
    b: { h: [138, 160], n: [128, 146], p: [96, 100], le: [138, 163], lh: [150, 180], re: [139, 163], rh: [151, 180], lk: [74, 140], lf: [54, 180], rk: [75, 140], rf: [55, 180] },
  },
  {
    id: 'kneelquad', name: 'Kneeling quad stretch', position: 'kneeling', view: 'side', bilateral: true,
    muscles: ['quads', 'hipFlexors'],
    hi: ['lThigh', 'pelvis'],
    steps: [
      'Kneel on one knee with the other foot flat in front. Pad the knee if needed.',
      'Reach back and hold the back foot, bringing it toward your glute.',
      'Tuck your hips under and keep your torso tall. Feel the front of the back thigh.',
    ],
    a: { h: [98, 60], n: [98, 78], p: [100, 130], le: [110, 104], lh: [126, 124], re: [110, 104], rh: [128, 126], rk: [130, 132], rf: [132, 180], lk: [98, 178], lf: [70, 180] },
    b: { h: [100, 60], n: [98, 78], p: [100, 130], le: [92, 106], lh: [88, 136], re: [110, 104], rh: [126, 124], rk: [130, 132], rf: [132, 180], lk: [98, 178], lf: [88, 138] },
  },
  {
    id: 'sidelunge', name: 'Wide-stance side lunge', position: 'standing', view: 'front', bilateral: true,
    muscles: ['adductors', 'hamstrings'],
    hi: ['lThigh', 'pelvis'],
    steps: [
      'Stand with your feet wide apart and toes pointing slightly out.',
      'Bend one knee and shift your weight over it, keeping the other leg straight.',
      'Keep your chest up and feel the stretch along the inner thigh of the straight leg.',
    ],
    a: { h: [100, 40], n: [100, 58], p: [100, 110], le: [88, 84], lh: [98, 96], re: [112, 84], rh: [102, 96], lk: [78, 148], lf: [64, 180], rk: [122, 148], rf: [136, 180] },
    b: { h: [114, 60], n: [114, 78], p: [116, 128], le: [102, 98], lh: [112, 100], re: [126, 98], rh: [116, 102], lk: [92, 154], lf: [68, 180], rk: [140, 152], rf: [134, 180] },
  },
  {
    id: 'wallbiceps', name: 'Wall biceps stretch', position: 'standing', view: 'side', bilateral: true,
    muscles: ['biceps', 'forearms', 'chest'],
    hi: ['rUpper', 'rFore'],
    steps: [
      'Stand side-on to a wall and place one palm on it behind you, fingers pointing back.',
      'Keep the arm straight at about shoulder height.',
      'Slowly turn your body away until you feel the front of the arm and chest stretch.',
    ],
    a: STAND_SIDE,
    b: pose(STAND_SIDE, { h: [104, 40], re: [86, 62], rh: [70, 64], le: [97, 84], lh: [96, 108] }),
  },
  {
    id: 'doorway', name: 'Doorway chest stretch', position: 'standing', view: 'front', bilateral: false,
    muscles: ['chest', 'shoulders'],
    hi: ['torsoU', 'lUpper', 'rUpper'],
    steps: [
      'Stand in a doorway and raise both arms to the sides with elbows bent at 90 degrees.',
      'Rest your forearms on the door frame.',
      'Step one foot forward and lean gently until you feel your chest open.',
    ],
    a: STAND_FRONT,
    b: pose(STAND_FRONT, { le: [78, 62], lh: [78, 36], re: [122, 62], rh: [122, 36] }),
  },
];

const POSITION_ORDER = { standing: 0, kneeling: 1, seated: 2, lying: 3 };
