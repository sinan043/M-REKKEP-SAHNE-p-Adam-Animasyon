import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, Plus, Trash2, Download, Mic2, Film, Clapperboard, Settings2, WandSparkles, Save, KeyRound, RefreshCw } from 'lucide-react';

type Scene = { id: number; title: string; duration: number; visual: string; narration: string; accent: string };
type VoiceClip = { url: string; duration: number };
const initial: Scene[] = [
 {id:1,title:'Gizemli Bal',duration:4,visual:'Bir tepenin üzerinde ilerleyen Roma lejyonu; krem kâğıt üzerinde mürekkep çizgileri.',narration:'Bir avuç bal, koskoca bir Roma ordusunu yere serebilir mi?',accent:'#e7a83e'},
 {id:2,title:'Arıların Hazinesi',duration:4,visual:'Ağaç dalında altın renkli petek ve damlayan balın yakın planı.',narration:'Karadeniz kıyılarında askerlerin karşısına sıradan görünen bir bal çıktı.',accent:'#e7a83e'},
 {id:3,title:'Tatlı Tuzak',duration:5,visual:'Merakla bal yiyen birkaç Romalı asker; yüzlerinde önce şaşkınlık.',narration:'Aç askerler bu tatlı ikramı düşünmeden yedi.',accent:'#d68c36'},
 {id:4,title:'Denge Kayboluyor',duration:5,visual:'Başları dönen, sendeleyen ve yere oturan çizgi askerler.',narration:'Fakat balın içindeki doğal toksinler kısa sürede etkisini gösterdi.',accent:'#cf665d'},
 {id:5,title:'Savunmasız Lejyon',duration:5,visual:'Uzakta yaklaşan düşman siluetleri; yerde sersemlemiş askerler.',narration:'Bir zamanların disiplinli lejyonu artık kendini savunamıyordu.',accent:'#cf665d'},
 {id:6,title:'Balın Sırrı',duration:5,visual:'Petek üzerinde dramatik yakın plan; arka planda soru işareti.',narration:'Peki bu bal nasıl bir silaha dönüştü? Cevabı bir sonraki bölümde.',accent:'#e7a83e'}
];

function pcmToWav(pcm: Uint8Array, sampleRate: number): Blob {
 const buffer = new ArrayBuffer(44 + pcm.length);
 const view = new DataView(buffer);
 const write = (offset: number, value: string) => { for (let i=0;i<value.length;i++) view.setUint8(offset+i,value.charCodeAt(i)); };
 write(0,'RIFF'); view.setUint32(4,36+pcm.length,true); write(8,'WAVE'); write(12,'fmt ');
 view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,1,true);
 view.setUint32(24,sampleRate,true); view.setUint32(28,sampleRate*2,true); view.setUint16(32,2,true); view.setUint16(34,16,true);
 write(36,'data'); view.setUint32(40,pcm.length,true); new Uint8Array(buffer,44).set(pcm);
 return new Blob([buffer],{type:'audio/wav'});
}

export default function App() {
 const [scenes,setScenes]=useState<Scene[]>(()=>{try{return JSON.parse(localStorage.getItem('ms-scenes')||'null')||initial;}catch{return initial;}});
 const [active,setActive]=useState(0);
 const [playing,setPlaying]=useState(false);
 const [apiKey,setApiKey]=useState(()=>localStorage.getItem('ms-gemini-key')||'');
 const [voice,setVoice]=useState('Kore');
 const [status,setStatus]=useState('Hazır');
 const [showSettings,setShowSettings]=useState(false);
 const [clips,setClips]=useState<Record<number,VoiceClip>>({});
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const audioRef=useRef<HTMLAudioElement>(null);
 const audioContextRef=useRef<AudioContext|null>(null);
 const audioSourceRef=useRef<MediaElementAudioSourceNode|null>(null);
 const audioDestinationRef=useRef<MediaStreamAudioDestinationNode|null>(null);
 const recorderRef=useRef<MediaRecorder|null>(null);
 const exportTimer=useRef<number|undefined>(undefined);
 const total=useMemo(()=>scenes.reduce((sum,s)=>sum+s.duration,0),[scenes]);
 const scene=scenes[active];

 useEffect(()=>{localStorage.setItem('ms-scenes',JSON.stringify(scenes));},[scenes]);
 useEffect(()=>{localStorage.setItem('ms-gemini-key',apiKey);},[apiKey]);
 useEffect(()=>()=>{Object.values(clips).forEach(c=>URL.revokeObjectURL(c.url));},[clips]);

 useEffect(()=>{
  const audio=audioRef.current;
  if(!audio)return;
  let timer:number|undefined;
  let cancelled=false;
  const advance=()=>{
   if(active+1<scenes.length)setActive(active+1);
   else setPlaying(false);
  };
  if(!playing||!scene){audio.pause();return;}
  const clip=clips[scene.id];
  if(!clip){
   audio.pause();audio.removeAttribute('src');
   timer=window.setTimeout(advance,scene.duration*1000);
   return()=>window.clearTimeout(timer);
  }
  if(audio.src!==clip.url){audio.src=clip.url;audio.currentTime=0;}
  const schedule=()=>{
   if(cancelled)return;
   const played=Number.isFinite(audio.currentTime)?audio.currentTime:0;
   const length=Math.max(scene.duration,clip.duration);
   timer=window.setTimeout(advance,Math.max(0,(length-played)*1000));
  };
  void audio.play().then(schedule).catch(()=>{
   setStatus('Ses başlatılamadı. Oynat düğmesine tekrar dokunun.');
   schedule();
  });
  return()=>{cancelled=true;if(timer!==undefined)window.clearTimeout(timer);audio.pause();};
 },[playing,active,scenes,scene,clips]);
 useEffect(()=>{
  const canvas=canvasRef.current;
  if(!canvas||!scene)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  let frame=0,raf=0;
  const drawStick=(x:number,y:number,scale:number,kind:number,phase:number)=>{
   const stride=Math.sin(phase)*30*scale;
   const flutter=Math.sin(phase*1.7)*11*scale;
   ctx.save();ctx.translate(x,y);
   if(kind===3)ctx.rotate(Math.sin(phase*1.6)*0.22);
   if(kind===4)ctx.rotate(Math.PI/2.15+Math.sin(phase)*0.05);
   const stroke=(width:number,color='#292723')=>{ctx.strokeStyle=color;ctx.lineWidth=width*scale;ctx.lineCap='round';ctx.lineJoin='round';};
   // The scarlet cloak stays attached to the same silhouette in every pose.
   ctx.fillStyle='#8b3f36';ctx.beginPath();ctx.moveTo(-24*scale,-102*scale);ctx.quadraticCurveTo(-75*scale,-54*scale,(-63+flutter)*scale,48*scale);ctx.lineTo(38*scale,24*scale);ctx.closePath();ctx.fill();
   // Tunic, belt and brass clasp create a repeatable, recognizable costume.
   ctx.fillStyle='#d49a43';ctx.beginPath();ctx.moveTo(-35*scale,-111*scale);ctx.lineTo(35*scale,-111*scale);ctx.lineTo(48*scale,43*scale);ctx.lineTo(-47*scale,43*scale);ctx.closePath();ctx.fill();
   stroke(8);ctx.stroke();
   ctx.fillStyle='#3e3025';ctx.fillRect(-48*scale,14*scale,96*scale,14*scale);
   ctx.fillStyle='#f1c66f';ctx.fillRect(-9*scale,11*scale,18*scale,20*scale);
   // Legs use opposite arcs so the walk reads clearly in silhouette.
   const leftKnee=-42*scale+stride,rightKnee=42*scale-stride;
   stroke(15);ctx.beginPath();ctx.moveTo(-20*scale,42*scale);ctx.lineTo(leftKnee,112*scale);ctx.lineTo(leftKnee-12*scale,139*scale);ctx.moveTo(20*scale,42*scale);ctx.lineTo(rightKnee,112*scale);ctx.lineTo(rightKnee+12*scale,139*scale);ctx.stroke();
   stroke(21,'#3e3025');ctx.beginPath();ctx.moveTo(leftKnee-12*scale,139*scale);ctx.lineTo((leftKnee-36)*scale,142*scale);ctx.moveTo(rightKnee+12*scale,139*scale);ctx.lineTo((rightKnee+36)*scale,142*scale);ctx.stroke();
   // Arms change pose by scene; hands and elbow bends remain attached.
   let l1:[number,number]=[-58,-20+stride*.22],l2:[number,number]=[-74,-72+stride*.22];
   let r1:[number,number]=[58,-20-stride*.22],r2:[number,number]=[74,-72-stride*.22];
   if(kind===1||kind===5){l1=[-53,-95];l2=[-70,-150];r1=[53,-95];r2=[70,-150];}
   if(kind===2){l1=[-48,-35];l2=[-38,-18];r1=[45,-112];r2=[58,-145];}
   if(kind===3){l1=[-74,-30+stride*.2];l2=[-103,-54+stride*.3];r1=[74,-30-stride*.2];r2=[103,-54-stride*.3];}
   stroke(26,'#d49a43');ctx.beginPath();ctx.moveTo(-30*scale,-91*scale);ctx.lineTo(l1[0]*scale,l1[1]*scale);ctx.moveTo(30*scale,-91*scale);ctx.lineTo(r1[0]*scale,r1[1]*scale);ctx.stroke();
   stroke(13);ctx.beginPath();ctx.moveTo(l1[0]*scale,l1[1]*scale);ctx.lineTo(l2[0]*scale,l2[1]*scale);ctx.moveTo(r1[0]*scale,r1[1]*scale);ctx.lineTo(r2[0]*scale,r2[1]*scale);ctx.stroke();
   ctx.fillStyle='#292723';for(const [hx,hy] of [l2,r2]){ctx.beginPath();ctx.arc(hx*scale,hy*scale,10*scale,0,Math.PI*2);ctx.fill();}
   // Face, helmet and moving crest are the character's identity markers.
   ctx.fillStyle='#f4eddf';ctx.beginPath();ctx.arc(0,-159*scale,47*scale,0,Math.PI*2);ctx.fill();stroke(9);ctx.stroke();
   ctx.fillStyle='#292723';ctx.beginPath();ctx.arc(-15*scale,-160*scale,4*scale,0,Math.PI*2);ctx.arc(15*scale,-160*scale,4*scale,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#d49a43';ctx.beginPath();ctx.moveTo(-48*scale,-164*scale);ctx.quadraticCurveTo(-50*scale,-218*scale,0,-211*scale);ctx.quadraticCurveTo(50*scale,-218*scale,48*scale,-164*scale);ctx.lineTo(36*scale,-152*scale);ctx.lineTo(-36*scale,-152*scale);ctx.closePath();ctx.fill();stroke(8);ctx.stroke();
   ctx.fillStyle='#8b3f36';ctx.beginPath();ctx.moveTo(-8*scale,-207*scale);ctx.quadraticCurveTo((-7+flutter)*scale,-247*scale,25*scale,-232*scale);ctx.quadraticCurveTo((34+flutter)*scale,-221*scale,20*scale,-203*scale);ctx.closePath();ctx.fill();
   ctx.restore();
  };
  const draw=()=>{
   const w=canvas.width,h=canvas.height,phase=frame/9,kind=active;
   const enter=Math.min(1,frame/18),ease=1-Math.pow(1-enter,3);
   ctx.fillStyle='#f1e7d5';ctx.fillRect(0,0,w,h);
   // Fine, repeatable paper flecks keep the handmade surface alive without visual noise.
   for(let i=0;i<95;i++){const x=(i*173)%w,y=(i*317)%h;ctx.fillStyle=i%3===0?'#d7c8ae':'#e5d8c3';ctx.fillRect(x,y,3,3);}
   ctx.fillStyle='#292723';ctx.textAlign='center';ctx.font='bold 48px system-ui';ctx.fillText('MÜREKKEP SAHNE',w/2,102);
   ctx.textAlign='left';ctx.font='bold 20px system-ui';ctx.fillStyle='#756955';ctx.fillText('BÖLÜM 01  /  KARADENİZ',88,145);
   ctx.textAlign='right';ctx.fillText(String(kind+1).padStart(2,'0')+'  —  '+String(scenes.length).padStart(2,'0'),w-88,145);

   // A framed paper stage creates a clear comic panel and separates the action from the caption.
   ctx.save();ctx.globalAlpha=ease;ctx.translate(0,(1-ease)*100);
   ctx.shadowColor='#5d4b35';ctx.shadowBlur=28;ctx.shadowOffsetY=18;
   ctx.fillStyle='#fff9ed';ctx.beginPath();ctx.roundRect(62,185,w-124,1175,32);ctx.fill();
   ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
   ctx.strokeStyle='#332c24';ctx.lineWidth=7;ctx.stroke();
   ctx.save();ctx.beginPath();ctx.roundRect(82,205,w-164,1135,24);ctx.clip();
   ctx.fillStyle=kind===3?'#e9d7c4':'#ebdfca';ctx.fillRect(82,205,w-164,1135);
   // Soft cut-paper landscape layers create depth behind the character.
   ctx.fillStyle='#d9c9ae';ctx.beginPath();ctx.moveTo(82,870);ctx.quadraticCurveTo(300,700,520,870);ctx.quadraticCurveTo(760,1010,998,760);ctx.lineTo(998,1340);ctx.lineTo(82,1340);ctx.closePath();ctx.fill();
   ctx.fillStyle='#cdb99a';ctx.beginPath();ctx.moveTo(82,1030);ctx.quadraticCurveTo(330,830,570,1035);ctx.quadraticCurveTo(770,1150,998,940);ctx.lineTo(998,1340);ctx.lineTo(82,1340);ctx.closePath();ctx.fill();
   const ground=1288,centerX=w*.49,centerY=ground-110+Math.sin(phase)*18;
   ctx.strokeStyle='#736a5e';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(112,ground);ctx.lineTo(w-112,ground);ctx.stroke();

   // Scene props are illustrated as layered paper cut-outs with offset shadows.
   ctx.save();ctx.shadowColor='#493b2b55';ctx.shadowBlur=14;ctx.shadowOffsetX=10;ctx.shadowOffsetY=13;
   if(kind===0){
    for(let i=0;i<4;i++){const x=145+i*175+Math.sin(phase+i)*24;drawStick(x,ground-55,.42,0,phase+i);}
    ctx.fillStyle='#9b8060';ctx.beginPath();ctx.moveTo(700,ground);ctx.lineTo(855,ground-335);ctx.lineTo(1010,ground);ctx.closePath();ctx.fill();
    ctx.fillStyle='#efe1c9';ctx.beginPath();ctx.arc(850,ground-335,28,0,Math.PI*2);ctx.fill();
   }else if(kind===1||kind===5){
    ctx.fillStyle='#c88d36';ctx.beginPath();ctx.roundRect(704,ground-445,288,300,24);ctx.fill();
    ctx.strokeStyle='#785631';ctx.lineWidth=12;
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){const x=755+col*82+(row%2)*40,y=ground-400+row*78;ctx.beginPath();ctx.arc(x,y,39,0,Math.PI*2);ctx.stroke();}
    const dropY=ground-115+((frame*8)%150);ctx.fillStyle='#f2b941';ctx.beginPath();ctx.ellipse(842,dropY,23,34,0,0,Math.PI*2);ctx.fill();
   }else if(kind===2){
    ctx.fillStyle='#bb742e';ctx.beginPath();ctx.roundRect(716,ground-366,225,282,28);ctx.fill();
    ctx.fillStyle='#f2c45d';ctx.beginPath();ctx.ellipse(828,ground-365,112,35,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff4d8';ctx.font='bold 33px system-ui';ctx.textAlign='center';ctx.fillText('BAL',828,ground-220);
    const drip=18+Math.sin(phase*2)*18;ctx.fillStyle='#f2c45d';ctx.beginPath();ctx.moveTo(828,ground-82);ctx.quadraticCurveTo(803,ground-35,828,ground-12+drip);ctx.quadraticCurveTo(850,ground-35,828,ground-82);ctx.fill();
   }else if(kind===3){
    for(let i=0;i<3;i++){const angle=phase*1.7+i*2.1;ctx.strokeStyle='#cf665d';ctx.lineWidth=14;ctx.beginPath();ctx.arc(centerX,centerY-170,130+i*48,angle,angle+Math.PI*1.38);ctx.stroke();}
    for(let i=0;i<5;i++){ctx.fillStyle='#cf665d';ctx.beginPath();ctx.arc(700+i*50,ground-275+Math.sin(phase+i)*42,10,0,Math.PI*2);ctx.fill();}
   }else if(kind===4){
    for(let i=0;i<4;i++){drawStick(675+i*95,ground-8,.32,4,phase+i);}
    for(let i=0;i<3;i++){const x=810+i*85,y=ground-390;ctx.fillStyle='#38342e';ctx.beginPath();ctx.arc(x,y,25,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#38342e';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x,y+24);ctx.lineTo(x,y+85);ctx.stroke();}
   }
   ctx.restore();

   // Action marks, drawn behind the hero, make the key pose legible at phone size.
   if(kind===0||kind===2||kind===3||kind===4){
    ctx.strokeStyle=kind===3?'#cf665d':'#a34c3e';ctx.lineWidth=9;ctx.lineCap='round';
    for(let i=0;i<4;i++){const yy=kind===0?ground-300+i*45:ground-430+i*48;ctx.beginPath();ctx.moveTo(160,yy);ctx.lineTo(205+(i%2)*20,yy-12);ctx.stroke();}
   }
   if(kind===4)drawStick(centerX,ground-12,.82,4,phase);
   else drawStick(centerX,centerY,.95,kind,phase);
   if(kind===2){ctx.fillStyle='#f2c45d';ctx.beginPath();ctx.arc(centerX+47,centerY-126,17,0,Math.PI*2);ctx.fill();}
   ctx.restore();ctx.restore();

   // Comic caption card and taped corner finish the vertical composition.
   ctx.save();ctx.translate(0,(1-ease)*60);ctx.fillStyle='#fff9ed';ctx.shadowColor='#5d4b3544';ctx.shadowBlur=12;ctx.shadowOffsetY=9;
   ctx.beginPath();ctx.roundRect(86,h*.735,w-172,390,26);ctx.fill();ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
   ctx.strokeStyle='#332c24';ctx.lineWidth=4;ctx.stroke();
   ctx.fillStyle=scene.accent;ctx.beginPath();ctx.roundRect(115,h*.755,14,56,7);ctx.fill();
   ctx.fillStyle='#292723';ctx.textAlign='left';ctx.font='bold 54px system-ui';ctx.fillText(scene.title,160,h*.795);
   ctx.fillStyle='#554c40';ctx.font='31px system-ui';
   const words=scene.visual.split(' ');let line='',yy=h*.835;
   for(const word of words){const test=line+word+' ';if(ctx.measureText(test).width>w-270){ctx.fillText(line,125,yy);line=word+' ';yy+=46;}else line=test;}
   ctx.fillText(line,125,yy);
   ctx.fillStyle='#856f4f';ctx.font='bold 20px system-ui';ctx.textAlign='right';ctx.fillText('MÜREKKEP DOSYASI  •  '+String(kind+1).padStart(2,'0'),w-120,h*.925);
   // Adhesive paper tab on the panel edge.
   ctx.save();ctx.translate(w-158,202);ctx.rotate(.12);ctx.fillStyle='#e6bd68';ctx.fillRect(-70,-12,140,34);ctx.restore();
   ctx.restore();
   frame++;raf=requestAnimationFrame(draw);
  };
  draw();return()=>cancelAnimationFrame(raf);
 },[scene,active]);
 const update=(patch:Partial<Scene>)=>setScenes(old=>old.map((item,i)=>i===active?{...item,...patch}:item));
 const addScene=()=>{const next={id:Date.now(),title:'Yeni Sahne',duration:4,visual:'Yeni sahne görsel açıklaması',narration:'Yeni anlatım metni.',accent:'#e7a83e'};setScenes(old=>[...old,next]);setActive(scenes.length);setPlaying(false);};
 const remove=()=>{if(scenes.length<2)return;const removed=scenes[active];setScenes(old=>old.filter((_,i)=>i!==active));setClips(old=>{const next={...old};delete next[removed.id];return next;});setActive(Math.max(0,active-1));setPlaying(false);};

 async function generateVoice(){
  if(!apiKey){setShowSettings(true);setStatus('Önce Gemini API anahtarını ekleyin.');return;}
  setPlaying(false);setStatus('Sahne sesleri oluşturuluyor…');
  const next:Record<number,VoiceClip>={};
  try{
   for(let i=0;i<scenes.length;i++){
    const item=scenes[i];setStatus('Ses oluşturuluyor: '+(i+1)+' / '+scenes.length);
    const requestBody=JSON.stringify({
     model:'gemini-3.8-flash-tts',
     input:[{type:'user_input',content:[{type:'text',text:item.narration,annotations:[{type:'speech_metadata',style:'Read in Turkish in a deep, calm, mysterious documentary narrator voice. Clear pronunciation and measured pacing.'}]}]}],
     response_format:{type:'audio',mime_type:'audio/l16',sample_rate:24000},
     generation_config:{speech_config:[{voice}]}
    });
    let response:Response|undefined;
    for(let attempt=0;attempt<4;attempt++){
     response=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{
      method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':apiKey},body:requestBody
     });
     if(response.status!==429)break;
     const detail=await response.text();
     if(attempt===3)throw new Error('Gemini API 429: '+detail.slice(0,200));
     const retryIn=Number(detail.match(/retry in (\\d+)s/i)?.[1]||60);
     const waitSeconds=Math.max(21,retryIn+2);
     setStatus('Gemini ücretsiz planı sınırı: '+waitSeconds+' sn bekleniyor, sonra devam edecek…');
     await new Promise(resolve=>window.setTimeout(resolve,waitSeconds*1000));
    }
    if(!response)throw new Error('Gemini isteği başlatılamadı.');
    if(!response.ok)throw new Error('Gemini API '+response.status+': '+(await response.text()).slice(0,200));
    const data=await response.json();
    const audioData=data.output_audio?.data||data.steps?.slice().reverse().flatMap((step:{content?:Array<{type?:string;data?:string}>})=>step.content||[]).find((part:{type?:string;data?:string})=>part.type==='audio')?.data;
    if(!audioData)throw new Error('Gemini yanıtında ses bulunamadı.');
    const rate=24000;
    const part={data:audioData};
    const raw=atob(part.data),pcm=new Uint8Array(raw.length);
    for(let n=0;n<raw.length;n++)pcm[n]=raw.charCodeAt(n);
    const blob=pcmToWav(pcm,rate),url=URL.createObjectURL(blob);
    next[item.id]={url,duration:pcm.length/(rate*2)};
    if(i+1<scenes.length){setStatus('Sahne sesi hazır. Ücretsiz plan sınırı için sıradaki istek 21 sn sonra…');await new Promise(resolve=>window.setTimeout(resolve,21000));}
   }
   setClips(old=>{Object.values(old).forEach(c=>URL.revokeObjectURL(c.url));return next;});
   setStatus('Sahne sesleri hazır. Oynatım ve video dışa aktarma sesle senkronize.');
  }catch(error){
   Object.values(next).forEach(c=>URL.revokeObjectURL(c.url));
   setStatus(error instanceof Error?error.message:'Ses üretilemedi.');
  }
 }

 async function exportVideo(){
  const canvas=canvasRef.current;
  if(!canvas||!('MediaRecorder' in window)||!canvas.captureStream){setStatus('Bu tarayıcı video kaydını desteklemiyor.');return;}
  try{
   if(recorderRef.current&&recorderRef.current.state!=='inactive')recorderRef.current.stop();
   if(exportTimer.current!==undefined)window.clearTimeout(exportTimer.current);
   setPlaying(false);setActive(0);
   const videoStream=canvas.captureStream(30),tracks:MediaStreamTrack[]=[...videoStream.getVideoTracks()];
   const audio=audioRef.current;
   let audioTrack:MediaStreamTrack|undefined;
   if(audio&&'AudioContext' in window){
    const audioContext=audioContextRef.current||(audioContextRef.current=new AudioContext());
    if(!audioSourceRef.current){
     audioSourceRef.current=audioContext.createMediaElementSource(audio);
     audioSourceRef.current.connect(audioContext.destination);
    }
    const destination=audioDestinationRef.current||audioContext.createMediaStreamDestination();
    if(!audioDestinationRef.current){audioSourceRef.current.connect(destination);audioDestinationRef.current=destination;}
    audioTrack=destination.stream.getAudioTracks()[0]?.clone();
    if(audioTrack)tracks.push(audioTrack);
    await audioContext.resume();
   }else if(audio){
    const capture=audio as HTMLAudioElement&{captureStream?:()=>MediaStream;webkitCaptureStream?:()=>MediaStream};
    const audioStream=capture.captureStream?.()||capture.webkitCaptureStream?.();
    if(audioStream){audioTrack=audioStream.getAudioTracks()[0]?.clone();if(audioTrack)tracks.push(audioTrack);}
   }
   if(Object.keys(clips).length>0&&!audioTrack){
    videoStream.getTracks().forEach(track=>track.stop());
    setStatus('Bu tarayıcı ses akışını video kaydına bağlayamıyor. Masaüstü Chrome veya Edge deneyin.');
    return;
   }
   const stream=new MediaStream(tracks);
   const candidates=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].filter(type=>MediaRecorder.isTypeSupported(type));
   const chunks:BlobPart[]=[];
   const exportDuration=scenes.reduce((sum,item)=>sum+Math.max(item.duration,clips[item.id]?.duration||0),0);
   let recorder:MediaRecorder|null=null,mime='';
   for(const type of candidates){
    try{
     const candidate=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8000000});
     candidate.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
     candidate.onerror=e=>{
      const error=(e as Event&{error?:DOMException}).error;
      setStatus('Video kaydı hata verdi'+(error?.message?': '+error.message:'.'));
      if(exportTimer.current!==undefined)window.clearTimeout(exportTimer.current);
      stream.getTracks().forEach(track=>track.stop());setPlaying(false);
     };
     candidate.onstop=()=>{
      if(chunks.length===0){setStatus('Video kaydı boş çıktı. Tekrar deneyin.');stream.getTracks().forEach(track=>track.stop());return;}
      const actualMime=candidate.mimeType||type;
      const blob=new Blob(chunks,{type:actualMime}),url=URL.createObjectURL(blob),a=document.createElement('a');
      const extension=actualMime.includes('mp4')?'mp4':'webm';
      a.href=url;a.download='murekkep-sahne-1080x1920.'+extension;a.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),3000);
      stream.getTracks().forEach(track=>track.stop());setPlaying(false);
      setStatus('Tam bölüm 1080×1920 '+extension.toUpperCase()+' olarak dışa aktarıldı.');
     };
     candidate.start(500);recorder=candidate;mime=candidate.mimeType||type;break;
    }catch{/* Try the next format supported by this browser. */}
   }
   if(!recorder){stream.getTracks().forEach(track=>track.stop());setStatus('Tarayıcı MP4 veya WebM kaydını başlatamadı.');return;}
   recorderRef.current=recorder;setActive(0);setPlaying(true);setStatus('Ses ve görüntü birlikte kaydediliyor ('+(mime.includes('mp4')?'MP4':'WebM')+')…');
   exportTimer.current=window.setTimeout(()=>{if(recorder&&recorder.state!=='inactive')recorder.stop();},Math.max(1,exportDuration)*1000+1500);
  }catch(error){setStatus(error instanceof Error?error.message:'Video dışa aktarılamadı.');}
 }
 return (
  <div className="app">
   <audio ref={audioRef} hidden/>
   <aside className="sidebar">
    <div className="brand"><div className="brand-mark">M</div><div><b>MÜREKKEP</b><small>SAHNE STÜDYOSU</small></div></div>
    <div className="side-label">PROJE</div><div className="project"><Film size={17}/><span>Bir Orduyu Sarhoş Eden Bal</span></div>
    <div className="side-label">ÇALIŞMA ALANI</div><button className="nav active"><Clapperboard size={17}/> Sahne düzenleyici</button>
    <button className="nav" onClick={()=>setShowSettings(!showSettings)}><Settings2 size={17}/> Ses ve API ayarları</button>
    <div className="side-bottom"><span className="status-dot"/> Yerel kayıt açık</div>
   </aside>
   <main className="main">
    <header><div><div className="eyebrow">ANİMASYON PROJESİ / BÖLÜM 01</div><h1>Çöp Adam Animasyon Stüdyosu</h1></div><div className="header-actions"><button className="ghost" onClick={()=>setShowSettings(!showSettings)}><Settings2 size={16}/> Ayarlar</button><button className="primary" onClick={exportVideo}><Download size={16}/> Tam videoyu dışa aktar</button></div></header>
    {showSettings&&<section className="settings panel"><div><b><KeyRound size={16}/> Gemini API bağlantısı</b><p>Seslendirme üretmek için API anahtarını girin. Anahtar bu tarayıcıda saklanır.</p></div><input type="password" placeholder="Gemini API key" value={apiKey} onChange={e=>setApiKey(e.target.value)}/><select value={voice} onChange={e=>setVoice(e.target.value)}><option value="Kore">Kore — Dengeli</option><option value="Charon">Charon — Derin</option><option value="Fenrir">Fenrir — Güçlü</option><option value="Orus">Orus — Anlatıcı</option></select><button className="primary" onClick={()=>{setShowSettings(false);setStatus('Ayarlar kaydedildi.');}}><Save size={15}/> Kaydet</button></section>}
    <div className="workspace">
     <section className="preview-column"><div className="section-head"><div><span className="eyebrow">CANVAS</span><h2>Canlı önizleme</h2></div><span className="pill">1080 × 1920 · 9:16</span></div><div className="preview-wrap"><canvas ref={canvasRef} width={1080} height={1920}/></div>
      <div className="transport"><button className="round" onClick={()=>setPlaying(v=>!v)}>{playing?<Pause size={18}/>:<Play size={18}/>}</button><div className="timeline"><div className="timeline-top"><span>{playing?'Oynatılıyor':'Önizleme hazır'}</span><span>{String(active+1).padStart(2,'0')} / {String(scenes.length).padStart(2,'0')}</span></div><div className="track"><i style={{width:((active+1)/scenes.length*100)+'%'}}/></div></div><span className="time">{total} sn</span></div>
     </section>
     <section className="editor-column"><div className="section-head"><div><span className="eyebrow">ZAMAN ÇİZELGESİ</span><h2>Sahneler <span className="count">{scenes.length}</span></h2></div><button className="icon-btn" onClick={addScene} title="Sahne ekle"><Plus size={18}/></button></div>
      <div className="scene-list">{scenes.map((s,i)=><button key={s.id} className={'scene-card '+(active===i?'selected':'')} onClick={()=>{setActive(i);setPlaying(false);}}><span className="scene-number">{String(i+1).padStart(2,'0')}</span><span className="scene-info"><b>{s.title}</b><small>{s.duration} saniye · {s.visual.slice(0,46)}…</small></span><span className="scene-dot" style={{background:s.accent}}/></button>)}</div>
      {scene&&<div className="edit-panel panel"><div className="edit-title"><div><span className="eyebrow">SAHNE {String(active+1).padStart(2,'0')}</span><h3>Sahne detayları</h3></div><button className="icon-btn danger" onClick={remove} title="Sahneyi sil"><Trash2 size={16}/></button></div>
       <label>Sahne başlığı<input value={scene.title} onChange={e=>update({title:e.target.value})}/></label>
       <div className="two"><label>Süre (sn)<input type="number" min="1" max="30" value={scene.duration} onChange={e=>update({duration:Math.max(1,Number(e.target.value))})}/></label><label>Vurgu rengi<input type="color" value={scene.accent} onChange={e=>update({accent:e.target.value})}/></label></div>
       <label>Görsel / animasyon tarifi<textarea rows={3} value={scene.visual} onChange={e=>update({visual:e.target.value})}/></label><label>Anlatıcı metni<textarea rows={3} value={scene.narration} onChange={e=>update({narration:e.target.value})}/></label>
       <div className="edit-actions"><button className="secondary" onClick={generateVoice}><Mic2 size={16}/> Türkçe ses üret</button><button className="ghost" onClick={()=>setStatus('Değişiklikler otomatik kaydedildi.')}><Save size={15}/> Kaydet</button></div>
      </div>}
     </section>
    </div>
    <footer><span><WandSparkles size={14}/> {status}</span><span><RefreshCw size={13}/> Otomatik kaydetme etkin</span></footer>
   </main>
  </div>
 );
}
