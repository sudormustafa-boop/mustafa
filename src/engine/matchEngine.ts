/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RawPlayer, MatchResult } from '../types';
import { calculateTeamStrength } from './fmEngine';

/**
 * Simulates a Poisson distributed random integer.
 * Knuth's algorithm for Poisson distribution.
 */
export function poissonRandom(lambda: number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1.0;
  do {
    k++;
    p *= Math.random();
  } while (p > L && k < 10);
  return k - 1;
}

/**
 * Selects a goalscorer from a squad based on position and attributes.
 */
export function selectScorer(squad: RawPlayer[], teamName: string): string {
  if (squad.length === 0) return "Bilinmeyen Oyuncu";

  // Assign weights based on position and shooting/heading stats
  const weights = squad.map(p => {
    let weight = 1;
    if (p.Mevki === 'ST') {
      weight = 45 + p.Sut * 2;
    } else if (p.Mevki === 'AML' || p.Mevki === 'AMR') {
      weight = 25 + p.Sut * 1.5;
    } else if (p.Mevki === 'AMC') {
      weight = 20 + p.Sut * 1.2;
    } else if (p.Mevki === 'MC') {
      weight = 10 + p.Pas;
    } else if (p.Mevki === 'DC' || p.Mevki === 'DL' || p.Mevki === 'DR') {
      weight = 2 + p.Hava; // high air power helps in corners
    } else {
      weight = 0.1;
    }
    return { name: p.Ad, weight };
  });

  const totalWeight = weights.reduce((acc, w) => acc + w.weight, 0);
  let r = Math.random() * totalWeight;
  for (const item of weights) {
    r -= item.weight;
    if (r <= 0) return item.name;
  }
  return squad[0].Ad;
}

/**
 * Fully simulates a match between two clubs.
 */
export function simulateMatch(
  evTakim: string,
  depTakim: string,
  allPlayers: RawPlayer[]
): MatchResult {
  const evPlayers = allPlayers.filter(p => p.Takim === evTakim);
  const depPlayers = allPlayers.filter(p => p.Takim === depTakim);

  const { hucumGucu: ev_h, savunmaGucu: ev_s } = calculateTeamStrength(evPlayers, allPlayers);
  const { hucumGucu: dep_h, savunmaGucu: dep_s } = calculateTeamStrength(depPlayers, allPlayers);

  // Poisson rates directly adapted from Python script
  // Home: (ev_h / dep_s) * 1.5
  // Away: (dep_h / ev_s) * 1.2
  const ev_rate = (ev_h / dep_s) * 1.5;
  const dep_rate = (dep_h / ev_s) * 1.2;

  const evGol = Math.min(Math.max(poissonRandom(ev_rate), 0), 7);
  const depGol = Math.min(Math.max(poissonRandom(dep_rate), 0), 7);

  // Generate goal scorer details and minutes
  const dakikaGoller: Array<{ dakika: number; golcu: string; takim: string }> = [];

  for (let i = 0; i < evGol; i++) {
    const dakika = Math.floor(Math.random() * 90) + 1;
    const golcu = selectScorer(evPlayers, evTakim);
    dakikaGoller.push({ dakika, golcu, takim: evTakim });
  }

  for (let i = 0; i < depGol; i++) {
    const dakika = Math.floor(Math.random() * 90) + 1;
    const golcu = selectScorer(depPlayers, depTakim);
    dakikaGoller.push({ dakika, golcu, takim: depTakim });
  }

  // Sort goals by minute
  dakikaGoller.sort((a, b) => a.dakika - b.dakika);

  // Dynamic realistic stats
  const evŞut = Math.round((ev_h / dep_s) * 8 + Math.random() * 10);
  const depŞut = Math.round((dep_h / ev_s) * 6 + Math.random() * 8);

  const evPas = Math.round(350 + (ev_h / dep_s) * 50 + Math.random() * 100);
  const depPas = Math.round(300 + (dep_h / ev_s) * 50 + Math.random() * 100);

  let rawPoss = 50 + (ev_h - dep_h) * 0.5 + (Math.random() * 10 - 5);
  rawPoss = Math.min(Math.max(rawPoss, 30), 70);
  const evToplaOynama = Math.round(rawPoss);

  return {
    evTakim,
    depTakim,
    evGol,
    depGol,
    detaylar: {
      dakikaGoller,
      evŞut,
      depŞut,
      evPas,
      depPas,
      evToplaOynama
    }
  };
}
