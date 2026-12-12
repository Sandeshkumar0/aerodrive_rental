import { useEffect, useState } from 'react';
export default function useSceneQuality(){
 const [visible,setVisible]=useState(()=>document.visibilityState!=='hidden');
 const [mobile,setMobile]=useState(()=>window.matchMedia('(max-width: 800px)').matches);
 useEffect(()=>{const media=window.matchMedia('(max-width: 800px)');const resize=()=>setMobile(media.matches);const visibility=()=>setVisible(document.visibilityState!=='hidden');media.addEventListener('change',resize);document.addEventListener('visibilitychange',visibility);return()=>{media.removeEventListener('change',resize);document.removeEventListener('visibilitychange',visibility);};},[]);
 return {visible,dpr:mobile?1:1.5};
}
