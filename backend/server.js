import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';
import { declaracoes, executarFerramenta } from './ferramentas.js';
import { hojeISO, PRIMEIRO_DIA, ULTIMO_DIA } from './dados.js';
import { registrarRotasCliente } from './rotasCliente.js';

if (!process.env.GEMINI_API_KEY) {
  console.error('Faltou a variável GEMINI_API_KEY. Copie .env.example para .env e preencha a chave.');
  process.exit(1);
}

const PORT = process.env.PORT || 3000;
const MODELO = process.env.GEMINI_MODEL || 'gemini-3.7-flash';
const MAX_VOLTAS_FERRAMENTA = 5;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:4200' }));
app.use(express.json({ limit: '100kb' }));

// Limite simples: 20 perguntas por minuto por IP, para não estourar a cota gratuita.
const janelas = new Map();
function limitarRequisicoes(req, res, next) {
  const agora = Date.now();
  const recentes = (janelas.get(req.ip) ?? []).filter(t => agora - t < 60_000);
  if (recentes.length >= 20) {
    return res.status(429).json({ erro: 'Muitas perguntas seguidas. Aguarde um minuto.' });
  }
  recentes.push(agora);
  janelas.set(req.ip, recentes);
  next();
}

function instrucaoSistema() {
  return `Você é o assistente do gerente do posto de combustíveis PostSync.
Responda sempre em português do Brasil, de forma curta e objetiva.
Data de hoje: ${hojeISO()}. Os dados disponíveis vão de ${PRIMEIRO_DIA} até ${ULTIMO_DIA} (ontem). O dia de hoje ainda não está consolidado.
Para qualquer número (vendas, paradas, ocorrências), use SEMPRE as ferramentas. Nunca invente valores. Se não houver dados, diga isso.
Converta expressões como "ontem", "semana passada" e "este mês" em datas AAAA-MM-DD a partir da data de hoje.
Formate valores em reais (R$ 1.234,56) e litros (1.234,5 L).
Responda em texto simples, sem markdown, sem asteriscos e sem tabelas.
Você só responde sobre a operação do posto. Para outros assuntos, diga que só pode ajudar com o posto.`;
}

function validarMensagens(mensagens) {
  if (!Array.isArray(mensagens) || mensagens.length === 0 || mensagens.length > 20) return false;
  return mensagens.every(
    m => (m.role === 'user' || m.role === 'model') &&
      typeof m.texto === 'string' &&
      m.texto.length > 0 &&
      m.texto.length <= 4000
  );
}

app.get('/api/saude', (_req, res) => res.json({ ok: true, modelo: MODELO }));

app.post('/api/assistente', limitarRequisicoes, async (req, res) => {
  const { mensagens } = req.body ?? {};

  if (!validarMensagens(mensagens) || mensagens[mensagens.length - 1].role !== 'user') {
    return res.status(400).json({ erro: 'Requisição inválida.' });
  }

  const contents = mensagens.map(m => ({
    role: m.role,
    parts: [{ text: m.texto }]
  }));

  try {
    for (let volta = 0; volta < MAX_VOLTAS_FERRAMENTA; volta++) {
      const response = await ai.models.generateContent({
        model: MODELO,
        contents,
        config: {
          systemInstruction: instrucaoSistema(),
          tools: [{ functionDeclarations: declaracoes }]
        }
      });

      const chamadas = response.functionCalls;

      if (!chamadas || chamadas.length === 0) {
        return res.json({ resposta: response.text ?? 'Não consegui gerar uma resposta.' });
      }

      // Guarda a resposta do modelo (com as chamadas de função) e devolve os resultados.
      contents.push(response.candidates[0].content);
      contents.push({
        role: 'user',
        parts: chamadas.map(chamada => ({
          functionResponse: {
            name: chamada.name,
            response: { result: executarFerramenta(chamada.name, chamada.args ?? {}) }
          }
        }))
      });
    }

    return res.json({ resposta: 'Não consegui concluir a consulta. Tente reformular a pergunta.' });
  } catch (erro) {
    console.error('Erro ao chamar o Gemini:', erro?.status ?? '', erro?.message ?? erro);

    if (erro?.status === 429) {
      return res.status(429).json({ erro: 'Limite de uso da IA atingido. Tente novamente em instantes.' });
    }
    return res.status(500).json({ erro: 'Não foi possível consultar a IA agora.' });
  }
});

// Rotas do app do cliente: ofertas personalizadas e suporte (sem acesso às ferramentas do gerente).
registrarRotasCliente(app, ai, MODELO, limitarRequisicoes);

app.listen(PORT, () => {
  console.log(`Assistente rodando em http://localhost:${PORT} (modelo: ${MODELO})`);
});