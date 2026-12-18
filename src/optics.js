import * as T from 'three'
// HDR colour and depth are resolved together. Tap radius grows only behind the
// tooling. A shallow contact occlusion and local highlight bleed share the taps.
export class Optics {
  constructor() {
    const rt = (this.rt = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(1, 1),
      samples: 2,
    }))
    this.scene = new T.Scene()
    this.camera = new T.Camera()
    this.shader = new T.ShaderMaterial({
      uniforms: {
        colorTex: { value: rt.texture },
        depthTex: { value: rt.depthTexture },
        stepUV: { value: new T.Vector2() },
        heat: { value: 0 },
        bloom: { value: 1 },
        range: { value: new T.Vector3() },
      },
      vertexShader: `varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform sampler2D colorTex,depthTex;
   uniform vec2 stepUV;
   uniform vec3 range;
   uniform float heat,bloom;
   varying vec2 coord;
   float viewDepth(vec2 uv){
    float z=texture2D(depthTex,uv).r;
    return (range.x*range.y)/(range.y-z*(range.y-range.x));
   }
   void main(){
    float d=viewDepth(coord);
    float blur=smoothstep(2.,6.,d-range.z);
    vec3 col=texture2D(colorTex,coord+heat*.0017*sin(coord.yx*115.+range.z)*smoothstep(0.,2.,d-range.z)).rgb;
    vec3 bright=vec3(0.),smoothColor=vec3(0.);
    float shade=0.;
    vec2 offset=vec2(1.,0.);
    for(int i=0;i<12;i++){
      offset=mat2(-.73737,-.67549,.67549,-.73737)*offset;
      vec2 uv=coord+stepUV*offset*(1.+float(i)*.56);
      float delta=d-viewDepth(uv);
      shade+=smoothstep(.011,.09,delta)*(1.-smoothstep(.14,.55,delta));
      vec3 sampleCol=texture2D(colorTex,uv).rgb;
      bright+=max(vec3(0.),min(sampleCol,vec3(10.))-1.55);
      smoothColor+=sampleCol;
    }
    col=mix(col,smoothColor/12.,blur*.84);
    col*=1.-min(.47,shade*.083);
    col+=bright*.036*bloom;
    col*=1.-blur*.25;
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    gl_FragColor.rgb=max(vec3(.006),(gl_FragColor.rgb-.18)*1.036+.18);
    #include <colorspace_fragment>
   }`,
      depthWrite: false,
      depthTest: false,
    })
    const plane = new T.Mesh(new T.PlaneGeometry(2, 2), this.shader)
    plane.frustumCulled = false
    this.scene.add(plane)
  }
  draw(renderer, scene, camera, intensity) {
    const u = this.shader.uniforms,
      { width: w, height: h } = renderer.domElement
    if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h)
    u.range.value.set(camera.near, camera.far, camera.position.length())
    u.stepUV.value.set(0.77 / w, 0.77 / h)
    u.bloom.value = intensity
    renderer.setRenderTarget(this.rt)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(this.scene, this.camera)
  }
}
