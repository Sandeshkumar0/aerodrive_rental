import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Box3, Vector3, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
export default function FerrariModel({paint='#9c2424', wheelProgress=null, ...props}) {
  const gltf = useGLTF('/models/ferrari.glb', '/draco/');
  const lastProgress=useRef(null);
  const model = useMemo(()=>{
    const scene=gltf.scene.clone(true);
    const ownedMaterials=[];
    scene.traverse(node=>{ if(node.isMesh){
      if(node.name==='body') node.material=new MeshPhysicalMaterial({color:paint,metalness:0.75,roughness:0.24,clearcoat:1});
      if(node.name==='glass') node.material=new MeshPhysicalMaterial({color:'#7c8f92',metalness:0.1,roughness:0.12,transparent:true,opacity:0.42});
      if(node.name==='trim') node.material=new MeshStandardMaterial({color:'#27332c',metalness:0.7,roughness:0.3});
    }});
    scene.traverse(node=>{if(node.isMesh&&['body','glass','trim'].includes(node.name))ownedMaterials.push(node.material);});
    scene.userData.ownedMaterials=ownedMaterials;
    const bounds=new Box3().setFromObject(scene), size=bounds.getSize(new Vector3()), center=bounds.getCenter(new Vector3());
    const scale=4.5/Math.max(size.x,size.y,size.z); scene.scale.setScalar(scale);scene.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);return scene;
  },[gltf,paint]);
  useEffect(()=>()=>model.userData.ownedMaterials.forEach(material=>material.dispose()),[model]);
  useFrame(()=>{
    if(!wheelProgress){lastProgress.current=null;return;}
    const current=wheelProgress.get();
    if(lastProgress.current!==null){const movement=(current-lastProgress.current)*120;['wheel_rr','wheel_rl','wheel_fl','wheel_fr'].forEach(name=>{const wheel=model.getObjectByName(name);if(wheel)wheel.rotation.x+=movement;});}
    lastProgress.current=current;
  });
  return <group {...props}><primitive object={model} dispose={null}/></group>;
}
