import { Suspense, useRef, Component } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { MathUtils, Vector3 } from 'three';
import FerrariModel from './FerrariModel';
function Studio({progress,reduced}) {
  const car=useRef();
  useFrame(({camera},delta)=>{
    const p=reduced?0:progress.get(), t=1-Math.exp(-delta*5);
    car.current.rotation.y=MathUtils.lerp(car.current.rotation.y, -0.65+p*Math.PI*1.7,t);
    const near=Math.sin(Math.min(p,1)*Math.PI)*1.4;
    camera.position.lerp(new Vector3(5-near,2.1,6-near),t);camera.lookAt(0,0.65,0);
  });
  return <><group ref={car} position={[0,-0.65,0]}><FerrariModel paint="#146bd1" iridescence={0.95}/></group><Environment resolution={128}><Lightformer intensity={4} position={[0,5,0]} rotation={[Math.PI/2,0,0]} scale={[12,5,1]}/><Lightformer color="#ffc386" intensity={3} position={[-4,2,0]} rotation={[0,Math.PI/2,0]} scale={[8,2,1]}/></Environment></>;
}
class SceneBoundary extends Component {
 state={failed:false};static getDerivedStateFromError(){return{failed:true};}
 render(){return this.state.failed?<div className="scene-fallback">Ferrari 458 Italia<br/><small>3D preview unavailable</small></div>:this.props.children;}
}
export default function CarScene({progress,reduced}) {
 return <SceneBoundary><Canvas dpr={[1,1.5]} frameloop={reduced?'demand':'always'} camera={{position:[5,2.1,6],fov:38}} gl={{alpha:true,antialias:true}} fallback={<div className="scene-fallback">Ferrari 458 Italia</div>}><ambientLight intensity={1}/><directionalLight position={[3,5,4]} intensity={2}/><Suspense fallback={null}><Studio progress={progress} reduced={reduced}/></Suspense></Canvas></SceneBoundary>;
}
