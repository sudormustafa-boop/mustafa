/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { RawPlayer, MatchResult, TeamTactics } from '../types';
import { TEAM_DETAILS } from '../data';
import { selectScorer } from '../engine/matchEngine';
import { 
  Play, 
  Pause, 
  FastForward, 
  ShieldAlert, 
  Award, 
  Sliders, 
  ChevronRight, 
  Users, 
  TrendingUp, 
  Activity,
  AlertTriangle,
  RefreshCw,
  Maximize2,
  Minimize2
} from 'lucide-react';

interface LiveMatchCanvasProps {
  evTakim: string;
  depTakim: string;
  evPlayers: RawPlayer[];
  depPlayers: RawPlayer[];
  tactics: TeamTactics;
  skoraGoreTaktikAdapte?: boolean;
  userLineupNames?: string[];
  onMatchFinish: (result: MatchResult) => void;
}

const playGoalSound = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    // 1. STADIUM GOAL HORN (Low brassy sawtooth sound with sweep)
    const hornOsc1 = ctx.createOscillator();
    const hornOsc2 = ctx.createOscillator();
    const hornGain = ctx.createGain();
    
    hornOsc1.type = 'sawtooth';
    hornOsc2.type = 'sawtooth';
    
    // Pitch sweep for the classic horn
    hornOsc1.frequency.setValueAtTime(220, ctx.currentTime);
    hornOsc1.frequency.exponentialRampToValueAtTime(290, ctx.currentTime + 0.4);
    hornOsc2.frequency.setValueAtTime(223, ctx.currentTime);
    hornOsc2.frequency.exponentialRampToValueAtTime(293, ctx.currentTime + 0.4);

    hornGain.gain.setValueAtTime(0.22, ctx.currentTime);
    hornGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.8);

    hornOsc1.connect(hornGain);
    hornOsc2.connect(hornGain);
    hornGain.connect(ctx.destination);

    hornOsc1.start();
    hornOsc2.start();
    hornOsc1.stop(ctx.currentTime + 1.8);
    hornOsc2.stop(ctx.currentTime + 1.8);

    // 2. STADIUM CROWD CHEER (Filtered White Noise)
    const bufferSize = ctx.sampleRate * 2.0; // 2 seconds
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    filter.Q.setValueAtTime(1.5, ctx.currentTime);
    // Crowd wave sound sweep
    filter.frequency.exponentialRampToValueAtTime(1500, ctx.currentTime + 0.3);
    filter.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 1.8);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, ctx.currentTime);
    noiseGain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.15);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 2.0);

    noiseNode.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    noiseNode.start();
    noiseNode.stop(ctx.currentTime + 2.0);
  } catch (e) {
    console.warn("Audio context not supported or blocked by user gesture:", e);
  }
};

interface MatchToken {
  id: string;
  team: 'home' | 'away';
  name: string;
  pos: string; // GK, DC1, DC2, DL, DR, MC1, MC2, MC3, AML, AMR, ST
  x: number;
  y: number;
  tx: number;
  ty: number;
  baseX: number;
  baseY: number;
  color: string;
  borderColor: string;
}

export default function LiveMatchCanvas({
  evTakim,
  depTakim,
  evPlayers: initialEvPlayers,
  depPlayers: initialDepPlayers,
  tactics: initialTactics,
  skoraGoreTaktikAdapte = false,
  userLineupNames,
  onMatchFinish,
}: LiveMatchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // In-game Tactics and Speed State
  const [tactics, setTactics] = useState<TeamTactics>({ ...initialTactics });
  const [minute, setMinute] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(2); // Default to 2x for a snappier gameplay
  const [activeSidebarTab, setActiveSidebarTab] = useState<'tactics' | 'subs' | 'stats'>('tactics');
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Match Scores
  const [evScore, setEvScore] = useState(0);
  const [depScore, setDepScore] = useState(0);

  // Stats
  const [evShots, setEvShots] = useState(0);
  const [depShots, setDepShots] = useState(0);
  const [evPoss, setEvPoss] = useState(50);
  const [evPassAccuracy, setEvPassAccuracy] = useState(78);
  const [depPassAccuracy, setDepPassAccuracy] = useState(74);

  // Match state machine & triggers
  const [matchEnded, setMatchEnded] = useState(false);
  const [scorers, setScorers] = useState<Array<{ minute: number; scorer: string; team: string }>>([]);
  const [logs, setLogs] = useState<Array<{ min: number; text: string; type: 'general' | 'goal-ev' | 'goal-dep' | 'danger' }>>([
    { min: 0, text: "Hakem düdüğünü çaldı ve büyük derbi heyecanı başladı!", type: 'general' }
  ]);

  // Active Starter XIs vs Bench with dynamic physical states
  type InGamePlayer = RawPlayer & { stamina: number; injured: boolean };
  const [evStarters, setEvStarters] = useState<InGamePlayer[]>([]);
  const [evBench, setEvBench] = useState<InGamePlayer[]>([]);
  const [depStarters, setDepStarters] = useState<InGamePlayer[]>([]);
  const [depBench, setDepBench] = useState<InGamePlayer[]>([]);

  // Substitution stats and controls
  const [homeSubsCount, setHomeSubsCount] = useState(0);
  const [awaySubsCount, setAwaySubsCount] = useState(0);
  const [autoSubsEnabled, setAutoSubsEnabled] = useState(false);
  const [selectedStarterForSub, setSelectedStarterForSub] = useState<InGamePlayer | null>(null);

  // Injury Emergency Banner Event
  const [injuryPauseEvent, setInjuryPauseEvent] = useState<string | null>(null);

  // For quick inline substitution selection
  const [activeInlineSubIndex, setActiveInlineSubIndex] = useState<number | null>(null);

  // Ev & Dep details
  const evMeta = TEAM_DETAILS[evTakim] || { ad: evTakim, renk1: '#ffffff', renk2: '#000000', logoTxt: '🦅' };
  const depMeta = TEAM_DETAILS[depTakim] || { ad: depTakim, renk1: '#ffffff', renk2: '#000000', logoTxt: '🦁' };

  // Helper to pick starter XI (4-3-3 layout)
  const getStarterXI = (allPlayers: RawPlayer[]): RawPlayer[] => {
    const starters: RawPlayer[] = [];
    const selectedNames = new Set<string>();

    const findAndAdd = (positions: string[], count: number) => {
      let added = 0;
      for (const p of allPlayers) {
        if (positions.includes(p.Mevki) && !selectedNames.has(p.Ad)) {
          starters.push(p);
          selectedNames.add(p.Ad);
          added++;
          if (added >= count) break;
        }
      }
    };

    // 1 GK, 2 DC, 1 DR, 1 DL, 3 MC/AMC, 1 AMR, 1 AML, 1 ST
    findAndAdd(["GK"], 1);
    findAndAdd(["DC"], 2);
    findAndAdd(["DR"], 1);
    findAndAdd(["DL"], 1);
    findAndAdd(["MC", "AMC"], 3);
    findAndAdd(["AMR"], 1);
    findAndAdd(["AML"], 1);
    findAndAdd(["ST"], 1);

    // Backup fill-up
    for (const p of allPlayers) {
      if (starters.length >= 11) break;
      if (!selectedNames.has(p.Ad)) {
        starters.push(p);
        selectedNames.add(p.Ad);
      }
    }
    return starters;
  };

  // Smooth scroll live match container into view on start
  useEffect(() => {
    const container = document.getElementById('live-match-simulation-root');
    if (container) {
      container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Init starters and benches
  useEffect(() => {
    let startersRawH: RawPlayer[] = [];
    if (evTakim === 'Besiktas' && userLineupNames && userLineupNames.length === 11) {
      userLineupNames.forEach(name => {
        const found = initialEvPlayers.find(p => p.Ad === name);
        if (found) startersRawH.push(found);
      });
      if (startersRawH.length < 11) {
        const fallback = getStarterXI(initialEvPlayers);
        fallback.forEach(p => {
          if (!startersRawH.some(s => s.Ad === p.Ad) && startersRawH.length < 11) {
            startersRawH.push(p);
          }
        });
      }
    } else {
      startersRawH = getStarterXI(initialEvPlayers);
    }

    const startersH = startersRawH.map(p => ({ ...p, stamina: p.stamina ?? 100, injured: false }));
    const benchH = initialEvPlayers
      .filter(p => !startersH.some(s => s.Ad === p.Ad))
      .map(p => ({ ...p, stamina: p.stamina ?? 100, injured: false }));
    setEvStarters(startersH);
    setEvBench(benchH);

    let startersRawA: RawPlayer[] = [];
    if (depTakim === 'Besiktas' && userLineupNames && userLineupNames.length === 11) {
      userLineupNames.forEach(name => {
        const found = initialDepPlayers.find(p => p.Ad === name);
        if (found) startersRawA.push(found);
      });
      if (startersRawA.length < 11) {
        const fallback = getStarterXI(initialDepPlayers);
        fallback.forEach(p => {
          if (!startersRawA.some(s => s.Ad === p.Ad) && startersRawA.length < 11) {
            startersRawA.push(p);
          }
        });
      }
    } else {
      startersRawA = getStarterXI(initialDepPlayers);
    }

    const startersA = startersRawA.map(p => ({ ...p, stamina: p.stamina ?? 100, injured: false }));
    const benchA = initialDepPlayers
      .filter(p => !startersA.some(s => s.Ad === p.Ad))
      .map(p => ({ ...p, stamina: p.stamina ?? 100, injured: false }));
    setDepStarters(startersA);
    setDepBench(benchA);
  }, [initialEvPlayers, initialDepPlayers, userLineupNames, evTakim, depTakim]);

  // Sync references for loop to read synchronously
  const stateRef = useRef({
    minute: 0,
    evScore: 0,
    depScore: 0,
    evShots: 0,
    depShots: 0,
    isPlaying: true,
    speed: 2,
    matchEnded: false,
    tactics: { ...initialTactics },
    scorers: [] as Array<{ minute: number; scorer: string; team: string }>,
    gamePhase: 'MIDFIELD_PLAY' as 'MIDFIELD_PLAY' | 'HOME_ATTACK' | 'AWAY_ATTACK' | 'CELEBRATION',
    phaseTimer: 0,
    carrierId: '' as string,
    receiverId: '' as string,
    attackSequence: [] as string[] // Pass path
  });

  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
    stateRef.current.speed = speed;
    stateRef.current.tactics = tactics;
  }, [isPlaying, speed, tactics]);

  // Create 11 vs 11 Match Tokens dynamically based on current starters
  const tokensRef = useRef<{
    ball: { x: number; y: number; tx: number; ty: number; speedMultiplier: number };
    players: MatchToken[];
  }>({
    ball: { x: 300, y: 180, tx: 300, ty: 180, speedMultiplier: 0.12 },
    players: []
  });

  // Setup the starting 11 positions on pitch
  const rebuildPlayerTokens = (startersHome: RawPlayer[], startersAway: RawPlayer[]) => {
    if (startersHome.length === 0 || startersAway.length === 0) return;

    const activeFormation = tactics.formation || '4-2-3-1';

    // Base coordinate presets on a 600x360 pitch depending on formation
    const getBasesForFormation = (form: '4-2-3-1' | '4-3-3' | '3-5-2' | '4-4-2', team: 'home' | 'away') => {
      const isHome = team === 'home';
      
      if (form === '4-3-3') {
        return isHome ? [
          { pos: 'GK', x: 35, y: 180 },
          { pos: 'DL', x: 120, y: 60 },
          { pos: 'DC1', x: 110, y: 130 },
          { pos: 'DC2', x: 110, y: 230 },
          { pos: 'DR', x: 120, y: 300 },
          { pos: 'MC1', x: 200, y: 110 },
          { pos: 'MC2', x: 200, y: 180 },
          { pos: 'MC3', x: 200, y: 250 },
          { pos: 'AML', x: 350, y: 75 },
          { pos: 'AMR', x: 350, y: 285 },
          { pos: 'ST', x: 410, y: 180 },
        ] : [
          { pos: 'GK', x: 565, y: 180 },
          { pos: 'DL', x: 480, y: 300 },
          { pos: 'DC1', x: 490, y: 230 },
          { pos: 'DC2', x: 490, y: 130 },
          { pos: 'DR', x: 480, y: 60 },
          { pos: 'MC1', x: 400, y: 250 },
          { pos: 'MC2', x: 400, y: 180 },
          { pos: 'MC3', x: 400, y: 110 },
          { pos: 'AML', x: 250, y: 285 },
          { pos: 'AMR', x: 250, y: 75 },
          { pos: 'ST', x: 190, y: 180 },
        ];
      }
      
      if (form === '3-5-2') {
        return isHome ? [
          { pos: 'GK', x: 35, y: 180 },
          { pos: 'DC1', x: 110, y: 100 },
          { pos: 'DC2', x: 110, y: 180 },
          { pos: 'DC3', x: 110, y: 260 },
          { pos: 'ML', x: 200, y: 55 },
          { pos: 'MC1', x: 210, y: 120 },
          { pos: 'MC2', x: 210, y: 240 },
          { pos: 'MC3', x: 260, y: 180 },
          { pos: 'MR', x: 200, y: 305 },
          { pos: 'ST1', x: 400, y: 135 },
          { pos: 'ST2', x: 400, y: 225 },
        ] : [
          { pos: 'GK', x: 565, y: 180 },
          { pos: 'DC1', x: 490, y: 260 },
          { pos: 'DC2', x: 490, y: 180 },
          { pos: 'DC3', x: 490, y: 100 },
          { pos: 'ML', x: 400, y: 305 },
          { pos: 'MC1', x: 390, y: 240 },
          { pos: 'MC2', x: 390, y: 120 },
          { pos: 'MC3', x: 340, y: 180 },
          { pos: 'MR', x: 400, y: 55 },
          { pos: 'ST1', x: 200, y: 225 },
          { pos: 'ST2', x: 200, y: 135 },
        ];
      }
      
      if (form === '4-4-2') {
        return isHome ? [
          { pos: 'GK', x: 35, y: 180 },
          { pos: 'DL', x: 120, y: 60 },
          { pos: 'DC1', x: 110, y: 130 },
          { pos: 'DC2', x: 110, y: 230 },
          { pos: 'DR', x: 120, y: 300 },
          { pos: 'ML', x: 220, y: 65 },
          { pos: 'MC1', x: 210, y: 145 },
          { pos: 'MC2', x: 210, y: 215 },
          { pos: 'MR', x: 220, y: 295 },
          { pos: 'ST1', x: 400, y: 135 },
          { pos: 'ST2', x: 400, y: 225 },
        ] : [
          { pos: 'GK', x: 565, y: 180 },
          { pos: 'DL', x: 480, y: 300 },
          { pos: 'DC1', x: 490, y: 230 },
          { pos: 'DC2', x: 490, y: 130 },
          { pos: 'DR', x: 480, y: 60 },
          { pos: 'ML', x: 380, y: 295 },
          { pos: 'MC1', x: 390, y: 215 },
          { pos: 'MC2', x: 390, y: 145 },
          { pos: 'MR', x: 380, y: 65 },
          { pos: 'ST1', x: 200, y: 225 },
          { pos: 'ST2', x: 200, y: 135 },
        ];
      }
      
      // Default: 4-2-3-1
      return isHome ? [
        { pos: 'GK', x: 35, y: 180 },
        { pos: 'DL', x: 120, y: 60 },
        { pos: 'DC1', x: 110, y: 130 },
        { pos: 'DC2', x: 110, y: 230 },
        { pos: 'DR', x: 120, y: 300 },
        { pos: 'MC1', x: 210, y: 130 },
        { pos: 'MC2', x: 210, y: 230 },
        { pos: 'AML', x: 330, y: 75 },
        { pos: 'AMC', x: 310, y: 180 },
        { pos: 'AMR', x: 330, y: 285 },
        { pos: 'ST', x: 410, y: 180 },
      ] : [
        { pos: 'GK', x: 565, y: 180 },
        { pos: 'DL', x: 480, y: 300 },
        { pos: 'DC1', x: 490, y: 230 },
        { pos: 'DC2', x: 490, y: 130 },
        { pos: 'DR', x: 480, y: 60 },
        { pos: 'MC1', x: 390, y: 230 },
        { pos: 'MC2', x: 390, y: 130 },
        { pos: 'AML', x: 270, y: 285 },
        { pos: 'AMC', x: 290, y: 180 },
        { pos: 'AMR', x: 270, y: 75 },
        { pos: 'ST', x: 190, y: 180 },
      ];
    };

    const homeBases = getBasesForFormation(activeFormation, 'home');
    const awayBases = getBasesForFormation(activeFormation, 'away');

    const tokens: MatchToken[] = [];

    // Home Team Tokens
    startersHome.slice(0, 11).forEach((p, index) => {
      const base = homeBases[index] || { pos: 'MC', x: 200, y: 180 };
      tokens.push({
        id: `home_${p.Ad}`,
        team: 'home',
        name: p.Ad,
        pos: base.pos,
        x: base.x,
        y: base.y,
        tx: base.x,
        ty: base.y,
        baseX: base.x,
        baseY: base.y,
        color: evMeta.renk1,
        borderColor: evMeta.renk2
      });
    });

    // Away Team Tokens
    startersAway.slice(0, 11).forEach((p, index) => {
      const base = awayBases[index] || { pos: 'MC', x: 400, y: 180 };
      tokens.push({
        id: `away_${p.Ad}`,
        team: 'away',
        name: p.Ad,
        pos: base.pos,
        x: base.x,
        y: base.y,
        tx: base.x,
        ty: base.y,
        baseX: base.x,
        baseY: base.y,
        color: depMeta.renk1,
        borderColor: depMeta.renk2
      });
    });

    tokensRef.current.players = tokens;
  };

  // Rebuild tokens whenever starters update
  useEffect(() => {
    rebuildPlayerTokens(evStarters, depStarters);
  }, [evStarters, depStarters]);

  // Commentary texts
  const commentaryPool = [
    "Orta sahada kıran kırana bir mücadele devam ediyor.",
    "Takımlar taktiksel yerleşimlerini bozmadan paslaşıyorlar.",
    "İki teknik direktör de kenarda hararetli bir şekilde direktif veriyor.",
    "Savunmada derin boşluklar aranıyor, ancak defanslar çok dikkatli.",
    "Tribünlerde müthiş bir coşku var, meşaleler yakıldı!",
    "Kanatlardan orta denemesi geliyor, savunma kafayla uzaklaştırıyor.",
    "Pres kurgusu rakibin oyun kurmasını oldukça zorlaştırıyor.",
    "Top kapma mücadelesinde sert ikili mücadeleler yaşanıyor."
  ];

  // Canvas loop
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawPitch = () => {
      // Grass green background (Luxury deep dark emerald)
      ctx.fillStyle = '#0f2215';
      ctx.fillRect(0, 0, 600, 360);

      // Pitch boundaries
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10, 10, 580, 340);

      // Halfway line
      ctx.beginPath();
      ctx.moveTo(300, 10);
      ctx.lineTo(300, 350);
      ctx.stroke();

      // Center circle
      ctx.beginPath();
      ctx.arc(300, 180, 50, 0, 2 * Math.PI);
      ctx.stroke();

      // Center spot
      ctx.beginPath();
      ctx.arc(300, 180, 3, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fill();

      // Penalty areas
      ctx.strokeRect(10, 90, 60, 180);
      ctx.strokeRect(10, 130, 20, 100);
      ctx.strokeRect(530, 90, 60, 180);
      ctx.strokeRect(570, 130, 20, 100);

      // Goal frames
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      // Left Goal
      ctx.beginPath();
      ctx.moveTo(10, 150);
      ctx.lineTo(4, 150);
      ctx.lineTo(4, 210);
      ctx.lineTo(10, 210);
      ctx.stroke();
      // Right Goal
      ctx.beginPath();
      ctx.moveTo(590, 150);
      ctx.lineTo(596, 150);
      ctx.lineTo(596, 210);
      ctx.lineTo(590, 210);
      ctx.stroke();
    };

    const updateSimulation = () => {
      const state = stateRef.current;
      if (!state.isPlaying || state.matchEnded) return;

      const tokens = tokensRef.current;

      // 1. Ball physics & carrier integration
      if (state.carrierId) {
        const carrier = tokens.players.find(p => p.id === state.carrierId);
        if (carrier) {
          // Ball stays exactly at carrier's feet
          tokens.ball.x = carrier.x;
          tokens.ball.y = carrier.y;
          tokens.ball.tx = carrier.x;
          tokens.ball.ty = carrier.y;
        }
      } else {
        // Move ball towards target
        tokens.ball.x += (tokens.ball.tx - tokens.ball.x) * tokens.ball.speedMultiplier;
        tokens.ball.y += (tokens.ball.ty - tokens.ball.y) * tokens.ball.speedMultiplier;

        // Check if ball reached its designated receiver
        if (state.receiverId) {
          const rx = tokens.players.find(p => p.id === state.receiverId);
          if (rx) {
            const dist = Math.hypot(tokens.ball.x - rx.x, tokens.ball.y - rx.y);
            if (dist < 18) {
              state.carrierId = rx.id;
              state.receiverId = '';
            }
          }
        }
      }

      // 2. Individual player coordinate simulation
      tokens.players.forEach((p) => {
        const isHome = p.team === 'home';
        const ball = tokens.ball;
        const phase = state.gamePhase;

        let targetX = p.baseX;
        let targetY = p.baseY;

        // Specialized rules by position role
        if (p.pos === 'GK') {
          // Goalkeepers track the ball on the Y-axis smoothly inside their goalposts
          targetX = isHome ? 35 : 565;
          targetY = 180 + (ball.y - 180) * 0.45;
          targetY = Math.min(Math.max(targetY, 135), 225);
        } else {
          const ballRelX = ball.x - 300;
          const ballRelY = ball.y - 180;

          if (p.pos.startsWith('DC')) {
            // Center backs hold the defensive line, but drop deep during attacks or compress space
            if (phase === 'HOME_ATTACK') {
              targetX = isHome ? 260 : 450; // Home defenders push to halfway line, Away defenders pack the box
              targetY = p.baseY + ballRelY * 0.15;
            } else if (phase === 'AWAY_ATTACK') {
              targetX = isHome ? 115 : 340; // Home defenders pack the box, Away defenders push to halfway line
              targetY = p.baseY + ballRelY * 0.15;
            } else {
              targetX = p.baseX + ballRelX * 0.1;
              targetY = p.baseY + ballRelY * 0.12;
            }
          } 
          else if (p.pos === 'DL' || p.pos === 'DR') {
            // Fullbacks push wide and overlap on attack, drop deep on defense
            const isLeft = p.pos === 'DL';
            if (phase === 'HOME_ATTACK') {
              if (isHome) {
                targetX = 400; // Overlap deep
                targetY = isLeft ? 50 : 310;
              } else {
                targetX = 460; // Wide defensive cover
                targetY = isLeft ? 290 : 70;
              }
            } else if (phase === 'AWAY_ATTACK') {
              if (!isHome) {
                targetX = 200; // Overlap deep
                targetY = isLeft ? 310 : 50;
              } else {
                targetX = 140; // Wide defensive cover
                targetY = isLeft ? 70 : 290;
              }
            } else {
              targetX = p.baseX + ballRelX * 0.15;
              targetY = p.baseY;
            }
          } 
          else if (p.pos.startsWith('MC')) {
            // Midfielders swarm, link up, or press ball carrier if defending
            targetX = p.baseX + ballRelX * 0.22;
            targetY = p.baseY + ballRelY * 0.28;

            const isDefending = (isHome && phase === 'AWAY_ATTACK') || (!isHome && phase === 'HOME_ATTACK');
            if (isDefending) {
              const distToBall = Math.hypot(p.x - ball.x, p.y - ball.y);
              if (distToBall < 130) {
                // Press the ball carrier actively!
                targetX = ball.x + (isHome ? -12 : 12);
                targetY = ball.y + (Math.sin(p.baseX) * 10);
              }
            }
          } 
          else if (p.pos === 'AML' || p.pos === 'AMR') {
            // Wingers make runs deep into opponent territory on attack, stretch play
            const isLeft = p.pos === 'AML';
            if (phase === 'HOME_ATTACK') {
              if (isHome) {
                targetX = 490;
                targetY = isLeft ? 90 : 270;
              } else {
                targetX = 220; // Stay high for counters
                targetY = isLeft ? 270 : 90;
              }
            } else if (phase === 'AWAY_ATTACK') {
              if (!isHome) {
                targetX = 110;
                targetY = isLeft ? 270 : 90;
              } else {
                targetX = 380; // Stay high for counters
                targetY = isLeft ? 90 : 270;
              }
            } else {
              targetX = p.baseX + ballRelX * 0.18;
              targetY = p.baseY + ballRelY * 0.15;
            }
          } 
          else if (p.pos === 'ST') {
            // Strikers stay forward, run into penalty box during attacks
            if (phase === 'HOME_ATTACK') {
              targetX = isHome ? 515 : 240;
              targetY = isHome ? 180 + Math.sin(Date.now() * 0.004) * 20 : 180;
            } else if (phase === 'AWAY_ATTACK') {
              targetX = isHome ? 360 : 85;
              targetY = isHome ? 180 : 180 + Math.sin(Date.now() * 0.004) * 20;
            } else {
              targetX = isHome ? 390 : 210;
              targetY = 180;
            }
          }
        }

        // Apply a dynamic organic micro-wiggle (breathing/jogging in place)
        const breatheX = Math.sin(Date.now() * 0.0035 + (p.baseX * 0.05) + (p.baseY * 0.05)) * 4.5;
        const breatheY = Math.cos(Date.now() * 0.0035 + (p.baseX * 0.05) + (p.baseY * 0.05)) * 4.5;

        p.tx = targetX + breatheX;
        p.ty = targetY + breatheY;

        // Snappy transition: run faster when attacking or tracking back
        const isRunPhase = phase === 'HOME_ATTACK' || phase === 'AWAY_ATTACK';
        const interpolationSpeed = isRunPhase ? 0.095 : 0.065;

        p.x += (p.tx - p.x) * interpolationSpeed;
        p.y += (p.ty - p.y) * interpolationSpeed;

        // Pitch constraints (stay well inside boundaries)
        if (p.team === 'home') {
          p.x = Math.min(Math.max(p.x, 15), 550);
        } else {
          p.x = Math.min(Math.max(p.x, 50), 585);
        }
        p.y = Math.min(Math.max(p.y, 15), 345);
      });
    };

    const drawEntities = () => {
      const tokens = tokensRef.current;

      // 1. Draw Player Tokens
      tokens.players.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10, 0, 2 * Math.PI);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = p.borderColor;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Label (Position acronym inside, eg GK, DC)
        ctx.fillStyle = p.color === '#ffffff' || p.color === '#ffcc00' ? '#000000' : '#ffffff';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.pos.substring(0, 2), p.x, p.y);

        // Player Name text floating below
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.font = '7px monospace';
        ctx.textAlign = 'center';
        const displayName = p.name.split(' ').pop() || p.name;
        ctx.fillText(displayName, p.x, p.y + 16);
      });

      // 2. Draw Football ball
      ctx.beginPath();
      ctx.arc(tokens.ball.x, tokens.ball.y, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Ball details
      ctx.beginPath();
      ctx.arc(tokens.ball.x, tokens.ball.y, 2, 0, 2 * Math.PI);
      ctx.fillStyle = '#000000';
      ctx.fill();
    };

    const loop = () => {
      drawPitch();
      updateSimulation();
      drawEntities();
      animationFrameId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [evMeta, depMeta]);

  // Match Minute Ticking Motor
  useEffect(() => {
    let intervalId: any;

    const handleTick = () => {
      const state = stateRef.current;
      if (!state.isPlaying || state.matchEnded) return;

      const nextMin = state.minute + 1;
      state.minute = nextMin;
      setMinute(nextMin);

      // 1. DYNAMIC STAMINA DRAIN & INJURIES RISK PROCESS
      let homeLossRate = 0.4 + Math.random() * 0.3;
      if (state.tactics.mentalite === 'Miracle1 Gegenpress') homeLossRate += 0.35;
      if (state.tactics.presSikligi === 'Yoğun') homeLossRate += 0.25;
      if (state.tactics.tempo === 'Yüksek') homeLossRate += 0.15;

      let awayLossRate = 0.5 + Math.random() * 0.3;

      let injuredH: InGamePlayer | null = null;
      const updatedH = evStarters.map(p => {
        if (p.injured) return p;
        const isGK = p.Mevki === 'GK';
        const nextStamina = Math.max(p.stamina - (isGK ? 0.04 : homeLossRate), 0);
        // Injury check (0.12% base, 0.75% if stamina is low)
        const checkChance = nextStamina < 60 ? 0.0075 : 0.0012;
        if (Math.random() < checkChance && nextMin < 88) {
          injuredH = { ...p, stamina: 0, injured: true };
          return { ...p, stamina: 0, injured: true };
        }
        return { ...p, stamina: nextStamina };
      });

      let injuredA: InGamePlayer | null = null;
      const updatedA = depStarters.map(p => {
        if (p.injured) return p;
        const isGK = p.Mevki === 'GK';
        const nextStamina = Math.max(p.stamina - (isGK ? 0.04 : awayLossRate), 0);
        const checkChance = nextStamina < 60 ? 0.0075 : 0.0012;
        if (Math.random() < checkChance && nextMin < 88) {
          injuredA = { ...p, stamina: 0, injured: true };
          return { ...p, stamina: 0, injured: true };
        }
        return { ...p, stamina: nextStamina };
      });

      setEvStarters(updatedH);
      setDepStarters(updatedA);

      // Handle Home Team Injury Event
      if (injuredH) {
        const victim = injuredH as InGamePlayer;
        setLogs(prev => [
          { min: nextMin, text: `🚑 SAKATLIK! Beşiktaş'ta ${victim.Ad} acı içinde kıvranarak yerde kaldı! Sağlık görevlileri sedyeyle sahaya davet ediliyor.`, type: 'danger' },
          ...prev
        ]);

        if (autoSubsEnabled && homeSubsCount < 5) {
          const bestSub = evBench
            .filter(b => !b.injured)
            .sort((a, b) => {
              const aExact = a.Mevki === victim.Mevki ? 2 : 0;
              const bExact = b.Mevki === victim.Mevki ? 2 : 0;
              if (aExact !== bExact) return bExact - aExact;
              return b.Fiyat - a.Fiyat;
            })[0];

          if (bestSub) {
            setEvStarters(prev => prev.map(p => p.Ad === victim.Ad ? { ...bestSub, stamina: 100 } : p));
            setEvBench(prev => prev.filter(b => b.Ad !== bestSub.Ad).concat({ ...victim, injured: true, stamina: 0 }));
            setHomeSubsCount(prev => prev + 1);
            setLogs(prev => [
              { min: nextMin, text: `🔄 OTOMATİK ZORUNLU DEĞİŞİKLİK! Sakatlanan ${victim.Ad} yerine ${bestSub.Ad} oyuna dahil oluyor.`, type: 'general' },
              ...prev
            ]);
          } else {
            setLogs(prev => [
              { min: nextMin, text: `🚨 YEDEK KALMADI! Kulübede sağlam oyuncu olmadığı için Beşiktaş sahada 10 kişi devam etmek zorunda!`, type: 'danger' },
              ...prev
            ]);
          }
        } else {
          // Pause and show emergency prompt
          setIsPlaying(false);
          state.isPlaying = false;
          setInjuryPauseEvent(`🚑 SAKATLIK ACİL DURUMU! ${victim.Ad} sakatlandı ve oyuna devam edemiyor! Lütfen aşağıdan veya sağdaki "Kadro" sekmesinden yedek seçerek oyuncuyu değiştirin.`);
          setActiveSidebarTab('subs');
        }
      }

      // Handle Away Team Injury Event
      if (injuredA) {
        const victim = injuredA as InGamePlayer;
        setLogs(prev => [
          { min: nextMin, text: `🚨 SAKATLIK! ${depMeta.ad} takımında ${victim.Ad} sakatlandı ve sedyeyle saha dışına taşınıyor.`, type: 'danger' },
          ...prev
        ]);

        if (awaySubsCount < 5) {
          const bestSub = depBench
            .filter(b => !b.injured)
            .sort((a, b) => {
              const aExact = a.Mevki === victim.Mevki ? 2 : 0;
              const bExact = b.Mevki === victim.Mevki ? 2 : 0;
              if (aExact !== bExact) return bExact - aExact;
              return b.Fiyat - a.Fiyat;
            })[0];

          if (bestSub) {
            setDepStarters(prev => prev.map(p => p.Ad === victim.Ad ? { ...bestSub, stamina: 100 } : p));
            setDepBench(prev => prev.filter(b => b.Ad !== bestSub.Ad).concat({ ...victim, injured: true, stamina: 0 }));
            setAwaySubsCount(prev => prev + 1);
            setLogs(prev => [
              { min: nextMin, text: `🔄 RAKİP ZORUNLU DEĞİŞİKLİK! Sakatlanan ${victim.Ad} yerine ${bestSub.Ad} oyuna giriyor.`, type: 'general' },
              ...prev
            ]);
          }
        }
      }

      // 2. TACTICAL AUTO ADAPTATION TO SCORE
      if (skoraGoreTaktikAdapte) {
        const bjkIsHome = evTakim === 'Besiktas';
        const bjkScore = bjkIsHome ? state.evScore : state.depScore;
        const opponentScore = bjkIsHome ? state.depScore : state.evScore;

        if (bjkScore > opponentScore) {
          // Winning -> Savunma
          if (tactics.mentalite !== 'Savunma') {
            setTactics(prev => ({ ...prev, mentalite: 'Savunma' }));
            setLogs(prev => [
              { min: nextMin, text: `🛡️ SKORA GÖRE TAKTİK! Skor avantajını korumak için Beşiktaş oyunu soğutuyor ve "Savunma" şablonuna geçiş yapıyor.`, type: 'general' },
              ...prev
            ]);
          }
        } else if (bjkScore < opponentScore) {
          // Losing -> Miracle1 Gegenpress
          if (tactics.mentalite !== 'Miracle1 Gegenpress') {
            setTactics(prev => ({ ...prev, mentalite: 'Miracle1 Gegenpress' }));
            setLogs(prev => [
              { min: nextMin, text: `🔥 SKORA GÖRE TAKTİK! Geriye düşen Beşiktaş, beraberliği yakalamak için tam saha baskılı "Miracle1 Gegenpress" moduna dönüyor!`, type: 'general' },
              ...prev
            ]);
          }
        } else {
          // Drawing -> Reset to initial tactics
          if (tactics.mentalite !== initialTactics.mentalite) {
            setTactics(prev => ({ ...prev, mentalite: initialTactics.mentalite }));
            setLogs(prev => [
              { min: nextMin, text: `⚖️ SKORA GÖRE TAKTİK! Skor dengelendi. Beşiktaş varsayılan "${initialTactics.mentalite}" felsefesine geri dönüyor.`, type: 'general' },
              ...prev
            ]);
          }
        }
      }

      // 3. REGULAR AUTOMATIC FATIGUE SUBSTITUTIONS
      // Home Auto fatigue sub (stamina < 58% after min 55)
      if (autoSubsEnabled && homeSubsCount < 5 && nextMin > 55 && !injuredH) {
        const tiredHome = updatedH.find(p => p.stamina < 58 && !p.injured && p.Mevki !== 'GK');
        if (tiredHome) {
          const bestSub = evBench
            .filter(b => !b.injured && b.stamina > 85)
            .sort((a, b) => {
              const aExact = a.Mevki === tiredHome.Mevki ? 2 : 0;
              const bExact = b.Mevki === tiredHome.Mevki ? 2 : 0;
              if (aExact !== bExact) return bExact - aExact;
              return b.Fiyat - a.Fiyat;
            })[0];

          if (bestSub) {
            setEvStarters(prev => prev.map(p => p.Ad === tiredHome.Ad ? { ...bestSub, stamina: 100 } : p));
            setEvBench(prev => prev.filter(b => b.Ad !== bestSub.Ad).concat({ ...tiredHome, stamina: tiredHome.stamina }));
            setHomeSubsCount(prev => prev + 1);
            setLogs(prev => [
              { min: nextMin, text: `🔄 DİNAMİK OTOMATİK DEĞİŞİKLİK! Kondisyonu %${Math.round(tiredHome.stamina)}'e düşen ${tiredHome.Ad} yerine taze güç ${bestSub.Ad} sahada!`, type: 'general' },
              ...prev
            ]);
          }
        }
      }

      // Away AI Fatigue sub (stamina < 58% after min 55)
      if (awaySubsCount < 5 && nextMin > 55 && !injuredA) {
        const tiredAway = updatedA.find(p => p.stamina < 58 && !p.injured && p.Mevki !== 'GK');
        if (tiredAway) {
          const bestSub = depBench
            .filter(b => !b.injured && b.stamina > 85)
            .sort((a, b) => {
              const aExact = a.Mevki === tiredAway.Mevki ? 2 : 0;
              const bExact = b.Mevki === tiredAway.Mevki ? 2 : 0;
              if (aExact !== bExact) return bExact - aExact;
              return b.Fiyat - a.Fiyat;
            })[0];

          if (bestSub) {
            setDepStarters(prev => prev.map(p => p.Ad === tiredAway.Ad ? { ...bestSub, stamina: 100 } : p));
            setDepBench(prev => prev.filter(b => b.Ad !== bestSub.Ad).concat({ ...tiredAway, stamina: tiredAway.stamina }));
            setAwaySubsCount(prev => prev + 1);
            setLogs(prev => [
              { min: nextMin, text: `🔄 RAKİP OYUNCU DEĞİŞİKLİĞİ! ${depMeta.ad} kulübesi yorulan ${tiredAway.Ad} yerine ${bestSub.Ad} tercihini sahaya gönderdi.`, type: 'general' },
              ...prev
            ]);
          }
        }
      }

      // Tactic modifiers
      let homeModifier = 1.0;
      let awayModifier = 1.0;

      if (state.tactics.mentalite === 'Hücum') homeModifier += 0.15;
      if (state.tactics.mentalite === 'Savunma') homeModifier -= 0.15;
      if (state.tactics.mentalite === 'Miracle1 Gegenpress') homeModifier += 0.35; // Ultimate tactical engine boost

      if (state.tactics.presSikligi === 'Yoğun') homeModifier += 0.05;
      if (state.tactics.tempo === 'Yüksek') homeModifier += 0.05;

      const tokens = tokensRef.current;
      const dice = Math.random();

      // Event trigger rates
      const homeAttackChance = 0.16 * homeModifier;
      const awayAttackChance = 0.12 * awayModifier;

      // Passing game coordination
      if (state.gamePhase === 'CELEBRATION') {
        state.phaseTimer--;
        if (state.phaseTimer <= 0) {
          state.gamePhase = 'MIDFIELD_PLAY';
        }
      }

      // 1. HOME TEAM ATTACK PHASE
      if (dice < homeAttackChance && state.gamePhase !== 'CELEBRATION') {
        state.gamePhase = 'HOME_ATTACK';
        
        // Find Home Attacking players
        const homeMC = tokens.players.find(p => p.team === 'home' && p.pos.startsWith('MC'));
        const homeWing = tokens.players.find(p => p.team === 'home' && (p.pos === 'AML' || p.pos === 'AMR'));
        const homeST = tokens.players.find(p => p.team === 'home' && p.pos === 'ST');

        if (homeMC && homeWing && homeST) {
          // Playmaker chain animation with real player coordinates and carrier lock!
          state.carrierId = '';
          state.receiverId = homeMC.id;
          tokens.ball.tx = homeMC.x;
          tokens.ball.ty = homeMC.y;
          tokens.ball.speedMultiplier = 0.1;

          setTimeout(() => {
            if (state.matchEnded) return;
            // MC passes to Winger
            state.carrierId = '';
            state.receiverId = homeWing.id;
            tokens.ball.tx = homeWing.x;
            tokens.ball.ty = homeWing.y;
            tokens.ball.speedMultiplier = 0.12;

            setTimeout(() => {
              if (state.matchEnded) return;
              // Winger crosses to Striker
              state.carrierId = '';
              state.receiverId = homeST.id;
              tokens.ball.tx = homeST.x;
              tokens.ball.ty = homeST.y;
              tokens.ball.speedMultiplier = 0.12;

              setTimeout(() => {
                if (state.matchEnded) return;
                // ST shoots at Right Goal!
                state.carrierId = '';
                state.receiverId = '';
                tokens.ball.speedMultiplier = 0.32; // Laser fast shot!
                const targetY = 150 + Math.random() * 60;
                tokens.ball.tx = 590;
                tokens.ball.ty = targetY;

                // Register shot
                state.evShots += 1;
                setEvShots(state.evShots);

                const scoreDice = Math.random();
                const goalThreshold = 0.22 + (state.tactics.mentalite === 'Miracle1 Gegenpress' ? 0.08 : 0);
                
                if (scoreDice < goalThreshold) {
                  // GOAL!
                  playGoalSound();
                  const scorerName = selectScorer(evStarters, evTakim);
                  state.evScore += 1;
                  setEvScore(state.evScore);

                  const newScorers = [...state.scorers, { minute: nextMin, scorer: scorerName, team: evTakim }];
                  state.scorers = newScorers;
                  setScorers(newScorers);

                  // Celebrate: players run to ST
                  tokens.players.forEach(p => {
                    if (p.team === 'home') {
                      p.tx = homeST.x + (Math.random() - 0.5) * 30;
                      p.ty = homeST.y + (Math.random() - 0.5) * 30;
                    }
                  });

                  setLogs(prev => [
                    { min: nextMin, text: `⚽ GOOOLLL!!! ${evMeta.ad}, muhteşem paslaşmalarla ceza sahasına girdi ve ${scorerName} harika bir vuruşla topu ağlara yolladı! Skor: ${state.evScore} - ${state.depScore}`, type: 'goal-ev' },
                    ...prev
                  ]);

                  state.gamePhase = 'CELEBRATION';
                  state.phaseTimer = 3; // Celebrate for 3 minutes/seconds
                } else {
                  // Saved or missed
                  setLogs(prev => [
                    { min: nextMin, text: `⚠️ KAÇTI! ${evMeta.ad} tehlikeli bir hücum gerçekleştirdi. ${homeST.name} vurdu, top az farkla dışarı gidiyor!`, type: 'danger' },
                    ...prev
                  ]);
                  state.gamePhase = 'MIDFIELD_PLAY';
                }
              }, 400);
            }, 400);
          }, 400);
        } else {
          // Fallback simple shot
          state.carrierId = '';
          state.receiverId = '';
          tokens.ball.tx = 590;
          tokens.ball.ty = 180 + (Math.random() - 0.5) * 50;
          tokens.ball.speedMultiplier = 0.15;
          state.gamePhase = 'MIDFIELD_PLAY';
        }
      } 
      // 2. AWAY TEAM ATTACK PHASE
      else if (dice > 1 - awayAttackChance && state.gamePhase !== 'CELEBRATION') {
        state.gamePhase = 'AWAY_ATTACK';

        const awayMC = tokens.players.find(p => p.team === 'away' && p.pos.startsWith('MC'));
        const awayWing = tokens.players.find(p => p.team === 'away' && (p.pos === 'AML' || p.pos === 'AMR'));
        const awayST = tokens.players.find(p => p.team === 'away' && p.pos === 'ST');

        if (awayMC && awayWing && awayST) {
          state.carrierId = '';
          state.receiverId = awayMC.id;
          tokens.ball.tx = awayMC.x;
          tokens.ball.ty = awayMC.y;
          tokens.ball.speedMultiplier = 0.1;

          setTimeout(() => {
            if (state.matchEnded) return;
            state.carrierId = '';
            state.receiverId = awayWing.id;
            tokens.ball.tx = awayWing.x;
            tokens.ball.ty = awayWing.y;
            tokens.ball.speedMultiplier = 0.12;

            setTimeout(() => {
              if (state.matchEnded) return;
              state.carrierId = '';
              state.receiverId = awayST.id;
              tokens.ball.tx = awayST.x;
              tokens.ball.ty = awayST.y;
              tokens.ball.speedMultiplier = 0.12;

              setTimeout(() => {
                if (state.matchEnded) return;
                state.carrierId = '';
                state.receiverId = '';
                tokens.ball.speedMultiplier = 0.32;
                const targetY = 150 + Math.random() * 60;
                tokens.ball.tx = 10;
                tokens.ball.ty = targetY;

                state.depShots += 1;
                setDepShots(state.depShots);

                const scoreDice = Math.random();
                if (scoreDice < 0.18) {
                  // GOAL!
                  playGoalSound();
                  const scorerName = selectScorer(depStarters, depTakim);
                  state.depScore += 1;
                  setDepScore(state.depScore);

                  const newScorers = [...state.scorers, { minute: nextMin, scorer: scorerName, team: depTakim }];
                  state.scorers = newScorers;
                  setScorers(newScorers);

                  // Celebrate towards striker
                  tokens.players.forEach(p => {
                    if (p.team === 'away') {
                      p.tx = awayST.x + (Math.random() - 0.5) * 30;
                      p.ty = awayST.y + (Math.random() - 0.5) * 30;
                    }
                  });

                  setLogs(prev => [
                    { min: nextMin, text: `🚨 GOL! ${depMeta.ad}, organize bir kontratak sonucu ceza sahasında boşta kalan ${scorerName} ile golü buldu. Skor: ${state.evScore} - ${state.depScore}`, type: 'goal-dep' },
                    ...prev
                  ]);

                  state.gamePhase = 'CELEBRATION';
                  state.phaseTimer = 3;
                } else {
                  setLogs(prev => [
                    { min: nextMin, text: `🧤 MÜKEMMEL KURTARIŞ! ${evMeta.ad} kalecisi kalesinde adeta devleşti! ${awayST.name}'in sert şutunu son anda kornere çeliyor!`, type: 'danger' },
                    ...prev
                  ]);
                  state.gamePhase = 'MIDFIELD_PLAY';
                }
              }, 400);
            }, 400);
          }, 400);
        } else {
          state.carrierId = '';
          state.receiverId = '';
          tokens.ball.tx = 10;
          tokens.ball.ty = 180 + (Math.random() - 0.5) * 50;
          tokens.ball.speedMultiplier = 0.15;
          state.gamePhase = 'MIDFIELD_PLAY';
        }
      } 
      // 3. MIDFIELD GENERAL PASSING
      else if (state.gamePhase === 'MIDFIELD_PLAY') {
        // Ball passes to a random MC or DC on either team
        const possiblePlayers = tokens.players.filter(p => p.pos.startsWith('MC') || p.pos.startsWith('DC'));
        if (possiblePlayers.length > 0) {
          const selectedReceiver = possiblePlayers[Math.floor(Math.random() * possiblePlayers.length)];
          state.carrierId = '';
          state.receiverId = selectedReceiver.id;
          tokens.ball.tx = selectedReceiver.x;
          tokens.ball.ty = selectedReceiver.y;
          tokens.ball.speedMultiplier = 0.14;
        }

        // Random commentary text
        if (Math.random() < 0.25) {
          const text = commentaryPool[Math.floor(Math.random() * commentaryPool.length)];
          setLogs(prev => [{ min: nextMin, text, type: 'general' }, ...prev]);
        }
      }

      // Dynamic Possession & Accuracy Updates
      let currentPoss = 50 + (state.evScore - state.depScore) * 2;
      if (state.tactics.mentalite === 'Miracle1 Gegenpress') currentPoss += 8;
      currentPoss += Math.round(Math.random() * 8 - 4);
      currentPoss = Math.min(Math.max(currentPoss, 30), 70);
      setEvPoss(currentPoss);

      setEvPassAccuracy(Math.min(Math.max(75 + (state.tactics.pasBoyu === 'Kısa' ? 5 : 0) + Math.floor(Math.random() * 6 - 3), 60), 92));
      setDepPassAccuracy(Math.min(Math.max(72 + Math.floor(Math.random() * 6 - 3), 60), 88));

      // Match Finish Check
      if (nextMin >= 90) {
        state.matchEnded = true;
        setMatchEnded(true);
        setIsPlaying(false);
        setLogs(prev => [{ min: 90, text: "🏁 Hakem son düdüğü çalıyor. Karşılaşma sona erdi!", type: 'general' }, ...prev]);

        setTimeout(() => {
          onMatchFinish({
            evTakim,
            depTakim,
            evGol: state.evScore,
            depGol: state.depScore,
            detaylar: {
              dakikaGoller: state.scorers.map(s => ({ dakika: s.minute, golcu: s.scorer, takim: s.team })),
              evŞut: state.evShots,
              depŞut: state.depShots,
              evPas: Math.round(410 + state.evShots * 12),
              depPas: Math.round(360 + state.depShots * 10),
              evToplaOynama: currentPoss
            }
          });
        }, 3000);
      }
    };

    if (isPlaying && !matchEnded) {
      const intervalMs = 1500 / speed;
      intervalId = setInterval(handleTick, intervalMs);
    }

    return () => clearInterval(intervalId);
  }, [isPlaying, speed, evTakim, depTakim, evStarters, depStarters, evBench, depBench, matchEnded, autoSubsEnabled, homeSubsCount, awaySubsCount, tactics, skoraGoreTaktikAdapte, initialTactics]);

  // Execute Sub
  const executeSubstitution = (starter: InGamePlayer, sub: InGamePlayer) => {
    if (homeSubsCount >= 5) {
      alert("En fazla 5 oyuncu değişikliği yapabilirsiniz!");
      return;
    }

    // Swap starters
    const updatedStarters = evStarters.map(p => p.Ad === starter.Ad ? { ...sub, stamina: Math.min(sub.stamina, 100) } : p);
    setEvStarters(updatedStarters);

    // Swap bench: remove sub, add starter (preserving its decreased stamina)
    const updatedBench = evBench.filter(b => b.Ad !== sub.Ad).concat({ ...starter, stamina: starter.stamina });
    setEvBench(updatedBench);

    setHomeSubsCount(prev => prev + 1);
    setSelectedStarterForSub(null);
    setActiveInlineSubIndex(null);

    // If the injured player was substituted, clear the emergency pause banner and resume
    if (injuryPauseEvent && injuryPauseEvent.includes(starter.Ad)) {
      setInjuryPauseEvent(null);
      setIsPlaying(true);
    }

    // Add substitution log
    setLogs(prev => [
      { 
        min: stateRef.current.minute || 1, 
        text: `🔄 OYUNCU DEĞİŞİKLİĞİ! ${evMeta.ad} takımında ${starter.Ad} (%${Math.round(starter.stamina)} Kondisyon) oyundan çıkarken, alkışlarla yerine ${sub.Ad} dahil oluyor.`, 
        type: 'general' 
      },
      ...prev
    ]);
  };

  const getPhaseDisplay = () => {
    // If there is an active injury pause event, show that as top priority!
    if (injuryPauseEvent) {
      return {
        text: "🚑 OYUN DURDURULDU: SAKATLIK ACİL DURUMU!",
        bgColor: "bg-red-950/40 border-red-500/40 text-red-400 animate-pulse",
        desc: "Beşiktaş'ta bir oyuncu sakatlandı ve oyuna devam edemiyor. Lütfen oyuncu değişikliği yapın!"
      };
    }
    
    // Read from stateRef.current.gamePhase
    const phase = stateRef.current ? stateRef.current.gamePhase : 'MIDFIELD_PLAY';
    if (phase === 'HOME_ATTACK') {
      return {
        text: "🚨 BEŞİKTAŞ ATAK GİRİŞİMİNDE!",
        bgColor: "bg-emerald-950/40 border-emerald-500/40 text-emerald-400 animate-pulse",
        desc: "Siyah-beyazlılar ayağa paslarla rakip yarı alana yerleşiyor, tehlike kapıda..."
      };
    }
    if (phase === 'AWAY_ATTACK') {
      return {
        text: "⚠️ RAKİP ATAK GELİŞTİRİYOR!",
        bgColor: "bg-amber-950/40 border-amber-500/40 text-amber-400 animate-pulse",
        desc: "Defans yerleşimini korumaya çalışıyor. Rakip kanatlardan içeri yükleniyor!"
      };
    }
    if (phase === 'CELEBRATION') {
      return {
        text: "⚽ GOOOLLL!!! GOOOLLL!!! GOOOLLL!!!",
        bgColor: "bg-theme-accent-light/20 border-theme-accent-light/40 text-theme-accent-light animate-bounce",
        desc: "Muhteşem bir organizasyon ve harika bir bitiriş! Tribünler ayakta!"
      };
    }
    return {
      text: "👟 ORTA SAHA MÜCADELESİ",
      bgColor: "bg-theme-surface border-theme-border text-theme-text-secondary",
      desc: "İki takım da orta alanda üstünlük kurma savaşı veriyor, oyun dengede."
    };
  };

  const activePhase = getPhaseDisplay();

  return (
    <div 
      className={`transition-all duration-300 w-full flex flex-col gap-4 ${
        isFullScreen 
          ? 'fixed inset-0 z-50 bg-slate-950 overflow-y-auto p-6 md:p-10' 
          : 'bg-theme-surface border border-theme-border rounded-sm p-4 md:p-6 shadow-2xl'
      }`} 
      id="live-match-simulation-root"
    >
      {/* FULL SCREEN TOGGLE BAR */}
      <div className="flex justify-between items-center bg-slate-900/80 border border-slate-800 p-2.5 px-4 rounded-sm shadow-md">
        <div className="flex items-center gap-1.5 font-serif text-xs italic text-slate-300 font-bold tracking-wider">
          <Activity className="w-4 h-4 text-theme-accent animate-pulse" />
          <span>CANLI MAÇ SİMÜLASYONU VE TAKTİK PANELİ</span>
        </div>
        <button
          onClick={() => setIsFullScreen(!isFullScreen)}
          className="flex items-center gap-1.5 text-[10px] font-bold font-mono tracking-wider bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-200 hover:text-theme-accent-light px-3 py-1.5 rounded-sm cursor-pointer transition-all shadow-md"
        >
          {isFullScreen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Pencereli Moda Geç</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5 text-theme-accent" />
              <span>Tam Ekran Moduna Al</span>
            </>
          )}
        </button>
      </div>
      
      {/* 1. IMMERSIVE SCOREBOARD HEADER */}
      <div className="flex flex-row items-center justify-between gap-2 md:gap-4 bg-theme-bg p-2.5 md:p-5 rounded-sm border border-theme-border shadow-inner relative overflow-hidden">
        {/* Glow decoration */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 bg-gradient-to-r from-transparent via-theme-accent-light/40 to-transparent blur-xs" />

        {/* Ev Takım */}
        <div className="flex items-center gap-1.5 md:gap-3 w-1/3 justify-end">
          <span className="text-xs sm:text-base md:text-2xl font-serif italic font-bold text-theme-text-primary text-right tracking-tight truncate">{evMeta.ad}</span>
          <span className="text-2xl sm:text-3xl md:text-4xl shrink-0 filter drop-shadow-md">{evMeta.logoTxt}</span>
        </div>

        {/* Score & Time Tracker */}
        <div className="flex flex-col items-center gap-0.5 md:gap-2 px-2 md:px-8 shrink-0 border-x border-theme-border/50">
          <div className="text-[8px] md:text-xs font-mono tracking-widest text-theme-accent-light bg-theme-accent-light/10 border border-theme-accent-light/25 px-2 md:px-4 py-0.5 md:py-1 rounded-full font-bold shadow-xs animate-pulse whitespace-nowrap">
            {matchEnded ? "MAÇ SONUCU" : `DK: ${minute}'`}
          </div>
          <div className="text-xl sm:text-3xl md:text-5xl font-mono font-black tracking-widest text-theme-text-primary flex items-center gap-2 md:gap-5">
            <span className="drop-shadow-sm">{evScore}</span>
            <span className="text-theme-text-secondary/50 text-base md:text-3xl font-light select-none">:</span>
            <span className="drop-shadow-sm">{depScore}</span>
          </div>
        </div>

        {/* Deplasman Takım */}
        <div className="flex items-center gap-1.5 md:gap-3 w-1/3 justify-start">
          <span className="text-2xl sm:text-3xl md:text-4xl shrink-0 filter drop-shadow-md">{depMeta.logoTxt}</span>
          <span className="text-xs sm:text-base md:text-2xl font-serif italic font-bold text-theme-text-primary text-left tracking-tight truncate">{depMeta.ad}</span>
        </div>
      </div>

      {/* 2. ACTIVE GAME PHASE & INJURY EVENT BANNER */}
      <div className={`p-2.5 md:p-4 rounded-sm border flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md transition-all duration-300 ${activePhase.bgColor}`}>
        <div className="flex items-center gap-2 md:gap-3">
          <AlertTriangle className="w-4 h-4 md:w-5 md:h-5 shrink-0 animate-bounce" />
          <div className="flex flex-col">
            <span className="text-[10px] md:text-xs font-mono font-bold tracking-wider uppercase">{activePhase.text}</span>
            <span className="text-[10px] md:text-[11px] text-theme-text-secondary leading-relaxed">{activePhase.desc}</span>
          </div>
        </div>
        {injuryPauseEvent && (
          <button
            onClick={() => {
              setInjuryPauseEvent(null);
              setIsPlaying(true);
            }}
            className="px-2.5 py-1 md:px-3 md:py-1.5 bg-red-600 hover:bg-red-500 text-white font-mono font-bold text-[9px] md:text-[10px] rounded-sm transition-all shadow-md cursor-pointer shrink-0"
          >
            Geçici Olarak Devam Et ➜
          </button>
        )}
      </div>

      {/* Goal Scorers list */}
      {scorers.length > 0 && (
        <div className="grid grid-cols-2 gap-4 bg-theme-bg/30 p-3 rounded-sm border border-theme-border text-xs text-theme-text-secondary font-mono">
          {/* Ev Scorers */}
          <div className="flex flex-col gap-1 border-r border-theme-border/60 pr-4 text-right">
            {scorers.filter(s => s.team === evTakim).map((s, idx) => (
              <div key={idx} className="flex items-center justify-end gap-2">
                <span className="truncate">⚽ {s.scorer}</span>
                <span className="text-theme-accent-light font-bold shrink-0">{s.minute}'</span>
              </div>
            ))}
          </div>
          {/* Dep Scorers */}
          <div className="flex flex-col gap-1 pl-4">
            {scorers.filter(s => s.team === depTakim).map((s, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <span className="truncate">⚽ {s.scorer}</span>
                <span className="text-theme-accent-light font-bold shrink-0">{s.minute}'</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TACTICAL STAMINA WARNINGS & AUTO-SUBS BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-theme-bg/60 p-3 rounded-sm border border-theme-border text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-theme-text-secondary text-[10px] uppercase font-bold">Kondisyon Uyarısı:</span>
          {evStarters.filter(p => p.stamina < 70 || p.injured).length === 0 ? (
            <span className="text-emerald-400 font-mono text-[10px] bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-sm">
              ✔ Tüm takım zinde durumda (%70+)
            </span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {evStarters.filter(p => p.stamina < 70 || p.injured).map(p => (
                <span
                  key={p.Ad}
                  className={`px-2 py-0.5 rounded-sm text-[9px] font-mono font-bold flex items-center gap-1 shrink-0 ${
                    p.injured 
                      ? 'bg-red-600/15 border border-red-500/30 text-red-400 animate-pulse' 
                      : 'bg-amber-600/10 border border-amber-500/20 text-amber-400'
                  }`}
                >
                  {p.injured ? '🚑' : '⚠️'} {p.Ad} (%{Math.round(p.stamina)})
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Auto Sub toggle control */}
        <div className="flex items-center gap-3">
          <span className="font-mono text-theme-text-secondary text-[10px] uppercase font-bold shrink-0">
            Değişiklik: <strong className="text-theme-text-primary">{homeSubsCount}/5</strong>
          </span>
          <button
            onClick={() => setAutoSubsEnabled(!autoSubsEnabled)}
            className={`px-2.5 py-1 rounded-sm font-mono text-[9px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
              autoSubsEnabled
                ? 'bg-emerald-600/10 border-emerald-500/30 text-emerald-400'
                : 'bg-theme-surface border-theme-border text-theme-text-secondary hover:text-theme-text-primary'
            }`}
          >
            <RefreshCw className={`w-2.5 h-2.5 ${autoSubsEnabled ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
            <span>Otomatik Değişiklik: {autoSubsEnabled ? 'AÇIK' : 'KAPALI'}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: 11v11 Pitch Canvas on Left (75%), Sidebar on Right (25%) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-stretch">
        
        {/* Left Aspect-Ratio Pitch Container */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          <div className="sticky top-2 z-20 lg:relative overflow-hidden rounded-sm border-4 border-theme-border shadow-lg bg-theme-bg w-full">
            <canvas
              ref={canvasRef}
              width={600}
              height={360}
              className="w-full aspect-[600/360] block"
            />
            
            {/* Post-match/Pre-match loading overlays */}
            {matchEnded && (
              <div className="absolute inset-0 bg-theme-bg/90 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-center p-6 animate-fade-in z-10">
                <Award className="w-16 h-16 text-yellow-400 animate-bounce" />
                <h3 className="text-2xl font-serif italic font-bold text-theme-text-primary">Karşılaşma Tamamlandı!</h3>
                <p className="text-theme-text-secondary text-sm max-w-sm">
                  Doksan dakikalık derbi sona erdi. Lig puan durumu güncelleniyor ve haber merkezine aktarılıyorsunuz...
                </p>
              </div>
            )}
          </div>

          {/* Canvas Simulation Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-theme-bg p-4 rounded-sm border border-theme-border">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                disabled={matchEnded}
                className={`p-2.5 rounded-sm flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                  isPlaying 
                    ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-md' 
                    : 'bg-theme-accent hover:bg-theme-accent/90 text-white disabled:opacity-50 shadow-md shadow-theme-accent/10'
                }`}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                <span>{isPlaying ? 'Durdur' : 'Devam Et'}</span>
              </button>

              <div className="flex bg-theme-surface p-1 rounded-sm border border-theme-border">
                {([1, 2, 5, 10] as number[]).map(s => (
                  <button
                    key={s}
                    disabled={matchEnded}
                    onClick={() => setSpeed(s)}
                    className={`px-3 py-1 rounded-sm text-[10px] font-mono font-bold transition-all cursor-pointer ${
                      speed === s 
                        ? 'bg-theme-surface-light text-theme-text-primary border border-theme-border' 
                        : 'text-theme-text-secondary hover:text-theme-text-primary'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[10px] font-mono text-theme-text-secondary flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span>11v11 Canlı Maç Motoru Aktif</span>
            </div>
          </div>
        </div>

        {/* Right Sidebar Interactive Panel */}
        <div className="flex flex-col bg-theme-bg p-4 rounded-sm border border-theme-border gap-4 lg:col-span-1 min-h-[360px]">
          
          {/* Tab Selection */}
          <div className="grid grid-cols-3 gap-1 bg-theme-surface p-1 rounded-sm border border-theme-border text-[10px] font-mono font-bold">
            <button
              onClick={() => setActiveSidebarTab('tactics')}
              className={`py-1.5 rounded-sm transition-all cursor-pointer ${
                activeSidebarTab === 'tactics' ? 'bg-theme-bg text-theme-text-primary border border-theme-border' : 'text-theme-text-secondary'
              }`}
            >
              Taktik
            </button>
            <button
              onClick={() => setActiveSidebarTab('subs')}
              className={`py-1.5 rounded-sm transition-all cursor-pointer ${
                activeSidebarTab === 'subs' ? 'bg-theme-bg text-theme-text-primary border border-theme-border' : 'text-theme-text-secondary'
              }`}
            >
              Kadro
            </button>
            <button
              onClick={() => setActiveSidebarTab('stats')}
              className={`py-1.5 rounded-sm transition-all cursor-pointer ${
                activeSidebarTab === 'stats' ? 'bg-theme-bg text-theme-text-primary border border-theme-border' : 'text-theme-text-secondary'
              }`}
            >
              İst.
            </button>
          </div>

          {/* Tab 1: Live Tactics Alterations */}
          {activeSidebarTab === 'tactics' && (
            <div className="flex flex-col gap-4 flex-1 justify-between">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-1.5 text-xs text-theme-text-primary font-bold border-b border-theme-border pb-1">
                  <Sliders className="w-3.5 h-3.5 text-theme-accent-light" />
                  <span>Anlık Taktiksel Müdahale</span>
                </div>

                {/* Mentalite */}
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] text-theme-text-secondary uppercase tracking-wider font-mono">Takım Mentalitesi</span>
                  <div className="grid grid-cols-2 gap-1 bg-theme-surface p-0.5 rounded-sm border border-theme-border">
                    {(['Savunma', 'Hücum', 'Miracle1 Gegenpress'] as const).map(m => (
                      <button
                        key={m}
                        onClick={() => setTactics(prev => ({ ...prev, mentalite: m }))}
                        className={`px-1 py-1 rounded-sm text-[9px] font-bold transition-all cursor-pointer truncate ${
                          tactics.mentalite === m ? 'bg-theme-surface-light text-theme-text-primary border border-theme-border' : 'text-theme-text-secondary'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tempo */}
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] text-theme-text-secondary uppercase tracking-wider font-mono">Paslaşma Hızı</span>
                  <div className="grid grid-cols-2 gap-1 bg-theme-surface p-0.5 rounded-sm border border-theme-border">
                    {(['Yavaş', 'Yüksek'] as const).map(t => (
                      <button
                        key={t}
                        onClick={() => setTactics(prev => ({ ...prev, tempo: t }))}
                        className={`px-1 py-1 rounded-sm text-[9px] font-bold transition-all cursor-pointer ${
                          tactics.tempo === t ? 'bg-theme-surface-light text-theme-text-primary border border-theme-border' : 'text-theme-text-secondary'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pres */}
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] text-theme-text-secondary uppercase tracking-wider font-mono">Pres Yoğunluğu</span>
                  <div className="grid grid-cols-2 gap-1 bg-theme-surface p-0.5 rounded-sm border border-theme-border">
                    {(['Normal', 'Yoğun'] as const).map(p => (
                      <button
                        key={p}
                        onClick={() => setTactics(prev => ({ ...prev, presSikligi: p }))}
                        className={`px-1 py-1 rounded-sm text-[9px] font-bold transition-all cursor-pointer ${
                          tactics.presSikligi === p ? 'bg-theme-surface-light text-theme-text-primary border border-theme-border' : 'text-theme-text-secondary'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-2.5 bg-theme-accent-light/10 border border-theme-accent-light/20 rounded-sm text-[9px] text-theme-accent-light font-mono leading-relaxed mt-2">
                📢 <strong>Taktiksel İpucu:</strong> "Miracle1 Gegenpress" ve "Yoğun" pres rakipten çalınan topları artırır ancak oyuncuların kondisyonlarını zorlar!
              </div>
            </div>
          )}

          {/* Tab 2: Sub Panel (Real substitutions on the fly!) */}
          {activeSidebarTab === 'subs' && (
            <div className="flex flex-col gap-3 flex-1 overflow-y-auto max-h-[310px]">
              <div className="flex items-center gap-1.5 text-xs text-theme-text-primary font-bold border-b border-theme-border pb-1">
                <Users className="w-3.5 h-3.5 text-theme-accent-light" />
                <span>Oyuncu Değişikliği</span>
              </div>

              {selectedStarterForSub ? (
                <div className="flex flex-col gap-2">
                  <div className="bg-theme-accent/10 border border-theme-accent/25 p-2 rounded-sm text-[11px]">
                    <span className="text-theme-text-secondary block text-[9px]">OYUNDAN ÇIKACAK:</span>
                    <strong className="text-theme-accent-light font-serif italic text-xs">{selectedStarterForSub.Ad}</strong> ({selectedStarterForSub.Mevki})
                  </div>
                  <div className="text-[10px] text-theme-text-secondary font-semibold font-mono uppercase mt-1">Yedek Kulübesinden Seç:</div>
                  <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                    {evBench.map(b => (
                      <button
                        key={b.Ad}
                        onClick={() => executeSubstitution(selectedStarterForSub, b)}
                        className="bg-theme-surface hover:bg-theme-surface-light border border-theme-border hover:border-theme-accent text-left p-2 rounded-sm flex items-center justify-between text-xs transition-colors cursor-pointer"
                      >
                        <span className="font-serif italic font-semibold text-theme-text-primary truncate">{b.Ad}</span>
                        <span className="font-mono text-[9px] bg-theme-bg px-1 rounded-sm text-theme-accent-light font-bold shrink-0">{b.Mevki}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setSelectedStarterForSub(null)}
                    className="mt-2 text-center text-[10px] text-theme-text-secondary hover:underline cursor-pointer"
                  >
                    Vazgeç
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <span className="text-[9px] text-theme-text-secondary font-mono uppercase">Sahadaki İlk 11 (Çıkarmak için seç):</span>
                  <div className="flex flex-col gap-1 max-h-[260px] overflow-y-auto pr-1">
                    {evStarters.map(s => (
                      <button
                        key={s.Ad}
                        onClick={() => setSelectedStarterForSub(s)}
                        className="bg-theme-surface hover:bg-theme-surface-light border border-theme-border text-left px-2 py-1.5 rounded-sm flex items-center justify-between text-xs transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="font-mono text-[9px] font-bold text-theme-text-secondary w-5">{s.Mevki}</span>
                          <span className="font-serif italic font-semibold text-theme-text-primary truncate group-hover:text-theme-accent">{s.Ad}</span>
                        </div>
                        <span className="text-[9px] text-theme-accent-light font-semibold opacity-0 group-hover:opacity-100 transition-opacity">Değiştir</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Interactive Live Stats */}
          {activeSidebarTab === 'stats' && (
            <div className="flex flex-col gap-3 flex-1">
              <div className="flex items-center gap-1.5 text-xs text-theme-text-primary font-bold border-b border-theme-border pb-1">
                <Activity className="w-3.5 h-3.5 text-theme-accent-light" />
                <span>Canlı İstatistikler</span>
              </div>

              <div className="flex flex-col gap-3 text-xs font-mono">
                {/* Shots */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-theme-text-secondary">
                    <span>Şutlar</span>
                    <span className="text-theme-text-primary font-bold">{evShots} - {depShots}</span>
                  </div>
                  <div className="w-full bg-theme-surface h-2 rounded-full overflow-hidden flex">
                    <div
                      className="bg-theme-accent-light h-full"
                      style={{ width: `${(evShots || 1) / ((evShots + depShots) || 2) * 100}%` }}
                    />
                    <div className="bg-rose-500 h-full flex-1" />
                  </div>
                </div>

                {/* Possession */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-theme-text-secondary">
                    <span>Topla Oynama</span>
                    <span className="text-theme-text-primary font-bold">%{evPoss} - %{100 - evPoss}</span>
                  </div>
                  <div className="w-full bg-theme-surface h-2 rounded-full overflow-hidden flex">
                    <div
                      className="bg-theme-accent-light h-full"
                      style={{ width: `${evPoss}%` }}
                    />
                    <div className="bg-rose-500 h-full flex-1" />
                  </div>
                </div>

                {/* Pass accuracy */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-theme-text-secondary">
                    <span>Pas İsabeti</span>
                    <span className="text-theme-text-primary font-bold">%{evPassAccuracy} - %{depPassAccuracy}</span>
                  </div>
                  <div className="w-full bg-theme-surface h-2 rounded-full overflow-hidden flex">
                    <div
                      className="bg-theme-accent-light h-full"
                      style={{ width: `${evPassAccuracy}%` }}
                    />
                    <div className="bg-rose-500 h-full flex-1" />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. SQUAD CONDITIONING & ATTRIBUTES BOARD */}
      <div className="bg-theme-bg p-4 rounded-sm border border-theme-border flex flex-col gap-3 mt-4" id="squad-conditioning-board">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-theme-border pb-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-theme-accent-light" />
            <h3 className="text-sm font-serif italic font-bold text-theme-text-primary">
              Beşiktaş Kadro Kondisyon & Anlık Özellikler Paneli
            </h3>
          </div>
          <span className="text-[10px] font-mono text-theme-text-secondary">
            Aktif Değişiklik Hakları: <strong className="text-theme-text-primary">{homeSubsCount}/5</strong>
          </span>
        </div>

        <p className="text-[11px] text-theme-text-secondary leading-relaxed">
          Sahadaki 11 oyuncunun anlık kondisyonları ve temel yetenek puanları listelenmiştir. Yorulan oyuncuları hızlıca değiştirmek için yanlarındaki <strong>"Değiştir ▾"</strong> butonuna tıklayabilirsiniz.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="border-b border-theme-border text-theme-text-secondary text-[10px] uppercase">
                <th className="py-2 px-3">Mevki</th>
                <th className="py-2 px-3">Oyuncu</th>
                <th className="py-2 px-3">Yaş</th>
                <th className="py-2 px-3">Kondisyon</th>
                <th className="py-2 px-3 text-center">Şut</th>
                <th className="py-2 px-3 text-center">Pas</th>
                <th className="py-2 px-3 text-center">Top Çalma</th>
                <th className="py-2 px-3 text-center">Dayanıklılık</th>
                <th className="py-2 px-3 text-right">Eylem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-theme-border/40">
              {evStarters.map((p, idx) => {
                const staminaColor =
                  p.injured ? 'bg-red-600 text-red-100' :
                  p.stamina > 80 ? 'bg-emerald-500' :
                  p.stamina > 60 ? 'bg-amber-500' :
                  p.stamina > 40 ? 'bg-orange-500' : 'bg-red-500';

                const isGK = p.Mevki === 'GK';

                return (
                  <tr key={p.Ad} className={`hover:bg-theme-surface/30 transition-colors ${p.injured ? 'bg-red-950/10' : ''}`}>
                    <td className="py-2.5 px-3">
                      <span className="bg-theme-surface px-1.5 py-0.5 rounded-sm font-bold text-theme-accent-light text-[10px]">
                        {p.Mevki}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-serif italic font-bold text-theme-text-primary text-sm flex items-center gap-1.5">
                      <span>{p.Ad}</span>
                      {p.injured && (
                        <span className="bg-red-600 text-white font-mono font-bold text-[9px] px-1 rounded-sm uppercase tracking-wider animate-pulse shrink-0">
                          🚑 SAKAT
                        </span>
                      )}
                      {p.stamina < 60 && !p.injured && (
                        <span className="bg-amber-600/10 border border-amber-500/20 text-amber-400 font-mono font-bold text-[9px] px-1 rounded-sm uppercase shrink-0">
                          ⚠️ YORULDU
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-theme-text-secondary">{p.Yas}</td>
                    <td className="py-2.5 px-3 w-40">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-theme-surface h-2 rounded-full overflow-hidden border border-theme-border">
                          <div className={`h-full ${staminaColor}`} style={{ width: `${p.stamina}%` }} />
                        </div>
                        <span className="font-bold text-[11px] text-theme-text-primary w-8 text-right">
                          %{Math.round(p.stamina)}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center text-theme-text-primary">{isGK ? '-' : p.Sut}</td>
                    <td className="py-2.5 px-3 text-center text-theme-text-primary">{p.Pas}</td>
                    <td className="py-2.5 px-3 text-center text-theme-text-primary">{isGK ? '-' : p.Top_Calma}</td>
                    <td className="py-2.5 px-3 text-center text-theme-text-primary">{p.Dayaniklik}</td>
                    <td className="py-2.5 px-3 text-right relative">
                      <button
                        onClick={() => setActiveInlineSubIndex(activeInlineSubIndex === idx ? null : idx)}
                        disabled={matchEnded}
                        className={`px-2.5 py-1 rounded-sm text-[10px] font-bold transition-all cursor-pointer ${
                          activeInlineSubIndex === idx
                            ? 'bg-amber-600 text-white'
                            : 'bg-theme-surface hover:bg-theme-surface-light border border-theme-border text-theme-text-secondary hover:text-theme-text-primary disabled:opacity-50'
                        }`}
                      >
                        Değiştir ▾
                      </button>

                      {activeInlineSubIndex === idx && (
                        <div className="absolute right-0 top-9 bg-theme-surface border border-theme-border rounded-sm shadow-2xl z-40 w-64 text-left py-1 animate-fade-in">
                          <div className="px-2.5 py-1 border-b border-theme-border text-[9px] text-theme-text-secondary font-bold uppercase flex justify-between items-center bg-theme-bg">
                            <span>Yedek Oyuncu Seç:</span>
                            <span className="text-theme-accent-light font-bold">Kalan: {5 - homeSubsCount}</span>
                          </div>
                          <div className="max-h-48 overflow-y-auto">
                            {evBench.length === 0 ? (
                              <div className="px-2.5 py-3 text-theme-text-secondary text-[11px] italic">
                                Kulübede yedek oyuncu bulunmuyor.
                              </div>
                            ) : (
                              evBench.map(b => (
                                <button
                                  key={b.Ad}
                                  onClick={() => {
                                    executeSubstitution(p, b);
                                  }}
                                  className="w-full text-left px-2.5 py-2 hover:bg-theme-bg flex items-center justify-between border-b border-theme-border/30 last:border-0 cursor-pointer"
                                >
                                  <div className="flex flex-col">
                                    <span className="font-serif italic font-bold text-theme-text-primary text-xs">{b.Ad}</span>
                                    <span className="text-[9px] text-theme-text-secondary">Kondisyon: %{Math.round(b.stamina)} | {b.Rol}</span>
                                  </div>
                                  <span className="bg-theme-bg px-1.5 py-0.5 rounded-sm font-bold text-[9px] text-theme-accent-light">
                                    {b.Mevki}
                                  </span>
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Match Commentary Ticker */}
      <div className="flex flex-col gap-2 bg-theme-bg p-4 rounded-sm border border-theme-border">
        <h4 className="text-xs font-serif italic font-bold text-theme-text-primary flex items-center gap-2 border-b border-theme-border pb-1.5">
          <ShieldAlert className="w-4 h-4 text-theme-accent-light" />
          <span>Derbi Canlı Anlatım Feed</span>
        </h4>

        <div className="flex flex-col gap-2 max-h-[110px] overflow-y-auto pr-1">
          {logs.map((log, index) => (
            <div
              key={index}
              className={`p-2.5 rounded-sm flex items-start gap-3 border transition-all ${
                log.type === 'goal-ev'
                  ? 'bg-theme-accent-light/10 border-theme-accent-light/25 text-theme-accent-light'
                  : log.type === 'goal-dep'
                  ? 'bg-rose-950/20 border-rose-500/25 text-rose-400'
                  : log.type === 'danger'
                  ? 'bg-amber-950/10 border-amber-500/20 text-amber-400'
                  : 'bg-theme-surface border-theme-border text-theme-text-secondary'
              } ${index === 0 ? 'animate-pulse font-medium shadow-md' : 'opacity-70'}`}
            >
              <div className="font-mono text-[10px] font-bold text-theme-accent-light shrink-0 bg-theme-surface px-1.5 py-0.5 rounded-sm border border-theme-border">
                {log.min}'
              </div>
              <p className="text-xs leading-relaxed flex-1">{log.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
