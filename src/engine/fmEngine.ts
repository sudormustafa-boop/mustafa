/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RawPlayer, FMPlayer } from '../types';

/**
 * Normalizes and processes raw player statistics to calculate relative 5-20 FM-style attributes and role suitabilities.
 */
export function calculateFMAttributes(allPlayers: RawPlayer[]): FMPlayer[] {
  const N = allPlayers.length;
  if (N === 0) return [];

  // Helper to stable sort and get percentiles (1-based rank / N)
  function getPercentiles(key: keyof RawPlayer): number[] {
    const indexed = allPlayers.map((p, idx) => ({ val: p[key] as number, idx }));
    // stable sort: primary by value ascending, secondary by original index
    indexed.sort((a, b) => {
      if (a.val !== b.val) return a.val - b.val;
      return a.idx - b.idx;
    });
    
    const percentiles = new Array(N);
    for (let rank_0 = 0; rank_0 < N; rank_0++) {
      const originalIndex = indexed[rank_0].idx;
      const rank_1 = rank_0 + 1;
      percentiles[originalIndex] = rank_1 / N;
    }
    return percentiles;
  }

  // Calculate percentiles for each raw attribute to match rank(pct=true, method='first')
  const pctSut = getPercentiles('Sut');
  const pctTopTasma = getPercentiles('Top_Tasma');
  const pctPas = getPercentiles('Pas');
  const pctTopCalma = getPercentiles('Top_Calma');
  const pctPasArasi = getPercentiles('Pas_Arasi');
  const pctOrta = getPercentiles('Orta');
  const pctHava = getPercentiles('Hava');
  const pctKurtaris = getPercentiles('Kurtaris');
  const pctDayaniklik = getPercentiles('Dayaniklik');

  return allPlayers.map((player, idx) => {
    // Round to 0 decimal places to match Python's .round(0)
    const Fin = Math.round(pctSut[idx] * 15 + 5);
    const Dri = Math.round(pctTopTasma[idx] * 15 + 5);
    const PasCalculated = Math.round(pctPas[idx] * 15 + 5);
    const Tck = Math.round(pctTopCalma[idx] * 15 + 5);
    const Mar = Math.round(pctPasArasi[idx] * 15 + 5);
    const Cro = Math.round(pctOrta[idx] * 15 + 5);
    const Hea = Math.round(pctHava[idx] * 15 + 5);
    const Ref = Math.round(pctKurtaris[idx] * 15 + 5);
    const Sta = Math.round(pctDayaniklik[idx] * 15 + 5);

    // Sub-attributes assigned exactly as in the FM formula notebook:
    const Tec = PasCalculated;
    const Fir = PasCalculated;
    const Vis = PasCalculated;
    const Ant = Mar;
    const Pos = Mar;
    const Dec = PasCalculated;
    const OtB = Fin;
    const Fla = Dri;
    const Wor = Tck;
    const Acc = Dri;
    const Agi = Dri;
    const Lon = PasCalculated;
    const onevone = Ref; // '1v1'
    const Han = Ref;
    const Aer = Hea;
    const Str = Hea;
    const Jum = Hea;
    const Bal = 14.0;
    const Cmp = 14.0;
    const Tea = 13.0;
    const Cnt = 14.0;
    const Bra = 13.0;
    const Agg = 14.0;
    const Cmd = 13.0;
    const Kic = 12.0;
    const TRO = 12.0;

    // --- Role Matrix Calculation ---
    
    // Sweeper Keeper Support (skS) -> Divisor: 35
    const box1_sks = Agi + Ref;
    const box2_sks = Cmd + Kic + onevone + Ant + Cnt + Pos;
    const box3_sks = Aer + Fir + Han + PasCalculated + TRO + Dec + Vis;
    const skS = Number((((box1_sks * 5) + (box2_sks * 3) + box3_sks) / 35).toFixed(1));

    // Fullback Attack (fbA) -> Divisor: 36
    const box1_fba = Wor + Sta;
    const box2_fba = Cro + Mar + Tck + Ant + Pos + Tea;
    const box3_fba = Dri + Fir + PasCalculated + Tec + Cnt + Dec + OtB + Agi;
    const fbA = Number((((box1_fba * 5) + (box2_fba * 3) + box3_fba) / 36).toFixed(1));

    // Advanced Forward (af) -> Divisor: 36
    const box1_af = Fin + Dri + OtB + Acc;
    const box2_af = Fir + Tec + Cmp;
    const box3_af = PasCalculated + Ant + Dec + Wor + Agi + Bal + Sta;
    const af = Number((((box1_af * 5) + (box2_af * 3) + box3_af) / 36).toFixed(1));

    // Ball Playing Defender Defend (bpdD)
    const bpdD = Number(((Mar * 5 + Tck * 3 + PasCalculated) / 9).toFixed(1));

    // Segundo Volante Attack (svA)
    const svA = Number(((Wor * 5 + Tck * 3 + Sta) / 9).toFixed(1));

    // Attacking Midfielder Attack (amA)
    const amA = Number(((PasCalculated * 5 + Vis * 3 + Fin) / 9).toFixed(1));

    // Inside Forward Attack (ifA)
    const ifA = Number(((Dri * 5 + Fin * 3 + PasCalculated) / 9).toFixed(1));

    // Determine Best Role
    const roles: { [key: string]: number } = { skS, bpdD, fbA, svA, amA, ifA, af };
    let bestRole = 'af';
    let bestRoleScore = 0;
    for (const [r, score] of Object.entries(roles)) {
      if (score > bestRoleScore) {
        bestRoleScore = score;
        bestRole = r;
      }
    }

    return {
      ...player,
      Fin,
      Dri,
      PasCalculated,
      Tck,
      Mar,
      Cro,
      Hea,
      Ref,
      Sta,
      Tec,
      Fir,
      Vis,
      Ant,
      Pos,
      Dec,
      OtB,
      Fla,
      Wor,
      Acc,
      Agi,
      Lon,
      '1v1': onevone,
      Han,
      Aer,
      Str,
      Jum,
      Bal,
      Cmp,
      Tea,
      Cnt,
      Bra,
      Agg,
      Cmd,
      Kic,
      TRO,
      skS,
      bpdD,
      fbA,
      svA,
      amA,
      ifA,
      af,
      bestRole,
      bestRoleScore
    };
  });
}

/**
 * Calculates attack and defense power of a team based on active team members.
 */
export function calculateTeamStrength(
  teamPlayers: RawPlayer[],
  allPlayers: RawPlayer[]
): { hucumGucu: number; savunmaGucu: number } {
  const processed = calculateFMAttributes(allPlayers);
  const teamProcessed = processed.filter(p => p.Takim === teamPlayers[0]?.Takim);

  if (teamProcessed.length === 0) {
    return { hucumGucu: 40, savunmaGucu: 40 };
  }

  // Attack: ST, AML, AMR, AMC -> average of max(af, ifA, amA)
  const attackPlayers = teamProcessed.filter(p =>
    ['ST', 'AML', 'AMR', 'AMC'].includes(p.Mevki)
  );
  let attackMean = 10; // Default baseline
  if (attackPlayers.length > 0) {
    const scores = attackPlayers.map(p => Math.max(p.af, p.ifA, p.amA));
    const sum = scores.reduce((acc, s) => acc + s, 0);
    attackMean = sum / scores.length;
  }

  // Defense: DC, DL, DR, GK -> average of max(bpdD, fbA, skS)
  const defensePlayers = teamProcessed.filter(p =>
    ['DC', 'DL', 'DR', 'GK'].includes(p.Mevki)
  );
  let defenseMean = 10; // Default baseline
  if (defensePlayers.length > 0) {
    const scores = defensePlayers.map(p => Math.max(p.bpdD, p.fbA, p.skS));
    const sum = scores.reduce((acc, s) => acc + s, 0);
    defenseMean = sum / defensePlayers.length;
  }

  return {
    hucumGucu: Number((attackMean * 5.2).toFixed(1)),
    savunmaGucu: Number((defenseMean * 4.8).toFixed(1))
  };
}
