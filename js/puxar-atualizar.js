/* Atualização por gesto nas telas de navegação mobile, inclusive no app instalado. */
(() => {
  'use strict';
  const mobile = window.matchMedia('(pointer: coarse) and (max-width: 1100px)');
  const limite = 72;
  let gesto = null, atualizando = false, indicador, mensagem, timer;
  const topo = () => Math.max(0, window.scrollY || document.scrollingElement?.scrollTop || 0) <= 1;

  function montar() {
    if (indicador) return;
    indicador = document.createElement('div');
    indicador.className = 'ag-puxar';
    indicador.setAttribute('role', 'status');
    indicador.setAttribute('aria-live', 'polite');
    indicador.setAttribute('aria-atomic', 'true');
    indicador.hidden = true;
    indicador.innerHTML = '<span class="ag-puxar-icone" aria-hidden="true">↻</span><span class="ag-puxar-texto"></span>';
    mensagem = indicador.querySelector('.ag-puxar-texto');
    document.body.append(indicador);
  }
  function mostrar(texto, distancia = 80) {
    montar();
    indicador.hidden = false;
    indicador.style.setProperty('--ag-puxar-y', Math.min(distancia, 96) + 'px');
    indicador.style.setProperty('--ag-puxar-giro', Math.round(distancia * 3) + 'deg');
    if (mensagem.textContent !== texto) mensagem.textContent = texto;
  }
  function cancelar() {
    gesto = null;
    if (!atualizando && indicador) indicador.hidden = true;
  }
  function aviso(texto) {
    mostrar(texto);
    clearTimeout(timer);
    timer = setTimeout(cancelar, 1800);
  }
  function alvoReservado(alvo) {
    if (!(alvo instanceof Element)) return true;
    if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return true;
    if (document.fullscreenElement) return true;
    if (alvo.closest('a,button,input,textarea,select,video,audio,iframe,form,[contenteditable]:not([contenteditable="false"]),[role="slider"],[data-sem-atualizar]')) return true;
    /* Listas e painéis com rolagem própria mantêm seus gestos. */
    for (let el = alvo; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const css = getComputedStyle(el);
      if (/(auto|scroll)/.test(css.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  }
  function iniciar(e) {
    if (atualizando) return;
    cancelar();
    clearTimeout(timer);
    if (!mobile.matches || e.touches.length !== 1 || !topo() || alvoReservado(e.target)) return;
    const t = e.touches[0];
    // Respeita os gestos de voltar/avançar nas bordas do iPhone.
    if (t.clientX < 24 || t.clientX > innerWidth - 24) return;
    gesto = { id: t.identifier, x: t.clientX, y: t.clientY, vertical: false, distancia: 0 };
  }
  function mover(e) {
    if (!gesto || atualizando) return;
    if (!mobile.matches || e.touches.length !== 1 || !topo()) { cancelar(); return; }
    const t = Array.from(e.touches).find(t => t.identifier === gesto.id);
    if (!t) { cancelar(); return; }
    const dx = t.clientX - gesto.x, dy = t.clientY - gesto.y;
    if (!gesto.vertical) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) {
        // Reserva desde o primeiro movimento vertical para evitar o rebote nativo do Safari.
        if (dy > 0 && dy > Math.abs(dx) && e.cancelable) e.preventDefault();
        return;
      }
      if (dy <= 0 || Math.abs(dx) >= dy) { cancelar(); return; }
      gesto.vertical = true;
    }
    // Sem poder cancelar, deixamos o navegador cuidar do gesto nativo.
    if (!e.cancelable) { cancelar(); return; }
    e.preventDefault();
    gesto.distancia = Math.max(0, dy * 0.5);
    if (gesto.distancia < 6) { if (indicador) indicador.hidden = true; return; }
    mostrar(gesto.distancia >= limite ? 'Solte para atualizar' : 'Puxe para atualizar', gesto.distancia);
  }
  function terminar(e) {
    if (!gesto || atualizando) return;
    if (e.touches.length || !Array.from(e.changedTouches).some(t => t.identifier === gesto.id)) { cancelar(); return; }
    const pronto = gesto.vertical && gesto.distancia >= limite;
    gesto = null;
    if (!pronto) { cancelar(); return; }
    if (navigator.onLine === false) { aviso('Sem conexão para atualizar'); return; }
    // Não interrompe uma marcação de aula ainda sendo salva.
    if (!Store.prepararAtualizacao()) { aviso('Aguarde salvar o progresso e tente novamente'); return; }
    atualizando = true;
    mostrar('Atualizando…');
    indicador.classList.add('ag-puxar-atualizando');
    requestAnimationFrame(() => requestAnimationFrame(() => location.reload()));
  }
  function configurar() {
    document.documentElement.classList.toggle('ag-puxar-habilitado', mobile.matches);
    if (!mobile.matches) cancelar();
  }
  configurar();
  mobile.addEventListener('change', configurar);
  document.addEventListener('touchstart', iniciar, { passive: true });
  document.addEventListener('touchmove', mover, { passive: false });
  document.addEventListener('touchend', terminar, { passive: true });
  document.addEventListener('touchcancel', cancelar, { passive: true });
})();
