const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');
const id='fa3c5d8d-94c4-4321-be7a-1cc45741a983';
function oferta({preview=false,papel='aluno',participante=false,falha=false}={}){
 const module={exports:{}};let selecionado='';const api={json:(r,status,dados)=>Object.assign(r,{status,dados}),podeAcessarCurso:async()=>false,postgrest:async(url)=>{selecionado=url;return {ok:!falha,dados:[{id,titulo:'Hipercalemia',config_pagamento:{provedor:'mercado_pago',preco_centavos:9700,acesso_meses:12,vendas_ativas:true},modulos:[{aulas:[{id:'privado'}]}]}]};},sessaoPerfil:async()=>({papel})};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../lib/rotas/pagamento/oferta.js'),'utf8'),{module,Number,require:n=>n==='../../api'?api:n==='../../mercado-pago-producao'?{vendasAtivas:()=>false}:{homologacaoAtiva:()=>preview,acessosTeste:async()=>({participante})}});
 return {async chamar(query={},method='GET'){const r={setHeader(){}};await module.exports({method,query},r);return r;},select:()=>selecionado};
}
test('oferta pública não publica dados restritos nem ativa venda por configuração isolada',async()=>{const h=oferta(),r=await h.chamar();assert.equal(r.status,200);assert.equal(r.dados.precoCentavos,9700);assert.equal(r.dados.vendasAtivas,false);assert.equal(r.dados.testeHabilitado,false);assert.doesNotMatch(JSON.stringify(r.dados),/privado|youtube|stream_uid|materiais|alunos/);assert.doesNotMatch(h.select(),/select=\*/);});
test('checkout simulado só é anunciado na branch autorizada e para professor ou fixture',async()=>{for(const [opts,esperado] of [[{},false],[{papel:'admin'},false],[{preview:true},false],[{preview:true,papel:'admin'},true],[{preview:true,participante:true},true]])assert.equal((await oferta(opts).chamar()).dados.testeHabilitado,esperado);});
test('oferta rejeita outro curso, escrita e falha do banco',async()=>{assert.equal((await oferta().chamar({curso:'outro'})).status,404);assert.equal((await oferta().chamar({},'POST')).status,405);assert.equal((await oferta({falha:true}).chamar()).status,503);});
test('programa mantém nove módulos e 34 aulas, CTAs usam a mesma etapa sem cartão próprio',()=>{const html=fs.readFileSync(path.join(__dirname,'../hipercalemia.html'),'utf8');const modulos=[...html.matchAll(/<details class="cl-modulo"(?: open)?>([\s\S]*?)<\/details>/g)];assert.equal(modulos.length,9);const aulas=modulos.flatMap(([,modulo])=>modulo.match(/<li>/g)||[]);assert.equal(aulas.length,34);assert.ok((html.match(/href="matricula-hipercalemia.html"/g)||[]).length>=4);assert.doesNotMatch(html,/href="#matricula"[^>]*>Conhecer a oferta/);const checkout=fs.readFileSync(path.join(__dirname,'../matricula-hipercalemia.html'),'utf8');assert.doesNotMatch(checkout,/<input[^>]*(?:card|cartao|cvv)/i);});
test('checkout mostra campo de cupom exclusivo e aguarda a ação antes de abrir o Mercado Pago',()=>{const checkout=fs.readFileSync(path.join(__dirname,'../matricula-hipercalemia.html'),'utf8'),js=fs.readFileSync(path.join(__dirname,'../js/checkout-hipercalemia.js'),'utf8');assert.match(checkout,/<input id="checkout-cupom"[^>]*disabled/);assert.match(checkout,/Se recebeu um cupom exclusivo/);assert.doesNotMatch(js,/if\(real\)botao\.onclick\(\)/);});
test('retorno confere o pedido no servidor e não usa status enviado pelo checkout',()=>{const js=fs.readFileSync(path.join(__dirname,'../js/pagamento-retorno.js'),'utf8');assert.match(js,/api\/pagamento\/teste\?id=/);assert.doesNotMatch(js,/\.get\(['"](?:status|collection_status|payment_status)['"]\)/);assert.match(js,/d\.estado==='aprovado'&&\(teste\?d\.acessoSimulado:d\.acessoLiberado\)/);});
test('criação de order usa os retornos oficiais e não aceita destino externo',async()=>{
 const module={exports:{}};let corpo;const env={MERCADO_PAGO_ACCESS_TOKEN_TEST:'ficticio',VERCEL_BRANCH_URL:'homologacao.example'};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../lib/mercado-pago.js'),'utf8'),{module,URL,Buffer,AbortSignal,process:{env},require:n=>require(n),fetch:async(url,op)=>{corpo=JSON.parse(op.body);return {ok:true,json:async()=>({id:'ORDTST1',external_reference:'pedido',currency:'BRL',user_id:'3829170862',integration_data:{application_id:'6132625255477789'},total_amount:'97.00',status:'created',checkout_url:'https://www.mercadopago.com.br/checkout/v1/redirect?order_id=ORDTST1'})};}});
 const mp=module.exports,retorno='https://homologacao.example/pagamento.html?pedido=pedido';await mp.criar({id:'pedido',preco_centavos:9700},'Hipercalemia',{retorno});assert.equal(corpo.total_amount,'97.00');assert.equal(corpo.config.online.success_url,retorno);assert.equal(corpo.config.online.failure_url,retorno);assert.equal(corpo.config.online.pending_url,retorno);assert.equal(corpo.config.online.auto_return,'approved');await assert.rejects(mp.criar({id:'pedido',preco_centavos:9700},'Hipercalemia',{retorno:'https://malicioso.invalid/pagamento.html'}));
});
test('service worker busca versão atual da oferta e nunca intercepta API de pagamento',async()=>{
 const listeners={},puts=[],esperas=[];let resposta;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'),{self:{addEventListener:(nome,fn)=>listeners[nome]=fn},location:{origin:'https://agoramed.example'},URL,Response,caches:{match:async()=>({cached:true}),open:async()=>({put:(req,res)=>puts.push(res)})},fetch:async()=>({ok:true,rede:true,clone:()=>({copia:true})})});
 const evento=pathname=>({request:{method:'GET',url:'https://agoramed.example'+pathname},respondWith:p=>resposta=p,waitUntil:p=>esperas.push(p)});
 listeners.fetch(evento('/api/pagamento/oferta'));assert.equal(resposta,undefined);listeners.fetch(evento('/hipercalemia.html'));assert.equal((await resposta).rede,true);await Promise.all(esperas);assert.equal(puts.length,1);
});

test('matrícula solicita e-mail uma vez com aviso de digitação',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../matricula-hipercalemia.html'),'utf8'),js=fs.readFileSync(path.join(__dirname,'../js/checkout-hipercalemia.js'),'utf8');
 assert.equal((html.match(/type="email"/g)||[]).length,1);assert.match(html,/Atenção:<\/strong> digite seu e-mail corretamente/);assert.doesNotMatch(js,/checkout-email-confirmacao/);
});
test('order de produção encaminha e-mail registrado sem alterar preço ou parcelas',async()=>{
 const module={exports:{}};let corpo;
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../lib/mercado-pago-producao.js'),'utf8'),{module,AbortSignal,encodeURIComponent,Date,process:{env:{VERCEL_ENV:'production',MERCADO_PAGO_ACCESS_TOKEN:'fake',MERCADO_PAGO_WEBHOOK_SECRET:'fake'}},require:n=>require('../lib/mercado-pago'),fetch:async(url,op)=>{
 if(url.endsWith('/users/me'))return {ok:true,json:async()=>({id:'1234'})};
 corpo=JSON.parse(op.body);return {ok:true,json:async()=>({id:'ORD123',external_reference:'pedido',currency:'BRL',user_id:'1234',integration_data:{application_id:'3416187309401938'},total_amount:'197.00',status:'created',checkout_url:'https://www.mercadopago.com.br/checkout/v1/redirect?order_id=ORD123'})};
 }});
 await module.exports.criar({id:'pedido',preco_centavos:19700,email_matricula:'aluno@example.com'},'Hipercalemia');
 assert.equal(corpo.payer.email,'aluno@example.com');assert.equal(corpo.total_amount,'197.00');assert.equal(corpo.config.payment_method.max_installments,12);
});
