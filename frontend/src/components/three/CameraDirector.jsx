import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
// Above-body arcs enter the open cabin from above; no path crosses a door or roof.
export default function CameraDirector({progress,mode,reduced}) {
 const path=useMemo(()=>new CatmullRomCurve3([[4,1.7,-6],[5,1.8,0],[4,1.8,5],[2.8,2,1.8],[0.15,2.7,0.3],[3,2.2,3],[4.5,1.7,5.5]].map(v=>new Vector3(...v))),[]);
 const target=useRef(new Vector3(0,0.6,0));
 useFrame(({camera,size},delta)=>{
  if(mode!=='CINEMATIC')return;
  const p=reduced?0:MathUtils.clamp(progress.get(),0,1);
  const position=path.getPoint(p);
  if(size.width<700)position.multiplyScalar(1.22);
  const t=reduced?1:1-Math.exp(-Math.min(delta,0.1)*5);
  camera.position.lerp(position,t);target.current.lerp(new Vector3(0,p>0.45&&p<0.7?0.8:0.55,0),t);camera.lookAt(target.current);
 });return null;
}
