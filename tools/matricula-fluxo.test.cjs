const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const script = fs.readFileSync(path.join(__dirname, '../js/checkout-hipercalemia.js'), 'utf8');
const checkoutUrl = 'https://www.mercadopago.com.br/checkout/v1/redirect?order_id=ORD123';

async function abrir(oferta) {
  const nos = new Map();
  const chamadas = [];
  const destinos = [];
  const armazenado = new Map();
  function el(seletor) {
    if (!nos.has(seletor)) nos.set(seletor, { hidden: true });
    return nos.get(seletor);
  }

  await vm.runInNewContext(script, {
    document: { querySelector: el },
    Intl, URL, URLSearchParams,
    crypto: { randomUUID: () => '88888888-8888-4888-8888-888888888888' },
    sessionStorage: {
      getItem: key => armazenado.get(key),
      setItem: (key, value) => armazenado.set(key, value),
      removeItem: key => armazenado.delete(key)
    },
    location: { search: '', assign: url => destinos.push(url) },
    fetch: async (url, options) => {
      chamadas.push({ url, options });
      const dados = url.endsWith('/oferta')
        ? { ok: true, precoCentavos: 9700, acessoMeses: 12, vendasAtivas: true, ...oferta }
        : { ok: true, id: 'pedido', url: checkoutUrl };
      return { ok: true, status: 200, json: async () => dados };
    }
  });

  return { el, chamadas, destinos };
}

test('visitante recebe opção de checkout sem criar pedido ao abrir a página', async () => {
  const r = await abrir({ autenticado: false });
  assert.equal(r.el('#checkout-acoes').hidden, false);
  assert.equal(r.chamadas.length, 1);
  assert.equal(r.destinos.length, 0);
});

test('aluno autenticado abre o checkout após clicar no botão', async () => {
  const r = await abrir({ autenticado: true, acessoLiberado: false });
  assert.equal(r.chamadas.length, 1);
  assert.equal(r.destinos.length, 0);
  await r.el('#checkout-iniciar').onclick();
  assert.equal(r.chamadas.length, 2);
  assert.equal(r.chamadas[1].url, '/api/pagamento/checkout');
  assert.equal(r.chamadas[1].options.method, 'POST');
  assert.deepEqual(r.destinos, [checkoutUrl]);
});

test('aluno com acesso recebe curso e nenhuma nova cobrança', async () => {
  const r = await abrir({ autenticado: true, acessoLiberado: true });
  assert.equal(r.el('#checkout-meu-curso').hidden, false);
  assert.equal(r.el('#checkout-acoes').hidden, true);
  assert.equal(r.chamadas.length, 1);
  assert.equal(r.destinos.length, 0);
});

test('cupom exclusivo é enviado no checkout real ao continuar', async () => {
  const r = await abrir({ autenticado: false });
  const campo = r.el('#checkout-cupom');
  assert.equal(campo.disabled, false);
  campo.value = '  AGORA-' + 'A'.repeat(32) + '  ';
  await r.el('#checkout-iniciar').onclick();
  const pedido = JSON.parse(r.chamadas[1].options.body);
  assert.equal(pedido.cupom, campo.value.trim());
  assert.deepEqual(r.destinos, [checkoutUrl]);
});
