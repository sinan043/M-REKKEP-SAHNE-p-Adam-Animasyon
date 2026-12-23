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
 const recorderRef=useRef<MediaRecorder|null>(null);
 const exportTimer=useRef<number|undefined>(undefined);
 const total=useMemo(()=>scenes.reduce((sum,s)=>sum+s.duration,0),[scenes]);
 const scene=scenes[active];

 useEffect(()=>{localStorage.setItem('ms-scenes',JSON.stringify(scenes));},[scenes]);
 useEffect(()=>{localStorage.setItem('ms-gemini-key',apiKey);},[apiKey]);
 useEffect(()=>()=>{Object.values(clips).forEach(c=>URL.revokeObjectURL(c.url));},[clips]);

 useEffect(()=>{
  if(!playing||!scene)return;
  const clip=clips[scene.id];
  const audio=audioRef.current;
  if(audio){
   audio.pause();
   if(clip){audio.src=clip.url;audio.currentTime=0;void audio.play().catch(()=>setStatus('Ses oynatımı için sayfaya dokunup tekrar oynatın.'));}
   else audio.removeAttribute('src');
  }
  const length=Math.max(scene.duration*1000,(clip?.duration||0)*1000);
  const timer=window.setTimeout(()=>{
   if(active+1<scenes.length)setActive(active+1);
   else setPlaying(false);
  },length);
  return()=>window.clearTimeout(timer);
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
   ctx.fillStyle='#f4eddf';ctx.fillRect(0,0,w,h);
   ctx.strokeStyle='#c8bcaa';ctx.lineWidth=2;
   for(let y=160;y<h;y+=84){ctx.beginPath();ctx.moveTo(48,y);ctx.lineTo(w-48,y);ctx.stroke();}
   ctx.fillStyle='#292723';ctx.textAlign='center';ctx.font='bold 60px system-ui';ctx.fillText('MÜREKKEP SAHNE',w/2,130);
   const ground=h*.69;
   ctx.strokeStyle='#736a5e';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(90,ground);ctx.lineTo(w-90,ground);ctx.stroke();
   const centerX=w*.49,centerY=ground-110+Math.sin(phase)*18;

   // Hand-drawn props and background action change with each scene.
   if(kind===0){
    for(let i=0;i<4;i++){const x=145+i*175+Math.sin(phase+i)*15;drawStick(x,ground-55,.42,0,phase+i);}
    ctx.fillStyle='#87755b';ctx.beginPath();ctx.moveTo(730,ground);ctx.lineTo(870,ground-320);ctx.lineTo(1010,ground);ctx.closePath();ctx.fill();
   }else if(kind===1||kind===5){
    ctx.strokeStyle=scene.accent;ctx.lineWidth=22;
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){const x=710+col*78+(row%2)*39,y=ground-370+row*70;ctx.beginPath();ctx.arc(x,y,43,0,Math.PI*2);ctx.stroke();}
    const dropY=ground-80+((frame*8)%190);ctx.fillStyle=scene.accent;ctx.beginPath();ctx.ellipse(845,dropY,19,29,0,0,Math.PI*2);ctx.fill();
   }else if(kind===2){
    ctx.fillStyle=scene.accent;ctx.beginPath();ctx.roundRect(715,ground-315,185,230,35);ctx.fill();
    ctx.fillStyle='#fff1c9';ctx.beginPath();ctx.ellipse(807,ground-315,92,28,0,0,Math.PI*2);ctx.fill();
    const drip=18+Math.sin(phase*2)*12;ctx.beginPath();ctx.moveTo(805,ground-85);ctx.quadraticCurveTo(790,ground-35,805,ground-15+drip);ctx.quadraticCurveTo(825,ground-35,805,ground-85);ctx.fill();
   }else if(kind===3){
    for(let i=0;i<3;i++){const angle=phase*1.7+i*2.1;ctx.strokeStyle='#cf665d';ctx.lineWidth=11;ctx.beginPath();ctx.arc(centerX,centerY-170,120+i*42,angle,angle+Math.PI*1.45);ctx.stroke();}
    for(let i=0;i<5;i++){ctx.fillStyle='#cf665d';ctx.beginPath();ctx.arc(700+i*50,ground-275+Math.sin(phase+i)*38,8,0,Math.PI*2);ctx.fill();}
   }else if(kind===4){
    for(let i=0;i<4;i++){drawStick(675+i*95,ground-8,.32,4,phase+i);}
    for(let i=0;i<3;i++){const x=810+i*85,y=ground-390;ctx.fillStyle='#38342e';ctx.beginPath();ctx.arc(x,y,25,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#38342e';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x,y+24);ctx.lineTo(x,y+85);ctx.stroke();}
   }

   if(kind===4)drawStick(centerX,ground-12,.82,4,phase);
   else drawStick(centerX,centerY,.95,kind,phase);
   if(kind===2){
    ctx.fillStyle='#e7a83e';ctx.beginPath();ctx.arc(centerX+48,centerY-128,14,0,Math.PI*2);ctx.fill();
   }
   ctx.fillStyle='#292723';ctx.textAlign='center';ctx.font='bold 52px system-ui';ctx.fillText(scene.title,w/2,h*.78);
   ctx.font='34px system-ui';
   const words=scene.visual.split(' ');let line='',yy=h*.84;
   for(const word of words){const test=line+word+' ';if(ctx.measureText(test).width>w-100){ctx.fillText(line,w/2,yy);line=word+' ';yy+=54;}else line=test;}
   ctx.fillText(line,w/2,yy);frame++;raf=requestAnimationFrame(draw);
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

 function exportVideo(){
  const canvas=canvasRef.current;
  if(!canvas||!('MediaRecorder' in window)||!canvas.captureStream){setStatus('Bu tarayıcı video kaydını desteklemiyor.');return;}
  try{
   setPlaying(false);setActive(0);
   const videoStream=canvas.captureStream(30),tracks=[...videoStream.getVideoTracks()];
   const audio=audioRef.current;
   if(audio&&'captureStream' in audio){
    const audioStream=(audio as HTMLAudioElement&{captureStream:()=>MediaStream}).captureStream();
    tracks.push(...audioStream.getAudioTracks());
   }
   const stream=new MediaStream(tracks);
   const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(type=>MediaRecorder.isTypeSupported(type));
   if(!mime){setStatus('Bu tarayıcı WebM video kaydını desteklemiyor.');return;}
   const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8000000});
   const exportDuration=scenes.reduce((sum,item)=>sum+Math.max(item.duration,clips[item.id]?.duration||0),0);
   const chunks:BlobPart[]=[];
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   recorder.onstop=()=>{
    const blob=new Blob(chunks,{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='murekkep-sahne-1080x1920.webm';a.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    stream.getTracks().forEach(track=>track.stop());setPlaying(false);setStatus('Tam bölüm 1080×1920 WebM olarak dışa aktarıldı.');
   };
   recorderRef.current=recorder;recorder.start(250);setActive(0);setPlaying(true);setStatus('Tam bölüm 1080×1920 olarak kaydediliyor…');
   exportTimer.current=window.setTimeout(()=>{if(recorder.state!=='inactive')recorder.stop();},Math.max(1,exportDuration)*1000+300);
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
