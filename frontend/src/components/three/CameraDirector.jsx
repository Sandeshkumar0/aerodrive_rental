import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { cameraPosition } from './cameraPath';
// Above-body arcs enter the open cabin from above; no path crosses a door or roof.
export default function CameraDirector({progress,mode,reduced}) {
 const target=useRef(new Vector3(0,0.6,0));
 useFrame(({camera,size},delta)=>{
  if(mode!=='CINEMATIC')return;
  camera.setViewOffset(size.width,size.height,size.width>800?-size.width*0.16:0,0,size.width,size.height);
  const p=reduced?0:MathUtils.clamp(progress.get(),0,1);
  const position=cameraPosition(p,reduced,size.width<700);
  const t=reduced?1:1-Math.exp(-Math.min(delta,0.1)*5);
  camera.position.lerp(position,t);target.current.lerp(new Vector3(0,p>0.45&&p<0.7?0.8:0.55,0),t);camera.lookAt(target.current);
 });return null;
}
