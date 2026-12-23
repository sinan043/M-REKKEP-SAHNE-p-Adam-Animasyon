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
  const draw=()=>{
   const w=canvas.width,h=canvas.height;
   ctx.fillStyle='#f4eddf';ctx.fillRect(0,0,w,h);
   ctx.strokeStyle='#b8aa95';ctx.lineWidth=2;
   for(let y=160;y<h;y+=84){ctx.beginPath();ctx.moveTo(48,y);ctx.lineTo(w-48,y);ctx.stroke();}
   ctx.fillStyle='#292723';ctx.textAlign='center';ctx.font='bold 60px system-ui';ctx.fillText('MÜREKKEP SAHNE',w/2,130);
   const bob=Math.sin(frame/14)*14,cx=w/2,cy=h*.47+bob;
   ctx.strokeStyle='#292723';ctx.lineWidth=14;ctx.lineCap='round';ctx.lineJoin='round';
   ctx.beginPath();ctx.arc(cx,cy-230,84,0,Math.PI*2);ctx.stroke();
   ctx.beginPath();ctx.moveTo(cx,cy-145);ctx.lineTo(cx,cy+95);ctx.moveTo(cx,cy-70);ctx.lineTo(cx-130,cy+18);ctx.moveTo(cx,cy-70);ctx.lineTo(cx+130,cy+18);ctx.moveTo(cx,cy+95);ctx.lineTo(cx-96,cy+250);ctx.moveTo(cx,cy+95);ctx.lineTo(cx+96,cy+250);ctx.stroke();
   ctx.fillStyle=scene.accent;ctx.beginPath();ctx.arc(cx+190,cy-200,48,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#292723';ctx.font='bold 52px system-ui';ctx.fillText(scene.title,w/2,h*.78);
   ctx.font='34px system-ui';
   const words=scene.visual.split(' ');let line='',yy=h*.84;
   for(const word of words){const test=line+word+' ';if(ctx.measureText(test).width>w-100){ctx.fillText(line,w/2,yy);line=word+' ';yy+=54;}else line=test;}
   ctx.fillText(line,w/2,yy);frame++;raf=requestAnimationFrame(draw);
  };
  draw();return()=>cancelAnimationFrame(raf);
 },[scene]);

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
