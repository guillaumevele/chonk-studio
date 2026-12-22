// A separate edition of the same recording. Apply pigments to the world
// alone. Reticles, instruments, portraits and text keep their native colours.
export function press(T,renderer){
  const sheet=new T.WebGLRenderTarget(960,600,{samples:2});
  sheet.texture.colorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{plate:{value:sheet.texture}},depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D plate; varying vec2 p;
      float grain(vec2 q){
        vec3 s=fract(q.xyx*vec3(.1031,.103,.0973));
        s+=dot(s,s.yzx+33.33);return fract((s.x+s.y)*s.z);
      }
      void main(){
        vec2 xy=gl_FragCoord.xy;
        // A stationary fibre pattern: no crawling noise during camera pans.
        float fibre=grain(floor(xy))-.5;
        float pulp=grain(floor(xy*vec2(.17,.95)))-.5;
        vec3 c=pow(texture2D(plate,p).rgb,vec3(.46));
        float v=dot(c,vec3(.25,.62,.13));
        float tone=clamp(v*1.14-.045,0.,1.);
        float hatch=sin(.91*xy.x+1.68*xy.y+.36*pulp);
        float plateTone=floor(7.*tone+.5+.085*hatch+.10*fibre)/7.;
        float t=mix(tone,plateTone,.76);
        vec3 paper=vec3(1.,.925,.765),indigo=vec3(.061,.108,.188);
        vec3 sea=mix(indigo,vec3(.13,.41,.49),smoothstep(.07,.55,t));
        sea=mix(sea,paper,smoothstep(.43,1.14,t));
        vec3 leaf=mix(indigo,vec3(.35,.52,.345),smoothstep(.09,.66,t));
        leaf=mix(leaf,paper,smoothstep(.5,.91,t));
        vec3 vermilion=mix(vec3(.23,.075,.105),vec3(.925,.267,.146),smoothstep(.08,.57,t));
        vermilion=mix(vermilion,paper,smoothstep(.43,.98,t));
        vec3 neutral=mix(indigo,paper,smoothstep(.06,.98,t));
        vec3 ink=mix(neutral,sea,smoothstep(.005,.145,c.b-c.r));
        ink=mix(ink,leaf,smoothstep(.02,.18,c.g-max(c.r,c.b)));
        ink=mix(ink,vermilion,smoothstep(.014,.19,c.r-c.b));
        // Keep saturated amber and turquoise navigation signals readable.
        float amber=smoothstep(.22,.54,min(c.r,c.g)-c.b);
        float mint=smoothstep(.30,.66,min(c.g,c.b)-c.r);
        ink=mix(ink,c,max(amber,mint)*.82);
        ink+=.039*fibre+.032*pulp+.013*hatch*(1.-t);
        gl_FragColor=vec4(mix(ink,c,.12),1.);
      }`
  })));
  return (stage,camera)=>{
    renderer.setRenderTarget(sheet);renderer.clear();renderer.render(stage,camera);
    renderer.setRenderTarget(null);renderer.clear();renderer.render(scene,lens);
  };
}
