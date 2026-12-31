import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendPasswordResetEmail,GoogleAuthProvider,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import {getFirestore,doc,onSnapshot,setDoc} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

// Firebase web config (safe to be public)
const config={apiKey:'AIzaSyCs6VLEjREOv3WG2bsGFurJg6Z4K0EIV0o',authDomain:'voxora-ab149.firebaseapp.com',projectId:'voxora-ab149',appId:'1:373604380579:web:3d5c7f09477e8fdc907416'};

const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);
const KEYS=['name','light','accent','scripts','projects','fish','fid'];
const pack=()=>JSON.stringify(Object.fromEntries(KEYS.map(k=>[k,S[k]??null])));
let user=null,stop=null,last=null,status='';
const redraw=()=>{if(!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))render()};
const apply=d=>{for(const k of KEYS)if(d[k]!=null)S[k]=d[k];save();redraw()};
const union=(a=[],b=[],key=x=>x)=>[...new Map([...b,...a].map(x=>[key(x),x])).values()];
async function push(){const data=pack();try{status='Saving…';await setDoc(doc(db,'users',user.uid),{data,updated:Date.now()});last=data;localStorage.voxsync=data;status='Saved to cloud'}catch(e){status='Not saved: '+e.code}redraw()}

onAuthStateChanged(auth,u=>{stop?.();stop=null;user=u;last=null;status=u?'Connecting…':'';redraw();if(!u)return;
 let first=true;
 stop=onSnapshot(doc(db,'users',u.uid),snap=>{if(snap.metadata.hasPendingWrites||snap.metadata.fromCache)return;
  const cloud=snap.exists()?JSON.parse(snap.data().data):null;
  if(first){first=false;
   if(S.owner&&S.owner!==u.uid){Object.assign(S,{scripts:[],projects:[],fish:[],fid:''})}
   const unsynced=S.owner===u.uid&&pack()!==localStorage.voxsync;
   if(cloud&&S.owner!==u.uid){const local={scripts:S.scripts,projects:S.projects,fish:S.fish};apply(cloud);
    S.scripts=union(S.scripts,local.scripts);S.projects=union(S.projects,local.projects,p=>p[0]).slice(0,20);S.fish=union(S.fish,local.fish,v=>v.id)}
   else if(cloud&&!unsynced)apply(cloud);
   S.owner=u.uid;save();if(!cloud||pack()!==JSON.stringify(cloud))push();else{last=pack();localStorage.voxsync=last;status='Saved to cloud';redraw()}
  }else if(cloud){apply(cloud);last=pack();localStorage.voxsync=last}
 },e=>{status='Sync failed: '+e.code;redraw()})});
setInterval(()=>{if(user&&last!==null&&pack()!==last)push()},3000);

const panel=()=>`<section class="glass card"><b>Cloud saving</b>${user?`<p>${esc(user.email)}</p><p>${esc(status)}</p><div class="row"><button data-c="out">Sign out</button></div>`:
`<p>Sign in to keep scripts, history and voices across devices.</p><input type="text" id="em" inputmode="email" autocomplete="email" placeholder="Email"><input type="password" id="pw" autocomplete="current-password" placeholder="Password (6+ characters)" style="width:100%;margin-top:10px;padding:12px;border-radius:16px;background:var(--g);border:1px solid var(--e)"><div class="row"><button class="pri" data-c="in">Sign in</button><button data-c="up">Create account</button><button data-c="google">Google</button><button data-c="reset">Forgot password</button></div>`}</section>`;
const base=V[4];V[4]=()=>base()+panel();
document.addEventListener('click',async e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(!c)return;const em=$('#em')?.value.trim(),pw=$('#pw')?.value;
 try{if(c=='in')await signInWithEmailAndPassword(auth,em,pw);
  if(c=='up')await createUserWithEmailAndPassword(auth,em,pw);
  if(c=='google')await signInWithPopup(auth,new GoogleAuthProvider());
  if(c=='reset'){await sendPasswordResetEmail(auth,em);toast('Check your email')}
  if(c=='out'){if(pack()!==last)await push();if(pack()!==last)return toast('Not saved yet, so you are still signed in');await signOut(auth);Object.assign(S,{scripts:[],projects:[],fish:[],fid:'',owner:''});save();render()}
 }catch(x){toast(x.code||x.message)}});
redraw();
