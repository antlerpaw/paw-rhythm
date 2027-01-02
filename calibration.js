// Estimate a correction from taps against scheduled audio beats.
export function calibrationTap(beats, taps, time, windowMs=250){
 if(!Number.isFinite(time))return taps;
 let best=-1, distance=windowMs+1;
 for(let i=0;i<beats.length;i++){
  const d=Math.abs(time-beats[i]);
  if(!taps.some(t=>t.beat===i)&&d<distance){best=i;distance=d}
 }
 return best<0||distance>windowMs?taps:[...taps,{beat:best,delta:time-beats[best]}];
}
export function calibrationOffset(taps, minimum=5){
 const values=taps.map(t=>t.delta).filter(Number.isFinite).sort((a,b)=>a-b);
 if(values.length<minimum)return null;
 const mid=Math.floor(values.length/2);
 const median=values.length%2?values[mid]:(values[mid-1]+values[mid])/2;
 return Math.max(-500,Math.min(500,Math.round(-median)));
}
