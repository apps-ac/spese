'use strict';
const VERSIONE='1.2.0';
const $=i=>document.getElementById(i),K='spese-di-casa-v1',KC='spese-di-casa-collegamento';
const M='gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const cap=s=>s?s[0].toUpperCase()+s.slice(1):'',p2=n=>String(n).padStart(2,'0');
const eur=c=>String(Math.floor(c/100)).replace(/\B(?=(\d{3})+$)/g,'.')+','+p2(c%100);
const titolo=s=>s.trim().replace(/\s+/g,' ').toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
const oggi=()=>{const o=new Date;return o.getFullYear()+'-'+p2(o.getMonth()+1)+'-'+p2(o.getDate())};
function cents(s){s=String(s).replace(/[€\s]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return /^\d{1,7}(\.\d{1,2})?$/.test(s)?Math.round(s*100):0}
const BASE=['Spesa alimentare','Auto','Tasse e bollette','Casa','Salute','Altro'];
const REG=[[/\biper\b|ipermerc|esselunga|tigros|\blidl\b|\bcoop\b|conad|carrefour|eurospin|supermerc|panett|macell/i,0],[/benzin|gasolio|diesel|autostrad|meccanic|gomme|bollo auto/i,1],[/tass[ae]|bollett|\bluce\b|\bgas\b|\bimu\b|\btari\b|telefon/i,2],[/farmac|medic|dentist|visita/i,4]];
const esa=s=>[...new TextEncoder().encode(s.toLowerCase())].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,400);
const casuale=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>'abcdefghijkmnpqrstuvwxyz23456789'[b&31]).join('');

/* ---------- Dati ----------
   S.r: ogni voce ha un percorso ("v/id" spesa, "c/chiave" categoria, "i/chiave" categoria imparata)
   e un campo u (ora della modifica): vince la modifica piu recente. x:1 = eliminata.
   S.q: percorsi ancora da mandare agli altri dispositivi. */
let S;
function valida(p,r){if(!r||typeof r!=='object'||!Number.isSafeInteger(r.u))return null;const t=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n;
  if(/^v\/[\w-]{1,60}$/.test(p)){if(r.x)return{u:r.u,x:1};return /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(r.d)&&t(r.n,200)&&t(r.k,80)&&Number.isSafeInteger(r.c)&&r.c>0?{u:r.u,d:r.d,n:r.n,k:r.k,c:r.c}:null}
  if(/^c\/[0-9a-f]{2,400}$/.test(p))return t(r.n,80)?{u:r.u,n:r.n}:null;
  if(/^i\/[0-9a-f]{2,400}$/.test(p))return r.x?{u:r.u,x:1}:t(r.k,80)?{u:r.u,k:r.k}:null;
  return null}
// rotto: testo salvato che non si riesce a leggere (niente viene sovrascritto finche non si sceglie cosa fare).
// S.z: singole voci non valide, tenute da parte e incluse nella copia di sicurezza.
let rotto=null;
const ogg=o=>!!o&&typeof o==='object'&&!Array.isArray(o),vuoto=()=>({r:{},q:{},z:{}});
function carica(){S=vuoto();rotto=null;let t=null,o;try{t=localStorage.getItem(K)}catch{}
  if(t!==null){try{o=JSON.parse(t)}catch{}
    if(!ogg(o)||!ogg(o.r))rotto=t;
    else{for(const p in o.r){const r=valida(p,o.r[p]);if(r)S.r[p]=r;else S.z[p]=o.r[p]}
      if(ogg(o.z))for(const p in o.z)if(!S.r[p]){const r=valida(p,o.z[p]);if(r){S.r[p]=r;S.q[p]=1}else S.z[p]=o.z[p]}
      if(ogg(o.q))for(const p in o.q)if(S.r[p])S.q[p]=1}}
  }
function salva(){if(rotto!==null)return false;try{localStorage.setItem(K,JSON.stringify(S));return true}catch{avviso('Memoria piena: modifica non salvata');return false}}
const spese=()=>{const a=[];for(const p in S.r)if(p[0]==='v'&&!S.r[p].x)a.push({id:p.slice(2),...S.r[p]});return a};
const categorie=()=>{const c=[...BASE];for(const p in S.r)if(p[0]==='c'&&!c.some(z=>z.toLowerCase()===S.r[p].n.toLowerCase()))c.push(S.r[p].n);return c};
const categ=n=>{const i=S.r['i/'+esa(n)];return i&&!i.x?i.k:BASE[(REG.find(r=>r[0].test(n))||[0,5])[1]]};
let prima=null;
function scrivi(m){ // m: {percorso: dati}. Ritorna i valori di prima, per "Annulla", o null se non salvata.
  const v={},q={...S.q};for(const p in m){v[p]=S.r[p]||null;S.r[p]={...m[p],u:Math.max(Date.now(),(S.r[p]?.u||0)+1)};S.q[p]=1}
  if(!salva()){for(const p in v)if(v[p])S.r[p]=v[p];else delete S.r[p];S.q=q;return null} // non salvata: si torna a prima
  for(const p in m)delete S.z[p];Sinc.manda();return v}
function cambia(msg,m){const v=scrivi(m);if(v)prima=v;disegna();if(v)avviso(msg,true);return!!v}
function annulla(){if(!prima)return;const m={};for(const p in prima)m[p]=prima[p]||(p[0]==='c'?S.r[p]:{x:1});if(!scrivi(m))return;prima=null;disegna();avviso('Annullato');clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,1200)}

/* ---------- Lettura della nota ---------- */
const IMP='(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+[.,]\\d{1,2}|\\d+)\\s*€?$';
const RT=new RegExp('^totale\\b.*?[\\s.…·_-]*€?\\s*'+IMP,'i'),RV=new RegExp('^(\\d{1,2})\\s+(.+?)[\\s.…·_-]*€?\\s*'+IMP,'i');
const qualeMese=w=>{w=w.toLowerCase().replace(/\.$/,'');return M.findIndex(x=>x===w||w.length===3&&x.startsWith(w))};
function leggi(t,annoBase){
  let anno=annoBase,conAnno=false,capo=-1,corr=0,righe=0,tutto=0;const voci=[],no=[],tot=[],visti={};
  for(const r of t.split('\n')){let l=r.replace(/[\u200b\ufeff]/g,'').trim(),m;if(!l)continue;
    if(m=l.match(/^(?:spese\s+)?(20\d\d)$/i)){anno=+m[1];conAnno=true;continue}
    if(m=l.match(/^([a-z]+)(?:\s+(20\d\d))?$/i)){const i=qualeMese(m[1]);if(i>=0){capo=i;corr=righe=0;if(m[2]){anno=+m[2];conAnno=true}continue}}
    if(m=l.match(RT)){tot.push([cents(m[1]),righe?corr:tutto]);corr=righe=0;continue}
    let y=anno;if(m=l.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\s+(.*)$/)){if(M[m[2]-1]){l=`${m[1]} ${M[m[2]-1]} ${m[4]}`;if(m[3])y=m[3].length===2?2000+ +m[3]:+m[3]}}
    m=l.match(RV);let n,mi=-1;
    if(m){const w=m[2].match(/^(\S+)\s+(.+)$/);mi=w?qualeMese(w[1]):-1;if(mi>=0)n=w[2];else{mi=capo;n=m[2]}if(qualeMese(m[2])>=0)mi=-1}
    const c=m?cents(m[3]):0,g=m?+m[1]:0;
    if(mi<0||!c||g<1||g>new Date(y,mi+1,0).getDate()){no.push(l);continue}
    n=titolo(n).slice(0,200);corr+=c;tutto+=c;righe++;const d=`${y}-${p2(mi+1)}-${p2(g)}`,ch=d+'|'+n.toLowerCase()+'|'+c;visti[ch]=(visti[ch]||0)+1;
    voci.push({d,n,k:categ(n),c,ch,nr:visti[ch]})}
  return{voci,no,tot,conAnno}}
const impronta=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(const ch of s){const c=ch.codePointAt(0);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return'n'+(b>>>0).toString(36)+'-'+(a>>>0).toString(36)};
function nuove(){const r=leggi($('nota').value,+$('anno').value||new Date().getFullYear()),gia={};for(const x of spese()){const c=x.d+'|'+x.n.toLowerCase()+'|'+x.c;gia[c]=(gia[c]||0)+1}
  r.nuove=r.voci.filter(x=>gia[x.ch]>0?(gia[x.ch]--,false):true);return r}

const conLimite=(u,o,ms)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),ms);return fetch(u,{...o,signal:c.signal}).finally(()=>clearTimeout(t))};

/* ---------- Cifratura ----------
   Dal codice del link si ricavano tre cose diverse: la stanza (unica a vedersi nel database), la chiave dei dati (AES-GCM) e quella dei nomi delle voci (HMAC).
   Il codice non arriva mai al database. Ogni voce: nome = impronta del percorso, valore = "1" + base64(iv + [percorso, dati] cifrati). */
const Cif={te:new TextEncoder(),
  hex:b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),
  async chiavi(c){const s=crypto.subtle,h=x=>s.digest('SHA-256',this.te.encode(`spese-${x}/${c}`));
    return{c,stanza:this.hex(await h('stanza')).slice(0,40),dati:await s.importKey('raw',await h('dati'),'AES-GCM',false,['encrypt','decrypt']),nomi:await s.importKey('raw',await h('nomi'),{name:'HMAC',hash:'SHA-256'},false,['sign'])}},
  async nome(k,p){return this.hex(await crypto.subtle.sign('HMAC',k.nomi,this.te.encode(p))).slice(0,40)},
  async chiudi(k,p,r){const n=await this.nome(k,p),iv=crypto.getRandomValues(new Uint8Array(12)),x=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:this.te.encode(n)},k.dati,this.te.encode(JSON.stringify([p,r]))));
    return[n,'1'+btoa(String.fromCharCode(...iv,...x))]},
  async apri(k,n,v){try{if(typeof v!=='string'||v[0]!=='1')return null;const b=Uint8Array.from(atob(v.slice(1)),c=>c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:this.te.encode(n)},k.dati,b.subarray(12))))}catch{return null}}};

/* ---------- Sincronizzazione (Firebase Realtime Database) ---------- */
const Sinc={col:null,es:null,pronto:false,stato:'',tentativo:0,battito:0,inVolo:false,k:null,vecchi:[],giro:0,coda:Promise.resolve(),
  init(){try{const c=JSON.parse(localStorage.getItem(KC));if(c&&this.url(c.u)&&/^[a-z0-9]{24,64}$/.test(c.c))this.col=c}catch{}
    addEventListener('online',()=>this.apri());addEventListener('offline',()=>{this.chiudi();this.di('In attesa di internet')});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.apri()});
    setInterval(()=>{if(this.col&&!document.hidden&&Date.now()-this.battito>75000)this.apri()},20000);this.apri()},
  url(s){try{const u=new URL(String(s).trim()),loc=u.hostname==='localhost'&&location.hostname==='localhost';return loc||u.protocol==='https:'&&/\.(firebasedatabase\.app|firebaseio\.com)$/.test(u.hostname)?u.origin:''}catch{return''}},
  base(){return`${this.col.u}/spese/${this.k.stanza}.json`},
  baseV(){return`${this.col.u}/spese/${this.col.c}.json`}, // posto delle versioni fino alla 1.1.1, in chiaro
  di(s){this.stato=s;mostraStato()},
  chiudi(){this.giro++;clearTimeout(this.tentativo);this.es?.close();this.es=null;this.pronto=false},
  async apri(){this.chiudi();if(rotto!==null)return;if(!this.col)return this.di('');if(!navigator.onLine)return this.di('In attesa di internet');
    this.battito=Date.now();this.di('Collegamento in corso');const g=this.giro,c=this.col;this.vecchi=[];this.coda=Promise.resolve();
    if(this.k?.c!==c.c){let k;try{k=await Cif.chiavi(c.c)}catch{if(g===this.giro)this.di('Cifratura non disponibile su questo browser');return}if(g!==this.giro)return;this.k=k}
    const es=this.es=new EventSource(this.base());
    const ric=e=>{if(es!==this.es)return;this.battito=Date.now();let o;try{o=JSON.parse(e.data)}catch{return}if(!o)return;
      this.coda=this.coda.then(async()=>{const arr=await this.decifra(o.path,o.data);if(es!==this.es)return;
        if(this.pronto||e.type!=='put'||o.path!=='/')this.unisci(arr,false);
        else{let v;try{v=await this.leggiV()}catch{return this.errore(es)}if(es!==this.es)return;this.travasa(arr,v);this.pronto=true}
        this.manda()}).catch(()=>this.errore(es))};
    es.addEventListener('put',ric);es.addEventListener('patch',ric);es.addEventListener('keep-alive',()=>this.battito=Date.now());
    for(const t of['cancel','auth_revoked'])es.addEventListener(t,()=>this.errore(es));es.onerror=()=>this.errore(es)},
  async errore(es){if(es!==this.es)return;this.chiudi();let m='In attesa di internet';
    try{const r=await conLimite(this.base()+'?shallow=true',{cache:'no-store'},15000);m=r.status===401||r.status===403?'Accesso negato: controlla le regole del database':r.status===404?'Database non trovato: controlla l\'indirizzo':'Collegamento in corso'}catch{}
    if(this.es||!this.col)return;this.di(m);clearTimeout(this.tentativo);this.tentativo=setTimeout(()=>this.apri(),8000)},
  // voci cifrate del database -> {percorso: dati}
  async decifra(path,dati){const s=path.split('/').filter(Boolean),v=s.length?s.length===1?[[s[0],dati]]:[]:Object.entries(ogg(dati)?dati:{}),arr={};
    for(const x of await Promise.all(v.map(([n,t])=>Cif.apri(this.k,n,t))))if(Array.isArray(x)&&typeof x[0]==='string')arr[x[0]]=x[1];return arr},
  // dati in chiaro lasciati dalle versioni vecchie: si leggono a ogni collegamento, si uniscono, si rimandano cifrati e solo dopo si tolgono (pulisci)
  async leggiV(){const r=await conLimite(this.baseV(),{cache:'no-store'},15000);if(!r.ok)throw 0;const d=await r.json(),v={};
    if(ogg(d))for(const a in d)if(ogg(d[a]))for(const b in d[a])v[a+'/'+b]=d[a][b];return v},
  travasa(arr,v){const t={...arr},via=[];for(const p in v){const r=valida(p,v[p]);if(!r)continue;via.push(p);const a=valida(p,arr[p]);
      t[p]=!a?r:r.u>a.u||r.u===a.u&&JSON.stringify(r)>JSON.stringify(a)?r:a}
    this.unisci(t,true);for(const p of via)if(JSON.stringify(S.r[p])!==JSON.stringify(valida(p,arr[p])))S.q[p]=1;
    if(!via.length||salva())this.vecchi=via},
  async pulisci(){const v=this.vecchi.splice(0,400),b={};for(const p of v)b[p]=null;try{const r=await conLimite(this.baseV()+'?print=silent',{method:'PATCH',body:JSON.stringify(b)},30000);if(!r.ok)this.vecchi=[]}catch{this.vecchi=[]}},
  unisci(arr,iniziale){ // tiene la modifica piu recente
    let cambi=0;for(const p in arr){const r=valida(p,arr[p]);if(!r)continue;const l=S.r[p];
      if(!l||r.u>l.u||r.u===l.u&&JSON.stringify(r)>JSON.stringify(l)){S.r[p]=r;delete S.q[p];delete S.z[p];cambi++}else if(l.u===r.u)delete S.q[p];else S.q[p]=1}
    if(iniziale)for(const p in S.r)if(!(p in arr))S.q[p]=1;
    salva();if(cambi)disegna()},
  async manda(){if(!this.col)return;if(!this.pronto||this.inVolo)return mostraStato();
    const ps=Object.keys(S.q).filter(p=>S.r[p]).slice(0,400);if(!ps.length){this.di('Sincronizzato');while(this.vecchi.length&&this.pronto&&!Object.keys(S.q).length)await this.pulisci();return}
    this.inVolo=true;this.di('Invio in corso');const b={},c=this.col,k=this.k;for(const p of ps)b[p]=S.r[p];let ok=false;
    try{const x=Object.fromEntries(await Promise.all(ps.map(p=>Cif.chiudi(k,p,b[p]))));if(c!==this.col){this.inVolo=false;return}
      const r=await conLimite(this.base()+'?print=silent',{method:'PATCH',body:JSON.stringify(x)},30000);ok=r.ok}catch{}
    this.inVolo=false;if(c!==this.col)return;
    if(!ok)return this.errore(this.es);
    for(const p of ps)if(S.r[p]?.u===b[p].u)delete S.q[p];salva();this.manda()},
  collega(u,c){this.chiudi();this.col={u,c};try{localStorage.setItem(KC,JSON.stringify(this.col))}catch{}for(const p in S.r)S.q[p]=1;salva();this.apri();disegna()},
  scollega(){this.chiudi();this.col=null;try{localStorage.removeItem(KC)}catch{}this.di('');disegna()},
  link(){return location.href.split('#')[0]+'#collega='+btoa(JSON.stringify({u:this.col.u,c:this.col.c})).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  leggiLink(t){const m=String(t).match(/#collega=([\w-]+)/);if(!m)return null;try{const o=JSON.parse(atob(m[1].replace(/-/g,'+').replace(/_/g,'/'))),u=this.url(o.u);return u&&/^[a-z0-9]{24,64}$/.test(o.c)?{u,c:o.c}:null}catch{return null}}};

/* ---------- Schermate ---------- */
let mese=oggi().slice(0,7),filtro='',vista='spese',per='mese',sel='',edit=null,tt;
const somma=a=>a.reduce((t,x)=>t+x.c,0),nomeMese=k=>cap(M[+k.slice(5,7)-1])+' '+k.slice(0,4);
const ord=a=>a.sort((x,y)=>x.d.localeCompare(y.d)||x.n.localeCompare(y.n)||x.id.localeCompare(y.id));
const del=k=>ord(spese().filter(x=>x.d.startsWith(k)));
const gruppi=(a,f)=>{const o=new Map;for(const x of a)o.set(f(x),(o.get(f(x))||0)+x.c);return[...o].sort((x,y)=>y[1]-x[1])};
const barre=(g,pc)=>{const mx=Math.max(1,...g.map(x=>x[1])),t=g.reduce((s,x)=>s+x[1],0)||1;return g.map(([n,c])=>`<div class="bar"><div><span>${esc(n)}</span><b>${eur(c)} €${pc?' · '+Math.round(c/t*100)+'%':''}</b></div><i style="width:${c/mx*100}%"></i></div>`).join('')||'<p class="note">Nessuna spesa.</p>'};
const giorno=d=>{const[a,b,c]=d.split('-').map(Number);return cap(new Date(a,b-1,c).toLocaleDateString('it-IT',{weekday:'long'}))+' '+c};
const TAB=[['spese','Spese'],['riep','Riepilogo'],['nota','Nota'],['esp','Esporta']];
const ultimoMese=()=>spese().reduce((m,x)=>x.d.slice(0,7)>m?x.d.slice(0,7):m,'');
function lista(){const q=$('cerca').value.trim().toLowerCase(),tutte=del(mese),a=tutte.filter(x=>(!filtro||x.k===filtro)&&(!q||x.n.toLowerCase().includes(q)));let g='';const u=ultimoMese();
  $('lista').innerHTML=((filtro||q)&&a.length?`<p class="ok">${a.length===1?'1 spesa':a.length+' spese'}: ${eur(somma(a))} €</p>`:'')+(a.map(x=>{const h=x.d!==g?`<p class="g">${giorno(x.d)}</p>`:'';g=x.d;return h+`<div class="sw" data-id="${esc(x.id)}"><button class="rm" tabindex="-1" aria-hidden="true">Elimina</button><button class="r" data-id="${esc(x.id)}"><span>${esc(x.n)}<small>${esc(x.k)}</small></span><b>${eur(x.c)}</b></button></div>`}).join('')||`<p class="ok">${tutte.length?'Nessuna spesa trovata.':'Nessuna spesa in questo mese.'}</p>`+(!tutte.length&&u&&u!==mese?`<button class="sec" data-vm="${u}">Vai a ${nomeMese(u)}</button>`:''))}
const esporta=()=>del(per==='mese'?mese:mese.slice(0,4));
const cx=document.createElement('canvas').getContext('2d');cx.font='600 17px -apple-system,system-ui,sans-serif';const lar=t=>cx.measureText(t).width;
function comeNota(a){ // mese al centro, puntini fino all'importo allineato a destra
  const W=lar('5 GENNAIO IPER')*2.92,riga=(t,c)=>t+'.'.repeat(Math.max(3,Math.round((W-lar(t)-lar(eur(c)))/lar('.'))))+eur(c);
  const r=['SPESE '+mese.slice(0,4)];for(const k of new Set(a.map(x=>x.d.slice(0,7)))){const v=a.filter(x=>x.d.startsWith(k)),m=M[+k.slice(5)-1].toUpperCase();
    r.push('','\u00a0'.repeat(Math.round((W-lar(m))/2/lar('\u00a0')))+m,'',...v.map(x=>riga(`${+x.d.slice(8)} ${m} ${x.n.toUpperCase()}`,x.c)),'',riga('TOTALE',somma(v)))}return r.join('\n')}
function notaV(){const vuota=!$('nota').value.trim(),r=nuove(),g=r.voci.length-r.nuove.length;$('annoR').hidden=vuota||r.conAnno;
  $('importa').hidden=!r.nuove.length;$('importa').textContent=r.nuove.length===1?'Aggiungi 1 spesa':`Aggiungi ${r.nuove.length} spese`;
  $('esito').innerHTML=vuota?'':r.tot.filter(t=>t[0]===t[1]).map(t=>`<p class="ok">Totale ${eur(t[0])} €: torna.</p>`).join('')+r.tot.filter(t=>t[0]!==t[1]).map(t=>`<p class="ko">Totale scritto ${eur(t[0])} €, somma delle righe ${eur(t[1])} €.</p>`).join('')+(r.no.length?`<div class="ko">Righe non capite, da aggiungere a mano:${r.no.map(x=>'<br>'+esc(x)).join('')}</div>`:'')+(g?`<p class="ok">${g===1?'1 spesa già presente: non viene ripetuta.':g+' spese già presenti: non vengono ripetute.'}</p>`:'')+r.nuove.map(x=>`<div class="r"><span>${esc(x.n)}<small>${+x.d.slice(8)} ${M[+x.d.slice(5,7)-1]} ${x.d.slice(0,4)}, ${esc(x.k)}</small></span><b>${eur(x.c)}</b></div>`).join('')}
function mostraStato(){const z=Object.keys(S.z).length;$('scarti').hidden=!z;$('scarti').textContent=z===1?'1 voce non leggibile: tenuta da parte, è nella copia di sicurezza.':z+' voci non leggibili: tenute da parte, sono nella copia di sicurezza.';const n=Object.keys(S.q).length,s=Sinc.col?Sinc.stato+(n&&!/^(Invio|Sincr)/.test(Sinc.stato)?` (${n} da inviare)`:''):'';$('stato').textContent=s;$('sstato').textContent=s||'Non attiva: i dati stanno solo su questo dispositivo.';$('sstato').className=/negato|non trovato/.test(s)?'ko':'ok'}
function scontrino(){const k=del(mese).length?mese:ultimoMese(),a=k?del(k):[];
  $('sr').innerHTML=a.length?`<p class="sm">${nomeMese(k)}</p>`+a.slice(-5).map(x=>`<p><span>${esc(x.n)}</span><b>${eur(x.c)}</b></p>`).join('')+`<p class="t"><span>Totale</span><b>${eur(somma(a))}</b></p>`:'<p class="sm">Ancora nessuna spesa</p>'}
function disegna(){const a=del(mese),t=somma(a),[i,d]=eur(t).split(',');
  $('mese').textContent=nomeMese(mese);$('tot').innerHTML=`${i}<small>,${d} €</small>`;$('sub').textContent=a.length===1?'1 spesa':a.length+' spese';$('testa').hidden=vista==='imp'||vista==='nota';
  $('nav').innerHTML=TAB.map(([k,n])=>`<button data-v="${k}" aria-current="${k===vista}">${n}</button>`).join('');
  for(const k of['spese','riep','nota','esp','imp'])$('v-'+k).hidden=k!==vista;
  const cs=gruppi(a,x=>x.k).map(x=>x[0]);if(!cs.includes(filtro))filtro='';
  $('filtri').innerHTML=cs.length>1?['',...cs].map(c=>`<button data-c="${esc(c)}" aria-pressed="${c===filtro}">${esc(c||'Tutte')}</button>`).join(''):'';lista();
  const y=mese.slice(0,4);
  if(vista==='riep'){$('bcat').innerHTML=barre(gruppi(a,x=>x.k),1);$('bneg').innerHTML=barre(gruppi(a,x=>x.n));const an=del(y);$('tanno').textContent=`${y}, mese per mese: ${eur(somma(an))} €`;
    $('bmesi').innerHTML=barre(gruppi(an,x=>x.d.slice(0,7)).sort((p,q)=>p[0].localeCompare(q[0])).map(([k,c])=>[cap(M[+k.slice(5)-1]),c]))}
  if(vista==='esp'){$('per').innerHTML=[['mese',nomeMese(mese)],['anno','Tutto il '+y]].map(([k,n])=>`<button data-p="${k}" aria-pressed="${k===per}">${n}</button>`).join('');const e=esporta();$('espinfo').textContent=`${e.length===1?'1 spesa':e.length+' spese'}, ${eur(somma(e))} €`;$('out').textContent=e.length?comeNota(e):'Nessuna spesa in questo periodo.';$('copia').disabled=$('csv').disabled=!e.length;$('cond').hidden=!navigator.share||!e.length}
  if(vista==='nota')notaV();
  if(vista==='imp'){$('nocol').hidden=!!Sinc.col;$('sicol').hidden=!Sinc.col;$('condl').hidden=!navigator.share}
  scontrino();mostraStato()}
function avviso(m,u){$('tmsg').textContent=m;$('undo').hidden=!u;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,7000)}
function home(si){$('home').hidden=!si;document.querySelectorAll('header,main,nav').forEach(x=>x.inert=si);if(si){$('toast').hidden=true;scontrino()}}
const vai=v=>{vista=v;home(false);disegna();scrollTo(0,0)};
const catV=()=>$('cats').innerHTML=categorie().map(c=>`<button type="button" data-c="${esc(c)}" aria-pressed="${c===sel}">${esc(c)}</button>`).join('');
function apri(x){edit=x||null;$('dt').textContent=x?'Correggi la spesa':'Nuova spesa';$('imp').value=x?eur(x.c):'';$('nome').value=x?x.n:'';$('ncat').value='';$('data').value=x?x.d:oggi();sel=x?x.k:'';$('del').hidden=!x;$('err').hidden=true;
  const f={};spese().forEach(v=>f[v.n]=(f[v.n]||0)+1);$('rapidi').innerHTML=Object.entries(f).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([n])=>`<button type="button" data-n="${esc(n)}">${esc(n)}</button>`).join('');catV();$('dlg').showModal();$('dlg').scrollTop=0;$('imp').focus()}
const sposta=n=>{const[a,m]=mese.split('-').map(Number),d=new Date(a,m-1+n,1);mese=d.getFullYear()+'-'+p2(d.getMonth()+1);disegna()};
async function copia(t,h,msg,el){try{if(!h)throw 0;await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([t],{type:'text/plain'}),'text/html':new Blob([h],{type:'text/html'})})]);avviso(msg)}
  catch{try{await navigator.clipboard.writeText(t);avviso(msg)}catch{if(el){getSelection().selectAllChildren(el);avviso('Testo selezionato: ora copialo')}else avviso('Copia non riuscita')}}}
async function dai(nome,testo,tipo){const f=new File([testo],nome,{type:tipo});
  if(navigator.canShare?.({files:[f]})&&/iPad|iPhone|Macintosh|Android/.test(navigator.userAgent)&&navigator.maxTouchPoints>0){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
const condividi=async o=>{try{await navigator.share(o)}catch(e){if(e.name!=='AbortError')avviso('Condivisione non riuscita')}};

/* Trascinare una riga di lato per eliminarla (come nel diario del cibo): una sola aperta alla volta */
function swipe(box,via){
  const W=104;let open=null,s=null,block=false,hit=null;
  const set=(r,x)=>{r.classList.toggle('on',x!==0);r.classList.toggle('dx',x>0);const a=Math.min(Math.abs(x),r.offsetWidth*.52),e=r.querySelector('.r');e.style.width=x?`calc(100% - ${a}px)`:'';e.style.marginLeft=x>0?a+'px':'';r.style.height=x?r.dataset.h+'px':'';
    const b=r.querySelector('.rm');b.textContent=Math.abs(x)>r.offsetWidth*.6?'Rilascia: elimina':'Elimina';b.tabIndex=x?0:-1;x?b.removeAttribute('aria-hidden'):b.setAttribute('aria-hidden','true')};
  const close=()=>{if(open){const r=open;open=null;r.dataset.x=0;const e=r.querySelector('.r');e.style.width='100%';e.style.marginLeft='';setTimeout(()=>{if(r!==open&&!r.classList.contains('drag'))set(r,0)},200)}};
  const togli=r=>{open=null;if(!r.isConnected||r.dataset.via)return;r.dataset.via=1;r.style.height=r.offsetHeight+'px';r.offsetHeight;r.style.height=0;r.style.opacity=0;setTimeout(()=>via(r.dataset.id),200)};
  box.addEventListener('pointerdown',e=>{block=false;hit=null;const r=e.target.closest('.sw');if(!r){close();return}if(open&&open!==r)close();if(e.button||r.dataset.via)return;if(e.target.closest('.rm')){hit={r,x:e.clientX,y:e.clientY};return}s={r,x:e.clientX,y:e.clientY,b:+r.dataset.x||0,go:false,id:e.pointerId}});
  box.addEventListener('pointermove',e=>{if(!s||e.pointerId!==s.id)return;if(!s.r.isConnected){s=null;return}const dx=e.clientX-s.x;
    if(!s.go){if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(e.clientY-s.y))return;s.go=true;if(!s.r.classList.contains('on'))s.r.dataset.h=s.r.offsetHeight;s.r.classList.add('drag');try{s.r.setPointerCapture(s.id)}catch{}}
    s.d=s.b+dx;set(s.r,s.d)});
  const end=e=>{if(!s||e.pointerId!==s.id)return;const{r,go,d=0,b}=s;s=null;if(!go||!r.isConnected)return;block=true;r.classList.remove('drag');
    if(e.type==='pointercancel'){r.dataset.x=0;open=r;close();return}
    if(Math.abs(d)>r.offsetWidth*.6){togli(r);return}
    if(Math.abs(d)>W*.45&&!(b&&Math.abs(d)<Math.abs(b)-15)){const x=Math.sign(d)*W;open=r;r.dataset.x=x;set(r,x)}else{open=r;close()}};
  box.addEventListener('pointerup',e=>{const h=hit;hit=null;if(h&&Math.hypot(e.clientX-h.x,e.clientY-h.y)<12){block=true;togli(h.r)}end(e)});box.addEventListener('pointercancel',end);
  box.addEventListener('click',e=>{const r=e.target.closest('.sw');if(block){block=false;e.stopPropagation();e.preventDefault();return}
    if(!r)return;if(e.target.closest('.rm')){togli(r);e.stopPropagation()}else if(+r.dataset.x){close();e.stopPropagation()}},true)}
const elimina=id=>{const x=S.r['v/'+id];if(x&&!x.x)cambia('Eliminata: '+x.n+', '+eur(x.c)+' €',{['v/'+id]:{x:1}})};

const cl=(id,f)=>$(id).onclick=e=>{const b=e.target.closest('button');if(b)f(b)};
$('home').onclick=()=>vai('spese');$('casa').onclick=()=>home(true);$('imposta').onclick=()=>vai('imp');
$('prev').onclick=()=>sposta(-1);$('next').onclick=()=>sposta(1);$('add').onclick=()=>apri();$('cerca').oninput=lista;$('nota').oninput=$('anno').oninput=notaV;
cl('nav',b=>vai(b.dataset.v));cl('filtri',b=>{filtro=b.dataset.c;disegna()});cl('per',b=>{per=b.dataset.p;disegna()});
cl('lista',b=>{if(b.dataset.vm){mese=b.dataset.vm;disegna()}else{const x=spese().find(v=>v.id===b.dataset.id);if(x)apri(x)}});
swipe($('lista'),elimina);
cl('rapidi',b=>{$('nome').value=b.dataset.n;sel=categ(b.dataset.n);catV()});cl('cats',b=>{sel=b.dataset.c;$('ncat').value='';catV()});
$('nome').oninput=()=>{const n=$('nome').value.trim();sel=n?categ(titolo(n)):'';catV()};
$('chiudi').onclick=()=>$('dlg').close();$('undo').onclick=annulla;
// Dopo uno swipe veloce il primo click puo perdersi: Annulla risponde al rilascio del dito
$('undo').onpointerup=e=>{if(!e.button&&$('undo').contains(document.elementFromPoint(e.clientX,e.clientY)))annulla()};
$('del').onclick=()=>{const x=edit;$('dlg').close();elimina(x.id)};
$('f').onsubmit=e=>{e.preventDefault();const c=cents($('imp').value),n=titolo($('nome').value).slice(0,200),d=$('data').value,nc=$('ncat').value.trim().slice(0,80);
  const er=!c?"Scrivi l'importo, per esempio 34,50":!n?'Scrivi dove o cosa':!/^\d{4}-\d\d-\d\d$/.test(d)?'Scegli il giorno':'';$('err').hidden=!er;$('err').textContent=er;if(er){$('err').scrollIntoView({block:'nearest'});return}
  const k=nc?(categorie().find(z=>z.toLowerCase()===nc.toLowerCase())||cap(nc)):sel||categ(n),m={};
  if(!categorie().includes(k))m['c/'+esa(k)]={n:k};if(k!==categ(n))m['i/'+esa(n)]={k};m['v/'+(edit?edit.id:casuale(16))]={d,n,k,c};
  const m0=mese;mese=d.slice(0,7);filtro='';$('cerca').value='';vista='spese';if(!cambia(edit?'Spesa corretta':'Spesa aggiunta',m)){mese=m0;disegna();$('err').textContent='Memoria piena: spesa non salvata.';$('err').hidden=false;$('err').scrollIntoView({block:'nearest'});return}$('dlg').close()};
$('importa').onclick=()=>{const r=nuove().nuove;if(!r.length)return;const m={};for(const x of r){let nr=x.nr,id;do id=impronta(x.ch+'|'+nr++);while(m['v/'+id]||S.r['v/'+id]&&!S.r['v/'+id].x);m['v/'+id]={d:x.d,n:x.n,k:x.k,c:x.c}}
  const m0=mese;mese=r[r.length-1].d.slice(0,7);filtro='';$('cerca').value='';vista='spese';if(!cambia(r.length===1?'1 spesa aggiunta':r.length+' spese aggiunte',m)){mese=m0;vista='nota';disegna();return}$('nota').value='';scrollTo(0,0)};
$('copia').onclick=()=>{const t=$('out').textContent;copia(t,t.split('\n').map(l=>`<div><b>${esc(l)||'<br>'}</b></div>`).join(''),'Nota copiata',$('out'))};
$('cond').onclick=()=>condividi({text:$('out').textContent});
$('csv').onclick=()=>{const q=s=>'"'+(/^[=+\-@]/.test(s)?"'":'')+s.replace(/"/g,'""')+'"';
  dai(`spese-${per==='mese'?mese:mese.slice(0,4)}.csv`,'\ufeffData;Voce;Categoria;Importo\r\n'+esporta().map(x=>[x.d.split('-').reverse().join('/'),q(x.n),q(x.k),eur(x.c).replace(/\./g,'')].join(';')).join('\r\n')+'\r\n','text/csv')};
const errC=s=>{$('cerr').hidden=!s;$('cerr').textContent=s};
$('attiva').onclick=()=>{const u=Sinc.url($('dburl').value);if(!u)return errC("Indirizzo non valido. Deve iniziare con https:// e finire con firebasedatabase.app");errC('');$('dburl').value='';Sinc.collega(u,casuale(32))};
$('unisci').onclick=()=>{const o=Sinc.leggiLink($('linkin').value);if(!o)return errC('Link non valido: incollalo intero.');errC('');if(!okLink())return;$('linkin').value='';Sinc.collega(o.u,o.c)};
$('copial').onclick=()=>copia(Sinc.link(),'','Link copiato');$('condl').onclick=()=>condividi({text:Sinc.link()});
$('stacca').onclick=()=>{if(confirm('Scollegare questo dispositivo? Le spese restano qui, ma non si aggiornano più con gli altri.'))Sinc.scollega()};
$('bkp').onclick=()=>dai(`copia-spese-${oggi()}.json`,JSON.stringify({app:'spese-di-casa',versione:VERSIONE,r:S.r,...(Object.keys(S.z).length&&{z:S.z})}),'application/json');
$('rip').onclick=()=>$('file').click();
$('file').onchange=async()=>{const f=$('file').files[0];$('file').value='';if(!f)return;const r0=rotto,dice=s=>{if(r0===null)avviso(s);else{$('rerr').textContent=s;$('rerr').hidden=false}};let o;try{o=JSON.parse(await f.text());if(o.app!=='spese-di-casa'||!ogg(o.r))throw 0}catch{return dice('File non valido')}
  if(r0!==null){rotto=null;S=vuoto()}
  const m={};for(const p in o.r){const r=valida(p,o.r[p]);if(r&&!r.x&&(!S.r[p]||S.r[p].x)){delete r.u;m[p]=r}}
  const tot=Object.keys(m).length,n=Object.keys(m).filter(p=>p[0]==='v').length;let ok=false;if(tot)ok=cambia(n===1?'1 spesa recuperata':n+' spese recuperate',m);
  if(r0!==null){if(ok)return risolto();rotto=r0;S=vuoto();disegna();return dice(tot?'Memoria piena: dati non recuperati':'Nel file non c\'è niente da recuperare')}
  if(!tot)avviso('Niente da recuperare: c\'è già tutto')};
$('agg').onclick=async()=>{if(!navigator.onLine)return avviso('Serve internet per aggiornare');try{const r=await navigator.serviceWorker?.getRegistration();await r?.update()}catch{}location.reload()};
function okLink(){const n=spese().length;return confirm('Collegare questo dispositivo al gruppo del link?\n\n'+(Sinc.col?'Il collegamento di adesso finisce.\n\n':'')+(n?(n===1?'La spesa che è qui viene copiata':`Le ${n} spese che sono qui vengono copiate`)+' nel database del link. ':'')+'Chi ha quel link vede e modifica le spese.')}
// Il link contiene il codice: letto una volta, si toglie dall'indirizzo
function daLink(){if(rotto!==null||!location.hash.startsWith('#collega='))return;const o=Sinc.leggiLink(location.hash);history.replaceState(null,'',location.pathname+location.search);
  if(!o)return avviso('Link non valido');if(Sinc.col&&Sinc.col.c===o.c&&Sinc.col.u===o.u)return;if(okLink()){Sinc.collega(o.u,o.c);avviso('Dispositivo collegato')}}

/* ---------- Dati non leggibili ---------- */
function mostraRotto(){const d=$('rot');if(rotto===null){if(d.open)d.close();return}$('rnuovo').textContent=Sinc.col?'Riprendi dal database condiviso':'Ricomincia da zero';$('rerr').hidden=true;if(!d.open)d.showModal()}
const risolto=()=>{mostraRotto();disegna();Sinc.apri();daLink()};
$('rot').oncancel=e=>e.preventDefault();$('rot').onclose=()=>{if(rotto!==null)mostraRotto()};
$('rscar').onclick=()=>dai(`dati-rovinati-spese-${oggi()}.txt`,rotto,'text/plain');$('rcop').onclick=()=>$('file').click();
$('rnuovo').onclick=()=>{if(!confirm('I dati rovinati vengono tolti da questo dispositivo. Hai già salvato il file rovinato?'))return;const r=rotto;rotto=null;S=vuoto();if(!salva()){rotto=r;return}risolto()};
addEventListener('hashchange',daLink);
addEventListener('storage',e=>{if(e.key===K){carica();disegna();mostraRotto();if(rotto===null&&!Sinc.es)Sinc.apri()}});
let giornoAperto=oggi();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&oggi()!==giornoAperto){if(mese===giornoAperto.slice(0,7))mese=oggi().slice(0,7);giornoAperto=oggi();disegna()}});

carica();$('ver').textContent='Versione '+VERSIONE;$('anno').value=new Date().getFullYear();disegna();home(true);Sinc.init();disegna();mostraRotto();daLink();
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
