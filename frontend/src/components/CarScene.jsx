import { Suspense, useRef, Component } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Html, useProgress, PerspectiveCamera } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import FerrariModel from './FerrariModel';
import useSceneQuality from '../hooks/useSceneQuality';
import RoadEnvironment from './three/RoadEnvironment';
import CameraDirector from './three/CameraDirector';
function Loader(){const {progress}=useProgress();return <Html center><div className="studio-loader" role="status">BUILDING YOUR VIEW<br/><strong>{Math.round(progress)}%</strong></div></Html>;}
class SceneBoundary extends Component {
 state={failed:false};static getDerivedStateFromError(){return{failed:true};}
 render(){return this.state.failed?<div className="scene-fallback">3D preview unavailable.<br/>You can still explore the fleet and book below.</div>:this.props.children;}
}
function Stage({progress,mode,paint,view,seat,onSeat,reduced,resetKey}) {
 const controls=useRef();
 return <><color attach="background" args={['#07080b']}/><fog attach="fog" args={['#07080b',10,35]}/><ambientLight intensity={0.5}/><directionalLight position={[3,7,4]} color="#e6f0ff" intensity={2.2}/><pointLight position={[-4,2,-3]} color="#9c7cff" intensity={16}/><Suspense fallback={<Loader/>}><FerrariModel paint={paint} wheelProgress={mode==='CINEMATIC'&&!reduced?progress:null}/><Environment resolution={128}><Lightformer intensity={4} position={[0,5,0]} rotation={[Math.PI/2,0,0]} scale={[12,3,1]}/><Lightformer intensity={2} color="#e6f0ff" position={[-4,2,0]} rotation={[0,Math.PI/2,0]} scale={[8,2,1]}/></Environment>{mode==='EXPLORE'&&view==='interior'&&[-0.38,0.38].map((x,i)=><Html key={i} position={[x,0.95,0.1]} center><button className="seat-marker" aria-label={i?'Select passenger seat':'Select driver seat'} aria-pressed={seat===i} onClick={()=>onSeat(i)}>{i?'P':'D'}</button></Html>)}</Suspense><RoadEnvironment progress={progress} reduced={reduced}/><CameraDirector progress={progress} mode={mode} reduced={reduced}/>{mode==='EXPLORE'&&<PerspectiveCamera key={`camera-${view}-${resetKey}`} makeDefault position={view==='interior'?[0.1,2.8,0.8]:[4,1.7,-6]} fov={42}/>}
{mode==='EXPLORE'&&<OrbitControls key={`${view}-${resetKey}`} ref={controls} makeDefault target={[0,0.65,0]} minDistance={view==='interior'?1.8:3.5} maxDistance={10} minPolarAngle={0.15} maxPolarAngle={Math.PI/2-0.06} enablePan={false} onStart={()=>{}}/>}</>;
}
export default function CarScene({progress,mode='CINEMATIC',paint='#344c43',view='exterior',seat=0,onSeat=()=>{},resetKey=0}) {
 const reduced=useReducedMotion();
 const quality=useSceneQuality();
 return <SceneBoundary><Canvas dpr={quality.dpr} frameloop={!quality.visible||(reduced&&mode==='CINEMATIC')?'demand':'always'} camera={{position:view==='interior'?[0.1,2.8,0.8]:[4,1.7,-6],fov:42}} gl={{antialias:true,powerPreference:'low-power'}} fallback={<div className="scene-fallback">3D is unavailable. Continue to the fleet.</div>}><Stage progress={progress} mode={mode} paint={paint} view={view} seat={seat} onSeat={onSeat} reduced={reduced} resetKey={resetKey}/></Canvas></SceneBoundary>;
}
