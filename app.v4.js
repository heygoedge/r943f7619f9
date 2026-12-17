import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const stage = document.querySelector("#stage"),
  loading = document.querySelector("#loading");
const $ = (id) => document.getElementById(id);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let renderer,
  root,
  face,
  uniforms,
  config,
  auto = false,
  flipped = false,
  dragging = false;
let targetX = 0,
  targetY = 0,
  targetZoom = 1,
  rotationX = targetX,
  rotationY = targetY;
let last = { x: 0, y: 0 },
  lastTime = 0,
  elapsed = 0;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-5, 5, 5.65, -5.65, 0.1, 100);
camera.position.set(0, 0, 20);
camera.lookAt(0, 0, 0);
const vertex = `varying vec2 vUv;
void main(){vUv=vec2(uv.x,1.0-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const shared = `precision highp float;
varying vec2 vUv;
uniform float uReveal,uTime,uFoil,uScale,uDepth,uBgDepth,uSafeScale;
uniform vec2 uSafeOffset;
uniform vec3 uView;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 spectrum(float t){t=fract(t);vec3 pink=vec3(1.,.32,.62),yellow=vec3(1.,.85,.32),blue=vec3(.22,.62,1.);if(t<.35)return mix(pink,yellow,t/.35);if(t<.7)return mix(yellow,blue,(t-.35)/.35);return mix(blue,vec3(1.),(t-.7)/.3);}
vec3 overlay(vec3 b,vec3 f){return mix(2.*b*f,1.-2.*(1.-b)*(1.-f),step(vec3(.5),b));}
float inside(vec2 p){return step(0.,p.x)*step(0.,p.y)*step(p.x,1.)*step(p.y,1.);}
vec2 parallax(vec2 p,float s,float d){return (p-.5)*s+.5+uView.xy/max(abs(uView.z),.35)*d*.14;}
float wave(vec2 p){vec2 a=p+uView.xy*2.4;return .5+.5*sin((a.x*.848-a.y*.530)*6.283*.55+7.*noise(a*1.5));}
float star(vec2 p){vec2 q=p*105.,id=floor(q),f=fract(q);float first=9.,second=9.;for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(hash(id+g),hash(id+g+43.3));float d=length(g+o-f);if(d<first){second=first;first=d;}else second=min(second,d);}}float edge=1.-smoothstep(.01,.035,second-first);float sparse=step(.90,hash(id+8.8));float twinkle=pow(.5+.5*sin(uTime*1.8+hash(id)*30.+uView.x*27.+uView.y*21.),6.);return edge*sparse*twinkle;}
`;
const fragment =
  shared +
  `
uniform sampler2D tSubject,tBackground,tText,tLine;
void main(){
 vec2 uv=vUv;
 vec2 su=parallax(uv,uScale,uDepth)*uSafeScale+uSafeOffset;
 vec2 bu=parallax(uv,1.,uBgDepth);
 vec4 sub=texture2D(tSubject,clamp(su,0.,1.));sub.a*=inside(su);
 vec3 bg=texture2D(tBackground,clamp(bu,0.,1.)).rgb;
 float w=wave(uv); vec3 foil=spectrum(w*.8+noise(uv*5.)*.12);
 vec3 subject=mix(sub.rgb,overlay(sub.rgb,foil),uFoil*.16);
 bg=mix(bg,overlay(bg,foil),uFoil*.36);
 vec2 pixel=vec2(su.x,1.-su.y)*vec2(1024.,1536.);
 vec2 boot1=pixel-vec2(204.,1446.), boot2=pixel-vec2(708.,1506.);
 boot1.y-=boot1.x*.148;
 boot2.y+=boot2.x*.207;
 float contact=1.-smoothstep(0.,1.,min(length(boot1/vec2(188.,27.)),length(boot2/vec2(190.,28.))));
 bg*=mix(vec3(1.),vec3(.31,.49,.81),contact);
 vec3 col=mix(bg,subject,sub.a);
 float sweep=pow(max(0.,sin((uv.x*.83+uv.y*.35+uView.x*1.8+uView.y*.9)*6.283)),12.);
 // Keep material regions in source pixels so they follow subject depth and scale.
 float guard=smoothstep(100.,172.,length(pixel-vec2(352.,145.)));
 vec2 axis=vec2(.7071,.7071);
 vec2 board=pixel-vec2(516.,733.);
 float across=dot(board,vec2(-axis.y,axis.x));
 float along=dot(board,axis);
 float ends=length(vec2(max(0.,abs(along)-493.),across));
 float gold=smoothstep(.14,.37,sub.r-sub.b)*smoothstep(.29,.61,sub.r);
 float ink=(1.-smoothstep(114.,134.,ends))*gold*sub.a;
 float spec=pow(max(0.,cos(along*.009+across*.003+uView.x*10.-uView.y*6.)),8.);
 float grain=hash(floor(pixel*.7));
 col+=vec3(1.,.84,.53)*ink*spec*(.3+.36*grain)*uFoil;
 // Snow goggles catch a narrower highlight than the printed foil.
 vec2 lens=pixel-vec2(307.,174.);
 float glass=(1.-smoothstep(.88,1.12,length(lens/vec2(55.,54.))))*smoothstep(.32,.68,sub.r-sub.b)*sub.a;
 float shine=1.-smoothstep(0.,14.,abs(lens.x-.35*lens.y+122.*uView.x+55.*uView.y+12.));
 col+=glass*shine*vec3(.36,.64,.81)*uFoil;
 col+=foil*sweep*uFoil*.24*mix(.16,1.,guard)*clamp(1.-.7*min(col.g,col.b),.28,1.);
 float band=pow(max(0.,sin((uv.x*.83+uv.y*.35+uView.x*1.8+uView.y*.9)*6.283)),140.);
 col+=band*vec3(.05,.07,.09)*guard*uFoil;
 float line=1.-smoothstep(.06,.25,texture2D(tLine,clamp(su,0.,1.)).r);
 col+=vec3(1.,.94,.78)*line*inside(su)*sub.a*sweep*uFoil*.22;
 float snow=(1.-sub.a)*(1.-smoothstep(.36,.56,bu.y))*smoothstep(.43,.85,bg.b);
 col+=vec3(.76,.9,1.)*star(bu)*uFoil*(.13+snow*1.2)*(1.-sub.a);
 // The sweep crosses the card once, before the rarity mark catches the light.
 float travel=smoothstep(.21,.81,uReveal);
 float trace=uv.x+.31*uv.y-mix(-.25,1.56,travel);
 float ray=exp(-trace*trace*130.);
 col+=vec3(.94,.96,1.)*ray*uFoil*mix(.025,.21,guard);
 col+=vec3(1.,.87,.56)*ink*ray*.47*uFoil;
 vec4 text=texture2D(tText,uv);col=mix(col,text.rgb*(1.+.32*sweep*uFoil),text.a);
 vec2 badge=(uv-vec2(.83,.89))*vec2(1.,1.5);
 float lit=smoothstep(.67,.84,uReveal)*(1.-smoothstep(.84,1.,uReveal));
 float halo=exp(-dot(badge,badge)*125.);
 col+=vec3(1.,.78,.28)*lit*halo*(.27+.54*text.a)*uFoil;
 col+=vec3(1.,.9,.57)*text.a*ray*.37*uFoil;
 gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const edgeFragment =
  shared +
  `void main(){vec3 col=mix(vec3(.035,.032,.03),spectrum(wave(vUv))*.35,.05+uFoil*.12);gl_FragColor=vec4(col+vec3(.03,.025,.015),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// The rear shares the front UVs; compensate for viewing it from the opposite side.
const backFragment =
  shared +
  `uniform sampler2D tBack;
void main(){vec4 art=texture2D(tBack,vec2(1.-vUv.x,vUv.y));vec2 p=vUv-.5;float filigree=.5+.5*sin(length(p*vec2(1.,1.5))*100.+noise(p*15.)*4.);vec3 col=mix(vec3(.025,.042,.064),vec3(.085,.092,.11),filigree*.35);float border=step(.465,max(abs(p.x),abs(p.y)));col=mix(col,spectrum(wave(vUv))*.55,border);col+=spectrum(wave(vUv))*uFoil*.08;col=mix(col,art.rgb,art.a);float glint=pow(max(0.,cos((vUv.x*.95+vUv.y*.4+uView.x*1.6+uView.y*.8)*6.283)),14.);col+=glint*uFoil*(vec3(.03,.04,.06)+.32*art.rgb);gl_FragColor=vec4(pow(col,vec3(2.2)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// Sample snow day for the interactive HeyGo prototype. Edits live in this page only.
let journal = {
  day: "2026-12-17",
  resort: "云顶滑雪公园",
  move: "连续换刃",
  moment: "单日滑行 10 趟",
};
function backTexture(bg) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1536;
  const g = c.getContext("2d"),
    gold = "#e9c27c",
    pale = "#ffe6ab";
  const grad = g.createLinearGradient(0, 0, 220, 1536);
  grad.addColorStop(0, "#061631");
  grad.addColorStop(0.46, "#12386a");
  grad.addColorStop(1, "#040f23");
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 1536);
  function line(x, y, X, Y, w = 2, color = gold) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke();
  }
  function label(txt, y, font, tracking = 0, col = gold) {
    g.textAlign = "center";
    g.font = font;
    g.fillStyle = col;
    g.letterSpacing = tracking + "px";
    g.fillText(txt, 512 + tracking / 2, y);
  }
  function gem(x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s * 0.64, s);
    g.rotate(Math.PI / 4);
    g.fillStyle = pale;
    g.fillRect(-0.7, -0.7, 1.4, 1.4);
    g.restore();
  }
  for (const inset of [19, 30, 52]) {
    g.lineWidth = inset === 30 ? 5 : 2;
    g.strokeStyle = gold;
    g.strokeRect(inset, inset, 1024 - 2 * inset, 1536 - 2 * inset);
  }
  for (let x of [52, 972])
    for (let y of [52, 1484]) {
      g.save();
      g.translate(x, y);
      g.scale(x == 52 ? 1 : -1, y == 52 ? 1 : -1);
      line(0, 93, 93, 0, 3);
      line(0, 105, 105, 0);
      gem(26, 26, 16);
      g.restore();
    }
  label(config.collection, 156, "bold 33px Arial", 8, pale);
  line(245, 221, 462, 221);
  line(562, 221, 779, 221);
  gem(512, 221, 20);
  const rows = [
    ["雪场", journal.resort],
    ["动作", journal.move],
    ["成就", journal.moment],
  ].filter(([, v]) => v);
  const custom = !!(rows.length || journal.day);
  g.save();
  if (custom) {
    g.translate(512, 494);
    g.scale(0.6, 0.6);
    g.translate(-512, -691);
  }
  for (let i = 0; i < 180; i++) {
    const t = (i * Math.PI) / 90,
      r = 364 + (i % 5 === 0 ? 22 : 6 * Math.cos((i * Math.PI) / 5));
    line(
      512 + Math.cos(t) * 343,
      691 + Math.sin(t) * 343,
      512 + Math.cos(t) * r,
      691 + Math.sin(t) * r,
      i % 5 === 0 ? 3 : 1.5,
      "#c2a674",
    );
  }
  function circle(r) {
    g.beginPath();
    g.arc(512, 691, r, 0, Math.PI * 2);
  }
  g.save();
  circle(321);
  g.clip();
  g.drawImage(bg, 35, 465, 940, 940, 191, 370, 642, 642);
  g.restore();
  for (const r of [321, 330, 342]) {
    circle(r);
    g.strokeStyle = gold;
    g.lineWidth = r === 321 ? 6 : 2;
    g.stroke();
  }
  for (let i of [-1, 1]) gem(512 + i * 387, 691, 17);
  g.restore();
  if (custom) {
    label(config.title, 851, "italic bold 120px Georgia,serif", 0, pale);
    label(
      journal.day ? journal.day.replaceAll("-", "  /  ") : config.tagline,
      924,
      "bold 38px Arial",
      3,
    );
    if (!rows.length) rows.push(["项目", "单板滑雪"]);
    rows.forEach(([key, value], i) => {
      const y = 1150 + (i - (rows.length - 1) / 2) * 104;
      line(145, y - 59, 879, y - 59, 1, "#67809b");
      g.letterSpacing = "0px";
      g.fillStyle = gold;
      g.font = "500 38px sans-serif";
      g.textAlign = "left";
      g.fillText(key, 145, y + 8);
      g.textAlign = "right";
      g.fillStyle = "#f9f4e8";
      g.font = "bold 44px sans-serif";
      g.fillText(value, 879, y + 9, 604);
    });
  } else {
    label(config.title, 1216, "italic bold 155px Georgia,serif", 0, pale);
    label(
      config.technique.toUpperCase() + "    /    " + config.rarity,
      1298,
      "bold 30px Arial",
      5,
    );
  }
  line(146, 1398, 363, 1398);
  line(661, 1398, 878, 1398);
  gem(146, 1398, 10);
  gem(878, 1398, 10);
  label(
    config.edition.replace("No.", "No. "),
    1415,
    "italic 54px Georgia,serif",
    1,
    pale,
  );
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}
async function init() {
  config = await fetch("./card-config.json?v=4").then((r) => {
    if (!r.ok) throw Error("Card unavailable");
    return r.json();
  });
  const loader3d = new GLTFLoader();
  $("ridge").style.backgroundImage = "url(" + config.assets.background + ")";
  document.title = (config.title || "CARD TITLE") + " — HOLO CARD STUDIO";
  for (const [id, key] of Object.entries({
    "card-title": "title",
    subtitle: "subtitle",
    edition: "edition",
  }))
    if (config[key] && $(id)) $(id).textContent = config[key];
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: false,
    powerPreference: "default",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1;
  stage.append(renderer.domElement);
  // Use the same request mode as the same-origin image preloads and CSS background.
  const loader = new THREE.TextureLoader().setCrossOrigin(undefined);
  const names = ["subject", "background", "text", "lineart"];
  const [gltf, ...textures] = await Promise.all([
    loader3d.loadAsync(config.assets.model),
    ...names.map((name) => loader.loadAsync(config.assets[name])),
  ]);
  textures.forEach((t) => {
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  });
  const prm = config.parameters || {};
  uniforms = {
    tSubject: { value: textures[0] },
    tBackground: { value: textures[1] },
    tText: { value: textures[2] },
    tLine: { value: textures[3] },
    tBack: { value: backTexture(textures[1].image) },
    uReveal: { value: 1 },
    uTime: { value: 0 },
    uView: { value: new THREE.Vector3(0, 0, 1) },
    uFoil: { value: prm.foil ?? 0.65 },
    uScale: { value: prm.subjectScale ?? 1.25 },
    uDepth: { value: prm.subjectDepth ?? 0.4 },
    uBgDepth: { value: prm.backgroundDepth ?? -0.25 },
    uSafeScale: { value: config.safeArea?.scale ?? 1.12 },
    uSafeOffset: {
      value: new THREE.Vector2(...(config.safeArea?.offset ?? [-0.06, -0.085])),
    },
  };
  const frontMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    side: THREE.FrontSide,
  });
  const edgeMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: edgeFragment,
  });
  const backMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: backFragment,
  });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xbfa26b });
  root = new THREE.Group();
  root.add(gltf.scene);
  scene.add(root);
  gltf.scene.traverse((ob) => {
    if (!ob.isMesh) return;
    const role = ob.material?.name;
    if (role === "web_front") {
      ob.material = frontMat;
      face = ob;
    } else if (role === "web_back") ob.material = backMat;
    else if (role === "web_gold") ob.material = goldMat;
    else if (role === "web_text") ob.visible = false;
    else ob.material = edgeMat;
  });
  if (!face)
    throw Error("The Blender model is missing the web_front material.");
  setupControls();
  setupGyro();
  new ResizeObserver(resize).observe(stage);
  resize();
  setupJournal();
  document.body.classList.remove("pending");
  loading.remove();
  window.__holo = {
    ready: true,
    config,
    renderer,
    root,
    uniforms,
    reset,
    modelSource: config.assets.model,
  };
  start();
}
let gyroOn = false,
  gyroBase,
  gyroLast,
  gyroTimer,
  frameId,
  intro = !reduced,
  started = 0,
  notice;
const inverse = new THREE.Matrix4();
const plane = () => (flipped ? Math.PI : 0);
function resize() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  const aspect = w / h,
    hh = Math.max(5.09, 3.64 / aspect) / targetZoom;
  camera.left = -hh * aspect;
  camera.right = -camera.left;
  camera.top = hh;
  camera.bottom = -hh;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  wake();
}
function say(s) {
  clearTimeout(notice);
  $("message").textContent = s;
  notice = setTimeout(() => ($("message").textContent = ""), 2400);
}
function setAuto(on) {
  auto = on;
  $("auto").setAttribute("aria-pressed", String(on));
  $("auto").querySelector("span").textContent = on ? "暂停" : "自动";
  $("play").setAttribute("d", on ? "M8 5v14m8-14v14" : "M6 4v16l13-8Z");
  if (on) {
    endIntro();
    setGyro(false);
    elapsed = 0;
    wake();
  }
}
function endIntro() {
  if (!intro) return;
  intro = false;
  uniforms.uReveal.value = 1;
  targetX = rotationX = 0;
  targetY = rotationY = 0;
  wake();
}
function stop() {
  endIntro();
  setAuto(false);
  setGyro(false);
}
function reset() {
  stop();
  targetX = 0;
  targetY = plane();
  targetZoom = 1;
  resize();
}
function flip() {
  stop();
  flipped = !flipped;
  targetY = plane();
  targetX = 0;
  $("flip").querySelector("span").textContent = flipped ? "正面" : "翻面";
  $("edit").hidden = !flipped;
  $("gesture").hidden = flipped;
  $("save").lastChild.textContent = flipped ? "保存卡背" : "保存卡片";
  wake();
}
function orient(e) {
  if (!gyroOn || e.beta == null || e.gamma == null) return;
  clearTimeout(gyroTimer);
  gyroLast = e;
  if (!gyroBase) gyroBase = e;
  const a =
    ((screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI) / 180;
  const b = e.beta - gyroBase.beta,
    g = e.gamma - gyroBase.gamma;
  targetX = THREE.MathUtils.clamp(
    (b * Math.cos(a) - g * Math.sin(a)) * 0.014,
    -0.38,
    0.38,
  );
  targetY =
    plane() +
    THREE.MathUtils.clamp(
      (g * Math.cos(a) + b * Math.sin(a)) * 0.022,
      -0.54,
      0.54,
    );
  wake();
}
function setGyro(on) {
  gyroOn = on;
  gyroBase = gyroLast = null;
  clearTimeout(gyroTimer);
  $("gyro").setAttribute("aria-pressed", String(on));
  if (on) {
    endIntro();
    setAuto(false);
    window.addEventListener("deviceorientation", orient);
    gyroTimer = setTimeout(() => {
      if (!gyroLast) {
        setGyro(false);
        say("未收到感应数据，可以拖动卡片");
      }
    }, 3000);
  } else window.removeEventListener("deviceorientation", orient);
}
function setupGyro() {
  if (
    !matchMedia("(pointer:coarse)").matches ||
    !window.DeviceOrientationEvent ||
    !isSecureContext
  )
    return;
  $("gyro").hidden = false;
  $("gyro").onclick = async () => {
    if (gyroOn) return setGyro(false);
    try {
      if (
        DeviceOrientationEvent.requestPermission &&
        (await DeviceOrientationEvent.requestPermission()) !== "granted"
      )
        throw Error();
      setGyro(true);
    } catch {
      say("未开启感应，可以拖动卡片");
    }
  };
}
function setupJournal() {
  window.addEventListener("message", (e) => {
    if (e.source !== parent || e.origin !== location.origin) return;
    if (e.data === "pause-card") {
      stop();
      $("journal").close();
      $("settings").close();
    }
    if (e.data === "open-card") {
      if (flipped) flip();
      reset();
      rotationY = rotationX = 0;
      started = 0;
      intro = !reduced;
      wake();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]"))
      $("back").click();
  });
  const panel = $("journal"),
    fields = ["day", "resort", "move", "moment"];
  $("edit").onclick = () => {
    for (const id of fields) $(id).value = journal[id] || "";
    panel.showModal();
  };
  $("cancel").onclick = () => panel.close();
  $("clear").onclick = () => {
    for (const id of fields) $(id).value = "";
  };
  $("note").onsubmit = (e) => {
    e.preventDefault();
    journal = Object.fromEntries(fields.map((id) => [id, $(id).value.trim()]));
    const rear = uniforms.tBack;
    rear.value.dispose();
    rear.value = backTexture(uniforms.tBackground.value.image);
    $("edit").querySelector("span").textContent = Object.values(journal).some(
      Boolean,
    )
      ? "编辑滑雪记录"
      : "记录这次滑雪";
    panel.close();
    reset();
  };
}
function setupControls() {
  let first = null,
    pid = null;
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    stop();
    pid = e.pointerId;
    dragging = true;
    stage.setPointerCapture(pid);
    first = last = { x: e.clientX, y: e.clientY };
    stage.focus({ preventScroll: true });
  });
  stage.addEventListener("pointermove", (e) => {
    if (!dragging || pid !== e.pointerId) return;
    if (first && Math.hypot(first.x - e.clientX, first.y - e.clientY) < 6)
      return;
    first = null;
    targetY = THREE.MathUtils.clamp(
      targetY + (e.clientX - last.x) * 0.006,
      plane() - 0.6,
      plane() + 0.6,
    );
    targetX = THREE.MathUtils.clamp(
      targetX + (e.clientY - last.y) * 0.004,
      -0.38,
      0.38,
    );
    last = { x: e.clientX, y: e.clientY };
    wake();
  });
  function end(e) {
    if (pid !== e.pointerId) return;
    if (first && e.type === "pointerup") flip();
    first = null;
    dragging = false;
    pid = null;
  }
  for (const t of ["pointerup", "pointercancel", "lostpointercapture"])
    stage.addEventListener(t, end);
  stage.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      targetZoom = THREE.MathUtils.clamp(
        targetZoom - e.deltaY * 0.001,
        0.8,
        1.06,
      );
      resize();
    },
    { passive: false },
  );
  stage.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (
      ![
        "f",
        "r",
        "enter",
        " ",
        "arrowleft",
        "arrowright",
        "arrowup",
        "arrowdown",
      ].includes(k)
    )
      return;
    e.preventDefault();
    if (k === "r") return reset();
    if (k === "f" || k === "enter" || k === " ") return flip();
    stop();
    targetY = THREE.MathUtils.clamp(
      targetY + 0.075 * ((k === "arrowright") - (k === "arrowleft")),
      plane() - 0.6,
      plane() + 0.6,
    );
    targetX = THREE.MathUtils.clamp(
      targetX + 0.06 * ((k === "arrowdown") - (k === "arrowup")),
      -0.38,
      0.38,
    );
    wake();
  };
  $("flip").onclick = flip;
  $("reset").onclick = reset;
  $("auto").onclick = () => setAuto(!auto);
  $("save").onclick = save;
  const panel = $("settings");
  function fitSettings() {
    if (panel.open)
      document.body.style.setProperty(
        "--panel-height",
        panel.offsetHeight + "px",
      );
  }
  new ResizeObserver(fitSettings).observe(panel);
  $("tune").onclick = () => {
    if (flipped) flip();
    else stop();
    panel.showModal();
    fitSettings();
  };
  $("close").onclick = () => panel.close();
  panel.onclick = (e) => {
    const r = panel.getBoundingClientRect();
    if (
      e.target === panel &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom)
    )
      panel.close();
  };
  const defaults = [];
  for (const [id, key] of [
    ["foil", "uFoil"],
    ["scale", "uScale"],
    ["depth", "uDepth"],
    ["bg-depth", "uBgDepth"],
  ]) {
    const input = $(id),
      v = id === "scale" ? 1 : uniforms[key].value;
    input.oninput = () => {
      const val = +input.value;
      uniforms[key].value =
        id === "scale" ? config.parameters.subjectScale / val : val;
      $(id + "-value").value =
        id === "foil" || id === "scale"
          ? Math.round(val * 100) + "%"
          : val.toFixed(2);
      wake();
    };
    defaults.push(() => {
      input.value = v;
      input.oninput();
    });
  }
  $("defaults").onclick = () => defaults.forEach((f) => f());
  $("defaults").onclick();
}
function draw(x, y, cam = camera) {
  root.rotation.set(x, y, 0);
  root.updateMatrixWorld(true);
  uniforms.uView.value
    .copy(cam.position)
    .applyMatrix4(inverse.copy(root.matrixWorld).invert())
    .normalize();
  renderer.render(scene, cam);
}
function save() {
  const cam = new THREE.OrthographicCamera(
    -3.15,
    3.15,
    4.725,
    -4.725,
    0.1,
    100,
  );
  cam.position.z = 20;
  const ratio = renderer.getPixelRatio(),
    side = flipped ? "back" : "front";
  try {
    endIntro();
    renderer.setPixelRatio(1);
    renderer.setSize(1024, 1536, false);
    draw(0, plane(), cam);
    const a = document.createElement("a");
    a.download = "Jason-002-" + side + ".png";
    a.href = renderer.domElement.toDataURL("image/png");
    a.click();
    say("已生成" + (flipped ? "背" : "正") + "面 PNG · 1024 × 1536");
  } catch {
    say("导出失败，请重试");
  } finally {
    renderer.setPixelRatio(ratio);
    resize();
    draw(rotationX, rotationY);
  }
}
function wake() {
  if (root && !frameId && !document.hidden)
    frameId = requestAnimationFrame(animate);
}
function animate(now) {
  frameId = 0;
  if (document.hidden) return;
  if (!started) started = now;
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  elapsed += dt;
  if (intro) {
    const t = Math.min((now - started) / 2000, 1);
    uniforms.uReveal.value = t;
    const q = Math.min(1, t / 0.74);
    targetY = rotationY = -1.16 * (1 - q) ** 3 + 0.095 * Math.sin(Math.PI * q);
    targetX = rotationX = 0.13 * (1 - q) ** 2;
    if (t >= 1) endIntro();
  }
  if (auto) {
    targetY = plane() + Math.sin(elapsed * 1.04) * 0.32;
    targetX = Math.sin(elapsed * 1.65) * 0.105;
  }
  const ease = reduced ? 1 : 1 - Math.exp(-dt * (dragging ? 18 : 9));
  rotationX += (targetX - rotationX) * ease;
  rotationY += (targetY - rotationY) * ease;
  uniforms.uTime.value = reduced && !auto ? 0 : elapsed;
  draw(rotationX, rotationY);
  if (
    intro ||
    auto ||
    Math.abs(rotationX - targetX) + Math.abs(rotationY - targetY) > 0.0004
  )
    wake();
}
function start() {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      frameId = 0;
      wake();
    } else {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  });
  wake();
}
init().catch((e) => {
  console.error(e);
  loading.querySelector("span").textContent =
    "无法开启 3D 效果，可长按图片保存";
  window.__holo = { ready: false, error: e.message };
});
