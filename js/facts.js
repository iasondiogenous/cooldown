/* Cooldown — sourced research facts shown under the timer.
   muscles: [] = general fact, shown when no muscle-specific fact matches.
   Wording is deliberately cautious: associations are labelled as such. */

const FACTS = [
  {
    id: 'rom-meta', muscles: [],
    text: 'Regular stretching reliably improves range of motion. Across 77 studies, static holds like these gave some of the biggest gains.',
    cite: 'Konrad et al., 2024 · J Sport Health Sci',
    url: 'https://doi.org/10.1016/j.jshs.2023.06.002',
  },
  {
    id: 'hold-30', muscles: ['hamstrings'],
    text: 'Holding a hamstring stretch for 30 seconds improved flexibility as much as 60 seconds over six weeks.',
    cite: 'Bandy et al., 1997 · Physical Therapy',
    url: 'https://pubmed.ncbi.nlm.nih.gov/9327823/',
  },
  {
    id: 'hold-15', muscles: [],
    text: 'Holds of 30 seconds or more improved flexibility; 15-second holds did not do much better than no stretching.',
    cite: 'Bandy & Irion, 1994 · Physical Therapy',
    url: 'https://pubmed.ncbi.nlm.nih.gov/8066111/',
  },
  {
    id: 'soccer', muscles: ['hamstrings', 'quads'],
    text: 'Pro soccer players with tighter hamstrings or quads before the season were more likely to strain those muscles.',
    cite: 'Witvrouw et al., 2003 · Am J Sports Med',
    url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Witvrouw+2003+muscle+flexibility+risk+factor+soccer',
  },
  {
    id: 'mortality', muscles: [],
    text: 'In 3,139 middle-aged adults followed for about 13 years, low body flexibility was linked to higher mortality. It’s a link, not proof that stretching adds years.',
    cite: 'Araújo et al., 2024 · Scand J Med Sci Sports',
    url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Ara%C3%BAjo+2024+reduced+body+flexibility+poor+survival',
  },
  {
    id: 'vascular', muscles: ['calves', 'quads', 'hamstrings'],
    text: '12 weeks of leg stretching, five days a week, improved blood-vessel function and reduced arterial stiffness, even in the arms.',
    cite: 'Bisconti et al., 2020 · J Physiol',
    url: 'https://doi.org/10.1113/JP279866',
  },
  {
    id: 'neck', muscles: ['neck', 'upperBack', 'shoulders'],
    text: 'Office workers with chronic neck pain who did neck and shoulder stretches for four weeks had less pain and better neck function.',
    cite: 'Tunwattanapong et al., 2016 · Clin Rehabil',
    url: 'https://pubmed.ncbi.nlm.nih.gov/25780258/',
  },
  {
    id: 'lowback', muscles: ['lowerBack', 'glutes', 'obliques'],
    text: 'For chronic low back pain, tailored exercise programs that include stretching improved pain and function.',
    cite: 'Hayden et al., 2005 · Ann Intern Med',
    url: 'https://pubmed.ncbi.nlm.nih.gov/15867410/',
  },
  {
    id: 'strength', muscles: [],
    text: 'In injury-prevention trials, stretching alone didn’t cut sports injuries but strength training did, by about two-thirds. Stretch for mobility, and keep lifting.',
    cite: 'Lauersen et al., 2014 · Br J Sports Med',
    url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Lauersen+2014+effectiveness+exercise+interventions+prevent+sports+injuries',
  },
  {
    id: 'timing', muscles: [],
    text: 'Long static holds right before exercise can slightly reduce performance. After the workout is the low-risk time for them.',
    cite: 'Behm et al., 2016 · Appl Physiol Nutr Metab',
    url: 'https://pubmed.ncbi.nlm.nih.gov/?term=Behm+2016+acute+effects+muscle+stretching+physical+performance+injury+incidence',
  },
  {
    id: 'strength-rom', muscles: ['chest', 'biceps', 'triceps', 'lats', 'forearms'],
    text: 'Full-range strength training improved flexibility about as much as stretching. Stretching and lifting work together.',
    cite: 'Afonso et al., 2021 · Healthcare',
    url: 'https://doi.org/10.3390/healthcare9040427',
  },
  {
    id: 'soreness', muscles: [],
    text: 'Stretching barely reduces next-day soreness. Its payoff is mobility, so judge it by how freely you move, not how sore you feel.',
    cite: 'Herbert et al., 2011 · Cochrane Review',
    url: 'https://doi.org/10.1002/14651858.CD004577.pub3',
  },
];
