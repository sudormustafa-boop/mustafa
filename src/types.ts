/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RawPlayer {
  Ad: string;
  Takim: string;
  Mevki: string; // 'GK' | 'DC' | 'DR' | 'DL' | 'MC' | 'AMC' | 'AMR' | 'AML' | 'ST'
  Rol: string; // 'skS' | 'bpdD' | 'fbA' | 'svA' | 'amA' | 'ifA' | 'af'
  Sut: number;
  Top_Tasma: number;
  Pas: number;
  Top_Calma: number;
  Pas_Arasi: number;
  Orta: number;
  Hava: number;
  Kurtaris: number;
  Dayaniklik: number;
  Fiyat: number;
  Yas: number;
  stamina?: number; // persistent fitness (0-100)
  injuredWeeks?: number; // weeks remaining for injury (0 = healthy)
}

export interface FMPlayer extends RawPlayer {
  // Calculated FM-style attributes (5-20)
  Fin: number;
  Dri: number;
  PasCalculated: number;
  Tck: number;
  Mar: number;
  Cro: number;
  Hea: number;
  Ref: number;
  Sta: number;
  
  // Under-the-hood derived attributes
  Tec: number;
  Fir: number;
  Vis: number;
  Ant: number;
  Pos: number;
  Dec: number;
  OtB: number;
  Fla: number;
  Wor: number;
  Acc: number;
  Agi: number;
  Lon: number;
  '1v1': number;
  Han: number;
  Aer: number;
  Str: number;
  Jum: number;
  Bal: number;
  Cmp: number;
  Tea: number;
  Cnt: number;
  Bra: number;
  Agg: number;
  Cmd: number;
  Kic: number;
  TRO: number;

  // Role suitabilities (scores based on FM formulas)
  skS: number;  // Sweeper Keeper Support
  bpdD: number; // Ball Playing Defender Defend
  fbA: number;  // Fullback Attack
  svA: number;  // Segundo Volante Attack
  amA: number;  // Attacking Midfielder Attack
  ifA: number;  // Inside Forward Attack
  af: number;   // Advanced Forward Attack
  
  // Derived best role score
  bestRole: string;
  bestRoleScore: number;
}

export interface Standing {
  Takim: string;
  O: number;
  G: number;
  B: number;
  M: number;
  AG: number;
  YG: number;
  AV: number;
  Puan: number;
}

export interface MatchResult {
  evTakim: string;
  depTakim: string;
  evGol: number;
  depGol: number;
  detaylar?: {
    dakikaGoller: Array<{ dakika: number; golcu: string; takim: string }>;
    evŞut: number;
    depŞut: number;
    evPas: number;
    depPas: number;
    evToplaOynama: number; // percentage
  };
}

export interface Fixture {
  id: number;
  hafta: number;
  evTakim: string;
  depTakim: string;
  oynandi: boolean;
  skor?: MatchResult;
}

export interface TeamTactics {
  mentalite: 'Dengeli' | 'Hücum' | 'Savunma' | 'Miracle1 Gegenpress';
  genislik: 'Dar' | 'Normal' | 'Geniş';
  tempo: 'Yavaş' | 'Normal' | 'Yüksek';
  pasBoyu: 'Kısa' | 'Karışık' | 'Uzun';
  presSikligi: 'Az' | 'Normal' | 'Yoğun';
  formation?: '4-2-3-1' | '4-3-3' | '3-5-2' | '4-4-2';
}

export interface GameState {
  currentWeek: number; // 1 to 6
  budget: number; // Euro
  selectedTeam: string; // Defaults to "Besiktas"
  players: RawPlayer[];
  transferMarket: RawPlayer[];
  fixtures: Fixture[];
  standings: Standing[];
  tactics: TeamTactics;
  news: Array<{ id: string; week: number; title: string; content: string; type: 'info' | 'success' | 'warning' }>;
  activeMatchId: number | null; // If a match is active (live simulation)
  gameStatus: 'MENU' | 'TACTICS' | 'ROSTER' | 'TRANSFERS' | 'STANDINGS' | 'MATCH_SCREEN' | 'SEASON_END';
}
