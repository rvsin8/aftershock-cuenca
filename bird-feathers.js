import * as T from 'three'

// The narrow bright reflection moves from green to turquoise at grazing
// angles. Violetear gorget plates shift separately toward cobalt. Feather
// ridges and barbules stay attached to the surface in flight.
export function plumage(){
 return new T.ShaderMaterial({
   name:'Colibri coruscans · plumage',
   vertexColors:true,side:T.DoubleSide,
   uniforms:{skyHour:{value:0}},
   vertexShader:`
     #include <common>
     #include <skinning_pars_vertex>
     attribute vec3 plume;
     varying vec3 feather,ink,normalW,eye;
     void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 pos=modelMatrix*vec4(transformed,1.);
        eye=cameraPosition-pos.xyz;
        normalW=mat3(modelMatrix)*objectNormal;
        feather=plume;
        ink=color;
        gl_Position=projectionMatrix*viewMatrix*pos;
     }`,
   fragmentShader:`
     uniform float skyHour;
     varying vec3 feather,ink,normalW,eye;
     void main(){
       vec3 V=normalize(eye);
       vec3 N=normalize(normalW);
       if(dot(V,N)<0.)N=-N;
       float sunset=step(.5,skyHour)*(1.-step(1.5,skyHour));
       float blue=step(1.5,skyHour);
       vec3 L=normalize(mix(mix(vec3(-80.,104.,57.),vec3(31.,24.,94.),sunset),vec3(-67.,69.,61.),blue));
       vec3 H=normalize(L+V);
       float incidence=max(0.,dot(N,H));
       float front=max(0.,dot(N,V));
       float sheen=pow(1.-front,2.);
       float key=max(0.,dot(N,L));
       float diffuse=.43+.137*N.y+.59*key;
       vec3 warmth=mix(mix(vec3(1.),vec3(1.25,.813,.588),sunset),vec3(.33,.418,.652),blue);
       vec3 ambient=mix(mix(vec3(.45,.49,.493),vec3(.487,.387,.329),sunset),vec3(.255,.319,.431),blue);
       vec3 base=ink;
       vec3 shine=vec3(0.);
       float kind=feather.z;
       float u=feather.x,v=feather.y;
       float ridges=abs(u);
       float grain=.162*sin(103.*v+22.*ridges+.72*sin(19.*v))
                  +.108*sin(155.*v+32.*ridges-1.7*sin(11.*v));
       // Fade sub-pixel marks before they flicker on a moving wing.
       float du=fwidth(u),dv=fwidth(v);
       float trace=1.-smoothstep(1.37,5.8,max(dv*61.,du*13.));
       if(kind>.5&&kind<3.5){
          float shaft=1.-smoothstep(.018,.115,abs(u));
          float barb=1.+trace*(grain+.236*shaft);
          float twinkle=1.-smoothstep(.63,4.2,max(du*4.51,dv*6.6));
          float sparkle=.56+.44*twinkle*sin(12.3*u+17.7*v+1.47*sin(4.4*u-7.9*v));
          float grainHue=pow(sparkle,5.);
          float broad=clamp(1.-.79*incidence-.21*front,0.,1.);
          float film=smoothstep(.09,.81,broad+.15*trace*grain);
          float glint=pow(incidence,15.)*.49+.106*front+.098*sheen;
          if(kind<1.5){
            base=mix(base*vec3(1.116,1.035,.739),base*vec3(.381,1.042,1.67),film);
            shine=mix(vec3(.367,.658,.109),vec3(.016,.416,.598),film)*glint*(.53+.58*sparkle);
            shine+=vec3(.094,.319,.211)*grainHue*incidence*trace;
          }else if(kind<2.5){
            base=mix(base*vec3(1.26,.801,1.31),base*vec3(.37,1.47,1.26),film);
            shine=mix(vec3(.42,.175,.975),vec3(.041,.366,.977),film)*(.06+glint);
            shine*=.4+.59*sparkle+.91*grainHue;
          }else{
            shine=vec3(.125,.099,.163)*glint+vec3(.237,.173,.118)*shaft*.193;
            shine+=trace*vec3(.147,.131,.09)*pow(ridges,7.)*.314;
            base*=.88+.3*smoothstep(.01,.96,v);
          }
          base*=barb;
          shine*=barb;
       }else if(kind>6.5){
          // Narrow sepals transmit light through the tips and edges.
          float back=max(0.,-dot(N,L));
          float thread=cos(25.5*u+.81*sin(7.*v+3.*u));
          float mask=1.-smoothstep(.05,.24,du);
          base*=.955+.084*mask*thread+.28*smoothstep(.78,.99,ridges);
          base+=ink*vec3(.22,.39,.21)*back;
          shine=vec3(.22,.092,.069)*(.124*v+.41*pow(incidence,16.));
       }else if(kind>5.5){
          // A pale midrib with paired, slightly curved secondary veins.
          float phase=6.8*v-1.4*ridges+.57*u*u+.069*u;
          float veins=1.-smoothstep(.025,.102,abs(fract(phase+.5)-.5));
          float mid=1.-smoothstep(.012,.063,ridges);
          float mask=1.-smoothstep(.04,.18,dv+du*.4);
          base*=.94+.074*cos(6.283*phase)*mask+.065*sheen;
          base+=ink*vec3(.5,.37,.22)*max(0.,-dot(N,L));
          shine=vec3(.149,.186,.036)*mask*(mid*.63+veins*.18);
          shine+=vec3(.215,.258,.136)*pow(incidence,18.)*.39;
       }else if(kind>4.5){
          vec3 r=reflect(-V,N);
          float glimmer=pow(max(0.,dot(r,normalize(vec3(.29,.895,.394)))),23.);
          shine=vec3(.55,.865,1.)*(.172*smoothstep(.1,.75,r.y)+1.48*glimmer)+vec3(.99)*pow(incidence,45.);
       }else if(kind>3.5){
          shine=vec3(.28,.36,.418)*(.42*pow(incidence,18.)+.097*sheen);
       }
       vec3 surface=base*(ambient*(.96+.277*N.y)+warmth*.663*key);
       surface+=shine*mix(vec3(1.),vec3(.312,.443,.627),blue)*(.68+.32*diffuse);
       gl_FragColor=vec4(surface,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}
