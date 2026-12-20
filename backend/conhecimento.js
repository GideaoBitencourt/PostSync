// Fonte de verdade que o suporte do cliente usa para responder.
// Estes valores espelham o que a tela do cliente mostra hoje (que ainda é mockada).
// Quando existir banco de dados, leia os preços e as regras de lá, para os dois lados
// nunca divergirem. A IA só responde com base neste conteúdo.

export const PRECOS = [
  { combustivel: 'Gasolina Comum', preco: 5.89 },
  { combustivel: 'Etanol', preco: 4.35 },
  { combustivel: 'Gasolina Aditivada', preco: 6.73 }
];

export const REGRAS_PROGRAMA = `
- Pontos: cada R$ 1,00 gasto em um abastecimento gera 1 ponto. O valor de cada abastecimento é arredondado para baixo (R$ 235,60 geram 235 pontos).
- Onde ver os pontos: o saldo aparece em "Meus benefícios", no app. O histórico de abastecimentos mostra quantos pontos cada abastecimento rendeu.
- Descontos disponíveis para resgate: 50 pontos valem R$ 0,10 de desconto; 100 pontos valem R$ 0,25; 200 pontos valem R$ 0,50 (a opção de 200 pontos é a mais vantajosa).
- Como resgatar: em "Meus benefícios", escolha o desconto e toque em "Resgatar". Os pontos são descontados do saldo na hora.
- Código do resgate: depois de resgatar, o app mostra um código (exemplo: PSY-123456), válido por 15 minutos. O cliente mostra o código ao frentista, que o digita no sistema para aplicar o desconto no abastecimento.
- Ofertas personalizadas: o app pode exibir uma oferta com um código de cupom e uma validade. O cupom também é mostrado ao frentista.
- Os preços dos combustíveis podem mudar. Os valores informados aqui são os de hoje.
`.trim();
