import { RawPlayer } from './types';

export function calculateSuitability(player: RawPlayer, position: string): number {
  if (player.Mevki === position) {
    // Natural position: 90% - 100% depending on key attributes
    return Math.round(85 + (player.Dayaniklik + (player.Pas || 5)) / 4);
  }
  
  // Adjacent or similar positions:
  // DC can play DR/DL with 75-85% suitability
  if (position === 'DR' || position === 'DL') {
    if (player.Mevki === 'DC') return 75;
    if (player.Mevki === 'DR' || player.Mevki === 'DL') return 80; // cross sides
  }
  if (position === 'DC') {
    if (player.Mevki === 'DR' || player.Mevki === 'DL') return 75;
  }
  
  // Midfielders (MC can play AMC, etc.)
  if (position === 'MC') {
    if (player.Mevki === 'AMC') return 80;
    if (player.Mevki === 'ST') return 55;
  }
  if (position === 'AMC') {
    if (player.Mevki === 'MC') return 80;
    if (player.Mevki === 'AMR' || player.Mevki === 'AML') return 85;
  }
  
  // Wingers (AMR/AML)
  if (position === 'AMR' || position === 'AML') {
    if (player.Mevki === 'AMC') return 80;
    if (player.Mevki === 'DR' || player.Mevki === 'DL') return 60;
  }
  
  // Strikers (ST can play AMC or vice versa)
  if (position === 'ST') {
    if (player.Mevki === 'AMC') return 70;
  }
  
  // Completely out of position (e.g. GK in midfield, ST as GK)
  if (position === 'GK' && player.Mevki !== 'GK') return 10;
  if (player.Mevki === 'GK' && position !== 'GK') return 5;
  
  return 40; // Default out of position
}

export function getFormationPositions(formation: '4-2-3-1' | '4-3-3' | '3-5-2' | '4-4-2') {
  switch (formation) {
    case '4-3-3':
      return [
        { key: 'GK', label: 'Kaleci (GK)', role: 'GK' },
        { key: 'DL', label: 'Sol Bek (DL)', role: 'DL' },
        { key: 'DC1', label: 'Sol Stoper (DC)', role: 'DC' },
        { key: 'DC2', label: 'Sağ Stoper (DC)', role: 'DC' },
        { key: 'DR', label: 'Sağ Bek (DR)', role: 'DR' },
        { key: 'MC1', label: 'Defansif Orta Saha (MC)', role: 'MC' },
        { key: 'MC2', label: 'Merkez Orta Saha (MC)', role: 'MC' },
        { key: 'MC3', label: 'Ofansif Orta Saha (MC)', role: 'MC' },
        { key: 'AML', label: 'Sol Açık (AML)', role: 'AML' },
        { key: 'AMR', label: 'Sağ Açık (AMR)', role: 'AMR' },
        { key: 'ST', label: 'Santrfor (ST)', role: 'ST' },
      ];
    case '3-5-2':
      return [
        { key: 'GK', label: 'Kaleci (GK)', role: 'GK' },
        { key: 'DC1', label: 'Sol Stoper (DC)', role: 'DC' },
        { key: 'DC2', label: 'Merkez Stoper (DC)', role: 'DC' },
        { key: 'DC3', label: 'Sağ Stoper (DC)', role: 'DC' },
        { key: 'ML', label: 'Sol Kanat (ML)', role: 'DL' },
        { key: 'MC1', label: 'Merkez Orta Saha 1 (MC)', role: 'MC' },
        { key: 'MC2', label: 'Merkez Orta Saha 2 (MC)', role: 'MC' },
        { key: 'MC3', label: 'Ofansif Orta Saha (MC)', role: 'MC' },
        { key: 'MR', label: 'Sağ Kanat (MR)', role: 'DR' },
        { key: 'ST1', label: 'Pivot Santrfor (ST)', role: 'ST' },
        { key: 'ST2', label: 'Yaratıcı Santrfor (ST)', role: 'ST' },
      ];
    case '4-4-2':
      return [
        { key: 'GK', label: 'Kaleci (GK)', role: 'GK' },
        { key: 'DL', label: 'Sol Bek (DL)', role: 'DL' },
        { key: 'DC1', label: 'Sol Stoper (DC)', role: 'DC' },
        { key: 'DC2', label: 'Sağ Stoper (DC)', role: 'DC' },
        { key: 'DR', label: 'Sağ Bek (DR)', role: 'DR' },
        { key: 'ML', label: 'Sol Orta Saha (ML)', role: 'AML' },
        { key: 'MC1', label: 'Savaşçı Orta Saha (MC)', role: 'MC' },
        { key: 'MC2', label: 'Oyun Kurucu Orta Saha (MC)', role: 'MC' },
        { key: 'MR', label: 'Sağ Orta Saha (MR)', role: 'AMR' },
        { key: 'ST1', label: 'Pivot Santrfor (ST)', role: 'ST' },
        { key: 'ST2', label: 'Fırsatçı Golcü (ST)', role: 'ST' },
      ];
    case '4-2-3-1':
    default:
      return [
        { key: 'GK', label: 'Kaleci (GK)', role: 'GK' },
        { key: 'DL', label: 'Sol Bek (DL)', role: 'DL' },
        { key: 'DC1', label: 'Sol Stoper (DC)', role: 'DC' },
        { key: 'DC2', label: 'Sağ Stoper (DC)', role: 'DC' },
        { key: 'DR', label: 'Sağ Bek (DR)', role: 'DR' },
        { key: 'MC1', label: 'İki Yönlü Orta Saha (MC)', role: 'MC' },
        { key: 'MC2', label: 'Defansif Oyun Kurucu (MC)', role: 'MC' },
        { key: 'AML', label: 'Sol Açık (AML)', role: 'AML' },
        { key: 'AMC', label: 'Ofansif Oyun Kurucu (AMC)', role: 'AMC' },
        { key: 'AMR', label: 'Sağ Açık (AMR)', role: 'AMR' },
        { key: 'ST', label: 'Yaratıcı Forvet (ST)', role: 'ST' },
      ];
  }
}

export function autoAssignLineup(
  allPlayers: RawPlayer[],
  formation: '4-2-3-1' | '4-3-3' | '3-5-2' | '4-4-2'
): { [positionKey: string]: string } {
  const bjk = allPlayers.filter(p => p.Takim === 'Besiktas');
  const positions = getFormationPositions(formation);
  const assigned: { [key: string]: string } = {};
  const usedNames = new Set<string>();

  // Helper to pick the best available healthy player for a position
  const pickBest = (role: string) => {
    // Filter healthy players not yet assigned
    const candidates = bjk.filter(p => !usedNames.has(p.Ad) && (p.injuredWeeks || 0) === 0);
    
    // Sort by role suitability first, then by stamina, then by prices
    candidates.sort((a, b) => {
      const suitA = calculateSuitability(a, role);
      const suitB = calculateSuitability(b, role);
      if (suitA !== suitB) return suitB - suitA;
      return (b.stamina || 100) - (a.stamina || 100);
    });

    if (candidates.length > 0) {
      const chosen = candidates[0];
      usedNames.add(chosen.Ad);
      return chosen.Ad;
    }
    return '';
  };

  // Step 1: Assign each position
  positions.forEach(pos => {
    assigned[pos.key] = pickBest(pos.role);
  });

  // Step 2: Backup fill-up for any empty slots
  positions.forEach(pos => {
    if (!assigned[pos.key]) {
      const candidates = bjk.filter(p => !usedNames.has(p.Ad) && (p.injuredWeeks || 0) === 0);
      if (candidates.length > 0) {
        assigned[pos.key] = candidates[0].Ad;
        usedNames.add(candidates[0].Ad);
      }
    }
  });

  return assigned;
}

export function getPositionCoordinates(key: string, formation: string): { top: string, left: string } {
  // returns percent positions on a portrait pitch layout
  switch (key) {
    case 'GK': return { top: '86%', left: '50%' };
    case 'DL': return { top: '70%', left: '15%' };
    case 'DR': return { top: '70%', left: '85%' };
    
    // Center backs
    case 'DC1': return { top: '74%', left: '33%' };
    case 'DC2': return { top: '74%', left: '67%' };
    case 'DC3': return { top: '74%', left: '50%' }; // used in 3-5-2
    
    // Midfielders
    case 'MC1': return { top: '50%', left: '30%' };
    case 'MC2': return { top: '50%', left: '70%' };
    case 'MC3': {
      if (formation === '3-5-2') return { top: '35%', left: '50%' };
      return { top: '50%', left: '50%' }; // in 4-3-3 or 3-5-2
    }
    case 'ML': return { top: '48%', left: '15%' }; // 3-5-2 or 4-4-2
    case 'MR': return { top: '48%', left: '85%' }; // 3-5-2 or 4-4-2
    
    // Attacking Midfielders
    case 'AML': return { top: '28%', left: '15%' };
    case 'AMC': return { top: '28%', left: '50%' };
    case 'AMR': return { top: '28%', left: '85%' };
    
    // Forvets
    case 'ST': return { top: '10%', left: '50%' };
    case 'ST1': return { top: '10%', left: '33%' };
    case 'ST2': return { top: '10%', left: '67%' };
    
    default: return { top: '50%', left: '50%' };
  }
}
