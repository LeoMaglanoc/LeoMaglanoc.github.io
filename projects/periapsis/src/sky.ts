import * as T from "three";
// Bake the expensive planet and translucent rings once per aspect change.
export function bake(renderer: T.WebGLRenderer, w: number, h: number) {
  const target = new T.WebGLRenderTarget(w, h),
    scene = new T.Scene(),
    camera = new T.Camera();
  const mat = new T.ShaderMaterial({
    uniforms: { aspect: { value: w / h } },
    vertexShader: `
varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
varying vec2 v;uniform float aspect;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){
bool tall=aspect<.9;
vec2 p=(v-vec2(tall?.81:.765,tall?.83:.79))*vec2(aspect,1.);
p=mat2(.945,-.327,.327,.945)*p/(tall?.36:.615);
float r=length(p);
float dust=fb(p*2.7+fb(p*1.2)*2.);
vec3 c=vec3(.009,.021,.048)+vec3(.19,.34,.45)*pow(dust,2.)*exp(-abs(p.y+.67)*1.6);
for(int i=0;i<3;i++){vec2 g=p*(94.+float(i)*132.);float s=hash(floor(g));c+=step(.985,s)*pow(s,84.)*exp(-length(fract(g)-.5)*12.)*vec3(.88,.96,1.);}
vec3 light=normalize(vec3(-.84,.46,-.32));
float rim=exp(-abs(r-1.)*35.);
float d=dot(normalize(p),light.xy);
c+=vec3(.98,.65,.36)*max(0.,d)*(.8*rim+.23*exp(-abs(r-1.)*4.));
if(r<1.){
 vec3 N=vec3(p,sqrt(1.-r*r));
 float lat=N.y+.22*N.z;
 float f=fb(vec2(p.x*6.,lat*20.));
 float y=lat+.019*f+.004*fb(p*96.);
 float b=n(vec2(y*24.,1.))*.44+n(vec2(y*106.,1.))*.22+n(vec2(y*670.,3.))*.12+.22*f;
 vec3 gas=mix(vec3(.39,.17,.095),vec3(1.34,1.18,.92),b);
 float day=max(0.,dot(N,light));
 c=vec3(.018,.034,.064)+gas*pow(day,.62)+vec3(.08,.14,.19)*pow(1.-N.z,2.);
 c+=vec3(1.,.79,.57)*rim*(.12+max(d,0.));
 c*=1.-.45*smoothstep(-.47,-.44,lat)*(1.-smoothstep(-.25,-.24,lat));
}
float u=length(p*vec2(1.,4.6));
if(u>1.17&&u<3.48&&(p.y<0.||r>1.)){
 float a=n(vec2(u*44.,1.))*.34+n(vec2(u*260.,1.))*.36+n(vec2(u*960.,1.))*.3;
 float gap=(u>1.83&&u<1.94||u>2.46&&u<2.49)?.13:1.;
 float density=gap*(u<1.34?.38:u>2.63?.2:.94)*(u>3.1?.45:1.);
 vec3 band=mix(vec3(.33,.31,.32),vec3(1.15,.88,.62),a);
 c=mix(c,band*(.43+.75*smoothstep(-.45,1.3,-p.x)),density*(.41+.48*a));
}
vec2 q=p-vec2(-1.045,.14);
c+=vec3(1.,.64,.32)*(.064/(length(q)+.002)+.37*exp(-abs(q.y+.346*q.x)*390.-abs(q.x)*2.));
c+=vec3(.8,.92,1.)*exp(-length(q)*80.);
c*=1.-.33*length(v-.5);
gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.021,1.);
}`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  scene.add(quad);
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  target.texture.colorSpace = T.SRGBColorSpace;
  quad.geometry.dispose();
  mat.dispose();
  return target;
}
