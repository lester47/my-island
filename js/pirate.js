import * as THREE from 'three';
import { H } from './world.js?v=20261208a';

export function createPirateShip(W) {
  const island = W.islands.center;
  const base = new THREE.Group();
  base.name = '擺盪海盜船';
  base.position.set(island.pos.x, H, island.pos.z - island.top(-Math.PI / 2) - 4.8);
  W.scene.add(base);
  const pivot = new THREE.Group();
  pivot.position.y = 3.65;
  base.add(pivot);
  const materials = new Map();
  function mesh(parent, geometry, color, x, y, z) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({color, roughness: .82}));
    const m = new THREE.Mesh(geometry, materials.get(color));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const box = (parent, w, h, d, color, x, y, z) => mesh(parent, new THREE.BoxGeometry(w,h,d),color,x,y,z);
  function beam(parent, a, b, radius, color) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const delta = end.clone().sub(start);
    const rod = mesh(parent, new THREE.CylinderGeometry(radius,radius,delta.length(),8),color,0,0,0);
    rod.position.copy(start).lerp(end,.5);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  }
  const teal = '#196663', gold = '#f2bd55', wood = '#975737';
  box(base,6.5,.22,3.9,wood,0,-.12,0);
  box(base,1.1,.18,4,'#aa7853',0,-.1,3.85);
  // 北側平台以棧道連回島岸；只開放船旁的觀賞走道。
  W.surfaces.push((x,z) => {
    const dx = Math.abs(x-base.position.x), dz = z-base.position.z;
    if ((dx < .5 && dz >= 1.05 && dz < 5.85) || (dx < 3.2 && dz > 1.05 && dz < 1.94)) return H;
    return null;
  });
  for (const x of [-2.9,2.9]) for (const z of [-1.6,1.6])
    beam(base,[x,-2,z],[x,0,z],.14,wood);
  for (const z of [-.88,.88]) {
    for (const x of [-2.35,2.35]) beam(base,[x,.05,z],[0,3.65,z],.115,teal);
    for (const x of [-1.18,1.18]) beam(pivot,[0,0,z*.65],[x,-2.82,z*.65],.055,gold);
  }
  beam(base,[0,3.65,-1.05],[0,3.65,1.05],.15,gold);
  const shape = new THREE.Shape();
  shape.moveTo(-1.9,.58); shape.quadraticCurveTo(-1.56,-.38,0,-.4);
  shape.quadraticCurveTo(1.56,-.38,1.9,.58);
  shape.quadraticCurveTo(0,-.02,-1.9,.58);
  const hull = new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:true,bevelSize:.06,bevelThickness:.05,bevelSegments:1});
  mesh(pivot,hull,'#a63d29',0,-2.87,-.5);
  for (const x of [-1,-.5,0,.5,1]) box(pivot,.18,.14,.96,gold,x,-2.68,0);
  for (const x of [-1.15,-.6,0,.6,1.15]) for (const z of [-.56,.56])
    mesh(pivot,new THREE.SphereGeometry(.09,8,6),gold,x,-3.01+.13*x*x,z);
  beam(pivot,[0,-2.66,0],[0,-1.44,0],.04,wood);
  const flag = new THREE.Shape();
  flag.moveTo(0,0); flag.lineTo(.68,-.12); flag.lineTo(0,-.34);
  const pennant = mesh(pivot,new THREE.ShapeGeometry(flag),'#15353e',0,-1.44,0);
  pennant.material.side = THREE.DoubleSide;
  const sign = box(base,.99,.69,.12,teal,-1.96,.95,1.55);
  beam(base,[-1.96,0,1.55],[-1.96,.78,1.55],.065,wood);
  const canvas = document.createElement('canvas');
  canvas.width=384; canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=teal; ctx.fillRect(0,0,384,192);
  ctx.textAlign='center'; ctx.fillStyle='#fff0be'; ctx.font='bold 64px sans-serif';
  ctx.fillText('海盜船',192,96); ctx.font='38px sans-serif'; ctx.fillText('點選觀賞',192,154);
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(.98,.68),new THREE.MeshBasicMaterial({map:texture}));
  sign.add(plate); plate.position.z=.065;

  const camera = new THREE.PerspectiveCamera(46,1,.3,600);
  const target=base.position.clone().add(new THREE.Vector3(0,1.9,0));
  camera.position.copy(target).add(new THREE.Vector3(1.1,1.25,6.2));
  camera.lookAt(target);
  function render(angle, panelHeight) {
    pivot.rotation.z = angle;
    const width=innerWidth, height=innerHeight, free=Math.max(110,height-panelHeight-18);
    const halfHeight=Math.max(2.6*height/free,3.9*height/width);
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(halfHeight/5.2));
    camera.aspect=width/height;
    camera.setViewOffset(width,height,0,(height-free)/2,width,height);
    W.renderer.render(W.scene,camera);
  }
  return { sign, render, reset() { pivot.rotation.z=0; } };
}

const smooth = t => t*t*(3-2*t);
export function piratePose(elapsed, stopped) {
  const amplitude = smooth(Math.min(1,elapsed/8,Math.max(0,(24-elapsed)/8)));
  // 讓原振幅曲線繼續走，再乘上煞停包絡；按下當幀的角度及速度皆連續。
  const brake = stopped == null ? 1 : 1-smooth(Math.min(1,(elapsed-stopped)/4));
  return amplitude*brake*Math.sin(elapsed*Math.PI/2)*35*Math.PI/180;
}
