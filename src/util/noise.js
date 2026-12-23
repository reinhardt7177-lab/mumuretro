import {core} from '../sphere/TerrainCore.js';

// 씨앗이 고정된 3D 노이즈를 옥타브만큼 겹친다. 대략 [-1, 1].
// 위경도 대신 단위 방향벡터를 넣어야 극점에서 뭉치거나 경도 0/360에서 끊기지 않는다.
export const fbm=(x,y,z,octaves=4,lacunarity=2,gain=.5)=>core.fbm(x,y,z,octaves,lacunarity,gain);
