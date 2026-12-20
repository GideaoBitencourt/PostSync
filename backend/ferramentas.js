import { Type } from '@google/genai';
import {
  vendas,
  paradas,
  ocorrencias,
  PRIMEIRO_DIA,
  ULTIMO_DIA,
  NOMES_BOMBAS,
  NOMES_COMBUSTIVEIS
} from './dados.js';

const DATA_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const arredondar = n => Math.round(n * 100) / 100;
const normalizar = s => String(s ?? '').trim().toLowerCase();

function validarPeriodo({ data_inicio, data_fim }) {
  if (!DATA_REGEX.test(data_inicio ?? '') || !DATA_REGEX.test(data_fim ?? '')) {
    return 'Datas inválidas. Use o formato AAAA-MM-DD.';
  }
  if (data_inicio > data_fim) {
    return 'data_inicio não pode ser posterior a data_fim.';
  }
  return null;
}

const noPeriodo = (item, inicio, fim) => item.data >= inicio && item.data <= fim;

// ---------- implementações ----------

function consultarVendas(args) {
  const erro = validarPeriodo(args);
  if (erro) return { erro };

  const filtro = normalizar(args.combustivel);
  const itens = vendas.filter(
    v => noPeriodo(v, args.data_inicio, args.data_fim) &&
      (!filtro || normalizar(v.combustivel).includes(filtro))
  );

  if (itens.length === 0) {
    return {
      aviso: `Sem dados para esse filtro/período. Dados disponíveis de ${PRIMEIRO_DIA} a ${ULTIMO_DIA}.`
    };
  }

  const porCombustivel = {};
  for (const v of itens) {
    const c = (porCombustivel[v.combustivel] ??= { combustivel: v.combustivel, litros: 0, receita_reais: 0 });
    c.litros += v.litros;
    c.receita_reais += v.receita;
  }

  const lista = Object.values(porCombustivel).map(c => ({
    combustivel: c.combustivel,
    litros: arredondar(c.litros),
    receita_reais: arredondar(c.receita_reais)
  }));

  return {
    periodo: { inicio: args.data_inicio, fim: args.data_fim },
    total_litros: arredondar(lista.reduce((s, c) => s + c.litros, 0)),
    total_receita_reais: arredondar(lista.reduce((s, c) => s + c.receita_reais, 0)),
    por_combustivel: lista
  };
}

function consultarParadas(args) {
  const erro = validarPeriodo(args);
  if (erro) return { erro };

  const filtro = normalizar(args.bomba);
  const itens = paradas.filter(
    p => noPeriodo(p, args.data_inicio, args.data_fim) &&
      (!filtro || normalizar(p.bomba).includes(filtro))
  );

  const bombas = NOMES_BOMBAS.filter(b => !filtro || normalizar(b).includes(filtro));

  const porBomba = bombas.map(bomba => {
    const dela = itens.filter(p => p.bomba === bomba);
    return {
      bomba,
      quantidade_paradas: dela.length,
      minutos_parada: dela.reduce((s, p) => s + p.minutos, 0),
      motivos: [...new Set(dela.map(p => p.motivo))]
    };
  }).sort((a, b) => b.quantidade_paradas - a.quantidade_paradas);

  return {
    periodo: { inicio: args.data_inicio, fim: args.data_fim },
    total_paradas: itens.length,
    por_bomba: porBomba
  };
}

function consultarOcorrencias(args) {
  const erro = validarPeriodo(args);
  if (erro) return { erro };

  const filtro = normalizar(args.bomba);
  const itens = ocorrencias.filter(
    o => noPeriodo(o, args.data_inicio, args.data_fim) &&
      (!filtro || normalizar(o.bomba).includes(filtro))
  );

  const contar = chave => {
    const mapa = {};
    for (const o of itens) mapa[o[chave]] = (mapa[o[chave]] ?? 0) + 1;
    return Object.entries(mapa)
      .map(([nome, quantidade]) => ({ nome, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade);
  };

  return {
    periodo: { inicio: args.data_inicio, fim: args.data_fim },
    total_ocorrencias: itens.length,
    por_bomba: contar('bomba'),
    por_tipo: contar('tipo'),
    mais_recentes: itens.slice(-10).reverse()
  };
}

// ---------- declarações enviadas ao Gemini ----------

const propsPeriodo = {
  data_inicio: { type: Type.STRING, description: 'Data inicial, formato AAAA-MM-DD.' },
  data_fim: { type: Type.STRING, description: 'Data final (inclusive), formato AAAA-MM-DD.' }
};

export const declaracoes = [
  {
    name: 'consultar_vendas',
    description: 'Consulta litros vendidos e receita em reais por combustível em um período.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        combustivel: {
          type: Type.STRING,
          description: `Opcional. Filtra por combustível. Opções: ${NOMES_COMBUSTIVEIS.join(', ')}. Omita para todos.`
        },
        ...propsPeriodo
      },
      required: ['data_inicio', 'data_fim']
    }
  },
  {
    name: 'consultar_paradas',
    description: 'Consulta quantas vezes e por quantos minutos as bombas ficaram paradas em um período.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        bomba: {
          type: Type.STRING,
          description: `Opcional. Filtra por bomba. Opções: ${NOMES_BOMBAS.join(', ')}. Omita para todas.`
        },
        ...propsPeriodo
      },
      required: ['data_inicio', 'data_fim']
    }
  },
  {
    name: 'consultar_ocorrencias',
    description: 'Consulta ocorrências registradas pelos frentistas (por bomba e por tipo) em um período.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        bomba: {
          type: Type.STRING,
          description: `Opcional. Filtra por bomba. Opções: ${NOMES_BOMBAS.join(', ')}. Omita para todas.`
        },
        ...propsPeriodo
      },
      required: ['data_inicio', 'data_fim']
    }
  }
];

export function executarFerramenta(nome, args) {
  try {
    switch (nome) {
      case 'consultar_vendas': return consultarVendas(args);
      case 'consultar_paradas': return consultarParadas(args);
      case 'consultar_ocorrencias': return consultarOcorrencias(args);
      default: return { erro: `Ferramenta desconhecida: ${nome}` };
    }
  } catch (e) {
    return { erro: 'Falha ao executar a consulta.' };
  }
}
