// A real scan as paper under a moving light. The relief comes from the brightness of the scan; `flat` brings back its true colours.
import * as THREE from 'three';

export function paper(image, W, H, look) {
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(1); gl.setSize(W, H, false); gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  const map = new THREE.Texture(image); map.colorSpace = THREE.NoColorSpace; map.anisotropy = gl.capabilities.getMaxAnisotropy(); map.needsUpdate = true;
  const ratio = image.height / image.width, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, W / H, 0.01, 50);
  const u = { map: { value: map }, px: { value: new THREE.Vector2(1.6 / image.width, 1.6 / image.height) }, light: { value: new THREE.Vector3() }, flatten: { value: 0 }, focus: { value: new THREE.Vector4(0, 0, 1, 1) }, shade: { value: 0 },
    ambient: { value: look.ambient }, power: { value: look.power }, relief: { value: look.relief }, warm: { value: look.warm }, cool: { value: look.cool } };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(1, ratio), new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: 'varying vec2 v; varying vec3 w; void main(){v=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec2 v; varying vec3 w; uniform sampler2D map; uniform vec2 px; uniform vec3 light,warm,cool; uniform vec4 focus; uniform float flatten,shade,ambient,power,relief;
    float h(vec2 q){return dot(texture2D(map,q,.6).rgb,vec3(.3,.5,.2));}
    void main(){
      vec3 c=texture2D(map,v).rgb, n=normalize(vec3(-(h(v+vec2(px.x,0.))-h(v-vec2(px.x,0.)))*relief,-(h(v+vec2(0.,px.y))-h(v-vec2(0.,px.y)))*relief,1.)), l=light-w; float d=length(l);
      vec3 lit=c*(ambient*cool+max(dot(n,l/d),0.)*power*1.55/(1.+pow(d/.34,2.))*warm); lit=1.-exp(-lit*1.7);
      vec3 o=mix(lit,c,flatten); vec2 e=(w.xy-focus.xy)/focus.zw; o*=1.-shade*smoothstep(.75,1.5,length(e)); gl_FragColor=vec4(o,1.);
    }` })));
  
  return {
    canvas: gl.domElement, ratio,
    /** Rectangle of the whole sheet on a 1920 screen, seen straight from distance z above x, y. */
    rect: (x, y, z) => { const s = 540 / (z * Math.tan((17 * Math.PI) / 180)); return [960 + (-0.5 - x) * s, 540 - (ratio / 2 - y) * s, s, s * ratio]; },
    draw: ({ eye, look: to, light, flat = 0, shade = 0, focus }) => {
      camera.position.set(...eye); camera.lookAt(...to); u.light.value.set(...light); u.flatten.value = flat; u.shade.value = shade; if (focus) u.focus.value.set(...focus);
      gl.render(scene, camera); return gl.domElement;
    },
  };
}
