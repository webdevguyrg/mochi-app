// The Horizon dashboard, live: draws the app's own sky for any weather and time of day.
// Without this script or WebGL 2, the page shows a still picture instead, and no controls.
{
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
const lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2];

// Apple's 34 conditions. The numbers are the app's: how cloudy, how much falls, how thick the veil.
const HAZE = [.74, .70, .62], SMOKE = [.66, .54, .42], DUST = [.78, .60, .40];
const CLEAR = { cover: .05 }, MOSTLY_CLEAR = { cover: .24 }, MOSTLY_CLOUDY = { cover: .70 };
const DRY = { cover: 0, rain: 0, snow: 0, fog: 0, ice: 0, wind: 0, storm: 0, white: 0, dark: 0, cold: 0 };
const WEATHER = {
  clear: CLEAR, mostlyClear: MOSTLY_CLEAR, partlyCloudy: { cover: .45 }, mostlyCloudy: MOSTLY_CLOUDY, cloudy: { cover: .95 },
  drizzle: { cover: .92, rain: .18, fog: .12 }, rain: { cover: 1, rain: .55 }, heavyRain: { cover: 1, rain: 1, fog: .36, dark: .32 }, sunShowers: { cover: .46, rain: .34 },
  isolatedThunderstorms: { cover: .80, storm: .55, rain: .22, dark: .30 }, scatteredThunderstorms: { cover: .90, storm: .75, rain: .38, dark: .38 },
  thunderstorms: { cover: 1, storm: .9, rain: .62, dark: .47 }, strongStorms: { cover: 1, storm: 1, rain: .95, wind: .40, dark: .58 },
  tropicalStorm: { cover: 1, rain: .85, wind: .62, storm: .6, fog: .24, dark: .38 }, hurricane: { cover: 1, rain: 1, wind: 1, storm: .9, fog: .42, dark: .52 },
  hail: { cover: 1, ice: 1, storm: .6, rain: .12, dark: .36 }, sleet: { cover: 1, ice: .42, rain: .34 },
  freezingRain: { cover: 1, rain: .50, ice: .10, cold: 1 }, freezingDrizzle: { cover: .95, rain: .18, ice: .06, cold: 1, fog: .12 },
  wintryMix: { cover: 1, snow: .42, rain: .30, ice: .18, white: .45 }, flurries: { cover: .88, snow: .18 }, sunFlurries: { cover: .44, snow: .18 },
  snow: { cover: 1, snow: .55, white: .85 }, heavySnow: { cover: 1, snow: 1, white: 1, fog: .42 },
  blowingSnow: { cover: .92, snow: .62, white: 1, wind: .75, fog: .30 }, blizzard: { cover: 1, snow: 1, white: 1, wind: 1, fog: .78 },
  foggy: { cover: 1, fog: 1 }, haze: { cover: .12, fog: .46, tint: HAZE }, smoky: { cover: .30, fog: .62, tint: SMOKE }, blowingDust: { cover: .25, fog: .80, tint: DUST, wind: .5 },
  breezy: MOSTLY_CLEAR, windy: MOSTLY_CLOUDY, hot: CLEAR, frigid: MOSTLY_CLEAR, // These four don't say how cloudy it is.
};

// Two weathers mixed: 0 is all a, 1 is all b.
const blend = (a, b, t) => {
  const w = {};
  for (const key in DRY) w[key] = mix(a[key] || 0, b[key] || 0, t);
  w.veil = mix(a.tint || b.tint || [0, 0, 0], b.tint || a.tint || [0, 0, 0], t);
  w.veilTint = mix(a.tint ? 1 : 0, b.tint ? 1 : 0, t);
  return w;
};

// A made-up drive near Denver on December 15, 2026, every half hour from 6:30 AM.
// Sun: direction, height. Moon: direction, height, lit part, tilt of the bright side.
const FIRST = 6.5, LAST = 20.5;
const DAY = [
  [113.4, -8.4, 43.7, -52.1, 0.34, 79],
  [117.9, -3.2, 52.6, -47.9, 0.34, 73],
  [122.7, 2.1, 60.3, -43.2, 0.34, 69],
  [127.7, 6.6, 66.9, -38.1, 0.34, 66],
  [133.1, 11, 72.8, -32.8, 0.34, 64],
  [138.9, 15, 78.2, -27.4, 0.35, 62],
  [145, 18.5, 83.2, -21.8, 0.35, 61],
  [151.6, 21.5, 87.9, -16.2, 0.35, 61],
  [158.6, 23.9, 92.4, -10.5, 0.35, 61],
  [165.9, 25.7, 97, -4.8, 0.35, 61],
  [173.5, 26.7, 101.5, 1.1, 0.36, 62],
  [181.2, 27, 106.2, 6.4, 0.36, 64],
  [188.9, 26.5, 111.1, 11.8, 0.36, 66],
  [196.4, 25.2, 116.3, 17, 0.36, 68],
  [203.7, 23.2, 121.9, 22, 0.36, 71],
  [210.5, 20.6, 128, 26.7, 0.37, 74],
  [217, 17.4, 134.7, 31, 0.37, 79],
  [223, 13.7, 142, 34.9, 0.37, 84],
  [228.6, 9.6, 150.2, 38.1, 0.37, 89],
  [233.9, 5.2, 159.1, 40.7, 0.37, 96],
  [238.8, 0.7, 168.6, 42.4, 0.38, 103],
  [243.5, -4.8, 178.5, 43.1, 0.38, 111],
  [248, -10.1, 188.5, 42.9, 0.38, 119],
  [252.3, -15.5, 198.3, 41.7, 0.38, 126],
  [256.6, -21.1, 207.5, 39.6, 0.38, 133],
  [260.9, -26.7, 216.1, 36.7, 0.39, 140],
  [265.3, -32.4, 223.9, 33.2, 0.39, 145],
  [270, -38.2, 231, 29.1, 0.39, 149],
  [275, -43.9, 237.5, 24.6, 0.39, 153],
];
const at = hour => {
  const i = Math.min(DAY.length - 2, Math.floor((hour - FIRST) * 2)), [a, b] = [DAY[i], DAY[i + 1]];
  return mix(a, b, (hour - FIRST) * 2 - i);
};
// The road bends with the sun, so the sky glides as it does in the app.
const headingFor = sunDirection => Math.min(223, 180 + (sunDirection - 180) * .72);

// Colors by the sun's height, from the horizon up: low, haze, middle, top; then sunlight, ground, road, cloud shade, cloud light.
const KEYS = [
  [-14, [.11, .165, .30], [.065, .105, .215], [.030, .048, .112], [.012, .018, .050], [.55, .64, .85], [.011, .016, .027], [.026, .033, .052], [.045, .062, .115], [.12, .16, .27]],
  [-6, [.62, .40, .40], [.33, .27, .43], [.13, .15, .32], [.035, .050, .145], [1, .60, .45], [.030, .032, .052], [.055, .055, .085], [.13, .13, .24], [.55, .34, .42]],
  [1, [1, .66, .40], [.86, .40, .38], [.30, .20, .40], [.055, .060, .150], [1, .80, .52], [.075, .058, .085], [.105, .085, .115], [.26, .17, .30], [1, .62, .44]],
  [9, [.97, .80, .60], [.66, .60, .64], [.26, .38, .58], [.070, .150, .340], [1, .90, .70], [.135, .130, .110], [.165, .160, .165], [.44, .44, .52], [1, .88, .74]],
  [25, [.66, .79, .90], [.40, .60, .80], [.16, .37, .64], [.050, .170, .400], [1, .97, .88], [.170, .185, .140], [.200, .205, .215], [.58, .64, .72], [.97, .98, 1]],
];
const COLORS = ['c0', 'c1', 'c2', 'c3', 'sunc', 'ground', 'road', 'cloudDark', 'cloudLight'];

// Everything the shader needs for one hour, weather and screen. The same sums as in the app.
const look = (hour, w, { width, height, horizon }) => {
  const [sunDirection, sunHeight, moonDirection, moonHeight, moonLit, moonBright] = at(hour);
  const heading = headingFor(sunDirection), e = sunHeight, wide = width > height;
  let i = 0;
  while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
  const c = KEYS[i].slice(1).map((v, j) => mix(v, KEYS[i + 1][j + 1], clamp((e - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]))));
  const day = clamp((e + 8) / 20), night = 1 - clamp((e + 7) / 7), thick = clamp((w.cover - .45) / .5), wet = Math.min(1, w.rain * 1.3);
  const change = (indexes, f) => { for (const j of indexes) c[j] = f(c[j], j); };
  const gray = (v, dim) => mix(v, [.94, 1, 1.07].map(x => lum(v) * .92 * x * dim), thick * .92);
  change([0, 1, 2, 3], (v, j) => gray(v, (.9 - .24 * wet) * (1 - w.dark * (j ? 1 : .4))));
  change([7, 8], (v, j) => gray(v, (.86 - .3 * wet) * (1 - w.dark * (j === 7 ? 1.3 : .8))));
  change([0, 1, 2, 7, 8], (v, j) => v.map((x, k) => x + (1 - day) * thick * [.030, .036, .052][k] * (j > 6 ? 1.5 : 1)));
  change([1, 2, 3, 7], v => v.map((x, k) => x * mix(1, [.86, .98, 1.06][k], w.storm)));
  change([0, 1, 5, 6, 8], v => v.map((x, k) => x * mix(1, [.93, 1.02, 1.12][k], w.cold)));
  change([5, 6], (v, j) => mix(v, [.62, .67, .74].map(x => x * (.16 + .62 * day)), (j === 5 ? .8 : .3) * w.white));

  const across = wide ? 120 : 75, px = width / across, py = horizon / (wide ? 45 : 60);
  const place = (direction, up) => ({ off: direction - heading, x: (direction - heading) * px, y: up * py });
  const inside = p => Math.abs(p.off) < across / 2 + 4 && p.y < horizon + 20;
  const sun = place(sunDirection, e), moon = place(moonDirection, moonHeight), seen = 1 - thick;
  const rad = Math.PI / 180, ahead = Math.cos(sun.off * rad) * Math.cos(e * rad), side = Math.sin(sun.off * rad) * Math.cos(e * rad);
  const strong = clamp((e + 3) / 5) * (1 - .9 * thick), moonGlow = moonHeight > 0 ? seen * night * moonLit : 0;
  const lamps = .58 + .47 * Math.max(night, w.rain * .9, w.fog, w.storm * .6, 1 - day);
  const { dark, cold, ...sky } = w;
  return {
    ...Object.fromEntries(COLORS.map((name, j) => [name, c[j]])), ...sky, day, night, px, lamps, moonLit, moonBright, moonGlow,
    size: [width, height], horizon, focal: height * (wide ? 1.716 : .975), turn: heading * rad,
    warm: clamp(1 - Math.abs(e - 1) / 9) * seen, stars: clamp((-e - 6) / 6) * (1 - clamp(w.cover * 1.3)),
    headlights: Math.max(night, w.rain * .7, w.fog * .6, w.snow * .5, w.ice * .4, w.storm * .55),
    sunAt: [sun.x, sun.y], sunOff: sun.off, sunDisc: inside(sun) && e > -1 ? seen : 0, sunGlow: clamp((e + 9) / 7) * seen * mix(1, .8, clamp((e - 6) / 12)),
    moonAt: [moon.x, moon.y], moonDisc: inside(moon) && moonHeight > 0 ? seen * mix(.22, 1, night) : 0,
    // The car is six gray pictures, each lit from one side, tinted and added up.
    ambient: mix(c[1], c[2], .5).map(x => .17 + x * 1.25),
    lightA: [strong * clamp(ahead) * 1.05, strong * clamp(-side) * .95, strong * clamp(side) * .95],
    lightB: [strong * clamp(-ahead), strong * clamp(Math.sin(e * rad)) * .8, moonGlow * .16],
    heading, colors: c,
  };
};

// The app's sky shader, line for line, then the car on top.
const SHADER = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 size;            // points
uniform float dpr, horizon, focal, seed;
uniform vec3 c0,c1,c2,c3,sunc,ground,road,cloudDark,cloudLight;
uniform float cover,rain,snow,fog,ice,wind,storm,white,veilTint,turn;
uniform vec3 veil;       // color of haze, smoke or dust
uniform float day,night,warm,stars,headlights,lamps;
uniform vec2 sunAt,moonAt;    // from the middle of the horizon, up is positive
uniform float sunDisc,sunGlow,moonDisc,moonGlow,moonLit,moonBright,px,sunOff;
uniform vec4 zone[14];        // x, y, width, height of text, in points from the top left
uniform int zones;
uniform sampler2D car;
uniform vec3 ambient,lightA,lightB;
vec4 part(vec2 q,float i){return textureLod(car,(q+vec2(mod(i,4.),floor(i/4.)))/vec2(4.,2.),0.);}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hs(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);} // for the stars
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(.8,.6,-.6,.8)*p*2.03+7.1;a*=.5;}return s;}
float near(vec2 p,float a,float b){float m=0.;for(int i=0;i<zones;i++)m=max(m,1.-smoothstep(a,b,length(max(abs(p-zone[i].xy-zone[i].zw*.5)-zone[i].zw*.5,0.))));return m;}
float luma(vec3 c){c=pow(max(c,0.),vec3(2.2));return dot(c,vec3(.2126,.7152,.0722));}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr,mid=vec2(size.x*.5,horizon);float text=near(p,2.,50.);float x=p.x-size.x*.5,up=horizon-p.y,t=clamp(up/max(horizon,250.),0.,1.);
 float da=radians(x/px-sunOff),toward=.5+.5*cos(da);
 // away from a low sun, the sky is cooler
 vec3 a=mix(mix(c0,vec3(.46,.40,.55),.75),c0,mix(1.,smoothstep(.15,.85,toward),warm)),b=mix(mix(c1,vec3(.27,.27,.45),.75),c1,mix(1.,smoothstep(.15,.9,toward),warm));
 vec3 col=t<.12?mix(a,b,smoothstep(0.,.12,t)):t<.42?mix(b,c2,smoothstep(.12,.42,t)):mix(c2,c3,smoothstep(.42,1.,t));
 vec2 q=vec2(x,up);float ds=length(q-sunAt),dm=length(q-moonAt);
 col+=sunc*sunGlow*(.60*exp(-ds/46.)+.28*exp(-ds/150.))*mix(1.,.75,day);
 col+=vec3(.55,.66,.90)*moonGlow*(.26*exp(-dm/34.)+.09*exp(-dm/130.));
 if(stars>0.){vec2 sp=vec2(p.x+turn*57.3*px,p.y)*.5+vec2(4000.,0.),g=floor(sp);float s=hs(g+3.7);col+=stars*step(.9972,s)*(1.-smoothstep(0.,.42,length(fract(sp)-.5)))*(.35+.65*hs(g+91.))*smoothstep(.1,.5,t);}
 // the moon goes behind the clouds, with its real phase
 if(moonDisc>0.){float r=12.;vec2 m=(q-moonAt)/r;float an=radians(moonBright);vec2 u=vec2(sin(an),cos(an));float along=dot(m,u),across=dot(m,vec2(u.y,-u.x));
  float disc=1.-smoothstep(1.-1./r,1.+1./r,length(m)),edge=sqrt(max(1.-across*across,0.))*(1.-2.*moonLit),lit=smoothstep(-.09,.09,along-edge);
  vec3 mc=vec3(.93,.95,1.)*(.86+.14*fbm(m*2.2+3.));col=mix(col,mix(col+vec3(.035,.045,.07)*night,mc,lit*mix(.75,1.,night)),disc*moonDisc*(1.-near(mid+vec2(moonAt.x,-moonAt.y),10.,22.)));}
 if(up>-2.&&cover>.02){float e=max(up,1.)+16.;float ks=px*.2046;vec2 cw=vec2(x/e*1.5,420./e*ks),cr=vec2(cos(turn),sin(turn));cw=vec2(cw.x*cr.x+cw.y*cr.y,cw.y*cr.x-cw.x*cr.y);vec2 cp=vec2(cw.x,cw.y/ks)+vec2(63.3+seed,61.7+seed*.37);
  float w=fbm(cp*.7)*1.1,d=fbm(cp*vec2(1.,1.35)+w),cut=mix(.72,.28,smoothstep(0.,1.,cover)),m=smoothstep(cut,cut+mix(.27,.5,cover),d);
  vec2 tw=normalize(sunAt-q+.01)*.16;float lit=clamp((d-fbm((cp+vec2(tw.x,-tw.y))*vec2(1.,1.35)+w))*(3.2+2.4*storm)+.45-.10*storm,0.,1.),near=exp(-ds/(size.x*.45))*sunGlow;
  vec3 dk=mix(cloudDark,mix(cloudDark,sunc*vec3(.62,.36,.40),.6),near*warm),lt=mix(mix(cloudLight,cloudDark,.38*(1.-day)),cloudLight,max(near,day));
  if(night>.5)lt=mix(lt,vec3(.45,.54,.74),exp(-dm/90.)*moonGlow);
  col=mix(col,mix(dk,lt,lit),m*(1.-.75*text)*(1.-.5*max(min(snow,1.),fog))*smoothstep(2.,40.,up)*.88*(1.-.45*smoothstep(.45,1.,t)));}
 if(sunDisc>0.){float r=mix(17.,15.,day),open=sunDisc*(1.-near(mid+vec2(sunAt.x,-sunAt.y),14.,28.));vec3 sc=mix(vec3(1.,.93,.74),vec3(1.,.995,.95),day);col=mix(col,sc,.55*open*exp(-max(ds-r,0.)/9.)*(1.-text));col=mix(col,sc,(1.-smoothstep(-1.,1.,ds-r))*open);}
 vec3 far=mix(a*.64,ground,.12);float az=radians(x/px)+turn;
 for(int i=0;i<3;i++){float k=float(i),s=.0045+.004*k,hh=(26.-7.*k)*(.35+1.3*fbm(vec2(sin(az),cos(az))*s*px*57.3+vec2(seed*.4+k*9.+40.,k*3.+40.)))-6.-k*2.;hh*=smoothstep(0.,150.+k*40.,abs(x)+30.+k*4.)*.75+.25;
  vec3 hc=mix(mix(a*.62,b*.7,.35),ground*1.15,(k+.6)/2.6)+sunc*vec3(.34,.16,.07)*exp(-abs(x-sunAt.x)/110.)*(1.-k*.32)*warm*sunGlow;hc=mix(hc,far,.75*exp(-max(up,0.)/7.));
  col=mix(col,hc,smoothstep(-.6,.6,hh-up));}
 if(up<0.){float z=2.1*focal/max(-up,.05),wx=x*z/focal,aa=z/focal*1.2;
  vec3 gr=ground*mix(.65+.8*fbm(vec2(wx*.8,z*.35)),.95+.1*fbm(vec2(wx*.2,z*.06)),white);
  float ed=5.7,on=1.-smoothstep(ed-aa,ed+aa,abs(wx));vec3 rc=road*(.88+.24*n(vec2(wx*9.,z*1.2)));
  float wet=min(rain*1.3,1.),sheen=exp(-abs(x-sunAt.x*(sunGlow>0.?1.:0.))/mix(70.,170.,wet));
  rc+=mix(a,b,.4)*exp(up/70.)*(.24+.42*sheen*max(sunGlow,wet))*mix(1.,.55,day);
  rc+=wet*mix(a,b,.5)*(.10+.30*fbm(vec2(wx*1.2,z*.1)));
  if(ice>0.){vec2 iq=vec2(wx*6.+.37*floor(z*2.2),z*2.2),ig=floor(iq);rc+=ice*step(.72,h(ig+5.))*(1.-smoothstep(.12,.34,length(fract(iq)-.5-.34*(vec2(h(ig),h(ig+9.))-.5)*2.)/(.6+.6*h(ig+2.))))*vec3(.62,.68,.74)*(.35+.65*max(day,.35))*exp(-z/26.);rc+=ice*.10*mix(a,b,.5)*fbm(vec2(wx*2.,z*.2));}
  if(white>0.)rc=mix(rc,ground*.98,white*mix(.22,.72,1.-exp(-min(pow(abs(abs(wx)-.8)/.42,2.),40.))));
  float lw=.075+aa*.5,edge=(1.-smoothstep(lw,lw+aa,abs(abs(wx)-5.25)))*smoothstep(12.,20.,z),dash=(1.-smoothstep(lw,lw+aa,abs(abs(wx)-1.85)))*smoothstep(0.,.06,.38-abs(fract(z/11.+.30)-.5)*1.25);
  vec3 lc=mix(vec3(.60,.68,.82),mix(vec3(1.,.87,.77),vec3(.90,.92,.93),day),clamp(day+warm,0.,1.));
  rc=mix(rc,lc,max(edge*.75,dash*.9)*exp(-z/210.)*(1.-.6*white));
  rc+=vec3(.95,.93,.80)*headlights*.26*exp(-min(pow(abs(wx)/(1.5+z*.06),2.),40.))*smoothstep(8.,14.,z)*exp(-(z-12.)/26.);
  float cz=(z-9.9)/2.6;rc*=1.-.86*exp(-min(pow(abs(wx)/1.2,4.)+pow(abs(cz),4.),40.));
  rc+=vec3(.8,.05,.04)*lamps*(.12+.22*wet)*exp(-min(wx*wx/1.96,40.))*(1.-smoothstep(8.2,9.4,z))*exp(-max(8.9-z,-1.)*.55);
  col=mix(mix(gr,rc,on),far,1.-exp(-z/mix(420.,150.,max(rain,fog))));}
 if(fog>0.){vec3 f=mix(a,b,.4)*mix(.55,.95,day);f=mix(f,veil*mix(.20,.86,day),veilTint);col=mix(col,f,fog*(.35+.6*exp(-abs(up)/90.)));}
 if(rain>0.){vec2 rp=p;rp.x+=rp.y*(.16+.62*wind);float r=0.,cut=mix(.95,.58,rain),len=mix(2.1,.85,rain);for(int i=0;i<4;i++){float k=float(i);vec2 c=rp*vec2(.32-.05*k,(.018-.002*k)*len)+k*17.;c.y+=h(vec2(floor(c.x),k))*9.;vec2 f=fract(c);r+=step(cut,h(floor(c)+k))*(1.-smoothstep(0.,.5,abs(f.x-.5)*(mix(4.2,2.6,rain)+k)))*smoothstep(0.,.5,f.y)*(1.-smoothstep(.75,1.,f.y))*(mix(.12,.23,rain)-.02*k);}col+=r*vec3(.75,.85,.95)*mix(.7,1.,day)*(1.-.45*text);}
 if(snow>0.){float s=0.;for(int i=0;i<4;i++){float k=float(i),g=26.+k*16.;vec2 c=(p+vec2(p.y*(.12+.9*wind),0.))/g+k*5.3;c.y+=c.x*.18*wind;vec2 id=floor(c),f=fract(c)-.5-.32*(vec2(h(id),h(id+9.))-.5)*2.;f*=vec2(1.-.62*wind,1.+.5*wind);s+=step(mix(.93,.12,snow),h(id+k))*(1.-smoothstep(.0,(.055+.012*k)*mix(.85,1.25,snow),length(f)))*(.80-.12*k);}col=mix(col,vec3(.93,.96,1.)*mix(.72,1.,day),clamp(s,0.,1.)*.82*(1.-.4*text));}
 // hail and sleet: hard round pellets with a short trail
 if(ice>0.){float s=0.;for(int i=0;i<3;i++){float k=float(i),g=30.+k*17.;vec2 c=(p+vec2(p.y*(.10+.5*wind),0.))/g+k*8.1,id=floor(c),f=fract(c)-.5-.3*(vec2(h(id+2.),h(id+6.))-.5)*2.;float sz=(.045+.030*h(id+4.))*mix(.62,1.15,ice)*(1.+.12*k),on=step(mix(.88,.50,ice),h(id+k*3.));s=max(s,on*(1.-smoothstep(sz*.75,sz,length(f)))*(1.-.12*k));s=max(s,on*.30*(1.-smoothstep(sz*.3,sz*.8,abs(f.x+f.y*.10)))*smoothstep(-.34,0.,f.y)*(1.-step(0.,f.y)));}col=mix(col,vec3(.90,.95,1.)*mix(.74,1.,day),clamp(s,0.,1.)*.88*(1.-.4*text));}
 col*=1.-.42*smoothstep(.45,1.1,p.y/size.y);vec2 vv=p/size-.5;col*=1.-.5*dot(vv,vv);
 // text stays readable: behind it, nothing is brighter than 0.17, which white reads on at 4.8 to 1
 float L=luma(col),cap=.16;if(L>cap)col*=mix(1.,pow(cap/L,1./2.2),text);
 col+=(h(p*3.7)-.5)/220.;
 vec2 q2=((p-vec2(size.x*.5,horizon))*881.7/focal+vec2(150.,43.2)-vec2(55.,80.))/vec2(190.,158.);
 if(q2.x>0.&&q2.x<1.&&q2.y>0.&&q2.y<1.){vec4 body=part(q2,0.);
  vec3 lit=body.rgb*ambient+sunc*(part(q2,1.).rgb*lightA.x+part(q2,2.).rgb*lightA.y+part(q2,3.).rgb*lightA.z+part(q2,4.).rgb*lightB.x+part(q2,5.).rgb*lightB.y)+vec3(.6,.72,1.)*part(q2,5.).rgb*lightB.z+part(q2,6.).rgb*lamps;
  col=col*(1.-body.a)+lit;}
 o=vec4(col,1.);}`;

const root = document.querySelector('.horizon');
const screen = root.querySelector('.sky-view');
const canvas = screen.querySelector('canvas');
const reel = root.querySelector('.reel');
const choices = [...reel.querySelectorAll('input')];
const hours = root.querySelector('.hours input');
const stops = [...root.querySelectorAll('.stops button')];
const text = name => screen.querySelector(`[data-${name}]`);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const AT_NIGHT = { clear: 'moon', partly: 'moon-cloud' }; // Weather pictures with a sun in them.

// Compiles in the background where the browser can, so the page keeps scrolling.
const prepare = async () => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, SHADER]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  const car = new Image();
  car.src = root.dataset.car;
  await car.decode();
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise(requestAnimationFrame);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, car);
  for (const [key, value] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + key], gl[value]);
  const places = {};
  return (values, zones, scale) => {
    const [width, height] = values.size;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const set = (name, value) => {
      const place = places[name] ??= gl.getUniformLocation(program, name);
      Array.isArray(value) ? gl[`uniform${value.length}fv`](place, value) : gl.uniform1f(place, value);
    };
    for (const name in values) if (name !== 'colors' && name !== 'heading') set(name, values[name]);
    set('dpr', canvas.width / width);
    gl.uniform4fv(places.zone ??= gl.getUniformLocation(program, 'zone'), zones.flat());
    gl.uniform1i(places.zones ??= gl.getUniformLocation(program, 'zones'), zones.length);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};

let draw, frame, sharpen, moving, layout, playing = false, last = 0, coarse = 1;
const measure = () => {
  const box = screen.getBoundingClientRect(), wide = box.width > box.height;
  const width = wide ? 874 : 402, height = wide ? 402 : 874, points = width / box.width;
  const zones = [...screen.querySelectorAll('[data-z]')].map(item => item.getBoundingClientRect()).filter(r => r.width)
    .map(r => [(r.left - box.left) * points, (r.top - box.top) * points, r.width * points, r.height * points]);
  const middle = choices.map(({ parentNode: label }) => label.offsetLeft + label.offsetWidth / 2);
  layout = { width, height, horizon: height * (wide ? .512 : .536), points, zones, middle };
};

// Where the reel stands between two weathers, as a number: 2.5 is halfway from the third to the fourth.
const position = () => {
  const x = reel.scrollLeft + reel.clientWidth / 2, { middle } = layout;
  if (x >= middle.at(-1)) return middle.length - 1;
  const i = clamp(middle.findIndex(m => m > x) - 1, 0, middle.length - 2);
  const p = clamp(i + (x - middle[i]) / (middle[i + 1] - middle[i]), 0, middle.length - 1), nearest = Math.round(p);
  // The reel can rest a pixel off, which would put a little rain in a dry sky.
  return Math.abs(p - nearest) < .03 ? nearest : p;
};
const clock = hour => {
  const minutes = Math.round(hour * 12) * 5, h = Math.floor(minutes / 60);
  return [`${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')}`, h < 12 ? 'AM' : 'PM'];
};
const put = (name, value) => { const place = text(name); if (place.textContent !== value) place.textContent = value; };

const paint = sharp => {
  if (!draw) return;
  const hour = Number(hours.value), p = position(), i = Math.min(choices.length - 2, Math.floor(p)), nearest = Math.round(p);
  const values = look(hour, blend(WEATHER[choices[i].value], WEATHER[choices[i + 1].value], p - i), layout);
  const css = 1 / layout.points;
  draw(values, layout.zones, css * (sharp ? Math.min(2, devicePixelRatio) : playing ? Math.min(1.5, devicePixelRatio) * coarse : coarse));

  const label = choices[nearest].parentNode, { icon, temp = 66 } = label.dataset;
  put('temp', `${temp}°`);
  text('icon').setAttribute('href', `#sky-${values.night > .5 && AT_NIGHT[icon] || icon}`);
  put('heading', ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(values.heading / 45) % 8]);
  put('clock', clock(hour)[0]);
  put('arrival', clock(hour + 35 / 60).join(' '));
  choices.forEach((choice, j) => choice.parentNode.classList.toggle('now', j === nearest));
  const time = root.querySelector('.time'), now = clock(hour).join(' ');
  if (time.textContent !== now) { time.textContent = now; hours.setAttribute('aria-valuetext', now); }
  root.style.setProperty('--glow', `rgb(${mix(values.colors[1], values.colors[2], .35).map(v => Math.round(v * 255)).join(' ')})`);
};
// Draws at most once per frame: a bit coarser while the sky moves, more so on a slow device, and sharp as soon as it rests.
const refresh = () => {
  clearTimeout(sharpen);
  sharpen = setTimeout(() => { last = 0; paint(true); }, 140);
  frame ??= requestAnimationFrame(now => {
    frame = null;
    const gap = now - last;
    if (gap < 140) coarse = clamp(coarse * (gap > 40 ? .85 : playing ? 1.001 : 1.02), .6, 1);
    last = now;
    paint(false);
  });
};

const glideTo = (hour, time) => {
  cancelAnimationFrame(moving);
  const from = Number(hours.value), start = performance.now();
  const step = now => {
    const t = calm.matches ? 1 : clamp((now - start) / time);
    hours.value = mix(from, hour, t * t * (3 - 2 * t));
    refresh();
    if (t < 1) moving = requestAnimationFrame(step);
  };
  step(start);
};
const center = (choice, behavior) => reel.scrollTo({ left: choice.parentNode.offsetLeft + choice.parentNode.offsetWidth / 2 - reel.clientWidth / 2, behavior });
const chosen = () => choices.find(choice => choice.checked);

const start = async () => {
  draw = await prepare().catch(() => null);
  root.classList.add(draw ? 'ready' : 'still');
  if (!draw) return;
  root.querySelector('.sky-view img').alt = root.dataset.alt;
  measure();
  center(chosen(), 'instant');
  paint(true);
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); draw = null; root.classList.remove('ready'); });
  canvas.addEventListener('webglcontextrestored', async () => {
    draw = await prepare().catch(() => null);
    root.classList.toggle('ready', !!draw);
    refresh();
  });
  const sizes = new ResizeObserver(() => { measure(); center(chosen(), 'instant'); refresh(); });
  for (const item of [screen, ...choices.map(choice => choice.parentNode)]) sizes.observe(item);

  let resting;
  reel.addEventListener('scroll', () => {
    refresh();
    clearTimeout(resting); // Once the reel rests, the weather in the middle is the chosen one.
    resting = setTimeout(() => {
      const choice = choices[Math.round(position())];
      choice.checked = true;
      if (reel.contains(document.activeElement)) choice.focus({ preventScroll: true });
    }, 160);
  }, { passive: true });
  reel.addEventListener('change', event => center(event.target, calm.matches ? 'instant' : 'smooth'));

  // The day plays in a loop while the road is in view, until someone pauses it or picks a moment.
  const play = root.querySelector('.play'), HOURS_PER_MS = (LAST - FIRST) / 28000;
  let inView = false, held = false, resume, then, night;
  const fade = (from, to) => canvas.animate({ filter: [`brightness(${from})`, `brightness(${to})`] }, { duration: 450, fill: to ? 'none' : 'forwards' });
  const advance = now => {
    const hour = Number(hours.value) + clamp(now - then, 0, 100) * HOURS_PER_MS;
    then = now;
    if (hour >= LAST) { hours.value = LAST; return startOver(); }
    hours.value = hour;
    refresh();
    moving = requestAnimationFrame(advance);
  };
  const roll = () => {
    clearTimeout(resume);
    resume = null;
    if (!playing || night) return; // A glide to a chosen time runs on, and a fade goes on by itself.
    cancelAnimationFrame(moving);
    if (!inView || held) return;
    last = 0; // The pauses in a slow drag say nothing about how fast the device is.
    coarse = 1;
    then = performance.now();
    moving = requestAnimationFrame(advance);
  };
  // Night fades out and the next morning fades in, so the sky never jumps.
  const startOver = () => {
    night = fade(1, 0);
    night.onfinish = () => {
      if (playing && Number(hours.value) === LAST) { hours.value = FIRST; refresh(); } // Unless a time was picked meanwhile.
      fade(0, 1);
      night.cancel();
      night = null;
      roll();
    };
  };
  const setPlaying = on => {
    playing = on;
    cancelAnimationFrame(moving);
    play.classList.toggle('playing', on);
    play.setAttribute('aria-label', on ? 'Pause the day' : 'Play the day');
    roll();
  };
  const carryOn = () => { clearTimeout(resume); resume = setTimeout(roll, 600); };
  play.addEventListener('click', () => setPlaying(!playing));
  stops.forEach(stop => stop.addEventListener('click', () => { setPlaying(false); glideTo(Number(stop.value), 1600); }));

  // While the slider is dragged the day waits, then goes on from there. The keyboard and screen readers pick an exact time, so they pause it.
  let before;
  hours.addEventListener('pointerdown', () => { before = hours.value; held = true; cancelAnimationFrame(moving); roll(); });
  hours.addEventListener('pointercancel', () => { hours.value = before; refresh(); });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { if (held) { held = false; carryOn(); } });
  hours.addEventListener('input', () => { cancelAnimationFrame(moving); refresh(); if (!held && !resume) setPlaying(false); });
  hours.addEventListener('keydown', event => { if (/^(Arrow|Page|Home|End)/.test(event.key)) setPlaying(false); });
  hours.addEventListener('focus', () => { if (hours.matches(':focus-visible')) setPlaying(false); });

  new IntersectionObserver(entries => { inView = entries.at(-1).isIntersecting; roll(); }, { threshold: .3 }).observe(screen);
  setPlaying(!calm.matches);
};
// Nothing is loaded or drawn until the dashboard is near.
const near = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  near.disconnect();
  start();
}, { rootMargin: '600px' });
near.observe(screen);
}
