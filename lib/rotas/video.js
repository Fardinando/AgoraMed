/* O cliente informa a aula/curso, nunca o UID a ser assinado. */
'use strict';
const {json,sessaoPerfil,postgrest,podeAcessarCurso,env}=require('../api');
const {UUID}=require('../curso-edicao');
const {UID,assinarVideo}=require('../cloudflare-stream');
const CURSO_HIPERCAL = 'fa3c5d8d-94c4-4321-be7a-1cc45741a983';
const AGORAPOCKET_POR_AULA = new Map([
 ['29d0208a-eea7-4024-879f-85f572812c56','AGORAPOCKET_HIPERCAL_AULA01_STREAM_UID'],
 ['c73d08a6-4711-41d5-82c1-b8fa68aaa75d','AGORAPOCKET_HIPERCAL_AULA02_STREAM_UID'],
 ['c9c19bb3-eb5a-45ec-a4a9-ef456066dd99','AGORAPOCKET_HIPERCAL_AULA03_STREAM_UID'],
 ['6456d65e-8879-4b0d-9032-499f4a97678f','AGORAPOCKET_HIPERCAL_AULA04_STREAM_UID']
]);
const AULA_06_AGORAPOCKET = 'quando o rim não consegue eliminar potássio';
const AULA_07_AGORAPOCKET = 'medicamentos e fontes de potássio que passam despercebidos';
const AULA_AGORAPOCKET = 'redistribuição e liberação celular de potássio';
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 if(req.method!=='GET')return json(res,405,{ok:false,erro:'Método não permitido.'});
 const perfil=await sessaoPerfil(req);if(!perfil)return json(res,401,{ok:false,erro:'Entre na plataforma para assistir.'});
 const aula=req.query?.aula,curso=req.query?.curso;
 const resumo=req.query?.resumo==='1';
 if(resumo&&!aula)return json(res,400,{ok:false,erro:'Aula inválida.'});
 if((!UUID.test(aula||'')&&!UUID.test(curso||''))||(aula&&curso))return json(res,400,{ok:false,erro:'Vídeo inválido.'});
 try{
  const r=aula?await postgrest(`/aulas?id=eq.${aula}&select=stream_uid,thumbnail_url,${resumo?'titulo,':''}modulos(curso_id)`,{servico:true}):await postgrest(`/cursos?id=eq.${curso}&select=id,abertura`,{servico:true});
  if(!r.ok)return json(res,503,{ok:false,erro:'Não foi possível carregar o vídeo. Tente novamente.'});
  const dado=r.dados?.[0];if(!dado)return json(res,404,{ok:false,erro:'Vídeo indisponível.'});
  const cursoId=aula?dado.modulos?.curso_id:dado.id;
  if(!await podeAcessarCurso(perfil,cursoId))return json(res,403,{ok:false,erro:'Você não tem acesso a este curso.'});
  if(resumo){
   const titulo=dado.titulo?.trim().toLocaleLowerCase('pt-BR');
   const variavel=AGORAPOCKET_POR_AULA.get(aula)
    || (titulo===AULA_AGORAPOCKET?'AGORAPOCKET_HIPERCAL_AULA05_STREAM_UID':undefined)
    || (titulo===AULA_06_AGORAPOCKET?'AGORAPOCKET_HIPERCAL_AULA06_STREAM_UID':undefined)
    || (titulo===AULA_07_AGORAPOCKET?'AGORAPOCKET_HIPERCAL_AULA07_STREAM_UID':undefined);
   if(cursoId!==CURSO_HIPERCAL||!variavel)
    return json(res,404,{ok:false,erro:'Resumo indisponível.'});
   const uid=process.env[variavel];
   if(req.query?.meta==='1')return json(res,200,{ok:true,disponivel:UID.test(uid||'')});
   if(!UID.test(uid||''))return json(res,404,{ok:false,erro:'Resumo indisponível.'});
   return json(res,200,{ok:true,...assinarVideo(uid)});
  }
  const uid=aula?dado.stream_uid:dado.abertura?.stream_uid;
  if(!uid)return json(res,404,{ok:false,erro:'Vídeo indisponível.'});
  const thumbnail=dado.thumbnail_url;
  const base=`${env?.SUPABASE_URL}/storage/v1/object/public/capas/aulas/${aula}/`;
  const poster=aula&&thumbnail?.startsWith(base)&&/^[a-f0-9-]{36}\/[a-f0-9]{64}\.jpg$/.test(thumbnail.slice(base.length))?thumbnail:'';
  return json(res,200,{ok:true,...assinarVideo(uid),poster});
 }catch{return json(res,503,{ok:false,erro:'O vídeo está temporariamente indisponível. Tente novamente em instantes.'});}
};
