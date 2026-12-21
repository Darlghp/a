import type { DialogueNode, GameState, LocationId, NpcId, PhoneMessage, StatEffects } from '../types/game';
import { obsessionStage } from './obsession';

/** Regras que ela impõe, uma por capítulo, quando a obsessão já é alta. */
export interface Rule {
  id: string;
  text: string;
  broken: (ctx: { location: LocationId; muted: boolean; talkingTo: NpcId | null }) => boolean;
}

export const RULES: Rule[] = [
  { id: 'kenji', text: 'Não fale com o Kenji.', broken: (c) => c.talkingTo === 'kenji' },
  { id: 'phone', text: 'Não silencie o celular. Quero você ouvindo.', broken: (c) => c.muted },
  { id: 'park', text: 'Não vá ao parque sem mim.', broken: (c) => c.location === 'park' },
  { id: 'mei', text: 'Não converse com a Mei.', broken: (c) => c.talkingTo === 'mei' },
  { id: 'station', text: 'Fique longe da estação.', broken: (c) => c.location === 'station' },
];

export function activeRule(s: GameState): Rule | null {
  const flag = s.flags.find((f) => f.startsWith(`rule:${s.chapter}:`));
  if (!flag || s.flags.includes(`rulebroken:${s.chapter}`)) return null;
  return RULES.find((r) => r.id === flag.split(':')[2]) ?? null;
}

/** Escolhe uma regra que o jogador não esteja quebrando no momento em que ela é criada. */
export function pickRule(s: GameState): Rule | null {
  if (s.hidden.obsession < 40 || s.chapter >= 7 || s.flags.some((f) => f.startsWith(`rule:${s.chapter}:`))) return null;
  for (let i = 0; i < RULES.length; i++) {
    const rule = RULES[(s.chapter + i) % RULES.length];
    if (!rule.broken({ location: s.location, muted: s.phoneMuted, talkingTo: null })) return rule;
  }
  return null;
}

export const note = (s: GameState, id: string, text: string): PhoneMessage => ({
  id,
  senderId: 'yandere',
  senderName: s.yandere.firstName,
  text,
  timestamp: 'agora',
  read: false,
  threadId: 'yandere',
});

/** Presente que ela deixa no seu caminho: guardar, devolver ou jogar fora. */
export function buildGiftScene(s: GameState): Record<string, DialogueNode> {
  const stage = obsessionStage(s.hidden.obsession);
  const gifts = [
    'um bentô embrulhado em pano rosa. O arroz forma a inicial do seu nome.',
    'um caderno fino. Cada página anota a hora em que você saiu de casa.',
    'uma fita vermelha com um guizo. "Assim eu escuto você chegando", diz o bilhete.',
    'um porta-retrato com uma foto sua dormindo na aula. No canto, um coração desenhado várias vezes.',
  ];
  const after = (key: string, text: string, label: string, effects: StatEffects, reply: string) => ({
    choice: { id: `gift_${key}`, label, nextNodeId: `gift_${key}_r`, effects },
    node: { id: `gift_${key}_r`, speaker: 'yandere' as const, expression: key === 'keep' ? ('happy' as const) : ('hollow' as const), text: reply, effectsOnEnter: { addFlag: text } },
  });
  const keep = after('keep', `gift_kept:${s.chapter}`, 'Guardar o presente.', { affectionIllusion: 10, obsession: 8 }, 'Você guardou. Agora um pedaço de mim dorme no seu quarto.');
  const back = after('back', `gift_back:${s.chapter}`, 'Devolver com cuidado.', { distrust: 6, obsession: -4 }, 'Não gostou? Eu faço outro. E outro. Até um deles ficar com você.');
  const trash = after('trash', `gift_trash:${s.chapter}`, 'Jogar fora.', { jealousy: 8, distrust: 12, escapeReadiness: 6 }, 'Eu vi. Tirei da lixeira. Você só estava cansado, né? Me diz que estava cansado.');
  return {
    start: {
      id: 'start',
      speaker: 'narrator',
      text: `Há algo esperando no seu caminho: ${gifts[stage]}`,
      effectsOnEnter: { addFlag: `gift:${s.chapter}` },
      choices: [keep.choice, back.choice, trash.choice],
    },
    [keep.node.id]: keep.node,
    [back.node.id]: back.node,
    [trash.node.id]: trash.node,
  };
}

const CHASE: string[][] = [
  ['Espera! Você esqueceu uma coisa comigo.', 'Por que está correndo? Sou só eu.'],
  ['Corre mais devagar, eu quero olhar para você.', 'Eu fiz o seu favorito. Volta.'],
  ['Cada passo para longe dói aqui dentro.', 'Se eu te segurar forte, você para de ir embora?'],
  ['Você é meu lugar. Ninguém foge do próprio lugar.', 'Pode se esconder. Eu conheço o som do seu coração.'],
];

const SEARCH: string[] = [
  'Onde está o meu amor...?',
  'Eu não estou brava. Ainda.',
  'Prendeu a respiração? Que fofo.',
  'Vou olhar em cada cantinho.',
];

export function chaseLine(obsession: number, searching: boolean): string {
  const bank = searching ? SEARCH : CHASE[obsessionStage(obsession)];
  return bank[Math.floor(Math.random() * bank.length)];
}
