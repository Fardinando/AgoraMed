const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function ambiente() {
  const dados = new Map([['origem_campanha', 'instagram'], ['resposta_em_andamento', 'B']]);
  let salvar;
  const ctx = {
    sessionStorage: { getItem: k => dados.get(k) ?? null, setItem: (k,v) => dados.set(k,v), removeItem: k => dados.delete(k) },
    window: { addEventListener() {} }, navigator: {}, location: { protocol: 'https:' },
    fetch: async path => ({ json: async () => path === '/api/app'
      ? { ok: true, usuario: { id: 'aluno' }, cursos: [], progresso: ['aula-salva'] }
      : await new Promise(resolve => { salvar = resolve; }) })
  };
  vm.runInNewContext(fs.readFileSync('js/store.js', 'utf8') + '\nglobalThis.store = Store;', ctx);
  return { store: ctx.store, dados, ctx, concluirEnvio: () => salvar({ ok: true, concluida: true }) };
}

test('atualização força releitura sem apagar sessão em memória, origem ou respostas', async () => {
  const { store, dados } = ambiente();
  await store.iniciar();
  assert(dados.has('agoramed_app_cache_v7'));
  assert.equal(store.prepararAtualizacao(), true);
  assert(!dados.has('agoramed_app_cache_v7'));
  assert.equal(store.usuarioAtual().id, 'aluno');
  assert.equal(store.estaConcluida('aluno', 'aula-salva'), true);
  assert.equal(dados.get('origem_campanha'), 'instagram');
  assert.equal(dados.get('resposta_em_andamento'), 'B');
});

test('não invalida cache enquanto conclusão de aula está sendo salva', async () => {
  const { store, dados, concluirEnvio } = ambiente();
  await store.iniciar();
  const envio = store.alternarConcluida('aluno', 'nova-aula');
  await new Promise(setImmediate);
  assert.equal(store.prepararAtualizacao(), false);
  assert(dados.has('agoramed_app_cache_v7'));
  concluirEnvio();
  await envio;
  assert.equal(store.estaConcluida('aluno', 'nova-aula'), true);
  assert.equal(store.prepararAtualizacao(), true);
});

test('leitura anterior em segundo plano não restaura o cache após pedido de atualização', async () => {
  const { store, dados, ctx } = ambiente();
  await store.iniciar();
  const cache = JSON.parse(dados.get('agoramed_app_cache_v7'));
  cache.ts = Date.now() - 60000;
  dados.set('agoramed_app_cache_v7', JSON.stringify(cache));
  let resolver;
  ctx.fetch = () => new Promise(resolve => { resolver = resolve; });
  await store.iniciar(); // Cache antigo dispara uma revalidação em segundo plano.
  assert.equal(store.prepararAtualizacao(), true);
  resolver({ json: async () => cache.dados });
  await new Promise(setImmediate);
  assert(!dados.has('agoramed_app_cache_v7'));
});
