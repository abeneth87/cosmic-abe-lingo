/* Abe: Prince of Cosmos character, bundled for this site.
 * Built from the abe-character package (src/animations.js, src/cardboard-head.js, src/abe-character.js).
 * The code is unchanged except that it uses the page's THREE (from A-Frame) instead of ES-module imports,
 * the head photos load from this folder, and RoundedBoxGeometry is included. Use: AbeCharacter.createAbe({outfit: 'regular'}).
 */
(function(){
'use strict';
const THREE = window.AFRAME ? AFRAME.THREE : window.THREE;
const ABE_BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : 'abe/';
/* ---------------- animations.js ---------------- */
const M_animations = (() => {
/**
 * Abe: Prince of Cosmos — procedural animation library
 * ----------------------------------------------------
 * Every animation is a function  fn(pose, phase, settings)  that fills a pose for
 * a phase in [0,1). Nothing here touches three.js objects: the controller in
 * abe-character.js turns poses into bone rotations.
 *
 * POSE FORMAT (all angles in radians, Euler order XYZ, relative to the rest pose
 * where the character stands straight, arms hanging, facing +Z, Y up):
 *   pose.root            [x,y,z] offset of the Hips from rest (metres)
 *   pose.<Joint>         [x,y,z] rotation of that joint (see JOINTS)
 *   pose.LeftFingers / RightFingers   finger curl, 0 = open, ~1.4 = fist
 *
 * SIGN CHEAT-SHEET
 *   UpLeg.x < 0  leg swings forward          Leg.x > 0     knee bends
 *   Arm.z  > 0  left arm raises sideways    Arm.z  < 0    right arm raises sideways
 *   Arm.x  < 0  arm swings forward / up     ForeArm.x < 0 elbow bends (hand forward)
 *   Spine.x > 0 lean forward                Head.y > 0    look to the character's left
 *   Hips.y      turn the whole body          root[1] < 0   lower the hips
 *
 * settings: { amp: intensity multiplier (1 = normal), arm: extra arm spacing (radians) }
 */
const PI = Math.PI;

const JOINTS = ['Hips','Spine','Spine1','Neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];

// ---------- pose helpers (use these when writing new animations)
function newPose(){ const p={ root:[0,0,0], LeftFingers:0, RightFingers:0 }; for (const j of JOINTS) p[j]=[0,0,0]; return p; }
function add(p,j,x=0,y=0,z=0){ const a=p[j]; a[0]=(a[0]||0)+x; a[1]=(a[1]||0)+y; a[2]=(a[2]||0)+z; }
function armsRest(p,s,extra=0){
  const o=0.13+s.arm+extra;
  add(p,'LeftArm',0.03,0,o); add(p,'RightArm',0.03,0,-o);
  add(p,'LeftForeArm',-0.18); add(p,'RightForeArm',-0.18);
  p.LeftFingers+=0.35; p.RightFingers+=0.35;
}
function crouch(p,dy){ if (dy<=0) return; const L=0.59; const h=Math.acos(Math.max(0.2,Math.min(1,(L-dy)/L)));
  for (const s of ['Left','Right']){ add(p,s+'UpLeg',-h); add(p,s+'Leg',2*h); add(p,s+'Foot',-h); } p.root[1]-=dy; }
function plant(p,dx,roll=0){ const b=-dx/0.6; for (const s of ['Left','Right']){ add(p,s+'UpLeg',0,0,b-roll); add(p,s+'Foot',0,0,-b); } p.root[0]+=dx; add(p,'Hips',0,0,roll); }
const sm = u => u*u*(3-2*u);
function keyed(p, ph, keys, base={}){
  let i=0; while (i<keys.length-2 && ph>=keys[i+1][0]) i++;
  const [t0,k0]=keys[i], [t1,k1]=keys[i+1];
  const u = sm(Math.max(0,Math.min(1,(ph-t0)/((t1-t0)||1))));
  const names = new Set([...Object.keys(base),...Object.keys(k0),...Object.keys(k1)]);
  const get = (k,n) => k[n]!==undefined ? k[n] : base[n];
  let cr=0;
  for (const n of names){
    const a=get(k0,n), b=get(k1,n);
    if (typeof (a??b) === 'number'){ const v=(a??0)+((b??0)-(a??0))*u; if (n==='crouch') cr=v; else p[n]+=v; }
    else { const A=a||[], B=b||[], t=p[n]; for (let c=0;c<3;c++) t[c]=(t[c]||0)+(A[c]??0)+((B[c]??0)-(A[c]??0))*u; }
  }
  crouch(p,cr);
}


// ---------- the library
const ANIMATIONS = [
 { id:'tpose', name:'T-Pose', cat:'Reference', dur:2, thumb:0, desc:'Neutral bind pose for rigging and retargeting.',
   fn(p){ p.LeftArm=[0,0,PI/2-0.03]; p.RightArm=[0,0,-PI/2+0.03]; p.LeftFingers=p.RightFingers=0.05; } },
 { id:'idle', name:'Breathing Idle', cat:'Idle', dur:4, thumb:.25, desc:'Relaxed standing loop with soft breathing and weight shift.',
   fn(p,ph,s){ const w=ph*2*PI, b=Math.sin(w), A=s.amp; armsRest(p,s,0.025*b*A);
     add(p,'Spine',0.025*b*A); add(p,'Spine1',0.02*b*A); add(p,'Neck',-0.02*b*A);
     add(p,'Head',0.03*Math.sin(w+1)*A, 0.07*Math.sin(w)*A, 0.03*Math.sin(2*w)*A);
     const sw=0.014*Math.sin(w)*A; plant(p,sw, 0.015*Math.sin(w)*A); add(p,'Spine',0,0,-0.025*Math.sin(w)*A);
     p.root[1]-=0.004*(1+b)*A; } },
 { id:'happy', name:'Happy Idle', cat:'Idle', dur:2, thumb:.25, desc:'Bouncy, cheerful idle with a head bob.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp, bo=(1-Math.cos(2*w))/2; armsRest(p,s,0.05);
     crouch(p,0.028*bo*A); plant(p,0.03*Math.sin(w)*A, 0.05*Math.sin(w)*A);
     add(p,'Spine',0,0.05*Math.sin(w)*A,-0.09*Math.sin(w)*A); add(p,'Head',-0.06*bo*A,0,0.12*Math.sin(w)*A);
     add(p,'LeftArm',0.18*Math.sin(w)*A); add(p,'RightArm',-0.18*Math.sin(w)*A); p.LeftFingers+=0.25; p.RightFingers+=0.25; } },
 { id:'wave', name:'Waving', cat:'Gesture', dur:1.4, thumb:.25, desc:'Friendly hello wave, just like the character sheet.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp; armsRest(p,s);
     p.RightArm=[-0.25,0,-1.15-s.arm*0.3]; p.RightForeArm=[0,0,-1.85+0.4*Math.sin(w)*A]; p.RightHand=[0,-PI/2,0.1*Math.sin(w+0.6)*A]; p.RightFingers=0.04;
     add(p,'Spine',0,0.08,0.04*Math.sin(w)*A); add(p,'Head',0.02,-0.1,-0.09+0.04*Math.sin(w)*A); plant(p,0.012*Math.sin(w)*A); } },
 { id:'walk', name:'Walking', cat:'Locomotion', dur:1.1, dist:0.85, thumb:.25, desc:'Casual kid walk cycle. Toggle “In place” to keep him centred.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp, sw=Math.sin(w), cw=Math.cos(w), st=0.38*A;
     add(p,'LeftUpLeg',-st*sw); add(p,'RightUpLeg',st*sw);
     add(p,'LeftLeg',0.08+0.8*A*Math.pow(Math.max(0,cw),1.5)); add(p,'RightLeg',0.08+0.8*A*Math.pow(Math.max(0,-cw),1.5));
     p.LeftFoot[0]=-(p.LeftUpLeg[0]+p.LeftLeg[0])*0.8; p.RightFoot[0]=-(p.RightUpLeg[0]+p.RightLeg[0])*0.8;
     p.root[1]-=0.036*A*(1-Math.cos(2*w))/2;
     armsRest(p,s); add(p,'LeftArm',0.42*A*sw); add(p,'RightArm',-0.42*A*sw);
     add(p,'LeftForeArm',-0.25*A*Math.max(0,-sw)); add(p,'RightForeArm',-0.25*A*Math.max(0,sw));
     add(p,'Spine',0.04,0.07*sw*A); add(p,'Hips',0,-0.07*sw*A,0.03*cw*A); add(p,'Head',-0.02,-0.04*sw*A); } },
 { id:'run', name:'Running', cat:'Locomotion', dur:0.68, dist:1.55, thumb:.22, desc:'Energetic run with pumping arms and a forward lean.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp, sw=Math.sin(w), st=0.78*A;
     add(p,'LeftUpLeg',-0.15-st*sw); add(p,'RightUpLeg',-0.15+st*sw);
     add(p,'LeftLeg',0.35+1.5*A*Math.pow(Math.max(0,Math.cos(w-7*PI/4)),2));
     add(p,'RightLeg',0.35+1.5*A*Math.pow(Math.max(0,Math.cos(w-3*PI/4)),2));
     p.LeftFoot[0]=-(p.LeftUpLeg[0]+p.LeftLeg[0])*0.55; p.RightFoot[0]=-(p.RightUpLeg[0]+p.RightLeg[0])*0.55;
     p.root[1]+=-0.06+0.065*A*Math.abs(sw);
     add(p,'Spine',0.2*A+0.03*Math.sin(2*w),0.12*sw*A); add(p,'Head',-0.15*A);
     add(p,'LeftArm',0.75*A*sw,0,0.16+s.arm*0.5); add(p,'RightArm',-0.75*A*sw,0,-0.16-s.arm*0.5);
     add(p,'LeftForeArm',-1.45); add(p,'RightForeArm',-1.45); p.LeftFingers=p.RightFingers=1.3; } },
 { id:'jump', name:'Jump', cat:'Locomotion', dur:1.6, thumb:.5, desc:'Crouch, launch, tuck and land.',
   fn(p,ph,s){ armsRest(p,s); const A=s.amp;
     keyed(p,ph,[
       [0,{}],
       [0.22,{crouch:0.16*A, Spine:[0.35*A], Head:[-0.25*A], LeftArm:[0.9*A,0,0.1], RightArm:[0.9*A,0,-0.1]}],
       [0.32,{root:[0,0.06*A,0], LeftArm:[-2.6*A,0,0.25], RightArm:[-2.6*A,0,-0.25], Spine:[-0.1], LeftFoot:[0.5],RightFoot:[0.5]}],
       [0.5,{root:[0,0.34*A,0], LeftUpLeg:[-0.9*A],RightUpLeg:[-0.9*A],LeftLeg:[1.5*A],RightLeg:[1.5*A],LeftFoot:[0.2],RightFoot:[0.2],LeftArm:[-2.4*A,0,0.6],RightArm:[-2.4*A,0,-0.6],Spine:[0.1]}],
       [0.66,{root:[0,0.05*A,0], LeftFoot:[0.3],RightFoot:[0.3], LeftArm:[-1.0*A,0,0.5],RightArm:[-1.0*A,0,-0.5]}],
       [0.76,{crouch:0.13*A, Spine:[0.3*A], LeftArm:[-0.4*A,0,0.35],RightArm:[-0.4*A,0,-0.35]}],
       [1,{}]]); } },
 { id:'jacks', name:'Jumping Jacks', cat:'Sports', dur:0.9, thumb:.5, desc:'Classic warm-up exercise.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp, c=(1-Math.cos(w))/2;
     const o=0.13+s.arm+2.75*c*A; p.LeftArm=[0,0,o]; p.RightArm=[0,0,-o]; p.LeftForeArm=[-0.12]; p.RightForeArm=[-0.12];
     p.LeftFingers=p.RightFingers=0.15; const sp=0.24*c*A;
     add(p,'LeftUpLeg',0,0,sp); add(p,'RightUpLeg',0,0,-sp); add(p,'LeftFoot',0,0,-sp); add(p,'RightFoot',0,0,sp);
     p.root[1]+= -0.6*(1-Math.cos(sp)) + 0.06*A*Math.abs(Math.sin(w)); crouch(p,0.025*(1-Math.abs(Math.sin(w)))*A);
     add(p,'Head',-0.05*c); } },
 { id:'dance', name:'Hip Hop Bounce', cat:'Dance', dur:1.0, thumb:.25, desc:'On-beat bounce with shoulder rolls and arm pumps.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp, b=(1+Math.cos(2*w))/2, sw=Math.sin(w);
     crouch(p,(0.03+0.05*b)*A); plant(p,0.045*sw*A,0.06*sw*A);
     add(p,'Spine',0.08,0.15*sw*A,0); add(p,'Spine1',0,0.05*sw*A,-0.12*sw*A); add(p,'Head',(0.12*b-0.04)*A,-0.1*sw*A,0.1*sw*A);
     add(p,'LeftArm',-0.3-0.55*Math.max(0,sw)*A+0.25*b*A,0,0.35+s.arm*0.5); add(p,'RightArm',-0.3-0.55*Math.max(0,-sw)*A+0.25*b*A,0,-0.35-s.arm*0.5);
     add(p,'LeftForeArm',-1.6); add(p,'RightForeArm',-1.6); p.LeftFingers=p.RightFingers=1.3; } },
 { id:'cheer', name:'Cheering', cat:'Gesture', dur:1.2, thumb:.25, desc:'Arms up victory celebration with little hops.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp, up=2.55+0.18*Math.sin(2*w)*A;
     p.LeftArm=[-0.2,0,up]; p.RightArm=[-0.2,0,-up]; p.LeftForeArm=[-0.25]; p.RightForeArm=[-0.25]; p.LeftFingers=p.RightFingers=1.4;
     p.root[1]+=0.05*A*Math.abs(Math.sin(w)); crouch(p,0.04*(1-Math.abs(Math.sin(w)))*A);
     add(p,'Spine',-0.12); add(p,'Head',-0.2+0.05*Math.sin(2*w)*A,0,0.1*Math.sin(w)*A); } },
 { id:'clap', name:'Clapping', cat:'Gesture', dur:0.55, thumb:0, desc:'Enthusiastic applause.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp, c=sm(Math.pow((1+Math.cos(w))/2,1.6));
     const z=0.15-0.86*c*Math.min(1,A+0.2);
     p.LeftArm=[-0.85,0,z]; p.RightArm=[-0.85,0,-z]; p.LeftForeArm=[-1.25]; p.RightForeArm=[-1.25];
     p.LeftFingers=p.RightFingers=0.08; crouch(p,0.012*c*A); add(p,'Head',0.06*c*A); add(p,'Spine',0.03); } },
 { id:'look', name:'Looking Around', cat:'Idle', dur:5, thumb:.25, desc:'Curious glance left and right.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp, y=Math.sin(w)*A; armsRest(p,s);
     add(p,'Head',-0.08*Math.cos(2*w)*A,0.55*y,0.06*y); add(p,'Neck',0,0.25*y); add(p,'Spine1',0,0.1*y); plant(p,0.015*Math.sin(w)*A); } },
 { id:'pitch', name:'Baseball Pitch', cat:'Sports', dur:2.4, prop:'ball', propUntil:0.56, thumb:.45, desc:'Wind-up, stride and fastball release.',
   fn(p,ph,s){ armsRest(p,s); p.RightFingers=1.0;
     keyed(p,ph,[
       [0,{}],
       [0.12,{Hips:[0,-0.5,0], LeftArm:[-0.9,0,-0.55-0.13], RightArm:[-0.9,0,0.55+0.13], LeftForeArm:[-1.25], RightForeArm:[-1.25], Head:[0,0.5,0]}],
       [0.3,{Hips:[0,-1.3,0], LeftUpLeg:[-1.3,0,0], LeftLeg:[1.6], LeftFoot:[0.2], RightLeg:[0.15], Spine:[0,-0.1,0], Head:[0,1.15,0], LeftArm:[-0.9,0,-0.68], RightArm:[-0.9,0,0.68], LeftForeArm:[-1.25], RightForeArm:[-1.25]}],
       [0.45,{Hips:[0,-1.2,0], root:[0,0,0.12], crouch:0.06, LeftUpLeg:[0,0,0.75], LeftLeg:[0.3], LeftFoot:[0,0,-0.75], RightUpLeg:[0,0,-0.2], RightLeg:[0.4], LeftArm:[0,0,1.4], LeftForeArm:[-0.4], RightArm:[0.3,0,-1.5], RightForeArm:[0,0,-1.5], RightHand:[0,-1.2,0], Head:[0,1.2,0]}],
       [0.55,{Hips:[0,-0.2,0], root:[0,-0.04,0.2], Spine:[0.35,0.2,0], RightArm:[-1.9,0,-0.6], RightForeArm:[-0.3], LeftArm:[0.4,0,0.6], LeftForeArm:[-1.2], LeftUpLeg:[-0.5,0,0.3], LeftLeg:[0.4], RightUpLeg:[0.3], RightLeg:[0.4], RightFoot:[0.5], Head:[-0.2,0.2,0]}],
       [0.7,{Hips:[0.15,0.4,0], root:[0,-0.06,0.25], Spine:[0.55,0.25,0], RightArm:[-0.8,0,0.6], RightForeArm:[-0.4], LeftArm:[0.3,0,0.4], LeftForeArm:[-1.4], LeftUpLeg:[-0.6], LeftLeg:[0.5], RightUpLeg:[0.6], RightLeg:[1.2], Head:[-0.35]}],
       [0.86,{root:[0,0,0.2]}],
       [1,{}]]); } },
 { id:'swing', name:'Baseball Swing', cat:'Sports', dur:2.2, prop:'bat', thumb:.3, desc:'Batting stance, load and full home-run swing.',
   fn(p,ph,s){ const st={ Hips:[0,-0.9,0], Head:[0,0.85,0], crouch:0.05, LeftArm:[-0.9,0,-0.62], RightArm:[-0.9,0,0.62], LeftForeArm:[-1.35], RightForeArm:[-1.35],
       LeftUpLeg:[0,0,0.25], RightUpLeg:[0,0,-0.25], LeftFoot:[0,0,-0.25], RightFoot:[0,0,0.25], Spine:[0.1,-0.2,0], LeftFingers:1.4, RightFingers:1.4 };
     keyed(p,ph,[
       [0,{}],
       [0.3,{Hips:[0,-1.05,0], Spine:[0.1,-0.45,0], Head:[0,1.1,0], LeftUpLeg:[-0.5,0,0.2], LeftLeg:[0.8]}],
       [0.45,{Hips:[0,0.2,0], Spine:[0.15,0.5,0], Spine1:[0,0.3,0], LeftArm:[-1.2,0,-0.5], RightArm:[-1.2,0,0.5], LeftForeArm:[-0.25], RightForeArm:[-0.25], Head:[0.2,-0.9,0]}],
       [0.58,{Hips:[0,0.7,0], Spine:[0.1,0.7,0], Spine1:[0,0.4,0], LeftArm:[-1.6,0,-0.2], RightArm:[-1.6,0,0.6], LeftForeArm:[-1.6], RightForeArm:[-1.5], Head:[0,-1.2,0], RightFoot:[0.4,0,0.25]}],
       [0.8,{Hips:[0,0.7,0], Spine:[0.1,0.7,0], Spine1:[0,0.4,0], LeftArm:[-1.6,0,-0.2], RightArm:[-1.6,0,0.6], LeftForeArm:[-1.6], RightForeArm:[-1.5], Head:[0,-1.1,0], RightFoot:[0.4,0,0.25]}],
       [1,{}]], st); } },
 { id:'sit', name:'Sitting Idle', cat:'Idle', dur:4, thumb:.3, desc:'Sitting on the floor, hugging his knees.',
   fn(p,ph,s){ const w=ph*2*PI, A=s.amp; p.root[1]-=0.5;
     p.LeftUpLeg=[-2.3,0,0.25]; p.RightUpLeg=[-2.3,0,-0.25]; p.LeftLeg=[2.3]; p.RightLeg=[2.3]; p.LeftFoot=[0,0,-0.25]; p.RightFoot=[0,0,0.25];
     p.LeftArm=[-1.05,0,0.25+s.arm*0.3]; p.RightArm=[-1.05,0,-0.25-s.arm*0.3]; p.LeftForeArm=[-0.5]; p.RightForeArm=[-0.5]; p.LeftFingers=p.RightFingers=0.6;
     add(p,'Spine',0.18+0.025*Math.sin(w)*A); add(p,'Head',-0.12+0.04*Math.sin(w)*A,0.15*Math.sin(w)*A,0.05*Math.sin(2*w)*A); } },
 { id:'bow', name:'Bow', cat:'Gesture', dur:3, thumb:.5, desc:'Polite bow, holds, and rises.',
   fn(p,ph,s){ armsRest(p,s); const A=s.amp;
     const down={Hips:[0.35*A], LeftUpLeg:[-0.35*A], RightUpLeg:[-0.35*A], Spine:[0.4*A], Spine1:[0.15*A], Neck:[0.1*A], Head:[0.1*A], LeftArm:[-0.8*A,0,-0.06], RightArm:[-0.8*A,0,0.06], root:[0,0,-0.04*A]};
     keyed(p,ph,[[0,{}],[0.2,{}],[0.45,down],[0.7,down],[0.9,{}],[1,{}]]); } },
];

// One-shot animations play once (then hold or go to `next`); the rest loop.
for (const a of ANIMATIONS) {
  a.loop = !['jump','pitch','swing','bow'].includes(a.id);
  a.metersPerSecond = a.dist ? a.dist / a.dur : 0;   // forward speed the animation was authored for
}
const CATEGORIES = ['Idle','Locomotion','Gesture','Dance','Sports','Reference'];
const getAnimation = id => ANIMATIONS.find(a => a.id === id);

return {JOINTS, newPose, add, armsRest, crouch, plant, sm, keyed, ANIMATIONS, CATEGORIES, getAnimation};
})();
/* ---------------- cardboard-head.js ---------------- */
const M_cardboard_head = (() => {
/**
 * Abe: Prince of Cosmos — cardboard cut-out head
 * A flat head cut to the outline of a photo: front photo on one side, back photo
 * on the other, black cardboard edge between. Photos are unlit and not
 * tone-mapped so they keep their true colours.
 *
 * Origin = the neck bone it is attached to. `sink` (default 0.057 m) lowers the
 * cut-out so the bottom of the neck hides just inside the shirt collar; move the
 * whole head with head.position.y (that is what AbeCharacter.setHeadHeight does).
 */

const HEAD_FRONT_URL = ABE_BASE + 'abe_cardboard_front.jpg';
const HEAD_BACK_URL  = ABE_BASE + 'abe_cardboard_back.jpg';
/** Silhouette in frame-height units: y 0 = neck cut, 1 = top of hair, x centred. */
const HEAD_OUTLINE = {"aspect":0.6828193832599119,"outline":[[0.0753,0.9692],[0.0639,0.9692],[0.0207,0.9797],[0.0066,0.9797],[0.0004,0.9824],[-0.0163,0.9797],[-0.0577,0.9789],[-0.1035,0.9674],[-0.1308,0.9551],[-0.1485,0.9524],[-0.1608,0.9454],[-0.1687,0.9436],[-0.1925,0.926],[-0.1996,0.9242],[-0.2057,0.9181],[-0.2145,0.9137],[-0.2401,0.8925],[-0.2445,0.8855],[-0.2621,0.8696],[-0.2727,0.8485],[-0.2841,0.8379],[-0.2868,0.8282],[-0.3,0.807],[-0.307,0.785],[-0.315,0.7718],[-0.315,0.763],[-0.3194,0.7524],[-0.3211,0.7339],[-0.322,0.6837],[-0.3194,0.674],[-0.3194,0.6537],[-0.3159,0.6449],[-0.3159,0.6115],[-0.3176,0.6035],[-0.3159,0.578],[-0.3088,0.5542],[-0.307,0.5154],[-0.315,0.504],[-0.3176,0.496],[-0.3141,0.4749],[-0.3079,0.4511],[-0.2868,0.4],[-0.2736,0.3595],[-0.2692,0.3392],[-0.2559,0.326],[-0.2366,0.3198],[-0.2269,0.2881],[-0.2181,0.2687],[-0.2048,0.2467],[-0.1767,0.2106],[-0.1714,0.1648],[-0.1714,0.1348],[-0.1687,0.1339],[-0.1687,0.0097],[0.1626,0.0097],[0.1626,0.1339],[0.1643,0.1348],[0.1652,0.1683],[0.1705,0.2062],[0.1828,0.2573],[0.1952,0.2811],[0.211,0.3286],[0.2154,0.3339],[0.2313,0.3348],[0.2445,0.3304],[0.2515,0.3313],[0.2665,0.3392],[0.2762,0.3489],[0.2921,0.3824],[0.3079,0.43],[0.3229,0.4652],[0.3264,0.5013],[0.3229,0.5145],[0.3106,0.5304],[0.3106,0.5559],[0.3141,0.563],[0.3141,0.5815],[0.3176,0.5974],[0.3167,0.6564],[0.3203,0.6907],[0.3247,0.7031],[0.3211,0.7145],[0.3211,0.748],[0.3115,0.7718],[0.3097,0.7877],[0.3026,0.8009],[0.2921,0.8115],[0.2833,0.8326],[0.2639,0.8581],[0.2604,0.867],[0.2498,0.8793],[0.2419,0.8846],[0.2401,0.8899],[0.2216,0.9093],[0.2013,0.9145],[0.1881,0.9242],[0.1643,0.9339],[0.1537,0.9427],[0.1352,0.9471],[0.1211,0.9542],[0.1035,0.9568],[0.0982,0.9612]]};

function createCardboardHead(opts = {}) {
  const { outline = HEAD_OUTLINE.outline, aspect = HEAD_OUTLINE.aspect, height = 0.51, thickness = 0.014, name = 'CardboardHead', sink = 0.057 } = opts;
  const tex = t => { if (typeof t === 'string') t = new THREE.TextureLoader().load(t); if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } return t; };
  const front = tex(opts.front ?? HEAD_FRONT_URL), back = tex(opts.back ?? HEAD_BACK_URL);
  const tz = thickness / height;
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  // photos are unlit and not tone-mapped so they keep their true colours
  const mats = {
    front: new THREE.MeshBasicMaterial({ map: front, toneMapped: false }),
    back:  new THREE.MeshBasicMaterial({ map: back, toneMapped: false, side: THREE.BackSide }),
    edge:  new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.9 }),
  };
  const group = new THREE.Group(); group.name = name;
  const inner = new THREE.Group(); inner.position.y = -sink / height; group.add(inner);
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; inner.add(m); return m; };
  const ext = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 2 });
  ext.scale(1, 1, tz); ext.translate(0, 0, -tz / 2);
  add(ext, mats.edge);
  const face = (mat, z, flip) => {
    const geo = new THREE.ShapeGeometry(shape, 2), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / aspect + 0.5; uv.setXY(i, flip ? 1 - u : u, p.getY(i)); }
    geo.translate(0, 0, z); const m = add(geo, mat); m.receiveShadow = false; return m;
  };
  face(mats.front, tz / 2 + 0.002, false);
  face(mats.back, -tz / 2 - 0.002, true);
  group.scale.setScalar(height);
  group.userData = { cardboardHead: true, materials: mats };
  return group;
}


return {HEAD_FRONT_URL, HEAD_BACK_URL, HEAD_OUTLINE, createCardboardHead};
})();
/* ---------------- abe-character.js ---------------- */
const M_abe_character = (() => {
const {ANIMATIONS, JOINTS, newPose, getAnimation, CATEGORIES} = M_animations;
const {createCardboardHead} = M_cardboard_head;
// RoundedBoxGeometry (a box with rounded edges), written here because the A-Frame build of three.js
// does not include the "addons" version. Same constructor: (width, height, depth, segments, radius).
class RoundedBoxGeometry extends THREE.BoxGeometry {
  constructor(width = 1, height = 1, depth = 1, segments = 2, radius = .1){
    const n = segments * 2 + 1; super(1, 1, 1, n, n, n);
    radius = Math.min(radius, Math.min(width, height, depth) / 2);
    const half = new THREE.Vector3(width / 2 - radius, height / 2 - radius, depth / 2 - radius), dims = new THREE.Vector3(width, height, depth);
    const p = this.attributes.position, nr = this.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 0; i < p.count; i++){
      v.fromBufferAttribute(p, i).multiply(dims);
      c.set(Math.max(-half.x, Math.min(half.x, v.x)), Math.max(-half.y, Math.min(half.y, v.y)), Math.max(-half.z, Math.min(half.z, v.z)));
      d.subVectors(v, c); if (d.lengthSq() < 1e-12) d.fromBufferAttribute(nr, i); d.normalize();
      p.setXYZ(i, c.x + d.x * radius, c.y + d.y * radius, c.z + d.z * radius); nr.setXYZ(i, d.x, d.y, d.z);
    }
    p.needsUpdate = true; nr.needsUpdate = true;
  }
}
/**
 * Abe: Prince of Cosmos — playable character
 * ==========================================
 *   import { createAbe } from 'abe-character';            // or './src/abe-character.js'
 *   const abe = createAbe({ outfit: 'regular' });
 *   scene.add(abe.object);
 *   abe.play('walk');
 *   // every frame:  abe.update(deltaSeconds);
 *
 * The character is built from three.js primitives on a 27-bone hierarchy
 * (Mixamo-style bone names, no "mixamorig:" prefix). Each body part is a rigid
 * mesh parented to a bone (no skinning). Animations are procedural and are
 * evaluated live in update(); bakeClip()/exportGLB() turn them into keyframes.
 * abe.object is a plain wrapper Group: give it to your game exactly like any
 * single-object model (position / rotation / scale / your existing tweens).
 * The joints inside are animated by abe.update(dt), so your engine never needs
 * to know about them.
 * Units: metres. Up: +Y. Forward: +Z. Height ≈ 1.55 m. Feet at y = 0.
 * See CLAUDE.md for the full integration manual.
 */






const V3 = THREE.Vector3, PI = Math.PI;

/* ------------------------------------------------------------------ *
 *  MATERIALS
 * ------------------------------------------------------------------ */
const DEFAULT_COLORS = { skin:'#c68862', jersey:'#efe7d4', trim:'#b7312c', under:'#262e4b', jeans:'#4b70a8', shoes:'#2d3a5e', sole:'#f3f1ec' };
function noiseTex(kind){
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const img = g.createImageData(256,256), d = img.data;
  for (let y=0;y<256;y++) for (let x=0;x<256;x++){
    let v = 235 + Math.random()*20;
    if (kind==='denim'){ v = 205 + Math.random()*35 + (((x+y)%6)<3 ? 14 : 0); }
    if (kind==='knit'){ v = 232 + Math.random()*14 + ((x%4)<2 ? 8 : 0); }
    if (kind==='suit'){ v = 238 + Math.random()*12 - ((x%64)<2 || (y%64)<2 ? 22 : 0) - (((x+y)%32)<1 ? 6 : 0); }
    const i=(y*256+x)*4; d[i]=d[i+1]=d[i+2]=Math.min(255,v); d[i+3]=255;
  }
  g.putImageData(img,0,0);
  const t = new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace;
  t.repeat.set(kind==='denim'?3:4, kind==='denim'?3:4); return t;
}
let _tex = null;
const sharedTextures = () => _tex ??= { knit: noiseTex('knit'), denim: noiseTex('denim'), suitTex: noiseTex('suit') };
function makeMaterials(colors){
  const { knit, denim, suitTex } = sharedTextures();
  const M = {
    skin:  new THREE.MeshPhysicalMaterial({ roughness:.58, sheen:.35, sheenColor:new THREE.Color('#ffb592'), sheenRoughness:.6 }),
    skinD: new THREE.MeshStandardMaterial({ roughness:.7 }),
    hair:  new THREE.MeshStandardMaterial({ roughness:.5 }),
    jersey:new THREE.MeshPhysicalMaterial({ roughness:.9, sheen:.6, sheenColor:new THREE.Color('#ffffff'), map:knit, side:THREE.DoubleSide }),
    trim:  new THREE.MeshStandardMaterial({ roughness:.75 }),
    under: new THREE.MeshStandardMaterial({ roughness:.85, map:knit }),
    jeans: new THREE.MeshStandardMaterial({ roughness:.92, map:denim }),
    shoes: new THREE.MeshStandardMaterial({ roughness:.7 }),
    sole:  new THREE.MeshStandardMaterial({ roughness:.6 }),
    white: new THREE.MeshStandardMaterial({ color:'#fbfaf7', roughness:.25 }),
    iris:  new THREE.MeshStandardMaterial({ roughness:.2 }),
    black: new THREE.MeshStandardMaterial({ color:'#0b0807', roughness:.2 }),
    brow:  new THREE.MeshStandardMaterial({ roughness:.8 }),
    mouth: new THREE.MeshStandardMaterial({ color:'#7c3328', roughness:.5 }),
    blush: new THREE.MeshStandardMaterial({ color:'#e06f5f', roughness:.9, transparent:true, opacity:.16, depthWrite:false }),
    button:new THREE.MeshStandardMaterial({ color:'#d9cfb8', roughness:.5 }),
    wood:  new THREE.MeshStandardMaterial({ color:'#c8955a', roughness:.45 }),
    ball:  new THREE.MeshStandardMaterial({ color:'#f7f5ef', roughness:.6 }),
    seam:  new THREE.MeshStandardMaterial({ color:'#c8322b', roughness:.6 }),
    // spacesuit
    suit:     new THREE.MeshPhysicalMaterial({ color:'#f6f6f3', roughness:.82, sheen:.5, sheenColor:new THREE.Color('#ffffff'), map:suitTex, side:THREE.DoubleSide }),
    suitTrim: new THREE.MeshStandardMaterial({ color:'#a3abb6', roughness:.35, metalness:.45 }),
    glove:    new THREE.MeshStandardMaterial({ color:'#dfe3e8', roughness:.6 }),
    boot:     new THREE.MeshStandardMaterial({ color:'#eceeef', roughness:.55 }),
    bootSole: new THREE.MeshStandardMaterial({ color:'#5b626c', roughness:.7 }),
    pack:     new THREE.MeshPhysicalMaterial({ color:'#eef0f2', roughness:.5, clearcoat:.3 }),
    panel:    new THREE.MeshStandardMaterial({ color:'#3d434d', roughness:.4, metalness:.3 }),
    patch:    new THREE.MeshStandardMaterial({ color:'#2f5fd0', roughness:.6 }),
    metal:    new THREE.MeshStandardMaterial({ color:'#c9ced6', roughness:.22, metalness:.9 }),
    glass:    new THREE.MeshPhysicalMaterial({ color:'#ffffff', roughness:.03, metalness:0, clearcoat:1, clearcoatRoughness:0, transparent:true, opacity:.16, depthWrite:false, envMapIntensity:1.6 }),
  };
  applyColors(M, colors);
  return M;
}
function applyColors(M, c){
  M.skin.color.set(c.skin); M.skinD.color.set(c.skin).multiplyScalar(.8);
  M.jersey.color.set(c.jersey); M.trim.color.set(c.trim); M.under.color.set(c.under);
  M.jeans.color.set(c.jeans); M.shoes.color.set(c.shoes); M.sole.color.set(c.sole);
}

/* ------------------------------------------------------------------ *
 *  BODY  (rigid parts parented to bones; every mesh knows both outfits)
 * ------------------------------------------------------------------ */
const JP = [[0.212,-0.14],[0.215,-0.09],[0.207,-0.02],[0.196,0.06],[0.19,0.14],[0.184,0.21],[0.166,0.255],[0.125,0.29],[0.065,0.296],[0.001,0.297]];
const JZ = 0.8;
function jr(y){ for (let i=0;i<JP.length-1;i++){ const [a,ya]=JP[i],[b,yb]=JP[i+1]; if (y<=yb){ const u=Math.max(0,Math.min(1,(y-ya)/(yb-ya))); return a+(b-a)*u; } } return 0; }
function jz(x,y){ const r=jr(y); return JZ*Math.sqrt(Math.max(0,r*r-x*x)); }

const HIPS_REST = new V3(0,0.70,0);
const _JOINTS_UNUSED = ['Hips','Spine','Spine1','Neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];

/* Every mesh knows how it looks in each outfit:
 *   add(geo, mat, parent, pos, rot, scale, spaceMat)
 *     spaceMat undefined → same material in the spacesuit
 *     spaceMat null      → hidden in the spacesuit
 *     spaceMat material  → that material in the spacesuit
 *   addS(...)            → spacesuit-only part                                     */
function buildBody(M){
  const root = new THREE.Group(); root.name = 'LittleSlugger';
  const bones = {}, meshes = [];
  const bone = (name, parent, x,y,z) => { const b=new THREE.Bone(); b.name=name; b.position.set(x,y,z); (parent||root).add(b); bones[name]=b; return b; };
  const add = (geo, mat, parent, p=[0,0,0], r=[0,0,0], s=[1,1,1], sp) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); meshes.push(m);
    m.userData.reg = mat; m.userData.spc = sp===undefined ? mat : sp; return m; };
  const addS = (geo, mat, parent, p, r, s) => { const m = add(geo, mat, parent, p, r, s); m.userData.only = 'space'; return m; };
  const sph = (r, ws=32, hs=24) => new THREE.SphereGeometry(r, ws, hs);
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 8, 20);
  const ring = (R, t, sz=1) => { const g=new THREE.TorusGeometry(R,t,10,48); g.rotateX(PI/2); g.scale(1,1,sz); return g; };

  // --- skeleton
  const hips  = bone('Hips', null, HIPS_REST.x, HIPS_REST.y, HIPS_REST.z);
  const spine = bone('Spine', hips, 0,0.05,0);
  const chest = bone('Spine1', spine, 0,0.17,0);
  const neck  = bone('Neck', chest, 0,0.13,0);
  const head  = bone('Head', neck, 0,0.04,0);

  // --- pelvis / jeans
  add(sph(1), M.jeans, hips, [0,-0.035,0], [0,0,0], [0.183,0.13,0.135], M.suit);

  // --- jersey torso (lathe), hem, trim, buttons, V-neck undershirt
  const lathe = new THREE.LatheGeometry(JP.map(([r,y])=>new THREE.Vector2(r,y)), 56); lathe.scale(1,1,JZ);
  add(lathe, M.jersey, spine, undefined, undefined, undefined, M.suit);
  add(ring(0.213, 0.01, JZ), M.jersey, spine, [0,-0.137,0], undefined, undefined, M.suitTrim);
  const vPatch = new THREE.PlaneGeometry(1,1,6,12); const vp = vPatch.attributes.position;
  for (let i=0;i<vp.count;i++){ const u=vp.getY(i)+0.5, v=vp.getX(i)*2; const y=0.17+u*0.125, hw=0.012+u*0.066, x=v*hw; vp.setXYZ(i,x,y,jz(x,y)+0.004); }
  vPatch.computeVertexNormals(); add(vPatch, M.under, spine, undefined, undefined, undefined, null);
  const surfTube = (pts, r, mat, off=0.004) => { const c = new THREE.CatmullRomCurve3(pts.map(([x,y])=>new V3(x,y,jz(x,y)+off))); return add(new THREE.TubeGeometry(c, 48, r, 7), mat, spine, undefined, undefined, undefined, null); };
  for (const s of [-1,1]) surfTube([[0.084*s,0.294],[0.063*s,0.255],[0.036*s,0.205],[0.019*s,0.17],[0.019*s,0.12],[0.019*s,0.0],[0.019*s,-0.137]], 0.0068, M.trim);
  add(ring(0.092, 0.011, 0.8), M.trim, spine, [0,0.297,-0.004], undefined, undefined, null);
  for (const y of [0.13,0.06,-0.01,-0.08]) add(new THREE.CylinderGeometry(0.011,0.011,0.006,16), M.button, spine, [0,y,jz(0,y)+0.005], [PI/2,0,0], undefined, null);

  // --- spacesuit extras: belt, chest panel, patch, backpack, neck ring, glass bowl
  addS(ring(0.208, 0.013, JZ), M.suitTrim, spine, [0,-0.07,0]);
  addS(new RoundedBoxGeometry(0.14,0.09,0.03,3,0.008), M.panel, spine, [0,0.15,jz(0,0.15)+0.006]);
  [['#ff4a3d',-0.038],['#43e06a',0],['#3fa0ff',0.038]].forEach(([c,x])=>
    addS(new THREE.CylinderGeometry(0.011,0.011,0.012,16), new THREE.MeshStandardMaterial({ color:c, emissive:c, emissiveIntensity:0.9 }), spine, [x,0.15,jz(0,0.15)+0.024], [PI/2,0,0]));
  addS(new THREE.CircleGeometry(0.032,32), M.patch, spine, [0.1,0.2,jz(0.1,0.2)+0.004], [-0.15,0.55,0]);
  addS(new RoundedBoxGeometry(0.3,0.34,0.13,4,0.04), M.pack, spine, [0,0.12,-jz(0,0.12)-0.06]);
  for (const s of [-1,1]) addS(new THREE.CylinderGeometry(0.042,0.042,0.3,24), M.suitTrim, spine, [0.08*s,0.12,-jz(0,0.12)-0.14]);
  addS(new THREE.LatheGeometry([[0.12,0.065],[0.2,0.07],[0.207,0.09],[0.205,0.11],[0.19,0.122],[0.18,0.118]].map(([r,y])=>new THREE.Vector2(r,y)), 64), M.metal, chest);
  const BOWL_R = 0.32, thB = PI - Math.asin(0.19/BOWL_R);
  const bowl = addS(new THREE.SphereGeometry(BOWL_R, 64, 40, 0, PI*2, 0, thB), M.glass, chest, [0, 0.118 - BOWL_R*Math.cos(thB), 0]);
  bowl.castShadow = false; bowl.renderOrder = 5;

  // --- arms
  const fingers = { Left:[], Right:[] };
  for (const [side,s] of [['Left',1],['Right',-1]]){
    const arm = bone(side+'Arm', chest, 0.195*s, 0.07, 0);
    add(sph(0.08), M.jersey, arm, [0,-0.005,0], [0,0,0], [1,0.95,1], M.suit);
    add(new THREE.CylinderGeometry(0.079,0.088,0.15,32,1,true), M.jersey, arm, [0,-0.07,0], undefined, undefined, null);
    add(ring(0.087,0.0058), M.trim, arm, [0,-0.108,0], undefined, undefined, null);
    add(ring(0.088,0.0058), M.trim, arm, [0,-0.127,0], undefined, undefined, null);
    add(ring(0.088,0.0065), M.jersey, arm, [0,-0.145,0], undefined, undefined, null);
    add(cap(0.048,0.16), M.under, arm, [0,-0.11,0], undefined, undefined, M.suit);
    addS(cap(0.058,0.12), M.suit, arm, [0,-0.09,0]);
    const fore = bone(side+'ForeArm', arm, 0,-0.23,0);
    add(sph(0.047), M.under, fore, undefined, undefined, [1,1,1], M.suitTrim);
    add(cap(0.044,0.13), M.under, fore, [0,-0.09,0], undefined, undefined, M.suit);
    add(ring(0.041,0.009), M.under, fore, [0,-0.172,0], undefined, undefined, M.suitTrim);
    addS(ring(0.052,0.016), M.suitTrim, fore, [0,0,0]);
    const hand = bone(side+'Hand', fore, 0,-0.2,0);
    add(cap(0.03,0.02), M.skin, hand, [0,0.005,0], undefined, undefined, M.glove);
    add(sph(0.043), M.skin, hand, [0,-0.038,0], [0,0,0], [0.62,1,0.95], M.glove);
    const fz=[0.022,0.0075,-0.0075,-0.022], fl=[0.04,0.045,0.042,0.034], names=['Index','Middle','Ring','Pinky'];
    fz.forEach((z,i)=>{ const fb=bone(side+'Hand'+names[i]+'1', hand, 0,-0.07,z); fb.rotation.z = 0;
      add(cap(i===3?0.0102:0.0115, fl[i]-0.02), M.skin, fb, [0,-fl[i]/2+0.004,0], undefined, undefined, M.glove); fingers[side].push({b:fb, rx:0, rz:0, k:1, s}); });
    const tb = bone(side+'HandThumb1', hand, -0.012*s, -0.022, 0.03);
    tb.rotation.set(-0.5, 0, 0.25*s);
    add(cap(0.0125,0.022), M.skin, tb, [0,-0.02,0], undefined, undefined, M.glove);
    fingers[side].push({b:tb, rx:-0.5, rz:0.25*s, k:0.45, s});
  }

  // --- legs & sneakers / boots
  for (const [side,s] of [['Left',1],['Right',-1]]){
    const up = bone(side+'UpLeg', hips, 0.088*s, -0.045, 0);
    add(cap(0.076,0.17), M.jeans, up, [0,-0.13,0], undefined, undefined, M.suit);
    const leg = bone(side+'Leg', up, 0,-0.29,0);
    add(sph(0.071), M.jeans, leg, undefined, undefined, undefined, M.suit);
    addS(ring(0.074,0.017), M.suitTrim, leg, [0,0,0]);
    add(new THREE.CylinderGeometry(0.07,0.079,0.27,28), M.jeans, leg, [0,-0.14,0], undefined, undefined, M.suit);
    add(ring(0.077,0.011), M.jeans, leg, [0,-0.272,0], undefined, undefined, M.suitTrim);
    const foot = bone(side+'Foot', leg, 0,-0.30,0);
    add(cap(0.045,0.02), M.under, foot, [0,0.01,-0.005], undefined, undefined, M.boot);
    add(sph(1,32,24), M.shoes, foot, [0,-0.003,0.035], [0,0,0], [0.068,0.058,0.12], M.boot);
    addS(sph(1,32,16), M.bootSole, foot, [0,-0.045,0.035], [0,0,0], [0.074,0.02,0.128]);
    add(ring(0.052,0.008), M.sole, foot, [0,0.045,-0.015], undefined, undefined, M.suitTrim);
    for (const z of [0.045,0.07,0.095]){
      const yz = -0.003 + 0.058*Math.sqrt(Math.max(0,1-((z-0.035)/0.12)**2));
      add(new RoundedBoxGeometry(0.052,0.008,0.011,2,0.003), M.sole, foot, [0,yz,z], [-(z-0.035)*3.2,0,0], undefined, null);
    }
  }

  // --- props
  const bat = new THREE.Group(); bat.name='Bat';
  const batG = new THREE.LatheGeometry([[0,-0.07],[0.022,-0.068],[0.024,-0.058],[0.013,-0.05],[0.012,0.12],[0.02,0.33],[0.033,0.55],[0.035,0.64],[0.03,0.662],[0,0.665]].map(([r,y])=>new THREE.Vector2(r,y)), 24);
  batG.rotateX(PI/2);
  const bm = new THREE.Mesh(batG, M.wood); bm.castShadow=true; bat.add(bm); bat.visible=false;
  const ball = new THREE.Group(); ball.name='Ball';
  const bb = new THREE.Mesh(sph(0.036), M.ball); bb.castShadow=true; ball.add(bb);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0362,0.0018,6,40), M.seam); seam.rotation.set(0.5,0.3,0); ball.add(seam);
  ball.visible=false;

  root.traverse(o=>{ if (o.isBone) o.userData.rest = o.position.clone(); });
  return { root, bones, fingers, meshes, props:{ bat, ball } };
}


function setOutfitOn(rig, o){ for (const m of rig.meshes){ const u=m.userData; if (u.only) m.visible = u.only===o; else if (o==='space'){ m.visible = u.spc!==null; if (u.spc) m.material=u.spc; } else { m.visible=true; m.material=u.reg; } } }

/* ------------------------------------------------------------------ *
 *  POSE → BONES  (mirroring, cross-fade, props)
 * ------------------------------------------------------------------ */
const swapLR = n => n.startsWith('Left') ? 'Right'+n.slice(4) : n.startsWith('Right') ? 'Left'+n.slice(5) : n;
const _e = new THREE.Euler();
function poseTarget(p, mirror){
  const t = { q:{}, pos:new V3(), fl:0, fr:0 };
  for (const j of JOINTS){ const a=p[mirror?swapLR(j):j]; const x=a[0]||0, y=a[1]||0, z=a[2]||0; _e.set(x, mirror?-y:y, mirror?-z:z); t.q[j]=new THREE.Quaternion().setFromEuler(_e); }
  t.pos.set(HIPS_REST.x+(mirror?-1:1)*(p.root[0]||0), HIPS_REST.y+p.root[1], HIPS_REST.z+p.root[2]);
  t.fl = mirror ? p.RightFingers : p.LeftFingers; t.fr = mirror ? p.LeftFingers : p.RightFingers;
  return t;
}
function snapshot(ch){ const t={q:{},pos:ch.bones.Hips.position.clone(),fl:ch.fl||0,fr:ch.fr||0}; for (const j of JOINTS) t.q[j]=ch.bones[j].quaternion.clone(); return t; }
function setFingers(ch, side, curl){ for (const f of ch.fingers[side]) f.b.rotation.set(f.rx, 0, f.rz - f.s*curl*f.k); }
function applyTarget(ch, t, from, k){
  for (const j of JOINTS){ const q=ch.bones[j].quaternion; q.copy(t.q[j]); if (from && k<1) q.slerpQuaternions(from.q[j], t.q[j], k); }
  const h=ch.bones.Hips.position; h.copy(t.pos); if (from && k<1) h.lerpVectors(from.pos, t.pos, k);
  ch.fl = from&&k<1 ? from.fl+(t.fl-from.fl)*k : t.fl; ch.fr = from&&k<1 ? from.fr+(t.fr-from.fr)*k : t.fr;
  setFingers(ch,'Left',ch.fl); setFingers(ch,'Right',ch.fr);
}
function setProps(ch, anim, ph, mirror){
  const { bat, ball } = ch.props; const hand = ch.bones[mirror?'LeftHand':'RightHand'], sx = mirror?-1:1;
  bat.visible = anim.prop==='bat'; ball.visible = anim.prop==='ball' && ph < (anim.propUntil ?? 1);
  if (bat.parent!==hand){ hand.add(bat); bat.position.set(0,-0.045,-0.02); bat.rotation.set(-0.25,0,0); }
  if (ball.parent!==hand){ hand.add(ball); }
  ball.position.set(0.028*sx,-0.07,0.012);
}


/* ------------------------------------------------------------------ *
 *  CONTROLLER
 * ------------------------------------------------------------------ */
class AbeCharacter {
  /**
   * @param {object}  [o]
   * @param {'regular'|'space'} [o.outfit='regular']
   * @param {number}  [o.headHeight=0]   fine-tune head up(+)/down(-) in metres (the studio's "Head height")
   * @param {object}  [o.colors]          override any of DEFAULT_COLORS (regular outfit)
   * @param {object}  [o.head]            { front, back, outline, aspect, height, sink } to use other photos
   * @param {boolean} [o.shadows=true]
   * @param {string}  [o.animation='idle'] animation to start with
   */
  constructor(o = {}){
    this.colors = { ...DEFAULT_COLORS, ...(o.colors||{}) };
    this.materials = makeMaterials(this.colors);
    this.rig = buildBody(this.materials);
    // Outer wrapper: your game's own simple animations (move / turn / scale the whole
    // character as one object) go on this node. The skeleton inside is driven only by update().
    this.object = new THREE.Group(); this.object.name = 'Abe';
    this.object.add(this.rig.root);
    this.head = createCardboardHead(o.head || {});
    this.rig.bones.Head.add(this.head);
    this.bones = this.rig.bones;
    this.setHeadHeight(o.headHeight ?? 0);
    this.setOutfit(o.outfit ?? 'regular');
    this.setShadows(o.shadows ?? true);
    this._s = null; this._from = null; this._blend = 1; this.paused = false;
    this._events = {};
    this.play(o.animation ?? 'idle', { fade: 0 });
    this.update(0);
  }

  /** Metadata for every animation (id, name, category, duration, loop, metersPerSecond, description). */
  get animations(){ return ANIMATIONS.map(a => ({ id:a.id, name:a.name, category:a.cat, duration:a.dur, loop:a.loop, metersPerSecond:a.metersPerSecond, description:a.desc })); }
  /** Id of the animation currently playing. */
  get current(){ return this._s?.anim.id; }

  /**
   * Play an animation, cross-fading from the current pose.
   * @param {string} id  e.g. 'idle','walk','run','jump','wave' (see animations)
   * @param {object} [o]
   * @param {number}  [o.fade=0.25]     cross-fade seconds
   * @param {number}  [o.speed=1]       playback speed ("Overdrive")
   * @param {number}  [o.intensity=1]   motion amplitude
   * @param {number}  [o.armSpace=0]    extra arm spacing, roughly -0.1 … 0.25
   * @param {boolean} [o.mirror=false]  swap left and right
   * @param {boolean} [o.inPlace=true]  false = walk/run move the Hips forward (root motion)
   * @param {boolean} [o.loop]          defaults to the animation's own setting
   * @param {string}  [o.next]          for one-shots: animation to cross-fade to when finished
   * @param {boolean} [o.restart=false] restart even if this animation is already playing
   */
  play(id, o = {}){
    const anim = getAnimation(id);
    if (!anim) throw new Error(`Abe: unknown animation "${id}". Known: ${ANIMATIONS.map(a=>a.id).join(', ')}`);
    if (this._s && this._s.anim === anim && !o.restart){ Object.assign(this._s, this._opts(anim, o, this._s)); return this; }
    if (this._s){ this._from = snapshot(this.rig); this._blend = (o.fade ?? 0.25) > 0 ? 0 : 1; }
    this._s = { anim, t:0, loops:0, done:false, fade:o.fade ?? 0.25, ...this._opts(anim, o) };
    this._emit('start', id);
    return this;
  }
  _opts(anim, o, prev = {}){
    return { speed:o.speed ?? prev.speed ?? 1, intensity:o.intensity ?? prev.intensity ?? 1, armSpace:o.armSpace ?? prev.armSpace ?? 0,
             mirror:o.mirror ?? prev.mirror ?? false, inPlace:o.inPlace ?? prev.inPlace ?? true,
             loop:o.loop ?? prev.loop ?? anim.loop, next:o.next ?? prev.next ?? null };
  }
  /** Change settings of the playing animation without restarting it (speed, intensity, mirror …). */
  set(o){ if (this._s) Object.assign(this._s, this._opts(this._s.anim, o, this._s)); return this; }
  pause(){ this.paused = true; return this; }
  resume(){ this.paused = false; return this; }
  /** Jump to a time (seconds) in the current animation. */
  seek(t){ if (this._s) this._s.t = Math.max(0, t); return this; }

  /** Listen for 'start' (id), 'loop' (id), 'finished' (id). Returns an unsubscribe function. */
  on(evt, fn){ (this._events[evt] ??= new Set()).add(fn); return () => this._events[evt].delete(fn); }
  _emit(evt, ...a){ this._events[evt]?.forEach(f => f(...a)); }

  /** Advance and apply the animation. Call once per frame with seconds since the last frame. */
  update(dt){
    const s = this._s; if (!s) return;
    dt = Math.min(Math.max(dt || 0, 0), 0.1);
    const D = s.anim.dur / Math.max(0.01, s.speed);
    if (!this.paused && !s.done){
      s.t += dt;
      while (s.t >= D){
        if (s.loop){ s.t -= D; s.loops++; this._emit('loop', s.anim.id); }
        else { s.t = D; s.done = true; this._emit('finished', s.anim.id); if (s.next){ this.play(s.next, { fade:s.fade }); return this.update(0); } break; }
      }
    }
    const ph = Math.min(0.9999, s.t / D);
    const p = this._pose(s.anim, ph, s);
    if (s.anim.dist && !s.inPlace) p.root[2] += (s.loops + ph) * s.anim.dist;
    if (this._blend < 1) this._blend = Math.min(1, this._blend + dt / Math.max(0.001, s.fade));
    applyTarget(this.rig, poseTarget(p, s.mirror), this._from, smooth(this._blend));
    setProps(this.rig, s.anim, ph, s.mirror);
    return this;
  }
  _pose(anim, ph, s){ const p = newPose(); anim.fn(p, ph, { amp:s.intensity, arm:s.armSpace }); return p; }

  /** 'regular' (baseball jersey, jeans) or 'space' (white spacesuit + glass bowl helmet). */
  setOutfit(o){ if (o !== 'regular' && o !== 'space') throw new Error("Abe: outfit must be 'regular' or 'space'"); this.outfit = o; setOutfitOn(this.rig, o); return this; }
  /** Move the cardboard head up (+) or down (-) in metres, like the studio's Head height slider. */
  setHeadHeight(m){ this.headHeight = m; this.head.position.y = m; return this; }
  /** Recolour the regular outfit: { skin, jersey, trim, under, jeans, shoes, sole }. */
  setColors(c){ Object.assign(this.colors, c); applyColors(this.materials, this.colors); return this; }
  setShadows(on){ this.object.traverse(m => { if (m.isMesh && m.material !== this.materials.glass){ m.castShadow = on; m.receiveShadow = on; } }); return this; }

  /**
   * Bake an animation into a THREE.AnimationClip that targets this character's bones,
   * for use with THREE.AnimationMixer(abe.object). Do not also call update() while a mixer drives it.
   */
  bakeClip(id, o = {}){
    const anim = getAnimation(id); if (!anim) throw new Error(`Abe: unknown animation "${id}"`);
    const s = { ...this._opts(anim, o) }, fps = o.fps ?? 30;
    const D = anim.dur / s.speed, n = Math.max(2, Math.round(D * fps)) + 1;
    const fingers = [...this.rig.fingers.Left, ...this.rig.fingers.Right];
    const times = [], q = {}, fq = {}, pos = [];
    for (const j of JOINTS) q[j] = []; for (const f of fingers) fq[f.b.name] = [];
    const saved = snapshot(this.rig);
    for (let i = 0; i < n; i++){
      const u = i / (n - 1), ph = Math.min(0.9999, u); times.push(u * D);
      const p = this._pose(anim, ph, s);
      if (anim.dist && !s.inPlace) p.root[2] += ph * anim.dist;
      applyTarget(this.rig, poseTarget(p, s.mirror));
      for (const j of JOINTS) q[j].push(...this.rig.bones[j].quaternion.toArray());
      for (const f of fingers) fq[f.b.name].push(...f.b.quaternion.toArray());
      pos.push(...this.rig.bones.Hips.position.toArray());
    }
    applyTarget(this.rig, saved);
    const tracks = [ new THREE.VectorKeyframeTrack('Hips.position', times, pos) ];
    for (const j of JOINTS) tracks.push(new THREE.QuaternionKeyframeTrack(j + '.quaternion', times, q[j]));
    for (const k in fq) tracks.push(new THREE.QuaternionKeyframeTrack(k + '.quaternion', times, fq[k]));
    const clip = new THREE.AnimationClip(anim.id, D, tracks);
    clip.userData = { name: anim.name, loop: s.loop, metersPerSecond: anim.metersPerSecond };
    return clip;
  }
  /** Bake every animation (or the ids you pass). */
  bakeClips(ids = ANIMATIONS.map(a => a.id), o = {}){ return ids.map(id => this.bakeClip(id, o)); }

  /**
   * Export the character (current outfit) with baked animations as a binary glTF (.glb).
   * Uses TRS nodes so Unity (glTFast), Godot, Babylon and Blender play the animations.
   * Props (bat, ball) are not included. Resolves to an ArrayBuffer.
   */
  async exportGLB({ animations = ANIMATIONS.map(a => a.id), ...o } = {}){
    const { GLTFExporter } = await Promise.reject(new Error('exportGLB is not available in this build'));
    const clips = this.bakeClips(animations, o);
    const { bat, ball } = this.rig.props; const vis = [bat.visible, ball.visible]; bat.visible = ball.visible = false;
    try {
      return await new Promise((res, rej) => new GLTFExporter().parse(this.object, res, rej, { binary:true, trs:true, onlyVisible:true, animations:clips }));
    } finally { bat.visible = vis[0]; ball.visible = vis[1]; }
  }

  /** Free GPU resources. */
  dispose(){
    this.object.removeFromParent();
    this.object.traverse(m => { if (m.isMesh){ m.geometry.dispose(); [].concat(m.material).forEach(x => x.dispose()); } });
    for (const k in this.materials) this.materials[k].dispose();
    Object.values(this.head.userData.materials || {}).forEach(m => { m.map?.dispose(); m.dispose(); });
  }
}
const smooth = u => u * u * (3 - 2 * u);

/** Shorthand for new AbeCharacter(options). */
const createAbe = (options) => new AbeCharacter(options);

return {DEFAULT_COLORS, AbeCharacter, createAbe};
})();
window.AbeCharacter = Object.assign({}, M_animations, M_abe_character, {createCardboardHead: M_cardboard_head.createCardboardHead});
})();
