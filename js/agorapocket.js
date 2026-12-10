const AgoraPocket = (() => {
  const cursoPiloto = 'fa3c5d8d-94c4-4321-be7a-1cc45741a983';
  const aulas = new Map([
    ['29d0208a-eea7-4024-879f-85f572812c56', {numero: '01', duracao: '1min03s'}],
    ['c73d08a6-4711-41d5-82c1-b8fa68aaa75d', {numero: '02', duracao: '1min20s'}],
    ['c9c19bb3-eb5a-45ec-a4a9-ef456066dd99', {numero: '03', duracao: '1min06s'}],
    ['6456d65e-8879-4b0d-9032-499f4a97678f', {numero: '04', duracao: '1min36s'}]
  ]);
  const aula06 = 'quando o rim não consegue eliminar potássio';
  const resumo06 = {numero: '06', duracao: '1min14s'};
  const aula07 = 'medicamentos e fontes de potássio que passam despercebidos';
  const resumo07 = {numero: '07', duracao: '1min44s'};
  const aulaPiloto = 'Redistribuição e liberação celular de potássio';
  const miniatura = 'img/agorapocket-hipercalemia-aula05.jpg';
  const sdk = 'https://embed.cloudflarestream.com/embed/sdk.latest.js';
  let carregandoSdk;

  function carregarStream() {
    if (typeof window.Stream === 'function') return Promise.resolve(window.Stream);
    carregandoSdk ||= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = sdk;
      script.onload = () => typeof window.Stream === 'function' ? resolve(window.Stream) : reject();
      script.onerror = reject;
      document.head.append(script);
    }).catch(() => { carregandoSdk = undefined; });
    return carregandoSdk;
  }

  function disponivel(curso, aula) {
    const titulo = aula.titulo?.trim().toLocaleLowerCase('pt-BR');
    return curso.id === cursoPiloto && (aulas.has(aula.id) || titulo === aula06 || titulo === aula07 || titulo === aulaPiloto.toLocaleLowerCase('pt-BR'));
  }

  async function pausarAula(palco) {
    palco.querySelector('video')?.pause();
    const iframe = palco.querySelector('iframe');
    if (!iframe) return;
    const origem = new URL(iframe.src, location.href).origin;
    if (origem === 'https://www.youtube-nocookie.com') {
      iframe.contentWindow?.postMessage(JSON.stringify({event: 'command', func: 'pauseVideo', args: []}), origem);
    } else if (/^https:\/\/customer-[a-z0-9]+\.cloudflarestream\.com$/.test(origem)) {
      const stream = await carregarStream();
      stream?.(iframe).pause();
    }
  }

  async function montar(curso, aula, palco) {
    if (!disponivel(curso, aula)) return;
    const card = document.getElementById('agorapocket');
    const ler = card.querySelector('[aria-controls="agorapocket-texto"]');
    const assistir = card.querySelector('[aria-haspopup="dialog"]');
    const texto = document.getElementById('agorapocket-texto');
    const dialogo = document.getElementById('agorapocket-player');
    const corpo = dialogo.querySelector('.agorapocket-video');
    const duracao = document.getElementById('agorapocket-duracao');
    let poster = miniatura;
    const titulo = aula.titulo?.trim().toLocaleLowerCase('pt-BR');
    const resumo = aulas.get(aula.id) ?? (titulo === aula06 ? resumo06 : titulo === aula07 ? resumo07 : undefined);
    if (resumo) {
      poster = 'img/agorapocket-hipercalemia-aula' + resumo.numero + '.jpg';
      card.querySelector('.agorapocket-capa').src = poster;
      duracao.textContent = '· Vídeo de ' + resumo.duracao;
      const modelo = document.getElementById('agorapocket-texto-aula' + resumo.numero);
      texto.replaceChildren(modelo.content.cloneNode(true));
      dialogo.querySelector('header p').textContent = aula.titulo;
    }
    card.hidden = false;
    ler.addEventListener('click', () => {
      texto.hidden = !texto.hidden;
      ler.setAttribute('aria-expanded', String(!texto.hidden));
      ler.textContent = texto.hidden ? 'Ler resumo' : 'Fechar resumo';
    });
    try {
      const query = new URLSearchParams({aula: aula.id, resumo: '1', meta: '1'});
      const resposta = await fetch('/api/video?' + query, {credentials: 'same-origin', cache: 'no-store'});
      if (!resposta.ok || !(await resposta.json()).disponivel) return;
    } catch { return; }
    assistir.hidden = false;
    duracao.hidden = false;
    if (aula.streamUid) void carregarStream();

    assistir.addEventListener('click', () => {
      if (dialogo.open) return;
      const alvo = document.createElement('div');
      corpo.replaceChildren(alvo);
      dialogo.showModal();
      void pausarAula(palco).catch(() => {});
      void PlayerCurso.montar(alvo, {aulaId: aula.id, titulo: 'AgoraPocket — ' + aula.titulo, poster, resumo: true});
    });
    dialogo.addEventListener('close', () => {
      corpo.replaceChildren();
      assistir.focus({preventScroll: true});
    });
    dialogo.addEventListener('click', event => {
      if (event.target === dialogo) dialogo.close();
    });
  }

  return {disponivel, montar};
})();
