import type {
  AccessoryId,
  CharacterConfig,
  HairStyleId,
  HiddenStats,
  OutfitId,
  RelationshipId,
  VoiceProfileId,
} from '../types/game';

export const YANDERE_NAME_SUGGESTIONS = [
  'Sakura',
  'Akemi',
  'Hina',
  'Yuki',
  'Rika',
  'Miyuki',
  'Aiko',
  'Sayuri',
  'Naomi',
  'Ayumi',
];

export const PROTAGONIST_NAME_SUGGESTIONS = [
  'Haru',
  'Ren',
  'Akira',
  'Sora',
  'Kaito',
  'Yuto',
  'Takumi',
  'Hiro',
  'Itsuki',
  'Riku',
];

export const SURNAME_SUGGESTIONS = [
  'Kuroda',
  'Aoyama',
  'Takahashi',
  'Hoshino',
  'Mizuno',
  'Sasaki',
  'Fujimoto',
  'Morita',
  'Kanzaki',
  'Shirai',
];

export const HAIR_COLORS = [
  { label: 'Preto Azulado', value: '#1b1d29' },
  { label: 'Castanho Escuro', value: '#3b2820' },
  { label: 'Cereja Noturno', value: '#5e1e31' },
  { label: 'Rosa Sakura', value: '#d790a8' },
  { label: 'Cinza Prateado', value: '#9ca3af' },
  { label: 'Azul Índigo', value: '#263459' },
  { label: 'Loiro Pálido', value: '#d4ba83' },
  { label: 'Roxo Ameixa', value: '#42274f' },
];

export const EYE_COLORS = [
  { label: 'Carmesim', value: '#9e1c36' },
  { label: 'Ametista', value: '#6c3b8e' },
  { label: 'Âmbar', value: '#c27a2e' },
  { label: 'Safira', value: '#2b5ea8' },
  { label: 'Esmeralda', value: '#2e7d5f' },
  { label: 'Cinza Gelo', value: '#718096' },
  { label: 'Obsidiana', value: '#1f1b24' },
];

export const SKIN_TONES = [
  { label: 'Porcelana', value: '#f6e1d5' },
  { label: 'Clara Quente', value: '#edd0bc' },
  { label: 'Dourada', value: '#dfbc9c' },
  { label: 'Morena Clara', value: '#c49a76' },
  { label: 'Morena', value: '#9c7050' },
];

export const OUTFIT_COLORS = [
  { label: 'Marinho Escolar', value: '#1e2842' },
  { label: 'Grafite', value: '#2c2f38' },
  { label: 'Vinho', value: '#5c1c2c' },
  { label: 'Bege Creme', value: '#cfc0aa' },
  { label: 'Verde Pinho', value: '#264038' },
  { label: 'Preto Carvão', value: '#19191f' },
  { label: 'Rosa Queimado', value: '#8e5163' },
];

export const HAIR_STYLES: { id: HairStyleId; label: string }[] = [
  { id: 'long', label: 'Longo Liso' },
  { id: 'bob', label: 'Bob Clássico' },
  { id: 'ponytail', label: 'Rabo de Cavalo' },
  { id: 'twintails', label: 'Maria-Chiquinha' },
  { id: 'wavy', label: 'Ondulado' },
  { id: 'short', label: 'Curto Alinhado' },
  { id: 'messy', label: 'Curto Bagunçado' },
  { id: 'spiky', label: 'Repicado' },
];

export const OUTFITS: { id: OutfitId; label: string }[] = [
  { id: 'uniform', label: 'Uniforme Hoshikawa' },
  { id: 'cardigan', label: 'Cardigã Escolar' },
  { id: 'hoodie', label: 'Moletom Urbano' },
  { id: 'jacket', label: 'Jaqueta Casual' },
  { id: 'coat', label: 'Sobretudo de Outono' },
];

export const ACCESSORIES: { id: AccessoryId; label: string }[] = [
  { id: 'none', label: 'Nenhum' },
  { id: 'ribbon', label: 'Fita de Cabelo' },
  { id: 'glasses', label: 'Óculos Finos' },
  { id: 'scarf', label: 'Cachecol' },
  { id: 'hairpin', label: 'Presilha' },
  { id: 'headphones', label: 'Fones de Ouvido' },
  { id: 'necklace', label: 'Colar Discreto' },
  { id: 'bandage', label: 'Curativo no Rosto' },
];

export const VOICE_PROFILES: { id: VoiceProfileId; label: string; freq: number; rate: number }[] = [
  { id: 'soft', label: 'Suave', freq: 520, rate: 1.0 },
  { id: 'bright', label: 'Doce e Aguda', freq: 640, rate: 1.15 },
  { id: 'whisper', label: 'Sussurrada', freq: 440, rate: 0.85 },
  { id: 'calm', label: 'Calma', freq: 310, rate: 0.95 },
  { id: 'warm', label: 'Acolhedora', freq: 270, rate: 1.0 },
  { id: 'deep', label: 'Grave e Séria', freq: 205, rate: 0.9 },
];

export const YANDERE_PERSONALITIES = [
  'Doce por fora, metódica por dentro',
  'Tímida e devota em silêncio',
  'Popular, sorridente e implacável',
  'Protetora ao extremo',
  'Calma, observadora e possessiva',
];

export const PROTAGONIST_PERSONALITIES = [
  'Observador e cauteloso',
  'Gentil, mas ingênuo',
  'Reservado e desconfiado',
  'Racional e investigativo',
  'Impulsivo quando pressionado',
];

export const DEFAULT_PROTAGONIST: CharacterConfig = {
  firstName: 'Haru',
  lastName: 'Aoyama',
  hairColor: '#1b1d29',
  hairStyle: 'messy',
  eyeColor: '#2b5ea8',
  skinTone: '#edd0bc',
  heightCm: 175,
  outfit: 'uniform',
  outfitColor: '#1e2842',
  accessory: 'none',
  personality: PROTAGONIST_PERSONALITIES[0],
  voice: 'calm',
};

export const DEFAULT_YANDERE: CharacterConfig = {
  firstName: 'Sakura',
  lastName: 'Kuroda',
  hairColor: '#5e1e31',
  hairStyle: 'long',
  eyeColor: '#9e1c36',
  skinTone: '#f6e1d5',
  heightCm: 161,
  outfit: 'cardigan',
  outfitColor: '#8e5163',
  accessory: 'ribbon',
  personality: YANDERE_PERSONALITIES[0],
  voice: 'soft',
};

export interface RelationshipDefinition {
  id: RelationshipId;
  title: string;
  shortDesc: string;
  detail: string;
  startingStats: Partial<HiddenStats>;
  openingLine: (protag: string, yandere: string) => string;
  firstMessage: (protag: string, yandere: string) => string;
}

export const RELATIONSHIPS: RelationshipDefinition[] = [
  {
    id: 'childhood',
    title: 'Amigos de infância',
    shortDesc: 'Vocês cresceram na mesma rua em Sakura-no-Machi.',
    detail:
      'Ela conhece seus horários, sua casa, suas manias e o caminho exato que você faz toda manhã. O afeto parece natural — até começar a sufocar.',
    startingStats: { obsession: 52, jealousy: 38, distrust: 12, affectionIllusion: 45 },
    openingLine: (p) =>
      `Bom dia, ${p}! Esperei no mesmo poste de sempre. Você ainda esquece de abotoar o colarinho quando acorda atrasado.`,
    firstMessage: (p) =>
      `${p}, a luz do seu quarto apagou às 23:42 ontem. Dormiu bem? Levei seu chá favorito na mochila.`,
  },
  {
    id: 'classmates',
    title: 'Colegas de classe',
    shortDesc: 'Vocês dividem a sala 2-B na Academia Hoshikawa.',
    detail:
      'No início, ela parece apenas uma colega educada que sempre empresta anotações. Mas seus cadernos guardam muito mais do que matéria.',
    startingStats: { obsession: 34, jealousy: 25, distrust: 15, affectionIllusion: 24 },
    openingLine: (p) =>
      `Ah, ${p}! Que coincidência chegarmos juntos no portão. Guardei a carteira ao lado da minha hoje.`,
    firstMessage: (p) =>
      `Oi, ${p}! Sobre o trabalho da sala 2-B... prefiro que a gente faça só nós dois, tudo bem?`,
  },
  {
    id: 'admirer',
    title: 'Admiradora secreta',
    shortDesc: 'Ela observa você há meses sem revelar tudo.',
    detail:
      'Bilhetes sem assinatura no armário, lembranças de conversas que você nunca teve com ela e a sensação constante de olhos em suas costas.',
    startingStats: { obsession: 60, jealousy: 42, distrust: 20, affectionIllusion: 30 },
    openingLine: (p) =>
      `Você finalmente olhou para mim, ${p}. Desculpa... é que eu acabo reparando demais em tudo que você faz.`,
    firstMessage: (p) =>
      `Desculpa incomodar, ${p}. Você perdeu a borracha azul perto da biblioteca ontem... deixei limpa no seu armário.`,
  },
  {
    id: 'exes',
    title: 'Ex-namorados',
    shortDesc: 'Você terminou com ela. Ela nunca aceitou o fim.',
    detail:
      'O relacionamento acabou há três semanas, mas ela continua agindo como se fosse apenas uma pausa. Cada palavra sua desperta lembranças e rancor.',
    startingStats: { obsession: 68, jealousy: 58, distrust: 34, affectionIllusion: 40 },
    openingLine: (p) =>
      `Bom dia, ${p}. Você ainda está chateado comigo? Tudo bem, eu tenho toda a paciência do mundo para esperar você voltar.`,
    firstMessage: (p) =>
      `Achei a foto do parque no meu bolso. A gente era tão feliz, ${p}. Por que você estragou algo tão perfeito?`,
  },
  {
    id: 'stranger',
    title: 'Recém-conhecidos',
    shortDesc: 'Uma garota aparentemente normal que acabou de conhecê-lo.',
    detail:
      'Ela se transferiu esta semana para a Academia Hoshikawa e parece encantadora. Mas ninguém deveria aprender tudo sobre você em tão pouco tempo.',
    startingStats: { obsession: 28, jealousy: 20, distrust: 10, affectionIllusion: 18 },
    openingLine: (p) =>
      `Oi! Você é o ${p}, certo? Ouvi dizer que você conhece bem Sakura-no-Machi. Será que pode me mostrar tudo?`,
    firstMessage: (p) =>
      `Obrigada por conversar comigo hoje, ${p}! É tão raro encontrar alguém que parece... destinado a estar perto de mim.`,
  },
];

export function getRelationship(id: RelationshipId): RelationshipDefinition {
  return RELATIONSHIPS.find((r) => r.id === id) ?? RELATIONSHIPS[0];
}
