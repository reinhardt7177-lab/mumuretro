import * as THREE from 'three';

const textureDirectory = 'assets/textures/starsail/';

export async function loadSpacePaint() {
  const loader = new THREE.TextureLoader();
  async function load(file, colour, fallback) {
    let map;
    try {
      map = await loader.loadAsync(textureDirectory + file);
    } catch {
      map = new THREE.DataTexture(new Uint8Array([...fallback, 255]), 1, 1);
      map.needsUpdate = true;
    }
    if (colour) map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    return map;
  }
  const [sky, land, cloud] = await Promise.all([
    load('pilgrim-nebula.jpg', true, [15, 24, 42]),
    load('mumu-orbit.jpg', true, [51, 118, 132]),
    load('mumu-clouds.jpg', false, [0, 0, 0]),
  ]);
  return { sky, land, cloud };
}

function starField() {
  const geometry = new THREE.BufferGeometry(), positions = [], colours = [], sizes = [];
  let seed = 48021;
  const next = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const tints = [0xb6cddd, 0xd4d7cf, 0xffdab0, 0xa7bebf];
  const colour = new THREE.Color();
  for (let i = 0; i < 2700; i++) {
    const a = next() * Math.PI * 2, h = 2 * next() - 1, r = Math.sqrt(1 - h * h);
    const prominence = Math.pow(next(), 5);
    positions.push(145 * r * Math.cos(a), 145 * h, 145 * r * Math.sin(a));
    colour.setHex(tints[Math.floor(next() * tints.length)]).multiplyScalar(.25 + prominence * 1.05);
    colours.push(colour.r, colour.g, colour.b);
    sizes.push(1.65 + 3.15 * prominence);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float size; varying vec3 tint;
      void main(){tint=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size;}`,
    fragmentShader: `varying vec3 tint;void main(){
      float d=2.*length(gl_PointCoord-.5);
      float alpha=exp(-6.2*d*d)*(1.-smoothstep(.70,1.,d));
      gl_FragColor=vec4(tint,alpha);
      #include <colorspace_fragment>
    }`,
  });
  material.userData.outlineParameters = {visible:false};
  const stars = new THREE.Points(geometry, material);
  stars.name = '별바다의 별빛';stars.userData.sky = true;
  return stars;
}

export function buildSpaceVista(scene, paint) {
  paint.sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = paint.sky;
  const sky = starField();
  scene.add(sky);
  const material = new THREE.ShaderMaterial({
    uniforms: { landMap:{value:paint.land}, cloudMap:{value:paint.cloud}, cloudTurn:{value:0} },
    vertexShader: `
      varying vec2 orbitUV; varying vec3 surface; varying vec3 world;
      void main() {
        orbitUV=uv;surface=normalize(position);
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec2 orbitUV; varying vec3 surface; varying vec3 world;
      uniform sampler2D landMap,cloudMap;uniform float cloudTurn;
      void main() {
        vec3 n=normalize(surface),sun=normalize(vec3(-.90,.45,.52)),view=normalize(cameraPosition-world);
        float lit=dot(n,sun),day=smoothstep(-.13,.82,lit);
        vec2 uv=vec2(orbitUV.x+.09,orbitUV.y);
        vec3 land=texture2D(landMap,uv).rgb;
        vec2 flow=uv+vec2(cloudTurn,0.);
        float cloud=texture2D(cloudMap,flow).r;
        float shadow=texture2D(cloudMap,flow+vec2(.0025,.0015)).r;
        vec3 ground=land*(1.-.29*shadow);
        float edgeLight=pow(1.-max(0.,dot(n,view)),3.8);
        vec3 albedo=mix(ground,vec3(.78,.83,.79),cloud*.91);
        vec3 rgb=albedo*(.10+.98*day)+vec3(.008,.014,.027)*(1.-day);
        float sea=smoothstep(.0,.11,land.b-land.r)*(1.-cloud);
        rgb+=vec3(.52,.55,.43)*pow(max(0.,dot(reflect(-sun,n),view)),45.)*sea*.38;
        rgb+=vec3(.16,.40,.46)*edgeLight*(.14+.86*day);
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  material.userData.outlineParameters={visible:false};
  const planet=new THREE.Mesh(new THREE.SphereGeometry(9,64,40),material);
  planet.position.set(-27,1,-65);planet.userData.sky=true;planet.name='무무 행성 — 바다·대륙·구름';
  scene.add(planet);
  const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(9.16,48,32),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,
    vertexShader:`varying vec3 n,v;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec3 n,v;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(v))),4.);gl_FragColor=vec4(.19,.54,.67,rim*.41);}`,
  }));
  atmosphere.material.userData.outlineParameters={visible:false};
  atmosphere.position.copy(planet.position);atmosphere.userData.sky=true;scene.add(atmosphere);
  return {sky,planet,update(dt){material.uniforms.cloudTurn.value=(material.uniforms.cloudTurn.value+dt*.00031)%1;}};
}
