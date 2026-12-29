import type { Messages } from "./types";

const PIECES: Record<string, string> = {
  p: "peão",
  n: "cavalo",
  b: "bispo",
  r: "torre",
  q: "dama",
  k: "rei",
};

export const ptBR = {
  languageName: "Português",
  short: "PT",
  meta: {
    title: "Xadrez",
    description:
      "Treinando Xadrez. Um jogo simples contra o computador, para aprender treinando. Oito adversários, do que só captura o que está ao alcance até um mestre, cada um dizendo o que sabe — e o que ainda não vê.",
  },
  brand: { tagline: "Treinando Xadrez", name: "Xadrez" },
  legal: { source: "Código", own: "Jogo em CC0", engine: "Stockfish GPL-3.0" },
  language: "Idioma",
  levelsWon: "Níveis vencidos",
  levelMark: (name, won) => (won ? `${name} vencido` : name),
  soundOn: "Desligar som",
  soundOff: "Ligar som",
  plaque: {
    start: "Posição inicial",
    thinking: "Computador pensando…",
    check: "Xeque",
    turn: "Sua vez",
  },
  status: {
    setup: "Escolha a cor e leia o que cada adversário sabe fazer.",
    thinking: (name) => `${name} está escolhendo o lance.`,
    check: "Seu rei está em xeque. Só valem lances que saem dele.",
    turn: (side) =>
      side === "w"
        ? "Brancas movem. Toque na peça e depois na casa."
        : "Pretas movem. Toque na peça e depois na casa.",
  },
  promote: "Promover o peão a",
  cancel: "Cancelar",
  you: "Você",
  intro:
    "As regras são as mesmas nos oito níveis. O que muda é o julgamento — e cada texto diz exatamente o que o adversário sabe e o que ainda não vê.",
  side: (side) => (side === "w" ? "Brancas" : "Pretas"),
  suggest: (name) => `Sugestão: vencer o ${name} antes de subir. Pode pular, se quiser.`,
  allBeaten: (name) => `Você já venceu os oito. O ${name} continua aí para repetir.`,
  wins: (n) => (n <= 0 ? "sem vitória" : n === 1 ? "1 vitória" : `${n} vitórias`),
  knows: "O que sabe",
  misses: "O que não vê",
  practice: "Como praticar",
  moves: "Lances",
  start: (side) => (side === "w" ? "Começar com as brancas" : "Começar com as pretas"),
  undo: "Voltar lance",
  resign: "Desistir",
  confirmLoss: "Confirmar derrota",
  no: "Não",
  rematch: "Revanche",
  newGame: "Nova partida",
  moveUp: (name) => `Subir para ${name}`,
  result: {
    resignedTitle: "Você abandonou",
    resignedDetail: "A partida conta como derrota neste nível. Revanche quando quiser.",
    mateTitle: "Xeque-mate",
    mateWinFinal:
      "Você venceu o Mestre. Não há adversário mais forte neste tabuleiro. Daqui em diante o trabalho é seu: cálculo mais longo, finais e aberturas.",
    mateWin: (name) =>
      `O ${name} ficou sem saída. O próximo sabe uma coisa a mais — leia o que muda antes de subir.`,
    mateLoss: (name) =>
      `O ${name} fechou o jogo. A derrota quase sempre veio do que este nível sabe fazer, não de um truque escondido.`,
    stalemateTitle: "Afogamento",
    stalemateDetail:
      "O rei não está em xeque, mas não há lance legal. Isso é empate, não vitória — um erro clássico de quem está ganhando.",
    repetitionTitle: "Repetição tripla",
    repetitionDetail: "A mesma posição surgiu três vezes. Empate.",
    fiftyTitle: "Regra dos 50 lances",
    fiftyDetail: "Cinquenta lances sem captura e sem mover peão. Empate.",
    materialTitle: "Material insuficiente",
    materialDetail: "Não há material para dar mate. Empate técnico.",
    drawTitle: "Empate",
    drawDetail: "A partida terminou empatada.",
  },
  captured: (label, color, names) =>
    `${label}, peças ${color === "w" ? "brancas" : "pretas"} capturadas: ${names || "nenhuma"}`,
  pieceName: (type) => PIECES[type] ?? "peça",
  pieceLabel: (type, color) => {
    const name = PIECES[type] ?? "peça";
    const feminine = type === "q" || type === "r";
    const tone = color === "w" ? (feminine ? "branca" : "branco") : feminine ? "preta" : "preto";
    return `${name} ${tone}`;
  },
  san: (san) => san.replaceAll("N", "C").replaceAll("Q", "D").replaceAll("R", "T").replaceAll("K", "R"),
  levels: {
    1: {
      name: "Recruta",
      motto: "Move as peças e captura o que está ao alcance.",
      knows: [
        "O tabuleiro cobra as regras para os dois: lance ilegal, roque através de xeque e rei deixado em xeque simplesmente não acontecem.",
        "Se existe alguma captura legal, ele captura. Não importa se é peão ou dama, nem se a peça dele fica de graça.",
        "Se não há o que capturar, escolhe qualquer lance legal ao acaso — rei, dama, ou uma promoção qualquer.",
      ],
      doesnt: [
        "Não conhece o valor das peças.",
        "Não olha o lance seguinte.",
        "Não desenvolve, não procura xeque e não roca de propósito. Se rocar, foi sorteio.",
      ],
      practice:
        "Ponha uma peça sua protegida no caminho. Ele captura, você recaptura, e o material fica com você. Repita. Não precisa de combinação: isca defendida basta.",
    },
    2: {
      name: "Colecionador",
      motto: "Sempre come a peça de maior valor.",
      knows: [
        "Sabe o valor clássico: peão 1, cavalo 3, bispo 3, torre 5, dama 9. Cavalo e bispo empatam.",
        "Entre as capturas legais, escolhe a de maior valor. Se várias empatam, sorteia.",
        "Promover a dama conta como um ganho grande, então promove quando isso vale mais do que qualquer captura.",
      ],
      doesnt: [
        "Não olha se a peça comida está defendida. Entrega a dama por um peão protegido se esse for o maior prêmio.",
        "Não vê a sua recaptura.",
        "Sem captura na mesa, move ao acaso. Não há abertura nem plano.",
      ],
      practice:
        "Ofereça a dama ou a torre numa casa defendida. Ele não resiste ao valor. Enquanto não houver isca, desenvolva em paz: ele não tem plano.",
    },
    3: {
      name: "Cauteloso",
      motto: "Não pousa a própria peça na boca do lobo.",
      knows: [
        "Usa os mesmos valores do Colecionador.",
        "Depois de imaginar o lance, olha só se você pode comer a peça que ele acabou de mover — na casa onde ela pousou, ou en passant. Se essa recaptura lhe dá prejuízo, ele recusa.",
        "Por isso a isca simples para de funcionar: dama protegida deixa de ser um ímã.",
      ],
      doesnt: [
        "Só pensa na peça que ele mesmo moveu. Se a dama está atacada e ele mexe um peão, não percebe que ela cai.",
        "Não vê garfo, cravada nem ataque duplo. Não calcula dois lances.",
        "Entre lances de saldo igual, escolhe qualquer um. Centro e desenvolvimento não existem.",
      ],
      practice:
        "Ataque duas coisas ao mesmo tempo: garfo de cavalo, espeto, descoberta. Ele não escolhe salvar a peça mais valiosa. Cravar uma peça contra a dama também funciona — ele pode afastá-la sem entender a cravada.",
    },
    4: {
      name: "Contador",
      motto: "Vê a sua resposta e fecha a conta da troca.",
      knows: [
        "Calcula dois passos: o lance dele e a sua resposta. Se a resposta é captura, segue só com capturas até a troca acabar.",
        "Entende troca justa. Não acha que ganhou a torre se o seu peão recaptura, e não deixa peça em prise.",
        "Vê mate em um. Quando o material empata, no desempate prefere peão central ou cavalo e bispo, e evita sair com a dama ou o rei. É um hábito, não uma abertura. Se ainda empatar, sorteia.",
      ],
      doesnt: [
        "Não vê ameaça que ainda não captura. O garfo que você está armando para o próximo lance passa batido.",
        "Não avalia casas, coluna, segurança do rei nem peões.",
        "Não roca como plano. Só roca se for a única forma de não perder material.",
      ],
      practice:
        "Prepare um golpe que ainda não come peça: o cavalo que no próximo lance garfa rei e torre, o bispo que alinha com a dama. Ele só reage quando a peça já está caindo. Desenvolver normal já deixa você na frente, porque na abertura — sem captura — ele quase sorteia.",
    },
    5: {
      name: "Aprendiz",
      motto: "Joga tática curta e gosta do centro.",
      knows: [
        "Calcula três passos: o lance dele, a sua resposta e mais um lance dele. Não interrompe uma troca no meio.",
        "Consegue executar tática curta: um garfo que ele mesmo aplica, peça que já está em prise, mate em dois simples.",
        "Além do material, prefere peças e peões no centro e rei longe do meio na abertura. Cavalo na borda vale menos. Entre lances quase iguais, varia um pouco.",
      ],
      doesnt: [
        "Não vê ameaça que ainda precisa de um lance quieto. Um garfo no seu turno, ele vê. Um que você ainda tem de preparar — a peça ainda não está na casa — a conta para antes desse salto.",
        "A segurança do rei é só uma tabela de casas: não olha escudo de peões nem peça atacando o roque.",
        "No final continua com o rei no canto. Não conhece peão passado, coluna aberta nem oposição.",
      ],
      practice:
        "Não deixe peça em prise: ele pega, e também não cai num garfo que já está armado. Vença armando a ameaça para o lance seguinte, ou com um plano que o cálculo curto não mede — coluna aberta, maioria de peões, rei no centro no final.",
    },
    6: {
      name: "Clube",
      motto: "Xadrez de quem já frequenta o clube.",
      knows: [
        "Calcula quatro passos: o lance dele, o seu, de novo o dele e o seu. Se a conta passar de uns dois segundos, fica com o melhor que já achou. No fim da linha, resolve as capturas.",
        "Vê a ameaça de um lance: o garfo que você ainda vai dar, a peça que cai se ele ignorar. Vê também o que ele mesmo prepara.",
        "Avalia material, a casa de cada peça, o escudo de peões na frente do rei e o peão passado. No final traz o rei para o centro. Na abertura desenvolve e roca porque o rei no meio fica mal na conta — não porque decorou linha. Entre lances quase iguais, varia um pouco.",
      ],
      doesnt: [
        "Não tem repertório. A ordem dos lances pode ser estranha, desde que a avaliação aprove.",
        "Erra combinação longa e final fino: oposição exata, zugzwang, sacrifício de qualidade por ataque.",
        "Não é um mestre. Um lance preciso, sem pendurar nada, ainda decide a partida.",
      ],
      practice:
        "Jogue sólido. Dispute o centro, roce, não ofereça peça. A vantagem costuma vir da estrutura — peão isolado dele, a sua maioria — e de um final melhor, não de um truque de um lance. Se ganhar daqui, você saiu do básico.",
    },
    7: {
      name: "Torneio",
      motto: "Um motor de verdade, segurado numa força que ainda dá para vencer.",
      knows: [
        "É o Stockfish, não o programa didático. Entende tática, estrutura de peões, segurança do rei e finais.",
        "A força está limitada perto de 1750 de rating, então joga uma partida de torneio sólida e ainda falha quando a posição fica aguda.",
        "Olha o tabuleiro inteiro. Não come peça defendida só porque ela vale mais.",
      ],
      doesnt: [
        "O freio é real: com pouco tempo ele não calcula tão fundo quanto o motor solto.",
        "Não há livro de aberturas aqui. A ordem dos lances pode parecer estranha mesmo quando a ideia é boa.",
        "Não é imbatível. Um plano claro e um cálculo preciso ainda ganham.",
      ],
      practice:
        "Jogue a partida inteira. Não pendure peça, roce, e procure o instante em que a busca mais curta deixa passar um golpe. Se ganhar, você passou dos exercícios do clube.",
    },
    8: {
      name: "Mestre",
      motto: "O motor, sem freio.",
      knows: [
        "O mesmo Stockfish, sem limite de rating. Busca tão fundo quanto o tempo permite.",
        "Pune peça solta, rei fraco e final de peões ruim. Não há um ponto cego plantado para explorar.",
        "Joga o final de verdade: peão passado, rei ativo e a troca que o favorece.",
      ],
      doesnt: [
        "Não é professor. Nada neste nível foi deixado de propósito para você explorar.",
        "Ele pensa só um par de segundos, então uma combinação muito longa pode escapar. Isso é tempo, não uma lição.",
        "Não tem repertório de abertura. Não dá para vencer recitando uma armadilha que ele não conhece.",
      ],
      practice:
        "Use para medir o seu jogo, ou quando quiser um adversário que não colabora. Uma vitória aqui é resultado de verdade, não o próximo exercício.",
    },
  },
} satisfies Messages;
