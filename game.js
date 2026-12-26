import * as THREE from 'three';
import { CatmullRomCurve3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const LAPS=3, NUM_CARS=6, ROAD_HALF=12, SAMPLES=900;
const COLORS=[0xffd54a,0xef4444,0x3b82f6,0x22c55e,0xa855f7,0xfb923c];
const NAMES=['YOU','KAZU','MIKE','SARA','LEO','NINA'];
// 鈴鹿風：スタート直線→S字（上昇）→デグナー（下降）→ヘアピン→バックストレート→130R→最終S
const TRACK_POINTS=[[0,7,-100],[80,7,-100],[170,7,-100],[185,8,-85],[190,9,-70],[175,9,-45],[160,9,-30],[110,11,10],[70,11,50],[50,11,100],[30,13,130],[10,13,140],[-10,13,135],[-20,11,110],[-30,9,90],[-25,9,65],[-25,9,40],[-45,8,25],[-65,7,35],[-75,7,60],[-70,7,85],[-120,7,95],[-160,7,100],[-190,7,65],[-185,9,30],[-180,10,10],[-170,11,-10],[-150,11,-50],[-180,7,-100],[-80,7,-100]].map(p=>new THREE.Vector3(p[0],p[1],p[2]));
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('game'),antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x87bfe8); scene.fog=new THREE.Fog(0x87bfe8,180,650);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,1000);
const sun=new THREE.DirectionalLight(0xffffff,2.2); sun.position.set(120,180,60); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-260; sun.shadow.camera.right=260; sun.shadow.camera.top=260; sun.shadow.camera.bottom=-260;
scene.add(sun,new THREE.HemisphereLight(0xbfd9ff,0x3a6b3a,.9),new THREE.AmbientLight(0xffffff,.25));
const curve=new CatmullRomCurve3(TRACK_POINTS,true,'catmullrom',.45);
const samples=[];
for(let i=0;i<SAMPLES;i++){const t=i/SAMPLES,p=curve.getPoint(t),tan=curve.getTangent(t).normalize();
const normal=new THREE.Vector3(-tan.z,0,tan.x).normalize();
samples.push({t,p,tan,normal,left:p.clone().addScaledVector(normal,ROAD_HALF),right:p.clone().addScaledVector(normal,-ROAD_HALF)});}
function nearestSample(pos){let best=0,bd=1e9;for(let i=0;i<SAMPLES;i++){const d=pos.distanceToSquared(samples[i].p);if(d<bd){bd=d;best=i;}}return{index:best,dist:Math.sqrt(bd)};}
function buildRoad(){
const pos=[],uv=[],idx=[];
samples.forEach((s,i)=>{pos.push(s.left.x,s.left.y,s.left.z,s.right.x,s.right.y,s.right.z);uv.push(i/SAMPLES*40,0,i/SAMPLES*40,1);});
for(let i=0;i<SAMPLES;i++){const a=i*2,b=((i+1)%SAMPLES)*2;idx.push(a,b,a+1,b,b+1,a+1);}
const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals();
const canvas=document.createElement('canvas'); canvas.width=canvas.height=256; const c=canvas.getContext('2d');
c.fillStyle='#333'; c.fillRect(0,0,256,256); c.fillStyle='#fff'; for(let x=0;x<256;x+=32) c.fillRect(x,118,16,20);
c.fillStyle='#e11'; c.fillRect(0,0,10,256); c.fillRect(246,0,10,256);
const tex=new THREE.CanvasTexture(canvas); tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:tex,roughness:.85})); mesh.receiveShadow=true; scene.add(mesh);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(700,700),new THREE.MeshStandardMaterial({color:0x4a8f3c,roughness:1}));
ground.rotation.x=-Math.PI/2; ground.position.y=-.05; ground.receiveShadow=true; scene.add(ground);
const barGeo=new THREE.BoxGeometry(1.6,1.1,2.2);
const bars=new THREE.InstancedMesh(barGeo,new THREE.MeshStandardMaterial({color:0xdc2626}),SAMPLES*2);
const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
samples.forEach((s,i)=>{for(const side of [1,-1]){const k=i*2+(side>0?0:1); e.set(0,Math.atan2(s.tan.x,s.tan.z),0); q.setFromEuler(e);
m.compose(s.p.clone().addScaledVector(s.normal,side*(ROAD_HALF+.9)).setY(s.p.y+.55),q,new THREE.Vector3(1,1,1)); bars.setMatrixAt(k,m);}});
bars.castShadow=true; scene.add(bars);
const gantry=new THREE.Group();
const post=new THREE.Mesh(new THREE.BoxGeometry(.6,7,.6),new THREE.MeshStandardMaterial({color:0x222})); post.position.set(-ROAD_HALF-1.2,3.5,0);
const post2=post.clone(); post2.position.x=ROAD_HALF+1.2;
const beam=new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF*2+3,1.2,1),new THREE.MeshStandardMaterial({color:0xfacc15})); beam.position.y=7;
gantry.add(post,post2,beam); gantry.position.copy(samples[0].p); gantry.lookAt(samples[10].p); scene.add(gantry);
}
buildRoad();
{const trunk=new THREE.CylinderGeometry(.35,.5,3,8), leaf=new THREE.ConeGeometry(2.6,6,10);
const trunks=new THREE.InstancedMesh(trunk,new THREE.MeshStandardMaterial({color:0x7a4a24}),120);
const leaves=new THREE.InstancedMesh(leaf,new THREE.MeshStandardMaterial({color:0x2f7d32}),120);
const m=new THREE.Matrix4(),q=new THREE.Quaternion();
for(let i=0;i<120;i++){let x=(Math.random()-.5)*560,z=(Math.random()-.5)*560,guard=0;
while(samples.some(s=>Math.hypot(s.p.x-x,s.p.z-z)<30)&&guard++<20){x=(Math.random()-.5)*560;z=(Math.random()-.5)*560;}
m.compose(new THREE.Vector3(x,1.5,z),q,new THREE.Vector3(1,1,1)); trunks.setMatrixAt(i,m);
m.compose(new THREE.Vector3(x,5.5,z),q,new THREE.Vector3(1,1,1)); leaves.setMatrixAt(i,m);}
trunks.castShadow=leaves.castShadow=true; scene.add(trunks,leaves);
const bMat=new THREE.MeshStandardMaterial({color:0x9aa5b5});
for(let i=0;i<14;i++){const x=(Math.random()-.5)*520,z=(Math.random()-.5)*520;
if(samples.some(s=>Math.hypot(s.p.x-x,s.p.z-z)<35)) continue;
const b=new THREE.Mesh(new THREE.BoxGeometry(18+Math.random()*12,12+Math.random()*18,14),bMat); b.position.set(x,6,z); b.castShadow=true; scene.add(b);}}
const CAR_SCALE=2.5; // GLBは約0.9x0.49x1.9mなので2.5倍で実車サイズに
function loadCarModel(file,lift,scale,match){new GLTFLoader().load(file,g=>{racers.forEach(r=>{if(!match(r))return; scene.remove(r.mesh); const m=g.scene.clone(); m.scale.setScalar(scale); m.userData.wheels=[]; m.traverse(o=>{if(o.isMesh){o.castShadow=true; o.receiveShadow=true; if(r.isPlayer){o.material=o.material.clone(); o.material.map=null; o.material.color.set(0x3366ff); o.material.metalness=.6; o.material.roughness=.35;} else if(!r.isPlayer){o.material=o.material.clone(); o.material.map=null; o.material.color.set(0xcccccc); o.material.metalness=.6; o.material.roughness=.4;}}}); r.mesh=m; r.carLift=lift; scene.add(m);});},undefined,()=>console.warn('GLBの読み込みに失敗しました: '+file));}
function loadCarModels(){loadCarModel('saibaa-panku-no-supootsu-kaa.glb',.68,2.8,r=>r.isPlayer); loadCarModel('kuroi-dendo-esu-yu-bui.glb',.83,2.5,r=>!r.isPlayer);}
const racers=[];
for(let i=0;i<NUM_CARS;i++){const mesh=new THREE.Group(); mesh.userData.wheels=[]; scene.add(mesh);
racers.push({name:NAMES[i],mesh,isPlayer:i===0,color:COLORS[i],pos:new THREE.Vector3(),yaw:0,speed:0,steer:0,sampleIdx:0,lap:1,progress:0,lapStartTime:0,lastLap:null,best:null,finished:false,finishedAt:null,aiOffset:(i%3-1)*4.5,aiSkill:.85+Math.random()*.15,boost:100});}
function placeGrid(){racers.forEach((r,i)=>{const idx=Math.floor(SAMPLES*.985-Math.floor(i/2)*8-(i%2)*3);
const s=samples[((idx%SAMPLES)+SAMPLES)%SAMPLES];
r.pos=s.p.clone().addScaledVector(s.normal,(i%2?-4.5:4.5)); r.yaw=Math.atan2(s.tan.x,s.tan.z); r.speed=0; r.sampleIdx=samples.indexOf(s); r.lap=1; r.progress=0; r.finished=false; r.lapStartTime=0; r.lastLap=null; r.best=null; r.finishedAt=null;});}
placeGrid();
loadCarModels();
let audioCtx=null,engineOsc=null,engineGain=null;
function initAudio(){if(audioCtx)return; audioCtx=new(window.AudioContext||window.webkitAudioContext)();
engineOsc=audioCtx.createOscillator(); engineOsc.type='sawtooth'; engineGain=audioCtx.createGain(); engineGain.gain.value=0;
const filt=audioCtx.createBiquadFilter(); filt.type='lowpass'; filt.frequency.value=900;
engineOsc.connect(filt).connect(engineGain).connect(audioCtx.destination); engineOsc.start();}
function beep(freq,dur=.15){if(!audioCtx)return; const o=audioCtx.createOscillator(),g=audioCtx.createGain(); o.frequency.value=freq; g.gain.value=.12; o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+dur);}
const $=id=>document.getElementById(id);
const hud=$('hud'),startScreen=$('startScreen'),resultScreen=$('resultScreen');
let state='menu',raceTime=0,countdownT=0,paused=false; const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;
if(e.code==='KeyR'&&state==='racing') startRace();
if(e.code==='KeyP'&&state==='racing') paused=!paused;
if(e.code==='Escape'&&state==='racing'){state='menu';hud.classList.add('hidden');startScreen.classList.remove('hidden');}
if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();});
addEventListener('keyup',e=>keys[e.code]=false);
let tiltGamma=0,tiltZero=0,tiltActive=false;
addEventListener('deviceorientation',e=>{if(e.gamma==null)return; tiltActive=true; tiltGamma=e.gamma;});
addEventListener('touchstart',()=>{keys['ArrowDown']=true;},{passive:true});
addEventListener('touchend',e=>{if(e.touches.length===0) keys['ArrowDown']=false;},{passive:true});
$('startBtn').addEventListener('click',()=>{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(()=>{}); initAudio();startRace();});
$('retryBtn').addEventListener('click',()=>{resultScreen.classList.add('hidden');startRace();});
function bindTouch(id,code){const el=$(id); el.addEventListener('touchstart',e=>{e.preventDefault();keys[code]=true;},{passive:false}); el.addEventListener('touchend',()=>keys[code]=false);}
bindTouch('btnLeft','ArrowLeft'); bindTouch('btnRight','ArrowRight'); bindTouch('btnGas','ArrowUp'); bindTouch('btnBrake','ArrowDown');
function fmt(t){if(t==null)return '--:--.---'; const m=Math.floor(t/60),s=t-m*60; return `${m}:${s.toFixed(3).padStart(6,'0')}`;}
function showMsg(txt,ms=1200){const m=$('message'); m.textContent=txt; m.classList.remove('hidden'); setTimeout(()=>m.classList.add('hidden'),ms);}
function startRace(){tiltZero=tiltGamma; placeGrid(); state='countdown'; raceTime=0; countdownT=3.999; paused=false;
startScreen.classList.add('hidden'); resultScreen.classList.add('hidden'); hud.classList.remove('hidden'); $('countdown').classList.remove('hidden');}
function finishRace(){state='finished'; $('countdown').classList.add('hidden');
const sorted=[...racers].sort((a,b)=>b.progress-a.progress);
$('resultTitle').textContent='🏁 FINISH!';
$('resultTable').innerHTML=sorted.map((r,i)=>`<div class="r${r.isPlayer?' me':''}"><span>${i+1}. ${r.name}</span><span>${r.finishedAt!=null?fmt(r.finishedAt):'DNF'}</span></div>`).join('');
$('resultSummary').textContent=`あなたのベストラップ: ${fmt(racers[0].best)} / 総合 ${sorted.indexOf(racers[0])+1}位`;
resultScreen.classList.remove('hidden'); if(engineGain) engineGain.gain.value=0;}

function updateProgress(r){
const n=nearestSample(r.pos);
if(r.sampleIdx>SAMPLES*.9&&n.index<SAMPLES*.1&&raceTime>5){
r.lastLap=raceTime-r.lapStartTime; r.lapStartTime=raceTime;
if(!r.best||r.lastLap<r.best) r.best=r.lastLap; r.lap++;
if(r.lap>LAPS&&!r.finished){r.finished=true; r.finishedAt=raceTime; if(r.isPlayer) showMsg('🏁 ゴール！');}}
r.sampleIdx=n.index; r.progress=(r.lap-1)*SAMPLES+n.index; r.offTrack=n.dist>ROAD_HALF+.4; r.pos.y=samples[n.index].p.y;
}
function updatePlayer(dt){
const r=racers[0]; const boosting=keys['ShiftLeft']||keys['ShiftRight'];
const braking=keys['ArrowDown']||keys['KeyS'];
if(boosting&&r.boost>0&&!braking&&r.speed>=0){r.speed+=34*dt; r.boost=Math.max(0,r.boost-28*dt);} else r.boost=Math.min(100,r.boost+8*dt);
// 常時アクセル：ブレーキ（下キー/S）以外は自動で加速（後退中はまず後退を止める）／ブレーキ→0以下でバック（強制10km/h）
if(!braking) r.speed+=r.speed<0?25*dt:22*dt;
if(braking) r.speed=r.speed>0.5?r.speed-30*dt:-10/3.6;
if(keys['Space']) r.speed-=Math.sign(r.speed)*55*dt;
const tiltDelta=tiltGamma-tiltZero; const targetSteer=tiltActive?(Math.abs(tiltDelta)<=10?0:-Math.sign(tiltDelta)*Math.min(1,(Math.abs(tiltDelta)-10)/40)):((keys['ArrowLeft']||keys['KeyA']?1:0)+(keys['ArrowRight']||keys['KeyD']?-1:0));
r.steer+=(targetSteer-r.steer)*Math.min(1,dt*(tiltActive?2.5:6));
// 高速ほど切れにくい飽和モデル（最大約2.2 rad/s）／後退時は speed が負なので旋回方向も自動で逆になる
r.yaw+=r.steer*2.2*(r.speed/(Math.abs(r.speed)+12))*dt*(r.offTrack?.55:1);
r.speed-=r.speed*.08*dt;
if(r.offTrack) r.speed-=Math.sign(r.speed)*18*dt;
r.speed=THREE.MathUtils.clamp(r.speed,-12,58+(boosting?12:0));
r.pos.x+=Math.sin(r.yaw)*r.speed*dt; r.pos.z+=Math.cos(r.yaw)*r.speed*dt;
// 壁判定：サンプルの法線・接線で壁を判定し、法線成分だけを反射（接線成分は保持＝壁に沿って滑る）
const wn=nearestSample(r.pos); const ws=samples[wn.index];
const rel=r.pos.clone().sub(ws.p).setY(0);
const tanH=new THREE.Vector3(ws.tan.x,0,ws.tan.z).normalize();
const lateral=rel.dot(ws.normal), longitudinal=rel.dot(tanH);
if(Math.abs(lateral)>ROAD_HALF+1.1){
const side=Math.sign(lateral);
r.pos.copy(ws.p).addScaledVector(tanH,longitudinal).addScaledVector(ws.normal,side*(ROAD_HALF+1.1));
const vel=new THREE.Vector3(Math.sin(r.yaw)*r.speed,0,Math.cos(r.yaw)*r.speed);
const vn=vel.dot(ws.normal);
if(side*vn>0){
if(Math.abs(vn)/vel.length()>=Math.cos(Math.PI/4)){r.speed=-10/3.6;} // 45度以上（正面気味）→バック（向きは変えず速度を負にする）
else{vel.addScaledVector(ws.normal,-(1+.6)*vn); r.yaw=Math.atan2(vel.x,vel.z); r.speed=vel.length();}}
else r.speed*=.95;}
updateProgress(r);
}
function updateAI(r,dt){
if(r.finished) r.speed=Math.max(0,r.speed-10*dt);
else{const ahead=samples[(r.sampleIdx+22)%SAMPLES];
const target=ahead.p.clone().addScaledVector(ahead.normal,r.aiOffset);
const desired=Math.atan2(target.x-r.pos.x,target.z-r.pos.z);
let diff=desired-r.yaw; while(diff>Math.PI)diff-=2*Math.PI; while(diff<-Math.PI)diff+=2*Math.PI;
r.steer=THREE.MathUtils.clamp(diff*2,-1,1);
const curvature=Math.abs(samples[(r.sampleIdx+15)%SAMPLES].tan.angleTo(samples[r.sampleIdx].tan));
const targetSpeed=THREE.MathUtils.clamp(52-curvature*260,18,54)*r.aiSkill;
r.speed+=(targetSpeed-r.speed)*Math.min(1,dt*1.2); r.yaw+=r.steer*2.2*(r.speed/(Math.abs(r.speed)+12))*dt*.9;}
r.pos.x+=Math.sin(r.yaw)*r.speed*dt; r.pos.z+=Math.cos(r.yaw)*r.speed*dt; updateProgress(r);
}
function resolveCarCollisions(){for(let i=0;i<racers.length;i++)for(let j=i+1;j<racers.length;j++){
const a=racers[i],b=racers[j]; const d=a.pos.distanceTo(b.pos);
if(d<2.6&&d>0){
const front=a.progress>=b.progress?a:b, back=front===a?b:a, overlap=2.6-d;
const fh=new THREE.Vector3(Math.sin(front.yaw),0,Math.cos(front.yaw)), bh=new THREE.Vector3(Math.sin(back.yaw),0,Math.cos(back.yaw));
front.pos.addScaledVector(fh,overlap); back.pos.addScaledVector(bh,-overlap*.5);
front.speed+=Math.abs(back.speed)*.25; back.speed*=.65;}}}
function drawMinimap(){const c=$('minimap').getContext('2d'); c.clearRect(0,0,220,220);
let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
samples.forEach(s=>{minX=Math.min(minX,s.p.x);maxX=Math.max(maxX,s.p.x);minZ=Math.min(minZ,s.p.z);maxZ=Math.max(maxZ,s.p.z);});
const scale=Math.min(200/(maxX-minX),200/(maxZ-minZ));
const toMap=(x,z)=>[110+(x-(minX+maxX)/2)*scale,110+(z-(minZ+maxZ)/2)*scale];
c.strokeStyle='#fff'; c.lineWidth=3; c.beginPath();
samples.forEach((s,i)=>{const [x,y]=toMap(s.p.x,s.p.z); i?c.lineTo(x,y):c.moveTo(x,y);}); c.closePath(); c.stroke();
const [sx,sy]=toMap(samples[0].p.x,samples[0].p.z); c.fillStyle='#facc15'; c.fillRect(sx-5,sy-5,10,10);
racers.forEach(r=>{const [x,y]=toMap(r.pos.x,r.pos.z); c.fillStyle=r.isPlayer?'#facc15':'#fff'; c.beginPath(); c.arc(x,y,r.isPlayer?6:4,0,7); c.fill();});}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);
const dt=Math.min(.05,(now-last)/1000); last=now;
if(state==='countdown'){countdownT-=dt; const n=Math.ceil(countdownT);
if(countdownT>0){$('countdown').textContent=n; if(n!==loop._lastN){beep(440,.12); loop._lastN=n;}}
else{$('countdown').classList.add('hidden'); state='racing'; racers.forEach(r=>r.lapStartTime=0); beep(880,.3); showMsg('GO!');}}
if(state==='racing'&&!paused){raceTime+=dt; updatePlayer(dt); racers.slice(1).forEach(r=>updateAI(r,dt)); resolveCarCollisions();
if(racers[0].finished) finishRace(); // ゴールしたら即終了し、タイムを止める
const sorted=[...racers].sort((a,b)=>b.progress-a.progress);
$('pos').textContent=`${sorted.indexOf(racers[0])+1} / ${NUM_CARS}`;
$('lap').textContent=`${Math.min(racers[0].lap,LAPS)} / ${LAPS}`;
$('time').textContent=fmt(racers[0].finishedAt??raceTime); $('best').textContent=fmt(racers[0].best); $('lastLap').textContent=fmt(racers[0].lastLap);
$('speed').textContent=Math.round(racers[0].speed*3.6); $('boostFill').style.width=`${racers[0].boost}%`;
if(engineGain&&state==='racing'){engineGain.gain.value=.06; engineOsc.frequency.value=60+racers[0].speed*4;}}
if(engineGain&&state!=='racing') engineGain.gain.value=0;
racers.forEach(r=>{r.mesh.position.copy(r.pos); r.mesh.position.y+=(r.carLift??.61); r.mesh.rotation.y=r.yaw; r.mesh.userData.wheels.forEach(w=>w.rotation.x+=r.speed*dt*2.2);}); // GLB下端-0.243m×2.5=地面にめり込むため+0.61m浮かせる
const p=racers[0]; const back=new THREE.Vector3(-Math.sin(p.yaw),0,-Math.cos(p.yaw));
camera.position.lerp(p.pos.clone().addScaledVector(back,11).add(new THREE.Vector3(0,9,0)),Math.min(1,dt*5));
camera.lookAt(p.pos.clone().add(new THREE.Vector3(Math.sin(p.yaw)*6,1.2,Math.cos(p.yaw)*6)));
camera.fov=72+Math.max(0,p.speed-30)*.35; camera.updateProjectionMatrix();
drawMinimap();
renderer.render(scene,camera);}
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();});
camera.position.set(0,9,-15); requestAnimationFrame(loop);

