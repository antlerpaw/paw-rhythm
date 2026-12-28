// Paw Rhythm audio: original synthesized music and hitsounds.
// No samples, music, beatmaps or assets from any other game are used.
// Imported beatmap audio is a user file played locally in the browser.

export function previewStartMs(map){
  const preview=Number(map?.previewTime);
  if(Number.isFinite(preview)&&preview>=0)return preview;
  const first=map?.objects?.[0]?.time;
  return Number.isFinite(first)?Math.max(0,first-500):0;
}
// Original builtin melody, 120 BPM, one bar of eighth notes per difficulty.
// Frequencies in Hz, 0 is a rest. Composed for Paw Rhythm.
const MELODIES={
  Easy:[523.25,0,587.33,0,659.25,0,587.33,0,523.25,0,440,0,392,0,440,0],
  Normal:[523.25,587.33,659.25,783.99,659.25,587.33,523.25,587.33,
    440,523.25,587.33,659.25,587.33,523.25,440,392],
  Practice:[523.25,0,659.25,0,783.99,0,659.25,0,587.33,0,659.25,0,523.25,0,0,0],
  Hard:[659.25,783.99,880,783.99,659.25,587.33,659.25,783.99,
    1046.5,880,783.99,659.25,587.33,659.25,523.25,587.33],
};
import {MUSIC_PASS_SONGS} from './pass-songs.js';
for(const s of MUSIC_PASS_SONGS)MELODIES[s.version]=s.melody;
export function builtinMelody(version='Normal'){
  return [...(MELODIES[version]||MELODIES.Normal)];
}
export const BUILTIN_BPM=120;
export function hitsoundSpec(kind){
  const specs={
    normal:{freq:880,endFreq:660,duration:.07,type:'sine',gain:.5},
    whistle:{freq:1568,endFreq:1568,duration:.12,type:'sine',gain:.35},
    finish:{freq:1046.5,endFreq:1568,duration:.25,type:'triangle',gain:.55},
    clap:{freq:1200,endFreq:500,duration:.05,type:'square',gain:.25},
    don:{freq:180,endFreq:90,duration:.12,type:'sine',gain:.8},
    kat:{freq:900,endFreq:1400,duration:.06,type:'square',gain:.3},
    fruit:{freq:990,endFreq:1320,duration:.08,type:'sine',gain:.45},
    droplet:{freq:1320,endFreq:1320,duration:.04,type:'sine',gain:.25},
    banana:{freq:784,endFreq:1175,duration:.15,type:'triangle',gain:.5},
    key:{freq:740,endFreq:740,duration:.05,type:'triangle',gain:.4},
    miss:{freq:220,endFreq:110,duration:.15,type:'sawtooth',gain:.25},
    combobreak:{freq:330,endFreq:165,duration:.25,type:'sawtooth',gain:.35},
    spinner:{freq:660,endFreq:990,duration:.1,type:'sine',gain:.3},
    select:{freq:660,endFreq:880,duration:.06,type:'sine',gain:.3},
    start:{freq:523.25,endFreq:1046.5,duration:.3,type:'triangle',gain:.5},
  };
  return {...(specs[kind]||specs.normal)};
}
// hitSound bits in the file format: 2 whistle, 4 finish, 8 clap
export function hitsoundForBits(bits){
  if(bits&4)return'finish';
  if(bits&8)return'clap';
  if(bits&2)return'whistle';
  return'normal';
}
export class PawAudio{
  constructor(){this.ctx=null;this.musicGain=null;this.hitGain=null;
    this.timer=null;this.step=0;this.version='Normal';this.speed=1;
    this.musicVolume=.8;this.hitVolume=.8;this.playing=false}
  ensure(){
    if(this.ctx){
      // suspended is the autoplay-policy state, interrupted is the
      // iOS state after a call or backgrounding. Both need a resume
      // from inside a user gesture, never a fresh context.
      if(this.ctx.state!=='running'&&this.ctx.state!=='closed')
        this.ctx.resume()?.catch?.(()=>{});
      return true}
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!AC)return false;
    this.ctx=new AC();
    this.musicGain=this.ctx.createGain();this.musicGain.connect(this.ctx.destination);
    this.hitGain=this.ctx.createGain();this.hitGain.connect(this.ctx.destination);
    this.applyVolumes();
    if(this.ctx.state!=='running')this.ctx.resume()?.catch?.(()=>{});
    return true;
  }
  // Call from the first pointer or key gesture. Resolves true only
  // when the context is actually running, so callers can retry on
  // the next gesture instead of assuming audio started.
  async unlock(){
    if(!this.ensure())return false;
    try{await this.ctx.resume()}catch(e){return false}
    return this.ctx.state==='running';
  }
  applyVolumes(){
    if(this.musicGain)this.musicGain.gain.value=this.musicVolume*.5;
    if(this.hitGain)this.hitGain.gain.value=this.hitVolume;
  }
  setVolumes(music,hit){this.musicVolume=music;this.hitVolume=hit;this.applyVolumes()}
  tone(freq,endFreq,duration,type,gain,destination,when=0){
    if(!this.ensure())return;
    // While suspended currentTime is frozen, so scheduling would pile
    // every note onto one instant and burst on resume. Drop tones
    // until the gesture unlock lands; the music interval keeps time.
    if(this.ctx.state!=='running')return;
    const t=this.ctx.currentTime+when;
    const osc=this.ctx.createOscillator(),g=this.ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(freq,t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20,endFreq),t+duration);
    g.gain.setValueAtTime(gain,t);
    g.gain.exponentialRampToValueAtTime(.001,t+duration);
    osc.connect(g);g.connect(destination);osc.start(t);osc.stop(t+duration+.02);
  }
  hitsound(kind){
    const s=hitsoundSpec(kind);
    if(this.ensure())this.tone(s.freq,s.endFreq,s.duration,s.type,s.gain,this.hitGain);
  }
  // Builtin original music loop. Browsers require a user gesture before
  // audio can start, so callers invoke this from clicks and key presses.
  startBuiltin(version='Normal',speed=1,pitchShift=false){
    if(!this.ensure())return false;
    this.stopBuiltin();this.version=version;this.speed=speed;this.step=0;this.playing=true;
    const melody=builtinMelody(version);
    const song=MUSIC_PASS_SONGS.find(x=>x.version===version);
    this.baseStepMs=song?song.step:60000/BUILTIN_BPM/2;
    // Nightcore raises pitch with tempo, Daycore lowers it; DT and HT keep pitch.
    const pitch=pitchShift?speed:1;
    this.playStep=()=>{
      const freq=melody[this.step%melody.length]*pitch;
      if(freq)this.tone(freq,freq,this.baseStepMs/this.speed/1000*.9,'triangle',.35,this.musicGain);
      if(this.step%4===0)this.tone(130.81*pitch,65.4*pitch,.18,'sine',.5,this.musicGain);
      if(this.step%8===4)this.tone(196*pitch,98*pitch,.12,'sine',.35,this.musicGain);
      this.step++;
    };
    this.playStep();
    this.timer=setInterval(this.playStep,this.baseStepMs/speed);return true;
  }
  // Wind Up: retime the builtin loop as the rate ramps, restarting
  // the interval only on a real change so steps do not stutter.
  setRate(rate){
    if(!this.playing||!this.timer||!(rate>0))return false;
    if(Math.abs(rate-this.speed)<.04)return false;
    this.speed=rate;clearInterval(this.timer);
    this.timer=setInterval(this.playStep,this.baseStepMs/rate);return true;
  }
  stopBuiltin(){
    if(this.timer)clearInterval(this.timer);
    this.timer=null;this.playing=false;
  }
}
