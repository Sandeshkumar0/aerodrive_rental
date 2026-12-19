import { Component, Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Shadow } from '@react-three/drei';
import { Vector3 } from 'three';
import FerrariModel from './FerrariModel';
import CoastalRoad from './CoastalRoad';
import { roadX } from './coastalRoute';

const dashSpacing = 3.6;
const wheelRadius = 0.35;
const stripePositions = Array.from({ length: 23 }, (_, index) => (index - 15) * dashSpacing);

function Road({ markings }) {
  return (
    <group>
      <mesh position={[0, -0.035, -10]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, 90]} />
        <meshStandardMaterial color="#343e49" roughness={1} />
      </mesh>
      {[-2.55, 2.55].map(x => (
        <mesh key={x} position={[x, -0.029, -10]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.07, 90]} />
          <meshBasicMaterial color="#c1d4d9" />
        </mesh>
      ))}
      <group ref={markings}>
        {stripePositions.map(z => (
          <mesh key={z} position={[-1.43, -0.028, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.085, 1.65]} />
            <meshBasicMaterial color="#f2cf85" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Drive({ progress, reduced, studio, coastal, onReady }) {
  const car = useRef(null);
  const wheels = useRef([]);
  const markings = useRef(null);
  const cameraTarget = useRef(new Vector3());
  const invalidate = useThree(state => state.invalidate);

  useEffect(() => {
    if (!reduced) return progress.on('change', () => invalidate());
  }, [progress, reduced, invalidate]);

  const ready = useRef(false);
  useFrame(({ camera, size }) => {
    if (!car.current || (!coastal && !markings.current)) return;
    if (!ready.current && onReady) {
      ready.current = true;
      onReady(true);
    }
    const scroll = reduced ? 0 : progress.get();
    if (coastal) {
      const z = -scroll * 226;
      const heading = Math.atan2(roadX(z + 1) - roadX(z - 1), 2);
      const x = roadX(z) + 1.7;
      const narrow = size.width < 760;
      const radius = Math.max(11, narrow ? 8 * size.height / size.width : 11);
      const angle = .63 + .27 * Math.sin(scroll * Math.PI * 3) - heading;
      car.current.position.set(x, 0, z);
      car.current.rotation.y = heading;
      for (const hub of wheels.current) hub.rotation.x = z / wheelRadius;
      camera.position.set(x + Math.sin(angle) * radius, narrow ? 3.25 : 3.6, z - Math.cos(angle) * radius);
      cameraTarget.current.set(x + (narrow ? 0 : 2.6), narrow ? -1.35 : .45, z + (narrow ? 0 : 1.8));
      camera.lookAt(cameraTarget.current);
      return;
    }
    const distance = scroll * 65;
    const angle = 0.73 + Math.sin(scroll * Math.PI) * 0.44;
    const narrow = size.width <= 800;
    const radius = Math.max(8.8, 6.3 * size.height / size.width);

    car.current.position.z = -scroll * 2;
    markings.current.position.z = distance % dashSpacing;
    for (const hub of wheels.current) {
      hub.rotation.x = - (distance + scroll * 2) / wheelRadius;
    }

    camera.position.set(Math.sin(angle) * radius, 2.7 + scroll, -Math.cos(angle) * radius - scroll * 2);
    cameraTarget.current.set(studio ? 0 : narrow ? 0.2 : 1.15, 0.6, -scroll * 2 + (narrow ? 0 : 0.95));
    camera.lookAt(cameraTarget.current);
  });

  function attachModel(group) {
    if (!group) return;
    const hubs = [];
    for (const name of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) {
      const wheel = group.getObjectByName(name);
      if (!wheel) continue;
      // The brake calipers stay fixed while the tire, rim and hub rotate.
      const rollingParts = wheel.children.filter(part => !part.name.startsWith('brake'));
      const hub = wheel.clone(false);
      hub.position.set(0, 0, 0);
      hub.rotation.set(0, 0, 0);
      wheel.add(hub);
      hub.add(...rollingParts);
      hubs.push(hub);
    }
    wheels.current = hubs;
    return () => {
      for (const hub of hubs) {
        const wheel = hub.parent;
        wheel.add(...hub.children);
        wheel.remove(hub);
      }
      wheels.current = [];
    };
  }

  return (
    <>
      <fog attach="fog" args={[coastal ? '#c6d5c6' : studio ? '#101112' : '#deded5', coastal ? 25 : 14, coastal ? 117 : 33]} />
      {coastal ? <CoastalRoad /> : <Road markings={markings} />}
      <group ref={car} position={[0.55, 0, 0]}>
        <Shadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.018, 0]} scale={[2.8, 5.3, 1]} opacity={0.6} />
        <FerrariModel ref={attachModel} />
      </group>
      <Environment resolution={128}>
        <Lightformer intensity={4} position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 5, 1]} />
        <Lightformer color="#ffc386" intensity={3} position={[-4, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[8, 2, 1]} />
        <Lightformer color="#b985ff" intensity={3} position={[4, 1, 1]} rotation={[0, -Math.PI / 2, 0]} scale={[7, 3, 1]} />
      </Environment>
    </>
  );
}

class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed
      ? <div className="scene-fallback">3D preview unavailable</div>
      : this.props.children;
  }
}

export default function CarScene({ progress, reduced, studio = false, coastal = false, onReady }) {
  return (
    <SceneBoundary>
      <Canvas
        dpr={[1, 1.5]}
        frameloop="demand"
        camera={{ fov: 36, far: coastal ? 145 : 75 }}
        gl={{ alpha: true, antialias: true }}
        fallback={<div className="scene-fallback">3D preview unavailable</div>}
      >
        <ambientLight intensity={1} />
        <directionalLight position={[3, 5, -4]} intensity={2} />
        <Suspense fallback={null}>
          <Drive progress={progress} reduced={reduced} studio={studio} coastal={coastal} onReady={onReady} />
        </Suspense>
      </Canvas>
    </SceneBoundary>
  );
}
