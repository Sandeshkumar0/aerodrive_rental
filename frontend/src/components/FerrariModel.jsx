import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Box3, Vector3, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
export default function FerrariModel({paint='#800f35', iridescence=0, ...props}) {
  const gltf = useGLTF('/models/ferrari.glb', '/draco/');
  const model = useMemo(()=>{
    const scene=gltf.scene.clone(true);
    scene.traverse(node=>{ if(node.isMesh){
      if(node.name==='body') node.material=new MeshPhysicalMaterial({color:paint,metalness:0.75,roughness:0.24,clearcoat:1,iridescence,iridescenceIOR:1.45,iridescenceThicknessMinimum:180,iridescenceThicknessMaximum:420});
      if(node.name==='glass') node.material=new MeshPhysicalMaterial({color:'#7c8f92',metalness:0.1,roughness:0.12,transparent:true,opacity:0.42});
      if(node.name==='trim') node.material=new MeshStandardMaterial({color:'#27332c',metalness:0.7,roughness:0.3});
    }});
    const bounds=new Box3().setFromObject(scene), size=bounds.getSize(new Vector3()), center=bounds.getCenter(new Vector3());
    const scale=4.5/Math.max(size.x,size.y,size.z); scene.scale.setScalar(scale);scene.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);return scene;
  },[gltf,paint,iridescence]);
  return <group {...props}><primitive object={model}/></group>;
}
