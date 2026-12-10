/* Não usa os bancos de questões, prescrições ou casos de outros cursos. */
(async () => {
  'use strict';
  const $ = id => document.getElementById(id);
  try {
    await Store.iniciar({ atualizar: true });
    if (!Store.proteger()) return;
    const curso = Store.acharCurso(GasometriaCurso.id);
    if (!curso) {
      $('gas-estado').textContent = 'Este curso não está disponível para sua conta. Acesse Meus cursos para consultar seus acessos.';
      return;
    }
    const tipo = new URLSearchParams(location.search).get('tipo') || 'quiz';
    const atividade = GasometriaCurso.atividades.find(a => a[0] === tipo);
    if (!atividade) { $('gas-estado').textContent = 'Atividade não encontrada. Volte ao curso para escolher uma atividade.'; return; }
    TemaCurso.aplicar(curso);
    GasometriaCurso.aplicar(curso);
    const titulo = atividade[1];
    document.title = titulo + ' · Gasometria · AgoraMed';
    $('gas-nome').textContent = $('gas-titulo').textContent = titulo;
    for (const id of ['gas-curso-link', 'gas-voltar']) $(id).href = 'curso.html?id=' + encodeURIComponent(curso.id);
    const textos = {
      quiz: ['Questões integrativas para consolidar o raciocínio em gasometria.', 'Banco de questões em preparação', 'Os enunciados, as alternativas e os feedbacks deste curso serão acrescentados após planejamento e validação.'],
      farm: ['Farmacologia aplicada aos temas do curso de gasometria.', 'Fichas farmacológicas em preparação', 'Medicamentos, apresentações, doses, diluições e cuidados serão organizados em fichas próprias para este curso, após validação científica.'],
      prescreva: ['Da interpretação da gasometria à escrita da prescrição.', 'Oficina de prescrição em preparação', 'Os casos, os campos de prescrição e os critérios de feedback serão preparados especificamente para o curso de gasometria.'],
      atenda: ['Integre a interpretação dos exames às decisões e à reavaliação do paciente.', 'Simulação clínica em preparação', 'O caso clínico, os exames, as intervenções e a evolução do paciente serão planejados e validados antes da disponibilização do atendimento.']
    };
    const [intro, heading, descricao] = textos[tipo];
    $('gas-intro').textContent = intro;
    let extra = '';
    if (tipo === 'quiz') extra = '<div class="gas-modos" role="group" aria-label="Conheça os modos do AgoraQuiz"><button type="button" data-modo="estudo" aria-pressed="true">Estudo</button><button type="button" data-modo="simulado" aria-pressed="false">Simulado</button></div><p id="gas-modo-desc" aria-live="polite">No modo Estudo, o feedback será apresentado após cada resposta.</p><p>0 questões publicadas.</p>';
    if (tipo === 'prescreva') extra = '<div class="gas-etapas"><article><h3>1. Caso clínico</h3><p>História, exames e tarefa da oficina.</p></article><article><h3>2. Sua prescrição</h3><p>Campos de prescrição adaptados à atividade.</p></article><article><h3>3. Feedback</h3><p>Revisão da prescrição e fundamentação das decisões.</p></article></div>';
    $('gas-atividade').innerHTML = `<section class="gas-painel"><span class="gas-status">Em preparação</span><h2>${heading}</h2><p>${descricao}</p>${extra}</section>`;
    document.querySelectorAll('[data-modo]').forEach(button => button.addEventListener('click', () => {
      document.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      $('gas-modo-desc').textContent = button.dataset.modo === 'simulado'
        ? 'No modo Simulado, o feedback será apresentado ao final da resolução.'
        : 'No modo Estudo, o feedback será apresentado após cada resposta.';
    }));
    $('gas-estado').hidden = true;
    $('gas-conteudo').hidden = false;
  } catch {
    $('gas-estado').textContent = 'Não foi possível carregar esta atividade. Atualize a página ou retorne a Meus cursos.';
  }
})();
