import type { DialogueChoice, DialogueNode, GameState, PhoneCall } from '../types/game';
import { LOCATIONS, TIME_LABELS } from './world';

/**
 * Rich, branching Yandere psychological interaction hub.
 * Gives players dozens of meaningful choices: gifting, date invites,
 * evidence confrontations, personal questions, boundary-setting,
 * a playable 2-round Truth-or-Dare horror minigame, tactical calming,
 * and silent psychological reading (without exposing raw hidden meters).
 */
export function buildYandereActionHubNodes(state: GameState): Record<string, DialogueNode> {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  const h = state.hidden;
  const locName = LOCATIONS[state.location].name;
  const inv = state.inventory;

  const hasGift =
    inv.includes('calm_tea') ||
    inv.includes('spare_button') ||
    inv.includes('old_photo') ||
    inv.includes('thermos_tea') ||
    inv.includes('duplicate_key');

  const hasEvidence =
    inv.includes('tracker_bug') ||
    inv.includes('duplicate_key') ||
    inv.includes('sleep_polaroid') ||
    inv.includes('hospital_note') ||
    inv.includes('broken_bracelet') ||
    inv.includes('usb_drive') ||
    inv.includes('library_record');

  // Dynamic psychological reading text (NO raw numbers!)
  const obsRead =
    h.obsession >= 82
      ? 'Os olhos dela quase não piscam. A respiração está curta e quente demais — cada movimento seu parece gravado em câmera lenta dentro da cabeça dela.'
      : h.obsession >= 60
      ? 'Ela inclina a cabeça um grau além do natural. O sorriso é bonito, mas os dedos apertam a manga do uniforme até ficarem brancos.'
      : h.obsession >= 35
      ? 'Ela tenta parecer casual, mas copia discretamente a postura dos seus ombros e checa o seu rosto a cada dois segundos.'
      : 'Por fora ela parece só educada e atenta demais — ainda assim, há um brilho fixo nas pupilas quando você pronuncia o nome dela.';

  const jealRead =
    h.jealousy >= 70
      ? 'Toda vez que você menciona outra pessoa ou olha para os lados, o canto da boca dela desce por uma fração de segundo antes de voltar a sorrir.'
      : h.jealousy >= 42
      ? 'Ela fez duas perguntas "inocentes" sobre com quem você almoçou. O tom era doce, mas a pausa antes da resposta foi longa demais.'
      : 'Por enquanto, o ciúme está guardado sob o sorriso gentil — mas ela repara em cada detalhe do seu celular.';

  const distRead =
    h.distrust >= 65
      ? 'Ela desconfia que você está escondendo algo ou planejando sair sem avisar. A voz fica mais grave sempre que você tenta encerrar a conversa.'
      : h.distrust >= 38
      ? 'Há um cálculo silencioso por trás do carinho. Ela pesa cada sílaba sua para saber se está ouvindo a verdade.'
      : 'Ela ainda acredita que você confia nela — o que pode ser tanto uma vantagem quanto uma armadilha.';

  const illRead =
    h.affectionIllusion >= 65
      ? 'Pior: ela parece genuinamente convencida de que vocês dois já pertencem um ao outro pelo resto da vida.'
      : h.affectionIllusion >= 38
      ? 'Ela interpreta qualquer gesto educado seu como um sinal silencioso de que você está finalmente cedendo.'
      : 'Ela ainda está tentando descobrir qual versão dela faz você sorrir mais rápido.';

  const giftChoices: DialogueChoice[] = [
    ...(inv.includes('calm_tea')
      ? [
          {
            id: 'hub_gift_tea',
            label: 'Oferecer o Chá Verde Gelado do Konbini.',
            nextNodeId: 'hub_gift_tea_r',
            effects: {
              obsession: 6,
              jealousy: -12,
              distrust: -10,
              affectionIllusion: 10,
              addFlag: 'gave_yandere_gift',
              setExpression: 'happy' as const,
            },
          },
        ]
      : []),
    ...(inv.includes('spare_button')
      ? [
          {
            id: 'hub_gift_button',
            label: 'Devolver o botão do uniforme que você achou.',
            nextNodeId: 'hub_gift_button_r',
            effects: {
              obsession: 9,
              jealousy: -4,
              affectionIllusion: 8,
              addFlag: 'gave_yandere_gift',
              setExpression: 'shy' as const,
            },
          },
        ]
      : []),
    ...(inv.includes('old_photo')
      ? [
          {
            id: 'hub_gift_photo',
            label: 'Entregar a foto antiga encontrada no parque.',
            nextNodeId: 'hub_gift_photo_r',
            effects: {
              obsession: 12,
              distrust: 14,
              addFlag: 'gave_yandere_gift',
              setExpression: 'hollow' as const,
            },
          },
        ]
      : []),
    ...(inv.includes('thermos_tea')
      ? [
          {
            id: 'hub_gift_thermos',
            label: 'Devolver a garrafa térmica fechada sem beber.',
            nextNodeId: 'hub_gift_thermos_r',
            effects: {
              obsession: 8,
              distrust: 16,
              jealousy: 6,
              addFlag: 'gave_yandere_gift',
              setExpression: 'cold' as const,
            },
          },
        ]
      : []),
    ...(inv.includes('duplicate_key')
      ? [
          {
            id: 'hub_gift_key',
            label: 'Devolver a cópia da chave da sua casa na palma da mão.',
            nextNodeId: 'hub_gift_key_r',
            effects: {
              obsession: 14,
              distrust: 12,
              addFlag: 'gave_yandere_gift',
              setExpression: 'obsessed' as const,
            },
          },
        ]
      : []),
    {
      id: 'hub_gift_empty',
      label: hasGift ? 'Guardar os itens e dizer que traz algo depois.' : 'Dizer que esqueceu de trazer um presente hoje.',
      nextNodeId: 'hub_gift_empty_r',
      effects: {
        obsession: 5,
        affectionIllusion: 4,
        setExpression: 'curious',
      },
    },
    { id: 'hub_gift_back', label: 'Voltar às opções.', nextNodeId: 'hub_start' },
  ];

  const evidenceChoices: DialogueChoice[] = [
    ...(inv.includes('tracker_bug')
      ? [
          {
            id: 'hub_ev_tracker',
            label: 'Colocar o micro-rastreador entre vocês dois.',
            nextNodeId: 'hub_ev_tracker_r',
            effects: { obsession: 10, distrust: 18, setExpression: 'hollow' as const },
          },
        ]
      : []),
    ...(inv.includes('duplicate_key')
      ? [
          {
            id: 'hub_ev_key',
            label: 'Perguntar por que a cópia da sua chave está morna.',
            nextNodeId: 'hub_ev_key_r',
            effects: { obsession: 12, distrust: 15, setExpression: 'obsessed' as const },
          },
        ]
      : []),
    ...(inv.includes('sleep_polaroid')
      ? [
          {
            id: 'hub_ev_polaroid',
            label: 'Mostrar a Polaroid tirada às 03:14 dentro do seu quarto.',
            nextNodeId: 'hub_ev_polaroid_r',
            effects: { obsession: 15, jealousy: 8, distrust: 16, setExpression: 'obsessed' as const },
          },
        ]
      : []),
    ...(inv.includes('hospital_note')
      ? [
          {
            id: 'hub_ev_hosp',
            label: 'Citar o prontuário rasgado e o código 0414.',
            nextNodeId: 'hub_ev_hosp_r',
            effects: { obsession: 13, distrust: 22, jealousy: 10, setExpression: 'hollow' as const },
          },
        ]
      : []),
    ...(inv.includes('broken_bracelet')
      ? [
          {
            id: 'hub_ev_bracelet',
            label: 'Segurar a pulseira quebrada de Aoba na altura do rosto dela.',
            nextNodeId: 'hub_ev_bracelet_r',
            effects: { obsession: 16, jealousy: 18, distrust: 20, setExpression: 'jealous' as const },
          },
        ]
      : []),
    ...(inv.includes('usb_drive')
      ? [
          {
            id: 'hub_ev_usb',
            label: 'Dizer que viu tudo o que estava no pendrive preto.',
            nextNodeId: 'hub_ev_usb_r',
            effects: { obsession: 18, distrust: 24, affectionIllusion: 6, setExpression: 'obsessed' as const },
          },
        ]
      : []),
    ...(inv.includes('library_record')
      ? [
          {
            id: 'hub_ev_lib',
            label: 'Questionar a transferência abrupta registrada na Biblioteca.',
            nextNodeId: 'hub_ev_lib_r',
            effects: { obsession: 10, distrust: 14, setExpression: 'cold' as const },
          },
        ]
      : []),
    {
      id: 'hub_ev_bluff',
      label: hasEvidence ? 'Recuar antes de mostrar qualquer coisa.' : 'Blefar: “Eu sei o que você anda escondendo.”',
      nextNodeId: 'hub_ev_bluff_r',
      effects: { distrust: 11, obsession: 6, setExpression: 'cold' },
    },
    { id: 'hub_ev_back', label: 'Voltar às opções.', nextNodeId: 'hub_start' },
  ];

  return {
    hub_start: {
      id: 'hub_start',
      speaker: 'yandere',
      expression: h.obsession >= 70 ? 'obsessed' : h.jealousy >= 65 ? 'jealous' : 'cute',
      text:
        h.obsession >= 75
          ? `Você ainda quer conversar aqui em ${locName}, ${p}? Pode pedir o que quiser. Quando você olha para mim desse jeito, eu esqueço até de respirar.`
          : `Fico feliz que não tenha saído correndo ainda, ${p}. O que você quer fazer comigo agora?`,
      choices: [
        {
          id: 'hub_go_gift',
          label: hasGift ? 'Dar um presente ou devolver um objeto' : 'Falar sobre presentes',
          nextNodeId: 'hub_gift',
        },
        {
          id: 'hub_go_date',
          label: 'Convidar para um encontro / ir a outro lugar juntos',
          nextNodeId: 'hub_date',
        },
        {
          id: 'hub_go_ev',
          label: hasEvidence ? 'Confrontar mostrando uma prova concreta' : 'Testar uma acusação / blefar',
          nextNodeId: 'hub_evidence',
        },
        {
          id: 'hub_go_ask',
          label: 'Fazer perguntas pessoais e testar a máscara dela',
          nextNodeId: 'hub_ask',
        },
        {
          id: 'hub_go_td',
          label: 'Jogar “Verdade ou Consequência” com ela',
          nextNodeId: 'hub_td_intro',
          effects: { addFlag: 'played_truth_dare', obsession: 7, setExpression: 'curious' },
        },
        {
          id: 'hub_go_limit',
          label: 'Impor limites ou desafiá-la de frente',
          nextNodeId: 'hub_limit',
        },
        {
          id: 'hub_go_calm',
          label: 'Acalmar / manipular o humor dela',
          nextNodeId: 'hub_calm',
        },
        {
          id: 'hub_go_read',
          label: 'Analisar a atitude e linguagem corporal em silêncio',
          nextNodeId: 'hub_read',
        },
        {
          id: 'hub_go_moments',
          label: 'Momentos a dois: segurar a mão, elogiar, fones, passado e celular dela',
          nextNodeId: 'hub_moments',
        },
        {
          id: 'hub_go_obsess_talk',
          label: 'Conversas sombrias: obsessão, promessas e noites sem dormir',
          nextNodeId: 'hub_obsess_talk',
        },
        { id: 'hub_leave', label: 'Afastar-se em silêncio por enquanto.', effects: { distrust: 2 } },
      ],
    },

    // --- GIFT BRANCH ---
    hub_gift: {
      id: 'hub_gift',
      speaker: 'narrator',
      text: 'Você leva a mão à mochila enquanto o olhar dela desce imediatamente para acompanhar cada dedo seu.',
      choices: giftChoices,
    },
    hub_gift_tea_r: {
      id: 'hub_gift_tea_r',
      speaker: 'yandere',
      expression: 'happy',
      text: `Você comprou isso pensando em mim...? Espera, não se mexe. Eu vou guardar a lata vazia depois que beber. Vai ficar ao lado da escova de dentes que você esqueceu ano passado.`,
      nextNodeId: 'hub_gift_tea_r2',
    },
    hub_gift_tea_r2: {
      id: 'hub_gift_tea_r2',
      speaker: 'narrator',
      text: 'Ela sorri com uma doçura quase infantil e os ombros relaxam. Por um instante, a tensão dela cai — embora você tenha acabado de alimentar uma nova fixação.',
      nextNodeId: 'hub_start',
    },
    hub_gift_button_r: {
      id: 'hub_gift_button_r',
      speaker: 'yandere',
      expression: 'shy',
      text: `O meu botão... você guardou no bolso esse tempo todo? Que bobo, ${p}. Você também coleciona pedaços de mim sem perceber.`,
      nextNodeId: 'hub_start',
    },
    hub_gift_photo_r: {
      id: 'hub_gift_photo_r',
      speaker: 'yandere',
      expression: 'hollow',
      text: 'Onde você encontrou isso? ...Não importa. O papel está um pouco amassado na parte onde ele está sorrindo. Ainda bem que você me deu — eu já sei exatamente o que recortar.',
      nextNodeId: 'hub_start',
    },
    hub_gift_thermos_r: {
      id: 'hub_gift_thermos_r',
      speaker: 'yandere',
      expression: 'cold',
      text: `Ainda está cheia, ${p}. Você não deu nem um gole. Tem medo do que eu coloquei aí dentro, ou só não confia na única pessoa que cozinha para você?`,
      nextNodeId: 'hub_start',
    },
    hub_gift_key_r: {
      id: 'hub_gift_key_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Que fofo... você realmente achou que eu só mandei fazer uma cópia? Fica com essa então. Assim a gente sempre entra e sai de casa combinando.',
      nextNodeId: 'hub_start',
    },
    hub_gift_empty_r: {
      id: 'hub_gift_empty_r',
      speaker: 'yandere',
      expression: 'curious',
      text: `Não precisa gastar dinheiro comigo, ${p}. Eu já tenho quase tudo o que eu quero. Só falta a parte em que você para de olhar para os lados.`,
      nextNodeId: 'hub_start',
    },

    // --- DATE / MOVE TOGETHER BRANCH ---
    hub_date: {
      id: 'hub_date',
      speaker: 'yandere',
      expression: 'happy',
      text: 'Um convite vindo da sua própria boca? Estou tentando não gritar de alegria no meio do lugar. Para onde você quer me levar?',
      choices: [
        {
          id: 'hub_date_street',
          label: 'Caminhar juntos pela Rua Sakura.',
          nextNodeId: 'hub_date_street_r',
          moveTo: 'street',
          advanceTime: true,
          effects: { obsession: 6, jealousy: -10, affectionIllusion: 10, setExpression: 'happy' },
        },
        {
          id: 'hub_date_park',
          label: 'Sentar em um banco no Parque das Cerejeiras.',
          nextNodeId: 'hub_date_park_r',
          moveTo: 'park',
          advanceTime: true,
          effects: { obsession: 8, jealousy: -8, distrust: -6, affectionIllusion: 12, setExpression: 'shy' },
        },
        {
          id: 'hub_date_roof',
          label: 'Subir ao Telhado da Escola para ficar a sós.',
          nextNodeId: 'hub_date_roof_r',
          moveTo: 'rooftop',
          advanceTime: true,
          effects: { obsession: 12, affectionIllusion: 14, jealousy: -6, setExpression: 'obsessed' },
        },
        { id: 'hub_date_back', label: 'Deixar para outra hora.', nextNodeId: 'hub_start' },
      ],
    },
    hub_date_street_r: {
      id: 'hub_date_street_r',
      speaker: 'yandere',
      expression: 'happy',
      text: `Viu como as luzes ficam bonitas quando andamos lado a lado? As pessoas estão olhando para a gente... assim todo mundo finalmente entende que você já tem dona.`,
    },
    hub_date_park_r: {
      id: 'hub_date_park_r',
      speaker: 'yandere',
      expression: 'shy',
      text: `Se você encostar a cabeça no meu ombro agora, ${p}, eu prometo deixar você ir para casa antes da meia-noite. Talvez... dependendo do quanto você tremer.`,
    },
    hub_date_roof_r: {
      id: 'hub_date_roof_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Aqui em cima ninguém ouve a gente, né? O vento abafa tudo. Se eu fechar aquela porta por dentro com o meu cadeado, o resto do mundo simplesmente deixa de existir.',
    },

    // --- EVIDENCE CONFRONTATION BRANCH ---
    hub_evidence: {
      id: 'hub_evidence',
      speaker: 'narrator',
      text: 'O ar esfria entre vocês. O sorriso dela não some — ele só perde a temperatura.',
      choices: evidenceChoices,
    },
    hub_ev_tracker_r: {
      id: 'hub_ev_tracker_r',
      speaker: 'yandere',
      expression: 'hollow',
      text: 'Você rasgou o forro da mochila só para arrancar o meu presente? Que ingratidão... eu coloquei aí porque semana passada um carro parou na sua esquina e você nem percebeu.',
      nextNodeId: 'hub_ev_tracker_r2',
    },
    hub_ev_tracker_r2: {
      id: 'hub_ev_tracker_r2',
      speaker: 'yandere',
      expression: 'cold',
      text: 'Mas pode ficar tranquilo. Eu não preciso mais de bateria para adivinhar em qual sala você respira mais rápido.',
      nextNodeId: 'hub_start',
    },
    hub_ev_key_r: {
      id: 'hub_ev_key_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Está morna porque estava perto do meu peito, ${p}. Você dorme de boca aberta quando chove e sempre deixa a luz do corredor acesa. Alguém precisava cuidar de você.`,
      nextNodeId: 'hub_start',
    },
    hub_ev_polaroid_r: {
      id: 'hub_ev_polaroid_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Ei, não amassa essa! Eu esperei duas horas no escuro só para pegar o ângulo certo da lua no seu rosto. Você fica tão calmo quando não pode me olhar de volta...',
      nextNodeId: 'hub_start',
    },
    hub_ev_hosp_r: {
      id: 'hub_ev_hosp_r',
      speaker: 'yandere',
      expression: 'hollow',
      text: 'Quem deixou você chegar perto daquelas pastas? Médicos não entendem amor. Eles só escrevem palavras feias porque ninguém nunca amou eles de verdade.',
      nextNodeId: 'hub_ev_hosp_r2',
    },
    hub_ev_hosp_r2: {
      id: 'hub_ev_hosp_r2',
      speaker: 'yandere',
      expression: 'cold',
      text: `E sobre o número 0414... eu nunca esqueci o dia em que te vi. Que pena que você precisou ler um papel rasgado para lembrar.`,
      nextNodeId: 'hub_start',
    },
    hub_ev_bracelet_r: {
      id: 'hub_ev_bracelet_r',
      speaker: 'yandere',
      expression: 'jealous',
      text: 'Tira isso da minha frente. Agora.',
      nextNodeId: 'hub_ev_bracelet_r2',
    },
    hub_ev_bracelet_r2: {
      id: 'hub_ev_bracelet_r2',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Aoba era um rascunho mal feito. Ele mentiu e tentou comprar uma passagem sem mim. Eu espero que você não esteja pensando em repetir a cena do lago.',
      nextNodeId: 'hub_start',
    },
    hub_ev_usb_r: {
      id: 'hub_ev_usb_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Então você ouviu todas as gravações...? Até a que eu fiz sussurrando seu nome enquanto você dormia? Eu estava morrendo de vergonha de te mostrar... mas agora você sabe que ninguém no universo te conhece como eu.`,
      nextNodeId: 'hub_start',
    },
    hub_ev_lib_r: {
      id: 'hub_ev_lib_r',
      speaker: 'yandere',
      expression: 'cold',
      text: 'Foi a Mei que te deu esse arquivo, não foi? Ela é tão boazinha para alguém que quase nunca olha por cima do ombro quando volta para casa sozinha.',
      nextNodeId: 'hub_start',
    },
    hub_ev_bluff_r: {
      id: 'hub_ev_bluff_r',
      speaker: 'yandere',
      expression: 'cold',
      text: `Sabe mesmo, ${p}? Então me conta em voz alta. Ou você está só tentando medir até onde o meu sorriso aguenta antes de rachar?`,
      nextNodeId: 'hub_start',
    },

    // --- PERSONAL QUESTIONS BRANCH ---
    hub_ask: {
      id: 'hub_ask',
      speaker: 'yandere',
      expression: 'curious',
      text: 'Pode perguntar qualquer coisa. Eu adoro quando você quer saber mais sobre mim.',
      choices: [
        {
          id: 'hub_ask_family',
          label: '“Onde estão os seus pais? A sua casa é sempre tão quieta.”',
          nextNodeId: 'hub_ask_family_r',
          effects: { obsession: 5, distrust: 6, setExpression: 'hollow' },
        },
        {
          id: 'hub_ask_aoba',
          label: '“O que você sente quando lembra do seu colégio antigo?”',
          nextNodeId: 'hub_ask_aoba_r',
          effects: { jealousy: 9, distrust: 10, obsession: 6, setExpression: 'cold' },
        },
        {
          id: 'hub_ask_night',
          label: '“Por que você fica acordada me observando de madrugada?”',
          nextNodeId: 'hub_ask_night_r',
          effects: { obsession: 11, affectionIllusion: 6, setExpression: 'obsessed' },
        },
        {
          id: 'hub_ask_future',
          label: '“Como você imagina nós dois daqui a cinco anos?”',
          nextNodeId: 'hub_ask_future_r',
          effects: { obsession: 10, affectionIllusion: 12, jealousy: -5, setExpression: 'happy' },
        },
        {
          id: 'hub_ask_voice',
          label: '“Por que a sua voz muda quando o corredor fica vazio?”',
          nextNodeId: 'hub_ask_voice_r',
          effects: { obsession: 8, distrust: 8, setExpression: 'obsessed' },
        },
        {
          id: 'hub_ask_fear',
          label: '“Do que exatamente você tem mais medo?”',
          nextNodeId: 'hub_ask_fear_r',
          effects: { obsession: 9, affectionIllusion: 7, setExpression: 'hollow' },
        },
        { id: 'hub_ask_back', label: 'Voltar às opções.', nextNodeId: 'hub_start' },
      ],
    },
    hub_ask_family_r: {
      id: 'hub_ask_family_r',
      speaker: 'yandere',
      expression: 'hollow',
      text: 'Eles viajam a trabalho o ano inteiro. Dizem que eu sou "independente demais" para a minha idade. No fundo, eu acho que eles só não gostavam do jeito que eu arrumava as fotos na parede.',
      nextNodeId: 'hub_start',
    },
    hub_ask_aoba_r: {
      id: 'hub_ask_aoba_r',
      speaker: 'yandere',
      expression: 'cold',
      text: 'Silêncio. Poeira. E a sensação nojenta de ter dado tudo para alguém que fechou a porta na minha cara. Mas com você é diferente — você não é covarde como ele.',
      nextNodeId: 'hub_start',
    },
    hub_ask_night_r: {
      id: 'hub_ask_night_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Porque de madrugada você não usa máscaras, não ri para o Kenji e não finge que não percebe quando eu estou olhando. O seu quarto escuro é a versão mais honesta de você.',
      nextNodeId: 'hub_start',
    },
    hub_ask_future_r: {
      id: 'hub_ask_future_r',
      speaker: 'yandere',
      expression: 'happy',
      text: 'Uma casa pequena, sem vizinhos intrometidos, janelas viradas para dentro e nenhum alarme no seu celular. Você não vai precisar trabalhar nem sair na chuva. Eu cuido de tudo.',
      nextNodeId: 'hub_start',
    },
    hub_ask_voice_r: {
      id: 'hub_ask_voice_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Você reparou nisso...? Quando não tem ninguém olhando, eu não preciso mais desperdiçar energia fingindo ser só “fofa”. Com você, ${p}, eu gosto de falar com a minha voz de verdade — bem perto do seu ouvido.`,
      nextNodeId: 'hub_start',
    },
    hub_ask_fear_r: {
      id: 'hub_ask_fear_r',
      speaker: 'yandere',
      expression: 'hollow',
      text: `Eu tenho medo de acordar um dia, chamar o seu nome duas vezes e ouvir só o eco da parede. Só de imaginar alguém ocupando o meu lugar ao seu lado, as minhas mãos começam a tremer.`,
      nextNodeId: 'hub_start',
    },

    // --- PLAYABLE TRUTH OR DARE HORROR MINIGAME ---
    hub_td_intro: {
      id: 'hub_td_intro',
      speaker: 'yandere',
      expression: 'happy',
      text: 'Verdade ou Consequência?! Isso vai ser maravilhoso! Regras simples: você responde primeiro... e eu prometo não mentir na minha vez.',
      choices: [
        {
          id: 'hub_td_truth1',
          label: 'Escolher Verdade (Rodada 1).',
          nextNodeId: 'hub_td_r1_truth',
          effects: { obsession: 5, distrust: -2 },
        },
        {
          id: 'hub_td_dare1',
          label: 'Escolher Consequência (Rodada 1).',
          nextNodeId: 'hub_td_r1_dare',
          effects: { obsession: 8, affectionIllusion: 6 },
        },
      ],
    },
    hub_td_r1_truth: {
      id: 'hub_td_r1_truth',
      speaker: 'yandere',
      expression: 'curious',
      text: `Então fala olhando nos meus olhos, ${p}: se um dia você acordasse e o Kenji nunca mais voltasse para a escola... você ia sentir falta dele mais do que de mim?`,
      choices: [
        {
          id: 'hub_td_t1_a',
          label: '“Você vem primeiro, claro que sim.”',
          nextNodeId: 'hub_td_r2',
          effects: { obsession: 9, jealousy: -10, affectionIllusion: 12, isolationScore: 8, setExpression: 'happy' },
        },
        {
          id: 'hub_td_t1_b',
          label: '“Eu sentiria falta dos meus amigos. Por que perguntou isso?”',
          nextNodeId: 'hub_td_r2_tense',
          effects: { jealousy: 16, distrust: 10, obsession: 6, setExpression: 'jealous' },
        },
        {
          id: 'hub_td_t1_c',
          label: '“Depende do motivo pelo qual ele sumiu.”',
          nextNodeId: 'hub_td_r2_tense',
          effects: { distrust: 14, obsession: 8, setExpression: 'cold' },
        },
      ],
    },
    hub_td_r1_dare: {
      id: 'hub_td_r1_dare',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Te desafio a ficar parado enquanto eu seguro o seu pulso por cinco segundos. Quero contar se a sua batida acelera por carinho ou por medo.`,
      choices: [
        {
          id: 'hub_td_d1_a',
          label: 'Estender a mão sem tremer.',
          nextNodeId: 'hub_td_r2',
          effects: { obsession: 11, affectionIllusion: 10, distrust: -8, setExpression: 'obsessed' },
        },
        {
          id: 'hub_td_d1_b',
          label: 'Puxar o braço de volta na hora.',
          nextNodeId: 'hub_td_r2_tense',
          effects: { jealousy: 10, distrust: 12, obsession: 7, setExpression: 'hollow' },
        },
      ],
    },
    hub_td_r2: {
      id: 'hub_td_r2',
      speaker: 'yandere',
      expression: 'happy',
      text: 'Que delícia jogar com você! Agora é a minha vez — você quer me fazer uma pergunta ou me dar uma ordem?',
      choices: [
        {
          id: 'hub_td_r2_ask',
          label: 'Verdade: “O que existe no porão ou na gaveta da sua casa?”',
          nextNodeId: 'hub_td_end_truth',
          effects: { obsession: 6, distrust: 8, addClue: 'corkboard_hint', setExpression: 'shy' },
        },
        {
          id: 'hub_td_r2_dare',
          label: 'Consequência: “Fique três passos atrás e não me siga hoje.”',
          nextNodeId: 'hub_td_end_dare',
          effects: { jealousy: 6, distrust: 6, escapeReadiness: 6, setExpression: 'cold' },
        },
      ],
    },
    hub_td_r2_tense: {
      id: 'hub_td_r2_tense',
      speaker: 'yandere',
      expression: 'cold',
      text: 'Hmm... não era essa a resposta que eu queria ouvir. Ainda assim, prometi uma rodada minha. Escolhe rápido antes que eu perca a paciência.',
      choices: [
        {
          id: 'hub_td_r2t_ask',
          label: 'Verdade: “Você já fez isso com alguém antes de mim?”',
          nextNodeId: 'hub_td_end_truth',
          effects: { distrust: 12, obsession: 9, setExpression: 'hollow' },
        },
        {
          id: 'hub_td_r2t_dare',
          label: 'Consequência: “Apague minhas fotos do seu celular agora.”',
          nextNodeId: 'hub_td_end_dare',
          effects: { distrust: 14, jealousy: 12, obsession: 10, setExpression: 'obsessed' },
        },
      ],
    },
    hub_td_end_truth: {
      id: 'hub_td_end_truth',
      speaker: 'yandere',
      expression: 'hollow',
      text: `Minha verdade? Tudo o que eu guardo trancado tem o seu cheiro, o seu nome e uma data: 0414. E eu nunca apago uma memória que me faz sentir viva.`,
      nextNodeId: 'hub_start',
    },
    hub_td_end_dare: {
      id: 'hub_td_end_dare',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Consequência aceita... só por hoje. Mas lembra que cada passo que eu dou para trás hoje vira dois passos para frente quando as luzes se apagarem.`,
      nextNodeId: 'hub_start',
    },

    // --- LIMITS / CHALLENGE BRANCH ---
    hub_limit: {
      id: 'hub_limit',
      speaker: 'yandere',
      expression: 'cold',
      text: 'Você fechou o rosto de repente. Vai me dar um sermão?',
      choices: [
        {
          id: 'hub_lim_space',
          label: '“Eu preciso de espaço. Pare de aparecer em todo lugar.”',
          nextNodeId: 'hub_lim_space_r',
          effects: { obsession: 9, jealousy: 10, distrust: 12, setExpression: 'hollow' },
        },
        {
          id: 'hub_lim_fear',
          label: '“Sendo sincero... você está me dando medo.”',
          nextNodeId: 'hub_lim_fear_r',
          effects: { obsession: 14, affectionIllusion: -4, distrust: 6, setExpression: 'obsessed' },
        },
        {
          id: 'hub_lim_police',
          label: '“Se continuar assim, eu vou falar com o Oficial Sato.”',
          nextNodeId: 'hub_lim_police_r',
          effects: { jealousy: 14, distrust: 22, obsession: 12, setExpression: 'cold' },
        },
        { id: 'hub_lim_back', label: 'Mudar de assunto.', nextNodeId: 'hub_start' },
      ],
    },
    hub_lim_space_r: {
      id: 'hub_lim_space_r',
      speaker: 'yandere',
      expression: 'hollow',
      text: `Espaço... é isso que as pessoas dizem antes de sumir, ${p}. Todo mundo que pediu espaço para mim nunca mais respondeu as minhas mensagens. Eu prefiro ficar sufocando você aqui perto.`,
      nextNodeId: 'hub_start',
    },
    hub_lim_fear_r: {
      id: 'hub_lim_fear_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Medo? Não chora nem foge... sabia que o coração acelerado por medo libera exatamente a mesma adrenalina que o amor? Você só está confuso sobre o que está sentindo por mim.',
      nextNodeId: 'hub_start',
    },
    hub_lim_police_r: {
      id: 'hub_lim_police_r',
      speaker: 'yandere',
      expression: 'cold',
      text: 'O Oficial Sato? Aquele homem gentil que anda sozinho na Rua Sakura às nove da noite? Pode falar com ele. Só não reclama depois se ninguém mais atender o seu telefone.',
      nextNodeId: 'hub_start',
    },

    // --- CALM / MANIPULATE BRANCH ---
    hub_calm: {
      id: 'hub_calm',
      speaker: 'narrator',
      text: 'Você baixa o tom de voz. Às vezes a única forma de ganhar tempo em Sakura-no-Machi é entrar por alguns minutos na fantasia dela.',
      choices: [
        {
          id: 'hub_calm_smile',
          label: 'Sorrir e elogiar o quanto ela se preocupa com você.',
          nextNodeId: 'hub_calm_r1',
          effects: { obsession: 6, jealousy: -14, distrust: -12, affectionIllusion: 12, setExpression: 'happy' },
        },
        {
          id: 'hub_calm_promise',
          label: 'Prometer que não vai sumir hoje e pedir para ela descansar.',
          nextNodeId: 'hub_calm_r2',
          effects: { obsession: 5, jealousy: -8, distrust: -10, escapeReadiness: 5, setExpression: 'shy' },
        },
        {
          id: 'hub_calm_deflect',
          label: 'Dizer que o Kenji é só um colega irritante que não significa nada.',
          nextNodeId: 'hub_calm_r3',
          effects: { jealousy: -18, obsession: 8, isolationScore: 9, affectionIllusion: 8, setExpression: 'cute' },
        },
        { id: 'hub_calm_back', label: 'Voltar às opções.', nextNodeId: 'hub_start' },
      ],
    },
    hub_calm_r1: {
      id: 'hub_calm_r1',
      speaker: 'yandere',
      expression: 'happy',
      text: 'Viu? Não é difícil admitir quando você se sente seguro comigo. Prometo ser a garota mais boazinha da escola inteira hoje.',
      nextNodeId: 'hub_start',
    },
    hub_calm_r2: {
      id: 'hub_calm_r2',
      speaker: 'yandere',
      expression: 'shy',
      text: 'Vou tentar dormir um pouquinho... mas se o meu celular não receber um "boa noite" seu às onze, eu vou direto bater na sua janela.',
      nextNodeId: 'hub_start',
    },
    hub_calm_r3: {
      id: 'hub_calm_r3',
      speaker: 'yandere',
      expression: 'cute',
      text: 'Sério mesmo? Ah, que alívio... eu quase fiz uma besteira hoje cedo no armário dele. Ainda bem que você me falou a verdade.',
      nextNodeId: 'hub_start',
    },

    // --- SILENT PSYCHOLOGICAL READING (NO RAW NUMBERS) ---
    hub_read: {
      id: 'hub_read',
      speaker: 'narrator',
      text: `${obsRead}\n\n${jealRead}`,
      nextNodeId: 'hub_read_2',
    },
    hub_read_2: {
      id: 'hub_read_2',
      speaker: 'narrator',
      text: `${distRead}\n\n${illRead}`,
      nextNodeId: 'hub_start',
    },

    // --- MOMENTS, INTIMACY, APPEARANCE & RELATIONSHIP HISTORY ---
    hub_moments: {
      id: 'hub_moments',
      speaker: 'yandere',
      expression: h.affectionIllusion >= 55 ? 'shy' : 'cute',
      text: `Um momento só nosso, ${p}? Não me provoca assim senão eu não vou mais conseguir fingir normalidade perto das outras pessoas.`,
      choices: [
        {
          id: 'hub_mom_hand',
          label: 'Segurar a mão dela devagar por alguns segundos.',
          nextNodeId: 'hub_mom_hand_r',
          effects: { obsession: 10, jealousy: -10, affectionIllusion: 14, setExpression: 'obsessed' },
        },
        {
          id: 'hub_mom_comp',
          label: 'Elogiar o cabelo e a roupa dela hoje.',
          nextNodeId: 'hub_mom_comp_r',
          effects: { obsession: 6, jealousy: -8, distrust: -6, affectionIllusion: 10, setExpression: 'happy' },
        },
        {
          id: 'hub_mom_music',
          label: 'Oferecer um lado do seu fone de ouvido para ouvir música juntos.',
          nextNodeId: 'hub_mom_music_r',
          effects: { obsession: 8, jealousy: -12, distrust: -8, affectionIllusion: 12, setExpression: 'shy' },
        },
        {
          id: 'hub_mom_phone',
          label: 'Pedir para ver o celular dela por um minuto.',
          nextNodeId: 'hub_mom_phone_r',
          effects: { obsession: 9, distrust: 18, jealousy: 8, setExpression: 'cold' },
        },
        {
          id: 'hub_mom_jealous',
          label: 'Testar ciúmes: “A Mei foi bem gentil comigo hoje.”',
          nextNodeId: 'hub_mom_jealous_r',
          effects: { jealousy: 20, obsession: 8, distrust: 8, setExpression: 'jealous' },
        },
        {
          id: 'hub_mom_origin',
          label: 'Lembrar de como vocês dois se conheceram.',
          nextNodeId: 'hub_mom_origin_r',
          effects: { obsession: 9, affectionIllusion: 8, setExpression: 'shy' },
        },
        {
          id: 'hub_mom_future',
          label: 'Perguntar o que ela planeja para depois da formatura.',
          nextNodeId: 'hub_mom_future_r',
          effects: { obsession: 8, affectionIllusion: 10, setExpression: 'happy' },
        },
        {
          id: 'hub_mom_dreams',
          label: 'Contar sobre um pesadelo que você teve esta semana.',
          nextNodeId: 'hub_mom_dreams_r',
          effects: { obsession: 9, distrust: -5, setExpression: 'shy' },
        },
        {
          id: 'hub_mom_scent',
          label: 'Comentar que o perfume dela lembra flores de cerejeira.',
          nextNodeId: 'hub_mom_scent_r',
          effects: { obsession: 7, jealousy: -8, affectionIllusion: 9, setExpression: 'happy' },
        },
        { id: 'hub_mom_back', label: 'Voltar às opções.', nextNodeId: 'hub_start' },
      ],
    },
    hub_mom_hand_r: {
      id: 'hub_mom_hand_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `A sua mão está gelada... ou a minha que está fervendo? ${p}, se eu entrelaçar os dedos assim, você ainda teria coragem de puxar para trás?`,
      nextNodeId: 'hub_start',
    },
    hub_mom_comp_r: {
      id: 'hub_mom_comp_r',
      speaker: 'yandere',
      expression: 'happy',
      text: `Você reparou mesmo?! Eu passei quarenta minutos arrumando o meu cabelo estilo ${state.yandere.hairStyle === 'long' ? 'longo' : state.yandere.hairStyle === 'twintails' ? 'maria-chiquinha' : state.yandere.hairStyle === 'ponytail' ? 'rabo de cavalo' : state.yandere.hairStyle === 'bob' ? 'chanel' : 'especial'} só para ver o seu olho brilhar quando me encarar!`,
      nextNodeId: 'hub_start',
    },
    hub_mom_music_r: {
      id: 'hub_mom_music_r',
      speaker: 'narrator',
      text: `Ela encosta a testa bem perto da sua para dividir o cabo do fone. Durante o refrão inteiro, você percebe que ela quase não pisca — apenas decora a batida junto com o seu pulso.`,
      nextNodeId: 'hub_start',
    },
    hub_mom_phone_r: {
      id: 'hub_mom_phone_r',
      speaker: 'yandere',
      expression: 'cold',
      text: 'Meu celular? Claro, você pode ver... assim que eu apagar uma pasta de duzentas fotos que ainda não estão na ordem cronológica certa do seu dia.',
      nextNodeId: 'hub_start',
    },
    hub_mom_jealous_r: {
      id: 'hub_mom_jealous_r',
      speaker: 'yandere',
      expression: 'jealous',
      text: `Que legal que a Mei foi gentil... ela tem um sorriso bonito mesmo, né? Pena que ela fala demais com quem já tem compromisso comigo. Acho que vou devolver o livro atrasado dela pessoalmente hoje.`,
      nextNodeId: 'hub_start',
    },
    hub_mom_origin_r: {
      id: 'hub_mom_origin_r',
      speaker: 'yandere',
      expression: 'shy',
      text:
        state.relationship === 'childhood'
          ? `A gente dividia o mesmo guarda-chuva antes mesmo de saber escrever direito, ${p}. Você prometeu que eu nunca mais ia ficar sozinha na chuva.`
          : state.relationship === 'exes'
          ? `Quando você terminou comigo, eu achei que o ar ia acabar. Mas ainda bem que você voltou para conversar — o nosso capítulo ainda não acabou.`
          : state.relationship === 'admirer'
          ? `Eu te observava da segunda fileira há meses antes de criar coragem para falar “oi”. Cada bilhete seu que caía no chão eu guardava em um envelope.`
          : state.relationship === 'classmates'
          ? `A primeira vez que você me emprestou uma caneta na sala 2-B, eu ainda tenho ela guardada no estojo. A tinta acabou faz tempo.`
          : `Você achou que foi só um encontro de acaso na Rua Sakura, né? Pois é... os melhores começos sempre parecem inocentes.`,
      nextNodeId: 'hub_start',
    },
    hub_mom_future_r: {
      id: 'hub_mom_future_r',
      speaker: 'yandere',
      expression: 'happy',
      text: `Depois da formatura? Um apartamento silencioso no último andar, duas xícaras iguais na pia e nenhum motivo para você precisar morar longe de mim nunca mais.`,
      nextNodeId: 'hub_start',
    },
    hub_mom_dreams_r: {
      id: 'hub_mom_dreams_r',
      speaker: 'yandere',
      expression: 'shy',
      text: `Você teve pesadelo sozinho? Da próxima vez não tenta dormir com a luz apagada... eu fico acordada na cadeira ao lado da sua janela espantando tudo o que te assusta.`,
      nextNodeId: 'hub_start',
    },
    hub_mom_scent_r: {
      id: 'hub_mom_scent_r',
      speaker: 'yandere',
      expression: 'happy',
      text: `Você sentiu de longe? Eu escolhi exatamente esse sabonete porque da primeira vez que você passou perto do armário, olhou duas vezes para a flor da minha fita.`,
      nextNodeId: 'hub_start',
    },

    // --- DEEP OBSESSIVE CONVERSATION BRANCH ---
    hub_obsess_talk: {
      id: 'hub_obsess_talk',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Quando você fala baixo assim comigo, ${p}, parece até que só existem as nossas duas sombras no corredor inteiro. O que você quer ouvir sem máscara?`,
      choices: [
        {
          id: 'obs_sleep_watch',
          label: '“Você dorme ou só fica esperando eu piscar?”',
          nextNodeId: 'obs_sleep_watch_r',
          effects: { obsession: 11, affectionIllusion: 8, setExpression: 'obsessed' },
        },
        {
          id: 'obs_possession',
          label: '“O que eu sou para você, de verdade?”',
          nextNodeId: 'obs_possession_r',
          effects: { obsession: 14, affectionIllusion: 10, setExpression: 'obsessed' },
        },
        {
          id: 'obs_alone_world',
          label: '“Se o mundo acabasse hoje, você ainda ficaria sorrindo?”',
          nextNodeId: 'obs_alone_world_r',
          effects: { obsession: 10, isolationScore: 8, setExpression: 'happy' },
        },
        {
          id: 'obs_touch_check',
          label: 'Ficar em silêncio e encostar a testa na dela.',
          nextNodeId: 'obs_touch_check_r',
          effects: { obsession: 13, jealousy: -10, distrust: -8, affectionIllusion: 15, setExpression: 'shy' },
        },
        {
          id: 'obs_secret_promise',
          label: '“Qual é a promessa que você nunca deixaria quebrar?”',
          nextNodeId: 'obs_secret_promise_r',
          effects: { obsession: 12, distrust: 6, setExpression: 'hollow' },
        },
        { id: 'obs_back', label: 'Voltar às opções.', nextNodeId: 'hub_start' },
      ],
    },
    obs_sleep_watch_r: {
      id: 'obs_sleep_watch_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Eu durmo sim... uns vinte minutos depois que a sua respiração fica funda. Se eu fechar os olhos antes de você, fico com medo de acordar e ver a janela aberta.`,
      nextNodeId: 'hub_obsess_talk',
    },
    obs_possession_r: {
      id: 'obs_possession_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Você é a minha única pessoa, ${p}. Não é só gostar, nem só amar... é como se cada batida do meu coração só servisse para lembrar que eu preciso respirar o mesmo ar que você.`,
      nextNodeId: 'hub_obsess_talk',
    },
    obs_alone_world_r: {
      id: 'obs_alone_world_r',
      speaker: 'yandere',
      expression: 'happy',
      text: `Eu até preferia se o resto sumisse devagarinho. Sem sinal de celular, sem gente olhando para você na rua, sem barulho de trem indo para longe. Só nós dois rindo sob a luz vermelha.`,
      nextNodeId: 'hub_obsess_talk',
    },
    obs_touch_check_r: {
      id: 'obs_touch_check_r',
      speaker: 'narrator',
      text: `A respiração dela falha por um segundo. Os dedos trêmulos de ${y} seguram devagar a gola do seu uniforme, como se tivesse medo de derreter caso você dê um único passo para trás.`,
      nextNodeId: 'hub_obsess_talk',
    },
    obs_secret_promise_r: {
      id: 'obs_secret_promise_r',
      speaker: 'yandere',
      expression: 'hollow',
      text: `A de nunca fingir que não me conhece. Se um dia você tentar apagar o meu nome da sua memória para começar de novo longe de mim... eu vou encontrar você mesmo no fim do mapa.`,
      nextNodeId: 'hub_obsess_talk',
    },
  };
}

/**
 * Generates a live outgoing phone call transcript when the player dials
 * Yandere, Kenji, or Oficial Sato from the Phone's Calls tab.
 */
export function buildOutgoingPhoneCall(
  target: 'yandere' | 'kenji' | 'sato',
  state: GameState
): PhoneCall {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  const loc = LOCATIONS[state.location].name;
  const timeStr = TIME_LABELS[state.timePeriod].split('·')[1]?.trim() ?? '12:00';
  const id = `out_${target}_${Date.now()}`;

  if (target === 'yandere') {
    const obsessed = state.hidden.obsession >= 68;
    const jealous = state.hidden.jealousy >= 62;
    return {
      id,
      callerId: 'yandere',
      callerName: `${y} ${state.yandere.lastName}`,
      title: `Ligação efetuada · ${timeStr}`,
      answered: true,
      effectsOnAnswer: { obsession: 5, distrust: -4, affectionIllusion: 6 },
      transcript: obsessed
        ? [
            { speaker: p, line: 'Alô...? Só liguei para saber onde você está.' },
            { speaker: y, line: `Eu atendi no primeiro toque, ${p}! Estava olhando para o seu contato há vinte minutos.` },
            { speaker: y, line: `Não desliga ainda. Eu gosto de ouvir o eco de ${loc} atrás da sua respiração.` },
            { speaker: 'Ruído', line: '[por um segundo, você ouve o mesmo eco abafado na linha — como se ela estivesse perto demais]' },
          ]
        : jealous
        ? [
            { speaker: p, line: 'Oi, está tudo bem por aí?' },
            { speaker: y, line: 'Estava sim... até ver que você demorou o dia inteiro para lembrar que eu existo.' },
            { speaker: y, line: `Com quem você está agora em ${loc}? Fala logo que eu prefiro ouvir da sua boca.` },
          ]
        : [
            { speaker: p, line: 'Ei, só queria checar se você ainda está na escola.' },
            { speaker: y, line: `Você ligou primeiro... meu dia acabou de ficar perfeito, ${p}.` },
            { speaker: y, line: 'Não anda muito rápido por aí, tá? Eu chego logo onde você estiver.' },
          ],
    };
  }

  if (target === 'kenji') {
    const trust = state.npcTrust.kenji;
    return {
      id,
      callerId: 'kenji',
      callerName: 'Kenji Watanabe',
      title: `Ligação efetuada · ${timeStr}`,
      answered: true,
      effectsOnAnswer: { npcTrust: { kenji: 4 }, jealousy: 5 },
      transcript:
        state.chapter >= 5
          ? [
              { speaker: p, line: 'Kenji, você pode me encontrar perto da saída se algo der errado?' },
              { speaker: 'Kenji', line: 'Cara, fala baixo! Eu passei pela Rua Sakura agora há pouco e ela tava parada embaixo do poste olhando para a janela do seu quarto.' },
              { speaker: 'Kenji', line: 'Se você tiver o bilhete da estação, não avisa ninguém por mensagem. Usa o modo silencioso.' },
            ]
          : trust >= 55
          ? [
              { speaker: p, line: 'Kenji, eu estou achando que ela sabe demais sobre onde eu vou.' },
              { speaker: 'Kenji', line: 'Finalmente alguém percebeu! Revisa o forro da sua mochila e passa na biblioteca falar com a Mei.' },
              { speaker: 'Kenji', line: 'Vou desligar agora — acho que a gente não tá sozinho nesse corredor.' },
            ]
          : [
              { speaker: p, line: 'Oi Kenji, tá ocupado?' },
              { speaker: 'Kenji', line: 'Só um pouco... olha, a gente conversa depois na escola, beleza? Ela ficou me encarando no almoço hoje.' },
            ],
    };
  }

  // Oficial Sato
  const evCount = state.inventory.filter((i) =>
    ['tracker_bug', 'duplicate_key', 'sleep_polaroid', 'hospital_note', 'usb_drive', 'library_record'].includes(i)
  ).length;

  return {
    id,
    callerId: 'sato',
    callerName: 'Oficial Sato',
    title: `Ligação efetuada · ${timeStr}`,
    answered: true,
    effectsOnAnswer: { npcTrust: { sato: 5 }, escapeReadiness: evCount >= 2 ? 8 : 3, distrust: 6 },
    transcript:
      evCount >= 2
        ? [
            { speaker: p, line: 'Oficial Sato, eu juntei provas de que ela está invadindo minha casa e me rastreando.' },
            { speaker: 'Oficial Sato', line: `Escuta bem, ${p}. Não enfrente ela sozinho em ${loc}. Mantenha o celular no silêncio e tire fotos se encontrar mais alguma coisa.` },
            { speaker: 'Oficial Sato', line: 'A viatura vai passar perto da estação às cinco da manhã. Aguente firme até lá.' },
          ]
        : [
            { speaker: p, line: 'Oficial, acho que uma colega de classe está me seguindo.' },
            { speaker: 'Oficial Sato', line: 'Sem provas concretas eu não posso pedir um mandado contra uma estudante sem histórico registrado em Hoshikawa.' },
            { speaker: 'Oficial Sato', line: 'Se achar algum objeto suspeito — chave copiada, rastreador ou fotos — me ligue de novo imediatamente.' },
          ],
  };
}
