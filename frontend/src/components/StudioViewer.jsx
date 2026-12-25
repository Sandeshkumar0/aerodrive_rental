import { Component, Suspense, useCallback, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Shadow } from '@react-three/drei';
import { Box3, MathUtils, Vector3 } from 'three';
import FerrariModel from './FerrariModel';

const wheelNames = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'];
const angles = {
  exterior: [[4.8, 2.5, -5.8], [0, 0.7, 0]],
  front: [[3, 2.2, -6.5], [0, 0.55, -0.65]],
  cabin: [[4.3, 3.4, -0.65], [0, 0.8, 0.15]],
  handling: [[5.7, 2.5, -5.1], [0, 0.63, 0]],
  rear: [[5.3, 3.1, 6], [0, 0.65, 0.55]],
};
function StudioGallery({ view }) {
  const angle = view === 'cabin' || view === 'rear' ? view : 'exterior';
  return <div className="studio-placeholder studio-preview">
    <img src={`/models/studio-${angle}.webp`} alt={`Burgundy Ferrari 458 Italia, ${angle} view`} />
    <p role="status">3D unavailable. Showing a still image.</p>
  </div>;
}

class ViewerBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Exhibit({ view, amount, part, zoom, reset, reduced }) {
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => { invalidate(); }, [view, amount, part, zoom, reset, reduced, invalidate]);
  const rig = useRef(null);
  const assemblies = useRef([]);
  const highlights = useRef([]);
  const shot = useRef({});
  const vectors = useRef(null);
  if (vectors.current == null) vectors.current = { position: new Vector3(), target: new Vector3() };

  const attach = useCallback(group => {
    if (!group) return;
    group.updateWorldMatrix(true, true);
    const markers = [];
    assemblies.current = wheelNames.flatMap(name => {
      const wheel = group.getObjectByName(name);
      if (!wheel) return [];
      const original = wheel.position.clone();
      const world = wheel.getWorldPosition(new Vector3());
      const outward = Math.sign(world.x) * 0.8;
      const destination = wheel.parent.worldToLocal(world.clone().add(new Vector3(outward, 0, 0)));
      const rolling = wheel.clone(false);
      rolling.position.set(0, 0, 0);
      rolling.rotation.set(0, 0, 0);
      rolling.scale.setScalar(1);
      const parts = wheel.children.filter(child => !child.name.startsWith('brake'));
      wheel.add(rolling);
      rolling.add(...parts);
      const offset = destination.sub(original);
      offset.applyQuaternion(wheel.quaternion.clone().invert()).divide(wheel.scale);
      markers.push({ anchor: rolling, part: 'wheel', size: 0.23 });
      const brake = wheel.children.find(child => child.name.startsWith('brake'));
      if (brake) markers.push({ anchor: brake, part: 'brake', size: 0.09 });
      return [{ wheel, rolling, parts, offset }];
    });
    const steering = group.getObjectByName('steering_wheel');
    if (steering) markers.push({ anchor: steering, part: 'steering', size: 0.13 });
    highlights.current = markers.map(marker => ({ ...marker, position: marker.anchor.worldToLocal(new Box3().setFromObject(marker.anchor).getCenter(new Vector3())) }));
    return () => {
      for (const { wheel, rolling, parts } of assemblies.current) {
        wheel.add(...parts);
        wheel.remove(rolling);
      }
      assemblies.current = [];
      highlights.current = [];
    };
  }, []);

  const markers = useRef([]);
  useFrame(({ camera, size, invalidate }, delta) => {
    const orbit = rig.current;
    if (!orbit) return;
    const state = shot.current;
    const nextShot = [view, zoom, reset, size.width, size.height].join('/');
    const { position, target } = vectors.current;
    const blend = reduced ? 1 : 1 - Math.exp(-7 * delta);
    if (state.key !== nextShot) {
      state.key = nextShot;
      state.moving = true;
      const [eye, focus] = angles[view];
      target.fromArray(focus);
      const framing = Math.max(1, 1.3 * size.height / size.width);
      position.fromArray(eye).sub(target).multiplyScalar(framing / zoom).add(target);
    }
    if (state.moving) {
      camera.position.lerp(position, blend);
      orbit.target.lerp(target, blend);
      if (camera.position.distanceToSquared(position) + orbit.target.distanceToSquared(target) < 0.00001) {
        camera.position.copy(position);
        orbit.target.copy(target);
        state.moving = false;
      }
      orbit.update();
    }
    const current = MathUtils.lerp(state.amount ?? 0, amount, blend);
    state.amount = Math.abs(current - amount) < 0.0001 ? amount : current;
    for (const { rolling, offset } of assemblies.current) rolling.position.copy(offset).multiplyScalar(state.amount);
    const matching = highlights.current.filter(item => item.part === part);
    for (const [index, marker] of markers.current.entries()) {
      if (!marker) continue;
      const highlight = matching[index];
      marker.visible = Boolean(highlight);
      if (highlight) {
        highlight.anchor.localToWorld(marker.position);
        marker.quaternion.copy(camera.quaternion);
        marker.scale.setScalar(highlight.size);
      }
    }
    if (state.moving || state.amount !== amount) invalidate();
  });

  return <>
    <Shadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, 0]} scale={[3.15, 5.35, 1]} opacity={0.65} />
    <FerrariModel ref={attach} />
    <OrbitControls ref={rig} enableZoom={false} enablePan={false} minPolarAngle={0.25} maxPolarAngle={Math.PI / 2 - 0.03} onStart={() => { shot.current.moving = false; }} />
    <mesh rotation-x={-Math.PI / 2} position-y={-0.018} receiveShadow><circleGeometry args={[35, 64]} /><meshStandardMaterial color="#161913" roughness={0.9} envMapIntensity={0.22} /></mesh>
    {[0, 1, 2, 3].map(index => <mesh key={index} visible={false} ref={mesh => { markers.current[index] = mesh; }}><ringGeometry args={[0.8, 1, 24]} /><meshBasicMaterial color="#d6f868" transparent opacity={0.94} depthTest /></mesh>)}
    <Environment resolution={128}>
      <Lightformer intensity={4} position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 5, 1]} />
      <Lightformer color="#d0e5fc" intensity={3} position={[5, 2, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[7, 4, 1]} />
      <Lightformer color="#fff0cc" intensity={2} position={[-4, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[6, 3, 1]} />
    </Environment>
  </>;
}

export default function StudioViewer(props) {
  const fallback = <StudioGallery view={props.view} />;
  return <ViewerBoundary fallback={fallback}><Canvas className="studio-canvas" aria-label="Interactive Ferrari 458 Italia model. Drag with a mouse to rotate." dpr={[1, 1.5]} frameloop="demand" fallback={fallback} camera={{ position: [4.8, 2.5, -5.8], fov: 30, far: 90 }}>
    <color attach="background" args={['#20221f']} />
    <fog attach="fog" args={['#20221f', 13, 32]} />
    <ambientLight intensity={0.9} />
    <directionalLight position={[3, 5, -4]} intensity={2.1} />
    <Suspense fallback={null}><Exhibit {...props} /></Suspense>
  </Canvas></ViewerBoundary>;
}
