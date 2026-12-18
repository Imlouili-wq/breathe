import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { timingSafeEqual } from "node:crypto";
Deno.serve(async req => {
  const supplied=req.headers.get('x-breathe-cron-secret')||'';
  if(req.method!=='POST'||!/^[a-f0-9]{64}$/.test(supplied))return new Response('Unauthorized',{status:401});
  const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
  try {
    const {data:k,error}=await db.rpc('breathe_get_push_keys');if(error)throw error;
    const enc=new TextEncoder(), expected=enc.encode(k?.breathe_push_cron_secret||'');
    if(expected.length!==64||!timingSafeEqual(expected,enc.encode(supplied)))return new Response('Unauthorized',{status:401});
    webpush.setVapidDetails('https://imlouili-wq.github.io/breathe/',k.breathe_vapid_public,k.breathe_vapid_private);
    const {data:jobs,error:jobError}=await db.rpc('breathe_claim_due');if(jobError)throw jobError;
    const messages=['Как насчёт нескольких минут только для себя?','Среди всех дел вспомни о себе.','Маленькая пауза — тоже забота.','Можно просто немного подышать.','Твоё время. Без спешки.'];
    let sent=0,failed=0;
    for(const j of jobs||[]){
      try {
        const u=new URL(j.endpoint);if(u.protocol!=='https:'||u.port||u.username||u.password||!(u.hostname==='web.push.apple.com'||u.hostname.endsWith('.push.apple.com')||u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com'))throw new Error('Unsupported endpoint');
        await webpush.sendNotification({endpoint:j.endpoint,keys:{p256dh:j.p256dh,auth:j.auth_key}},JSON.stringify({body:messages[Math.floor(Math.random()*messages.length)],tag:j.delivery_id}),{TTL:300,timeout:5000});sent++;
      }catch(e){failed++;if([404,410].includes(e?.statusCode))await db.from('push_subscriptions').update({enabled:false}).eq('id',j.subscription_id)}
    }
    return Response.json({sent,failed});
  }catch{return Response.json({error:'Push processing failed'},{status:500})}
});
