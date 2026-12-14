// Scans src for t('key','English text') and writes supabase/texts.sql so EVERY UI text can be edited from the admin panel.
const fs=require('fs'),path=require('path')
const files=[];(function w(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?w(p):/\.jsx?$/.test(f)&&files.push(p)}})('src')
const re=/\bt\(\s*'([\w.\-]+)'\s*,\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g
const out={}
for(const f of files){const s=fs.readFileSync(f,'utf8');let m;while((m=re.exec(s))){let v=m[2];v=v.slice(1,-1).replace(/\\'/g,"'").replace(/\\"/g,'"').replace(/\\n/g,'\n');if(!(m[1] in out))out[m[1]]=v}}
const q=s=>"'"+s.replace(/'/g,"''")+"'"
const keys=Object.keys(out).sort()
let sql='-- Every UI text of the website (key -> English text). Run after seed.sql. Admin can change any value; the site falls back to the built-in English if a key is missing.\ninsert into site_texts(key,value) values\n'+keys.map(k=>`(${q(k)},${q(out[k])})`).join(',\n')+'\non conflict (key) do nothing;\n'
fs.writeFileSync('supabase/texts.sql',sql);console.log(keys.length,'texts')
