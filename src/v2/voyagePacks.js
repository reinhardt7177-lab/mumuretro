// All paths are relative to the game root. Each gzip member contains one
// complete, unmodified, self-contained GLB. Keep classic.html on its own loader.
export const voyageModels=[
 'assets/models/starsail-v04.glb',
 ...['navigator-v04','props-v02','flight-kit-v01'].map(name=>'assets/characters/sky-navigator/'+name+'.glb'),
 ...['armory','buds','crossings','dispatch','duelling-deck','grove','headwaters','lodge',
     'lumira','rime','tern','thaw','wharf','wildlife','wind-post'].map(name=>'assets/v2/'+name+'.glb')
];
export const voyagePack=file=>'assets/v2/voyage/'+file.split('/').pop().replace(/\.glb$/,'.bin');
