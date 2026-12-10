const IconesAtividadesCurso = {farm: '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="M10 4a5.66 5.66 0 0 1 8 8l-6 6a5.66 5.66 0 0 1-8-8z"/><path d="m7 7 8 8"/></svg>', prescreva: '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="M14 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3M7 7h5M7 11h3M7 16h2"/><path d="m12 12 7-7a1.42 1.42 0 0 1 2 2l-7 7-3 1zM18 6l2 2"/></svg>', atenda: '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="display:block;flex:none"><path d="M5 3v5a4 4 0 0 0 8 0V3M4 3h2M12 3h2M9 12v3a5 5 0 0 0 10 0v-2"/><circle cx="19" cy="10" r="3"/></svg>'};
window.AtividadesCurso = {
  mostrarNaNavegacao(curso, lista) {
    if (window.GasometriaCurso?.eh(curso)) { GasometriaCurso.navegacao(curso, lista); return; }
    if (window.CadCurso?.eh(curso)) { CadCurso.navegacao(curso, lista); return; }
    if (curso.id !== 'fa3c5d8d-94c4-4321-be7a-1cc45741a983') return;

    const atividades = [
      ['✓', 'AgoraQuiz', 'Estudo ou Simulado', 'agoraquiz-curso.html?curso_id=' + encodeURIComponent(curso.id)],
      [IconesAtividadesCurso.farm, 'AgoraFarm', 'Farmacologia e mecânica da prescrição', 'agorafarm.html'],
      [IconesAtividadesCurso.prescreva, 'AgoraPrescreva', 'Oficina de prescrição · 10 casos', 'agoraprescreva-oficina.html'],
      [IconesAtividadesCurso.atenda, 'AgoraAtenda', 'Simulação de atendimento clínico', 'agoraatenda.html']
    ];
    const navegacao = document.createElement('nav');
    navegacao.className = 'atividades-curriculo';
    navegacao.setAttribute('aria-label', 'Atividades do curso');

    for (const [icone, titulo, descricao, href] of atividades) {
      const link = document.createElement('a');
      link.className = 'curso-atividade';
      link.href = href;
      link.innerHTML = `<span class="curso-atividade-selo" aria-hidden="true">${icone}</span>
        <span><strong>${titulo}</strong><em>${descricao}</em></span>
        <span class="curso-atividade-acao" aria-hidden="true">→</span>`;
      navegacao.append(link);
    }
    lista.after(navegacao);
  }
};
