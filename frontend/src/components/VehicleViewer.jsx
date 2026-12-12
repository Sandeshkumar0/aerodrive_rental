import { Suspense } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, Lightformer, PerspectiveCamera } from '@react-three/drei';
import FerrariModel from './FerrariModel';
function FitCamera(){const size=useThree(state=>state.size);return <PerspectiveCamera makeDefault position={[3.8,1.7,4.2]} fov={size.width/size.height<1.6?45:32}/>;}
export default function VehicleViewer(){return <div className="vehicle-viewer"><Canvas camera={{position:[3.8,1.7,4.2],fov:32}} dpr={[1,1.5]}><FitCamera/><ambientLight intensity={1.2}/><directionalLight position={[4,6,3]} intensity={2}/><Suspense fallback={null}><FerrariModel position={[0,-0.5,0]}/><Environment resolution={128}><Lightformer intensity={4} position={[0,5,0]} rotation={[Math.PI/2,0,0]} scale={[10,5,1]}/></Environment></Suspense><OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.5} maxPolarAngle={1.5}/></Canvas><span>Drag to rotate · Ferrari 458 Italia</span></div>}
