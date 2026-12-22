import type { DialogueChoice, DialogueNode, GameState, PhoneMessage, StatEffects, YandereExpression } from '../types/game';
import { ensureObsession2, getMemoryCallout } from './obsession2';

/** Estágios da obsessão: mudam o jeito de falar, as respostas e as mensagens dela. */
export const obsessionStage = (obsession: number): 0 | 1 | 2 | 3 =>
  obsession >= 80 ? 3 : obsession >= 55 ? 2 : obsession >= 30 ? 1 : 0;

type Stages = [string, string, string, string];

const NPC_NAMES = { kenji: 'Kenji', mei: 'Mei', takahashi: 'professor Takahashi', keiko: 'Keiko', sato: 'oficial Sato' } as const;

/** Uma frase sobre algo que o jogador realmente fez, para ela demonstrar que repara. */
export function rememberedLine(s: GameState): string {
  const last = s.talkedNpcs[s.talkedNpcs.length - 1];
  if (s.obsession2 && s.obsession2.memories.length > 0) {
    return getMemoryCallout(ensureObsession2(s), s.protagonist.firstName);
  }
  if (s.flags.includes('ob_promise_broken')) return 'Você prometeu que ia me esperar. Eu lembro a hora exata em que não esperou.';
  if (s.caughtCount >= 2) return 'Da última vez eu segurei o seu braço. Você ainda esfrega o mesmo lugar, sabia?';
  if (s.flags.includes('found_station_locker')) return 'Você abriu o guarda-volumes 14. Gostou da surpresa antes da hora?';
  if (s.flags.includes('found_timetable')) return 'Cinco e doze. É um horário muito cedo para alguém que gosta tanto de dormir.';
  if (last) return `Você conversou com ${last === 'kenji' ? 'o Kenji' : NPC_NAMES[last]}. Ficou bastante tempo, não foi?`;
  if (s.visitedLocations.length >= 5) return 'Você andou muito esses dias. Eu quase não consegui acompanhar. Quase.';
  return 'Hoje você piscou duas vezes antes de me ver. Eu conto essas coisas.';
}

interface Topic {
  id: string;
  label: string;
  expr: [YandereExpression, YandereExpression, YandereExpression, YandereExpression];
  lines: Stages;
  followUp: { a: [string, StatEffects, string]; b: [string, StatEffects, string] };
  show?: (s: GameState) => boolean;
}

const TOPICS: Topic[] = [
  {
    id: 'day',
    label: 'Perguntar como foi o dia dela.',
    expr: ['shy', 'happy', 'obsessed', 'hollow'],
    lines: [
      'O meu dia? Ninguém costuma perguntar... Foi comum. Melhorou agora.',
      'Acordei, arrumei o cabelo do jeito que você elogiou uma vez e fiquei esperando dar a hora de te ver.',
      'O meu dia teve onze minutos bons. Foram os onze em que você apareceu na janela.',
      'Que dia? Sem você não tem dia. Tem um relógio andando e eu olhando para a porta.',
    ],
    followUp: {
      a: ['“Você não fez nada que gosta?”', { obsession: -4, distrust: -4 }, 'Eu gostava de desenhar. Parei faz tempo... Talvez eu traga um desenho. Um que não seja do seu rosto.'],
      b: ['“Eu também estava esperando.”', { affectionIllusion: 10, obsession: 8 }, 'Estava? Fala de novo, devagar. Quero lembrar exatamente como soou.'],
    },
  },
  {
    id: 'boundary',
    label: 'Pedir um pouco de espaço.',
    expr: ['curious', 'curious', 'cold', 'jealous'],
    lines: [
      'Espaço? Claro... eu falei demais, né? Desculpa.',
      'Quanto espaço? Do tamanho de uma carteira? De uma rua? Preciso saber a medida.',
      'Você pede espaço como se eu fosse uma coisa apertando você.',
      'Não. Essa palavra não existe entre nós. Quem foi que ensinou ela para você?',
    ],
    followUp: {
      a: ['“Gostar de alguém é deixar a pessoa respirar.”', { obsession: -8, jealousy: -4, distrust: 4 }, 'Respirar... Se eu deixar, você volta? Não precisa responder agora. Vou tentar não seguir você hoje.'],
      b: ['Recuar: “Esquece o que eu disse.”', { affectionIllusion: 8, isolationScore: 6 }, 'Já esqueci. Viu como é fácil quando a gente concorda?'],
    },
  },
  {
    id: 'friends',
    label: 'Falar sobre as outras pessoas da sua vida.',
    expr: ['curious', 'jealous', 'jealous', 'hollow'],
    lines: [
      'Seus amigos parecem legais. Eu queria saber fazer isso, conversar fácil assim.',
      'Me conta de cada um. Nome, onde mora, a que horas vai embora. É só curiosidade.',
      'Eles têm você de graça e nem percebem. Isso me dá uma raiva que não passa.',
      'Que outras pessoas? Eu olho e só vejo móveis em volta de você.',
    ],
    followUp: {
      a: ['“Eles são importantes para mim. Você precisa aceitar.”', { jealousy: 8, obsession: -4 }, 'Importantes. Está bem. Vou decorar essa palavra, e quem ela inclui.'],
      b: ['“Nenhum deles é como você.”', { jealousy: -10, affectionIllusion: 10, isolationScore: 8 }, 'Então não vai sentir falta quando eles pararem de chamar, não é?'],
    },
    show: (s) => s.talkedNpcs.length > 0,
  },
  {
    id: 'lie',
    label: 'Inventar onde você esteve.',
    expr: ['curious', 'curious', 'cold', 'hollow'],
    lines: [
      'Ah, é? Tudo bem. Eu acredito em você.',
      'Engraçado. Eu passei lá e não te vi. Devo ter piscado.',
      'Você coça a nuca quando mente. Coçou agora. Quer tentar de novo?',
      'Eu sei onde você esteve, minuto por minuto. Só queria ver o que você ia escolher me contar.',
    ],
    followUp: {
      a: ['Contar a verdade.', { distrust: -10, obsession: 4 }, 'Obrigada. Doeu um pouco, mas foi você que me deu. Vou guardar.'],
      b: ['Manter a história.', { distrust: 12, escapeReadiness: 4 }, 'Está bem. Vamos fingir juntos. Eu sou muito boa nisso.'],
    },
  },
  {
    id: 'promise',
    label: 'Marcar de se encontrar mais tarde.',
    expr: ['shy', 'happy', 'happy', 'obsessed'],
    lines: [
      'Comigo? Mais tarde? Eu... sim. Sim!',
      'Onde? Não importa. Eu chego uma hora antes.',
      'Você marcando com a gente por conta própria... Se for brincadeira, não faça isso comigo.',
      'Mais tarde é muito longe. Mas eu aguento, se você jurar.',
    ],
    followUp: {
      a: ['“Prometo que vou.”', { affectionIllusion: 12, obsession: 6, addFlag: 'ob_promise' }, 'Então está prometido. Eu não esqueço promessas. Nenhuma.'],
      b: ['“Vou tentar.”', { distrust: 6 }, '“Tentar.” Tudo bem. Eu também vou tentar não ficar pensando no que significa.'],
    },
    show: (s) => !s.flags.includes('ob_promise') && !s.flags.includes('ob_promise_broken'),
  },
  {
    id: 'keep',
    label: 'Cumprir o encontro que você prometeu.',
    expr: ['happy', 'happy', 'shy', 'shy'],
    lines: [
      'Você veio mesmo. Eu já estava ensaiando dizer que não tinha problema.',
      'Você veio. Fiz chá, e ele ainda está quente. Quase.',
      'Você veio... Eu tinha certeza de que não vinha. Não sei o que fazer com as mãos.',
      'Você veio. Pela primeira vez hoje o barulho na minha cabeça parou.',
    ],
    followUp: {
      a: ['Ficar um pouco e conversar.', { distrust: -10, jealousy: -8, removeFlag: 'ob_promise' }, 'Se todo dia fosse assim, eu acho que não precisaria vigiar ninguém.'],
      b: ['Dizer que só pode ficar um minuto.', { distrust: 4, removeFlag: 'ob_promise' }, 'Um minuto são sessenta segundos. Vou usar todos.'],
    },
    show: (s) => s.flags.includes('ob_promise'),
  },
];

/** Nós do menu "Interagir com ela". Cada assunto só altera os medidores uma vez por período. */
export function buildObsessionNodes(s: GameState): Record<string, DialogueNode> {
  const stage = obsessionStage(s.hidden.obsession);
  const stamp = `${s.chapter}_${s.timePeriod}`;
  const topics = TOPICS.filter((t) => !t.show || t.show(s));
  const nodes: Record<string, DialogueNode> = {
    ob_hub: {
      id: 'ob_hub',
      speaker: 'yandere',
      expression: stage >= 2 ? 'obsessed' : 'curious',
      text: rememberedLine(s),
      choices: [
        ...topics.map((t): DialogueChoice => ({ id: `ob_${t.id}`, label: t.label, nextNodeId: `ob_${t.id}_q` })),
        { id: 'ob_leave', label: 'Encerrar a conversa.' },
      ],
    },
  };
  for (const t of topics) {
    const used = s.flags.includes(`ob_done_${t.id}_${stamp}`);
    const answer = (key: 'a' | 'b'): DialogueChoice => ({
      id: `ob_${t.id}_${key}`,
      label: t.followUp[key][0],
      nextNodeId: `ob_${t.id}_${key}r`,
      effects: used ? undefined : t.followUp[key][1],
    });
    nodes[`ob_${t.id}_q`] = {
      id: `ob_${t.id}_q`,
      speaker: 'yandere',
      expression: t.expr[stage],
      text: used ? `De novo isso? Não que eu me importe. ${t.lines[stage]}` : t.lines[stage],
      choices: [answer('a'), answer('b')],
    };
    for (const key of ['a', 'b'] as const) {
      nodes[`ob_${t.id}_${key}r`] = {
        id: `ob_${t.id}_${key}r`,
        speaker: 'yandere',
        expression: t.expr[stage],
        text: t.followUp[key][2],
        effectsOnEnter: { addFlag: `ob_done_${t.id}_${stamp}` },
      };
    }
  }
  return nodes;
}

const STAGE_TEXTS: Stages = [
  '',
  'Passei na frente da sua casa sem querer. Três vezes. Sua luz estava acesa.',
  'Fiz uma lista das coisas que fazem você sorrir. Só uma pessoa devia estar nela.',
  'Não precisa responder. Eu sei que você está lendo. Sua respiração muda.',
];

/** Mensagem que ela manda quando a obsessão atinge um estágio novo. */
export function buildStageMessage(s: GameState, stage: 1 | 2 | 3): PhoneMessage {
  return {
    id: `ob_stage_${stage}`,
    senderId: 'yandere',
    senderName: s.yandere.firstName,
    text: STAGE_TEXTS[stage],
    timestamp: 'agora',
    read: false,
    threadId: 'yandere',
    replyOptions: [
      { id: `ob_m${stage}_kind`, label: 'Responder com cuidado', playerReply: 'Estou aqui. Vai descansar um pouco.', followUp: 'Você se preocupou comigo... vou tentar dormir.', effects: { affectionIllusion: 8, distrust: -4 } },
      { id: `ob_m${stage}_stop`, label: 'Pedir que pare', playerReply: 'Isso está me assustando. Para, por favor.', followUp: 'Assustando? Eu só estou cuidando de você.', effects: { distrust: 8, escapeReadiness: 4 } },
    ],
  };
}
