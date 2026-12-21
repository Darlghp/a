import type { DialogueNode, GameState, LocationId, RelationshipId } from '../types/game';

/**
 * Dynamic floating psychological horror whispers triggered by obsession,
 * proximity, low sanity, muting the phone, or hiding.
 */
export function getAmbientWhisperBank(state: GameState): string[] {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  const obs = state.hidden.obsession;

  const base = [
    `“Você acha que eu não vi você olhando para a porta, ${p}?”`,
    `“Seus passos ficam mais rápidos quando eu respiro perto...”`,
    `“Não precisa fingir que não me escuta.”`,
    `“O silêncio de Sakura-no-Machi combina com nós dois.”`,
    `“Eu contei quantas vezes você piscou hoje.”`,
    `“Seu casaco tem o mesmo cheiro de chuva e medo.”`,
  ];

  const highObs = [
    `“SÓ MEU. SÓ MEU. SÓ MEU.”`,
    `“Eu sei qual botão do elevador você aperta primeiro.”`,
    `“A porta do seu quarto faz um estalo quando abre à noite.”`,
    `“Você não precisa de mais ninguém além de ${y}.”`,
    `“Se você fugir, eu encontro o trem. Eu sempre encontro.”`,
    `“Eu guardei cada fio de cabelo que caiu da sua carteira.”`,
    `“Olhe para trás. Não, ainda não... agora.”`,
    `“Por que o seu coração disparou tanto?”`,
    `“Quando eu sorrio, por que você tenta recuar?”`,
    `“Ninguém vai acreditar em você se você tentar contar.”`,
  ];

  const lowSanity = [
    `“Sua visão está ficando escura, ${p}? Sente no chão comigo.”`,
    `“As paredes estão mais perto do que antes.”`,
    `“Você está ficando sem fôlego... eu adoro esse som.”`,
    `“Feche os olhos só um segundo. Eu cuido do resto.”`,
  ];

  const mutedLines = [
    `“Você colocou o celular no silencioso? Que feio mentir pra mim.”`,
    `“Eu não preciso de sinal de celular para achar seu cheiro.”`,
  ];

  const pool = [...base];
  if (obs >= 55 || state.chapter >= 4) pool.push(...highObs);
  if (state.sanity < 50) pool.push(...lowSanity);
  if (state.phoneMuted) pool.push(...mutedLines);
  return pool;
}

export const OBSESSION_FLASH_PHRASES = [
  'OLHE PARA MIM',
  'NÃO FUJA',
  'SÓ EU',
  'VOCÊ É MEU',
  'ずっと一緒',
  'EU ESTOU AQUI',
  'SEM SAÍDA',
  'ESCUTE MEU CORAÇÃO',
  'PARA SEMPRE',
];

const REL_DEEP_OPENERS: Record<RelationshipId, (p: string, y: string) => string[]> = {
  childhood: (p, y) => [
    `Lembra quando a gente prometeu nunca ficar longe, ${p}? Naquele dia eu não estava brincando.`,
    `Você mudou de corte de cabelo uma vez sem me perguntar... eu chorei a noite inteira, mas agora tudo bem.`,
    `A minha mãe costumava dizer que ${y} não sabia dividir brinquedos. Eu só nunca aprendi a dividir você.`,
  ],
  classmates: (p, y) => [
    `Eu memorizei a forma como você segura a caneta durante as provas, ${p}. Você sempre gira ela duas vezes quando fica nervoso.`,
    `Todo mundo na sala 2-B é tão barulhento... menos quando você olha na minha direção.`,
    `Eu pedi para a representante trocar minha carteira três vezes só para ver suas costas durante a aula inteira.`,
  ],
  admirer: (p) => [
    `Antes eu achava que só observar de longe bastava... que mentira infantil, né?`,
    `Os bilhetes sem assinatura eram todos meus. Eu sabia a hora exata em que você abriria o armário.`,
    `Quando você finalmente disse meu nome em voz alta, foi como se alguém tivesse acendido um fósforo dentro do meu peito.`,
  ],
  exes: (p) => [
    `Você ainda guarda aquela foto nossa? Não precisa responder. Eu já olhei na sua gaveta ontem.`,
    `Terminar foi um mal-entendido, ${p}. Pessoas destinadas a ficar juntas não terminam.`,
    `Prometa que não vai repetir aquele erro de dizer "é melhor assim". Eu fico... muito diferente quando ouço isso.`,
  ],
  stranger: (p) => [
    `É engraçado você pensar que a gente acabou de se conhecer. Eu sinto que te acompanho há anos.`,
    `Às vezes a gente vê alguém uma única vez na vida e já sabe que não vai deixar essa pessoa ir embora nunca.`,
    `Desculpa se eu pareço intensa demais, ${p}. É só que Sakura-no-Machi fica vazia sem a sua voz.`,
  ],
};

const LOCATION_DEEP_LINES: Record<LocationId, (p: string, y: string) => {
  line1: string;
  line2: string;
  choiceA: string;
  replyA: string;
  choiceB: string;
  replyB: string;
}> = {
  street: (p) => ({
    line1: `Esses postes de luz sempre piscam quando a gente anda sozinho pela Rua Sakura... parece um filme feito só para nós.`,
    line2: `Você reparou nas poças no chão? Às vezes eu fico parada olhando o reflexo da sua janela antes de dormir.`,
    choiceA: 'Perguntar por que ela estava olhando a janela.',
    replyA: `Para garantir que nenhum ladrão entrasse, bobinho. Você dorme tão calmo de boca entreaberta... ${p}, eu nunca deixaria nada te tocar.`,
    choiceB: 'Dizer que vai direto para casa hoje.',
    replyB: `Ótimo. Eu vou uns dez passos atrás. Se você correr, eu vou achar que estamos brincando de pega-pega.`,
  }),
  station: (p) => ({
    line1: `Os trilhos fazem um som bonito antes de o trem chegar... só que hoje não vai chegar nenhum, ${p}.`,
    line2: `Você olha muito para o fim da linha. O que tem lá que não tem aqui?`,
    choiceA: 'Dizer que só veio ver os trens.',
    replyA: `Então vamos ver juntos. Todas as noites, se você quiser. Daqui, deste lado da plataforma.`,
    choiceB: 'Perguntar se ela já pensou em viajar.',
    replyB: `Já. Comprei duas passagens na minha cabeça há muito tempo. Nenhuma delas é de volta.`,
  }),
  school_gate: (p) => ({
    line1: `O relógio do portão sempre parece parar quando você chega atrasado.`,
    line2: `Eu já conferi o seu armário de sapatos hoje. Havia poeira demais... eu limpei tudo e deixei um bilhetinho dobrado bem no canto.`,
    choiceA: 'Agradecer com calma tentando esconder o medo.',
    replyA: `Viu como eu cuido bem de você? Ninguém mais nesta escola faria metade do que eu faço por você, ${p}.`,
    choiceB: 'Pedir para ela não mexer nas suas coisas.',
    replyB: `Não mexer...? Que palavra fria. Seus sapatos, seu casaco, seu tempo... não são um pouco nossos agora?`,
  }),
  classroom: (p) => ({
    line1: `Sabe qual é o melhor momento do dia na sala 2-B? Quando o professor vira para o quadro e só eu olho para você.`,
    line2: `Eu marquei todas as páginas dos seus livros onde você dobrou o canto. Eu conheço até as matérias que te dão sono.`,
    choiceA: 'Perguntar se ela não tem outros amigos na turma.',
    replyA: `Amigos são só figurantes, ${p}. Eles riem, esquecem e vão embora. Eu nunca esqueço nada.`,
    choiceB: 'Olhar pela janela em silêncio.',
    replyB: `Você fica tão lindo quando fica quieto assim... quase parece uma boneca de porcelana que eu podia guardar numa caixa.`,
  }),
  library: (p) => ({
    line1: `A biblioteca tem esse cheiro de papel velho e segredos esquecidos... adoro como ninguém vem aqui depois das quatro.`,
    line2: `A Mei fica me encarando por cima dos óculos. Eu acho que ela leu arquivos que não pertenciam a ela.`,
    choiceA: 'Dizer que a Mei só faz o trabalho dela.',
    replyA: `Se ela continuar "fazendo o trabalho dela", eu vou precisar conversar com ela a sós depois da aula. Sem testemunhas.`,
    choiceB: 'Perguntar sobre o Colégio Aoba.',
    replyB: `Por que todos vocês insistem em cavar tumbas antigas? Ele me abandonou primeiro. Você não vai cometer o mesmo erro, vai, ${p}?`,
  }),
  rooftop: (p) => ({
    line1: `Olha que silêncio lá embaixo. Todo mundo em Sakura-no-Machi parece tão pequeno daqui de cima.`,
    line2: `A grade balança um pouco quando faz vento... é bom que você sempre fique perto de mim aqui, ${p}.`,
    choiceA: 'Afastar-se devagar da grade.',
    replyA: `Calma, eu não ia te empurrar. Eu jamais estragaria o rosto que eu mais amo neste mundo.`,
    choiceB: 'Encarar a cidade embaixo e perguntar o que ela quer.',
    replyB: `Eu quero que o mundo lá embaixo suma e sobre só este telhado, o pôr do sol vermelho... e você olhando só para mim.`,
  }),
  park: (p) => ({
    line1: `As pétalas de cerejeira caem no lago como confetes... às vezes eu jogo uma moeda ali e faço sempre o mesmo pedido.`,
    line2: `Adivinha o que eu peço toda sexta-feira, ${p}?`,
    choiceA: 'Dizer "saúde e paz".',
    replyA: `Hahaha... que fofo! Não. Eu peço que ninguém nunca toque no seu ombro, que você esqueça todas as outras rotas de ônibus e fique aqui.`,
    choiceB: 'Ficar em silêncio olhando as lanternas.',
    replyB: `Quando o silêncio dura mais de dez segundos, meu peito aperta. Fala meu nome. Agora.`,
  }),
  konbini: (p) => ({
    line1: `Eu já sei o que você compra todo fim de tarde. O mesmo chá verde gelado e o mesmo bolinho quando está cansado.`,
    line2: `A Dona Keiko pareceu surpresa quando perguntei quanto custava o bilhete das 05:12. Você não estava pensando em viajar, né?`,
    choiceA: 'Negar imediatamente com firmeza.',
    replyA: `Que alívio... meu estômago até revirou. Se eu visse o seu nome naquela lista de embarque, eu não sei se conseguiria me controlar.`,
    choiceB: 'Perguntar por que ela estava vigiando o guichê.',
    replyB: `Porque eu faço compras aqui! ...E porque eu sei o preço de qualquer tentativa de me deixar falando sozinha, ${p}.`,
  }),
  player_home: (p) => ({
    line1: `Seu quarto é tão aconchegante... eu imaginava ele exatamente assim antes mesmo de entrar pela primeira vez.`,
    line2: `O seu travesseiro é bem macio. E a tranca da varanda é tão antiga... qualquer pessoa cuidadosa abriria em cinco segundos.`,
    choiceA: 'Exigir saber como ela entrou aqui.',
    replyA: `Você ainda pergunta "como"? Quando a gente ama de verdade, portas são só detalhes decorativos, ${p}.`,
    choiceB: 'Fingir calma e oferecer um copo d’água.',
    replyB: `Ah, que gentil! Um dia eu não vou mais precisar ir embora daqui à noite. Você vai gostar de acordar comigo te olhando.`,
  }),
  yandere_home: (p) => ({
    line1: `Bem-vindo à parte verdadeira da minha cabeça, ${p}. Não tenha vergonha de olhar as fotos na parede.`,
    line2: `Eu levei meses ligando cada barbante vermelho. Todas as ruas, todos os horários, cada sorriso seu... tudo leva até esta sala.`,
    choiceA: 'Perguntar se existe alguma chance de ela soltar você.',
    replyA: `Você não entende... a minha porta não está trancada para prender você. Está trancada para impedir que o mundo roube o que é meu.`,
    choiceB: 'Dizer que tudo isso é doentio e assustador.',
    replyB: `Doentio é fingir que não me pertence. Fica quietinho aqui na luz vermelha... daqui a pouco você para de tremer e aprende a gostar.`,
  }),
};

/**
 * Extended multi-node dialogue generator combining location-specific horror,
 * initial relationship flavor, and obsession escalation.
 */
export function buildExpandedYandereScene(state: GameState): Record<string, DialogueNode> {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  const loc = LOCATION_DEEP_LINES[state.location](p, y);
  const relPool = REL_DEEP_OPENERS[state.relationship](p, y);
  const relLine = relPool[state.chapter % relPool.length];
  const obs = state.hidden.obsession;
  const darkExpr = obs >= 72 ? 'obsessed' : obs >= 48 ? 'cold' : 'cute';

  return {
    start: {
      id: 'start',
      speaker: 'yandere',
      expression: darkExpr,
      text: loc.line1,
      nextNodeId: 'deep_2',
    },
    deep_2: {
      id: 'deep_2',
      speaker: 'yandere',
      expression: obs >= 60 ? 'obsessed' : 'curious',
      text: loc.line2,
      choices: [
        {
          id: 'd_a',
          label: loc.choiceA,
          nextNodeId: 'deep_ra',
          effects: { obsession: 6, distrust: -4, setExpression: obs >= 65 ? 'obsessed' : 'shy' },
        },
        {
          id: 'd_b',
          label: loc.choiceB,
          nextNodeId: 'deep_rb',
          effects: { obsession: 8, distrust: 8, jealousy: 5, setExpression: 'cold' },
        },
      ],
    },
    deep_ra: {
      id: 'deep_ra',
      speaker: 'yandere',
      expression: obs >= 60 ? 'obsessed' : 'happy',
      text: loc.replyA,
      nextNodeId: 'deep_rel',
    },
    deep_rb: {
      id: 'deep_rb',
      speaker: 'yandere',
      expression: obs >= 55 ? 'obsessed' : 'jealous',
      text: loc.replyB,
      nextNodeId: 'deep_rel',
    },
    deep_rel: {
      id: 'deep_rel',
      speaker: 'yandere',
      expression: obs >= 68 ? 'hollow' : 'obsessed',
      text: relLine,
      nextNodeId: 'deep_end',
    },
    deep_end: {
      id: 'deep_end',
      speaker: 'yandere',
      expression: obs >= 75 ? 'obsessed' : 'cute',
      text:
        obs >= 75
          ? `Está ficando tarde demais para você escapar de mim, ${p}. Continue olhando... eu nunca mais vou desviar os olhos.`
          : `Agora volte para o que estava fazendo. Mas não esqueça: eu sei contar os segundos até você falar comigo de novo.`,
    },
  };
}

/**
 * Extra brand-new evidence scenes expanding the psychological mystery & giving the `0414` keypad code.
 */
export function buildExtraClueScene(sceneId: string, state: GameState): Record<string, DialogueNode> | null {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;

  if (sceneId === 'clue_duplicate_key') {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Perto da máquina de bebidas, você encontra uma pequena chave prateada presa a uma fita vermelha fina.',
        effectsOnEnter: {
          addItem: 'duplicate_key',
          addFlag: 'found_duplicate_key',
          addClue: 'duplicate_key',
          obsession: 5,
          escapeReadiness: 10,
        },
        nextNodeId: 'k2',
      },
      k2: {
        id: 'k2',
        speaker: 'protagonist',
        text: 'Espera... os dentes dessa chave são idênticos aos da minha casa. Ela ainda está morna.',
        nextNodeId: 'k3',
      },
      k3: {
        id: 'k3',
        speaker: 'narrator',
        text: `Uma etiqueta minúscula diz apenas: "Para acordar ${p} de perto."`,
      },
    };
  }

  if (sceneId === 'clue_sleep_polaroid') {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Debaixo do seu travesseiro há um envelope liso sem selo. Dentro, uma Polaroid recente.',
        effectsOnEnter: {
          addItem: 'sleep_polaroid',
          addFlag: 'found_sleep_polaroid',
          addClue: 'sleep_polaroid',
          obsession: 7,
          distrust: 10,
          escapeReadiness: 12,
        },
        nextNodeId: 's2',
      },
      s2: {
        id: 's2',
        speaker: 'protagonist',
        text: 'É uma foto minha... dormindo nesta cama. Tirada de dentro do quarto às 03:14 da manhã.',
        nextNodeId: 's3',
      },
      s3: {
        id: 's3',
        speaker: 'narrator',
        text: `No verso, escrito a lápis com uma calma terrível: "Você resmunga o nome de outras pessoas às vezes, mas ${y} perdoa."`,
      },
    };
  }

  if (sceneId === 'clue_hospital_note') {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Escondida entre volumes velhos da estante há uma folha rasgada com o timbre de uma clínica psiquiátrica.',
        effectsOnEnter: {
          addItem: 'hospital_note',
          addFlag: 'found_hospital_note',
          addClue: 'hospital_note',
          escapeReadiness: 15,
          obsession: 6,
        },
        nextNodeId: 'h2',
      },
      h2: {
        id: 'h2',
        speaker: 'protagonist',
        text: '"Paciente apresenta fixação severa e recusa aceitar limites afetivos. Recomenda-se afastamento total." E no canto, sublinhado: Código 0414.',
        nextNodeId: 'h3',
      },
      h3: {
        id: 'h3',
        speaker: 'narrator',
        text: '0414 — 14 de abril. O dia em que você se mudou para Sakura-no-Machi. Talvez essa senha abra a gaveta trancada na casa dela.',
      },
    };
  }

  if (sceneId === 'clue_broken_bracelet') {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Meio enterrada na lama à beira do lago do parque há uma pulseira metálica arrebentada.',
        effectsOnEnter: {
          addItem: 'broken_bracelet',
          addFlag: 'found_broken_bracelet',
          addClue: 'broken_bracelet',
          escapeReadiness: 10,
        },
        nextNodeId: 'b2',
      },
      b2: {
        id: 'b2',
        speaker: 'protagonist',
        text: 'As iniciais gravadas foram arranhadas com algo pontiagudo... só sobrou "Aoba — nunca me deixe".',
        nextNodeId: 'b3',
      },
      b3: {
        id: 'b3',
        speaker: 'narrator',
        text: 'Você sente um arrepio na nuca. Alguém esteve exatamente no seu lugar antes de você chegar.',
      },
    };
  }

  if (sceneId === 'clue_calm_tea') {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Você pega uma garrafa gelada de chá verde na prateleira iluminada. Suas mãos param de tremer um pouco.',
        choices: [
          {
            id: 'drink_tea',
            label: 'Beber agora para recuperar a calma (+35 Calma)',
            effects: { addFlag: 'drank_calm_tea_once', addItem: 'calm_tea' },
          },
          {
            id: 'leave_tea',
            label: 'Deixar na geladeira por enquanto',
          },
        ],
      },
    };
  }

  return null;
}
