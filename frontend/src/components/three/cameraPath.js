import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
const path=new CatmullRomCurve3([[4,1.7,-6],[5,1.8,0],[4,1.8,5],[2.8,2,1.8],[0.15,2.7,0.3],[3,2.2,3],[4.5,1.7,5.5]].map(value=>new Vector3(...value)));
export function cameraPosition(progress,reduced=false,mobile=false){const point=path.getPoint(reduced?0:MathUtils.clamp(progress,0,1));return mobile?point.multiplyScalar(1.22):point;}
