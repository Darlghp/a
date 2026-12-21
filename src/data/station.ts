import type { DialogueNode, GameState } from '../types/game';

export const STATION_SCENE_IDS = ['clue_timetable', 'clue_station_locker'];

export function buildStationScene(sceneId: string, state: GameState): Record<string, DialogueNode> {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  if (sceneId === 'clue_timetable') {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'No quadro de horários, o primeiro trem da manhã, às 05:12, está circulado em vermelho. A tinta ainda mancha o seu dedo.',
        effectsOnEnter: { addFlag: 'found_timetable', addClue: 'clue_timetable' },
        nextNodeId: 'choose',
      },
      choose: {
        id: 'choose',
        speaker: 'narrator',
        text: `Alguém sabe que você pensa em partir. O que ${p} faz?`,
        choices: [
          { id: 'tt_copy', label: 'Anotar o horário e não contar a ninguém', effects: { escapeReadiness: 12 } },
          { id: 'tt_tell', label: 'Mandar uma foto do quadro para o Kenji', effects: { npcTrust: { kenji: 10 }, jealousy: 8 } },
          { id: 'tt_erase', label: `Apagar o círculo para ${y} não desconfiar`, effects: { distrust: 8, affectionIllusion: 8 } },
        ],
      },
    };
  }
  return {
    start: {
      id: 'start',
      speaker: 'narrator',
      text: 'O guarda-volumes 14 está destrancado. Dentro há uma bolsa com moedas, uma muda de roupa do seu tamanho e um bilhete: "Para a NOSSA viagem".',
      effectsOnEnter: { addFlag: 'found_station_locker' },
      nextNodeId: 'choose',
    },
    choose: {
      id: 'choose',
      speaker: 'narrator',
      text: 'A bolsa não é sua. As moedas podem fazer barulho longe de você quando precisar.',
      choices: [
        { id: 'lk_take', label: 'Pegar as moedas e fechar o armário (+3 moedas)', effects: { distrust: 8, escapeReadiness: 8 } },
        { id: 'lk_leave', label: 'Deixar tudo como estava', effects: { affectionIllusion: 4 } },
      ],
    },
  };
}
