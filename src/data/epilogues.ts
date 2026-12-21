import type { EndingId, GameState } from '../types/game';

const OPENING: Record<EndingId, (p: string, y: string) => string> = {
  liberdade: (p) => `O trem deixou Sakura-no-Machi com ${p} a bordo.`,
  obsessao: (p, y) => `Na sala 2-B, a carteira de ${p} ficou vazia. ${y} diz a todos que você só precisa de descanso.`,
  segredo: (_p, y) => `Você sabia parte da verdade sobre ${y}, mas estava sozinho quando a contou.`,
  verdadeiro: (p, y) => `${p} conhece a história inteira. ${y} nunca tinha sido vista por completo antes.`,
  desaparecido: (p) => `Os cartazes com o rosto de ${p} desbotam nos postes da Rua Sakura.`,
  meu_mundo: (p) => `Os nomes no celular de ${p} foram sumindo, até sobrar um.`,
  nunca_longe: (p, y) => `A cidade nova durou pouco. ${y} já conhecia o endereço de ${p}.`,
  ate_a_morte: (p, y) => `Depois daquela noite no telhado, ${y} não deixa ${p} sair da vista dela.`,
  voce_tambem_ama: (p, y) => `${p} sorri quando ${y} pede. Aos poucos fica difícil saber quando é fingimento.`,
};

/** Epílogo montado a partir do que o jogador fez nesta partida. */
export function buildEpilogue(endingId: EndingId, s: GameState): string[] {
  const p = s.protagonist.firstName;
  const y = s.yandere.firstName;
  const free = endingId === 'liberdade';
  const lines = [OPENING[endingId](p, y)];

  if (s.npcTrust.kenji >= 65) {
    lines.push(free ? 'Kenji manda mensagem toda semana e nunca pergunta onde você está.' : 'Kenji não aceitou as desculpas e continua batendo na porta.');
  } else if (s.npcTrust.kenji < 35) {
    lines.push('Kenji parou de perguntar por você.');
  }
  if (s.npcTrust.sato >= 60) {
    lines.push(free ? 'A oficial Sato abriu um processo com as provas que você reuniu.' : 'A oficial Sato não arquivou o caso.');
  }
  if (s.flags.includes('found_timetable') && !free) {
    lines.push('O horário das 05:12 ainda está anotado. Um dia o trem vai passar de novo.');
  }
  if (s.flags.includes('found_station_locker')) {
    lines.push(free ? 'A bolsa do guarda-volumes 14 nunca foi usada.' : `A bolsa do guarda-volumes 14 continua esperando a viagem que ${y} planejou.`);
  }
  const kept = s.flags.filter((f) => f.startsWith('gift_kept:')).length;
  if (kept >= 2) lines.push(free ? `Os presentes de ${y} ficaram numa caixa que ${p} nunca abre.` : `Os presentes de ${y} ocupam a prateleira. Ela confere todos os dias se falta algum.`);
  if (s.flags.some((f) => f.startsWith('rulebroken:'))) {
    lines.push(free ? 'Nenhuma das regras dela atravessou os trilhos.' : 'As regras aumentaram. Agora ficam escritas na parede.');
  }
  if (s.caughtCount === 0) {
    lines.push('Em nenhum momento ela conseguiu segurar você.');
  } else if (s.caughtCount >= 3) {
    lines.push('Seu braço ainda lembra cada vez que ela o segurou.');
  }
  return lines;
}
