(async()=>{
'use strict';
const $=s=>document.querySelector(s),esc=UI.escapar;
await Store.iniciar();const u=Store.proteger();if(!u)return;
const cid='1a40ab96-940a-540c-bf89-b3b31a1b3a9d',curso=Store.acharCurso(cid);
const pending=(title,text,extra='')=>`<section class="pending-panel"><h2>${esc(title)}</h2><p>${esc(text)}</p>${extra}</section>`;
const lessonURL=a=>'aula.html?'+new URLSearchParams({c:cid,m:curso.modulos.find(m=>m.aulas.some(x=>x.id===a.id)).id,a:a.id});
try{const r=await fetch('/api/cad-estrutura',{credentials:'same-origin',cache:'no-store'}),resp=await r.json();if(!r.ok||!resp.ok||!curso){$('#recurso-titulo').textContent='Acesso restrito';$('#recurso-intro').textContent='Este curso pago não está liberado para sua conta.';return;}
const d=resp.curriculo,all=d.modules.flatMap(m=>m.lessons),q=new URLSearchParams(location.search);TemaCurso.aplicar(curso);
  const kind=q.get('tipo')||'quiz';const names={quest:'AgoraQuest',revisa:'AgoraRevisa',quiz:'AgoraQuiz',farm:'AgoraFarm',prescreva:'AgoraPrescreva',atenda:'AgoraAtenda'};const title=names[kind]||'Atividades do curso';$('#recurso-titulo').textContent=title;$('#nome-recurso').textContent=title;document.title=title+' · Cetoacidose · AgoraMed';
  const target=$('#recurso-conteudo');let html='';
  if(kind==='quest'){
   const a=all.find(a=>a.id===q.get('aula'))||all[0];$('#recurso-intro').textContent=a.title;
   html=pending('Cinco questões planejadas para esta aula','O planejamento dos enunciados, das quatro alternativas, do gabarito e do feedback será acrescentado posteriormente.',`<div class="pending-options">${[1,2,3,4,5].map(n=>`<button disabled>Questão ${n}</button>`).join('')}</div><span class="pending-badge">0 questões publicadas · ${a.code}</span><br><a class="btn secundario" href="${lessonURL(a)}">← Voltar à aula</a>`);
  }else if(kind==='quiz'){
   $('#recurso-intro').textContent='Questões integrativas do curso, nos modos Estudo e Simulado.';
   html='<div class="pending-options"><button data-mode="estudo" aria-pressed="true">Estudo</button><button data-mode="simulado" aria-pressed="false">Simulado</button></div>'+pending('Banco de questões em preparação','As questões e seus feedbacks serão publicados após planejamento e validação científica. A quantidade final ainda será definida.','<div id="modo-desc">No modo Estudo, o feedback será apresentado após cada resposta.</div><div class="pending-options" id="quiz-quantidades" hidden><button disabled>5 questões</button><button disabled>10 questões</button><button disabled>15 questões</button><button disabled>20 questões</button></div><span class="pending-badge">0 questões publicadas</span><br><button disabled>Iniciar atividade</button>');
  }else if(kind==='revisa'){
   $('#recurso-intro').textContent='Seu caderno de erros e revisão individual deste curso.';html=pending('Seu caderno começa com suas respostas','Após resolver questões publicadas, os erros e os temas a revisar aparecerão aqui. Não há tentativas ou resultados nesta prévia.');
  }else if(kind==='farm'){
   $('#recurso-intro').textContent='Fichas farmacológicas e soluções do curso. Conteúdo científico pendente.';const cats=['Cristaloides','Soluções hipotônicas','Soluções glicosadas','Reposição de potássio','Insulinoterapia intravenosa','Insulinoterapia subcutânea rápida','Insulinoterapia basal','Correção excepcional da acidemia','Reposição de fosfato','Complicações neurológicas'];html='<div class="pending-grid">'+cats.map(c=>pending(c,'Ficha em preparação. Apresentações, doses, diluições, cuidados e referências ainda dependem de validação.')).join('')+'</div>';
  }else if(kind==='prescreva'){
   $('#recurso-intro').textContent='Da decisão à escrita da prescrição. Oficinas e regras de avaliação em preparação.';html='<div class="office-columns">'+pending('Caso clínico','O enunciado, os exames e a tarefa da oficina serão definidos posteriormente.')+pending('Sua prescrição','Os campos serão adaptados ao medicamento e ao contexto validado.','<label>Medicamento<input disabled placeholder="Conteúdo em preparação"></label><label>Prescrição livre<textarea disabled placeholder="A oficina será disponibilizada após validação."></textarea></label><button disabled>Enviar prescrição</button>')+pending('Revisão e feedback','A avaliação, a prescrição de referência e a fundamentação científica serão apresentadas após o envio de uma atividade publicada.')+'</div>';
  }else if(kind==='atenda'){
   const c=d.cases.find(c=>c.code===q.get('caso'));
   if(c){$('#recurso-titulo').textContent=c.title;$('#recurso-intro').textContent=c.code+' · Simulação em preparação';html='<div class="pending-grid">'+pending('Paciente','História, exame físico, sinais vitais e exames ainda serão produzidos.')+pending('Atendimento','Intervenções, prescrições, evolução e feedback dependem de planejamento e validação.')+'</div><p class="progresso-dica"><a href="cad-atividades.html?tipo=atenda">← Voltar aos casos</a></p>'}
   else{$('#recurso-intro').textContent='Dez perfis educacionais planejados. Um paciente por atendimento.';html='<div class="pending-grid">'+d.cases.map(c=>`<a class="pending-panel case-link" href="cad-atividades.html?tipo=atenda&caso=${c.code}"><p class="curso-eyebrow">${c.code}</p><h2>${esc(c.title)}</h2><p>${esc(c.challenge)}</p><span class="pending-badge">Caso em preparação</span></a>`).join('')+'</div>'}
  }
  target.innerHTML=html;document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{const sim=b.dataset.mode==='simulado';document.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('#modo-desc').textContent=sim?'No modo Simulado, o feedback será apresentado ao final da resolução.':'No modo Estudo, o feedback será apresentado após cada resposta.';$('#quiz-quantidades').hidden=!sim;});
}catch{$('#recurso-intro').textContent='Não foi possível carregar este recurso. Atualize a página ou retorne ao curso.';}
})();
