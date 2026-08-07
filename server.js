const http=require("http"),fs=require("fs"),path=require("path");
const PORT=3000, DB=path.join(__dirname,"orders.json");
const TOKEN=process.env.BOT_TOKEN||"", CHAT=process.env.CHAT_ID||"", PASS=process.env.ADMIN_PASSWORD||"1234";
if(!fs.existsSync(DB))fs.writeFileSync(DB,"[]");
const read=()=>JSON.parse(fs.readFileSync(DB,"utf8"));
const save=x=>fs.writeFileSync(DB,JSON.stringify(x,null,2));
async function tg(text){if(!TOKEN||!CHAT)return {ok:false,error:"Telegram sozlanmagan"};const r=await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:CHAT,text})});return await r.json()}
function json(res,code,x){res.writeHead(code,{"content-type":"application/json"});res.end(JSON.stringify(x))}
function body(req){return new Promise(ok=>{let s="";req.on("data",d=>s+=d);req.on("end",()=>ok(JSON.parse(s||"{}")))})}
http.createServer(async(req,res)=>{
 try{
  if(req.method==="GET"&&req.url==="/api/orders")return json(res,200,read());
  if(req.method==="POST"&&req.url==="/api/login"){let b=await body(req);return json(res,200,{ok:b.password===PASS})}
  if(req.method==="POST"&&req.url==="/api/orders"){
   let b=await body(req);if(!b.name?.trim()||!b.phone?.trim()||!b.items?.length)return json(res,400,{ok:false,error:"Ism, telefon va mahsulot kerak"});
   let a=read(),id=(a[0]?.id||0)+1,o={id,name:b.name.trim(),phone:b.phone.trim(),address:b.address?.trim()||"",payment:b.payment||"Naqd",items:b.items,total:Number(b.total)||0,status:"Yangi",created_at:new Date().toLocaleString("uz-UZ")};
   a.unshift(o);save(a);let lines=o.items.map(x=>`🥟 ${x.name} × ${x.qty} = ${(x.qty*x.price).toLocaleString()} so'm`).join("\n");
   let t=await tg(`🔔 YANGI ZAKAZ #${id}\n\n👤 ${o.name}\n📞 ${o.phone}\n📍 ${o.address||"—"}\n💳 ${o.payment}\n\n${lines}\n\n💰 Jami: ${o.total.toLocaleString()} so'm`);
   return json(res,200,{ok:true,id,telegram:t.ok});
  }
  let m=req.url.match(/^\/api\/orders\/(\d+)$/);
  if(req.method==="PATCH"&&m){let b=await body(req),a=read(),o=a.find(x=>x.id==m[1]);if(!o)return json(res,404,{ok:false});o.status=b.status;save(a);return json(res,200,{ok:true})}
  if(req.method==="GET"){let f=req.url==="/"?"index.html":req.url.slice(1),p=path.join(__dirname,"public",f);if(fs.existsSync(p)&&fs.statSync(p).isFile()){res.writeHead(200,{"content-type":"text/html; charset=utf-8"});return res.end(fs.readFileSync(p))}}
  json(res,404,{ok:false});
 }catch(e){console.error(e);json(res,500,{ok:false,error:e.message})}
}).listen(PORT,"0.0.0.0",()=>console.log(`KISHMISH SOMSA: http://127.0.0.1:${PORT}`));