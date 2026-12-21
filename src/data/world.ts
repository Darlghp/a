import img_location_rooftop_dusk from '../assets/images/location_rooftop_dusk_1797814102328.jpg';
import type {
  InventoryItem,
  LocationId,
  NpcId,
  NpcProfile,
  TimePeriod,
} from '../types/game';

export interface DoorPortal {
  id: string;
  label: string;
  target: LocationId;
  pos: [number, number, number];
  spawnAt: [number, number, number];
  requireChapter?: number;
  requireFlag?: string;
  lockedMessage?: string;
}

export interface ClueSpot {
  id: string;
  label: string;
  pos: [number, number, number];
  minChapter: number;
  requireFlag?: string;
  hideIfFlag?: string;
  sceneId: string;
}

export interface HidingSpot {
  id: string;
  label: string;
  pos: [number, number, number];
}

export interface LocationDef {
  id: LocationId;
  name: string;
  subtitle: string;
  indoor: boolean;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawn: [number, number, number];
  doors: DoorPortal[];
  clues: ClueSpot[];
  hidingSpots?: HidingSpot[];
  yandereSpot: [number, number, number];
  yandereAltSpot: [number, number, number];
  yandereChapters?: number[];
  ambientType: 'street' | 'indoor' | 'park' | 'rooftop' | 'eerie';
  backdropImage?: string;
}

export const TIME_LABELS: Record<TimePeriod, string> = {
  morning: 'Manhã · 07:45',
  class: 'Aula · 10:15',
  lunch: 'Almoço · 12:30',
  afternoon: 'Tarde · 15:40',
  dusk: 'Crepúsculo · 17:55',
  night: 'Noite · 21:20',
};

export const TIME_ORDER: TimePeriod[] = [
  'morning',
  'class',
  'lunch',
  'afternoon',
  'dusk',
  'night',
];

export const LIGHTING_BY_TIME: Record<
  TimePeriod,
  {
    sky: string;
    fog: string;
    fogDensity: number;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    exposure: number;
  }
> = {
  morning: {
    sky: '#c9d6e8',
    fog: '#c9d6e8',
    fogDensity: 0.016,
    sunColor: '#ffe7c4',
    sunIntensity: 1.85,
    sunPos: [18, 22, 16],
    hemiSky: '#a8c6ed',
    hemiGround: '#4a4350',
    hemiIntensity: 0.85,
    exposure: 1.05,
  },
  class: {
    sky: '#bdd0e8',
    fog: '#bdd0e8',
    fogDensity: 0.015,
    sunColor: '#fff2dc',
    sunIntensity: 2.0,
    sunPos: [14, 30, 12],
    hemiSky: '#b7d4f2',
    hemiGround: '#49424b',
    hemiIntensity: 0.9,
    exposure: 1.08,
  },
  lunch: {
    sky: '#d5dfec',
    fog: '#d5dfec',
    fogDensity: 0.014,
    sunColor: '#fff5e0',
    sunIntensity: 2.1,
    sunPos: [6, 36, 10],
    hemiSky: '#c6daf5',
    hemiGround: '#544a4c',
    hemiIntensity: 0.92,
    exposure: 1.1,
  },
  afternoon: {
    sky: '#c8b8cb',
    fog: '#c4b1c5',
    fogDensity: 0.017,
    sunColor: '#ffbe8a',
    sunIntensity: 1.75,
    sunPos: [-22, 16, 14],
    hemiSky: '#b99fc0',
    hemiGround: '#3d303c',
    hemiIntensity: 0.72,
    exposure: 1.02,
  },
  dusk: {
    sky: '#3d243b',
    fog: '#3d243b',
    fogDensity: 0.022,
    sunColor: '#e8685c',
    sunIntensity: 1.45,
    sunPos: [-26, 8, -14],
    hemiSky: '#6b3e61',
    hemiGround: '#1c1522',
    hemiIntensity: 0.58,
    exposure: 0.98,
  },
  night: {
    sky: '#101222',
    fog: '#101222',
    fogDensity: 0.028,
    sunColor: '#8ba4dc',
    sunIntensity: 0.95,
    sunPos: [-12, 24, -18],
    hemiSky: '#2c365c',
    hemiGround: '#0d0c14',
    hemiIntensity: 0.45,
    exposure: 0.94,
  },
};

export const ITEMS_CATALOG: Record<string, InventoryItem> = {
  notebook_page: {
    id: 'notebook_page',
    name: 'Página Rasgada de Caderno',
    description:
      'Horários detalhados dos seus últimos dias, escritos em caligrafia perfeitamente simétrica com tinta vermelha escura.',
    category: 'evidence',
    foundAt: 'classroom',
  },
  old_photo: {
    id: 'old_photo',
    name: 'Fotografia Polaroid Antiga',
    description:
      'Você caminhando pela rua de Sakura-no-Machi meses atrás. A foto foi tirada por trás de um poste. No verso há uma data.',
    category: 'evidence',
    foundAt: 'park',
  },
  library_record: {
    id: 'library_record',
    name: 'Registro da Biblioteca',
    description:
      'Um arquivo antigo sobre uma aluna transferida da escola anterior após um "incidente de desaparecimento de diários".',
    category: 'evidence',
    foundAt: 'library',
  },
  usb_drive: {
    id: 'usb_drive',
    name: 'Pendrive Preto sem Rótulo',
    description:
      'Contém centenas de fotos, áudios gravados fora da sua janela e um plano para mudar vocês dois de cidade.',
    category: 'evidence',
    foundAt: 'yandere_home',
  },
  diary_key: {
    id: 'diary_key',
    name: 'Chave Pequena de Latão',
    description: 'Encontrada atrás de uma lata de tinta no telhado. Abre o cadeado da estante trancada e do sótão.',
    category: 'key',
    foundAt: 'rooftop',
  },
  spare_button: {
    id: 'spare_button',
    name: 'Botão de Uniforme',
    description: 'Estava caído no corredor da escola, preso a um fio de cabelo idêntico ao dela.',
    category: 'personal',
    foundAt: 'school_gate',
  },
  train_ticket: {
    id: 'train_ticket',
    name: 'Bilhete de Trem da Madrugada',
    description: 'Passagem só de ida das 05:12 para fora de Sakura-no-Machi. Mantida em sigilo no bolso interno.',
    category: 'tool',
    foundAt: 'konbini',
  },
  tracker_bug: {
    id: 'tracker_bug',
    name: 'Micro-rastreador Desativado',
    description: 'Costurado no forro da sua mochila escolar. Explica como ela sempre sabia onde você parava.',
    category: 'evidence',
    foundAt: 'player_home',
  },
  voice_recorder: {
    id: 'voice_recorder',
    name: 'Gravador de Bolso',
    description: 'Emprestado pelo Oficial Sato. Registra qualquer confissão que possa servir de prova.',
    category: 'tool',
    foundAt: 'street',
  },
  school_pass: {
    id: 'school_pass',
    name: 'Autorização de Saída',
    description: 'Assinada pelo Professor Takahashi para liberar você após o horário escolar sem chamar atenção.',
    category: 'key',
    foundAt: 'classroom',
  },
  thermos_tea: {
    id: 'thermos_tea',
    name: 'Garrafa Térmica Suspeita',
    description: 'Ela insistiu para você beber. O cheiro adocicado tem um fundo amargo estranho.',
    category: 'personal',
    foundAt: 'player_home',
  },
  duplicate_key: {
    id: 'duplicate_key',
    name: 'Cópia da Chave da Sua Casa',
    description: 'Uma chave prateada ainda morna com um laço vermelho. É uma cópia idêntica da sua porta de entrada.',
    category: 'evidence',
    foundAt: 'street',
  },
  sleep_polaroid: {
    id: 'sleep_polaroid',
    name: 'Polaroid do Seu Sono',
    description: 'Uma fotografia tirada do lado de dentro do seu quarto às 03:14 da manhã enquanto você dormia.',
    category: 'evidence',
    foundAt: 'player_home',
  },
  hospital_note: {
    id: 'hospital_note',
    name: 'Prontuário Rasgado',
    description: 'Papel da clínica psiquiátrica mencionando "fixação patológica severa" e transferência urgente. Código: 0414.',
    category: 'evidence',
    foundAt: 'library',
  },
  broken_bracelet: {
    id: 'broken_bracelet',
    name: 'Pulseira Quebrada de Aoba',
    description: 'Tem as iniciais de outro garoto arranhadas com força até quase sumirem.',
    category: 'evidence',
    foundAt: 'park',
  },
  calm_tea: {
    id: 'calm_tea',
    name: 'Chá Verde Gelado',
    description: 'Comprado no Konbini. Restaura sua calma quando o medo começa a sufocar.',
    category: 'tool',
    foundAt: 'konbini',
  },
};

export const NPC_PROFILES: Record<NpcId, NpcProfile> = {
  kenji: {
    id: 'kenji',
    name: 'Kenji Watanabe',
    role: 'Colega e amigo de classe',
    hairColor: '#3b2820',
    eyeColor: '#2e7d5f',
    skinTone: '#dfbc9c',
    outfitColor: '#1e2842',
    hairStyle: 'spiky',
    accessory: 'headphones',
    schedule: {
      morning: 'school_gate',
      class: 'classroom',
      lunch: 'rooftop',
      afternoon: 'park',
      dusk: 'street',
      night: 'street',
    },
    posInLocation: {
      school_gate: [4.2, 0, -2.5],
      classroom: [-3.5, 0, 1.5],
      rooftop: [-4.5, 0, -2.0],
      park: [3.2, 0, 2.2],
      street: [-4.0, 0, 4.5],
    },
  },
  mei: {
    id: 'mei',
    name: 'Mei Fujii',
    role: 'Bibliotecária e veterana',
    hairColor: '#263459',
    eyeColor: '#6c3b8e',
    skinTone: '#f6e1d5',
    outfitColor: '#264038',
    hairStyle: 'bob',
    accessory: 'glasses',
    schedule: {
      morning: 'library',
      class: 'library',
      lunch: 'library',
      afternoon: 'library',
      dusk: 'school_gate',
      night: 'library',
    },
    posInLocation: {
      library: [-1.5, 0, -3.2],
      school_gate: [-4.5, 0, 1.5],
    },
  },
  takahashi: {
    id: 'takahashi',
    name: 'Prof. Takahashi',
    role: 'Professor da sala 2-B',
    hairColor: '#2c2f38',
    eyeColor: '#1f1b24',
    skinTone: '#edd0bc',
    outfitColor: '#2c2f38',
    hairStyle: 'short',
    accessory: 'glasses',
    schedule: {
      morning: 'classroom',
      class: 'classroom',
      lunch: 'classroom',
      afternoon: 'classroom',
      dusk: 'classroom',
      night: 'street',
    },
    posInLocation: {
      classroom: [0, 0, -4.4],
      street: [5.5, 0, -5.0],
    },
  },
  keiko: {
    id: 'keiko',
    name: 'Dona Keiko',
    role: 'Atendente do Konbini',
    hairColor: '#4a3530',
    eyeColor: '#c27a2e',
    skinTone: '#edd0bc',
    outfitColor: '#36544f',
    hairStyle: 'ponytail',
    accessory: 'none',
    schedule: {
      morning: 'konbini',
      class: 'konbini',
      lunch: 'konbini',
      afternoon: 'konbini',
      dusk: 'konbini',
      night: 'konbini',
    },
    posInLocation: {
      konbini: [0, 0, -3.6],
    },
  },
  sato: {
    id: 'sato',
    name: 'Oficial Sato',
    role: 'Guarda do bairro',
    hairColor: '#1f232c',
    eyeColor: '#1f1b24',
    skinTone: '#c49a76',
    outfitColor: '#1d2738',
    hairStyle: 'short',
    accessory: 'none',
    schedule: {
      morning: 'street',
      class: 'park',
      lunch: 'street',
      afternoon: 'school_gate',
      dusk: 'park',
      night: 'street',
    },
    posInLocation: {
      street: [5.2, 0, 5.5],
      park: [-5.5, 0, 4.0],
      school_gate: [-5.5, 0, 5.5],
    },
  },
};

export const LOCATIONS: Record<LocationId, LocationDef> = {
  street: {
    id: 'street',
    name: 'Rua Sakura',
    subtitle: 'Sakura-no-Machi',
    indoor: false,
    bounds: { minX: -12, maxX: 12, minZ: -15, maxZ: 15 },
    spawn: [0, 0, 10],
    doors: [
      { id: 'to_station', label: 'Estação de Trem', target: 'station', pos: [0, 0, 13.6], spawnAt: [0, 0, 6.5], requireChapter: 4, lockedMessage: 'A estação está fechada para obras. Volte no Capítulo 4.' },
      { id: 'to_home', label: 'Sua Casa', target: 'player_home', pos: [-8.2, 0, 6.2], spawnAt: [0, 0, 3.8] },
      { id: 'to_konbini', label: 'Konbini & Ramen', target: 'konbini', pos: [8.2, 0, 1.5], spawnAt: [0, 0, 4.0] },
      { id: 'to_park', label: 'Parque das Cerejeiras', target: 'park', pos: [-8.2, 0, -6.5], spawnAt: [7.0, 0, 0] },
      { id: 'to_school', label: 'Academia Hoshikawa', target: 'school_gate', pos: [0, 0, -13.5], spawnAt: [0, 0, 8.5] },
      {
        id: 'to_yandere_home',
        label: 'Casa Dela',
        target: 'yandere_home',
        pos: [8.2, 0, -9.0],
        spawnAt: [0, 0, 4.2],
        requireChapter: 5,
        lockedMessage: 'O portão está trancado. As cortinas se movem por trás do vidro...',
      },
    ],
    clues: [
      {
        id: 'street_post_clue',
        label: 'Bilhete preso no poste',
        pos: [-3.5, 0, -1.5],
        minChapter: 2,
        hideIfFlag: 'found_street_note',
        sceneId: 'clue_street_note',
      },
      {
        id: 'street_dup_key',
        label: 'Objeto brilhando perto da máquina',
        pos: [7.6, 0, 5.2],
        minChapter: 3,
        hideIfFlag: 'found_duplicate_key',
        sceneId: 'clue_duplicate_key',
      },
    ],
    hidingSpots: [
      { id: 'hide_street_alley', label: 'Esconder-se atrás dos postes e bicicletas', pos: [-6.8, 0, -2.5] },
    ],
    yandereSpot: [2.8, 0, -6.0],
    yandereAltSpot: [-3.5, 0, 7.5],
    ambientType: 'street',
  },
  player_home: {
    id: 'player_home',
    name: 'Sua Casa',
    subtitle: 'Quarto e varanda',
    indoor: true,
    bounds: { minX: -5.5, maxX: 5.5, minZ: -5.0, maxZ: 5.0 },
    spawn: [0, 0, 3.5],
    doors: [
      { id: 'home_to_street', label: 'Sair para Rua Sakura', target: 'street', pos: [0, 0, 4.7], spawnAt: [-6.5, 0, 6.2] },
    ],
    clues: [
      {
        id: 'home_backpack',
        label: 'Sua mochila escolar',
        pos: [-3.2, 0, -2.5],
        minChapter: 3,
        hideIfFlag: 'found_tracker',
        sceneId: 'clue_backpack_tracker',
      },
      {
        id: 'home_thermos',
        label: 'Garrafa térmica sobre a mesa',
        pos: [3.2, 0, -2.2],
        minChapter: 2,
        hideIfFlag: 'found_thermos',
        sceneId: 'clue_thermos',
      },
      {
        id: 'home_desk_rest',
        label: 'Avançar o tempo (Descansar)',
        pos: [0.2, 0, -3.5],
        minChapter: 1,
        sceneId: 'rest_advance',
      },
      {
        id: 'home_sleep_photo',
        label: 'Envelope sob o travesseiro',
        pos: [-3.2, 0, -0.5],
        minChapter: 4,
        hideIfFlag: 'found_sleep_polaroid',
        sceneId: 'clue_sleep_polaroid',
      },
    ],
    hidingSpots: [
      { id: 'hide_home_closet', label: 'Esconder-se atrás da cortina', pos: [4.2, 0, 2.0] },
    ],
    yandereSpot: [2.6, 0, 2.2],
    yandereAltSpot: [-2.2, 0, -3.6],
    ambientType: 'indoor',
  },
  konbini: {
    id: 'konbini',
    name: 'Konbini & Ramen',
    subtitle: 'Loja de conveniência',
    indoor: true,
    bounds: { minX: -6.0, maxX: 6.0, minZ: -5.2, maxZ: 5.2 },
    spawn: [0, 0, 3.8],
    doors: [
      { id: 'konbini_to_street', label: 'Voltar para Rua Sakura', target: 'street', pos: [0, 0, 4.8], spawnAt: [6.4, 0, 1.5] },
    ],
    clues: [
      {
        id: 'konbini_ticket',
        label: 'Guichê de passagens',
        pos: [4.2, 0, -3.0],
        minChapter: 4,
        hideIfFlag: 'has_train_ticket',
        sceneId: 'clue_buy_ticket',
      },
      {
        id: 'konbini_tea',
        label: 'Geladeira de chá gelado (Acalmar)',
        pos: [-4.6, 0, -2.8],
        minChapter: 1,
        sceneId: 'clue_calm_tea',
      },
    ],
    hidingSpots: [
      { id: 'hide_konbini_aisle', label: 'Agachar atrás da prateleira', pos: [4.5, 0, 2.6] },
    ],
    yandereSpot: [-4.2, 0, 1.8],
    yandereAltSpot: [4.0, 0, 2.2],
    ambientType: 'indoor',
  },
  park: {
    id: 'park',
    name: 'Parque das Cerejeiras',
    subtitle: 'Lago e santuário',
    indoor: false,
    bounds: { minX: -11, maxX: 11, minZ: -10, maxZ: 10 },
    spawn: [6.5, 0, 0],
    doors: [
      { id: 'park_to_street', label: 'Rua Sakura', target: 'street', pos: [9.5, 0, 0], spawnAt: [-6.4, 0, -6.5] },
    ],
    clues: [
      {
        id: 'park_photo',
        label: 'Algo caído sob o banco',
        pos: [-3.2, 0, -3.8],
        minChapter: 2,
        hideIfFlag: 'found_old_photo',
        sceneId: 'clue_park_photo',
      },
      {
        id: 'park_shrine',
        label: 'Pequeno santuário',
        pos: [-7.5, 0, -6.5],
        minChapter: 4,
        hideIfFlag: 'found_shrine_ribbon',
        sceneId: 'clue_shrine_wish',
      },
      {
        id: 'park_bracelet',
        label: 'Pulseira caída perto do lago',
        pos: [4.8, 0, -3.2],
        minChapter: 3,
        hideIfFlag: 'found_broken_bracelet',
        sceneId: 'clue_broken_bracelet',
      },
    ],
    hidingSpots: [
      { id: 'hide_park_sakura', label: 'Esconder-se atrás da cerejeira', pos: [-6.5, 0, 4.0] },
    ],
    yandereSpot: [-5.5, 0, 2.8],
    yandereAltSpot: [-1.5, 0, -7.2],
    ambientType: 'park',
  },
  school_gate: {
    id: 'school_gate',
    name: 'Pátio da Academia Hoshikawa',
    subtitle: 'Entrada principal',
    indoor: false,
    bounds: { minX: -11, maxX: 11, minZ: -10, maxZ: 11 },
    spawn: [0, 0, 8.2],
    doors: [
      { id: 'gate_to_street', label: 'Rua Sakura', target: 'street', pos: [0, 0, 10.2], spawnAt: [0, 0, -11.5] },
      { id: 'gate_to_class', label: 'Sala de Aula 2-B', target: 'classroom', pos: [-4.5, 0, -7.5], spawnAt: [0, 0, 4.2] },
      { id: 'gate_to_library', label: 'Biblioteca', target: 'library', pos: [4.5, 0, -7.5], spawnAt: [0, 0, 4.5] },
      { id: 'gate_to_roof', label: 'Telhado', target: 'rooftop', pos: [0, 0, -8.5], spawnAt: [0, 0, 6.2] },
    ],
    clues: [
      {
        id: 'gate_button',
        label: 'Armário de sapatos',
        pos: [-7.2, 0, 2.0],
        minChapter: 1,
        hideIfFlag: 'found_spare_button',
        sceneId: 'clue_locker_button',
      },
    ],
    hidingSpots: [
      { id: 'hide_gate_locker', label: 'Esconder-se atrás do armário', pos: [-7.2, 0, -1.2] },
    ],
    yandereSpot: [2.2, 0, -2.5],
    yandereAltSpot: [-6.0, 0, -3.5],
    ambientType: 'street',
  },
  classroom: {
    id: 'classroom',
    name: 'Sala de Aula 2-B',
    subtitle: 'Academia Hoshikawa',
    indoor: true,
    bounds: { minX: -6.5, maxX: 6.5, minZ: -5.8, maxZ: 5.8 },
    spawn: [0, 0, 4.2],
    doors: [
      { id: 'class_to_gate', label: 'Pátio da Escola', target: 'school_gate', pos: [0, 0, 5.4], spawnAt: [-4.5, 0, -5.5] },
    ],
    clues: [
      {
        id: 'class_note',
        label: 'Carteira ao lado da janela',
        pos: [4.0, 0, -0.5],
        minChapter: 1,
        hideIfFlag: 'found_notebook_page',
        sceneId: 'clue_notebook_page',
      },
    ],
    hidingSpots: [
      { id: 'hide_class_back', label: 'Esconder-se sob as carteiras do fundo', pos: [-4.6, 0, 3.6] },
    ],
    yandereSpot: [3.2, 0, 1.5],
    yandereAltSpot: [-4.2, 0, -1.8],
    ambientType: 'indoor',
  },
  library: {
    id: 'library',
    name: 'Biblioteca',
    subtitle: 'Acervo antigo',
    indoor: true,
    bounds: { minX: -7.0, maxX: 7.0, minZ: -6.0, maxZ: 6.0 },
    spawn: [0, 0, 4.5],
    doors: [
      { id: 'lib_to_gate', label: 'Pátio da Escola', target: 'school_gate', pos: [0, 0, 5.6], spawnAt: [4.5, 0, -5.5] },
    ],
    clues: [
      {
        id: 'lib_archive',
        label: 'Arquivo de transferências',
        pos: [4.5, 0, -3.8],
        minChapter: 3,
        hideIfFlag: 'found_library_record',
        sceneId: 'clue_library_record',
      },
      {
        id: 'lib_hospital',
        label: 'Pasta oculta entre livros velhos',
        pos: [-5.2, 0, -3.6],
        minChapter: 4,
        hideIfFlag: 'found_hospital_note',
        sceneId: 'clue_hospital_note',
      },
    ],
    hidingSpots: [
      { id: 'hide_lib_shelf', label: 'Esconder-se entre as estantes', pos: [0, 0, -3.2] },
    ],
    yandereSpot: [-4.8, 0, 1.5],
    yandereAltSpot: [4.8, 0, 0.5],
    ambientType: 'indoor',
  },
  rooftop: {
    id: 'rooftop',
    name: 'Telhado da Escola',
    subtitle: 'Academia Hoshikawa',
    indoor: false,
    bounds: { minX: -8.5, maxX: 8.5, minZ: -7.5, maxZ: 7.5 },
    spawn: [0, 0, 6.0],
    doors: [
      { id: 'roof_to_gate', label: 'Descer para o Pátio', target: 'school_gate', pos: [0, 0, 7.1], spawnAt: [0, 0, -6.2] },
    ],
    clues: [
      {
        id: 'roof_key',
        label: 'Caixa atrás da caixa d’água',
        pos: [-6.0, 0, -5.0],
        minChapter: 3,
        hideIfFlag: 'found_diary_key',
        sceneId: 'clue_rooftop_key',
      },
    ],
    hidingSpots: [
      { id: 'hide_roof_ac', label: 'Esconder-se atrás dos geradores', pos: [6.0, 0, 1.6] },
    ],
    yandereSpot: [4.5, 0, -4.5],
    yandereAltSpot: [-3.0, 0, -5.2],
    ambientType: 'rooftop',
    backdropImage: img_location_rooftop_dusk,
  },
  station: {
    id: 'station',
    name: 'Estação de Trem',
    subtitle: 'Plataforma única',
    indoor: false,
    bounds: { minX: -13, maxX: 13, minZ: -5.5, maxZ: 8 },
    spawn: [0, 0, 6.5],
    doors: [
      { id: 'station_to_street', label: 'Voltar para a Rua Sakura', target: 'street', pos: [0, 0, 7.6], spawnAt: [0, 0, 10] },
    ],
    clues: [
      { id: 'st_timetable', label: 'Quadro de horários', pos: [-9.5, 0, 3.5], minChapter: 4, hideIfFlag: 'found_timetable', sceneId: 'clue_timetable' },
      { id: 'st_locker', label: 'Guarda-volumes', pos: [10.5, 0, 3.5], minChapter: 4, hideIfFlag: 'found_station_locker', sceneId: 'clue_station_locker' },
    ],
    hidingSpots: [
      { id: 'hide_st_kiosk', label: 'Esconder-se atrás do quiosque', pos: [-5, 0, 0.2] },
      { id: 'hide_st_train', label: 'Esconder-se entre os vagões', pos: [0, 0, -4.6] },
    ],
    yandereSpot: [8, 0, -2],
    yandereAltSpot: [-9, 0, -1],
    ambientType: 'street',
  },
  yandere_home: {
    id: 'yandere_home',
    name: 'Casa Dela',
    subtitle: 'Interior silencioso',
    indoor: true,
    bounds: { minX: -6.0, maxX: 6.0, minZ: -5.5, maxZ: 5.5 },
    spawn: [0, 0, 4.2],
    doors: [
      { id: 'yh_to_street', label: 'Tentar sair', target: 'street', pos: [0, 0, 5.1], spawnAt: [6.4, 0, -9.0] },
    ],
    clues: [
      {
        id: 'yh_corkboard',
        label: 'Mural de fotografias',
        pos: [0, 0, -4.5],
        minChapter: 5,
        hideIfFlag: 'found_corkboard',
        sceneId: 'clue_corkboard',
      },
      {
        id: 'yh_usb',
        label: 'Gaveta trancada da escrivaninha',
        pos: [-4.0, 0, -2.2],
        minChapter: 5,
        hideIfFlag: 'found_usb',
        sceneId: 'clue_usb_drive',
      },
    ],
    hidingSpots: [
      { id: 'hide_yh_desk', label: 'Encolher-se no canto escuro', pos: [4.4, 0, 2.2] },
    ],
    yandereSpot: [3.2, 0, -1.5],
    yandereAltSpot: [-2.0, 0, 1.5],
    ambientType: 'eerie',
  },
};

export const ALL_LOCATIONS: LocationId[] = [
  'street',
  'player_home',
  'konbini',
  'park',
  'school_gate',
  'classroom',
  'library',
  'rooftop',
  'yandere_home',
  'station',
];
