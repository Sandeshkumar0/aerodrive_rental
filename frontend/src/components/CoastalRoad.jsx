import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { BufferGeometry, Color, Float32BufferAttribute, Object3D } from 'three';
import { roadX } from './coastalRoute';

const step = 2;
const roadStart = -278;
const roadEnd = 92;

function ribbon(left, right, elevation) {
  const geometry = new BufferGeometry();
  const vertices = [];
  const indices = [];
  for (let z = roadStart; z <= roadEnd; z += step) {
    vertices.push(roadX(z) + left, elevation, z, roadX(z) + right, elevation, z);
    const i = vertices.length / 3 - 4;
    if (i >= 0) indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  }
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function RoadStrip({ left, right, y, color }) {
  const geometry = useMemo(() => ribbon(left, right, y), [left, right, y]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial color={color} roughness={1} /></mesh>;
}

function RoadsideBatch({ pieces, color, children }) {
  const mesh = useRef(null);
  useLayoutEffect(() => {
    const transform = new Object3D();
    const tint = new Color();
    pieces.forEach(({ x, y, z, heading = 0, scale = 1, shade }, index) => {
      transform.position.set(x, y, z);
      transform.rotation.y = heading;
      transform.scale.setScalar(scale);
      transform.updateMatrix();
      mesh.current.setMatrixAt(index, transform.matrix);
      if (shade) mesh.current.setColorAt(index, tint.set(shade));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [pieces]);
  return <instancedMesh ref={mesh} args={[undefined, undefined, pieces.length]}>
    {children}
    <meshStandardMaterial color={color} flatShading />
  </instancedMesh>;
}

const trees = Array.from({ length: 95 }, (_, i) => {
  const z = -270 + i * 3.7;
  return { z, x: roadX(z) + 22 + (i * 17 % 26), scale: 1.65 + (i * 13 % 29) / 13 };
});
const trunks = trees.map(tree => ({ ...tree, y: -.24 + .27 * tree.scale }));
const branches = trees.map((tree, i) => ({ ...tree, y: -.24 + .74 * tree.scale, shade: i % 3 ? '#3b634b' : '#627644' }));
const crowns = trees.map((tree, i) => ({ ...tree, y: -.24 + 1.05 * tree.scale, shade: i % 3 ? '#537453' : '#748757' }));
const dashes = Array.from({ length: 83 }, (_, i) => {
  const z = roadStart + 5 + i * 4.4;
  return { z, x: roadX(z), y: -.015, heading: Math.atan2(roadX(z + 1) - roadX(z - 1), 2) };
});
const posts = Array.from({ length: 48 }, (_, i) => {
  const z = roadStart + 5 + i * 7.6;
  return { z, x: roadX(z) - 5.6, y: .37 };
});
const reflectors = posts.map(post => ({ ...post, y: .65 }));

export default function CoastalRoad() {
  return <>
    <RoadStrip left={-10} right={75} y={-.25} color="#a9a276" />
    <RoadStrip left={-10.7} right={-9.98} y={-.27} color="#c2b894" />
    <RoadStrip left={-6} right={6} y={-.055} color="#c1b798" />
    <RoadStrip left={-4.2} right={4.2} y={-.021} color="#545550" />
    <RoadStrip left={-3.93} right={-3.84} y={-.012} color="#faf0db" />
    <RoadStrip left={3.84} right={3.93} y={-.012} color="#faf0db" />
    <RoadsideBatch pieces={dashes} color="#f9d68e"><boxGeometry args={[.115, .01, 1.95]} /></RoadsideBatch>
    <RoadsideBatch pieces={posts} color="#f4e1bd"><boxGeometry args={[.12, .84, .14]} /></RoadsideBatch>
    <RoadsideBatch pieces={reflectors} color="#55483c"><boxGeometry args={[.126, .16, .146]} /></RoadsideBatch>
    <mesh position={[-72, -.6, -95]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[240, 620]} /><meshStandardMaterial color="#5c9c9c" roughness={.87} />
    </mesh>
    <RoadsideBatch pieces={trunks} color="#654b35"><cylinderGeometry args={[.055, .08, .54, 5]} /></RoadsideBatch>
    <RoadsideBatch pieces={branches}><coneGeometry args={[.41, 1.04, 7]} /></RoadsideBatch>
    <RoadsideBatch pieces={crowns}><coneGeometry args={[.32, .84, 7]} /></RoadsideBatch>
    {Array.from({ length: 21 }, (_, i) => {
      const z = -280 + i * 20;
      return <mesh key={z} position={[roadX(z) + 56 + (i * 13 % 28), -4, z]} scale={[24, 14 + i * 5 % 22, 28]} rotation={[0, i, .08]}>
        <icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={i % 2 ? '#82916f' : '#9b9a78'} flatShading />
      </mesh>;
    })}
    {Array.from({ length: 13 }, (_, i) => {
      const z = -280 + i * 32;
      return <mesh key={z} position={[-52 - i * 13 % 41, -2, z]} scale={[11 + i * 3 % 14, 3 + i * 7 % 12, 15 + i * 11 % 20]} rotation={[0, i, 0]}>
        <icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#91a599" flatShading />
      </mesh>;
    })}
  </>;
}
