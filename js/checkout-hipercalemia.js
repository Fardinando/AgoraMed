'use strict';
(async()=>{
 const estado=document.querySelector('#checkout-estado'),acoes=document.querySelector('#checkout-acoes'),botao=document.querySelector('#checkout-iniciar'),interesse=document.querySelector('#checkout-interesse');
 if(new URLSearchParams(location.search).get('passo')==='3'){document.querySelectorAll('.checkout-passos li').forEach((etapa,i)=>{etapa.classList.toggle('concluido',i<2);etapa.classList.toggle('atual',i===2);});}
 try{
  const r=await fetch('/api/pagamento/oferta',{credentials:'same-origin',cache:'no-store'}),d=await r.json();if(!r.ok||!d.ok)throw Error();
  document.querySelector('#checkout-preco').textContent=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(d.precoCentavos/100);
  document.querySelector('#checkout-prazo').textContent=`Compra única · ${d.acessoMeses} meses de acesso`;
  const real=d.vendasAtivas===true;
  if(real&&d.acessoLiberado){document.querySelector('#checkout-meu-curso').hidden=false;estado.textContent='Você já tem acesso a este curso. Pode continuar seus estudos sem fazer outro pagamento.';return;}
  if(real||d.testeHabilitado){acoes.hidden=false;document.querySelector('#checkout-nota-teste').hidden=real;botao.textContent=real?'Continuar para o Mercado Pago →':'Abrir checkout de teste →';estado.textContent=real?'Você irá ao Mercado Pago para pagar. Depois, crie sua conta AgoraMed com o e-mail informado nesta página para ativar o curso.':'Prévia de matrícula: o checkout está disponível apenas para simulações autorizadas.';}
  else{estado.textContent='As matrículas ainda não estão abertas. Você pode solicitar um aviso para acompanhar o lançamento.';interesse.hidden=false;}
  document.querySelector('#checkout-identidade').hidden=!real;
  const campoCupom=document.querySelector('#checkout-cupom');if(campoCupom)campoCupom.disabled=!real;
  let executando=false;
  botao.onclick=async()=>{
   if(executando)return;
   const campo=document.querySelector('#checkout-email'),confirmacao=document.querySelector('#checkout-email-confirmacao');
   const email=campo.value.trim().toLowerCase();
   if(real&&(!campo.reportValidity()||!confirmacao.reportValidity()))return;
   if(real&&email!==confirmacao.value.trim().toLowerCase()){estado.textContent='Os e-mails informados não coincidem.';return;}
   executando=true;
   botao.disabled=true;estado.textContent=real?'Preparando seu pedido…':'Preparando seu pedido fictício…';
   try{
    const cupom=real?(campoCupom?.value||'').trim():'';const chaveOperacao=cupom?'agoramed-operacao-cupom:'+cupom:'agoramed-operacao-compra';let operacaoId=sessionStorage.getItem(chaveOperacao);if(!/^[a-f0-9-]{36}$/i.test(operacaoId||'')){operacaoId=crypto.randomUUID();sessionStorage.setItem(chaveOperacao,operacaoId);}
    const r=await fetch(real?'/api/pagamento/checkout':'/api/pagamento/teste',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({operacaoId,...(real?{email}:{}),...(cupom?{cupom}:{})})}),p=await r.json();
    if(r.status===401){acoes.hidden=true;document.querySelector('#checkout-login-acoes').hidden=false;}
    if(p.novoPedido)sessionStorage.removeItem(chaveOperacao);if(!r.ok||!p.ok)throw Error(p.erro||'Não foi possível preparar o pedido.');
    if(p.acessoLiberado){location.assign('/api/curso?id=fa3c5d8d-94c4-4321-be7a-1cc45741a983');return;}
    const url=new URL(p.url);if(url.protocol!=='https:'||url.hostname!=='www.mercadopago.com.br'||url.pathname!=='/checkout/v1/redirect'||url.username||url.password)throw Error('O endereço de pagamento não pôde ser validado.');
    sessionStorage.setItem(real?'agoramed-pedido-real':'agoramed-pedido-teste',p.id);location.assign(url.href);
   }catch(e){estado.textContent=e.message;botao.disabled=false;executando=false;}
  };
 }catch{estado.textContent='Não foi possível consultar a oferta. Atualize a página ou entre em contato com a AgoraMed.';interesse.hidden=false;}
})();
