// Paw Rhythm default skin: Argon-style procedural rendering.
// osu!lazer's default Argon skin is drawn in code in ppy/osu (MIT), it is
// not a folder of images. This module follows that approach: hit circles,
// approach circles, slider bodies, spinner, cursor and judgements are
// painted on canvas every frame, so they scale and animate cleanly.
// No osu! artwork, branding or assets are copied. The Legacy image skin
// from ppy/osu-resources is CC BY-NC 4.0 and is not redistributed here.
export const SKIN={
  name:'Paw Argon (procedural, lazer-style)',
  comboColors:['#ff66aa','#55ccff','#ffcc22','#88ee55','#bb88ff','#ff8844'],
  circleBorder:'#ffffff',circleFillAlpha:.82,approachWidth:4,
  sliderBorder:'#ffffff',sliderBody:'rgba(20,16,36,.88)',
  cursor:'#ffffff',cursorCore:'#ff66aa',
};
export const clamp01=v=>Math.max(0,Math.min(1,v));
// Approach circle: 3x radius at spawn shrinking to 1x at hit time,
// fading in over the first 40 percent of preempt (lazer Argon feel).
export function approachState(time,hitTime,preempt){
  const frac=clamp01((hitTime-time)/Math.max(1,preempt));
  return {scale:1+2*frac,alpha:clamp01((1-frac)/.4),frac};
}
// Hit burst / judgement pop easing.
export function popScale(ageMs,dur=320){
  const t=clamp01(ageMs/dur);
  return {t,scale:1+.55*Math.sin(Math.min(1,t*1.15)*Math.PI)*(1-t*.4),
    alpha:1-t*t};
}
export function particleAt(p,ageMs){
  const t=ageMs/1000;
  return {x:p.x+p.vx*t,y:p.y+p.vy*t+260*t*t,alpha:clamp01(1-ageMs/520),
    r:p.r*(1-ageMs/700)};
}
export function makeParticles(x,y,color,n=16,seed=1){
  let s=seed*2654435761>>>0;
  const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
  return Array.from({length:n},()=>{
    const a=rnd()*Math.PI*2,sp=60+rnd()*190;
    return {x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-40,
      r:2+rnd()*3.5,color};
  });
}
export function drawHitCircle(x,px,py,r,color,number,alpha=1){
  x.save();x.globalAlpha=alpha;
  // Argon: solid combo-colour disc, thick white rim, inner shading ring.
  x.beginPath();x.arc(px,py,r,0,7);x.fillStyle=color;x.fill();
  const g=x.createRadialGradient(px-r*.35,py-r*.4,r*.1,px,py,r);
  g.addColorStop(0,'rgba(255,255,255,.38)');
  g.addColorStop(.55,'rgba(255,255,255,0)');
  g.addColorStop(1,'rgba(0,0,0,.28)');
  x.beginPath();x.arc(px,py,r,0,7);x.fillStyle=g;x.fill();
  x.lineWidth=Math.max(3,r*.13);x.strokeStyle=SKIN.circleBorder;
  x.beginPath();x.arc(px,py,r-x.lineWidth/2,0,7);x.stroke();
  x.lineWidth=Math.max(1.5,r*.045);x.strokeStyle='rgba(255,255,255,.55)';
  x.beginPath();x.arc(px,py,r*.72,0,7);x.stroke();
  if(number!=null){
    x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
    x.font='900 '+Math.round(r*.92)+'px system-ui';
    x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=4;x.shadowOffsetY=2;
    x.fillText(String(number),px,py+1);
  }
  x.restore();
}
export const PLAYFIELD={width:512,height:384};
export function drawApproach(x,px,py,r,color,scale,alpha){
  x.save();x.globalAlpha=alpha*.95;
  // Edge objects spawn a 3x ring wider than the playfield. Never clip
  // it to 512x384: Osaka saw the ring cut flat at the playfield edge.
  // playfieldRect reserves margin around the playfield (osu style) and
  // the ring paints into that margin and the letterbox bands, so the
  // full shrinking circle and its exact timing cue stay visible.
  x.lineWidth=Math.max(2.5,r*.09);x.strokeStyle=color;
  x.beginPath();x.arc(px,py,r*scale,0,7);x.stroke();
  x.restore();
}
export function drawSliderBody(x,points,r,color,alpha=1){
  if(points.length<2)return;
  x.save();x.globalAlpha=alpha;x.lineCap='round';x.lineJoin='round';
  const path=()=>{x.beginPath();points.forEach((p,i)=>
    i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y))};
  x.lineWidth=r*2;x.strokeStyle=SKIN.sliderBorder;path();x.stroke();
  x.lineWidth=Math.max(2,r*2-Math.max(5,r*.24));
  x.strokeStyle=SKIN.sliderBody;path();x.stroke();
  x.lineWidth=Math.max(2,r*.16);x.globalAlpha=alpha*.5;
  x.strokeStyle=color;path();x.stroke();
  x.restore();
}
export function drawSliderBall(x,px,py,r,color,pulse=0){
  x.save();
  x.globalAlpha=.35+.2*pulse;x.lineWidth=3;x.strokeStyle=color;
  x.beginPath();x.arc(px,py,r*(1.55+.18*pulse),0,7);x.stroke();
  x.globalAlpha=1;
  x.beginPath();x.arc(px,py,r*.82,0,7);x.fillStyle='#fff';x.fill();
  x.beginPath();x.arc(px,py,r*.55,0,7);x.fillStyle=color;x.fill();
  x.beginPath();x.arc(px-r*.18,py-r*.2,r*.2,0,7);
  x.fillStyle='rgba(255,255,255,.85)';x.fill();
  x.restore();
}
export function drawReverseArrow(x,px,py,r,angle,color){
  x.save();x.translate(px,py);x.rotate(angle);
  x.fillStyle='#fff';x.strokeStyle=color;x.lineWidth=2;
  x.beginPath();x.moveTo(r*.55,0);x.lineTo(-r*.3,-r*.42);
  x.lineTo(-r*.3,r*.42);x.closePath();x.fill();x.stroke();x.restore();
}
export function drawSpinner(x,cx,cy,r,rot,progress){
  x.save();x.translate(cx,cy);
  x.globalAlpha=.25;x.lineWidth=10;x.strokeStyle='#ff66aa';
  x.beginPath();x.arc(0,0,r,0,7);x.stroke();
  x.globalAlpha=1;x.lineWidth=6;x.strokeStyle='#fff';
  x.beginPath();x.arc(0,0,r,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);
  x.stroke();
  x.rotate(rot);
  for(let i=0;i<3;i++){
    x.rotate(Math.PI*2/3);
    x.beginPath();x.arc(r*.62,0,r*.2,0,7);
    x.fillStyle=['#ff66aa','#55ccff','#ffcc22'][i];x.fill();
    x.lineWidth=3;x.strokeStyle='#fff';x.stroke();
  }
  x.beginPath();x.arc(0,0,r*.24,0,7);x.fillStyle='#fff';x.fill();
  x.beginPath();x.arc(0,0,r*.15,0,7);x.fillStyle='#ff66aa';x.fill();
  x.restore();
}
export function drawCursor(x,px,py,trail=[],pressed=false,scale=1){
 const sc=Number.isFinite(scale)&&scale>0?scale:1;
 const _lc=(typeof window!=='undefined'&&window.PawLocker)?PawLocker.colors():null; // Music Pass trail cosmetic
  x.save();
  trail.forEach((p,i)=>{
    const t=(i+1)/Math.max(1,trail.length);
    x.globalAlpha=t*.32;x.beginPath();
    x.arc(p.x,p.y,(3+8*t)*sc,0,7);x.fillStyle=(_lc&&_lc.trail)||'#ff9ec7';x.fill();
  });
  x.globalAlpha=1;
  const r=(pressed?15:18)*sc;
  x.lineWidth=4;x.strokeStyle=SKIN.cursor;
  x.beginPath();x.arc(px,py,r,0,7);x.stroke();
  x.lineWidth=2;x.strokeStyle='rgba(255,102,170,.8)';
  x.beginPath();x.arc(px,py,r+5*sc,0,7);x.stroke();
  x.beginPath();x.arc(px,py,5*sc,0,7);x.fillStyle=(_lc&&_lc.accent)||SKIN.cursorCore;x.fill();
  x.restore();
}
export const JUDGE_COLORS={'300':'#55ccff','100':'#88ee55','50':'#ffcc22',
  MISS:'#ff4444',GREAT:'#55ccff',OK:'#88ee55',PERFECT:'#ffe95e',
  GOOD:'#88ee55',MEH:'#ffcc22',HOLD:'#bb88ff',BANANA:'#ffe95e'};
export function drawJudgement(x,label,ageMs,cx=256,cy=150){
  if(!label||ageMs>650)return;
  const {scale,alpha}=popScale(ageMs,650);
  x.save();x.globalAlpha=alpha;x.translate(cx,cy);x.scale(scale,scale);
  x.textAlign='center';x.textBaseline='middle';
  x.font='950 44px system-ui';
  x.lineWidth=8;x.strokeStyle='rgba(10,8,20,.75)';
  x.strokeText(label,0,0);
  x.fillStyle=JUDGE_COLORS[label]||'#fff';x.fillText(label,0,0);
  x.restore();
}
export function drawFollowPoint(x,px,py,alpha){
  x.save();x.globalAlpha=alpha*.75;x.fillStyle='#fff';
  x.beginPath();x.arc(px,py,4,0,7);x.fill();x.restore();
}
