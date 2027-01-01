// Large models used by the six interiors. Source GLBs remain available
// for classic.html, unsupported browsers and interrupted transfers.
export const roomPacks=[
  'guardian-regalia/dress-balance','guardian-regalia/dress-water','guardian-regalia/dress-shadow',
  'guardian-regalia/dress-fire','guardian-regalia/dress-strata','guardian-regalia/dress-sift',
  'shrine-vistas/gatehouses',
  'shrine-vistas/awaken-balance','shrine-vistas/awaken-shadow','shrine-vistas/awaken-sift',
  'shrine-vistas/awaken-water','shrine-vistas/awaken-fire','shrine-vistas/awaken-strata',
  'shrine-vistas/vista-balance','shrine-vistas/vista-water','shrine-vistas/vista-shadow',
  'shrine-vistas/vista-fire','shrine-vistas/vista-strata','shrine-vistas/vista-sift',
  'keeper-court/shadow','keeper-court/sift','keeper-court/strata',
  'keeper-court/fire','keeper-court/balance','keeper-court/water',
  'balance-temple-v08','heritage/balance-deity',
  'adventure/balance-mechanisms-v01','adventure/balance-onboarding-v01',
  'adventure/twin-shadow-v02','adventure/moon-sanctum-v01','adventure/moon-courts-v03',
  'heritage/water-deity','heritage/water-deity-halo-v03','adventure/water-deity-lod-v01',
  'adventure/mumu-water-parcel','adventure/water-courts-v02','adventure/water-devices-v02',
  'adventure/sift-architecture-v01','adventure/sift-thresholds-v01',
  'fire-temple/fracture-static-v04','fire-temple/foundry-static-v04',
  'fire-temple/steam-static-v03','fire-temple/sanctum-static-v03','fire-temple/sanctum-guardian-v01',
  'chronicle-temple/guardian-v02','adventure/chronicle-court-v01','adventure/chronicle-evidence-v01',
  'adventure/chronicle-portal-v01','adventure/chronicle-shaft-v02','adventure/archive-hall-v01',
  'adventure/strata-inlays-v01','adventure/panel-workshop-v01'
];
export const packName=id=>id.split('/').at(-1)+'.bin';
