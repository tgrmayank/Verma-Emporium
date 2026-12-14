// One-time extractor: pulls CSS, images and static data out of the original single-file HTML.
const fs=require('fs'),path=require('path');
const SRC=process.argv[2];const html=fs.readFileSync(SRC,'utf8');
const out=(p,d)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,d)};
// ---- images
const imgs=[...html.matchAll(/data:image\/([a-z+]+);base64,([A-Za-z0-9+\/=]+)/g)];
out('public/favicon.png',Buffer.from(imgs[0][2],'base64'));
out('public/logo.png',Buffer.from(imgs[1][2],'base64'));
out('public/hero.webp',Buffer.from(imgs[3][2],'base64'));
// ---- css (verbatim)
let css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
out('src/styles/main.css',css);
// ---- script
const js=html.match(/<script>([\s\S]*)<\/script>/)[1];
function grab(name,kw='const'){
  const re=new RegExp('(^|\\n)'+kw+' '+name+'=');const m=re.exec(js);if(!m)throw new Error('missing '+name);
  let i=m.index+m[0].length,start=i,d=0,q=null;
  for(;i<js.length;i++){const c=js[i];
    if(q){if(c==='\\'){i++;continue}if(c===q)q=null;continue}
    if(c==='"'||c==="'"||c==='`'){q=c;continue}
    if('([{'.includes(c))d++;else if(')]}'.includes(c))d--;
    else if(c===';'&&d===0)break;
    else if(c==='\n'&&d===0&&js[i-1]===','){}
  }
  return js.slice(start,i);
}
const ev=(code,ctx={})=>new Function(...Object.keys(ctx),'return ('+code+')')(...Object.values(ctx));
const D={};
for(const n of ['IC','PH','SI','MI','SH2','CKIC','EMI','STX','STATES','PIN2','PIN3','SI2','SRCM','MK','INDIA','WHY','CATS','P','LAB','CT','PR','NAV','MCAT','POL','CKT','COUPONS','PAYM','SOC_UNUSED'].filter(x=>x!=='SOC_UNUSED')){
  try{D[n]=ev(grab(n))}catch(e){console.error('skip',n,e.message)}
}
// chained declarations (const A={...},B=...)
{const a=grab('PIN2');const parts=a.split(/,PIN3=/);D.PIN2=ev(parts[0]);D.PIN3=parts[1]?ev(parts[1]):{160:'Chandigarh',194:'Ladakh',403:'Goa',737:'Sikkim',744:'Andaman and Nicobar Islands'};}
D.PR={suits:"₹500 – ₹2,500",readymade:"₹500 – ₹2,500",winter:"₹500 – ₹2,500",sarees:"₹800 – ₹2,000",kids:"₹600 – ₹2,500",jewellery:"₹40 – ₹600",essentials:"Ask for price"};
// follow-up assignments
D.IC=Object.assign(D.IC,{x:'<path d="M6 6l12 12M18 6L6 18"/>',sort:'<path d="M3 6h12M3 12h8M3 18h4"/><path d="M18 5v14M15 16l3 3 3-3"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'});
D.MI.user=ev(js.match(/MI\.user=('[\s\S]*?');\n/)[1]);
const pc=js.match(/POL\.cookies=(\[[\s\S]*?\]\]);\nPOL\.delivery/);D.POL.cookies=ev(pc[1]);
D.PXI_EXTRA={plus:'<path d="M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z"/>',minus:'<path d="M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128Z"/>','arrow-left':'<path d="M224,128a8,8,0,0,1-8,8H59.31l58.35,58.34a8,8,0,0,1-11.32,11.32l-72-72a8,8,0,0,1,0-11.32l72-72a8,8,0,0,1,11.32,11.32L59.31,120H216A8,8,0,0,1,224,128Z"/>'};
fs.writeFileSync('tools/extracted.json',JSON.stringify(D));
out('src/data/indiaMap.json',JSON.stringify(D.INDIA));
console.log(Object.keys(D).map(k=>k+':'+(Array.isArray(D[k])?D[k].length:Object.keys(D[k]).length)).join(' '));
