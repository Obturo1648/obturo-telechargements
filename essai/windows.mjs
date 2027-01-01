// Pilote la vraie application installée : recherche de mise à jour, installation, réouverture, données gardées.
import {chromium} from 'playwright-core'; import {spawn,execSync} from 'child_process'; import fs from 'fs';
fs.mkdirSync('captures',{recursive:true}); const W=ms=>new Promise(r=>setTimeout(r,ms));
const exe=execSync('powershell -c "(Get-ChildItem $env:LOCALAPPDATA,$env:ProgramFiles -Recurse -Depth 3 -Filter obturo.exe -ErrorAction SilentlyContinue | Select-Object -First 1).FullName"').toString().trim(); console.log('exe',exe);
process.env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port=9222';
const vivants=()=>{try{return execSync('tasklist /FI "IMAGENAME eq obturo.exe" /FO CSV /NH').toString().trim()}catch{return''}};
const shot=n=>{try{execSync(`powershell -c "Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$b.Size); $i.Save('captures/${n}.png')"`)}catch(e){console.log('capture',e.message.slice(0,200))}};
const relie=async(s=60)=>{for(let i=0;i<s;i++){try{const b=await chromium.connectOverCDP('http://127.0.0.1:9222');const p=b.contexts()[0].pages()[0];if(p)return[b,p]}catch{}await W(1000)}throw Error('logiciel injoignable')};
const I=(p,c,a)=>p.evaluate(([c,a])=>window.__TAURI__.core.invoke(c,a),[c,a]);
try{
 spawn(exe,[],{detached:true,stdio:'ignore'}).unref(); let [b,p]=await relie(); await W(8000); shot('1-avant');
 console.log('version',await I(p,'app_version'),'origine',await p.evaluate(()=>location.origin)); await p.evaluate(()=>localStorage.setItem('essai.garde','oui-180'));
 const v=await I(p,'check_update'); console.log('mise à jour proposée :',v); await W(3000);
 const t=Date.now(); I(p,'install_update',{version:v}).then(()=>console.log('rendu'),e=>console.log('fin de l’appel',String(e).slice(0,160)));
 let ok=0; for(let i=0;i<150;i++){await W(2000);try{const [c,q]=await relie(1);const n=await I(q,'app_version');if(n!=='1.8.0'){console.log('redémarrée seule en',n,'après',Math.round((Date.now()-t)/1000),'s');b=c;p=q;ok=1;break}}catch{} if(i%15===14)console.log('attente',vivants())}
 if(!ok){console.log('pas de redémarrage pilotable ; processus :',vivants());shot('2-sans-redemarrage');execSync('taskkill /IM obturo.exe /F || exit 0',{shell:'cmd.exe'});await W(2000);spawn(exe,[],{detached:true,stdio:'ignore'}).unref();[b,p]=await relie();}
 await W(8000); shot('2-apres'); console.log('version après',await I(p,'app_version'),'| réglage gardé',await p.evaluate(()=>localStorage.getItem('essai.garde')),'| autre mise à jour',await I(p,'check_update'));
 const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&er.push(m.text())); await p.reload(); await W(8000); await p.screenshot({path:'captures/3-page.png'}); console.log('erreurs au chargement',JSON.stringify(er)); console.log('moteur RAW',JSON.stringify(await I(p,'ia_status').catch(e=>String(e).slice(0,120))));
 console.log('fenêtres ouvertes',await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(d=>d.id+' : '+d.innerText.replace(/\s+/g,' ').slice(0,200))));
}catch(e){console.log('ÉCHEC',e.stack);shot('echec');console.log(vivants());process.exitCode=1}
execSync('taskkill /IM obturo.exe /F || exit 0',{shell:'cmd.exe'}); process.exit();
