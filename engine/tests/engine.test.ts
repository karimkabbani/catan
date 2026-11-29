import { describe, it, expect } from 'vitest';
import { createGame } from '../src/setup.js';
import { applyAction, victoryPoints, currentColor } from '../src/engine.js';
import { GameState, PlayerColor, RESOURCES } from '../src/types.js';
import { rollDice } from '../src/random.js';

// ----- helpers --------------------------------------------------------------

function activeSetupColor(s: GameState): PlayerColor {
  return s.order[s.setupOrder[s.setupIndex]];
}

function vertexFree(s: GameState, v: number): boolean {
  if (s.settlements[v]) return false;
  return s.board.vertices[v].neighbors.every((n) => !s.settlements[n]);
}

function firstFreeVertex(s: GameState): number {
  const v = s.board.vertices.find((vt) => vertexFree(s, vt.id));
  if (!v) throw new Error('no free vertex');
  return v.id;
}

function freeEdgeTouching(s: GameState, vertex: number): number {
  const e = s.board.vertices[vertex].edges.find((eid) => s.roads[eid] == null);
  if (e == null) throw new Error('no free edge');
  return e;
}

/** Run the full snake-order setup with simple valid placements. */
function runSetup(s0: GameState): GameState {
  let s = s0;
  while (s.phase === 'setup') {
    const color = activeSetupColor(s);
    const v = firstFreeVertex(s);
    let r = applyAction(s, { type: 'buildSettlement', vertex: v }, color);
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error(r.error);
    s = r.state;
    const e = freeEdgeTouching(s, v);
    r = applyAction(s, { type: 'buildRoad', edge: e }, color);
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error(r.error);
    s = r.state;
  }
  return s;
}

function conserved(s: GameState): boolean {
  return RESOURCES.every((res) => {
    const held = s.players.reduce((n, p) => n + p.resources[res], 0);
    return held + s.bank[res] === 19;
  });
}

const PLAYERS = [
  { color: 'red' as PlayerColor, name: 'Red' },
  { color: 'blue' as PlayerColor, name: 'Blue' },
  { color: 'white' as PlayerColor, name: 'White' },
];

// ----- tests ----------------------------------------------------------------

describe('setup phase', () => {
  it('completes setup and begins play with correct pieces placed', () => {
    const s = runSetup(createGame({ id: 'g1', players: PLAYERS, seed: 7 }));
    expect(s.phase).toBe('play');
    expect(s.turnPhase).toBe('roll');
    expect(currentColor(s)).toBe('red');

    // Each player placed exactly 2 settlements and 2 roads.
    for (const p of s.players) {
      const settlements = Object.values(s.settlements).filter((b) => b.owner === p.color);
      const roads = Object.values(s.roads).filter((o) => o === p.color);
      expect(settlements.length).toBe(2);
      expect(roads.length).toBe(2);
      expect(p.settlementsLeft).toBe(3);
      expect(p.roadsLeft).toBe(13);
      expect(victoryPoints(s, p.color)).toBe(2);
    }
  });

  it('grants starting resources on the second settlement and conserves the bank', () => {
    const s = runSetup(createGame({ id: 'g2', players: PLAYERS, seed: 19 }));
    expect(conserved(s)).toBe(true);
    // Everyone should have at least 0 and the bank never goes negative.
    for (const res of RESOURCES) expect(s.bank[res]).toBeGreaterThanOrEqual(0);
  });

  it('rejects a settlement too close to another (distance rule)', () => {
    const s = createGame({ id: 'g3', players: PLAYERS, seed: 1 });
    const color = activeSetupColor(s);
    const v = firstFreeVertex(s);
    const r1 = applyAction(s, { type: 'buildSettlement', vertex: v }, color);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    const s1 = r1.state;
    const e = freeEdgeTouching(s1, v);
    const s2 = (applyAction(s1, { type: 'buildRoad', edge: e }, color) as any).state as GameState;
    // Next player tries to build on a neighbor of v -> must fail.
    const neighbor = s2.board.vertices[v].neighbors[0];
    const next = activeSetupColor(s2);
    const bad = applyAction(s2, { type: 'buildSettlement', vertex: neighbor }, next);
    expect(bad.ok).toBe(false);
  });
});

describe('turn mechanics', () => {
  it('requires a roll before building or ending the turn', () => {
    const s = runSetup(createGame({ id: 'g4', players: PLAYERS, seed: 3 }));
    const cant = applyAction(s, { type: 'endTurn' }, 'red');
    expect(cant.ok).toBe(false);
  });

  it('rolling distributes resources and conserves the bank', () => {
    let s = runSetup(createGame({ id: 'g5', players: PLAYERS, seed: 8 }));
    const before = JSON.stringify(s.bank);
    const r = applyAction(s, { type: 'rollDice' }, 'red');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    s = r.state;
    expect(s.dice).not.toBeNull();
    expect(conserved(s)).toBe(true);
    // turn should be either main (non-7) or a robber/discard phase (7)
    expect(['main', 'discard', 'moveRobber']).toContain(s.turnPhase);
    void before;
  });

  it('logs every dice total, including games saved before the log existed', () => {
    const s = runSetup(createGame({ id: 'g5b', players: PLAYERS, seed: 8 }));
    expect(s.rolls).toEqual([]);
    const r = applyAction(s, { type: 'rollDice' }, 'red');
    if (!r.ok) throw new Error(r.error);
    expect(r.state.rolls).toEqual([r.state.dice![0] + r.state.dice![1]]);
    const legacy = { ...s } as any;
    delete legacy.rolls;
    const r2 = applyAction(legacy, { type: 'rollDice' }, 'red');
    if (!r2.ok) throw new Error(r2.error);
    expect(r2.state.rolls).toHaveLength(1);
  });

  it('tallies numbers hit vs normal on every roll', () => {
    const s = runSetup(createGame({ id: 'g5c', players: PLAYERS, seed: 8 }));
    const r = applyAction(s, { type: 'rollDice' }, 'red');
    if (!r.ok) throw new Error(r.error);
    const sum = r.state.dice![0] + r.state.dice![1];
    for (const p of r.state.players) {
      const nums = new Set<number>();
      for (const [vid, b] of Object.entries(r.state.settlements)) {
        if (b.owner !== p.color) continue;
        for (const h of r.state.board.vertices[Number(vid)].hexes) { const t = r.state.board.hexes[h].token; if (t) nums.add(t); }
      }
      const odds: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };
      const t = r.state.tally[p.color]!;
      expect(t.numbersHit).toBe(nums.has(sum) ? 1 : 0);
      expect(t.numbersNormal).toBeCloseTo([...nums].reduce((n, x) => n + odds[x] / 36, 0));
    }
  });

  it('charges blocked production and steals to the robber cost', () => {
    let s = runSetup(createGame({ id: 'g5d', players: PLAYERS, seed: 8 }));
    // park the robber on a numbered hex touching one of red's settlements, then force that number
    const [vid] = Object.entries(s.settlements).find(([, b]) => b.owner === 'red')!;
    const hex = s.board.vertices[Number(vid)].hexes.map((h) => s.board.hexes[h]).find((h) => h.token && h.token !== 7)!;
    s = { ...s, robberHex: hex.id };
    let rng = 1;
    while (rollDice(rng).dice[0] + rollDice(rng).dice[1] !== hex.token) rng++;
    s = { ...s, rngState: rng };
    const owed = hex.vertices.reduce((n, v) => n + (s.settlements[v]?.owner === 'red' ? (s.settlements[v].type === 'city' ? 2 : 1) : 0), 0);
    const r = applyAction(s, { type: 'rollDice' }, 'red');
    if (!r.ok) throw new Error(r.error);
    expect(r.state.tally.red!.robberCost).toBe(owed);
    // a steal adds one more card to the victim's robber cost
    const st = { ...r.state, turnPhase: 'steal' as const, stealCandidates: ['blue' as PlayerColor] };
    st.players.find((p) => p.color === 'blue')!.resources.wood = 2;
    const before = st.tally.blue?.robberCost ?? 0;
    const r2 = applyAction(st, { type: 'steal', victim: 'blue' }, 'red');
    if (!r2.ok) throw new Error(r2.error);
    expect(r2.state.tally.blue!.robberCost).toBe(before + 1);
    expect(r2.state.tally.blue!.timesRobbed).toBe(1);   // the blocked production above isn't a robbery
    expect(r2.state.robberVictim).toBe('blue');
    expect(r.state.tally.red!.timesRobbed ?? 0).toBe(0);
  });

  it('remembers who moved the robber (it wears their face) and resets the victim', () => {
    const s0 = runSetup(createGame({ id: 'g5e', players: PLAYERS, seed: 8 }));
    expect(s0.robberBy ?? null).toBeNull();   // the classic robber until someone moves it
    const hex = s0.board.hexes.find((h) => h.id !== s0.robberHex)!.id;
    const s = { ...s0, turnPhase: 'moveRobber' as const, robberVictim: 'blue' as PlayerColor };
    const r = applyAction(s, { type: 'moveRobber', hex }, 'red');
    if (!r.ok) throw new Error(r.error);
    expect(r.state.robberBy).toBe('red');
    expect(r.state.robberVictim).toBeNull();
  });

  it('blocks every move until rock-paper-scissors has decided who starts', () => {
    const s0 = createGame({ id: 'g5f', players: PLAYERS, seed: 3 });
    const v = s0.board.vertices[0].id;
    const blocked = applyAction({ ...s0, rps: { done: false } }, { type: 'buildSettlement', vertex: v }, currentColor(s0));
    expect(blocked.ok).toBe(false);
    const open = applyAction({ ...s0, rps: { done: true } }, { type: 'buildSettlement', vertex: v }, currentColor(s0));
    expect(open.ok).toBe(true);
  });

  it('only the current player may act', () => {
    const s = runSetup(createGame({ id: 'g6', players: PLAYERS, seed: 5 }));
    const wrong = applyAction(s, { type: 'rollDice' }, 'blue');
    expect(wrong.ok).toBe(false);
  });
});

describe('trading and dev cards (unit-level)', () => {
  it('does a 4:1 bank trade', () => {
    let s = runSetup(createGame({ id: 'g7', players: PLAYERS, seed: 11 }));
    s = (applyAction(s, { type: 'rollDice' }, 'red') as any).state;
    // Skip past a 7 if it happened, by forcing main for this unit test.
    s.turnPhase = 'main';
    const red = s.players.find((p) => p.color === 'red')!;
    red.resources = { brick: 4, wood: 0, sheep: 0, wheat: 0, ore: 0 };
    s.bank.brick = 19 - 4;
    const r = applyAction(s, { type: 'bankTrade', give: 'brick', want: 'ore' }, 'red');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.players.find((p) => p.color === 'red')!.resources.brick).toBe(0);
    expect(r.state.players.find((p) => p.color === 'red')!.resources.ore).toBe(1);
  });

  it('a multi-card bank exchange is one all-or-nothing move', () => {
    let s = runSetup(createGame({ id: 'g7b', players: PLAYERS, seed: 12 }));
    s = (applyAction(s, { type: 'rollDice' }, 'red') as any).state;
    s.turnPhase = 'main';
    const red = s.players.find((p) => p.color === 'red')!;
    const total = (st: any) => st.players.reduce((n: number, p: any) => n + Object.values(p.resources as Record<string, number>).reduce((a, b) => a + b, 0), 0) + Object.values(st.bank as Record<string, number>).reduce((a: number, b: number) => a + b, 0);
    // take the cards from the bank so the 19-per-resource total holds
    for (const r of ['brick', 'wood', 'sheep', 'wheat', 'ore'] as const) { s.bank[r] += red.resources[r]; red.resources[r] = 0; }
    red.resources.brick = 8; red.resources.wood = 4; s.bank.brick -= 8; s.bank.wood -= 4;
    const before = total(s);
    const r = applyAction(s, { type: 'bankExchange', give: { brick: 8, wood: 4 }, want: { ore: 2, wheat: 1 } }, 'red');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const nr = r.state.players.find((p) => p.color === 'red')!.resources;
    expect(nr).toMatchObject({ brick: 0, wood: 0, ore: 2, wheat: 1 });
    expect(total(r.state)).toBe(before);
    // anything that doesn't add up is refused whole, nothing moves
    expect(applyAction(s, { type: 'bankExchange', give: { brick: 8, wood: 4 }, want: { ore: 4 } }, 'red').ok).toBe(false);
    expect(applyAction(s, { type: 'bankExchange', give: { brick: 6 }, want: { ore: 1 } }, 'red').ok).toBe(false);
    expect(applyAction(s, { type: 'bankExchange', give: { brick: 12 }, want: { ore: 3 } }, 'red').ok).toBe(false);
    s.bank.ore = 1;
    expect(applyAction(s, { type: 'bankExchange', give: { brick: 8 }, want: { ore: 2 } }, 'red').ok).toBe(false);
    expect(red.resources.brick).toBe(8);
  });

  it('monopoly takes a resource from every other player', () => {
    let s = runSetup(createGame({ id: 'g8', players: PLAYERS, seed: 13 }));
    s = (applyAction(s, { type: 'rollDice' }, 'red') as any).state;
    s.turnPhase = 'main';
    s.players.forEach((p) => (p.resources = { brick: 0, wood: 0, sheep: 2, wheat: 0, ore: 0 }));
    const red = s.players.find((p) => p.color === 'red')!;
    red.devCards = ['monopoly'];
    const r = applyAction(s, { type: 'playMonopoly', resource: 'sheep' }, 'red');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.players.find((p) => p.color === 'red')!.resources.sheep).toBe(6);
    for (const p of r.state.players) if (p.color !== 'red') expect(p.resources.sheep).toBe(0);
  });

  it('blocks playing two development cards in one turn', () => {
    let s = runSetup(createGame({ id: 'g9', players: PLAYERS, seed: 17 }));
    s = (applyAction(s, { type: 'rollDice' }, 'red') as any).state;
    s.turnPhase = 'main';
    const red = s.players.find((p) => p.color === 'red')!;
    red.devCards = ['monopoly', 'year_of_plenty'];
    s.bank.wood = 5;
    let r = applyAction(s, { type: 'playMonopoly', resource: 'wood' }, 'red');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const r2 = applyAction(r.state, { type: 'playYearOfPlenty', resources: ['wood', 'wood'] }, 'red');
    expect(r2.ok).toBe(false);
  });
});

describe('longest road', () => {
  it('awards longest road once a contiguous path of 5 is built', () => {
    let s = runSetup(createGame({ id: 'g10', players: PLAYERS, seed: 23 }));
    s = (applyAction(s, { type: 'rollDice' }, 'red') as any).state;
    s.turnPhase = 'main';

    // Grow a single contiguous path from one of red's settlements, extending
    // from the current frontier vertex each step so the path stays connected.
    const startVertex = Number(
      Object.entries(s.settlements).find(([, b]) => b.owner === 'red')![0],
    );
    let frontier = startVertex;
    let placed = 0;
    let guard = 0;
    while (placed < 5 && guard++ < 100) {
      const edge = s.board.vertices[frontier].edges.find((eid) => {
        if (s.roads[eid] != null) return false;
        const [a, b] = s.board.edges[eid].v;
        const far = a === frontier ? b : a;
        // keep the path clean: don't run into any building on the far vertex
        return !s.settlements[far];
      });
      if (edge == null) break;
      // Re-fetch the player from the *current* state and fund one road.
      const red = s.players.find((p) => p.color === 'red')!;
      red.resources.brick += 1;
      red.resources.wood += 1;
      s.bank.brick -= 1;
      s.bank.wood -= 1;
      const r = applyAction(s, { type: 'buildRoad', edge }, 'red');
      expect(r.ok).toBe(true);
      if (!r.ok) break;
      s = r.state;
      const [a, b] = s.board.edges[edge].v;
      frontier = a === frontier ? b : a;
      placed++;
    }

    expect(placed).toBe(5);
    expect(s.longestRoadOwner).toBe('red');
    expect(s.players.find((p) => p.color === 'red')!.hasLongestRoad).toBe(true);
    // 2 starting settlements (2 VP) + longest road (2 VP) = 4
    expect(victoryPoints(s, 'red')).toBeGreaterThanOrEqual(4);
    expect(conserved(s)).toBe(true);
  });
});

describe('dev card dead ends (v199)', () => {
  const mainOf = () => {
    let s = runSetup(createGame({ id: 't', players: [{ color: 'red', name: 'A' }, { color: 'blue', name: 'B' }], seed: 3 }));
    s = structuredClone(s); s.turnPhase = 'main'; s.hasRolledThisTurn = true;
    return s;
  };

  it('Road Building is refused when there is nowhere to build', () => {
    const s = mainOf(), me = currentColor(s), opp = s.order.find((c) => c !== me)!;
    s.players.find((p) => p.color === me)!.devCards.push('road_building');
    s.board.edges.forEach((e) => { if (s.roads[e.id] == null) s.roads[e.id] = opp; });
    const r = applyAction(s, { type: 'playRoadBuilding' }, me);
    expect(r.ok).toBe(false);
  });

  it('Road Building ends early when the second road has no spot', () => {
    const s = mainOf(), me = currentColor(s), opp = s.order.find((c) => c !== me)!;
    s.players.find((p) => p.color === me)!.devCards.push('road_building');
    const legal = s.board.edges.filter((e) => s.roads[e.id] == null && applyAction({ ...structuredClone(s), freeRoads: 1, turnPhase: 'placeRoad' }, { type: 'buildRoad', edge: e.id }, me).ok);
    const keep = legal[0].id;
    s.board.edges.forEach((e) => { if (s.roads[e.id] == null && e.id !== keep) s.roads[e.id] = opp; });
    const r = applyAction(s, { type: 'playRoadBuilding' }, me);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const r2 = applyAction(r.state, { type: 'buildRoad', edge: keep }, me);
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.state.turnPhase).toBe('main');
    expect(applyAction(r2.state, { type: 'endTurn' }, me).ok).toBe(true);
  });

  it('a timed-out turn can end mid Road Building (forfeit), a plain endTurn cannot', () => {
    const s = mainOf(), me = currentColor(s);
    s.players.find((p) => p.color === me)!.devCards.push('road_building');
    const r = applyAction(s, { type: 'playRoadBuilding' }, me);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.turnPhase).toBe('placeRoad');
    expect(applyAction(r.state, { type: 'endTurn' }, me).ok).toBe(false);
    const r2 = applyAction(r.state, { type: 'endTurn', forfeit: true }, me);
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.state.freeRoads).toBe(0);
    expect(r2.state.turnPhase).toBe('roll');
    expect(currentColor(r2.state)).not.toBe(me);
    expect(conserved(r2.state)).toBe(true);
  });

  it('Year of Plenty never takes more than the bank holds', () => {
    const s = mainOf(), me = currentColor(s);
    s.players.find((p) => p.color === me)!.devCards.push('year_of_plenty');
    s.bank.wheat = 1;
    expect(applyAction(s, { type: 'playYearOfPlenty', resources: ['wheat', 'wheat'] }, me).ok).toBe(false);
  });
});

describe('rules fixes (v200)', () => {
  const base = () => runSetup(createGame({ id: 't', players: [{ color: 'red', name: 'A' }, { color: 'blue', name: 'B' }, { color: 'green', name: 'C' }], seed: 5 }));

  it('a player at the target when their turn starts wins at once', () => {
    let s = structuredClone(base()); s.turnPhase = 'main'; s.hasRolledThisTurn = true;
    const me = currentColor(s);
    const next = s.order[(s.order.indexOf(me) + 1) % s.order.length];
    s.targetPoints = 3;   // everyone has 2 settlements = 2 VP
    s.players.find((p) => p.color === next)!.devCards.push('victory_point');   // next player: 3 VP, reached off-turn
    const r = applyAction(s, { type: 'endTurn' }, me);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.phase).toBe('ended');
    expect(r.state.winner).toBe(next);
  });

  it('nobody else at the target: the game goes on', () => {
    let s = structuredClone(base()); s.turnPhase = 'main'; s.hasRolledThisTurn = true;
    const r = applyAction(s, { type: 'endTurn' }, currentColor(s));
    expect(r.ok && r.state.phase).toBe('play');
  });
});

describe('trade answers never land on changed terms (v200)', () => {
  it('an accept made to an older offer is refused', () => {
    let s = runSetup(createGame({ id: 't', players: [{ color: 'red', name: 'A' }, { color: 'blue', name: 'B' }], seed: 9 }));
    s = structuredClone(s); s.turnPhase = 'main'; s.hasRolledThisTurn = true;
    const me = currentColor(s), other = s.order.find((c) => c !== me)!;
    s.players.forEach((p) => { p.resources = { brick: 3, wood: 3, sheep: 3, wheat: 3, ore: 3 }; });
    let r = applyAction(s, { type: 'offerTrade', give: { wheat: 1 }, want: { ore: 1 } }, me); expect(r.ok).toBe(true); if (!r.ok) return;
    const firstId = r.state.pendingTrade!.id;
    r = applyAction(r.state, { type: 'offerTrade', give: { wheat: 1 }, want: { ore: 2 } }, me); expect(r.ok).toBe(true); if (!r.ok) return;
    expect(applyAction(r.state, { type: 'acceptTrade', tid: firstId }, other).ok).toBe(false);
    expect(applyAction(r.state, { type: 'acceptTrade', tid: r.state.pendingTrade!.id }, other).ok).toBe(true);
    expect(applyAction(r.state, { type: 'acceptTrade' }, other).ok).toBe(true);   // older phones send no id
  });

  it('negative counts are refused', () => {
    let s = runSetup(createGame({ id: 't', players: [{ color: 'red', name: 'A' }, { color: 'blue', name: 'B' }], seed: 9 }));
    s = structuredClone(s); s.turnPhase = 'main'; s.hasRolledThisTurn = true;
    expect(applyAction(s, { type: 'offerTrade', give: { ore: -3 }, want: {} }, currentColor(s)).ok).toBe(false);
  });
});

describe('open requests: ask without offering (trade A-D)', () => {
  it('an offer may give nothing but must ask for something; it can only be countered', () => {
    let s = runSetup(createGame({ id: 't', players: [{ color: 'red', name: 'A' }, { color: 'blue', name: 'B' }], seed: 9 }));
    s = structuredClone(s); s.turnPhase = 'main'; s.hasRolledThisTurn = true;
    const me = currentColor(s), other = s.order.find((c) => c !== me)!;
    s.players.forEach((p) => { p.resources = { brick: 3, wood: 3, sheep: 3, wheat: 3, ore: 3 }; });
    expect(applyAction(s, { type: 'offerTrade', give: { ore: 1 }, want: {} }, me).ok).toBe(false);
    expect(applyAction(s, { type: 'offerTrade', give: {}, want: {} }, me).ok).toBe(false);
    let r = applyAction(s, { type: 'offerTrade', give: {}, want: { wood: 1 } }, me); if (!r.ok) throw new Error(r.error);
    const tid = r.state.pendingTrade!.id;
    expect(applyAction(r.state, { type: 'acceptTrade', tid }, other).ok).toBe(false);   // would be a gift
    expect(applyAction(r.state, { type: 'counterTrade', give: {}, want: { wood: 1 }, tid }, other).ok).toBe(false);
    r = applyAction(r.state, { type: 'counterTrade', give: { ore: 1 }, want: { wood: 1 }, tid }, other); if (!r.ok) throw new Error(r.error);
    r = applyAction(r.state, { type: 'confirmTrade', with: other, tid, cv: r.state.pendingTrade!.counters![other].v }, me); if (!r.ok) throw new Error(r.error);
    expect(r.state.players.find((p) => p.color === me)!.resources).toMatchObject({ wood: 4, ore: 2 });
    expect(r.state.players.find((p) => p.color === other)!.resources).toMatchObject({ wood: 2, ore: 4 });
  });
});

describe('confirm never trades on a counter the offerer did not see (v202)', () => {
  it('an accept that turned into a counter meanwhile is refused', () => {
    let s = runSetup(createGame({ id: 't', players: [{ color: 'red', name: 'A' }, { color: 'blue', name: 'B' }], seed: 9 }));
    s = structuredClone(s); s.turnPhase = 'main'; s.hasRolledThisTurn = true;
    const me = currentColor(s), other = s.order.find((c) => c !== me)!;
    s.players.forEach((p) => { p.resources = { brick: 3, wood: 3, sheep: 3, wheat: 3, ore: 3 }; });
    let r = applyAction(s, { type: 'offerTrade', give: { wheat: 1 }, want: { ore: 1 } }, me); if (!r.ok) throw new Error(r.error);
    const tid = r.state.pendingTrade!.id;
    r = applyAction(r.state, { type: 'acceptTrade', tid }, other); if (!r.ok) throw new Error(r.error);
    const sawAccept = r.state;
    r = applyAction(sawAccept, { type: 'counterTrade', give: { wheat: 3 }, want: { ore: 1 }, tid }, other); if (!r.ok) throw new Error(r.error);
    expect(applyAction(r.state, { type: 'confirmTrade', with: other, tid, cv: 0 }, me).ok).toBe(false);   // saw a plain accept
    expect(applyAction(sawAccept, { type: 'confirmTrade', with: other, tid, cv: 0 }, me).ok).toBe(true);  // no race: fine
  });
});

describe('luck meter (v205)', () => {
  it('logs the luck of every player after every roll, in cards versus fair dice', () => {
    let s = runSetup(createGame({ id: 'lk', players: PLAYERS, seed: 11 }));
    for (let i = 0; i < 12; i++) {
      const me = currentColor(s);
      let r = applyAction(s, { type: 'rollDice' }, me); if (!r.ok) throw new Error(r.error);
      s = r.state;
      if (s.turnPhase !== 'main') break;   // a 7: stop here, the log is what we test
      r = applyAction(s, { type: 'endTurn' }, me); if (!r.ok) throw new Error(r.error);
      s = r.state;
    }
    const log = s.luckLog!;
    expect(log.length).toBe(s.rolls.length);
    expect(log[0].length).toBe(s.players.length + 1);
    s.players.forEach((p, i) => {
      const t = s.tally[p.color]!;
      expect(t.cardsFair!).toBeGreaterThan(0);
      expect(log[log.length - 1][i + 1]).toBe(Math.round((t.cardsGot! - t.cardsFair!) * 10));
    });
    // fair cards per roll: every setup settlement touches numbers, so the expectation grows every roll
    expect(log.every((e) => e[0] >= 0 && e[0] < s.players.length)).toBe(true);
  });
});
