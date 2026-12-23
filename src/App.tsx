import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, Plus, Trash2, Download, Mic2, Film, Clapperboard, Settings2, WandSparkles, Save, Volume2, KeyRound, RefreshCw } from 'lucide-react';

type Scene = { id:number; title:string; duration:number; visual:string; narration:string; accent:string };
const initial:Scene[] = [
 {id:1,title:'Gizemli Bal',duration:4,visual:'Bir tepenin üzerinde ilerleyen Roma lejyonu; krem kâğıt üzerinde mürekkep çizgileri.',narration:'Bir avuç bal, koskoca bir Roma ordusunu yere serebilir mi?',accent:'#e7a83e'},
 {id:2,title:'Arıların Hazinesi',duration:4,visual:'Ağaç dalında altın renkli petek ve damlayan balın yakın planı.',narration:'Karadeniz kıyılarında askerlerin karşısına sıradan görünen bir bal çıktı.',accent:'#e7a83e'},
 {id:3,title:'Tatlı Tuzak',duration:5,visual:'Merakla bal yiyen birkaç Romalı asker; yüzlerinde önce şaşkınlık.',narration:'Aç askerler bu tatlı ikramı düşünmeden yedi.',accent:'#d68c36'},
 {id:4,title:'Denge Kayboluyor',duration:5,visual:'Başları dönen, sendeleyen ve yere oturan çizgi askerler.',narration:'Fakat balın içindeki doğal toksinler kısa sürede etkisini gösterdi.',accent:'#cf665d'},
 {id:5,title:'Savunmasız Lejyon',duration:5,visual:'Uzakta yaklaşan düşman siluetleri; yerde sersemlemiş askerler.',narration:'Bir zamanların disiplinli lejyonu artık kendini savunamıyordu.',accent:'#cf665d'},
 {id:6,title:'Balın Sırrı',duration:5,visual:'Petek üzerinde dramatik yakın plan; arka planda soru işareti.',narration:'Peki bu bal nasıl bir silaha dönüştü? Cevabı bir sonraki bölümde.',accent:'#e7a83e'}
];
export default function App(){
 const [scenes,setScenes]=useState<Scene[]>(()=>{try{return JSON.parse(localStorage.getItem('ms-scenes')||'null')||initial}catch{return initial}});
 const [active,setActive]=useState(0); const [playing,setPlaying]=useState(false); const [apiKey,setApiKey]=useState(()=>localStorage.getItem('ms-gemini-key')||'');
 const [voice,setVoice]=useState('Kore'); const [status,setStatus]=useState('Hazır'); const [showSettings,setShowSettings]=useState(false);
 const canvasRef=useRef<HTMLCanvasElement>(null); const timer=useRef<number|undefined>(undefined);
 useEffect(()=>{localStorage.setItem('ms-scenes',JSON.stringify(scenes))},[scenes]);
 useEffect(()=>{localStorage.setItem('ms-gemini-key',apiKey)},[apiKey]);
 const total=useMemo(()=>scenes.reduce((a,s)=>a+s.duration,0),[scenes]);
 const scene=scenes[active]||scenes[0];
 useEffect(()=>{if(!playing)return; timer.current=window.setTimeout(()=>setActive(v=>v+1>=scenes.length?0:v+1),Math.max(1,scene?.duration||1)*1000);return()=>window.clearTimeout(timer.current)},[playing,active,scenes,scene]);
 useEffect(()=>{const c=canvasRef.current;if(!c||!scene)return;const ctx=c.getContext('2d');if(!ctx)return;let frame=0,raf=0;const draw=()=>{const w=c.width,h=c.height;ctx.fillStyle='#f4eddf';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#292723';ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';ctx.fillStyle='#292723';ctx.font='bold 34px system-ui';ctx.textAlign='center';ctx.fillText('MÜREKKEP SAHNE',w/2,65);ctx.globalAlpha=.12;for(let y=100;y<h;y+=42){ctx.beginPath();ctx.moveTo(24,y);ctx.lineTo(w-24,y);ctx.strokeStyle='#b8aa95';ctx.lineWidth=1;ctx.stroke()}ctx.globalAlpha=1;
 const bob=Math.sin(frame/14)*7; const cx=w/2,cy=h*.47+bob;ctx.beginPath();ctx.arc(cx,cy-115,42,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(cx,cy-72);ctx.lineTo(cx,cy+48);ctx.moveTo(cx,cy-35);ctx.lineTo(cx-65,cy+8);ctx.moveTo(cx,cy-35);ctx.lineTo(cx+65,cy+8);ctx.moveTo(cx,cy+48);ctx.lineTo(cx-48,cy+125);ctx.moveTo(cx,cy+48);ctx.lineTo(cx+48,cy+125);ctx.stroke();ctx.fillStyle=scene.accent;ctx.beginPath();ctx.arc(cx+95,cy-100,23,0,Math.PI*2);ctx.fill();ctx.fillStyle='#292723';ctx.font='bold 26px system-ui';ctx.fillText(scene.title,w/2,h*.78);ctx.font='18px system-ui';const words=scene.visual.split(' ');let line='',yy=h*.84;for(const word of words){const test=line+word+' ';if(ctx.measureText(test).width>w-70){ctx.fillText(line,w/2,yy);line=word+' ';yy+=28}else line=test}ctx.fillText(line,w/2,yy);frame++;raf=requestAnimationFrame(draw)};draw();return()=>cancelAnimationFrame(raf)},[scene]);
 const update=(patch:Partial<Scene>)=>setScenes(old=>old.map((s,i)=>i===active?{...s,...patch}:s));
 const addScene=()=>{setScenes(old=>[...old,{id:Date.now(),title:'Yeni Sahne',duration:4,visual:'Yeni sahne görsel açıklaması',narration:'Yeni anlatım metni.',accent:'#e7a83e'}]);setActive(scenes.length)};
 const remove=()=>{if(scenes.length<2)return;setScenes(old=>old.filter((_,i)=>i!==active));setActive(Math.max(0,active-1))};
 async function generateVoice(){if(!apiKey){setShowSettings(true);setStatus('Önce Gemini API anahtarını ekle.');return}setStatus('Ses oluşturuluyor…');try{const text=scenes.map(s=>s.narration).join('\n');const res=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key='+encodeURIComponent(apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text:'Read in Turkish. Deep, calm, mysterious male documentary narrator. Clear pronunciation, dynamic pacing. Text: '+text}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:voice}}}}})});if(!res.ok)throw new Error('Gemini API: '+res.status+' '+(await res.text()).slice(0,180));const data=await res.json();const b64=data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;if(!b64)throw new Error('Ses verisi alınamadı');const raw=atob(b64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);const wav=pcmToWav(bytes,24000,1);const url=URL.createObjectURL(wav);const a=document.createElement('a');a.href=url;a.download='murekkep-sahne-anlatim.wav';a.click();URL.revokeObjectURL(url);setStatus('Ses dosyası indirildi.')}catch(e){setStatus(e instanceof Error?e.message:'Ses üretilemedi')}}
 function pcmToWav(pcm:Uint8Array,rate:number,channels:number){const out=new ArrayBuffer(44+pcm.length),v=new DataView(out);const write=(o:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};write(0,'RIFF');v.setUint32(4,36+pcm.length,true);write(8,'WAVE');write(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);write(36,'data');v.setUint32(40,pcm.length,true);new Uint8Array(out,44).set(pcm);return new Blob([out],{type:'audio/wav'})}
 function exportVideo(){const c=canvasRef.current;if(!c){return}try{const stream=c.captureStream(30);const mime=MediaRecorder.isTypeSupported('video/mp4')?'video/mp4':'video/webm';const rec=new MediaRecorder(stream,{mimeType:mime});const chunks:BlobPart[]=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>{const blob=new Blob(chunks,{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='murekkep-sahne-onizleme.'+(mime.includes('mp4')?'mp4':'webm');a.click();URL.revokeObjectURL(url);setStatus('Video önizlemesi indirildi')};rec.start();setStatus('5 saniyelik önizleme kaydediliyor…');setTimeout(()=>rec.stop(),5000)}catch{setStatus('Tarayıcı video kaydını desteklemiyor')}}
 return (
  <div className="app">
   <aside className="sidebar">
    <div className="brand"><div className="brand-mark">M</div><div><b>MÜREKKEP</b><small>SAHNE STÜDYOSU</small></div></div>
    <div className="side-label">PROJE</div><div className="project"><Film size={17}/><span>Bir Orduyu Sarhoş Eden Bal</span></div>
    <div className="side-label">ÇALIŞMA ALANI</div>
    <button className="nav active"><Clapperboard size={17}/> Sahne düzenleyici</button>
    <button className="nav" onClick={()=>setShowSettings(!showSettings)}><Settings2 size={17}/> Ses ve API ayarları</button>
    <div className="side-bottom"><span className="status-dot"/> Yerel kayıt açık</div>
   </aside>
   <main className="main">
    <header><div><div className="eyebrow">ANİMASYON PROJESİ / BÖLÜM 01</div><h1>Çöp Adam Animasyon Stüdyosu</h1></div>
     <div className="header-actions"><button className="ghost" onClick={()=>setShowSettings(!showSettings)}><Settings2 size={16}/> Ayarlar</button><button className="primary" onClick={exportVideo}><Download size={16}/> Önizlemeyi dışa aktar</button></div>
    </header>
    {showSettings && <section className="settings panel">
     <div><b><KeyRound size={16}/> Gemini API bağlantısı</b><p>Seslendirme üretmek için Google AI Studio API anahtarını gir. Anahtar yalnızca bu tarayıcıda saklanır.</p></div>
     <input type="password" placeholder="Gemini API key" value={apiKey} onChange={e=>setApiKey(e.target.value)}/>
     <select value={voice} onChange={e=>setVoice(e.target.value)}><option value="Kore">Kore — Dengeli</option><option value="Charon">Charon — Derin</option><option value="Fenrir">Fenrir — Güçlü</option><option value="Orus">Orus — Anlatıcı</option></select>
     <button className="primary" onClick={()=>{setShowSettings(false);setStatus('Ayarlar kaydedildi')}}><Save size={15}/> Kaydet</button>
    </section>}
    <div className="workspace">
     <section className="preview-column">
      <div className="section-head"><div><span className="eyebrow">CANVAS</span><h2>Canlı önizleme</h2></div><span className="pill">9:16 DİKEY</span></div>
      <div className="preview-wrap"><canvas ref={canvasRef} width={540} height={960}/></div>
      <div className="transport"><button className="round" onClick={()=>setPlaying(!playing)}>{playing?<Pause size={18}/>:<Play size={18}/>}</button>
       <div className="timeline"><div className="timeline-top"><span>{playing?'Oynatılıyor':'Önizleme hazır'}</span><span>{String(active+1).padStart(2,'0')} / {String(scenes.length).padStart(2,'0')}</span></div><div className="track"><i style={{width:((active+1)/scenes.length*100)+'%'}}/></div></div><span className="time">{total} sn</span>
      </div>
     </section>
     <section className="editor-column">
      <div className="section-head"><div><span className="eyebrow">ZAMAN ÇİZELGESİ</span><h2>Sahneler <span className="count">{scenes.length}</span></h2></div><button className="icon-btn" onClick={addScene} title="Sahne ekle"><Plus size={18}/></button></div>
      <div className="scene-list">{scenes.map((s,i)=>
       <button key={s.id} className={'scene-card '+(active===i?'selected':'')} onClick={()=>{setActive(i);setPlaying(false)}}>
        <span className="scene-number">{String(i+1).padStart(2,'0')}</span><span className="scene-info"><b>{s.title}</b><small>{s.duration} saniye · {s.visual.slice(0,46)}…</small></span><span className="scene-dot" style={{background:s.accent}}/>
       </button>
      )}</div>
      {scene && <div className="edit-panel panel">
       <div className="edit-title"><div><span className="eyebrow">SAHNE {String(active+1).padStart(2,'0')}</span><h3>Sahne detayları</h3></div><button className="icon-btn danger" onClick={remove} title="Sahneyi sil"><Trash2 size={16}/></button></div>
       <label>Sahne başlığı<input value={scene.title} onChange={e=>update({title:e.target.value})}/></label>
       <div className="two"><label>Süre (sn)<input type="number" min="1" max="30" value={scene.duration} onChange={e=>update({duration:Math.max(1,Number(e.target.value))})}/></label><label>Vurgu rengi<input type="color" value={scene.accent} onChange={e=>update({accent:e.target.value})}/></label></div>
       <label>Görsel / animasyon tarifi<textarea rows={3} value={scene.visual} onChange={e=>update({visual:e.target.value})}/></label>
       <label>Anlatıcı metni<textarea rows={3} value={scene.narration} onChange={e=>update({narration:e.target.value})}/></label>
       <div className="edit-actions"><button className="secondary" onClick={generateVoice}><Mic2 size={16}/> Türkçe ses üret</button><button className="ghost" onClick={()=>setStatus('Değişiklikler otomatik kaydedildi')}><Save size={15}/> Kaydet</button></div>
      </div>}
     </section>
    </div>
    <footer><span><WandSparkles size={14}/> {status}</span><span><RefreshCw size={13}/> Otomatik kaydetme etkin</span></footer>
   </main>
  </div>
 );
}
