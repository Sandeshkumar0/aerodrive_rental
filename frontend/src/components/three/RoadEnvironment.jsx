import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
export default function RoadEnvironment({progress,reduced}) {
 const lanes=useRef();
 useFrame(()=>{if(lanes.current)lanes.current.position.z=reduced?0:-(progress.get()*140)%8;});
 return <group><mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.02,0]} receiveShadow><planeGeometry args={[100,240]}/><meshStandardMaterial color="#030406" roughness={0.9}/></mesh><group ref={lanes}>{Array.from({length:22},(_,i)=><group key={i} position={[0,0,i*8-80]}>{[-3.1,3.1].map(x=><mesh key={x} position={[x,0.005,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[0.045,3.5]}/><meshBasicMaterial color="#606574" transparent opacity={0.35}/></mesh>)}</group>)}</group><mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.01,0]}><circleGeometry args={[2.2,48]}/><meshBasicMaterial color="#000000" transparent opacity={0.18}/></mesh></group>;
}
