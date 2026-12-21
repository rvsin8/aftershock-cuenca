import * as THREE from 'three';

// One repeating microdetail atlas. R and G are independent grain samples, B
// gives the large-scale variations in hide and skin, A is an Oxford weave.
// Mip maps average away the actual threads when the hands are at full reach.
function grainMap() {
  const n = 256, pixels = new Uint8Array(n*n*4);
  let state = 94642;
  const rand = () => ((state = Math.imul(state,1664525) + 1013904223 >>> 0) / 4294967296);
  const field = Float32Array.from({length:n*n}, rand);
  const noise = (u,v,f) => {
    let x = u * f/n, y = v * f/n;
    const i = Math.floor(x), j = Math.floor(y);
    x -= i; y -= j;
    x *= x * (3 - 2*x);
    y *= y * (3 - 2*y);
    const s = (i,j) => field[(i&(f-1)) + n*(j&(f-1))];
    return (1-y)*((1-x)*s(i,j) + x*s(i+1,j)) + y*((1-x)*s(i,j+1) + x*s(i+1,j+1));
  };
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const at = (x+y*n)*4;
    pixels[at] = 256 * rand();
    pixels[at+1] = 256 * rand();
    pixels[at+2] = 255*( .42*noise(x,y,8) + .28*noise(x,y,16) + .17*noise(x,y,32) + .13*noise(x,y,64) );
    const i = x%8, j = y%8;
    const thread = ((i<4) === (j<4)) ? i%4 : j%4;
    pixels[at+3] = (thread === 1 ? 217 : thread === 0 ? 51 : thread === 2 ? 187 : 79) + rand()*34;
  }
  const texture = new THREE.DataTexture(pixels, n, n);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export const LINEN=0, SKIN=1, LEATHER=2, METAL=3, DIAL=4, POLISH=5, HAIR=6, TWILL=7, WOVEN=8;
let grain;
export function castSurface() {
  const surface = new THREE.MeshPhongMaterial({
    vertexColors: true, specular: 0x161719, shininess: 17, emissive: 0x060404,
  });
  // Use bind-space UVs, so the patterns stay attached as the fingers bend.
  const dust = {value:0};
  surface.userData.dust = dust;
  grain ??= grainMap();
  surface.onBeforeCompile = shader => {
    shader.uniforms.weftAtlas = {value:grain};
    shader.uniforms.ash = dust;
    shader.vertexShader = 'attribute vec3 textile; varying vec3 vTextile;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vTextile = textile;');
    shader.fragmentShader = 'uniform sampler2D weftAtlas; uniform float ash; varying vec3 vTextile;\n' + shader.fragmentShader
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec2 p = vTextile.xy;
        float id = vTextile.z;
        vec4 detail = texture2D(weftAtlas, p*.0068) - .5;
        vec4 grain = texture2D(weftAtlas, p*.0037 + vec2(.481,.731)) - .5;
        vec3 toEye = normalize(vViewPosition);
        float side = 1. - clamp(dot(normal, toEye), 0., 1.);
        float grazing = side*side;
        float glint = .025;
        float hardness = 22.;
        float surfaceDust = ash * (max(0.,grain.b-.055) * .78 + max(0.,grain.g-.35)*.34);
        float jitter = .041;
        if (id < .5 || id > 6.5) {
          // Trouser twill, handwoven wrist braid, and cotton sleeves.
          float warp = id > 7.5 ? .54 : .23;
          float thread = detail.a * .33 + grain.a * warp;
          diffuseColor.rgb *= 1. + thread + .24*detail.r + .21*grain.b;
          if (id > 6.5 && id < 7.5) {
            diffuseColor.rgb *= 1. + .39*detail.b + .28*grain.g;
            surfaceDust *= .42;
          } else if (id < .5) {
            diffuseColor.rgb *= 1. + .077*grain.g;
          }
          totalEmissiveRadiance += grazing * (vec3(.022,.025,.032) + diffuseColor.rgb * .22);
          jitter = .125;
          hardness = 8.;
          glint = .012;
        } else if (id < 1.5) {
          // Subtle flushed knuckles, mottled undertone and open pores.
          diffuseColor.rgb *= 1. + .19*detail.r + .16*grain.r + vec3(.20,.41,.52)*detail.b;
          diffuseColor.rgb *= 1. - vec3(.31,.35,.29)*smoothstep(.28,.45,grain.b);
          totalEmissiveRadiance += vec3(.042,.012,.006) * (.24 + grazing);
          glint = .031;
          jitter = .075;
          hardness = 26.;
        } else if (id < 2.5) {
          diffuseColor.rgb *= 1. + .55*detail.b + .58*grain.g + .33*detail.r;
          jitter = .16;
          glint = .044;
          hardness = 34.;
        } else if (id < 3.5) {
          glint = .22;
          hardness = 76.;
          jitter = .012;
          surfaceDust *= .12;
        } else if (id < 4.5) {
          jitter = .003;
          glint = .035;
          hardness = 52.;
          surfaceDust = 0.;
        } else if (id < 5.5) {
          glint = .064;
          jitter = .026;
          hardness = 38.;
        } else {
          jitter = .21;
          glint = .02;
          diffuseColor.rgb *= 1. + .53*grain.g;
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.53,.43,.32), surfaceDust);
        normal = normalize(normal + jitter*vec3(detail.g+grain.r,detail.r-grain.g,grain.a));
      `)
      .replace('#include <lights_phong_fragment>', `
        #include <lights_phong_fragment>
        material.specularColor = vec3(glint);
        material.specularShininess = hardness;
      `)
      .replace('#include <envmap_fragment>', `
        #include <envmap_fragment>
        if (id>2.5 && id<4.5) {
          // Sky and window strips reflected in the crystal and steel bevel.
          vec3 r = reflect(-toEye,normal);
          float horizon = dot(r,vec3(.32,.82,-.32));
          vec3 room = mix(vec3(.075,.05,.034),vec3(.54,.68,.81),smoothstep(-.08,.11,horizon));
          room += vec3(1.,.93,.8)*.56*smoothstep(.62,.68,horizon);
          room *= 1. - .71*smoothstep(.04,.069,abs(horizon-.42)) * (1. - smoothstep(.08,.14,abs(horizon-.42)));
          room += vec3(1.,.94,.83)*.76*(1.-smoothstep(.006,.048,abs(horizon-.12)));
          if (id<3.5) outgoingLight = outgoingLight*.36 + room*diffuseColor.rgb*(.98+grazing);
          else outgoingLight += room*(.053+.14*grazing);
        }
      `);
  };
  return surface;
}
