import * as T from 'three'
import { texture } from './metal.js'

// Red is width coverage, green is travel from the nearest branch root.
export function faults() {
  let seed = 2175
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const map = texture((c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, 512, 512)
    c.lineCap = 'round'
    function ray(x, y, a, n, w, t) {
      const start = a
      for (let j = 0; j < n; j++) {
        a += (rand() - 0.5) * 1.12 + (start - a) * 0.22
        const l = rand() * 6 + 3,
          b = x + Math.cos(a) * l,
          d = y + Math.sin(a) * l
        c.strokeStyle = 'rgb(255,' + Math.min(255, Math.round(t * 0.9)) + ',0)'
        c.lineWidth = w * (1 - (0.82 * j) / n)
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(b, d)
        c.stroke()
        if (w > 1 && rand() < 0.154)
          ray(b, d, a + (rand() > 0.5 ? 1 : -1) * 0.92, 5 + rand() * 12, w * 0.48, t)
        x = b
        y = d
        t += l
      }
    }
    for (let k = 0; k < 15; k++) ray(256, 256, k * 0.419, 39, 1.3 + rand() * 2.2, 0)
  })
  map.colorSpace = T.NoColorSpace
  return map
}
export function scars(target) {
  const u = (target.uniforms = {
    wear: { value: new T.Vector4() },
    faults: { value: target.network },
    dents: { value: Array.from({ length: 4 }, () => new T.Vector4()) },
    response: { value: new T.Vector4() },
    innerTint: { value: new T.Color(target.m.inner || target.m.color) },
    finishType: { value: 0 },
    hotCut: { value: 0 },
  })
  target.strain = u.wear.value
  target.mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    const head = `
    varying vec3 posStock;
    varying float interior;
    uniform vec4 wear,response,dents[4];
    uniform float finishType,hotCut;
    uniform vec3 innerTint;
    `
    shader.vertexShader =
      head +
      'attribute vec3 stock;attribute float insideFace;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      posStock=stock;
      interior=insideFace;
      for(int j=0;j<4;j++){
        vec3 axis=dents[j].xyz;
        vec3 rel=stock-axis;
        float falloff=exp(-6.2*dot(rel,rel));
        float bend=dents[j].w*(.025+.16*response.x)*falloff;
        transformed-=axis*bend;
        transformed.xz+=bend*rel.xz*.77;
      }
      transformed.xz*=1.+response.x*wear.w*.045*cos(stock.y*9.);
      `,
      )
    shader.fragmentShader =
      head +
      'uniform sampler2D faults;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 p=posStock;
      float mark=0., groove=0., lip=0.;
      for(int j=0;j<4;j++){
        vec3 q=p-dents[j].xyz;
        float energy=dents[j].w;
        vec2 plane=vec2(q.x-.62*q.z,q.y+.7*q.z);
        vec2 f=texture2D(faults,clamp(.5+plane*.248,.002,.998)).rg;
        float radial=length(q);
        mark=max(mark,f.r*energy*smoothstep(f.g,f.g+.08,wear.w*(.98+.82*response.y)+.13)*(1.-smoothstep(.2,2.4,radial)));
        float cut=j==1?length(vec2(plane.x,plane.y*.09)):j==2?length(plane):radial;
        float width=j==1?.035:j==2?.11:.32;
        float edge=abs(cut-width);
        float mask=energy*(1.-smoothstep(.72,1.16,radial));
        groove=max(groove,(1.-smoothstep(.0,width,cut))*mask*(j==1||j==2?.98:.41));
        lip=max(lip,(1.-smoothstep(0.,.024,edge))*mask);
      }
      float grain=fract(sin(dot(floor(p*53.),vec3(19.15,33.18,7.2)))*1437.89);
      float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.);
      diffuseColor.rgb*=1.-min(.94,max(groove,.96*mark));
      diffuseColor.rgb+=lip*(.16+.42*response.x)*vec3(1.,.79,.54);
      diffuseColor.rgb*=1.-response.w*.32*grain;
      if(response.y>.85 && response.w<.1) {
        float facet=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.6);
        totalEmissiveRadiance+=diffuseColor.rgb*(facet*.8+.07);
      }
      if(interior>.5){
        float depth=length(p);
        float core=(1.-smoothstep(.65,1.08,depth))*step(1.5,interior);
        vec3 fresh=mix(diffuseColor.rgb,innerTint*(.72+grain*.2),core);
        diffuseColor.rgb=fresh;
        totalEmissiveRadiance+=innerTint*core*.32;
      }
      if(response.z>.01) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.83,.94),response.z*(.25+grain*.47+rim*.27));
      if(finishType==3.||finishType==8.)diffuseColor.rgb*=1.+.45*sin(vec3(0.,2.,4.)+p.y*4.+rim*5.);
      if(finishType==1.)totalEmissiveRadiance+=vec3(.84,.12,.02)*(rim+mark);
      if(finishType==5.)totalEmissiveRadiance+=vec3(.95,.05,.22)*(mark+step(.5,interior)*.57);
      totalEmissiveRadiance+=vec3(1.,.23,.04)*hotCut*groove*2.;
      `,
      )
  }
}
export function appearance(target, type, t) {
  const { m, mat, profile: p, uniforms: u } = target
  mat.color.setHex(
    [0xede6de, 0xff682f, 0xaceaff, m.color, 0xffb313, 0xbc3244, 0x6a8fae, 0xc0ad9d, 0xc6efff][type] ??
      m.color,
  )
  mat.metalness = [0, 4, 6].includes(type)
    ? 0.97
    : m.metal || m.kind === 'field'
      ? 0.79
      : p.glass
        ? 0.4
        : 0.13
  mat.roughness = type === 0 || type === 3 ? 0.085 : p.ice ? 0.4 : type === 4 ? 0.18 : m.rough * 0.86
  if (m.i === 15 && type < 0) mat.color.setHSL(0.52 + 0.06 * Math.sin(t * 2), 0.53, 0.81)
  mat.emissive.copy(mat.color)
  mat.emissiveIntensity =
    (m.kind === 'hot' ? 0.33 : m.i >= 19 && m.kind === 'field' ? 0.22 + 0.1 * Math.sin(t * 4) : 0.016) +
    target.flash * m.heat * 0.072
  if (type === 1 || type === 5) mat.emissiveIntensity += 0.25 + 0.13 * Math.sin(7 * t)
  u.response.value.set(p.plastic, p.brittle, p.ice ? 1 : 0, m.kind === 'stone' ? 1 : 0)
  u.finishType.value = type
  u.hotCut.value = target.hotCut
}
