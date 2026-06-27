/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  Users,
  Sliders,
  TrendingUp,
  Award,
  Wallet,
  Play,
  ArrowRightLeft,
  ChevronRight,
  RotateCcw,
  BookOpen,
  Calendar,
  AlertCircle,
  Eye,
  CheckCircle2,
  ChevronLeft,
  Flame,
  Star,
  Sparkles
} from 'lucide-react';

import { RawPlayer, FMPlayer, Standing, Fixture, TeamTactics, MatchResult } from './types';
import { INITIAL_PLAYERS, INITIAL_TRANSFER_MARKET, INITIAL_FIXTURES, TEAM_DETAILS, generateFreshFreeAgents } from './data';
import { calculateFMAttributes, calculateTeamStrength } from './engine/fmEngine';
import { simulateMatch } from './engine/matchEngine';
import LiveMatchCanvas from './components/LiveMatchCanvas';
import { calculateSuitability, getFormationPositions, autoAssignLineup, getPositionCoordinates } from './utils';

export default function App() {
  // --- CORE GAME STATE ---
  const [currentWeek, setCurrentWeek] = useState(1);
  const [season, setSeason] = useState(1);
  const [budget, setBudget] = useState(25000000); // 25,000,000 € Beşiktaş initial budget
  const [players, setPlayers] = useState<RawPlayer[]>(() =>
    INITIAL_PLAYERS.map(p => ({ ...p, stamina: p.stamina ?? 100, injuredWeeks: p.injuredWeeks ?? 0 }))
  );
  const [transferMarket, setTransferMarket] = useState<RawPlayer[]>(() =>
    INITIAL_TRANSFER_MARKET.map(p => ({ ...p, stamina: p.stamina ?? 100, injuredWeeks: p.injuredWeeks ?? 0 }))
  );
  const [fixtures, setFixtures] = useState<Fixture[]>(() =>
    INITIAL_FIXTURES.map(f => ({ ...f, oynandi: false }))
  );
  const [standings, setStandings] = useState<Standing[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'roster' | 'tactics' | 'transfers' | 'standings'>('dashboard');
  const [selectedPlayer, setSelectedPlayer] = useState<FMPlayer | null>(null);
  const [transferPositionFilter, setTransferPositionFilter] = useState<string>('TÜMÜ');
  const [skoraGoreTaktikAdapte, setSkoraGoreTaktikAdapte] = useState<boolean>(false);
  
  // Tactical guidelines state
  const [tactics, setTactics] = useState<TeamTactics>({
    mentalite: 'Miracle1 Gegenpress',
    genislik: 'Normal',
    tempo: 'Yüksek',
    pasBoyu: 'Kısa',
    presSikligi: 'Yoğun',
    formation: '4-2-3-1',
  });

  // News/Logs Feed
  const [news, setNews] = useState<Array<{ id: string; week: number; title: string; content: string; type: 'info' | 'success' | 'warning' }>>([
    {
      id: 'news_start',
      week: 1,
      title: "Yeni Sezon Heyecanı Başladı!",
      content: "Beşiktaş yönetim kurulu size güveniyor. 25,000,000 € bütçe ile Miracle1 Gegenpress taktiğini sahaya yansıtın!",
      type: 'success'
    }
  ]);

  // Live match state
  const [liveMatch, setLiveMatch] = useState<{ evTakim: string; depTakim: string; fixtureId: number } | null>(null);
  const [preMatchFixture, setPreMatchFixture] = useState<Fixture | null>(null);
  const [userLineup, setUserLineup] = useState<{ [positionKey: string]: string }>({});
  const [editingSlot, setEditingSlot] = useState<{ key: string; role: string; label: string } | null>(null);

  // Recalculate standings and team ratings when players list changes
  useEffect(() => {
    recalculateStandings();
  }, [fixtures]);

  const recalculateStandings = () => {
    const teams = ["Besiktas", "Galatasaray", "Fenerbahce", "Trabzonspor"];
    const initialStandings: { [key: string]: Standing } = {};
    
    teams.forEach(t => {
      initialStandings[t] = { Takim: t, O: 0, G: 0, B: 0, M: 0, AG: 0, YG: 0, AV: 0, Puan: 0 };
    });

    fixtures.forEach(f => {
      if (f.oynandi && f.skor) {
        const s = f.skor;
        // Home
        initialStandings[s.evTakim].O += 1;
        initialStandings[s.evTakim].AG += s.evGol;
        initialStandings[s.evTakim].YG += s.depGol;
        // Away
        initialStandings[s.depTakim].O += 1;
        initialStandings[s.depTakim].AG += s.depGol;
        initialStandings[s.depTakim].YG += s.evGol;

        if (s.evGol > s.depGol) {
          initialStandings[s.evTakim].G += 1;
          initialStandings[s.evTakim].Puan += 3;
          initialStandings[s.depTakim].M += 1;
        } else if (s.depGol > s.evGol) {
          initialStandings[s.depTakim].G += 1;
          initialStandings[s.depTakim].Puan += 3;
          initialStandings[s.evTakim].M += 1;
        } else {
          initialStandings[s.evTakim].B += 1;
          initialStandings[s.evTakim].Puan += 1;
          initialStandings[s.depTakim].B += 1;
          initialStandings[s.depTakim].Puan += 1;
        }
      }
    });

    const list = Object.values(initialStandings).map(s => {
      s.AV = s.AG - s.YG;
      return s;
    });

    // Sort by Points, Goal Difference, Goals For, then alphabetically
    list.sort((a, b) => {
      if (b.Puan !== a.Puan) return b.Puan - a.Puan;
      if (b.AV !== a.AV) return b.AV - a.AV;
      if (b.AG !== a.AG) return b.AG - a.AG;
      return a.Takim.localeCompare(b.Takim);
    });

    setStandings(list);
  };

  // FM Calculations for players across combined squad and transfer market pool
  const allFmPlayers = React.useMemo(() => calculateFMAttributes([...players, ...transferMarket]), [players, transferMarket]);
  const bjkPlayers = React.useMemo(() => allFmPlayers.filter(p => p.Takim === 'Besiktas'), [allFmPlayers]);
  const freeAgents = React.useMemo(() => allFmPlayers.filter(p => p.Takim === 'Serbest'), [allFmPlayers]);
  
  const filteredFreeAgents = React.useMemo(() => {
    if (transferPositionFilter === 'TÜMÜ') return freeAgents;
    if (transferPositionFilter === 'SK (GK)') return freeAgents.filter(p => p.Mevki === 'GK');
    return freeAgents.filter(p => p.Mevki === transferPositionFilter);
  }, [freeAgents, transferPositionFilter]);

  const bjkStrength = React.useMemo(() => calculateTeamStrength(players.filter(p => p.Takim === 'Besiktas'), [...players, ...transferMarket]), [players, transferMarket]);

  // Smart Budget Transfer Recommendations (At least 3 smart suggestions based on budget and position needs)
  const budgetRecommendations = React.useMemo(() => {
    // Filter free agents that are affordable
    const affordable = freeAgents.filter(p => p.Fiyat <= budget);
    if (affordable.length === 0) return [];

    // Sort by best role score descending to get the best players
    const sortedByScore = [...affordable].sort((a, b) => b.bestRoleScore - a.bestRoleScore);

    // Analyze BJK players' average role score by position to see what we need
    const posScores: { [key: string]: number } = {};
    const posCounts: { [key: string]: number } = {};
    bjkPlayers.forEach(p => {
      posScores[p.Mevki] = (posScores[p.Mevki] || 0) + p.bestRoleScore;
      posCounts[p.Mevki] = (posCounts[p.Mevki] || 0) + 1;
    });

    // Positions of need: positions with lowest average score or missing entirely
    const positionsOfNeed = ['GK', 'DC', 'MC', 'ST', 'AMC', 'AML', 'AMR', 'DL', 'DR'].sort((a, b) => {
      const avgA = posCounts[a] ? (posScores[a] / posCounts[a]) : 0;
      const avgB = posCounts[b] ? (posScores[b] / posCounts[b]) : 0;
      return avgA - avgB; // lowest average score first (position of need)
    });

    const selectedRecs: FMPlayer[] = [];

    // 1. Elite Star: The absolute best player we can afford right now
    const eliteTarget = sortedByScore[0];
    if (eliteTarget) {
      selectedRecs.push(eliteTarget);
    }

    // 2. Best Bargain: highest ratio of bestRoleScore / Fiyat
    const sortedByBargain = [...affordable]
      .filter(p => !selectedRecs.some(r => r.Ad === p.Ad))
      .sort((a, b) => (b.bestRoleScore / b.Fiyat) - (a.bestRoleScore / a.Fiyat));
    const bargainTarget = sortedByBargain[0];
    if (bargainTarget) {
      selectedRecs.push(bargainTarget);
    }

    // 3. Best player in a Position of Need
    for (const needPos of positionsOfNeed) {
      const bestForPos = sortedByScore.find(p => p.Mevki === needPos && !selectedRecs.some(r => r.Ad === p.Ad));
      if (bestForPos) {
        selectedRecs.push(bestForPos);
        break;
      }
    }

    // Fallbacks if we couldn't get 3 distinct players
    while (selectedRecs.length < 3 && sortedByScore.length > selectedRecs.length) {
      const fallback = sortedByScore.find(p => !selectedRecs.some(r => r.Ad === p.Ad));
      if (fallback) {
        selectedRecs.push(fallback);
      } else {
        break;
      }
    }

    return selectedRecs.slice(0, 3);
  }, [freeAgents, bjkPlayers, budget]);

  // --- ACTIONS ---

  // Scenario quick shortcut (exactly as run in Python script)
  const applyScenarioTransfer = () => {
    // 1. Sell Ersin Destanoğlu for 1.5M €
    const ersin = players.find(p => p.Ad === "Ersin Destanoglu" && p.Takim === 'Besiktas');
    // 2. Buy Alexander Nübel for 10M €
    const nubel = transferMarket.find(p => p.Ad === "Alexander Nubel");

    if (!ersin || !nubel) {
      addNews("Transfer İptal", "Ersin Destanoğlu veya Alexander Nübel bulunamadı. Muhtemelen transfer zaten gerçekleşti.", "warning");
      return;
    }

    const netCost = nubel.Fiyat - ersin.Fiyat; // 10,000,000 - 1,500,000 = 8,500,000
    if (budget < netCost) {
      addNews("Yetersiz Bütçe", "Alexander Nübel'i almak için transfer bütçeniz yetersiz!", "warning");
      return;
    }

    // Sell Ersin
    const updatedPlayers = players.filter(p => p.Ad !== "Ersin Destanoglu");
    const ersinReleased = { ...ersin, Takim: "Serbest" };
    
    // Buy Nubel
    const nubelAcquired = { ...nubel, Takim: "Besiktas" };
    
    setPlayers([...updatedPlayers, nubelAcquired]);
    setTransferMarket(prev => prev.filter(p => p.Ad !== "Alexander Nubel").concat(ersinReleased));
    setBudget(prev => prev - netCost);

    addNews(
      "🤝 Scenario Başarıyla Uygulandı!",
      "Hızlı transfer tamamlandı! Ersin Destanoğlu 1,500,000 € karşılığında satıldı ve yerine 10,000,000 € bedelle kaleci Alexander Nübel transfer edildi.",
      "success"
    );
  };

  // Custom single transfer
  const buyPlayer = (player: RawPlayer) => {
    if (budget < player.Fiyat) {
      addNews("Yetersiz Bütçe", `${player.Ad} transferi için yeterli bütçeniz yok! Gerekli: ${player.Fiyat.toLocaleString()} €`, "warning");
      return;
    }

    // Update roster and transfer list
    const boughtPlayer = { ...player, Takim: 'Besiktas', stamina: player.stamina ?? 100, injuredWeeks: player.injuredWeeks ?? 0 };
    setPlayers(prev => [...prev, boughtPlayer]);
    setTransferMarket(prev => prev.filter(p => p.Ad !== player.Ad));
    setBudget(prev => prev - player.Fiyat);

    addNews(
      "🤝 Yeni Transfer!",
      `${player.Ad} ile sözleşme imzalandı! Beşiktaş'a katılan yıldız oyuncu taraftarları heyecanlandırdı. Maliyet: ${player.Fiyat.toLocaleString()} €`,
      "success"
    );
  };

  const sellPlayer = (player: RawPlayer) => {
    // Free player to market
    setPlayers(prev => prev.filter(p => p.Ad !== player.Ad));
    const soldPlayer = { ...player, Takim: 'Serbest' };
    setTransferMarket(prev => [...prev, soldPlayer]);
    setBudget(prev => prev + player.Fiyat);

    addNews(
      "🔄 Oyuncu Satıldı",
      `${player.Ad} kulüpten ayrıldı. Kasamıza giren transfer bedeli: ${player.Fiyat.toLocaleString()} €`,
      "info"
    );
  };

  const addNews = (title: string, content: string, type: 'info' | 'success' | 'warning' = 'info') => {
    setNews(prev => [
      { id: Math.random().toString(), week: currentWeek, title, content, type },
      ...prev
    ]);
  };

  // Simulate whole week matches instantly (without watching)
  const simulateWholeWeek = () => {
    const weekFixtures = fixtures.filter(f => f.hafta === currentWeek && !f.oynandi);
    if (weekFixtures.length === 0) {
      addNews("Hafta Oynandı", "Bu haftaki tüm maçlar zaten oynanmış durumda.", "warning");
      return;
    }

    const updatedFixtures = [...fixtures];
    
    weekFixtures.forEach(f => {
      const res = simulateMatch(f.evTakim, f.depTakim, players);
      const index = updatedFixtures.findIndex(uf => uf.id === f.id);
      if (index !== -1) {
        updatedFixtures[index] = { ...f, oynandi: true, skor: res };
      }
    });

    // Process stamina/injury progression for Beşiktaş players on simulated week
    const bjkGame = weekFixtures.find(f => f.evTakim === 'Besiktas' || f.depTakim === 'Besiktas');
    if (bjkGame) {
      const autoLineup = autoAssignLineup(players, tactics.formation || '4-2-3-1');
      advanceSquadWeek(Object.values(autoLineup));
    }

    setFixtures(updatedFixtures);

    addNews(
      `📅 Hafta ${currentWeek} Sonuçlandı!`,
      `Haftanın tüm derbi karşılaşmaları simüle edildi. Puan durumu güncellendi.`,
      "info"
    );

    // Advance to next week if possible
    if (currentWeek < 6) {
      setCurrentWeek(prev => prev + 1);
    } else {
      // If we are at week 6, and simulated all, we are ready for season end!
      // Set currentWeek to 7 to show season end celebration immediately!
      setCurrentWeek(7);
      addNews("🏆 Sezon Sonu!", "6 haftalık çift devreli Süper Lig sona erdi! Şampiyonu görmek için Puan Durumu tablosuna göz atın.", "success");
    }
  };

  // Launch live match screen
  const startLiveMatch = (fixture: Fixture) => {
    setPreMatchFixture(fixture);
    const initialLineup = autoAssignLineup(players, tactics.formation || '4-2-3-1');
    setUserLineup(initialLineup);
  };

  // Resolve active live match
  const handleLiveMatchFinish = (result: MatchResult) => {
    // 1. Update the finished fixture with score
    const updatedFixtures = fixtures.map(f => {
      if (f.id === liveMatch?.fixtureId) {
        return { ...f, oynandi: true, skor: result };
      }
      return f;
    });

    // 2. Simulate the OTHER game of the active week instantly
    const otherFixture = updatedFixtures.find(f => f.hafta === currentWeek && !f.oynandi);
    let finalFixtures = updatedFixtures;
    if (otherFixture) {
      const otherResult = simulateMatch(otherFixture.evTakim, otherFixture.depTakim, players);
      finalFixtures = updatedFixtures.map(f => {
        if (f.id === otherFixture.id) {
          return { ...f, oynandi: true, skor: otherResult };
        }
        return f;
      });
    }

    // Process stamina and injury week advancement for user players
    const playedNames = Object.values(userLineup) as string[];
    advanceSquadWeek(playedNames);

    setFixtures(finalFixtures);
    setLiveMatch(null);

    addNews(
      "📺 Canlı Maç Yayını Bitti",
      `Karşılaşma sona erdi! Derbiyi can kulağıyla izleyen taraftarlar skor karşısında heyecanlandı. Haftanın diğer maçları da simüle edildi.`,
      "success"
    );

    // Advance week
    if (currentWeek < 6) {
      setCurrentWeek(prev => prev + 1);
    } else {
      // Set currentWeek to 7 to show season end celebration immediately!
      setCurrentWeek(7);
      addNews("🏆 Sezon Sonu!", "6 haftalık çift devreli Süper Lig sona erdi! Şampiyonu görmek için Puan Durumu tablosuna göz atın.", "success");
    }
  };

  // Process stamina consumption, injury healing and check for match injuries
  const advanceSquadWeek = (playedPlayerNames: string[]) => {
    setPlayers(prevPlayers => {
      return prevPlayers.map(p => {
        if (p.Takim !== 'Besiktas') return p;

        let stamina = p.stamina ?? 100;
        let injuredWeeks = p.injuredWeeks ?? 0;

        // Decrement injury weeks if already injured
        if (injuredWeeks > 0) {
          injuredWeeks = Math.max(0, injuredWeeks - 1);
          if (injuredWeeks === 0) {
            addNews(
              "🚑 Sakatlıktan Dönüş!",
              `${p.Ad} nihayet sakatlığını tamamen atlattı ve takımla idmanlara başladı! Kondisyonu yeniden toparlanıyor.`,
              "success"
            );
            stamina = 80; // Starts with 80% fitness when recovered
          }
        } else {
          // If the player played in the match
          if (playedPlayerNames.includes(p.Ad)) {
            // Stamina drain is lower for high Dayaniklik players
            const drain = Math.round(30 - (p.Dayaniklik || 10) / 4);
            stamina = Math.max(10, stamina - drain);

            // Risk of injury during the match
            // Higher risk for lower stamina
            const injuryRisk = stamina < 70 ? 0.08 : 0.03;
            if (Math.random() < injuryRisk) {
              const weeks = Math.floor(Math.random() * 2) + 1; // 1 or 2 weeks
              injuredWeeks = weeks;
              stamina = Math.max(5, stamina - 20);
              addNews(
                "🚨 Sakatlık Şoku!",
                `Beşiktaş'ta şok sakatlık! Maçta darbe alan yıldız oyuncumuz ${p.Ad}, yapılan ilk tetkiklere göre ${weeks} hafta sahalardan uzak kalacak!`,
                "warning"
              );
            }
          } else {
            // Player rested on bench or stands -> recovers stamina
            stamina = Math.min(100, stamina + 25);
          }
        }

        return { ...p, stamina, injuredWeeks };
      });
    });
  };

  const startNextSeason = () => {
    // 1. Calculate final standing position of Besiktas
    const userPos = standings.findIndex(s => s.Takim === 'Besiktas');
    const userRank = userPos === -1 ? 4 : userPos + 1;

    // 2. Determine prize money based on rank
    let prize = 3000000; // default 4th
    if (userRank === 1) prize = 15000000;
    else if (userRank === 2) prize = 10000000;
    else if (userRank === 3) prize = 6000000;

    const sponsorBonus = 10000000; // general sponsor budget bonus
    const totalAward = prize + sponsorBonus;

    // 3. Add to budget
    setBudget(prev => prev + totalAward);

    // 4. Increment season count
    setSeason(prev => prev + 1);

    // 5. Reset week to 1
    setCurrentWeek(1);

    // 6. Reset fixtures (all oynandi to false, clear skor)
    setFixtures(INITIAL_FIXTURES.map(f => ({ ...f, oynandi: false })));

    // Aging progression & regression core function
    const applyAging = (playerList: RawPlayer[]): RawPlayer[] => {
      return playerList.map(p => {
        const newAge = p.Yas + 1;
        let updatedPlayer = { ...p, Yas: newAge };

        // Young players (under 25) grow!
        if (newAge < 25) {
          const isGK = p.Mevki === 'GK';
          const possibleAttributes: Array<keyof RawPlayer> = isGK 
            ? ['Pas', 'Hava', 'Kurtaris', 'Dayaniklik'] 
            : ['Sut', 'Top_Tasma', 'Pas', 'Top_Calma', 'Pas_Arasi', 'Orta', 'Hava', 'Dayaniklik'];
          
          const numAttributesToImprove = 2;
          const shufAttrs = [...possibleAttributes].sort(() => Math.random() - 0.5);
          const attrsToImprove = shufAttrs.slice(0, numAttributesToImprove);
          
          attrsToImprove.forEach(attr => {
            const val = updatedPlayer[attr] as number;
            if (val > 0 || attr === 'Kurtaris' || attr === 'Sut' || attr === 'Pas') {
              const gain = Math.random() > 0.45 ? 2 : 1;
              (updatedPlayer[attr] as number) = Math.min(20, val + gain);
            }
          });

          // Price increase (15% - 40%)
          const priceMultiplier = 1.15 + Math.random() * 0.25;
          updatedPlayer.Fiyat = Math.round(p.Fiyat * priceMultiplier);
        } 
        // Older players regress! (Outfielders 30+, GKs 33+)
        else if ((p.Mevki !== 'GK' && newAge > 29) || (p.Mevki === 'GK' && newAge > 32)) {
          const isGK = p.Mevki === 'GK';
          const possibleAttributes: Array<keyof RawPlayer> = isGK
            ? ['Kurtaris', 'Dayaniklik']
            : ['Top_Tasma', 'Dayaniklik', 'Sut', 'Pas'];

          possibleAttributes.forEach(attr => {
            const val = updatedPlayer[attr] as number;
            if (val > 1) {
              const loss = Math.random() > 0.5 ? 2 : 1;
              (updatedPlayer[attr] as number) = Math.max(1, val - loss);
            }
          });

          // Price decrease (10% - 25%)
          const priceMultiplier = 0.75 + Math.random() * 0.15;
          updatedPlayer.Fiyat = Math.round(p.Fiyat * priceMultiplier);
        } 
        // Prime age players (25-29 for outfield, 25-32 for GKs) are stable with minor value adjustments
        else {
          const priceMultiplier = 0.98 + Math.random() * 0.04;
          updatedPlayer.Fiyat = Math.round(p.Fiyat * priceMultiplier);
        }

        updatedPlayer.Fiyat = Math.max(100000, updatedPlayer.Fiyat);
        return updatedPlayer;
      });
    };

    // Apply aging to active team players
    const agedPlayers = applyAging(players);
    setPlayers(agedPlayers);

    // 6b. Refresh at least 33% of the transfer market (free agents) + Apply Aging to market
    setTransferMarket(prev => {
      const freeAgentsOnly = prev.filter(p => p.Takim === 'Serbest');
      const otherTeamsPlayers = prev.filter(p => p.Takim !== 'Serbest');
      
      const totalCount = freeAgentsOnly.length;
      const keepCount = Math.floor(totalCount * 0.67); // keep 67%, discard 33%
      const replaceCount = totalCount - keepCount; // replace 33%

      // Shuffle and select which ones to keep
      const shuffledFreeAgents = [...freeAgentsOnly].sort(() => Math.random() - 0.5);
      const keptFreeAgents = shuffledFreeAgents.slice(0, keepCount);

      // Generate replacement players
      const existingNames = [...players.map(p => p.Ad), ...keptFreeAgents.map(p => p.Ad)];
      const brandNewPlayers = generateFreshFreeAgents(replaceCount, existingNames);

      const refreshedMarket = [...keptFreeAgents, ...brandNewPlayers, ...otherTeamsPlayers];
      return applyAging(refreshedMarket);
    });

    // 7. Push a glorious career news log
    setNews(prev => [
      {
        id: Math.random().toString(),
        week: 1,
        title: `🏆 Sezon ${season + 1} Başladı!`,
        content: `Önceki sezonu ${userRank}. sırada tamamlayan Beşiktaş'a yönetim ve sponsorlar tarafından ${totalAward.toLocaleString()} € değerinde yeni bütçe tahsis edildi! Tüm oyuncuların yaşları 1 yıl ilerledi, genç yetenekleriniz gelişti ve yaşlanan emektarların özellikleri geriledi. Transfer pazarı %33 oranında yeni oyuncularla tazelendi!`,
        type: 'success'
      },
      ...prev
    ]);

    // 8. Move to dashboard
    setActiveTab('dashboard');
  };

  const restartSeason = () => {
    setCurrentWeek(1);
    setSeason(1);
    setBudget(25000000);
    setPlayers(INITIAL_PLAYERS.map(p => ({ ...p, stamina: 100, injuredWeeks: 0 })));
    setTransferMarket(INITIAL_TRANSFER_MARKET.map(p => ({ ...p, stamina: 100, injuredWeeks: 0 })));
    setFixtures(INITIAL_FIXTURES.map(f => ({ ...f, oynandi: false })));
    setActiveTab('dashboard');
    setNews([
      {
        id: 'news_restart',
        week: 1,
        title: "Sıfırdan Başlangıç!",
        content: "Yeni bir kariyer başladı. Lig heyecanı yeniden canlanıyor!",
        type: 'success'
      }
    ]);
  };

  const currentWeekFixtures = fixtures.filter(f => f.hafta === currentWeek);
  const playerFixture = currentWeekFixtures.find(f => f.evTakim === 'Besiktas' || f.depTakim === 'Besiktas');

  const handleSelectPlayer = (playerName: string) => {
    if (!editingSlot) return;
    
    const nextLineup = { ...userLineup };
    
    // If the player is already assigned to a different slot, swap them!
    const previousSlot = Object.keys(nextLineup).find(key => nextLineup[key] === playerName);
    if (previousSlot) {
      nextLineup[previousSlot] = nextLineup[editingSlot.key] || '';
    }
    
    nextLineup[editingSlot.key] = playerName;
    setUserLineup(nextLineup);
    setEditingSlot(null);
  };

  return (
    <div className="min-h-screen bg-theme-bg text-theme-text-primary font-sans flex flex-col selection:bg-theme-accent/35 selection:text-theme-accent-light">
      {/* Active Live Match Modal Layer */}
      {liveMatch && (
        <div className="fixed inset-0 bg-theme-bg z-50 overflow-y-auto p-2 sm:p-4 md:p-8 flex flex-col justify-start items-center">
          <div className="w-full max-w-5xl">
            <LiveMatchCanvas
              evTakim={liveMatch.evTakim}
              depTakim={liveMatch.depTakim}
              evPlayers={players.filter(p => p.Takim === liveMatch.evTakim)}
              depPlayers={players.filter(p => p.Takim === liveMatch.depTakim)}
              tactics={tactics}
              skoraGoreTaktikAdapte={skoraGoreTaktikAdapte}
              userLineupNames={Object.values(userLineup)}
              onMatchFinish={handleLiveMatchFinish}
            />
          </div>
        </div>
      )}

      {/* Pre-Match Tactical Lineup Preparation Modal Layer */}
      {preMatchFixture && (() => {
        const isUserHome = preMatchFixture.evTakim === 'Besiktas';
        const oppTeamName = isUserHome ? preMatchFixture.depTakim : preMatchFixture.evTakim;
        const bjkPlayers = players.filter(p => p.Takim === 'Besiktas');
        
        // Calculate strengths
        const bjkStrength = calculateTeamStrength(bjkPlayers, [...players, ...transferMarket]);
        // Find opposition strength dynamically
        const oppPlayers = [...players, ...transferMarket].filter(p => p.Takim === oppTeamName);
        const oppStrength = calculateTeamStrength(oppPlayers, [...players, ...transferMarket]);

        const currentFormation = tactics.formation || '4-2-3-1';
        const positionSlots = getFormationPositions(currentFormation);

        return (
          <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-50 overflow-y-auto p-4 md:p-8 flex flex-col items-center">
            <div className="w-full max-w-5xl bg-theme-surface border border-theme-border p-5 md:p-7 rounded-sm shadow-2xl flex flex-col gap-6 relative animate-fade-in">
              
              {/* Close Button */}
              <button 
                onClick={() => {
                  setPreMatchFixture(null);
                  setEditingSlot(null);
                }}
                className="absolute top-4 right-4 text-theme-text-secondary hover:text-theme-text-primary text-xs font-mono border border-theme-border px-3 py-1 bg-theme-bg hover:bg-theme-surface transition-all cursor-pointer rounded-sm"
              >
                Kapat ✕
              </button>

              {/* 1. MATCH DAY BANNER HEADER */}
              <div className="bg-gradient-to-r from-slate-900 to-slate-950 p-6 rounded-sm border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-theme-accent via-theme-accent-light to-theme-accent/20 blur-xs" />
                
                {/* Home team */}
                <div className="flex items-center gap-4 w-full md:w-2/5 justify-end">
                  <div className="text-right">
                    <h3 className="text-xl font-serif italic font-extrabold text-white tracking-tight">{isUserHome ? 'Beşiktaş' : oppTeamName}</h3>
                    <p className="text-[10px] font-mono tracking-wider text-emerald-400 mt-1 uppercase font-bold">
                      {isUserHome 
                        ? `Güç: H:${bjkStrength.hucumGucu} - S:${bjkStrength.savunmaGucu}` 
                        : `Güç: H:${oppStrength.hucumGucu} - S:${oppStrength.savunmaGucu}`
                      }
                    </p>
                  </div>
                  <span className="text-4xl filter drop-shadow-md shrink-0">
                    {isUserHome ? '🦅' : (TEAM_DETAILS[oppTeamName]?.logoTxt || '🦁')}
                  </span>
                </div>

                {/* VS */}
                <div className="flex flex-col items-center shrink-0 px-4">
                  <span className="text-[10px] font-mono font-black tracking-widest text-slate-500 bg-slate-900 border border-slate-800 px-3 py-1 rounded-full uppercase">
                    HAFTA {preMatchFixture.hafta}
                  </span>
                  <span className="text-3xl font-serif italic font-black text-theme-accent-light mt-1">VS</span>
                </div>

                {/* Away team */}
                <div className="flex items-center gap-4 w-full md:w-2/5 justify-start">
                  <span className="text-4xl filter drop-shadow-md shrink-0">
                    {!isUserHome ? '🦅' : (TEAM_DETAILS[oppTeamName]?.logoTxt || '🦁')}
                  </span>
                  <div>
                    <h3 className="text-xl font-serif italic font-extrabold text-white tracking-tight">{!isUserHome ? 'Beşiktaş' : oppTeamName}</h3>
                    <p className="text-[10px] font-mono tracking-wider text-emerald-400 mt-1 uppercase font-bold">
                      {!isUserHome 
                        ? `Güç: H:${bjkStrength.hucumGucu} - S:${bjkStrength.savunmaGucu}` 
                        : `Güç: H:${oppStrength.hucumGucu} - S:${oppStrength.savunmaGucu}`
                      }
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. SQUAD INJURY / FITNESS BANNER */}
              {bjkPlayers.some(p => p.injuredWeeks && p.injuredWeeks > 0) && (
                <div className="bg-red-950/20 border border-red-500/20 p-3 rounded-sm flex items-center gap-3">
                  <span className="text-red-400 animate-pulse">🚑</span>
                  <div className="text-xs text-red-300">
                    <span className="font-bold">Sakatlık Raporu:</span>{' '}
                    {bjkPlayers
                      .filter(p => p.injuredWeeks && p.injuredWeeks > 0)
                      .map(p => `${p.Ad} (${p.injuredWeeks} Hafta)` )
                      .join(', ')}
                    {' - Sakat oyuncular kadroya alınamaz, yerlerine alternatif oyuncu seçmelisiniz.'}
                  </div>
                </div>
              )}

              {/* 3. CONTROLS BAR: FORMATION SELECTOR */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-theme-bg p-4 rounded-sm border border-theme-border">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold uppercase text-theme-text-secondary">Takım Dizilişi:</span>
                  <div className="flex gap-1">
                    {(['4-2-3-1', '4-3-3', '3-5-2', '4-4-2'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => {
                          setTactics(prev => ({ ...prev, formation: f }));
                          const nextLineup = autoAssignLineup(players, f);
                          setUserLineup(nextLineup);
                        }}
                        className={`px-3 py-1 text-xs font-mono font-bold border transition-all cursor-pointer rounded-xs ${
                          currentFormation === f
                            ? 'bg-theme-accent text-white border-theme-accent'
                            : 'bg-theme-surface border-theme-border text-theme-text-secondary hover:text-theme-text-primary hover:bg-theme-bg'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const opt = autoAssignLineup(players, currentFormation);
                      setUserLineup(opt);
                      addNews("📋 Kadro Kuruldu", "Kondisyon ve mevki uyumu en iyi olan 11 oyuncunuz otomatik dizildi.", "success");
                    }}
                    className="px-3.5 py-1.5 text-xs font-mono font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 hover:border-slate-600 transition-all cursor-pointer rounded-sm"
                  >
                    Otomatik Kadro Seç
                  </button>
                </div>
              </div>

              {/* 4. MAIN WORKSPACE: PITCH ON LEFT, SQUAD REPORT ON RIGHT */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Visual Chalkboard Pitch (Left - 7 Columns) */}
                <div className="lg:col-span-7 flex flex-col gap-3">
                  <div className="text-xs font-mono uppercase text-theme-text-secondary flex items-center justify-between px-1">
                    <span>Tactical Field Setup (Tıkla ve Oyuncu Değiştir)</span>
                    <span className="text-[10px] text-theme-accent">Boşluk kalmamalıdır</span>
                  </div>
                  
                  {/* Chalkboard field canvas */}
                  <div className="bg-emerald-950/30 border-4 border-emerald-500/20 rounded-md relative h-[480px] overflow-hidden shadow-2xl bg-gradient-to-b from-emerald-950/40 via-emerald-900/30 to-emerald-950/40">
                    
                    {/* Visual lines for football pitch */}
                    <div className="absolute inset-x-0 top-1/2 border-t-2 border-emerald-500/10" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border-2 border-emerald-500/10 rounded-full" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-16 border-b-2 border-x-2 border-emerald-500/10" />
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-16 border-t-2 border-x-2 border-emerald-500/10" />

                    {/* Position circle slots */}
                    {positionSlots.map(slot => {
                      const pos = getPositionCoordinates(slot.key, currentFormation);
                      const assignedName = userLineup[slot.key];
                      const assignedPlayer = bjkPlayers.find(p => p.Ad === assignedName);
                      
                      const suitability = assignedPlayer ? calculateSuitability(assignedPlayer, slot.role) : 0;
                      const stamina = assignedPlayer ? (assignedPlayer.stamina ?? 100) : 100;

                      return (
                        <div
                          key={slot.key}
                          onClick={() => setEditingSlot(slot)}
                          style={{ top: pos.top, left: pos.left }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group cursor-pointer z-10"
                        >
                          {/* Circle token */}
                          <div className={`w-11 h-11 rounded-full border-2 flex items-center justify-center font-bold text-xs shadow-md transition-all ${
                            assignedPlayer
                              ? 'bg-slate-900 border-white text-white group-hover:bg-theme-accent group-hover:border-theme-accent-light'
                              : 'bg-red-950/40 border-red-500/40 text-red-400 group-hover:bg-red-900/60 animate-pulse'
                          }`}>
                            {slot.key.replace(/[0-9]/g, '')}
                          </div>

                          {/* Player name label and fitness bar */}
                          <div className="bg-slate-950/90 text-[10px] text-white font-mono px-2 py-0.5 rounded-sm border border-slate-800 text-center max-w-[110px] truncate shadow-sm">
                            <div className="font-bold tracking-tight">{assignedPlayer ? assignedPlayer.Ad.split(' ')[1] || assignedPlayer.Ad : 'Seçilmedi'}</div>
                            {assignedPlayer && (
                              <div className="flex items-center gap-1.5 mt-0.5 text-[8px] justify-center text-slate-400">
                                <span className={stamina < 70 ? 'text-amber-400 font-bold' : 'text-emerald-400'}>%{stamina} Kond.</span>
                                <span>•</span>
                                <span className="text-theme-accent-light font-bold">%{suitability} Uyum</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Squad Stamina & Suitability Report */}
                <div className="lg:col-span-5 flex flex-col gap-4 self-stretch">
                  <div className="text-xs font-mono uppercase text-theme-text-secondary px-1">
                    Grup Kondisyonu & Sakatlık Takibi
                  </div>

                  {/* Healthy roster scrollbox */}
                  <div className="bg-theme-bg p-4 rounded-sm border border-theme-border flex flex-col gap-3 max-h-[480px] overflow-y-auto shadow-inner">
                    <h4 className="text-xs font-mono font-bold tracking-wide text-theme-text-primary border-b border-theme-border/50 pb-2">
                      KADRO KONDİSYONLARI
                    </h4>
                    
                    <div className="flex flex-col gap-2.5">
                      {bjkPlayers
                        .sort((a, b) => (a.stamina ?? 100) - (b.stamina ?? 100))
                        .map(p => {
                          const isInjured = (p.injuredWeeks ?? 0) > 0;
                          const isAssigned = Object.values(userLineup).includes(p.Ad);

                          return (
                            <div 
                              key={p.Ad} 
                              className={`flex items-center justify-between p-2 rounded-xs border transition-all text-xs ${
                                isInjured
                                  ? 'bg-red-950/15 border-red-900/40 opacity-70'
                                  : isAssigned
                                    ? 'bg-theme-surface border-theme-accent/30 hover:border-theme-accent/50'
                                    : 'bg-theme-surface border-theme-border hover:border-theme-text-secondary/30'
                              }`}
                            >
                              <div className="flex flex-col min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    isInjured 
                                      ? 'bg-red-500 animate-pulse' 
                                      : p.stamina && p.stamina < 70 
                                        ? 'bg-amber-400 animate-pulse' 
                                        : 'bg-emerald-400'
                                  }`} />
                                  <span className="font-bold text-theme-text-primary truncate">{p.Ad}</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] text-theme-text-secondary mt-0.5 font-mono">
                                  <span>{p.Mevki}</span>
                                  <span>•</span>
                                  <span className="text-slate-400">Değer: {(p.Fiyat / 1000000).toFixed(1)}M €</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                {isInjured ? (
                                  <span className="text-[10px] font-mono font-bold text-red-400 bg-red-950/40 border border-red-500/30 px-1.5 py-0.5 rounded-xs uppercase animate-pulse">
                                    SAKAT ({p.injuredWeeks} Hft)
                                  </span>
                                ) : (
                                  <div className="text-right font-mono">
                                    <div className={`font-bold ${p.stamina && p.stamina < 70 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                      %{p.stamina ?? 100} Kond.
                                    </div>
                                    {isAssigned && (
                                      <span className="text-[9px] font-bold text-theme-accent-light uppercase">İLK 11</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      }
                    </div>
                  </div>
                </div>

              </div>

              {/* 5. SELECTION OVERLAY MODAL */}
              {editingSlot && (() => {
                const candidates = bjkPlayers
                  .filter(p => (p.injuredWeeks ?? 0) === 0)
                  .map(p => ({
                    player: p,
                    suitability: calculateSuitability(p, editingSlot.role),
                  }))
                  .sort((a, b) => b.suitability - a.suitability || (b.player.stamina ?? 100) - (a.player.stamina ?? 100));

                return (
                  <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
                    <div className="bg-theme-surface border border-theme-border w-full max-w-md rounded-sm p-5 shadow-2xl flex flex-col gap-4 animate-scale-in">
                      <div className="flex justify-between items-center border-b border-theme-border/50 pb-2.5">
                        <div className="flex flex-col">
                          <span className="text-xs font-mono font-bold text-theme-accent uppercase">MEVKİ DEĞİŞİKLİĞİ</span>
                          <span className="text-sm font-serif italic font-extrabold text-theme-text-primary">
                            {editingSlot.label} Pozisyonu
                          </span>
                        </div>
                        <button
                          onClick={() => setEditingSlot(null)}
                          className="text-theme-text-secondary hover:text-theme-text-primary font-mono text-xs cursor-pointer"
                        >
                          Kapat ✕
                        </button>
                      </div>

                      <p className="text-[10px] text-theme-text-secondary font-mono leading-relaxed bg-theme-bg p-2 rounded-xs border border-theme-border/50">
                        Seçilen oyuncu başka bir pozisyondaysa, iki oyuncunun yerleri otomatik olarak kaydırılacaktır.
                      </p>

                      <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                        {candidates.map(({ player, suitability }) => {
                          const isCurrentlyAssigned = Object.values(userLineup).includes(player.Ad);
                          const activeSlotKey = Object.keys(userLineup).find(key => userLineup[key] === player.Ad);

                          return (
                            <button
                              key={player.Ad}
                              onClick={() => handleSelectPlayer(player.Ad)}
                              className="w-full text-left p-2.5 rounded-xs border bg-theme-bg hover:bg-theme-surface border-theme-border hover:border-theme-accent/35 transition-all flex items-center justify-between gap-3 text-xs cursor-pointer group"
                            >
                              <div className="flex flex-col min-w-0">
                                <span className="font-bold text-theme-text-primary group-hover:text-theme-accent-light transition-all truncate">
                                  {player.Ad}
                                </span>
                                <div className="flex items-center gap-1.5 text-[9px] text-theme-text-secondary mt-0.5">
                                  <span className="font-mono bg-theme-surface px-1 py-0.5 border border-theme-border rounded-xs">Mevki: {player.Mevki}</span>
                                  <span>•</span>
                                  <span className={player.stamina && player.stamina < 70 ? 'text-amber-400 font-bold' : 'text-emerald-400'}>%{player.stamina ?? 100} Kondisyon</span>
                                </div>
                              </div>

                              <div className="flex flex-col items-end shrink-0 font-mono">
                                <span className={`text-[10px] font-bold ${
                                  suitability >= 90 ? 'text-emerald-400' : suitability >= 75 ? 'text-amber-400' : 'text-slate-400'
                                }`}>
                                  %{suitability} Uyum
                                </span>
                                {isCurrentlyAssigned && (
                                  <span className="text-[8px] font-bold text-theme-accent-light tracking-tighter uppercase mt-0.5">
                                    {activeSlotKey?.replace(/[0-9]/g, '')} Slotunda
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6. START MATCH ACTION PANEL */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-theme-border/50 pt-5 mt-2">
                <div className="text-xs font-mono text-theme-text-secondary leading-relaxed">
                  <span className="font-bold text-theme-text-primary">Kurallar:</span> Sahada 11 oyuncu olmak zorundadır. Taktik diziliminiz ve hazırlıklarınız simülatöre yansıtılacaktır.
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setPreMatchFixture(null);
                      setEditingSlot(null);
                    }}
                    className="px-4 py-2 text-xs font-mono font-bold bg-theme-bg border border-theme-border text-theme-text-primary hover:text-theme-accent-light rounded-sm transition-all cursor-pointer"
                  >
                    Vazgeç ve Çık
                  </button>

                  <button
                    onClick={() => {
                      const missingSlots = positionSlots.filter(s => !userLineup[s.key]);
                      if (missingSlots.length > 0) {
                        addNews("⚠️ Kadro Eksik!", "Maçı başlatabilmek için saha dizilimindeki tüm pozisyonlara birer oyuncu atamalısınız!", "warning");
                        return;
                      }

                      // Launch match
                      setLiveMatch({
                        evTakim: preMatchFixture.evTakim,
                        depTakim: preMatchFixture.depTakim,
                        fixtureId: preMatchFixture.id
                      });
                      
                      setPreMatchFixture(null);
                      setEditingSlot(null);
                    }}
                    className="px-6 py-2.5 text-xs font-mono font-bold bg-theme-accent hover:bg-theme-accent-light text-white rounded-sm shadow-lg shadow-theme-accent/20 border border-theme-accent-light transition-all flex items-center gap-2 cursor-pointer uppercase tracking-wider"
                  >
                    <span>Sahaya Çık & Maçı Başlat! ➜</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        );
      })()}

      {/* Top Banner / Header */}
      <header className="border-b border-theme-border bg-theme-surface sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-theme-accent rounded-sm flex items-center justify-center shadow-lg shadow-theme-accent/25 text-white font-bold text-xl">
              🦅
            </div>
            <div>
              <h1 className="text-lg font-serif italic font-bold tracking-tight text-theme-text-primary">Süper Lig Menajerlik 2026</h1>
              <p className="text-[10px] text-theme-text-secondary font-mono tracking-wider uppercase">Miracle1 Tactical Simulator</p>
            </div>
          </div>

          {/* Quick Stats Banner */}
          <div className="flex flex-wrap items-center gap-4 bg-theme-bg px-4 py-2 rounded-xl border border-theme-border text-sm">
            {/* Week */}
            <div className="flex items-center gap-2 border-r border-theme-border pr-4 font-mono">
              <Calendar className="w-4 h-4 text-theme-accent-light" />
              <span className="text-theme-text-secondary">Sezon {season} • Hafta:</span>
              <span className="text-theme-text-primary font-bold">{currentWeek > 6 ? "Sezon Sonu" : `${currentWeek} / 6`}</span>
            </div>

            {/* Budget */}
            <div className="flex items-center gap-2 font-mono">
              <Wallet className="w-4 h-4 text-theme-accent-light animate-pulse" />
              <span className="text-theme-text-secondary">Bütçe:</span>
              <span className="text-theme-accent-light font-semibold bg-theme-accent-light/10 border border-theme-accent-light/20 px-2.5 py-0.5 rounded-full">{budget.toLocaleString()} €</span>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs bar */}
      <nav className="bg-theme-surface border-b border-theme-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1 sm:space-x-4 py-3 overflow-x-auto no-scrollbar">
            {(['dashboard', 'roster', 'tactics', 'transfers', 'standings'] as const).map(tab => {
              const label = {
                dashboard: 'Yönetim',
                roster: 'Kadro',
                tactics: 'Taktik',
                transfers: 'Transfer',
                standings: 'Lig'
              }[tab];

              const icon = {
                dashboard: <Trophy className="w-4 h-4" />,
                roster: <Users className="w-4 h-4" />,
                tactics: <Sliders className="w-4 h-4" />,
                transfers: <ArrowRightLeft className="w-4 h-4" />,
                standings: <Award className="w-4 h-4" />
              }[tab];

              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-sm text-sm font-semibold transition-all shrink-0 ${
                    activeTab === tab
                      ? 'bg-theme-surface-light text-theme-accent border border-theme-border'
                      : 'text-theme-text-secondary hover:text-theme-text-primary hover:bg-theme-surface-light/40'
                  }`}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content Arena */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <AnimatePresence mode="wait">
          {currentWeek > 6 ? (
            <motion.div
              key="season-end-celebration"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-theme-surface border border-theme-border rounded-sm p-6 md:p-8 shadow-2xl max-w-3xl mx-auto flex flex-col items-center text-center gap-6"
              id="season-ended-celebration"
            >
              <div className="relative">
                <Trophy className="w-20 h-20 text-yellow-400 animate-bounce" />
                <Sparkles className="w-8 h-8 text-yellow-300 absolute -top-2 -right-2 animate-pulse" />
              </div>

              <div className="flex flex-col gap-1.5">
                <h2 className="text-3xl font-serif italic font-bold tracking-tight text-theme-text-primary">
                  Sezon {season} Şampiyonluk Mücadelesi Sona Erdi!
                </h2>
                <p className="text-theme-text-secondary text-sm max-w-lg">
                  6 haftalık kıran kırana geçen çift devreli derbi maratonu sona erdi. Kupalar sahiplerini buldu!
                </p>
              </div>

              {/* Champion Announcement Card */}
              {standings[0]?.Takim === 'Besiktas' ? (
                <div className="bg-emerald-950/20 border border-emerald-500/20 p-6 rounded-sm w-full flex flex-col items-center gap-3 shadow-lg">
                  <span className="text-4xl">🏆🦅🥇</span>
                  <h3 className="text-xl font-serif italic font-bold text-emerald-400">ŞAMPİYON BEŞİKTAŞ JK!</h3>
                  <p className="text-xs text-slate-300 max-w-md leading-relaxed">
                    Tebrikler Menajer! Miracle1 taktik dehasını sahaya yansıtarak Beşiktaş'ı zirveye taşıdın! Siyah-beyazlı camia bu zaferi unutmayacak!
                  </p>
                </div>
              ) : (
                <div className="bg-theme-bg border border-theme-border p-6 rounded-sm w-full flex flex-col items-center gap-2 shadow-lg">
                  <span className="text-4xl">🥈🦁🟡</span>
                  <h3 className="text-lg font-serif italic font-bold text-theme-text-primary">
                    Şampiyon: {TEAM_DETAILS[standings[0]?.Takim]?.ad || standings[0]?.Takim}
                  </h3>
                  <p className="text-xs text-theme-text-secondary max-w-md leading-relaxed">
                    Beşiktaş ile ligi <strong>{standings.findIndex(s => s.Takim === 'Besiktas') + 1}. sırada</strong> tamamladın. Olsun, yönetim gelecek sezona inancını tam tutuyor!
                  </p>
                </div>
              )}

              {/* Standing Summary Table */}
              <div className="w-full flex flex-col gap-2 font-mono text-xs bg-theme-bg/60 p-4 rounded-sm border border-theme-border">
                <div className="grid grid-cols-12 text-theme-text-secondary font-bold border-b border-theme-border pb-2 text-left">
                  <span className="col-span-1">#</span>
                  <span className="col-span-7">Takım</span>
                  <span className="col-span-2 text-center">AV</span>
                  <span className="col-span-2 text-right">Puan</span>
                </div>
                {standings.map((s, idx) => {
                  const meta = TEAM_DETAILS[s.Takim] || { ad: s.Takim, logoTxt: '⚽' };
                  const isBJK = s.Takim === 'Besiktas';
                  return (
                    <div key={s.Takim} className={`grid grid-cols-12 py-1 items-center text-left ${isBJK ? 'text-theme-accent-light font-bold' : 'text-theme-text-secondary'}`}>
                      <span className="col-span-1">{idx + 1}</span>
                      <span className="col-span-7 flex items-center gap-1">
                        <span>{meta.logoTxt}</span>
                        <span>{meta.ad}</span>
                      </span>
                      <span className="col-span-2 text-center">{s.AV > 0 ? `+${s.AV}` : s.AV}</span>
                      <span className="col-span-2 text-right font-bold text-theme-text-primary">{s.Puan}</span>
                    </div>
                  );
                })}
              </div>

              {/* Career Rewards Panel */}
              <div className="w-full bg-theme-surface-light border border-theme-border p-5 rounded-sm flex flex-col gap-3 text-left">
                <h4 className="text-xs font-serif italic font-bold text-theme-text-primary flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-theme-accent-light" />
                  <span>Gelecek Sezon Kariyer Ödülleri</span>
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                  <div className="bg-theme-bg p-3 rounded-sm border border-theme-border flex flex-col">
                    <span className="text-[10px] text-theme-text-secondary uppercase">Lig Derecesi Ödülü:</span>
                    <span className="text-theme-accent-light font-bold mt-1 text-sm">
                      {standings.findIndex(s => s.Takim === 'Besiktas') === 0 ? '15.000.000 €' :
                       standings.findIndex(s => s.Takim === 'Besiktas') === 1 ? '10.000.000 €' :
                       standings.findIndex(s => s.Takim === 'Besiktas') === 2 ? '6.000.000 €' : '3.000.000 €'}
                    </span>
                  </div>
                  <div className="bg-theme-bg p-3 rounded-sm border border-theme-border flex flex-col">
                    <span className="text-[10px] text-theme-text-secondary uppercase">Yeni Sezon Sponsoru:</span>
                    <span className="text-theme-accent-light font-bold mt-1 text-sm">10.000.000 €</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 w-full justify-center">
                <button
                  onClick={startNextSeason}
                  className="bg-theme-accent hover:bg-theme-accent/90 text-white font-serif italic font-bold text-sm px-6 py-3 rounded-sm transition-all shadow-xl shadow-theme-accent/20 cursor-pointer flex items-center gap-2"
                >
                  Sonraki Sezona Başla (Sezon {season + 1})
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={restartSeason}
                  className="bg-theme-surface-light hover:bg-theme-surface-light/80 text-theme-text-primary text-xs font-bold px-4 py-3 rounded-sm border border-theme-border transition-all cursor-pointer"
                >
                  Tüm Kariyeri Sıfırla
                </button>
              </div>
            </motion.div>
          ) : (
            <>
              {/* Dashboard (Yönetim) */}
              {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Left Column: Manager Task & Current Matches */}
              <div className="lg:col-span-2 flex flex-col gap-8">
                {/* Manager Welcome Banner */}
                <div className="bg-theme-surface p-6 rounded-sm border border-theme-border flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl">
                  <div className="flex flex-col gap-1.5">
                    <h2 className="text-2xl font-serif italic text-theme-text-primary flex items-center gap-2">
                      <span>Merhaba Menajer, Beşiktaş JK Seni Bekliyor!</span>
                      <Flame className="w-6 h-6 text-theme-accent animate-pulse" />
                    </h2>
                    <p className="text-theme-text-secondary text-sm max-w-md">
                      2026 Süper Lig Şampiyonluğu yolunda takımının kaderi senin ellerinde. Kadro kalitesini artır, Gegenpress kurgula ve rakiplerini alt et!
                    </p>
                  </div>
                  {/* Team Strength Indicators */}
                  <div className="flex gap-4 font-mono text-xs">
                    <div className="bg-theme-bg p-3 rounded-sm border border-theme-border flex flex-col">
                      <span className="text-theme-text-secondary text-[10px] uppercase tracking-wider">HÜCUM GÜCÜ</span>
                      <span className="text-theme-accent-light font-bold text-lg">{bjkStrength.hucumGucu}</span>
                    </div>
                    <div className="bg-theme-bg p-3 rounded-sm border border-theme-border flex flex-col">
                      <span className="text-theme-text-secondary text-[10px] uppercase tracking-wider">SAVUNMA GÜCÜ</span>
                      <span className="text-theme-accent-light font-bold text-lg">{bjkStrength.savunmaGucu}</span>
                    </div>
                  </div>
                </div>

                {/* Scenario Shortcut Card - Very visual for Python comparison! */}
                <div className="bg-theme-accent-light/10 border border-theme-accent-light/25 p-5 rounded-sm flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-theme-accent-light shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-semibold text-theme-text-primary font-serif italic">Python Simülasyonu Senaryosu</h4>
                      <p className="text-xs text-theme-text-secondary leading-relaxed mt-1">
                        Python script'indeki meşhur transferi tek tıkla uygula: Kaleci <strong>Ersin Destanoğlu'nu</strong> 1.5M €'ya satıp, yerine serbest pazardan elite kaleci <strong>Alexander Nübel'i</strong> 10M €'ya satın al.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={applyScenarioTransfer}
                    className="bg-theme-accent hover:bg-theme-accent/90 font-semibold text-xs text-white px-4 py-2.5 rounded-sm font-mono tracking-wide shrink-0 transition-all shadow-md shadow-theme-accent/10 hover:shadow-theme-accent/20 cursor-pointer"
                  >
                    Senaryo Transferini Çalıştır
                  </button>
                </div>

                {/* Current Week Match / Fixture Panel */}
                <div className="bg-theme-surface border border-theme-border rounded-sm p-6 shadow-xl flex flex-col gap-6">
                  <div className="flex justify-between items-center border-b border-theme-border pb-4">
                    <h3 className="text-lg font-serif italic text-theme-text-primary flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-theme-accent" />
                      <span>Haftanın Derbileri</span>
                    </h3>
                    <span className="text-xs font-mono font-bold text-theme-accent-light bg-theme-accent-light/10 border border-theme-accent-light/20 px-2.5 py-1 rounded-full">
                      Hafta {currentWeek}
                    </span>
                  </div>

                  {currentWeek > 6 ? (
                    <div className="text-center py-10 flex flex-col items-center gap-3">
                      <Trophy className="w-12 h-12 text-yellow-400 animate-pulse" />
                      <h4 className="text-lg font-semibold text-theme-text-primary font-serif italic">Çift Devreli Sezon Sona Erdi!</h4>
                      <p className="text-theme-text-secondary text-sm">Şampiyonluk tablosunu görmek için Lig Tablosu'na geçin.</p>
                      <button
                        onClick={restartSeason}
                        className="mt-2 bg-theme-surface-light hover:bg-theme-surface-light/80 text-xs text-theme-text-primary font-bold py-2 px-4 rounded-sm flex items-center gap-2 transition-all border border-theme-border cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Sezonu Sıfırla ve Yeniden Oyna
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {currentWeekFixtures.map(fixture => {
                        const evMeta = TEAM_DETAILS[fixture.evTakim] || { ad: fixture.evTakim, logoTxt: '⚽' };
                        const depMeta = TEAM_DETAILS[fixture.depTakim] || { ad: fixture.depTakim, logoTxt: '⚽' };
                        const isUserGame = fixture.evTakim === 'Besiktas' || fixture.depTakim === 'Besiktas';

                        return (
                          <div
                              key={fixture.id}
                              className={`p-4 rounded-sm border flex flex-col sm:flex-row items-center justify-between gap-4 transition-all ${
                                isUserGame
                                  ? 'bg-theme-surface-light border-theme-accent/30 shadow-md'
                                  : 'bg-theme-bg border-theme-border'
                              }`}
                          >
                            {/* Teams Grid */}
                            <div className="flex items-center gap-6 justify-center flex-1">
                              {/* Home */}
                              <div className="flex items-center gap-2 w-28 justify-end">
                                <span className="text-xs font-semibold text-theme-text-primary truncate text-right">{evMeta.ad}</span>
                                <span className="text-lg">{evMeta.logoTxt}</span>
                              </div>

                              {/* Center score or VS */}
                              <div className="font-mono font-bold text-center px-4 py-1.5 rounded-sm bg-theme-bg border border-theme-border min-w-16">
                                {fixture.oynandi && fixture.skor ? (
                                  <span className="text-theme-text-primary text-sm">{fixture.skor.evGol} - {fixture.skor.depGol}</span>
                                ) : (
                                  <span className="text-theme-text-secondary text-xs">VS</span>
                                )}
                              </div>

                              {/* Away */}
                              <div className="flex items-center gap-2 w-28 justify-start">
                                <span className="text-lg">{depMeta.logoTxt}</span>
                                <span className="text-xs font-semibold text-theme-text-primary truncate text-left">{depMeta.ad}</span>
                              </div>
                            </div>

                            {/* Actions for fixture */}
                            {!fixture.oynandi && isUserGame && (
                              <button
                                onClick={() => startLiveMatch(fixture)}
                                className="w-full sm:w-auto bg-theme-accent hover:bg-theme-accent/90 text-white font-bold text-xs px-4 py-2.5 rounded-sm flex items-center justify-center gap-2 shadow-lg shadow-theme-accent/10 transition-all cursor-pointer"
                              >
                                <Play className="w-4 h-4 fill-white text-white" />
                                <span>Maçı Canlı Yönet</span>
                              </button>
                            )}

                            {fixture.oynandi && (
                              <span className="text-xs font-mono font-semibold text-theme-accent-light bg-theme-accent-light/10 border border-theme-accent-light/20 px-2.5 py-1 rounded-full flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Oynandı
                              </span>
                            )}
                          </div>
                        );
                      })}

                      {/* Week Actions Footer */}
                      <div className="mt-4 pt-4 border-t border-theme-border flex justify-end">
                        <button
                          onClick={simulateWholeWeek}
                          className="bg-theme-surface-light hover:bg-theme-surface-light/80 text-xs font-bold text-theme-text-primary px-5 py-3 rounded-sm transition-all border border-theme-border cursor-pointer"
                        >
                          Tüm Haftayı Simüle Et (Hızlı Geç)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Mini Standing Table & News logs */}
              <div className="flex flex-col gap-8">
                {/* Mini Standings */}
                <div className="bg-theme-surface border border-theme-border rounded-sm p-5 shadow-xl">
                  <h3 className="text-sm font-serif italic font-bold text-theme-text-primary border-b border-theme-border pb-3 mb-4 flex items-center justify-between">
                    <span>Süper Lig Tablosu</span>
                    <button onClick={() => setActiveTab('standings')} className="text-xs text-theme-accent font-mono hover:underline flex items-center gap-0.5 cursor-pointer">
                      Tamamı <ChevronRight className="w-3 h-3" />
                    </button>
                  </h3>
                  
                  <div className="flex flex-col gap-2 font-mono text-xs">
                    {/* Headers */}
                    <div className="grid grid-cols-12 text-theme-text-secondary font-semibold px-2 pb-1">
                      <span className="col-span-1">#</span>
                      <span className="col-span-7">Takım</span>
                      <span className="col-span-2 text-center">AV</span>
                      <span className="col-span-2 text-right">P</span>
                    </div>

                    {/* Standing Rows */}
                    {standings.map((s, index) => {
                      const meta = TEAM_DETAILS[s.Takim] || { ad: s.Takim, logoTxt: '⚽' };
                      const isBJK = s.Takim === 'Besiktas';
                      return (
                        <div
                          key={s.Takim}
                          className={`grid grid-cols-12 p-2 rounded-sm items-center ${
                            isBJK ? 'bg-theme-accent/10 border border-theme-accent/25 text-theme-text-primary font-bold' : 'bg-theme-bg/60 text-theme-text-secondary'
                          }`}
                        >
                          <span className="col-span-1 font-bold">{index + 1}</span>
                          <span className="col-span-7 flex items-center gap-1.5 truncate text-theme-text-primary">
                            <span>{meta.logoTxt}</span>
                            <span className="truncate text-xs">{meta.ad}</span>
                          </span>
                          <span className={`col-span-2 text-center ${s.AV > 0 ? 'text-theme-accent-light' : s.AV < 0 ? 'text-rose-500' : ''}`}>
                            {s.AV > 0 ? `+${s.AV}` : s.AV}
                          </span>
                          <span className="col-span-2 text-right font-bold text-theme-text-primary">{s.Puan}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* News feed log */}
                <div className="bg-theme-surface border border-theme-border rounded-sm p-5 shadow-xl flex-1 flex flex-col">
                  <h3 className="text-sm font-serif italic font-bold text-theme-text-primary border-b border-theme-border pb-3 mb-4 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-theme-accent-light" />
                    <span>Yönetim Haber Akışı</span>
                  </h3>

                  <div className="flex flex-col gap-3 overflow-y-auto max-h-[320px] pr-1">
                    {news.map(n => (
                      <div
                        key={n.id}
                        className={`p-3 rounded-sm border text-xs leading-relaxed flex flex-col gap-1 ${
                          n.type === 'success'
                            ? 'bg-theme-accent-light/10 border-theme-accent-light/20 text-theme-accent-light'
                            : n.type === 'warning'
                            ? 'bg-theme-accent/10 border-theme-accent/20 text-theme-text-primary'
                            : 'bg-theme-bg border-theme-border text-theme-text-secondary'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-theme-text-secondary">
                          <span>Hafta {n.week}</span>
                          <span className="font-semibold uppercase tracking-wider">{n.type}</span>
                        </div>
                        <h4 className="font-bold text-theme-text-primary text-[13px]">{n.title}</h4>
                        <p className="mt-0.5 text-theme-text-secondary text-xs">{n.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Roster (Kadro) Tab */}
          {activeTab === 'roster' && (
            <motion.div
              key="roster"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-6"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-theme-surface p-6 rounded-sm border border-theme-border">
                <div>
                  <h2 className="text-xl font-serif italic font-bold text-theme-text-primary">Beşiktaş JK Kadrosu ({bjkPlayers.length} Oyuncu)</h2>
                  <p className="text-xs text-theme-text-secondary mt-1">
                    Nitelikler FM24 veri tabanı matematiğiyle 5-20 ölçeğine otomatik rank-norm edilmiştir.
                  </p>
                </div>
                <div className="flex bg-theme-bg px-4 py-2.5 rounded-sm border border-theme-border text-xs font-mono items-center gap-2">
                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  <span className="text-theme-text-secondary">Ortalama Rol Derecesi:</span>
                  <span className="text-theme-text-primary font-bold">
                    {(bjkPlayers.reduce((acc, p) => acc + p.bestRoleScore, 0) / bjkPlayers.length).toFixed(1)}
                  </span>
                </div>
              </div>

              {/* Grid of Players */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {bjkPlayers.map(p => {
                  return (
                    <div
                      key={p.Ad}
                      onClick={() => setSelectedPlayer(p)}
                      className="bg-theme-surface border border-theme-border hover:border-theme-accent/40 rounded-sm p-5 shadow-lg flex flex-col gap-4 cursor-pointer transition-all hover:-translate-y-1 group"
                    >
                      {/* Name Header */}
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="text-xs font-mono font-bold text-theme-accent-light bg-theme-accent-light/10 border border-theme-accent-light/20 px-2 py-0.5 rounded-full inline-block">
                            {p.Mevki}
                          </div>
                          <h3 className="text-base font-serif italic font-bold text-theme-text-primary mt-1.5 group-hover:text-theme-accent transition-colors">
                            {p.Ad} <span className="text-xs font-mono font-normal text-theme-text-secondary">({p.Yas} Yaş)</span>
                          </h3>
                        </div>
                        <span className="text-xs font-mono text-theme-text-secondary font-bold">
                          {p.Fiyat.toLocaleString()} €
                        </span>
                      </div>

                      {/* Best Role Indicator */}
                      <div className="flex justify-between items-center text-xs bg-theme-bg p-2.5 rounded-sm border border-theme-border">
                        <span className="text-theme-text-secondary">En Uygun Rol:</span>
                        <div className="flex items-center gap-1.5 font-mono">
                          <span className="text-theme-accent-light font-bold uppercase">{p.bestRole}</span>
                          <span className="text-theme-text-primary bg-theme-surface-light px-1.5 py-0.5 rounded-sm text-[10px] font-bold border border-theme-border">
                            {p.bestRoleScore}
                          </span>
                        </div>
                      </div>

                      {/* Mini Attributes Grid */}
                      <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono text-theme-text-secondary">
                        {p.Mevki === 'GK' ? (
                          <>
                            <div className="bg-theme-bg/60 p-1.5 rounded-sm border border-theme-border">
                              <span className="block text-[8px] uppercase text-theme-text-secondary/70">Kurtarış</span>
                              <span className="text-theme-accent-light font-bold">{p.Ref}</span>
                            </div>
                            <div className="bg-theme-bg/60 p-1.5 rounded-sm border border-theme-border">
                              <span className="block text-[8px] uppercase text-theme-text-secondary/70">Hava</span>
                              <span className="text-theme-accent-light font-bold">{p.Hea}</span>
                            </div>
                            <div className="bg-theme-bg/60 p-1.5 rounded-sm border border-theme-border">
                              <span className="block text-[8px] uppercase text-theme-text-secondary/70">Pas</span>
                              <span className="text-theme-accent-light font-bold">{p.PasCalculated}</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="bg-theme-bg/60 p-1.5 rounded-sm border border-theme-border">
                              <span className="block text-[8px] uppercase text-theme-text-secondary">Bitiricilik</span>
                              <span className="text-theme-text-primary font-bold">{p.Fin}</span>
                            </div>
                            <div className="bg-theme-bg/60 p-1.5 rounded-sm border border-theme-border">
                              <span className="block text-[8px] uppercase text-theme-text-secondary">Dripling</span>
                              <span className="text-theme-text-primary font-bold">{p.Dri}</span>
                            </div>
                            <div className="bg-theme-bg/60 p-1.5 rounded-sm border border-theme-border">
                              <span className="block text-[8px] uppercase text-theme-text-secondary">Pas</span>
                              <span className="text-theme-text-primary font-bold">{p.PasCalculated}</span>
                            </div>
                          </>
                        )}
                      </div>

                      {/* View details prompt */}
                      <div className="text-[10px] text-theme-accent-light font-semibold flex items-center justify-end gap-1 group-hover:underline mt-1">
                        <span>FM Detay Kartını Göster</span>
                        <ChevronRight className="w-3 h-3" />
                      </div>
                    </div>
                  );
                })}
              </div>


            </motion.div>
          )}

          {/* Tactics (Taktik) Tab */}
          {activeTab === 'tactics' && (
            <motion.div
              key="tactics"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Left Column: Tactics board controller */}
              <div className="lg:col-span-2 bg-theme-surface border border-theme-border rounded-sm p-6 shadow-xl flex flex-col gap-6">
                <div>
                  <h3 className="text-lg font-serif italic font-bold text-theme-text-primary">Miracle1 Gegenpress Taktik Kurulumu</h3>
                  <p className="text-xs text-theme-text-secondary mt-1">
                    Takım felsefesi, tempo ve pres yoğunluğu canli 2D simülatördeki maç motoru olasılıklarını doğrudan etkiler.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Mentalite */}
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-mono font-bold uppercase text-theme-text-secondary tracking-wider">Takım Mentalitesi</label>
                    <div className="flex flex-col gap-2">
                      {(['Dengeli', 'Hücum', 'Savunma', 'Miracle1 Gegenpress'] as const).map(m => (
                        <button
                          key={m}
                          onClick={() => setTactics(prev => ({ ...prev, mentalite: m }))}
                          className={`p-3 rounded-sm border text-sm font-semibold transition-all text-left flex items-center justify-between cursor-pointer ${
                            tactics.mentalite === m
                              ? 'bg-theme-accent-light/10 border-theme-accent-light text-theme-accent-light'
                              : 'bg-theme-bg border-theme-border text-theme-text-secondary hover:text-theme-text-primary hover:border-theme-border-hover'
                          }`}
                        >
                          <span>{m}</span>
                          {tactics.mentalite === m && <div className="w-2 h-2 bg-theme-accent-light rounded-full animate-ping" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Other quick modifiers */}
                  <div className="flex flex-col gap-4">
                    {/* Tempo */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-mono font-bold uppercase text-theme-text-secondary tracking-wider">Oyun Temposu</label>
                      <div className="grid grid-cols-3 gap-2 bg-theme-bg p-1 rounded-sm border border-theme-border">
                        {(['Yavaş', 'Normal', 'Yüksek'] as const).map(t => (
                          <button
                            key={t}
                            onClick={() => setTactics(prev => ({ ...prev, tempo: t }))}
                            className={`py-2 rounded-sm text-xs font-semibold text-center transition-all cursor-pointer ${
                              tactics.tempo === t ? 'bg-theme-surface-light text-theme-text-primary border border-theme-border' : 'text-theme-text-secondary hover:text-theme-text-primary'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Pres */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-mono font-bold uppercase text-theme-text-secondary tracking-wider">Pres Yoğunluğu</label>
                      <div className="grid grid-cols-2 gap-2 bg-theme-bg p-1 rounded-sm border border-theme-border">
                        {(['Normal', 'Yoğun'] as const).map(p => (
                          <button
                            key={p}
                            onClick={() => setTactics(prev => ({ ...prev, presSikligi: p }))}
                            className={`py-2 rounded-sm text-xs font-semibold text-center transition-all cursor-pointer ${
                              tactics.presSikligi === p ? 'bg-theme-surface-light text-theme-text-primary border border-theme-border' : 'text-theme-text-secondary hover:text-theme-text-primary'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Pas Boyu */}
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-mono font-bold uppercase text-theme-text-secondary tracking-wider">Pas Şekli</label>
                      <div className="grid grid-cols-3 gap-2 bg-theme-bg p-1 rounded-sm border border-theme-border">
                        {(['Kısa', 'Karışık', 'Uzun'] as const).map(p => (
                          <button
                            key={p}
                            onClick={() => setTactics(prev => ({ ...prev, pasBoyu: p }))}
                            className={`py-2 rounded-sm text-xs font-semibold text-center transition-all cursor-pointer ${
                              tactics.pasBoyu === p ? 'bg-theme-surface-light text-theme-text-primary border border-theme-border' : 'text-theme-text-secondary hover:text-theme-text-primary'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Skor Avantajına Göre Otomatik Taktik Ayarlayıcı */}
                <div className="border-t border-theme-border pt-6">
                  <div className="flex items-center justify-between bg-theme-bg p-4 rounded-sm border border-theme-border">
                    <div className="flex flex-col gap-1 pr-4">
                      <span className="text-sm font-semibold text-theme-text-primary flex items-center gap-1.5">
                        🛡️ Skora Göre Dinamik Taktik Değiştirici
                      </span>
                      <span className="text-xs text-theme-text-secondary">
                        Maçta öne geçtiğinizde takımı otomatik olarak <strong>Savunma</strong> moduna alır; geriye düştüğünüzde ise tam hücum <strong>Miracle1 Gegenpress</strong> felsefesini devreye sokar.
                      </span>
                    </div>
                    <button
                      onClick={() => setSkoraGoreTaktikAdapte(prev => !prev)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        skoraGoreTaktikAdapte ? 'bg-theme-accent' : 'bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          skoraGoreTaktikAdapte ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Tactics explanations and details */}
              <div className="flex flex-col gap-6">
                <div className="bg-theme-surface border border-theme-border rounded-sm p-5 shadow-xl">
                  <h3 className="text-sm font-serif italic font-bold text-theme-text-primary border-b border-theme-border pb-3 mb-4 flex items-center gap-2">
                    <Award className="w-4 h-4 text-theme-accent-light" />
                    <span>Miracle1 Meta Taktik Analizi</span>
                  </h3>
                  
                  <div className="flex flex-col gap-3 text-xs leading-relaxed text-theme-text-secondary">
                    <p>
                      <strong>Miracle1</strong>, FM24 meta taktik kurgularının zirvesidir. Segundo Volante (svA) ve Advanced Forward (af) rollerinin kusursuz geometrisiyle sahaya yayılır.
                    </p>
                    <ul className="list-disc pl-4 flex flex-col gap-1.5 text-theme-text-secondary/80">
                      <li><strong className="text-theme-text-primary">svA:</strong> Orta sahada toplayıcı güç olup sürpriz ceza sahası koşuları yapar. (Gedson Fernandes ve Al-Musrati bu rolde müthiştir!)</li>
                      <li><strong className="text-white md:text-theme-text-primary">ifA:</strong> Kanatlardan içeri kat ederek gol arayan gizli forvetler. (Rashica ve Muçi.)</li>
                      <li><strong className="text-white md:text-theme-text-primary">af:</strong> Sürekli savunma arkasına koşan bitirici uca forvet. (Osimhen ve Immobile.)</li>
                    </ul>
                  </div>
                </div>

                <div className="bg-theme-accent-light/10 border border-theme-accent-light/20 p-5 rounded-sm flex flex-col gap-3 text-xs leading-relaxed text-theme-accent-light">
                  <p className="font-bold text-theme-text-primary">🔥 Miracle1 Gegenpress Aktif!</p>
                  <p>
                    Mentaliteyi "Miracle1 Gegenpress" olarak ayarladığınızda, canlı 2D maç motorunda Beşiktaş'ın tehlikeli pozisyon bulma ve rakipten top çalma yüzdesi önemli ölçüde artar!
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Transfers Tab */}
          {activeTab === 'transfers' && (
            <motion.div
              key="transfers"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-6"
            >
              {/* Header */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-theme-surface p-6 rounded-sm border border-theme-border">
                <div>
                  <h2 className="text-xl font-serif italic font-bold text-theme-text-primary">Transfer Pazarı & Menajerlik Ofisi</h2>
                  <p className="text-xs text-theme-text-secondary mt-1">
                    Serbest oyuncular havuzundan ya da diğer takımlardan bütçenizi aşmayacak şekilde oyuncu satın alın.
                  </p>
                </div>
                {/* Current budget display */}
                <div className="flex bg-theme-bg px-4 py-2.5 rounded-sm border border-theme-border text-xs font-mono items-center gap-2">
                  <Wallet className="w-4 h-4 text-theme-accent-light" />
                  <span className="text-theme-text-secondary">Kalan Transfer Bütçesi:</span>
                  <span className="text-theme-accent-light font-bold">{budget.toLocaleString()} €</span>
                </div>
              </div>

              {/* Smart Recommendations Panel */}
              {budgetRecommendations.length > 0 && (
                <div className="bg-gradient-to-br from-theme-surface to-theme-surface-light border border-theme-accent-light/30 rounded-sm p-6 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-12 bg-theme-accent-light/5 rounded-full blur-2xl pointer-events-none" />
                  
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-theme-accent-light animate-pulse" />
                    <h3 className="text-sm font-serif italic font-bold text-theme-text-primary uppercase tracking-wider">
                      Yapay Zekâ ve Veri Analitiği Transfer Tavsiyeleri
                    </h3>
                  </div>
                  
                  <p className="text-xs text-theme-text-secondary mb-6 leading-relaxed">
                    Mevcut <strong className="text-theme-text-primary">{budget.toLocaleString()} €</strong> bütçeniz, kadro derinliğiniz ve pozisyonel ihtiyaçlarınız analiz edilerek yapay zekâ tarafından önerilen en uygun 3 akıllı transfer hamlesi:
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {budgetRecommendations.map((p, idx) => {
                      const reasonTag = idx === 0 ? "Fırsat Yıldızı" : idx === 1 ? "En İyi Kelepir" : "Kadro İhtiyacı";
                      const reasonColor = idx === 0 ? "from-yellow-500/20 to-amber-500/10 border-yellow-500/30 text-yellow-300" : idx === 1 ? "from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-300" : "from-blue-500/20 to-cyan-500/10 border-blue-500/30 text-blue-300";
                      
                      const isGK = p.Mevki === 'GK';

                      return (
                        <div
                          key={p.Ad}
                          onClick={() => setSelectedPlayer(p)}
                          className="group relative bg-theme-bg border border-theme-border hover:border-theme-accent-light p-4 rounded-sm transition-all shadow-md hover:shadow-xl hover:scale-[1.01] cursor-pointer flex flex-col gap-3.5"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <span className={`text-[9px] font-mono font-bold border px-2 py-0.5 rounded-full uppercase bg-gradient-to-r ${reasonColor}`}>
                                {reasonTag}
                              </span>
                              <h4 className="text-sm font-serif italic font-bold text-theme-text-primary mt-2 group-hover:text-theme-accent-light transition-colors">{p.Ad}</h4>
                              <span className="text-[10px] font-mono text-theme-text-secondary uppercase">{p.Mevki} • {p.Rol.toUpperCase()}</span>
                            </div>
                            <div className="text-right flex flex-col items-end">
                              <span className="text-xs font-mono font-bold text-theme-accent-light block">{p.Fiyat.toLocaleString()} €</span>
                              <span className="text-[10px] font-mono text-theme-text-secondary block">Değer</span>
                            </div>
                          </div>

                          {/* Dynamic 3-Column Attributes Grid */}
                          <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-mono text-theme-text-secondary bg-theme-surface/50 p-2 rounded-sm border border-theme-border/60">
                            {isGK ? (
                              <>
                                <div>
                                  <span className="block text-[8px] uppercase text-theme-text-secondary/70">Ref</span>
                                  <span className="text-theme-accent-light font-bold text-xs">{p.Ref}</span>
                                </div>
                                <div>
                                  <span className="block text-[8px] uppercase text-theme-text-secondary/70">Hav</span>
                                  <span className="text-theme-accent-light font-bold text-xs">{p.Hea}</span>
                                </div>
                                <div>
                                  <span className="block text-[8px] uppercase text-theme-text-secondary/70">Pas</span>
                                  <span className="text-theme-accent-light font-bold text-xs">{p.PasCalculated}</span>
                                </div>
                              </>
                            ) : (
                              <>
                                <div>
                                  <span className="block text-[8px] uppercase text-theme-text-secondary/70">Bit</span>
                                  <span className="text-theme-text-primary font-bold text-xs">{p.Fin}</span>
                                </div>
                                <div>
                                  <span className="block text-[8px] uppercase text-theme-text-secondary/70">Dri</span>
                                  <span className="text-theme-text-primary font-bold text-xs">{p.Dri}</span>
                                </div>
                                <div>
                                  <span className="block text-[8px] uppercase text-theme-text-secondary/70">Pas</span>
                                  <span className="text-theme-text-primary font-bold text-xs">{p.PasCalculated}</span>
                                </div>
                              </>
                            )}
                          </div>

                          <div className="flex justify-between items-center text-[10px] text-theme-text-secondary mt-1">
                            <span className="font-semibold">Uyum Derecesi: <strong className="text-theme-text-primary font-mono">{p.bestRoleScore}</strong></span>
                            <span className="text-theme-accent-light flex items-center gap-0.5 group-hover:underline">FM Detayı Göster <ChevronRight className="w-3 h-3" /></span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick scenario helper shortcut */}
              <div className="bg-theme-accent-light/10 border border-theme-accent-light/20 p-5 rounded-sm flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-xs leading-relaxed text-theme-text-secondary">
                  <p className="font-bold text-theme-text-primary">💡 Hızlı Senaryo Kısayolu:</p>
                  <p>Ersin Destanoğlu'nu Beşiktaş'tan 1.5M €'ya serbest pazara yollayıp, Alexander Nübel'i 10M €'ya kadroya dahil edin.</p>
                </div>
                <button
                  onClick={applyScenarioTransfer}
                  className="bg-theme-accent hover:bg-theme-accent-dark text-xs text-white font-bold py-2.5 px-4 rounded-sm transition-all shadow-md shadow-theme-accent/10 cursor-pointer"
                >
                  Senaryo Uygula (Ersin ➡️ Nübel)
                </button>
              </div>

              {/* Available Players in Transfer Market */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <h3 className="text-sm font-serif italic font-bold text-theme-text-primary flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-theme-accent-light" />
                    <span>Serbest Listesindeki Yıldızlar</span>
                  </h3>
                  
                  {/* Position Filters Toolbar */}
                  <div className="flex flex-wrap gap-1 bg-theme-bg p-1 rounded-sm border border-theme-border">
                    {['TÜMÜ', 'SK (GK)', 'DL', 'DC', 'DR', 'MC', 'AML', 'AMR', 'ST'].map(pos => (
                      <button
                        key={pos}
                        onClick={() => setTransferPositionFilter(pos)}
                        className={`px-2.5 py-1 rounded-sm text-[10px] font-mono font-bold transition-all cursor-pointer ${
                          transferPositionFilter === pos
                            ? 'bg-theme-surface-light text-theme-accent border border-theme-border'
                            : 'text-theme-text-secondary hover:text-theme-text-primary hover:bg-theme-surface/30'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredFreeAgents.length === 0 ? (
                  <div className="bg-theme-surface border border-theme-border p-8 text-center rounded-sm text-theme-text-secondary text-xs font-mono">
                    Bu pozisyonda transfer listesinde oyuncu bulunmuyor.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredFreeAgents.map(p => {
                      const isGK = p.Mevki === 'GK';
                      return (
                        <div
                          key={p.Ad}
                          onClick={() => setSelectedPlayer(p)}
                          className="group bg-theme-surface border border-theme-border hover:border-theme-accent-light rounded-sm p-5 shadow-lg flex flex-col gap-4 hover:shadow-xl hover:scale-[1.01] transition-all cursor-pointer"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-xs font-mono font-bold text-theme-accent-light bg-theme-accent-light/10 border border-theme-accent-light/20 px-2 py-0.5 rounded-full uppercase">
                                {p.Mevki}
                              </span>
                              <h4 className="text-base font-serif italic font-bold text-theme-text-primary mt-1.5 group-hover:text-theme-accent-light transition-colors">{p.Ad} <span className="text-xs font-mono font-normal text-theme-text-secondary">({p.Yas} Yaş)</span></h4>
                            </div>
                            <span className="text-xs font-mono text-theme-accent-light font-bold">
                              {p.Fiyat.toLocaleString()} €
                            </span>
                          </div>

                        {/* Player Stats */}
                        <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono text-theme-text-secondary bg-theme-bg/60 p-2.5 rounded-sm border border-theme-border">
                          {isGK ? (
                            <>
                              <div>
                                <span className="block text-[8px] uppercase text-theme-text-secondary/70">Refleks</span>
                                <span className="text-theme-accent-light font-bold">{p.Ref}</span>
                              </div>
                              <div>
                                <span className="block text-[8px] uppercase text-theme-text-secondary/70">Hava</span>
                                <span className="text-theme-accent-light font-bold">{p.Hea}</span>
                              </div>
                              <div>
                                <span className="block text-[8px] uppercase text-theme-text-secondary/70">Pas</span>
                                <span className="text-theme-accent-light font-bold">{p.PasCalculated}</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div>
                                <span className="block text-[8px] uppercase text-theme-text-secondary">Şut</span>
                                <span className="text-theme-text-primary font-bold">{p.Fin}</span>
                              </div>
                              <div>
                                <span className="block text-[8px] uppercase text-theme-text-secondary">Dripling</span>
                                <span className="text-theme-text-primary font-bold">{p.Dri}</span>
                              </div>
                              <div>
                                <span className="block text-[8px] uppercase text-theme-text-secondary">Pas</span>
                                <span className="text-theme-text-primary font-bold">{p.PasCalculated}</span>
                              </div>
                            </>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[10px] font-semibold mt-1">
                          <span className="text-theme-text-secondary">Rol Uyumu: <strong className="text-theme-text-primary">{p.bestRoleScore}</strong></span>
                          <span className="text-theme-accent-light flex items-center gap-0.5 group-hover:underline">FM Kartını Aç <ChevronRight className="w-3 h-3" /></span>
                        </div>
                      </div>
                    );
                  })}

                  {freeAgents.length === 0 && (
                    <div className="col-span-full text-center py-10 bg-theme-surface border border-theme-border rounded-sm">
                      <AlertCircle className="w-10 h-10 text-theme-text-secondary mx-auto" />
                      <p className="text-sm text-theme-text-secondary mt-2">Pazarda şu an serbest oyuncu kalmadı!</p>
                    </div>
                  )}
                </div>
              )}
            </div>
            </motion.div>
          )}

          {/* Standings Tab (Lig) */}
          {activeTab === 'standings' && (
            <motion.div
              key="standings"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="bg-theme-surface border border-theme-border rounded-sm p-6 shadow-xl flex flex-col gap-6"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-theme-border pb-4">
                <div>
                  <h2 className="text-xl font-serif italic font-bold text-theme-text-primary">Süper Lig Puan Durumu</h2>
                  <p className="text-xs text-theme-text-secondary mt-1">6 haftalık çift devreli derbi liginin güncel puan durumu.</p>
                </div>
                <button
                  onClick={restartSeason}
                  className="bg-theme-surface-light hover:bg-theme-surface-light/80 text-xs text-theme-text-primary font-bold py-2.5 px-4 rounded-sm flex items-center gap-2 transition-all border border-theme-border cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Sezonu Yeniden Sıfırla
                </button>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-sm">
                  <thead>
                    <tr className="border-b border-theme-border text-theme-text-secondary text-xs">
                      <th className="py-3 px-4">Sıra</th>
                      <th className="py-3 px-4">Takım</th>
                      <th className="py-3 px-4 text-center">O</th>
                      <th className="py-3 px-4 text-center">G</th>
                      <th className="py-3 px-4 text-center">B</th>
                      <th className="py-3 px-4 text-center">M</th>
                      <th className="py-3 px-4 text-center">AG</th>
                      <th className="py-3 px-4 text-center">YG</th>
                      <th className="py-3 px-4 text-center">AV</th>
                      <th className="py-3 px-4 text-right">Puan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.map((s, idx) => {
                      const meta = TEAM_DETAILS[s.Takim] || { ad: s.Takim, logoTxt: '⚽' };
                      const isUser = s.Takim === 'Besiktas';
                      const isChampion = idx === 0 && currentWeek > 6;

                      return (
                        <tr
                          key={s.Takim}
                          className={`border-b border-theme-border/50 hover:bg-theme-surface-light/35 transition-all ${
                            isUser ? 'bg-theme-accent-light/5 text-theme-accent-light font-bold' : 'text-theme-text-secondary'
                          }`}
                        >
                          <td className="py-3.5 px-4">
                            {isChampion ? (
                              <span className="flex items-center gap-1 text-yellow-400 font-bold text-xs">
                                <Trophy className="w-4 h-4" />
                                {idx + 1}
                              </span>
                            ) : (
                              <span>{idx + 1}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-serif italic font-bold flex items-center gap-2 text-theme-text-primary">
                            <span>{meta.logoTxt}</span>
                            <span>{meta.ad}</span>
                          </td>
                          <td className="py-3.5 px-4 text-center">{s.O}</td>
                          <td className="py-3.5 px-4 text-center">{s.G}</td>
                          <td className="py-3.5 px-4 text-center">{s.B}</td>
                          <td className="py-3.5 px-4 text-center">{s.M}</td>
                          <td className="py-3.5 px-4 text-center text-theme-text-secondary/60">{s.AG}</td>
                          <td className="py-3.5 px-4 text-center text-theme-text-secondary/60">{s.YG}</td>
                          <td className={`py-3.5 px-4 text-center font-bold ${s.AV > 0 ? 'text-theme-accent-light' : s.AV < 0 ? 'text-rose-400' : 'text-theme-text-secondary/60'}`}>
                            {s.AV > 0 ? `+${s.AV}` : s.AV}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-theme-text-primary">{s.Puan}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

            </motion.div>
          )}
          </>
          )}
        </AnimatePresence>

        {/* Global Player Details FM Card Modal */}
        {selectedPlayer && (() => {
          // Calculate stable FM player biography metrics
          let hash = 0;
          const pName = selectedPlayer.Ad;
          for (let i = 0; i < pName.length; i++) {
            hash = pName.charCodeAt(i) + ((hash << 5) - hash);
          }
          hash = Math.abs(hash);
          const height = 170 + (hash % 26); // 170 to 195 cm
          const weight = 62 + (hash % 24); // 62 to 85 kg
          const footLabel = (hash % 3) === 0 ? "Left" : (hash % 3) === 1 ? "Right / Left" : "Right";
          const caps = hash % 85;
          const goals = caps === 0 ? 0 : hash % Math.min(caps, 25);
          const personality = ["Ambitious", "Balanced", "Professional", "Resolute", "Leader"][hash % 5];
          const nationality = ["Turkish", "German", "French", "Brazilian", "Portuguese", "Dutch", "English", "Italian", "Spanish"][hash % 9];
          const contractExpiry = 2028 + (hash % 4);
          
          // Extra derived attributes to build a full 14-item table for each column exactly like FM
          const det = 8 + (hash % 12);  // Determination
          const ldr = 5 + (hash % 15);  // Leadership
          const nat = 10 + (hash % 10); // Natural Fitness
          const pac = 10 + (hash % 10); // Pace
          const fk = 8 + (hash % 12);   // Free Kick Taking
          const pen = 10 + (hash % 10); // Penalty Taking
          const cor = 8 + (hash % 11);  // Corners
          const lth = 5 + (hash % 12);  // Long Throws
          const agg = 8 + (hash % 12);  // Aggression
          const bra = 10 + (hash % 10); // Bravery
          const cnt = 10 + (hash % 10); // Concentration
          const tea = 11 + (hash % 9);  // Teamwork
          const cmp = 10 + (hash % 10); // Composure
          const bal = 11 + (hash % 9);  // Balance
          const jum = 10 + (hash % 10); // Jumping Reach
          const str = 10 + (hash % 10); // Strength
          
          // Determine if an attribute is key for the position
          const isKey = (attrKey: string) => {
            const pos = selectedPlayer.Mevki.toUpperCase();
            if (pos === 'GK') {
              return ['REF', 'HAN', 'AER', 'CMD', '1V1', 'ANT', 'CNT', 'DEC', 'POS', 'AGI'].includes(attrKey.toUpperCase());
            }
            if (pos === 'DC') {
              return ['HEA', 'TCK', 'MAR', 'ANT', 'DEC', 'POS', 'STR', 'JUM'].includes(attrKey.toUpperCase());
            }
            if (pos === 'DL' || pos === 'DR') {
              return ['TCK', 'MAR', 'CRO', 'POS', 'WR', 'TEA', 'ACC', 'PAC', 'STA'].includes(attrKey.toUpperCase());
            }
            if (pos === 'MC') {
              return ['PAS', 'FIR', 'TEC', 'VIS', 'DEC', 'WR', 'TEA', 'STA'].includes(attrKey.toUpperCase());
            }
            if (pos === 'AMC') {
              return ['PAS', 'FIR', 'TEC', 'DRI', 'VIS', 'FLA', 'OTB', 'DEC', 'AGI', 'ACC'].includes(attrKey.toUpperCase());
            }
            if (pos === 'AML' || pos === 'AMR') {
              return ['DRI', 'CRO', 'FIN', 'FIR', 'FLA', 'OTB', 'ACC', 'PAC', 'AGI'].includes(attrKey.toUpperCase());
            }
            if (pos === 'ST') {
              return ['FIN', 'HEA', 'FIR', 'TEC', 'DRI', 'CMP', 'OTB', 'ANT', 'ACC', 'PAC', 'STR'].includes(attrKey.toUpperCase());
            }
            return false;
          };

          // Render styled attribute number based on its FM value (5-20)
          const renderValue = (val: number) => {
            if (val >= 16) {
              return (
                <span className="font-mono font-black text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-1.5 py-0.5 rounded-xs text-xs shrink-0">
                  {val}
                </span>
              );
            } else if (val >= 11) {
              return (
                <span className="font-mono font-bold text-amber-300 bg-amber-950/20 border border-amber-500/20 px-1.5 py-0.5 rounded-xs text-xs shrink-0">
                  {val}
                </span>
              );
            } else {
              return (
                <span className="font-mono font-medium text-slate-400 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded-xs text-xs shrink-0">
                  {val}
                </span>
              );
            }
          };

          // Position list helper
          const getAlternativePositions = (mevki: string) => {
            switch (mevki) {
              case 'GK': return ['GK'];
              case 'DC': return ['DC', 'DL', 'DR'];
              case 'DL': return ['DL', 'WBL', 'ML'];
              case 'DR': return ['DR', 'WBR', 'MR'];
              case 'MC': return ['MC', 'DM', 'AMC'];
              case 'AMC': return ['AMC', 'MC', 'AML', 'AMR'];
              case 'AML': return ['AML', 'AMR', 'ST'];
              case 'AMR': return ['AMR', 'AML', 'ST'];
              case 'ST': return ['ST', 'AML', 'AMR'];
              default: return [mevki];
            }
          };

          const allPositions = getAlternativePositions(selectedPlayer.Mevki);

          return (
            <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
              <div className="bg-theme-surface border border-theme-border rounded-sm w-full max-w-5xl shadow-2xl flex flex-col relative my-auto animate-scale-in text-white overflow-hidden max-h-[95vh]">
                
                {/* Close Button Top Right */}
                <button
                  onClick={() => setSelectedPlayer(null)}
                  className="absolute top-4 right-4 z-30 text-theme-text-secondary hover:text-white font-mono text-xs border border-theme-border bg-theme-bg/60 hover:bg-theme-bg px-3 py-1.5 transition-all cursor-pointer rounded-xs"
                >
                  Close ✕
                </button>

                {/* FM SCOUTING HEADER PANEL */}
                <div className="relative bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 p-4 sm:p-6 border-b border-theme-border flex flex-col md:flex-row gap-6 items-start md:items-center">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-theme-accent via-theme-accent-light to-transparent" />
                  
                  {/* Big Head Silhouette Avatar */}
                  <div className="relative shrink-0 w-20 h-20 sm:w-24 sm:h-24 bg-slate-900 rounded-sm border border-slate-800 flex items-center justify-center overflow-hidden shadow-lg">
                    <span className="text-5xl sm:text-6xl text-slate-700 select-none">👤</span>
                    <div className="absolute bottom-1 right-1 bg-theme-accent text-white font-mono font-black text-[9px] px-1.5 py-0.5 rounded-full shadow-xs uppercase">
                      {selectedPlayer.Mevki}
                    </div>
                  </div>

                  {/* Core Player Bio Metadata */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-mono font-black tracking-widest text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-2 py-0.5 rounded-xs uppercase">
                        {nationality}
                      </span>
                      <span className="text-[10px] font-mono tracking-wider text-slate-400">
                        {selectedPlayer.Yas} years old ({15 + hash % 15}/1/{2011 - (selectedPlayer.Yas - 15)})
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-serif italic font-extrabold text-white tracking-tight mt-1 flex items-center gap-2 truncate">
                      {selectedPlayer.Ad}
                      <span className="text-xs font-mono font-normal text-slate-400 not-italic">({selectedPlayer.stamina ?? 100}% Fit)</span>
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400 mt-2 font-mono">
                      <div>
                        Position: <strong className="text-white font-serif">{selectedPlayer.Mevki}</strong>
                      </div>
                      <div>•</div>
                      <div>
                        Best Role: <strong className="text-theme-accent-light uppercase">{selectedPlayer.bestRole}</strong>
                      </div>
                      <div>•</div>
                      <div>
                        Eligible: <strong className="text-emerald-400">{allPositions.join(', ')}</strong>
                      </div>
                    </div>

                    {/* International career banner */}
                    <p className="text-[10px] text-slate-500 mt-2 font-mono">
                      {caps > 0 ? `${caps} caps / ${goals} goals at international level` : 'No international caps yet'}
                    </p>
                  </div>

                  {/* Financial & Contract Details Card */}
                  <div className="bg-slate-950/60 border border-slate-800/80 p-3 sm:p-4 rounded-sm flex flex-col gap-1 w-full md:w-64 shrink-0 shadow-inner font-mono text-xs">
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Estimated Value</div>
                    <div className="text-base sm:text-lg font-bold text-emerald-400">{selectedPlayer.Fiyat.toLocaleString()} €</div>
                    
                    <div className="mt-1.5 border-t border-slate-900 pt-1.5 flex justify-between text-[10px] text-slate-400">
                      <span>Contract Exp:</span>
                      <span className="text-slate-200 font-bold">{contractExpiry}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>Personal:</span>
                      <span className="text-slate-200 font-bold">{personality}</span>
                    </div>
                  </div>
                </div>

                {/* SCROLLABLE INNER FM SHEET CONTENT */}
                <div className="p-4 sm:p-5 flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[350px]">
                  
                  {/* ATTRIBUTES COLUMNS (10 Cols on Large Screens) */}
                  <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    {/* COLUMN 1: TECHNICAL / GOALKEEPING */}
                    <div className="flex flex-col gap-2.5 bg-slate-950/30 p-3 rounded-sm border border-slate-900">
                      <h4 className="text-xs font-mono font-extrabold text-theme-accent-light border-b border-slate-800 pb-1.5 tracking-wider uppercase">
                        {selectedPlayer.Mevki === 'GK' ? 'GOALKEEPING' : 'TECHNICAL'}
                      </h4>
                      
                      <div className="flex flex-col gap-1.5">
                        {selectedPlayer.Mevki === 'GK' ? (
                          // Goalkeeping stats (14 rows)
                          <>
                            {[
                              { label: 'Reflexes', abbr: 'REF', val: selectedPlayer.Ref },
                              { label: 'Handling', abbr: 'HAN', val: selectedPlayer.Han },
                              { label: 'Aerial Reach', abbr: 'AER', val: selectedPlayer.Aer },
                              { label: 'Command of Area', abbr: 'CMD', val: selectedPlayer.Cmd },
                              { label: 'Kicking', abbr: 'KIC', val: selectedPlayer.Kic },
                              { label: 'Throwing', abbr: 'TRO', val: selectedPlayer.TRO },
                              { label: 'One on Ones', abbr: '1v1', val: selectedPlayer['1v1'] },
                              { label: 'Communication', abbr: 'COM', val: Math.round(selectedPlayer.Ref * 0.9) },
                              { label: 'Eccentricity', abbr: 'ECC', val: 5 + (hash % 11) },
                              { label: 'Punching', abbr: 'PUN', val: Math.round(selectedPlayer.Aer * 0.9) },
                              { label: 'Rushing Out', abbr: 'RUT', val: Math.round(selectedPlayer.Ref * 0.8) },
                              { label: 'Tendency to Punch', abbr: 'TEN', val: 6 + (hash % 10) },
                              { label: 'Passing', abbr: 'PAS', val: selectedPlayer.PasCalculated },
                              { label: 'First Touch', abbr: 'FIR', val: selectedPlayer.Fir }
                            ].map(item => {
                              const k = isKey(item.abbr);
                              return (
                                <div key={item.label} className={`flex items-center justify-between p-1.5 rounded-xs transition-colors ${
                                  k ? 'bg-theme-accent/10 border-l-2 border-theme-accent-light' : 'hover:bg-slate-900/50'
                                }`}>
                                  <span className={`text-xs font-mono truncate mr-2 ${k ? 'text-white font-bold' : 'text-slate-400'}`}>
                                    {item.label} <span className="text-[10px] text-slate-500">({item.abbr})</span>
                                  </span>
                                  {renderValue(item.val)}
                                </div>
                              );
                            })}
                          </>
                        ) : (
                          // Outfield Technical stats (14 rows)
                          <>
                            {[
                              { label: 'Corners', abbr: 'COR', val: cor },
                              { label: 'Crossing', abbr: 'CRO', val: selectedPlayer.Cro },
                              { label: 'Dribbling', abbr: 'DRI', val: selectedPlayer.Dri },
                              { label: 'Finishing', abbr: 'FIN', val: selectedPlayer.Fin },
                              { label: 'First Touch', abbr: 'FIR', val: selectedPlayer.Fir },
                              { label: 'Free Kick Taking', abbr: 'FK', val: fk },
                              { label: 'Heading', abbr: 'HEA', val: selectedPlayer.Hea },
                              { label: 'Long Shots', abbr: 'LON', val: selectedPlayer.Lon },
                              { label: 'Long Throws', abbr: 'LTH', val: lth },
                              { label: 'Marking', abbr: 'MAR', val: selectedPlayer.Mar },
                              { label: 'Passing', abbr: 'PAS', val: selectedPlayer.PasCalculated },
                              { label: 'Penalty Taking', abbr: 'PEN', val: pen },
                              { label: 'Tackling', abbr: 'TCK', val: selectedPlayer.Tck },
                              { label: 'Technique', abbr: 'TEC', val: selectedPlayer.Tec }
                            ].map(item => {
                              const k = isKey(item.abbr);
                              return (
                                <div key={item.label} className={`flex items-center justify-between p-1.5 rounded-xs transition-colors ${
                                  k ? 'bg-theme-accent/10 border-l-2 border-theme-accent-light' : 'hover:bg-slate-900/50'
                                }`}>
                                  <span className={`text-xs font-mono truncate mr-2 ${k ? 'text-white font-bold' : 'text-slate-400'}`}>
                                    {item.label} <span className="text-[10px] text-slate-500">({item.abbr})</span>
                                  </span>
                                  {renderValue(item.val)}
                                </div>
                              );
                            })}
                          </>
                        )}
                      </div>
                    </div>

                    {/* COLUMN 2: MENTAL */}
                    <div className="flex flex-col gap-2.5 bg-slate-950/30 p-3 rounded-sm border border-slate-900">
                      <h4 className="text-xs font-mono font-extrabold text-theme-accent-light border-b border-slate-800 pb-1.5 tracking-wider uppercase">
                        MENTAL
                      </h4>
                      
                      <div className="flex flex-col gap-1.5">
                        {[
                          { label: 'Aggression', abbr: 'AGG', val: agg },
                          { label: 'Anticipation', abbr: 'ANT', val: selectedPlayer.Ant },
                          { label: 'Bravery', abbr: 'BRA', val: bra },
                          { label: 'Composure', abbr: 'CMP', val: cmp },
                          { label: 'Concentration', abbr: 'CNT', val: cnt },
                          { label: 'Decisions', abbr: 'DEC', val: selectedPlayer.Dec },
                          { label: 'Determination', abbr: 'DET', val: det },
                          { label: 'Flair', abbr: 'FLA', val: selectedPlayer.Fla },
                          { label: 'Leadership', abbr: 'LDR', val: ldr },
                          { label: 'Off the Ball', abbr: 'OTB', val: selectedPlayer.OtB },
                          { label: 'Positioning', abbr: 'POS', val: selectedPlayer.Pos },
                          { label: 'Teamwork', abbr: 'TEA', val: tea },
                          { label: 'Vision', abbr: 'VIS', val: selectedPlayer.Vis },
                          { label: 'Work Rate', abbr: 'WR', val: selectedPlayer.Wor }
                        ].map(item => {
                          const k = isKey(item.abbr);
                          return (
                            <div key={item.label} className={`flex items-center justify-between p-1.5 rounded-xs transition-colors ${
                              k ? 'bg-theme-accent/10 border-l-2 border-theme-accent-light' : 'hover:bg-slate-900/50'
                            }`}>
                              <span className={`text-xs font-mono truncate mr-2 ${k ? 'text-white font-bold' : 'text-slate-400'}`}>
                                {item.label} <span className="text-[10px] text-slate-500">({item.abbr})</span>
                              </span>
                              {renderValue(item.val)}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* COLUMN 3: PHYSICAL */}
                    <div className="flex flex-col gap-2.5 bg-slate-950/30 p-3 rounded-sm border border-slate-900">
                      <h4 className="text-xs font-mono font-extrabold text-theme-accent-light border-b border-slate-800 pb-1.5 tracking-wider uppercase">
                        PHYSICAL
                      </h4>
                      
                      <div className="flex flex-col gap-1.5">
                        {[
                          { label: 'Acceleration', abbr: 'ACC', val: selectedPlayer.Acc },
                          { label: 'Agility', abbr: 'AGI', val: selectedPlayer.Agi },
                          { label: 'Balance', abbr: 'BAL', val: bal },
                          { label: 'Jumping Reach', abbr: 'JUM', val: jum },
                          { label: 'Natural Fitness', abbr: 'NAT', val: nat },
                          { label: 'Pace', abbr: 'PAC', val: pac },
                          { label: 'Stamina', abbr: 'STA', val: selectedPlayer.Sta },
                          { label: 'Strength', abbr: 'STR', val: str }
                        ].map(item => {
                          const k = isKey(item.abbr);
                          return (
                            <div key={item.label} className={`flex items-center justify-between p-1.5 rounded-xs transition-colors ${
                              k ? 'bg-theme-accent/10 border-l-2 border-theme-accent-light' : 'hover:bg-slate-900/50'
                            }`}>
                              <span className={`text-xs font-mono truncate mr-2 ${k ? 'text-white font-bold' : 'text-slate-400'}`}>
                                {item.label} <span className="text-[10px] text-slate-500">({item.abbr})</span>
                              </span>
                              {renderValue(item.val)}
                            </div>
                          );
                        })}

                        {/* Height & Weight Info rows inside Physical */}
                        <div className="mt-4 border-t border-slate-900 pt-3 flex flex-col gap-1.5">
                          <div className="flex justify-between p-1.5 hover:bg-slate-900/50 rounded-xs">
                            <span className="text-xs font-mono text-slate-400">Height (Boy)</span>
                            <span className="text-xs font-mono font-bold text-slate-200">{height} cm</span>
                          </div>
                          <div className="flex justify-between p-1.5 hover:bg-slate-900/50 rounded-xs">
                            <span className="text-xs font-mono text-slate-400">Weight (Kilo)</span>
                            <span className="text-xs font-mono font-bold text-slate-200">{weight} kg</span>
                          </div>
                          <div className="flex justify-between p-1.5 hover:bg-slate-900/50 rounded-xs">
                            <span className="text-xs font-mono text-slate-400">Preferred Foot</span>
                            <span className="text-xs font-mono font-bold text-theme-accent-light">{footLabel}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* VISUAL MINI CHALKBOARD PITCH & ROLE MATRIX (3 Cols) */}
                  <div className="lg:col-span-3 flex flex-col gap-4">
                    
                    {/* Visual mini-pitch representation of suitable roles */}
                    <div className="flex flex-col gap-1 bg-slate-950/30 p-3 rounded-sm border border-slate-900 flex-1">
                      <h4 className="text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest text-center border-b border-slate-800 pb-1.5 mb-2">
                        TACTICAL POSITION FIT
                      </h4>
                      
                      {/* CSS-drawn pitch field background */}
                      <div className="relative aspect-[3/4] w-full rounded-xs border-2 border-slate-800/80 bg-emerald-950/20 overflow-hidden flex flex-col justify-between p-4 my-auto min-h-[160px]">
                        {/* Halves and center circle */}
                        <div className="absolute inset-x-0 top-1/2 border-t border-slate-800/40" />
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 border border-slate-800/40 rounded-full" />
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 border-b border-x border-slate-800/40" />
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-24 h-6 border-t border-x border-slate-800/40" />

                        {/* Forward position highlight */}
                        <div className="flex justify-center z-10">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-mono font-black ${
                            allPositions.includes('ST') ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/50 shadow-md animate-pulse font-extrabold' : 'bg-slate-900/40 border border-slate-800 text-slate-600'
                          }`}>
                            ST
                          </div>
                        </div>

                        {/* Midfielders row */}
                        <div className="flex justify-between px-2 z-10">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-mono font-black ${
                            allPositions.includes('AML') ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/50 shadow-md animate-pulse' : 'bg-slate-900/40 border border-slate-800 text-slate-600'
                          }`}>
                            AM
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-mono font-black ${
                            allPositions.includes('AMC') || allPositions.includes('MC') ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/50 shadow-md animate-pulse' : 'bg-slate-900/40 border border-slate-800 text-slate-600'
                          }`}>
                            MC
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-mono font-black ${
                            allPositions.includes('AMR') ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/50 shadow-md animate-pulse' : 'bg-slate-900/40 border border-slate-800 text-slate-600'
                          }`}>
                            AM
                          </div>
                        </div>

                        {/* Defenders row */}
                        <div className="flex justify-between px-2 z-10">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-mono font-black ${
                            allPositions.includes('DL') ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/50 shadow-md animate-pulse' : 'bg-slate-900/40 border border-slate-800 text-slate-600'
                          }`}>
                            DL
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-mono font-black ${
                            allPositions.includes('DC') ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/50 shadow-md animate-pulse' : 'bg-slate-900/40 border border-slate-800 text-slate-600'
                          }`}>
                            DC
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-mono font-black ${
                            allPositions.includes('DR') ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/50 shadow-md animate-pulse' : 'bg-slate-900/40 border border-slate-800 text-slate-600'
                          }`}>
                            DR
                          </div>
                        </div>

                        {/* Goalkeeper spot */}
                        <div className="flex justify-center z-10">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-mono font-black ${
                            allPositions.includes('GK') ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/50 shadow-md animate-pulse' : 'bg-slate-900/40 border border-slate-800 text-slate-600'
                          }`}>
                            GK
                          </div>
                        </div>

                      </div>
                    </div>

                    {/* Role Suitabilities List */}
                    <div className="bg-slate-950/30 p-3 rounded-sm border border-slate-900 flex flex-col gap-2">
                      <h4 className="text-[10px] font-mono font-extrabold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-1.5">
                        TACTICAL ROLE SCORE
                      </h4>
                      
                      <div className="flex flex-col gap-2">
                        {selectedPlayer.Mevki === 'GK' ? (
                          <div className="flex flex-col gap-1">
                            <div className="flex justify-between text-[11px] font-mono">
                              <span className="text-slate-400">Sweeper Keeper (skS)</span>
                              <span className="text-theme-accent-light font-bold">{selectedPlayer.skS}</span>
                            </div>
                            <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                              <div className="bg-theme-accent h-full" style={{ width: `${(selectedPlayer.skS / 20) * 100}%` }} />
                            </div>
                          </div>
                        ) : (
                          <>
                            {[
                              { label: 'Adv. Forward (af)', val: selectedPlayer.af },
                              { label: 'Ball Playing DF (bpdD)', val: selectedPlayer.bpdD },
                              { label: 'Fullback Att. (fbA)', val: selectedPlayer.fbA },
                              { label: 'Segundo Vol. (svA)', val: selectedPlayer.svA },
                              { label: 'Att. Midfielder (amA)', val: selectedPlayer.amA },
                              { label: 'Inside Forward (ifA)', val: selectedPlayer.ifA }
                            ].map(role => (
                              <div key={role.label} className="flex flex-col gap-1">
                                <div className="flex justify-between text-[10px] font-mono">
                                  <span className="text-slate-400 truncate mr-1">{role.label}</span>
                                  <span className="text-theme-accent-light font-bold">{role.val}</span>
                                </div>
                                <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                                  <div className="bg-theme-accent h-full" style={{ width: `${(role.val / 20) * 100}%` }} />
                                </div>
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    </div>

                  </div>

                </div>

                {/* MODAL BOTTOM ACTION FOOTER */}
                <div className="p-4 bg-slate-950/80 border-t border-theme-border flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="text-[10px] text-slate-400 font-mono leading-relaxed max-w-md">
                    <span className="font-bold text-white">FM 2026 Engine Notice:</span> Attributes are relative values (5-20) evaluated against national pools. Highlighted parameters denote key positional metrics.
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => setSelectedPlayer(null)}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-mono text-xs rounded-sm transition-all cursor-pointer"
                    >
                      Close Card
                    </button>

                    {selectedPlayer.Takim === 'Besiktas' ? (
                      <button
                        onClick={() => {
                          sellPlayer(selectedPlayer);
                          setSelectedPlayer(null);
                        }}
                        className="bg-rose-600 hover:bg-rose-500 text-white font-bold font-mono text-xs py-2.5 px-5 rounded-sm transition-all shadow-md shadow-rose-500/10 cursor-pointer"
                      >
                        Sell Player (Release to Transfer Market)
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          buyPlayer(selectedPlayer);
                          setSelectedPlayer(null);
                        }}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono text-xs py-2.5 px-5 rounded-sm transition-all shadow-md shadow-emerald-500/10 cursor-pointer"
                      >
                        Sign Player (Acquire Contract)
                      </button>
                    )}
                  </div>
                </div>

              </div>
            </div>
          );
        })()}
      </main>

      {/* Footer */}
      <footer className="border-t border-theme-border bg-theme-surface-dark/40 py-6 text-center text-xs font-mono text-theme-text-secondary">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 Süper Lig Menajerlik 2026. Made with Google AI Studio & React.</p>
        </div>
      </footer>
    </div>
  );
}
