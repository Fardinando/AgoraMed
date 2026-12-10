/* Navegação exclusiva da gasometria. Conteúdos clínicos serão cadastrados posteriormente. */
'use strict';
window.GasometriaCurso = (() => {
  const id = 'ecef00b2-33a9-48a6-b5b3-8ee5d66d1d54';
  const eh = curso => curso?.id === id;
  const atividades = [
    ['quiz', 'AgoraQuiz', 'Questões integrativas · Estudo e Simulado', '✓'],
    ['farm', 'AgoraFarm', 'Farmacologia aplicada · em preparação', 'farm'],
    ['prescreva', 'AgoraPrescreva', 'Oficina de prescrição · em preparação', 'prescreva'],
    ['atenda', 'AgoraAtenda', 'Simulação de atendimento clínico · em preparação', 'atenda']
  ];
  const url = tipo => 'gasometria-atividades.html?tipo=' + encodeURIComponent(tipo);
  function aplicar(curso) {
    if (!eh(curso)) return;
    document.body.classList.add('curso-gasometria-atividades');
  }
  function navegacao(curso, lista) {
    if (!eh(curso)) return;
    aplicar(curso);
    const nav = document.createElement('nav');
    nav.className = 'atividades-curriculo';
    nav.setAttribute('aria-label', 'Atividades do curso');
    for (const [tipo, titulo, descricao, icone] of atividades) {
      const a = document.createElement('a');
      a.className = 'curso-atividade';
      a.href = url(tipo);
      a.innerHTML = `<span class="curso-atividade-selo" aria-hidden="true">${tipo === 'quiz' ? icone : IconesAtividadesCurso[icone]}</span><span><strong>${titulo}</strong><em>${descricao}</em></span><span class="curso-atividade-acao" aria-hidden="true">→</span>`;
      nav.append(a);
    }
    lista.after(nav);
  }
  function curso(curso) {
    if (!eh(curso)) return;
    aplicar(curso);
    for (const [tipo, titulo, descricao] of atividades) {
      const a = document.getElementById('curso-agora' + tipo);
      a.href = url(tipo);
      a.classList.remove('oculto');
      a.querySelector('em').textContent = descricao;
      a.querySelector('.curso-atividade-acao').innerHTML = 'Em preparação <b aria-hidden="true">→</b>';
      a.querySelector('small').textContent = {
        quiz: 'QUESTÕES CLÍNICAS · ESTUDO E SIMULADO',
        farm: 'FARMACOLOGIA APLICADA',
        prescreva: 'OFICINA DE PRESCRIÇÃO',
        atenda: 'SIMULAÇÃO CLÍNICA · ATENDIMENTO'
      }[tipo];
    }
  }
  return { id, eh, atividades, url, aplicar, navegacao, curso };
})();
