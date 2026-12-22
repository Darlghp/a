import type { EndingId, LocationId, YandereExpression } from '../types/game';
import type { AfterlifeCategory } from './afterlifeSystem';

/**
 * Sistema de Intimidade Romântica e Obsessiva (Pós-Final)
 * - Fade-to-black cinematográfico
 * - Diálogos um pouco mais explícitos e sensuais
 * - Em "Prisão de Amor" ela é SEMPRE dominante
 * - Aftercare obrigatório
 */

export type IntimateSpotId = 'futon' | 'bath' | 'mirror' | 'rooftop' | 'vinyl';
export type IntimateDynamic = 'dominant' | 'balanced' | 'tender';

export interface IntimateSpotMeta {
  id: IntimateSpotId;
  title: string;
  subtitle: string;
  location: LocationId;
  ambientHex: string;
  fadeHint: string;
  ribbonNote: string;
}

export const INTIMATE_SPOTS: IntimateSpotMeta[] = [
  {
    id: 'futon',
    title: 'Futon / Cama',
    subtitle: 'Travesseiros macios, luz baixa e o cheiro quente da sua pele',
    location: 'yandere_home',
    ambientHex: '#6b1936',
    fadeHint: 'A luz âmbar se apaga devagar enquanto apenas a respiração ofegante dos dois preenche o quarto.',
    ribbonNote: 'Ela enrola a fita vermelha nos seus pulsos com um sorriso possesivo, puxando você para mais perto.',
  },
  {
    id: 'bath',
    title: 'Banho',
    subtitle: 'Vapor quente, pele molhada e gotas escorrendo devagar',
    location: 'yandere_home',
    ambientHex: '#4f3a59',
    fadeHint: 'O espelho embaça completamente sob o vapor enquanto os corpos se encontram sob a água morna.',
    ribbonNote: 'Ela deixa a fita vermelha apoiada na borda, os olhos escuros fixos em você através do vapor.',
  },
  {
    id: 'mirror',
    title: 'Em frente ao espelho',
    subtitle: 'Reflexo suado à meia-luz carmesim',
    location: 'yandere_home',
    ambientHex: '#59162e',
    fadeHint: 'No vidro embaçado, só restam duas silhuetas coladas e ofegantes.',
    ribbonNote: 'Ela passa a fita vermelha pelo seu pescoço com delicadeza perigosa enquanto olha o reflexo de vocês.',
  },
  {
    id: 'rooftop',
    title: 'Telhado à noite',
    subtitle: 'Vento frio contrastando com o calor dos corpos',
    location: 'rooftop',
    ambientHex: '#281838',
    fadeHint: 'Sob o céu estrelado, o casaco dela cobre os dois enquanto a respiração forma névoa no ar frio.',
    ribbonNote: 'As fitas vermelhas da cerca balançam no vento no mesmo ritmo dos gemidos abafados.',
  },
  {
    id: 'vinyl',
    title: 'Depois da vitrola',
    subtitle: 'A música acabou, mas os corpos continuam se movendo juntos',
    location: 'yandere_home',
    ambientHex: '#612131',
    fadeHint: 'O disco chega ao chiado final enquanto vocês dois permanecem colados, ofegantes, no meio da sala.',
    ribbonNote: 'Ela usa a fita vermelha para puxar sua mão até a própria cintura, pressionando os corpos um contra o outro.',
  },
];

export function resolveIntimateDynamic(
  category: AfterlifeCategory,
  bond: number,
  defiance: number
): IntimateDynamic {
  if (category === 'prison') return 'dominant';
  if (defiance >= 48 || bond < 45) return 'dominant';
  if (bond >= 78 && defiance < 28) return 'tender';
  return 'balanced';
}

export const DYNAMIC_LABELS: Record<IntimateDynamic, { label: string; desc: string; color: string }> = {
  dominant: {
    label: 'Dominante',
    desc: 'Ela conduz completamente o ritmo, o silêncio e o momento em que termina.',
    color: '#ff4f7a',
  },
  balanced: {
    label: 'Equilibrada',
    desc: 'Os dois alternam gestos, olhares e carinhos no mesmo compasso.',
    color: '#ff9eb8',
  },
  tender: {
    label: 'Carinhosa / Suave',
    desc: 'Ela busca aprovação com doçura e se entrega completamente ao seu toque.',
    color: '#ffd28a',
  },
};

export interface IntimateStep {
  id: string;
  label: string;
  speaker: 'narrator' | 'yandere' | 'protagonist';
  expression: YandereExpression;
  text: string;
  isFadeToBlack?: boolean;
  fadeCaption?: string;
  fadeBeats?: string[];
}

export interface IntimateSequence {
  spot: IntimateSpotMeta;
  dynamic: IntimateDynamic;
  title: string;
  introSteps: IntimateStep[];
  actions: {
    id: string;
    label: string;
    step: IntimateStep;
    bondDelta: number;
    defianceDelta: number;
    onlyFlexible?: boolean;
  }[];
  aftercareSteps: IntimateStep[];
  pauseStep: IntimateStep;
}

function buildFadeBeats(
  spotId: IntimateSpotId,
  dynamic: IntimateDynamic,
  isPrison: boolean,
  p: string,
  y: string
): string[] {
  const toneLine = isPrison
    ? `Ela controla cada movimento com calma cruel e carinhosa. Segura seus pulsos, dita o ritmo e não permite que você escape do olhar dela nem por um segundo.`
    : dynamic === 'dominant'
    ? `Com firmeza sensual, ${y} guia cada movimento, pressionando o corpo contra o seu e sussurrando no seu ouvido o quanto você é dela.`
    : dynamic === 'tender'
    ? `${y} treme de desejo sob o seu toque, gemendo baixinho e pedindo mais com a voz embargada, completamente entregue.`
    : `Os corpos se movem juntos em perfeita sincronia, beijos molhados, mãos explorando a pele quente e respirações cada vez mais ofegantes.`;

  const spotBeats: Record<IntimateSpotId, [string, string, string]> = {
    futon: [
      `A luz se apaga. O futon cede sob os dois corpos entrelaçados. ${y} se posiciona sobre você, a respiração quente contra sua boca, a fita vermelha apertando levemente os pulsos.`,
      `${toneLine} Beijos profundos e molhados, gemidos abafados contra a pele, o atrito lento e deliberado dos corpos sob o lençol. O tempo desaparece.`,
      `Quando a intensidade finalmente diminui, ela ainda está por cima, ofegante, a testa apoiada na sua, sorrindo daquele jeito doentio e satisfeito.`,
    ],
    bath: [
      `O vapor esconde tudo. A água morna escorre entre os corpos colados. ${y} pressiona você contra a parede molhada, beijando seu pescoço com fome.`,
      `${toneLine} As mãos deslizam sobre a pele molhada, gemidos ecoam baixinho no banheiro fechado, o calor da água misturado ao calor dos corpos.`,
      `Ela descansa a cabeça no seu ombro, ainda tremendo levemente, a respiração irregular contra sua pele molhada.`,
    ],
    mirror: [
      `No reflexo embaçado, você vê ${y} por trás de você, mãos firmes na sua cintura, olhos escuros de desejo. A fita vermelha brilha no pescoço.`,
      `${toneLine} Ela faz questão que você veja tudo no espelho: o jeito que ela te toca, o jeito que seu corpo reage, o sorriso possesivo no rosto dela.`,
      `No final, ela beija sua nuca com carinho obsessivo, ainda olhando para o reflexo de vocês dois.`,
    ],
    rooftop: [
      `O vento frio só faz o calor dos corpos parecer mais intenso. ${y} te puxa para debaixo do casaco dela, as mãos já explorando por baixo da roupa.`,
      `${toneLine} Gemidos abafados contra o pescoço, o frio da noite contrastando com a pele quente, as fitas vermelhas balançando ao ritmo dos movimentos.`,
      `Ela fica abraçada em você por um longo tempo depois, ofegante, recusando-se a se separar.`,
    ],
    vinyl: [
      `A música morre, mas nenhum dos dois para. ${y} te puxa para o chão, a fita vermelha enrolada nos dedos, o corpo já se movendo contra o seu.`,
      `${toneLine} No meio da sala escura, só o som da respiração pesada e do atrito dos corpos. Ela não tira os olhos dos seus nem por um segundo.`,
      `Quando tudo acalma, ela deita sobre seu peito, satisfeita, traçando círculos lentos na sua pele com a ponta da fita vermelha.`,
    ],
  };

  return spotBeats[spotId];
}

export function buildIntimateSequence(params: {
  spotId: IntimateSpotId;
  endingId: EndingId;
  category: AfterlifeCategory;
  bond: number;
  defiance: number;
  protagName: string;
  yandereName: string;
}): IntimateSequence {
  const { spotId, endingId, category, bond, defiance, protagName: p, yandereName: y } = params;
  const spot = INTIMATE_SPOTS.find((s) => s.id === spotId) ?? INTIMATE_SPOTS[0];
  const dynamic = resolveIntimateDynamic(category, bond, defiance);
  const isPrison = category === 'prison';

  const openingLine =
    endingId === 'ate_a_morte'
      ? `“Fecha os olhos, ${p}... eu quero sentir cada reação do seu corpo enquanto te faço meu de novo.”`
      : endingId === 'obsessao'
      ? `“Shhh... relaxa. Hoje eu vou te usar bem devagar, do jeitinho que eu gosto.”`
      : endingId === 'meu_mundo'
      ? `“Fica quietinho... deixa eu cuidar de você até você esquecer que existe mundo lá fora.”`
      : endingId === 'segredo'
      ? `“Ninguém nunca vai saber o que eu faço com você aqui dentro, ${p}... e eu pretendo fazer bastante.”`
      : endingId === 'nunca_longe'
      ? `“Eu esperava por isso o dia inteiro... agora tira a roupa e deixa eu te tocar do jeito que eu quiser.”`
      : endingId === 'verdadeiro'
      ? `“Sem máscaras, ${p}. Hoje eu quero você inteiro... gemendo o meu nome.”`
      : `“Eu estou molhada só de olhar para você desse jeito, ${p}... vem aqui.”`;

  const introSteps: IntimateStep[] = [
    {
      id: 'in_1',
      label: 'Atmosfera',
      speaker: 'narrator',
      expression: 'obsessed',
      text: `${spot.title} — ${spot.subtitle}. O ar está pesado de desejo. ${spot.ribbonNote}`,
    },
    {
      id: 'in_2',
      label: 'Olhar intenso',
      speaker: 'yandere',
      expression: dynamic === 'tender' ? 'shy' : 'obsessed',
      text: isPrison
        ? `${openingLine} E não ouse tentar tomar o controle. Esta noite eu mando em tudo.`
        : openingLine,
    },
  ];

  const actions = [
    {
      id: 'kiss',
      label: 'Beijos profundos e molhados',
      bondDelta: 6,
      defianceDelta: -3,
      step: {
        id: 'act_kiss',
        label: 'Beijos',
        speaker: 'yandere' as const,
        expression: 'obsessed' as const,
        text:
          dynamic === 'dominant'
            ? `Ela puxa seu lábio inferior com os dentes antes de beijar fundo, a língua explorando a sua sem pressa. “Gosto de como você geme dentro da minha boca...”`
            : dynamic === 'tender'
            ? `Ela beija você com fome contida, gemendo baixinho quando suas línguas se encontram. “Me beija mais... por favor, ${p}. Eu preciso.”`
            : `O beijo começa lento e logo se torna molhado e profundo, mãos nos cabelos, corpos se pressionando.`,
      },
    },
    {
      id: 'caress',
      label: 'Mãos explorando o corpo',
      bondDelta: 5,
      defianceDelta: -4,
      step: {
        id: 'act_caress',
        label: 'Carícias sensuais',
        speaker: 'yandere' as const,
        expression: 'obsessed' as const,
        text:
          dynamic === 'dominant'
            ? `As mãos dela deslizam por baixo da sua roupa com posse total, apertando, acariciando, provocando. “Todo esse corpo... é meu. Só meu.”`
            : dynamic === 'tender'
            ? `Ela toca você com desejo e reverência ao mesmo tempo, a respiração ofegante. “Sua pele fica tão quente quando eu te toco assim...”`
            : `As mãos exploram a pele exposta com carinho e fome, traçando caminhos lentos que fazem o corpo reagir.`,
      },
    },
    {
      id: 'eyes',
      label: 'Forçar o olhar',
      bondDelta: 4,
      defianceDelta: isPrison ? 2 : -2,
      step: {
        id: 'act_eyes',
        label: 'Olhar nos olhos',
        speaker: 'yandere' as const,
        expression: 'obsessed' as const,
        text: isPrison
          ? `Ela segura seu queixo com força e obriga você a olhar. “Quero ver sua cara enquanto eu te provoque. Não desvia nem por um segundo.”`
          : dynamic === 'dominant'
          ? `“Olha pra mim enquanto eu te toco... quero ver o momento em que você desiste de resistir.”`
          : `Os olhos dela estão escuros de desejo. Ela não consegue disfarçar o quanto te quer naquele instante.`,
      },
    },
    {
      id: 'ribbon',
      label: 'Usar a fita vermelha',
      bondDelta: 5,
      defianceDelta: 3,
      step: {
        id: 'act_ribbon',
        label: 'Fita vermelha',
        speaker: 'yandere' as const,
        expression: 'obsessed' as const,
        text: isPrison
          ? `Ela amarra seus pulsos com a fita vermelha acima da cabeça, apertando o suficiente para você sentir. “Agora você não vai a lugar nenhum... até eu decidir que terminou.”`
          : `Ela enrola a fita vermelha na sua mão e puxa você para mais perto, o laço servindo como uma corrente suave e possessiva.`,
      },
    },
    {
      id: 'hold',
      label: 'Pressionar os corpos',
      bondDelta: 6,
      defianceDelta: -5,
      step: {
        id: 'act_hold',
        label: 'Corpos colados',
        speaker: 'yandere' as const,
        expression: dynamic === 'tender' ? 'shy' : 'obsessed',
        text:
          dynamic === 'dominant'
            ? `Ela se esfrega lentamente contra você, deixando você sentir exatamente o quanto ela está excitada. “Sente isso? Isso é tudo por sua causa...”`
            : dynamic === 'tender'
            ? `Ela pressiona o corpo inteiro contra o seu, gemendo baixinho no seu ouvido. “Me segura mais forte... eu quero sentir você em todo lugar.”`
            : `Os corpos se encaixam perfeitamente, o atrito lento e deliberado aumentando a tensão entre os dois.`,
      },
    },
    {
      id: 'ask_care',
      label: 'Pedir para ela continuar',
      bondDelta: 4,
      defianceDelta: -2,
      onlyFlexible: true,
      step: {
        id: 'act_ask',
        label: 'Pedir mais',
        speaker: 'protagonist' as const,
        expression: 'shy' as const,
        text: `Você pede, com a voz rouca, que ela não pare. ${y} sorri de um jeito perigoso e satisfeito antes de te dar exatamente o que você pediu.`,
      },
    },
    {
      id: 'intimate_fade',
      label: 'Se entregar ao momento',
      bondDelta: 10,
      defianceDelta: -4,
      step: {
        id: 'act_fade',
        label: 'Intimidade completa',
        speaker: 'narrator' as const,
        expression: 'obsessed' as const,
        isFadeToBlack: true,
        fadeCaption: spot.fadeHint,
        fadeBeats: buildFadeBeats(spotId, dynamic, isPrison, p, y),
        text: `A tensão estoura. Os corpos se movem juntos sob a meia-luz, gemidos abafados, pele quente, a fita vermelha apertando no momento certo. O mundo do lado de fora deixa de existir.`,
      },
    },
  ];

  const aftercareSteps: IntimateStep[] = [
    {
      id: 'ac_1',
      label: 'Aftercare — Cuidado',
      speaker: 'narrator',
      expression: 'happy',
      text: `${y} limpa o suor da sua testa com carinho, ajeita a coberta sobre os dois e permanece colada ao seu corpo, ainda ofegante.`,
    },
    {
      id: 'ac_2',
      label: 'Aftercare — Sussurros',
      speaker: 'yandere',
      expression: dynamic === 'dominant' ? 'obsessed' : 'happy',
      text: isPrison
        ? `“Você foi tão bom pra mim...” Ela beija sua testa e depois sua boca, devagar. “Eu adoro quando você desiste de lutar e só deixa eu te usar. Respira... eu ainda não terminei de cuidar de você.”`
        : `“Você me deixou tão satisfeita, ${p}...” Ela beija seu peito, ouvindo o coração desacelerar. “Eu poderia ficar assim para sempre, sentindo seu corpo quente contra o meu.”`,
    },
    {
      id: 'ac_3',
      label: 'Aftercare — Declaração',
      speaker: 'yandere',
      expression: 'happy',
      text: `Com a fita vermelha ainda enrolada frouxamente no seu pulso, ela sussurra no escuro: “Ninguém nunca vai te tocar do jeito que eu toco... porque você é a minha única pessoa.”`,
    },
  ];

  const pauseStep: IntimateStep = {
    id: 'pause_calm',
    label: 'Pedir para parar',
    speaker: 'yandere',
    expression: 'shy',
    text: isPrison
      ? `Ela para imediatamente, embora o desejo ainda esteja claro no olhar. “Tudo bem... eu permito. Mas não se acostume a mandar em mim.” Ela afrouxa a fita, mas continua abraçada em você.`
      : `“Tudo bem... a gente para.” Ela respira fundo, ajeita a roupa e só segura sua mão em silêncio, respeitando o limite.`,
  };

  return {
    spot,
    dynamic,
    title: `${spot.title} — ${DYNAMIC_LABELS[dynamic].label}`,
    introSteps,
    actions: actions.filter((a) => !a.onlyFlexible || !isPrison),
    aftercareSteps,
    pauseStep,
  };
}
