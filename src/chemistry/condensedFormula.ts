import type { Atom3D, Bond3D } from '../types/chemistry';

const SUBSCRIPT_DIGITS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

export function toSubscript(num: number): string {
  return String(num)
    .split('')
    .map((ch) => {
      const idx = Number(ch);
      return Number.isInteger(idx) && idx >= 0 && idx <= 9 ? SUBSCRIPT_DIGITS[idx] : ch;
    })
    .join('');
}

export function bondKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export interface BondLineMetadata {
  /** Carbon atom IDs rendered as flush skeletal miter vertices (no ball) in 3D Bond-Line mode */
  implicitCarbonIds: Set<number>;
  /** Hydrogen atom IDs hidden in 3D Bond-Line mode (C-H implicit + heteroatom H folded into label) */
  hiddenHydrogenIds: Set<number>;
  /** Explicit chemical text labels rendered at visible heteroatoms (e.g. OH, NH₂, Cl, O) */
  heteroatomLabels: Map<number, string>;
  /** Bond keys rendered in 3D Bond-Line mode */
  visibleBondKeys: Set<string>;
}

export interface CondensedGroupItem {
  unit: string;
  count: number;
  hybridization: string;
  role: string;
}

export interface CondensedFormulaReport {
  condensedFormula: string;
  bondLineSummary: string;
  sigmaBonds: number;
  piBonds: number;
  heavyAtomCount: number;
  functionalGroups: string[];
  groupBreakdown: CondensedGroupItem[];
}

export interface CondensedChartEntry {
  id: string;
  category:
    | 'Alkanes & Rings'
    | 'Alkenes & Allenes'
    | 'Alkynes & Aromatics'
    | 'Alcohols & Acids'
    | 'Carbonyls & Tautomers'
    | 'Haloalkanes & Stereo';
  commonName: string;
  iupacName: string;
  molecularFormula: string;
  condensedFormula: string;
  bondLineCue: string;
  hybridization: string;
  jeeNote: string;
  presetId: string;
}

interface HeavyAdj {
  atom: Atom3D;
  heavyNeighbors: Array<{ id: number; order: 1 | 2 | 3 }>;
  hNeighbors: number[];
}

function buildGraph(atoms: Atom3D[], bonds: Bond3D[]) {
  const atomMap = new Map<number, Atom3D>(atoms.map((a) => [a.id, a]));
  const adj = new Map<number, HeavyAdj>();

  for (const atom of atoms) {
    if (atom.element !== 'H') {
      adj.set(atom.id, { atom, heavyNeighbors: [], hNeighbors: [] });
    }
  }

  for (const b of bonds) {
    const a1 = atomMap.get(b.fromId);
    const a2 = atomMap.get(b.toId);
    if (!a1 || !a2) continue;

    if (a1.element !== 'H' && a2.element !== 'H') {
      adj.get(a1.id)?.heavyNeighbors.push({ id: a2.id, order: b.order });
      adj.get(a2.id)?.heavyNeighbors.push({ id: a1.id, order: b.order });
    } else if (a1.element !== 'H' && a2.element === 'H') {
      adj.get(a1.id)?.hNeighbors.push(a2.id);
    } else if (a2.element !== 'H' && a1.element === 'H') {
      adj.get(a2.id)?.hNeighbors.push(a1.id);
    }
  }

  return { atomMap, adj };
}

/**
 * Computes IUPAC-accurate 3D Bond-Line skeletal visibility rules:
 * - Carbon atoms connected to >= 1 heavy atom become clean skeletal vertices.
 * - Implicit C–H hydrogens are hidden.
 * - Heteroatom hydrogens (–OH, –NH₂, –SH) are folded into the heteroatom label.
 */
export function computeBondLineMetadata(atoms: Atom3D[], bonds: Bond3D[]): BondLineMetadata {
  const { atomMap, adj } = buildGraph(atoms, bonds);
  const implicitCarbonIds = new Set<number>();
  const hiddenHydrogenIds = new Set<number>();
  const heteroatomLabels = new Map<number, string>();
  const visibleBondKeys = new Set<string>();

  for (const [id, entry] of adj.entries()) {
    const el = entry.atom.element;
    const hCount = entry.hNeighbors.length;

    if (el === 'C') {
      if (entry.heavyNeighbors.length > 0) {
        implicitCarbonIds.add(id);
        for (const hId of entry.hNeighbors) {
          hiddenHydrogenIds.add(hId);
        }
      } else {
        // Lone carbon (e.g., Methane CH4): show explicit label and hide hydrogens for clean skeletal badge
        heteroatomLabels.set(id, hCount > 1 ? `CH${toSubscript(hCount)}` : hCount === 1 ? 'CH' : 'C');
        for (const hId of entry.hNeighbors) {
          hiddenHydrogenIds.add(hId);
        }
      }
    } else {
      // Heteroatom (O, N, Cl, Br, F, S, P, etc.)
      let label = el;
      if (hCount === 1) {
        label = `${el}H`;
      } else if (hCount > 1) {
        label = el === 'O' ? `H${toSubscript(hCount)}O` : `${el}H${toSubscript(hCount)}`;
      }
      heteroatomLabels.set(id, label);
      for (const hId of entry.hNeighbors) {
        hiddenHydrogenIds.add(hId);
      }
    }
  }

  for (const b of bonds) {
    const a1 = atomMap.get(b.fromId);
    const a2 = atomMap.get(b.toId);
    if (!a1 || !a2) continue;
    if (hiddenHydrogenIds.has(a1.id) || hiddenHydrogenIds.has(a2.id)) continue;
    visibleBondKeys.add(bondKey(a1.id, a2.id));
  }

  return {
    implicitCarbonIds,
    hiddenHydrogenIds,
    heteroatomLabels,
    visibleBondKeys,
  };
}

interface CollapsedNode {
  id: number;
  label: string;
  isCarbon: boolean;
  isTerminalGroup: boolean;
  priority: number;
}

function getBondSymbol(order: 1 | 2 | 3): string {
  if (order === 3) return '≡';
  if (order === 2) return '=';
  return '–';
}

function formatSimpleAtomUnit(el: string, hCount: number): string {
  if (hCount === 0) return el;
  if (hCount === 1) return `${el}H`;
  return `${el}H${toSubscript(hCount)}`;
}

/**
 * Deterministically computes condensed structural formula, functional groups,
 * σ/π bond counts, and per-group breakdown for any 3D molecule graph.
 */
export function analyzeCondensedFormula(atoms: Atom3D[], bonds: Bond3D[]): CondensedFormulaReport {
  const { adj } = buildGraph(atoms, bonds);
  const sigmaBonds = bonds.length;
  const piBonds = bonds.reduce((sum, b) => sum + (b.order - 1), 0);
  const heavyIds = Array.from(adj.keys());
  const heavyAtomCount = heavyIds.length;

  if (heavyAtomCount === 0) {
    const hCount = atoms.length;
    return {
      condensedFormula: hCount > 1 ? `H${toSubscript(hCount)}` : hCount === 1 ? 'H' : '—',
      bondLineSummary: 'No carbon backbone present',
      sigmaBonds,
      piBonds,
      heavyAtomCount: 0,
      functionalGroups: [],
      groupBreakdown: [],
    };
  }

  // Track functional groups & group inventory
  const functionalSet = new Set<string>();
  const absorbedIds = new Set<number>();
  const nodeMap = new Map<number, CollapsedNode>();

  // Pass 1: Detect composite functional groups centered on C or N
  for (const id of heavyIds) {
    if (absorbedIds.has(id)) continue;
    const entry = adj.get(id)!;
    const el = entry.atom.element;
    const hCount = entry.hNeighbors.length;

    if (el === 'C') {
      const doubleO = entry.heavyNeighbors.find(
        (n) => n.order === 2 && adj.get(n.id)?.atom.element === 'O' && (adj.get(n.id)?.heavyNeighbors.length ?? 0) === 1,
      );
      const singleOH = entry.heavyNeighbors.find(
        (n) =>
          n.order === 1 &&
          adj.get(n.id)?.atom.element === 'O' &&
          (adj.get(n.id)?.heavyNeighbors.length ?? 0) === 1 &&
          (adj.get(n.id)?.hNeighbors.length ?? 0) === 1,
      );
      const tripleN = entry.heavyNeighbors.find(
        (n) => n.order === 3 && adj.get(n.id)?.atom.element === 'N' && (adj.get(n.id)?.heavyNeighbors.length ?? 0) === 1,
      );

      if (doubleO && singleOH) {
        absorbedIds.add(doubleO.id);
        absorbedIds.add(singleOH.id);
        functionalSet.add('Carboxylic Acid (–COOH)');
        nodeMap.set(id, {
          id,
          label: 'COOH',
          isCarbon: true,
          isTerminalGroup: true,
          priority: 100,
        });
        continue;
      }

      if (doubleO && hCount >= 1) {
        absorbedIds.add(doubleO.id);
        functionalSet.add('Aldehyde (–CHO)');
        nodeMap.set(id, {
          id,
          label: hCount === 2 ? 'HCHO' : 'CHO',
          isCarbon: true,
          isTerminalGroup: true,
          priority: 90,
        });
        continue;
      }

      if (doubleO) {
        absorbedIds.add(doubleO.id);
        functionalSet.add('Ketone / Carbonyl (–CO–)');
        nodeMap.set(id, {
          id,
          label: 'CO',
          isCarbon: true,
          isTerminalGroup: false,
          priority: 80,
        });
        continue;
      }

      if (tripleN) {
        absorbedIds.add(tripleN.id);
        functionalSet.add('Nitrile (–CN)');
        nodeMap.set(id, {
          id,
          label: 'CN',
          isCarbon: true,
          isTerminalGroup: true,
          priority: 85,
        });
        continue;
      }
    }

    if (el === 'N') {
      const terminalOs = entry.heavyNeighbors.filter(
        (n) => adj.get(n.id)?.atom.element === 'O' && (adj.get(n.id)?.heavyNeighbors.length ?? 0) === 1,
      );
      if (terminalOs.length === 2) {
        for (const o of terminalOs) absorbedIds.add(o.id);
        functionalSet.add('Nitro (–NO₂)');
        nodeMap.set(id, {
          id,
          label: 'NO₂',
          isCarbon: false,
          isTerminalGroup: true,
          priority: 70,
        });
        continue;
      }
    }
  }

  // Pass 2: Remaining non-absorbed heavy atoms
  for (const id of heavyIds) {
    if (absorbedIds.has(id) || nodeMap.has(id)) continue;
    const entry = adj.get(id)!;
    const el = entry.atom.element;
    const hCount = entry.hNeighbors.length;

    if (el === 'O' && hCount === 1) {
      functionalSet.add('Hydroxyl / Alcohol (–OH)');
    } else if (el === 'O' && hCount === 0 && entry.heavyNeighbors.length === 2) {
      functionalSet.add('Ether (–O–)');
    } else if (el === 'N') {
      functionalSet.add('Amine (–NH₂ / –NR₂)');
    } else if (el === 'F' || el === 'Cl' || el === 'Br' || el === 'I') {
      functionalSet.add(`Halide (–${el})`);
    }

    nodeMap.set(id, {
      id,
      label: formatSimpleAtomUnit(el, hCount),
      isCarbon: el === 'C',
      isTerminalGroup: entry.heavyNeighbors.filter((n) => !absorbedIds.has(n.id)).length <= 1,
      priority: el === 'C' ? 10 : 5,
    });
  }

  // Detect C=C, C≡C, C=C=C
  for (const b of bonds) {
    if (absorbedIds.has(b.fromId) || absorbedIds.has(b.toId)) continue;
    const a1 = adj.get(b.fromId)?.atom;
    const a2 = adj.get(b.toId)?.atom;
    if (!a1 || !a2) continue;
    if (a1.element === 'C' && a2.element === 'C') {
      if (b.order === 2) functionalSet.add('Alkene (C=C)');
      if (b.order === 3) functionalSet.add('Alkyne (C≡C)');
    }
  }

  // Check for allene (central C with two C=C double bonds)
  for (const id of heavyIds) {
    const entry = adj.get(id)!;
    if (entry.atom.element === 'C') {
      const doubleC = entry.heavyNeighbors.filter(
        (n) => n.order === 2 && adj.get(n.id)?.atom.element === 'C',
      );
      if (doubleC.length >= 2) {
        functionalSet.add('Cumulated Diene / Allene (C=C=C)');
      }
    }
  }

  // Build reduced adjacency (excluding absorbed atoms)
  const reducedAdj = new Map<number, Array<{ id: number; order: 1 | 2 | 3 }>>();
  for (const id of nodeMap.keys()) {
    const entry = adj.get(id)!;
    reducedAdj.set(
      id,
      entry.heavyNeighbors.filter((n) => !absorbedIds.has(n.id) && nodeMap.has(n.id)),
    );
  }

  // Detect simple pure rings (Benzene / Cyclohexane / Cycloalkanes)
  const activeIds = Array.from(nodeMap.keys());
  const allDegreeTwo =
    activeIds.length >= 3 && activeIds.every((id) => (reducedAdj.get(id)?.length ?? 0) === 2);
  const allCarbons = activeIds.every((id) => nodeMap.get(id)?.isCarbon);

  let condensedFormula = '';
  let bondLineSummary = '';

  if (activeIds.length === 1) {
    const single = nodeMap.get(activeIds[0])!;
    condensedFormula = single.label;
    bondLineSummary = `Single heavy center (${single.label})`;
  } else if (allDegreeTwo && allCarbons) {
    const n = activeIds.length;
    const totalRingH = activeIds.reduce((s, id) => s + (adj.get(id)?.hNeighbors.length ?? 0), 0);
    const hasDouble = activeIds.some((id) => reducedAdj.get(id)!.some((nb) => nb.order === 2));
    if (n === 6 && totalRingH === 6 && hasDouble) {
      functionalSet.add('Aromatic Benzene Ring');
      condensedFormula = 'C₆H₆ (Benzene ring)';
      bondLineSummary = '6-membered aromatic hexagon with 3 alternating C=C π bonds';
    } else if (!hasDouble && totalRingH === n * 2) {
      functionalSet.add(`${n}-Membered Cycloalkane Ring`);
      condensedFormula = `cyclo-(CH₂)${toSubscript(n)}`;
      bondLineSummary = `Closed ${n}-carbon polygon · all sp³ CH₂ vertices`;
    } else {
      functionalSet.add(`${n}-Membered Ring`);
      condensedFormula = `cyclo-C${toSubscript(n)}H${toSubscript(totalRingH)}`;
      bondLineSummary = `Closed ${n}-carbon cyclic skeleton`;
    }
  } else {
    // Check if there's a cyclic core (more edges than nodes - 1)
    let edgeCount = 0;
    for (const nbs of reducedAdj.values()) edgeCount += nbs.length;
    edgeCount = Math.floor(edgeCount / 2);
    const hasCycle = edgeCount >= activeIds.length;

    if (hasCycle) {
      functionalSet.add('Cyclic Skeleton');
    }

    // Find the best longest simple carbon-preferring chain (DFS from leaf/endpoint nodes)
    const carbonIds = activeIds.filter((id) => nodeMap.get(id)?.isCarbon);
    const candidateStarts = carbonIds.length >= 2 ? carbonIds : activeIds;
    let bestPath: number[] = [candidateStarts[0]];

    const scorePath = (path: number[]): number => {
      let s = path.length * 100;
      for (const id of path) {
        const node = nodeMap.get(id)!;
        if (node.isCarbon) s += 25;
        s += node.priority * 0.2;
      }
      // Bonus for multiple bonds along the main chain
      for (let i = 0; i < path.length - 1; i++) {
        const edge = reducedAdj.get(path[i])?.find((e) => e.id === path[i + 1]);
        if (edge && edge.order > 1) s += 35 * edge.order;
      }
      return s;
    };

    const dfsLongest = (curr: number, visited: Set<number>, path: number[]) => {
      if (scorePath(path) > scorePath(bestPath)) {
        bestPath = [...path];
      }
      const nbs = reducedAdj.get(curr) ?? [];
      for (const nb of nbs) {
        if (visited.has(nb.id)) continue;
        // Prefer staying on carbon chain if current path is carbon-based
        visited.add(nb.id);
        path.push(nb.id);
        dfsLongest(nb.id, visited, path);
        path.pop();
        visited.delete(nb.id);
      }
    };

    // Start DFS from low-degree vertices first for efficiency
    const startNodes = candidateStarts
      .slice()
      .sort((a, b) => (reducedAdj.get(a)?.length ?? 0) - (reducedAdj.get(b)?.length ?? 0))
      .slice(0, 14);

    for (const start of startNodes) {
      const visited = new Set<number>([start]);
      dfsLongest(start, visited, [start]);
    }

    // Orient chain nicely: if COOH/CHO is at index 0 and last node is CH3, reverse so CH3–...–COOH reads left-to-right
    if (bestPath.length >= 2) {
      const firstNode = nodeMap.get(bestPath[0])!;
      const lastNode = nodeMap.get(bestPath[bestPath.length - 1])!;
      if (firstNode.priority > lastNode.priority) {
        bestPath.reverse();
      }
    }

    const mainSet = new Set(bestPath);
    const renderedInBranch = new Set<number>();

    const formatSubtree = (rootId: number, parentId: number, depth = 0): string => {
      if (depth > 8) return '...';
      renderedInBranch.add(rootId);
      const node = nodeMap.get(rootId)!;
      const children = (reducedAdj.get(rootId) ?? []).filter(
        (nb) => nb.id !== parentId && !mainSet.has(nb.id) && !renderedInBranch.has(nb.id),
      );
      if (children.length === 0) return node.label;
      if (children.length === 1) {
        const ch = children[0];
        return `${node.label}${getBondSymbol(ch.order)}${formatSubtree(ch.id, rootId, depth + 1)}`;
      }
      const parts = children.map(
        (ch) => `(${ch.order > 1 ? getBondSymbol(ch.order) : ''}${formatSubtree(ch.id, rootId, depth + 1)})`,
      );
      return `${node.label}${parts.join('')}`;
    };

    const tokens: Array<{ text: string; bondAfter: string }> = [];

    for (let i = 0; i < bestPath.length; i++) {
      const id = bestPath[i];
      const node = nodeMap.get(id)!;

      // Special left-hand readability for starting COOH (e.g., tartaric acid HOOC–...–COOH)
      let baseLabel = node.label;
      if (i === 0 && baseLabel === 'COOH') {
        baseLabel = 'HOOC';
      }
      if (i === 0 && baseLabel === 'CH' && bestPath.length === 2) {
        // HC≡CH reads far better than CH≡CH
        const edge = reducedAdj.get(id)?.find((nb) => nb.id === bestPath[1]);
        if (edge?.order === 3) baseLabel = 'HC';
      }

      const sideBranches = (reducedAdj.get(id) ?? []).filter(
        (nb) => !mainSet.has(nb.id) && !renderedInBranch.has(nb.id),
      );

      // Group identical simple branches like two CH3 -> (CH3)2
      const branchStrings = sideBranches.map((nb) => {
        const sub = formatSubtree(nb.id, id);
        return nb.order > 1 ? `${getBondSymbol(nb.order)}${sub}` : sub;
      });
      const branchCounts = new Map<string, number>();
      for (const bs of branchStrings) {
        branchCounts.set(bs, (branchCounts.get(bs) ?? 0) + 1);
      }

      let branchSuffix = '';
      for (const [bs, count] of branchCounts.entries()) {
        branchSuffix += count > 1 ? `(${bs})${toSubscript(count)}` : `(${bs})`;
      }

      let bondAfter = '';
      if (i < bestPath.length - 1) {
        const edge = reducedAdj.get(id)?.find((nb) => nb.id === bestPath[i + 1]);
        bondAfter = getBondSymbol(edge?.order ?? 1);
      }

      tokens.push({ text: `${baseLabel}${branchSuffix}`, bondAfter });
    }

    // Collapse >= 3 consecutive identical single-bonded CH₂ units into (CH₂)ₙ
    const collapsedParts: string[] = [];
    let idx = 0;
    while (idx < tokens.length) {
      if (tokens[idx].text === 'CH₂' && tokens[idx].bondAfter === '–') {
        let run = 1;
        while (
          idx + run < tokens.length &&
          tokens[idx + run].text === 'CH₂' &&
          (idx + run === tokens.length - 1 || tokens[idx + run].bondAfter === '–')
        ) {
          run++;
        }
        if (run >= 3) {
          const after = tokens[idx + run - 1].bondAfter;
          collapsedParts.push(`(CH₂)${toSubscript(run)}${after}`);
          idx += run;
          continue;
        }
      }
      collapsedParts.push(`${tokens[idx].text}${tokens[idx].bondAfter}`);
      idx++;
    }

    condensedFormula = collapsedParts.join('');

    const carbonCount = heavyIds.filter((id) => adj.get(id)?.atom.element === 'C').length;
    const heteroCount = heavyAtomCount - carbonCount;
    bondLineSummary = `${carbonCount}-C skeletal backbone · ${heteroCount} heteroatom${heteroCount === 1 ? '' : 's'} · ${sigmaBonds} σ, ${piBonds} π`;
  }

  // Group Breakdown Inventory
  const breakdownMap = new Map<string, CondensedGroupItem>();
  const addGroup = (unit: string, hybridization: string, role: string) => {
    const key = `${unit}|${hybridization}`;
    const existing = breakdownMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      breakdownMap.set(key, { unit, count: 1, hybridization, role });
    }
  };

  for (const [id, node] of nodeMap.entries()) {
    const atom = adj.get(id)!.atom;
    const hyb = atom.hybridization === 'NONE' ? '—' : atom.hybridization.replace('SP', 'sp');
    if (node.label === 'COOH') {
      addGroup('–COOH', 'sp²', 'Carboxylic acid');
    } else if (node.label === 'CHO') {
      addGroup('–CHO', 'sp²', 'Aldehyde');
    } else if (node.label === 'CO') {
      addGroup('–CO–', 'sp²', 'Carbonyl ketone');
    } else if (node.label === 'CN') {
      addGroup('–C≡N', 'sp', 'Nitrile');
    } else if (node.label === 'NO₂') {
      addGroup('–NO₂', 'sp²', 'Nitro group');
    } else if (node.isCarbon) {
      const hCount = adj.get(id)!.hNeighbors.length;
      if (hCount === 4) addGroup('CH₄', 'sp³', 'Methane center');
      else if (hCount === 3) addGroup('–CH₃', 'sp³', 'Methyl terminal');
      else if (hCount === 2) addGroup('–CH₂–', hyb, atom.hybridization === 'SP2' ? 'Terminal alkene' : 'Methylene');
      else if (hCount === 1) addGroup('>CH–', hyb, atom.hybridization === 'SP3' ? 'Methine / Chiral' : 'Unsaturated CH');
      else addGroup('>C<', hyb, 'Quaternary / internal C');
    } else {
      addGroup(node.label, hyb, atom.element === 'O' ? 'Oxygen group' : atom.element === 'N' ? 'Nitrogen group' : 'Substituent');
    }
  }

  return {
    condensedFormula,
    bondLineSummary,
    sigmaBonds,
    piBonds,
    heavyAtomCount,
    functionalGroups: Array.from(functionalSet),
    groupBreakdown: Array.from(breakdownMap.values()).sort((a, b) => b.count - a.count),
  };
}

/**
 * Curated JEE Condensed Formula & 3D Bond-Line Reference Chart
 * Every row maps directly to a real 3D preset molecule in ALL_PRESET_MAP.
 */
export const CONDENSED_FORMULA_CHART: CondensedChartEntry[] = [
  {
    id: 'chart-methane',
    category: 'Alkanes & Rings',
    commonName: 'Methane',
    iupacName: 'Methane',
    molecularFormula: 'CH₄',
    condensedFormula: 'CH₄',
    bondLineCue: 'Single sp³ vertex (109.5° tetrahedral)',
    hybridization: 'sp³',
    jeeNote: 'All 4 C–H bonds identical; zero dipole moment (Td symmetry).',
    presetId: 'methane-core',
  },
  {
    id: 'chart-cyclohexane-chair',
    category: 'Alkanes & Rings',
    commonName: 'Cyclohexane (Chair)',
    iupacName: 'Cyclohexane',
    molecularFormula: 'C₆H₁₂',
    condensedFormula: 'cyclo-(CH₂)₆',
    bondLineCue: 'Puckered 3D chair hexagon · zero angle strain',
    hybridization: 'All sp³',
    jeeNote: 'Most stable conformer: 6 axial + 6 equatorial C–H bonds, all staggered.',
    presetId: 'cyclohexane-chair',
  },
  {
    id: 'chart-cyclohexane-boat',
    category: 'Alkanes & Rings',
    commonName: 'Cyclohexane (Boat)',
    iupacName: 'Cyclohexane (Boat Conformer)',
    molecularFormula: 'C₆H₁₂',
    condensedFormula: 'cyclo-(CH₂)₆ (Boat)',
    bondLineCue: 'Boat hexagon with C1–C4 flagpole H–H clash',
    hybridization: 'All sp³',
    jeeNote: '~30 kJ/mol higher energy than chair due to torsional & flagpole steric repulsion.',
    presetId: 'cyclohexane-boat',
  },
  {
    id: 'chart-trans-2-butene',
    category: 'Alkenes & Allenes',
    commonName: 'trans-2-Butene',
    iupacName: '(E)-But-2-ene',
    molecularFormula: 'C₄H₈',
    condensedFormula: 'CH₃–CH=CH–CH₃ (trans)',
    bondLineCue: 'Zigzag 4-C skeletal line with central C=C double bar',
    hybridization: 'sp³–sp²=sp²–sp³',
    jeeNote: 'More thermodynamically stable than cis (lower heat of hydrogenation), μ = 0 D.',
    presetId: 'trans-2-butene',
  },
  {
    id: 'chart-cis-2-butene',
    category: 'Alkenes & Allenes',
    commonName: 'cis-2-Butene',
    iupacName: '(Z)-But-2-ene',
    molecularFormula: 'C₄H₈',
    condensedFormula: 'CH₃–CH=CH–CH₃ (cis)',
    bondLineCue: 'U-shaped 4-C skeletal arc with both –CH₃ on same side',
    hybridization: 'sp³–sp²=sp²–sp³',
    jeeNote: 'Net dipole μ ≈ 0.33 D → higher boiling point than trans, lower melting point.',
    presetId: 'cis-2-butene',
  },
  {
    id: 'chart-but-1-ene',
    category: 'Alkenes & Allenes',
    commonName: '1-Butene',
    iupacName: 'But-1-ene',
    molecularFormula: 'C₄H₈',
    condensedFormula: 'CH₂=CH–CH₂–CH₃',
    bondLineCue: '4-C zigzag with terminal double line at C1=C2',
    hybridization: 'sp²=sp²–sp³–sp³',
    jeeNote: 'Position isomer of 2-butene; does NOT show E/Z geometrical isomerism (2 H on C1).',
    presetId: 'but-1-ene',
  },
  {
    id: 'chart-isobutylene',
    category: 'Alkenes & Allenes',
    commonName: 'Isobutylene',
    iupacName: '2-Methylprop-1-ene',
    molecularFormula: 'C₄H₈',
    condensedFormula: '(CH₃)₂C=CH₂',
    bondLineCue: 'Y-branched skeletal alkene · 6 α-hydrogens',
    hybridization: 'sp³ / sp²',
    jeeNote: 'Chain isomer of but-1-ene; 6 hyperconjugating α-H makes it very stable.',
    presetId: 'isobutylene',
  },
  {
    id: 'chart-dimethylallene',
    category: 'Alkenes & Allenes',
    commonName: '1,3-Dimethylallene',
    iupacName: 'Penta-2,3-diene',
    molecularFormula: 'C₅H₈',
    condensedFormula: 'CH₃–CH=C=CH–CH₃',
    bondLineCue: 'Linear C=C=C core with 90° twisted terminal methyls',
    hybridization: 'sp³–sp²=sp=sp²–sp³',
    jeeNote: 'JEE Adv favorite: NO chiral carbon, yet optically active (axial chirality)!',
    presetId: '1-3-dimethylallene',
  },
  {
    id: 'chart-ethyne',
    category: 'Alkynes & Aromatics',
    commonName: 'Acetylene',
    iupacName: 'Ethyne',
    molecularFormula: 'C₂H₂',
    condensedFormula: 'HC≡CH',
    bondLineCue: 'Linear triple skeletal rod (180° · 2 orthogonal π clouds)',
    hybridization: 'sp≡sp',
    jeeNote: '50% s-character makes terminal ≡C–H acidic (pKa ≈ 25; reacts with NaNH₂ & Tollens).',
    presetId: 'ethyne',
  },
  {
    id: 'chart-benzene',
    category: 'Alkynes & Aromatics',
    commonName: 'Benzene',
    iupacName: 'Benzene',
    molecularFormula: 'C₆H₆',
    condensedFormula: 'C₆H₆ (Aromatic ring)',
    bondLineCue: 'Planar hexagon with 3 conjugated double bars (6 π e⁻)',
    hybridization: 'All sp² (Planar)',
    jeeNote: 'Hückel 4n+2 (n=1) aromatic stability (~150 kJ/mol resonance energy); all C–C = 1.39 Å.',
    presetId: 'benzene',
  },
  {
    id: 'chart-lactic-r',
    category: 'Alcohols & Acids',
    commonName: 'D-(-)-Lactic Acid',
    iupacName: '(2R)-2-Hydroxypropanoic acid',
    molecularFormula: 'C₃H₆O₃',
    condensedFormula: 'CH₃–CH(OH)–COOH',
    bondLineCue: '3-C zigzag · wedge OH at C2 · =O & OH at C1',
    hybridization: 'sp³–sp³*–sp²',
    jeeNote: '1 chiral center (C2): CIP priority –OH (1) > –COOH (2) > –CH₃ (3) > –H (4).',
    presetId: 'lactic-acid-r',
  },
  {
    id: 'chart-hydracrylic',
    category: 'Alcohols & Acids',
    commonName: 'Hydracrylic Acid',
    iupacName: '3-Hydroxypropanoic acid',
    molecularFormula: 'C₃H₆O₃',
    condensedFormula: 'HO–CH₂–CH₂–COOH',
    bondLineCue: 'Linear 3-C zigzag with terminal OH & COOH',
    hybridization: 'sp³–sp³–sp²',
    jeeNote: 'Position isomer of lactic acid; completely achiral (no asymmetric carbon).',
    presetId: 'hydracrylic-acid',
  },
  {
    id: 'chart-meso-tartaric',
    category: 'Alcohols & Acids',
    commonName: 'meso-Tartaric Acid',
    iupacName: '(2R,3S)-2,3-Dihydroxybutanedioic acid',
    molecularFormula: 'C₄H₆O₆',
    condensedFormula: 'HOOC–CH(OH)–CH(OH)–COOH',
    bondLineCue: '4-C diacid with internal mirror plane σ between C2–C3',
    hybridization: 'sp²–sp³*–sp³*–sp²',
    jeeNote: 'Has 2 chiral centers (2R,3S) yet optically INACTIVE via internal plane of symmetry (σ)!',
    presetId: 'meso-tartaric-acid',
  },
  {
    id: 'chart-d-tartaric',
    category: 'Alcohols & Acids',
    commonName: 'D-(-)-Tartaric Acid',
    iupacName: '(2R,3R)-2,3-Dihydroxybutanedioic acid',
    molecularFormula: 'C₄H₆O₆',
    condensedFormula: 'HOOC–CH(OH)–CH(OH)–COOH (2R,3R)',
    bondLineCue: '4-C diacid · anti OH wedges (no mirror plane)',
    hybridization: 'sp²–sp³*–sp³*–sp²',
    jeeNote: 'Optically active diastereomer of meso-tartaric acid; total 3 stereoisomers (d, l, meso).',
    presetId: 'd-tartaric-acid',
  },
  {
    id: 'chart-acetone',
    category: 'Carbonyls & Tautomers',
    commonName: 'Acetone (Keto)',
    iupacName: 'Propan-2-one',
    molecularFormula: 'C₃H₆O',
    condensedFormula: 'CH₃–CO–CH₃',
    bondLineCue: 'V-shaped 3-C vertex with central =O spike',
    hybridization: 'sp³–sp²–sp³',
    jeeNote: 'Keto tautomer (>99.9% equilibrium); gives positive Iodoform test (I₂/NaOH).',
    presetId: 'acetone-keto',
  },
  {
    id: 'chart-enol',
    category: 'Carbonyls & Tautomers',
    commonName: 'Acetone Enol',
    iupacName: 'Prop-1-en-2-ol',
    molecularFormula: 'C₃H₆O',
    condensedFormula: 'CH₂=C(OH)–CH₃',
    bondLineCue: '3-C alkene with –OH directly on sp² C2',
    hybridization: 'sp²=sp²–sp³',
    jeeNote: 'Dynamic keto-enol tautomer of acetone (1,3-proton shift + π-bond migration).',
    presetId: 'acetone-enol',
  },
  {
    id: 'chart-propanal',
    category: 'Carbonyls & Tautomers',
    commonName: 'Propionaldehyde',
    iupacName: 'Propanal',
    molecularFormula: 'C₃H₆O',
    condensedFormula: 'CH₃–CH₂–CHO',
    bondLineCue: '3-C zigzag terminating in =O aldehyde group',
    hybridization: 'sp³–sp³–sp²',
    jeeNote: 'Functional isomer of acetone; reduces Tollens & Fehling reagents (ketones do not).',
    presetId: 'propanal',
  },
  {
    id: 'chart-2-chlorobutane',
    category: 'Haloalkanes & Stereo',
    commonName: '(R)-sec-Butyl Chloride',
    iupacName: '(2R)-2-Chlorobutane',
    molecularFormula: 'C₄H₉Cl',
    condensedFormula: 'CH₃–CH(Cl)–CH₂–CH₃',
    bondLineCue: '4-C zigzag with wedged Cl substituent at C2',
    hybridization: 'All sp³',
    jeeNote: 'Classic SN2 stereochemistry substrate: backside attack yields (S)-2-butanol (Walden inversion).',
    presetId: '2-chlorobutane-r',
  },
];
