'use strict';
(() => {
  const form = document.querySelector('#demo-form');
  const confirmar = document.querySelector('#demo-confirmar');
  const feedback = document.querySelector('#demo-feedback');
  const resultado = document.querySelector('#demo-resultado');
  const instrucao = document.querySelector('#demo-instrucao');
  if (!form || !confirmar || !feedback || !resultado) return;

  const alternativas = [...form.querySelectorAll('input[name="demo-resposta"]')];
  let confirmada = false;
  let aberta = false;

  form.addEventListener('change', () => {
    if (confirmada) return;
    confirmar.disabled = !alternativas.some(input => input.checked);
    alternativas.forEach(input => input.closest('label').classList.toggle('selecionada', input.checked));
    if (!aberta) {
      aberta = true;
      window.AgoraFunil?.track('sample_open', 'demonstracao');
    }
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const escolha = alternativas.find(input => input.checked);
    if (confirmada || !escolha) return;
    confirmada = true;
    alternativas.forEach(input => {
      input.disabled = true;
      const label = input.closest('label');
      const estado = label.querySelector('.quest-venda-estado');
      label.classList.remove('selecionada');
      if (input.value === 'B') {
        label.classList.add('resposta-correta');
        estado.textContent = input.checked ? 'Sua resposta · correta' : 'Alternativa correta';
      } else if (input.checked) {
        label.classList.add('escolhida-errada');
        estado.textContent = 'Sua resposta · incorreta';
      }
    });
    confirmar.disabled = true;
    confirmar.textContent = 'Resposta confirmada';
    if (instrucao) instrucao.textContent = 'Confira o feedback e a análise das alternativas abaixo.';
    resultado.textContent = escolha.value === 'B'
      ? 'Você acertou. A alternativa B é a correta.'
      : `Você escolheu a alternativa ${escolha.value}. Vamos revisar: a correta é B.`;
    feedback.hidden = false;
    resultado.focus({preventScroll: true});
    resultado.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center'});
    window.AgoraFunil?.track('sample_answer', 'demonstracao');
  });
})();
