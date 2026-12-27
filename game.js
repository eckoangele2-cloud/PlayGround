import * as THREE from 'three';

const mount = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111923);
scene.fog = new THREE.Fog(0x111923, 9, 24);
const camera = new THREE.PerspectiveCamera(43, innerWidth / innerHeight, 0.1, 80);
camera.position.set(0, 2.55, 9.5);
camera.lookAt(0, 1.25, -1.1);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xb7d7ec, 0x171b20, 1.45));
const key = new THREE.DirectionalLight(0xffe7bd, 3.0); key.position.set(-3, 7, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
const cyanLight = new THREE.PointLight(0x4dbbff, 22, 10); cyanLight.position.set(-3, 3.3, -2); scene.add(cyanLight);
const acidLight = new THREE.PointLight(0xd8ff54, 16, 8); acidLight.position.set(4, 3.2, -3); scene.add(acidLight);
const redLight = new THREE.PointLight(0xff7358, 7, 8); redLight.position.set(0, 3.6, 0); scene.add(redLight);

const mat = (color, roughness = .65, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const floorMat = mat(0x222b33, .9, .15), darkMat = mat(0x111820, .7, .3), wallMat = mat(0x1a232c, .85), trimMat = mat(0x394650, .5, .35), yellowMat = mat(0xd8ff54, .4, .15), botMat = mat(0x8997a1, .43, .55), botDark = mat(0x36434d, .45, .55), glassMat = new THREE.MeshStandardMaterial({ color: 0x69dfff, emissive: 0x187ca8, emissiveIntensity: 1.4, roughness: .25, metalness: .3 });
function box(parent, name, pos, scale, material, cast = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(...scale), material); m.name = name; m.position.set(...pos); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
function cylinder(parent, name, pos, radiusTop, radiusBottom, height, material, segments = 16, rot = [0,0,0]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material); m.name = name; m.position.set(...pos); m.rotation.set(...rot); m.castShadow = true; parent.add(m); return m; }

// Compact, procedural training-range environment.
box(scene, 'range floor', [0,-.12,-3], [14,.24,24], floorMat);
const grid = new THREE.GridHelper(14, 28, 0x5a6a70, 0x34434a); grid.position.set(0,.012,-3); grid.material.transparent = true; grid.material.opacity = .34; scene.add(grid);
box(scene, 'back wall', [0,3,-8.2], [14,6,.35], wallMat);
box(scene, 'back light strip', [0,5.72,-7.98], [13,.035,.05], yellowMat, false);
for (let x=-6; x<=6; x+=2) { box(scene, 'wall rib', [x,3,-7.93], [.055,5.7,.09], trimMat, false); }
for (const x of [-6.6,6.6]) { box(scene, 'side wall', [x,2.8,-2], [.3,5.6,12], wallMat); box(scene, 'side neon', [x*.985,2.1,-2], [.06,.035,10], x<0?glassMat:yellowMat,false); }
for (let z=0; z>-8; z-=2) { box(scene,'floor lane marker',[0,.015,z],[.035,.012,.9],trimMat,false); }
for (const x of [-5.1,5.1]) { box(scene,'hazard stripe',[x,.02,-2.4],[.22,.02,9],yellowMat,false); }
// Overhead gantry and status lamps.
box(scene,'ceiling beam',[0,5.15,-3],[13,.22,.3],darkMat);
for (let x=-5.5;x<=5.5;x+=1.1){const lamp=box(scene,'overhead lamp',[x,5,-3],[.22,.035,.12],x%2?glassMat:yellowMat,false); lamp.material=lamp.material.clone();lamp.material.emissiveIntensity=1.3;}
// Target podium.
box(scene,'target base',[1.5,.48,-3.35],[1.6,.85,1.15],darkMat);
box(scene,'target face',[1.5,.92,-2.74],[1.35,.055,.045],yellowMat,false);
for (const x of [.95,2.05]) { cylinder(scene,'podium legs',[x,.22,-3.35],.08,.08,.42,trimMat); }

// Cute, clearly mechanical target bot.
const bot = new THREE.Group(); bot.position.set(1.48, .96, -3.18); scene.add(bot);
const body = new THREE.Group(); bot.add(body);
const torso = box(body,'bot torso',[0,.48,0],[.78,.9,.48],botMat);
box(body,'bot chest panel',[0,.49,.253],[.46,.39,.045],botDark,false);
box(body,'bot display',[0,.6,.281],[.29,.11,.018],glassMat,false);
box(body,'bot belly label',[0,.37,.282],[.18,.035,.018],yellowMat,false);
const head = new THREE.Group(); head.position.set(0,1.15,0); body.add(head);
box(head,'bot head',[0,0,0],[.64,.48,.52],botMat);
box(head,'bot visor',[0,.015,.271],[.46,.14,.032],darkMat,false);
for(const x of [-.13,.13]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.043,12,8),glassMat);eye.position.set(x,.018,.296);head.add(eye);}
for(const side of [-1,1]){
  const arm = new THREE.Group(); arm.position.set(side*.48,.67,0); body.add(arm);
  cylinder(arm,'bot shoulder',[0,0,0],.13,.13,.18,botDark,12,[0,0,Math.PI/2]);
  box(arm,'bot arm',[side*.04,-.22,0],[.17,.42,.18],botMat);
  const hand=box(arm,'bot hand',[side*.04,-.46,.03],[.22,.16,.23],botDark);
  arm.userData.side=side; body.userData['arm'+side]=arm;
  cylinder(body,'bot leg',[side*.2,-.16,0],.1,.1,.42,botDark,12);
  box(body,'bot boot',[side*.2,-.39,.09],[.27,.12,.38],botMat);
}
// Behind-bot glowing target rings.
for (const radius of [.82,.55,.27]) { const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.018,8,48),new THREE.MeshBasicMaterial({color:radius===.27?0xd8ff54:0x57d8ff,transparent:true,opacity:.52}));ring.position.set(1.48,1.95,-3.8);scene.add(ring); }
const botGlow=new THREE.PointLight(0x4dd9ff,4,3);botGlow.position.set(1.48,2.1,-3.2);scene.add(botGlow);

// The toy-like arcade blaster is a decorative range prop, not a first-person weapon.
const gunPivot = new THREE.Group(); gunPivot.position.set(2.55,1.13,2.7); scene.add(gunPivot);
const gun = new THREE.Group(); gunPivot.add(gun);
const gunMetal=mat(0x8795a0,.32,.72), gunDark=mat(0x28333d,.45,.52), gunAccent=mat(0xd8ff54,.35,.2);
box(gun,'blaster body',[0,0,0],[.85,.42,1.4],gunMetal);
box(gun,'blaster top rail',[0,.24,-.13],[.56,.11,.88],gunDark);
box(gun,'blaster muzzle',[0,.015,-.88],[.48,.3,.45],gunDark);
box(gun,'muzzle opening',[0,.015,-1.115],[.27,.18,.018],darkMat,false);
box(gun,'grip',[0,-.38,.34],[.37,.62,.4],gunDark).rotation.x=-.28;
box(gun,'grip inlay',[0,-.48,.29],[.24,.32,.04],gunAccent,false).rotation.x=-.28;
box(gun,'power cell',[.29,.04,.18],[.08,.22,.5],glassMat,false);
box(gun,'sight',[0,.34,-.53],[.09,.12,.15],gunAccent,false);
gun.rotation.y=.13; gun.rotation.x=-.035;
const muzzleGlow=new THREE.PointLight(0x9aff6a,0,4); muzzleGlow.position.set(2.55,1.2,1.35);scene.add(muzzleGlow);
const projectileMat=new THREE.MeshBasicMaterial({color:0xd8ff54});
const projectiles=[];
const debris=[];
let currentWeapon='revolver',busy=false,streak=0,score=0,round=1,gameOver=false,soundOn=true,audioCtx=null,toastTimer;
const odds={revolver:6,sniper:20,minigun:4000};
const weaponConfig={
  revolver:{body:[.85,.42,1.4], accent:'classic six-shot cylinder'},
  sniper:{body:[.72,.34,1.72], accent:'long-range precision'},
  minigun:{body:[1.02,.46,1.38], accent:'quad-barrel wildcard'}
};

function setWeapon(type){
  if(busy||gameOver)return;
  currentWeapon=type;
  document.querySelectorAll('.weapon-card').forEach(card=>{const active=card.dataset.weapon===type;card.classList.toggle('active',active);card.setAttribute('aria-pressed',String(active));});
  buildWeapon(type);
  const descriptors={revolver:'Six chambers. One bad beat.',sniper:'A long shot with steady odds.',minigun:'Four thousand chances to shine.'};
  document.querySelector('#action-subtitle').textContent=descriptors[type];
}
function buildWeapon(type){
  gun.clear();
  const add=(n,p,s,m)=>box(gun,n,p,s,m);
  if(type==='revolver'){
    add('revolver frame',[0,0,0],[.76,.4,1.15],gunMetal);add('revolver barrel',[0,.04,-.75],[.27,.27,.9],gunDark);add('revolver barrel stripe',[0,.04,-.75],[.275,.275,.12],gunAccent);
    cylinder(gun,'six chamber cylinder',[0,-.02,.1],.31,.31,.45,gunDark,12,[Math.PI/2,0,0]);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;const pin=cylinder(gun,'chamber detail',[Math.cos(a)*.235,-.02,.1+Math.sin(a)*.235],.047,.047,.46,gunAccent,8,[Math.PI/2,0,0]);}
    const grip=add('grip',[0,-.4,.32],[.35,.6,.36],gunDark);grip.rotation.x=-.25;
    add('grip stripe',[0,-.46,.31],[.23,.32,.035],gunAccent).rotation.x=-.25;
    add('sight',[0,.28,-.58],[.08,.09,.13],gunAccent);
  }else if(type==='sniper'){
    add('rifle stock',[0,0,.36],[.46,.38,.88],gunDark);add('rifle chassis',[0,.04,-.12],[.58,.31,1.8],gunMetal);add('long barrel',[0,.035,-1.25],[.19,.19,1.25],gunDark);add('barrel band',[0,.035,-1.38],[.24,.24,.11],gunAccent);
    add('scope',[0,.34,-.18],[.21,.2,.83],gunDark);cylinder(gun,'scope eyepiece',[0,.34,.24],.14,.14,.09,glassMat,16,[Math.PI/2,0,0]);
    add('scope lens',[0,.34,-.61],[.15,.15,.025],glassMat);const grip=add('sniper grip',[0,-.35,.22],[.28,.53,.31],gunDark);grip.rotation.x=-.28;
    add('bipod left',[-.2,-.35,-.43],[.055,.65,.055],gunMetal).rotation.z=-.12;add('bipod right',[.2,-.35,-.43],[.055,.65,.055],gunMetal).rotation.z=.12;
  }else{
    add('minigun housing',[0,0,0],[.83,.48,1.22],gunMetal);add('minigun motor',[0,.05,.3],[.62,.49,.58],gunDark);
    for(let i=0;i<4;i++){const a=i*Math.PI/2;const x=Math.cos(a)*.19,y=.04+Math.sin(a)*.19;cylinder(gun,'rotating barrel',[x,y,-.98],.09,.09,1.12,gunDark,12,[Math.PI/2,0,0]);cylinder(gun,'barrel end',[x,y,-1.54],.105,.105,.13,gunAccent,12,[Math.PI/2,0,0]);}
    cylinder(gun,'rotor',[0,.04,-.39],.33,.33,.27,gunAccent,16,[Math.PI/2,0,0]);const grip=add('minigun grip',[0,-.4,.4],[.4,.58,.38],gunDark);grip.rotation.x=-.28;
    add('power cell',[.34,.02,.18],[.11,.24,.52],glassMat);
  }
  gunPivot.scale.setScalar(type==='sniper'?.9:type==='minigun'?.88:1);
}
function beep(freq=440,duration=.08,wave='sine',volume=.05){
  if(!soundOn)return;
  try{audioCtx ||= new(window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=wave;osc.frequency.setValueAtTime(freq,audioCtx.currentTime);gain.gain.setValueAtTime(volume,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);}catch{}
}
function showToast(title,detail,danger=false){const toast=document.querySelector('#toast');toast.innerHTML=`<div class="result-label">${danger?'MACHINE JAM':'CLEAN HIT'}</div><div class="result-title">${title}</div><div class="result-detail">${detail}</div>`;toast.classList.toggle('danger',danger);toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2100);}
function updateHud(){document.querySelector('#score').textContent=String(score).padStart(6,'0');document.querySelector('#streak').textContent=String(streak).padStart(2,'0');document.querySelector('#round').textContent=String(round).padStart(2,'0');document.querySelector('#payout').textContent='+'+(100+(streak*25));}
function makeSparkBurst(){for(let i=0;i<38;i++){const mesh=new THREE.Mesh(new THREE.SphereGeometry(.025+Math.random()*.045,6,5),new THREE.MeshBasicMaterial({color:[0xd8ff54,0x55dcff,0xffffff][i%3]}));mesh.position.set(1.48,1.72,-3.05);mesh.userData.velocity=new THREE.Vector3((Math.random()-.5)*3,Math.random()*3+.3,(Math.random()-.5)*2);mesh.userData.life=1.25;scene.add(mesh);debris.push(mesh);}}
function shoot(){
  if(busy||gameOver)return;
  busy=true;document.querySelector('#fire-button').disabled=true;document.querySelector('#turn-status').textContent='LOCKING IN';document.querySelector('#button-state').textContent='ROLLING THE ODDS';document.querySelector('#action-title').textContent='Here we go…';document.querySelector('#toast').classList.remove('show');
  beep(160,.12,'triangle',.045);gunPivot.rotation.x=-.045;gunPivot.position.y=1.13+.05;
  muzzleGlow.intensity=26;setTimeout(()=>muzzleGlow.intensity=0,105);
  const jam=Math.random()<1/odds[currentWeapon];
  setTimeout(()=>{
    if(jam){
      streak=0;round=1;gameOver=true;document.querySelector('#turn-status').textContent='RUN ENDED';document.querySelector('#action-title').textContent='The bot wins this one.';document.querySelector('#action-subtitle').textContent='Your score is safe. Shake it off and start a fresh run.';document.querySelector('#fire-button').hidden=true;document.querySelector('#restart-button').hidden=false;showToast('JAMMED!',`1 in ${odds[currentWeapon]} caught up with you. Run over.`,true);beep(90,.35,'sawtooth',.08);document.querySelector('.game-shell').classList.add('shake');setTimeout(()=>document.querySelector('.game-shell').classList.remove('shake'),420);bot.material=botMat;botGlow.color.set(0xff785d);setTimeout(()=>botGlow.color.set(0x4dd9ff),1200);
    }else{
      const earned=100+streak*25;streak++;round++;score+=earned;updateHud();document.querySelector('#turn-status').textContent='YOUR TURN';document.querySelector('#action-title').textContent='Nice shot.';document.querySelector('#action-subtitle').textContent=`+${earned} points banked. Feeling lucky?`;showToast(`+${earned} POINTS`,`Streak ×${streak} · ${odds[currentWeapon]===4000?'A wildly lucky':'A clean'} hit.`);beep(740,.08,'sine',.06);setTimeout(()=>beep(980,.12,'sine',.04),80);makeSparkBurst();body.rotation.z=.16;setTimeout(()=>body.rotation.z=0,300);body.userData.arm1.rotation.z=-.45;body.userData.armMinus1.rotation.z=.45;setTimeout(()=>{body.userData.arm1.rotation.z=0;body.userData.armMinus1.rotation.z=0;},500);
      setTimeout(()=>{if(!gameOver){document.querySelector('#action-title').textContent='Test your luck.';document.querySelector('#action-subtitle').textContent='Hit the bot. Beat the odds. Keep your streak alive.';}},1450);
    }
    busy=false;document.querySelector('#fire-button').disabled=false;document.querySelector('#button-state').textContent='PULL THE TRIGGER';gunPivot.rotation.x=0;gunPivot.position.y=1.13;
  },620);
}
function restart(){streak=0;round=1;gameOver=false;busy=false;updateHud();document.querySelector('#fire-button').hidden=false;document.querySelector('#fire-button').disabled=false;document.querySelector('#restart-button').hidden=true;document.querySelector('#turn-status').textContent='YOUR TURN';document.querySelector('#action-title').textContent='Test your luck.';document.querySelector('#action-subtitle').textContent='Hit the bot. Beat the odds. Keep your streak alive.';botGlow.color.set(0x4dd9ff);document.querySelector('#toast').classList.remove('show');}

document.querySelectorAll('.weapon-card').forEach(card=>card.addEventListener('click',()=>{setWeapon(card.dataset.weapon);beep(480,.045,'sine',.035);}));
document.querySelector('#fire-button').addEventListener('click',shoot);
document.querySelector('#restart-button').addEventListener('click',restart);
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!e.target.closest('button')){e.preventDefault();shoot();}if(e.key==='Escape')closeModal();});
document.querySelector('#sound-toggle').addEventListener('click',()=>{soundOn=!soundOn;document.querySelector('#sound-state').textContent=soundOn?'ON':'OFF';beep(530,.07);});
const modal=document.querySelector('#how-modal');
function openModal(){modal.hidden=false;}function closeModal(){modal.hidden=true;}
document.querySelector('#how-button').addEventListener('click',openModal);document.querySelector('#modal-close').addEventListener('click',closeModal);document.querySelector('#modal-play').addEventListener('click',closeModal);modal.addEventListener('click',e=>{if(e.target===modal)closeModal();});

function resize(){camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<600?49:43;camera.position.x=innerWidth<600?.35:0;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));}
window.addEventListener('resize',resize);
let elapsed=0;
function animate(){requestAnimationFrame(animate);const dt=Math.min(renderer.info.render.frame?1/60:1/60,.04);elapsed+=dt;head.rotation.y=Math.sin(elapsed*.8)*.09;head.rotation.x=Math.sin(elapsed*1.2)*.025;body.position.y=Math.sin(elapsed*1.8)*.035;gunPivot.position.x=2.55+Math.sin(elapsed*.6)*.035;gunPivot.rotation.z=Math.sin(elapsed*.8)*.009;botGlow.intensity=3.3+Math.sin(elapsed*2)*.5;
  for(let i=debris.length-1;i>=0;i--){const d=debris[i];d.userData.life-=dt;d.position.addScaledVector(d.userData.velocity,dt);d.userData.velocity.y-=3*dt;d.scale.multiplyScalar(.985);if(d.userData.life<=0){scene.remove(d);d.geometry.dispose();d.material.dispose();debris.splice(i,1);}}
  renderer.render(scene,camera);}
setWeapon('revolver');updateHud();animate();
