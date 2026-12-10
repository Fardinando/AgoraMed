'use strict';
const {json,envFaltando,sessaoPerfil,podeAcessarCurso}=require('../api');
const curriculo=require('../cad-curriculo.json');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 if(req.method!=='GET')return json(res,405,{ok:false});
 if(envFaltando().length)return json(res,503,{ok:false});
 const perfil=await sessaoPerfil(req);
 if(!perfil)return json(res,401,{ok:false,erro:'Entre na sua conta.'});
 if(!await podeAcessarCurso(perfil,curriculo.courseId))return json(res,403,{ok:false,erro:'Este curso pago não está liberado para sua conta.'});
 return json(res,200,{ok:true,curriculo});
};
