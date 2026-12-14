// Builds src/data/*.json (offline defaults) and supabase/seed.sql (same values for the database)
const fs=require('fs');const D=require('./extracted.json');
const WAP="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z";
// ---------- icons: key -> {mode, vb, body}
const icons={};
const add=(prefix,obj,mode,vb,sw)=>{for(const[k,v]of Object.entries(obj))icons[prefix+k]={mode,vb,sw,body:v}};
add('ic.',D.IC,'stroke','0 0 24 24',1.5);
add('ph.',Object.assign({},D.PH,D.SI,D.MI,D.PXI_EXTRA),'fill','0 0 256 256');
add('ck.',D.CKIC,'stroke','0 0 24 24',1.7);
add('sh.',D.SH2,'fill','0 0 256 256');
icons['wa']={mode:'fill',vb:'0 0 24 24',body:`<path d="${WAP}"/>`};
icons['ic.burger']={mode:'stroke',vb:'0 0 24 24',sw:1.5,body:'<path d="M3 6h18M3 12h18M3 18h18"/>'};
icons['ph.share']={mode:'fill',vb:'0 0 256 256',body:'<path d="M176,156a43.78,43.78,0,0,0-29.09,11L106.1,140.8a44.07,44.07,0,0,0,0-25.6L146.91,89a43.83,43.83,0,1,0-13-20.17L93.09,95a44,44,0,1,0,0,65.94L133.9,187.2A44,44,0,1,0,176,156Zm0-120a20,20,0,1,1-20,20A20,20,0,0,1,176,36ZM64,148a20,20,0,1,1,20-20A20,20,0,0,1,64,148Zm112,72a20,20,0,1,1,20-20A20,20,0,0,1,176,220Z"/>'};
icons['star']={mode:'fill',vb:'0 0 24 24',body:'<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/>'};
for(const[k,v]of Object.entries(D.EMI))icons['emi.'+k]={mode:'empty',vb:'0 0 160 160',body:v};
// ---------- content
const C={};
C['brand']={name:'Verma Emporium',sub:'Kashipur',logo:'/logo.png',favicon:'/favicon.png',tagline:'Complete Fashion for Her and Little Ones.'};
C['seo']={title:'Verma Emporium – Kashipur',suffix:' | Verma Emporium',description:"Ladies' suits, sarees, kids' wear and artificial jewellery. Kashipur, Uttarakhand. Free delivery across India. WhatsApp 9762310106."};
C['contact']={phone:'9762310106',wa:'919762310106',email:'kamlesh@vermasemporium.com',address:'Old Avas Vikas Colony, Near Thukral Confectionery, Kashipur – 244713',address_footer:'Old Avas Vikas Colony, Near Thukral Confectionery, Kashipur, Uttarakhand – 244713',hours:'10:30 AM – 8:00 PM',map_url:'https://www.google.com/maps/search/?api=1&query=Verma+Emporium+Old+Avas+Vikas+Colony+Kashipur+244713'};
C['social']={instagram:'verma_emporium.ksp',facebook_name:'Verma Emporium',facebook_url:''};
C['announce']=[['truck','Free delivery across India'],['card','Prepaid orders'],['chat','WhatsApp 9762310106'],['clock','Open 10:30 AM – 8:00 PM']].map(([i,t])=>({icon:'ic.'+i,text:t}));
C['nav']=D.NAV.map(([h,l,i])=>({to:h.replace('#',''),label:l,icon:'ic.'+i}));
C['home.hero']={image:'/hero.webp',alt:'Verma Emporium – Complete Fashion for Her and Little Ones',link:'/shop'};
C['home.banner']={image:'',caption:'Premium collection',title:'Banarasi silk sarees',button:'View sarees',link:'/shop/sarees'};
C['home.why']=D.WHY.map(([i,t])=>({icon:'ph.'+i,text:t}));
C['home.all_collection']={title:'All Collections',sub:'Everything from Verma Emporium in one place.'};
C['home.map']={title:'Our collection comes from these markets'};
C['about']={kicker:'About us',title:'Verma Emporium',lead:"A fashion store in Kashipur for ladies' wear, kids' wear and artificial jewellery, with the latest designs at fair prices.",cards:[['eye','Our vision','A trusted fashion name in Kashipur and beyond.'],['target','Our mission','Latest trends, quality and fair prices for everyone.'],['bag','Our range',"Ladies' wear · Kids' wear · Jewellery"],['globe','Our sourcing','Surat, Mumbai, Kolkata, Jaipur, Delhi, Banaras, Ludhiana']].map(([i,t,p])=>({icon:'ic.'+i,title:t,text:p})),who_title:'Who we serve',who:["Young women","Ethnic wear lovers","Mothers & kids","Families","Jewellery lovers","Budget shoppers"],who_icon:'ic.users'};
C['contact.page']={kicker:'Get in touch',title:'Visit or message us',form_title:'Send an enquiry',looking_for:["Ladies' suits","Readymade / kurtis / cord sets","Sarees","Kids' wear","Artificial jewellery","Other"],payment_text:'Prepaid only · No COD · Secure Razorpay payments',delivery_text:'Free across India'};
C['product.accordions']=[{icon:'ic.truck',title:'Delivery',body:'Free delivery across India. Delivered within 7 to 30 days, depending on your location and courier.'},{icon:'ic.card',title:'Payment',body:'Prepaid orders only. Cash on Delivery is not available.'},{icon:'ic.rotate',title:'Returns',body:'Confirm design, colour and size before paying. Report any issue within 24 hours of delivery with a full unboxing video. It is compulsory for any return, exchange or refund, which is completed within 7 to 30 days. Not available on artificial jewellery. See the <a href="/returns"><u>Returns &amp; Exchange policy</u></a>.'},{icon:'ic.store',title:'Visit the store',body:'Old Avas Vikas Colony, Near Thukral Confectionery, Kashipur – 244713. 10:30 AM – 8:00 PM.'}];
C['returns.window_hours']=24;
C['footer.icons']={suits:'ic.tag',sarees:'ic.star',kids:'ic.heart',jewellery:'ic.gem',default:'ic.tag'};
C['cookie.en']=D.CKT.en;C['cookie.hi']=D.CKT.hi;
C['pin.prefix2']=D.PIN2;C['pin.prefix3']=D.PIN3;
// ---------- categories
const order=['suits','readymade','sarees','winter','kids','jewellery','essentials'];
const footerLabel={suits:"Ladies' Suits",sarees:'Sarees',kids:"Kids' Wear",jewellery:'Jewellery'};
const ages=["0-1 Y","2-3 Y","4-5 Y","6-7 Y","8-9 Y","10-11 Y","12-13 Y","14-15 Y"],sz=["S","M","L","XL","XXL"];
const cats=order.map((slug,i)=>{const m=D.MCAT.find(x=>x[0]===slug),tile=D.CATS.find(x=>x[0]===slug);return{slug,name:D.CT[slug][0],description:D.CT[slug][1],tagline:tile?tile[2]:null,price_label:D.PR[slug],filter_label:D.LAB[slug],footer_label:footerLabel[slug]||null,image_url:null,menu_icon:'ph.'+m[2],size_label:slug==='kids'?'Age':slug==='readymade'?'Size':null,sizes:slug==='kids'?ages:slug==='readymade'?sz:[],show_in_home:!!tile,show_in_footer:!!footerLabel[slug],show_in_menu:true,return_allowed:slug!=='jewellery',sort_order:i+1}});
// ---------- pages
const PI={shipping:'truck',payment:'card',returns:'rotate',privacy:'lock',terms:'file',cookies:'cookie'};
const pages=Object.entries(D.POL).map(([slug,[title,b]],i)=>{const sections=[];for(let k=0;k<b.length;k+=2)sections.push({h:b[k],p:b[k+1]});return{slug,title,icon:'ic.'+PI[slug],sections,sort_order:i+1,show_in_footer:true,footer_label:{shipping:'Shipping & Delivery',payment:'Payment Policy',returns:'Returns & Exchange',privacy:'Privacy Policy',terms:'Terms & Conditions',cookies:'Cookie Policy'}[slug]}});
const coupons=D.COUPONS.map(c=>({code:c.c,title:c.t,description:c.d,kind:/₹/.test(c.t)?'flat':'pct',value:parseInt(c.t.replace(/\D/g,'')),min_pieces:c.min||0,first_order_only:!!c.first,active:false}));
const pay=D.PAYM.map((p,i)=>({id:p.id,title:p.t,description:p.d,icon:'ck.'+p.ic,tag:p.tag||null,hint:p.h,active:true,sort_order:i+1}));
const markets=D.MK.map(([name,x,y,dx,dy,anchor],i)=>({name,x,y,dx,dy,anchor,sort_order:i+1,items:D.SRCM[name].map(([ic,label],j)=>({label,icon_body:D.SI2[ic],sort_order:j+1}))}));
const states=D.STATES.map((name,i)=>({name,landmark:D.STX[name][0],icon_body:D.STX[name][1],sort_order:i+1}));
fs.writeFileSync('src/data/defaults.json',JSON.stringify({content:C,categories:cats,pages,coupons,paymentMethods:pay,markets,states}));
fs.writeFileSync('src/data/icons.json',JSON.stringify(icons));
// ---------- seed.sql
const q=s=>"'"+String(s).replace(/'/g,"''")+"'",j=o=>"$j$"+JSON.stringify(o)+"$j$::jsonb",arr=a=>a&&a.length?"array["+a.map(q).join(',')+"]::text[]":"'{}'::text[]",n=v=>v==null?'null':q(v);
let sql='-- Seed: original website content (run AFTER schema.sql). Safe to re-run.\n\n';
sql+='insert into site_content(key,value) values\n'+Object.entries(C).map(([k,v])=>`(${q(k)},${j(v)})`).join(',\n')+'\non conflict (key) do nothing;\n\n';
sql+='insert into site_icons(key,mode,view_box,stroke_width,body) values\n'+Object.entries(icons).map(([k,v])=>`(${q(k)},${q(v.mode)},${q(v.vb)},${v.sw||'null'},${q(v.body)})`).join(',\n')+'\non conflict (key) do nothing;\n\n';
sql+='insert into categories(slug,name,description,tagline,price_label,filter_label,footer_label,image_url,menu_icon,size_label,sizes,show_in_home,show_in_footer,show_in_menu,return_allowed,sort_order) values\n'+cats.map(c=>`(${q(c.slug)},${q(c.name)},${q(c.description)},${n(c.tagline)},${q(c.price_label)},${q(c.filter_label)},${n(c.footer_label)},null,${q(c.menu_icon)},${n(c.size_label)},${arr(c.sizes)},${c.show_in_home},${c.show_in_footer},${c.show_in_menu},${c.return_allowed},${c.sort_order})`).join(',\n')+'\non conflict (slug) do nothing;\n\n';
sql+='insert into pages(slug,title,icon,sections,sort_order,show_in_footer,footer_label) values\n'+pages.map(p=>`(${q(p.slug)},${q(p.title)},${q(p.icon)},${j(p.sections)},${p.sort_order},${p.show_in_footer},${q(p.footer_label)})`).join(',\n')+'\non conflict (slug) do nothing;\n\n';
sql+='-- Coupons are inserted INACTIVE. Turn on only the ones you really want.\ninsert into coupons(code,title,description,kind,value,min_pieces,first_order_only,active) values\n'+coupons.map(c=>`(${q(c.code)},${q(c.title)},${q(c.description)},${q(c.kind)},${c.value},${c.min_pieces},${c.first_order_only},false)`).join(',\n')+'\non conflict (code) do nothing;\n\n';
sql+='insert into payment_methods(id,title,description,icon,tag,hint,active,sort_order) values\n'+pay.map(p=>`(${q(p.id)},${q(p.title)},${q(p.description)},${q(p.icon)},${n(p.tag)},${q(p.hint)},true,${p.sort_order})`).join(',\n')+'\non conflict (id) do nothing;\n\n';
sql+='insert into states(name,landmark,icon_body,sort_order) values\n'+states.map(s=>`(${q(s.name)},${q(s.landmark)},${q(s.icon_body)},${s.sort_order})`).join(',\n')+'\non conflict (name) do nothing;\n\n';
sql+='insert into markets(name,x,y,dx,dy,anchor,sort_order) values\n'+markets.map(m=>`(${q(m.name)},${m.x},${m.y},${m.dx},${m.dy},${q(m.anchor)},${m.sort_order})`).join(',\n')+'\non conflict (name) do nothing;\n\n';
sql+='insert into market_items(market_id,label,icon_body,sort_order)\nselect m.id,v.label,v.body,v.so from (values\n'+markets.flatMap(m=>m.items.map(it=>`(${q(m.name)},${q(it.label)},${q(it.icon_body)},${it.sort_order})`)).join(',\n')+'\n) as v(mname,label,body,so) join markets m on m.name=v.mname\nwhere not exists (select 1 from market_items);\n';
fs.writeFileSync('supabase/seed.sql',sql);
console.log('seed bytes',sql.length,'icons',Object.keys(icons).length);
