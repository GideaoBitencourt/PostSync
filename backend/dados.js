// Histórico FICTÍCIO do posto: últimos 30 dias, até ontem.
// Quando o projeto tiver banco de dados, troque estas listas por consultas reais.
// Os dados são gerados de forma determinística por data: a mesma data sempre
// produz os mesmos números, então as respostas do assistente ficam consistentes.

const COMBUSTIVEIS = [
  { nome: 'Gasolina Comum', preco: 5.77, litrosBase: 900 },
  { nome: 'Gasolina Aditivada', preco: 6.09, litrosBase: 350 },
  { nome: 'Etanol', preco: 4.29, litrosBase: 500 },
  { nome: 'Diesel S10', preco: 6.15, litrosBase: 400 }
];

const BOMBAS = ['BOMBA 01', 'BOMBA 02', 'BOMBA 03', 'BOMBA 04'];

const TIPOS_OCORRENCIA = [
  'Bico com vazamento',
  'Cliente reclamou do preço',
  'Falta de troco',
  'Falha na leitura do display',
  'Fila longa'
];

function hash(texto) {
  let h = 2166136261;
  for (const c of texto) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(semente) {
  return function () {
    semente |= 0;
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function paraISO(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export const hojeISO = () => paraISO(new Date());

export const vendas = [];
export const paradas = [];
export const ocorrencias = [];

const dias = [];

for (let i = 30; i >= 1; i--) {
  const d = new Date();
  d.setDate(d.getDate() - i);
  const data = paraISO(d);
  dias.push(data);

  const rand = mulberry32(hash(data));
  const fimDeSemana = d.getDay() === 0 || d.getDay() === 6;
  const fator = (fimDeSemana ? 1.2 : 1) * (0.85 + rand() * 0.3);

  for (const c of COMBUSTIVEIS) {
    const litros = Math.round(c.litrosBase * fator * (0.9 + rand() * 0.2) * 100) / 100;
    vendas.push({
      data,
      combustivel: c.nome,
      litros,
      receita: Math.round(litros * c.preco * 100) / 100
    });
  }

  BOMBAS.forEach((bomba, idx) => {
    // A BOMBA 04 tem problemas recorrentes (bico com vazamento).
    const problematica = idx === 3;

    if (rand() < (problematica ? 0.8 : 0.15)) {
      const quantidade = problematica ? 1 + Math.floor(rand() * 3) : 1;
      for (let k = 0; k < quantidade; k++) {
        paradas.push({
          data,
          bomba,
          minutos: 10 + Math.floor(rand() * 110),
          motivo: problematica ? 'Bico com vazamento' : 'Manutenção rápida'
        });
      }
    }

    if (rand() < (problematica ? 0.5 : 0.15)) {
      ocorrencias.push({
        data,
        bomba,
        tipo: TIPOS_OCORRENCIA[Math.floor(rand() * TIPOS_OCORRENCIA.length)]
      });
    }
  });
}

export const PRIMEIRO_DIA = dias[0];
export const ULTIMO_DIA = dias[dias.length - 1];
export const NOMES_BOMBAS = BOMBAS;
export const NOMES_COMBUSTIVEIS = COMBUSTIVEIS.map(c => c.nome);
