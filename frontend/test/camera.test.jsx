import {it,expect} from 'vitest';
import {cameraPosition} from '../src/components/three/cameraPath';
it('reduced motion holds a fixed camera throughout the scroll journey',()=>{const start=cameraPosition(0,true).toArray();for(let i=0;i<=100;i++)expect(cameraPosition(i/100,true).toArray()).toEqual(start);});
it('camera arc stays above the closed body and scales back on mobile',()=>{for(let i=0;i<=100;i++){const desktop=cameraPosition(i/100),mobile=cameraPosition(i/100,false,true);expect(desktop.y).toBeGreaterThan(1.4);expect(mobile.length()).toBeGreaterThan(desktop.length());}expect(cameraPosition(-1).toArray()).toEqual(cameraPosition(0).toArray());expect(cameraPosition(2).toArray()).toEqual(cameraPosition(1).toArray());});
