import React, { useMemo, useState } from 'react';
import { AlertTriangle, Atom, Calculator, Compass, Sparkles } from 'lucide-react';
import {
  CFT_METAL_IONS,
  computeCftSplitting,
  computeEan,
  computeSlaterZeff,
  EAN_PRESETS,
  predictVseprGeometry,
  SPECTROCHEMICAL_LIGANDS,
  VSEPR_PRESETS,
  type CftGeometry,
  type CftResult,
  type OrbitalBoxState,
} from '../chemistry/inorganicEngine';

const SpinBoxSvg: React.FC<{
  x: number;
  y: number;
  box: OrbitalBoxState;
}> = ({ x, y, box }) => {
  const w = 44;
  const h = 30;
  const unpaired = box.electrons === 1;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={7}
        fill={
          box.electrons === 0
            ? 'rgba(148,163,184,0.08)'
            : unpaired
              ? 'rgba(251,191,36,0.16)'
              : 'rgba(56,189,248,0.16)'
        }
        stroke={
          box.electrons === 0
            ? 'rgba(148,163,184,0.45)'
            : unpaired
              ? '#FBBF24'
              : '#38BDF8'
        }
        strokeWidth={1.6}
      />
      {box.electrons >= 1 && (
        <text
          x={box.electrons === 2 ? x + 15 : x + 22}
          y={y + 20}
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill={unpaired ? '#FBBF24' : '#38BDF8'}
        >
          ↑
        </text>
      )}
      {box.electrons === 2 && (
        <text
          x={x + 29}
          y={y + 20}
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill="#A78BFA"
        >
          ↓
        </text>
      )}
      <text
        x={x + w / 2}
        y={y + h + 13}
        textAnchor="middle"
        fontSize="9.5"
        className="fill-[var(--text-secondary)] font-mono-tabular"
      >
        {box.name}
      </text>
    </g>
  );
};

const CftSplittingDiagramSvg: React.FC<{ result: CftResult }> = ({ result }) => {
  const isOh = result.geometry === 'octahedral';
  const isTd = result.geometry === 'tetrahedral';

  const upperBoxes = result.orbitalBoxes.filter((b) => b.levelGroup === 'upper');
  const lowerBoxes = result.orbitalBoxes.filter((b) => b.levelGroup === 'lower');
  const mid2Boxes = result.orbitalBoxes.filter((b) => b.levelGroup === 'mid2');
  const mid1Boxes = result.orbitalBoxes.filter((b) => b.levelGroup === 'mid1');

  const baryY = 140;

  return (
    <svg
      viewBox="0 0 540 268"
      className="w-full h-64 overflow-visible"
      role="img"
      aria-label={`Crystal Field Theory splitting diagram for ${result.metalLabel} with ${result.ligandFormula}`}
    >
      {/* Energy Axis */}
      <line
        x1={26}
        y1={240}
        x2={26}
        y2={20}
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <polygon points="26,14 21,24 31,24" fill="currentColor" fillOpacity="0.45" />
      <text
        x={16}
        y={135}
        transform="rotate(-90 16 135)"
        textAnchor="middle"
        fontSize="10"
        className="fill-[var(--text-muted)] font-mono-tabular"
      >
        ENERGY
      </text>

      {/* Barycenter Dashed Line */}
      <line
        x1={42}
        y1={baryY}
        x2={516}
        y2={baryY}
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeDasharray="5 5"
      />
      <text
        x={48}
        y={baryY - 7}
        fontSize="9.5"
        className="fill-[var(--text-muted)] font-mono-tabular"
      >
        Barycenter (0.0 {result.cfseUnit})
      </text>

      {/* Left: Free Ion 5 Degenerate d-orbitals */}
      <g>
        <text
          x={110}
          y={baryY + 34}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="600"
          className="fill-[var(--text-secondary)] font-display"
        >
          Free {result.metalLabel}
        </text>
        {[0, 1, 2, 3, 4].map((i) => (
          <line
            key={i}
            x1={48 + i * 26}
            y1={baryY + 12}
            x2={68 + i * 26}
            y2={baryY + 12}
            stroke="#94A3B8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        ))}
      </g>

      {/* Connector fan lines */}
      <line
        x1={178}
        y1={baryY + 12}
        x2={236}
        y2={isOh || isTd ? 62 : 38}
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeDasharray="3 3"
      />
      <line
        x1={178}
        y1={baryY + 12}
        x2={236}
        y2={isOh || isTd ? 204 : 214}
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeDasharray="3 3"
      />

      {/* Right: Split Orbital Sets */}
      {(isOh || isTd) && (
        <>
          {/* Upper Set */}
          <text
            x={244}
            y={32}
            fontSize="11"
            fontWeight="700"
            className="fill-[#A78BFA] font-mono-tabular"
          >
            {isOh ? 'e_g (+0.6 Δ₀)' : 't₂ (+0.4 Δₜ)'}
          </text>
          {upperBoxes.map((box, idx) => (
            <SpinBoxSvg
              key={box.name}
              x={244 + idx * 56}
              y={42}
              box={box}
            />
          ))}

          {/* Lower Set */}
          <text
            x={244}
            y={180}
            fontSize="11"
            fontWeight="700"
            className="fill-[#38BDF8] font-mono-tabular"
          >
            {isOh ? 't₂g (−0.4 Δ₀)' : 'e (−0.6 Δₜ)'}
          </text>
          {lowerBoxes.map((box, idx) => (
            <SpinBoxSvg
              key={box.name}
              x={244 + idx * 56}
              y={190}
              box={box}
            />
          ))}

          {/* Splitting Bracket Δo / Δt */}
          <line
            x1={448}
            y1={56}
            x2={448}
            y2={205}
            stroke="#7C5CFF"
            strokeWidth="2"
          />
          <polygon points="448,50 443,60 453,60" fill="#7C5CFF" />
          <polygon points="448,211 443,201 453,201" fill="#7C5CFF" />
          <text
            x={462}
            y={132}
            fontSize="13"
            fontWeight="700"
            className="fill-[#7C5CFF] dark:fill-[#A78BFA] font-mono-tabular"
          >
            {result.cfseUnit}
          </text>
          <text
            x={462}
            y={148}
            fontSize="9.5"
            className="fill-[var(--text-muted)] font-mono-tabular"
          >
            {result.spinState === 'Low Spin'
              ? 'Δ > P'
              : result.spinState === 'High Spin'
                ? 'Δ < P'
                : 'Fixed'}
          </text>
        </>
      )}

      {result.geometry === 'square_planar' && (
        <>
          {/* Level 4: d_x2-y2 */}
          {upperBoxes.map((box) => (
            <g key={box.name}>
              <SpinBoxSvg x={265} y={18} box={box} />
              <text x={320} y={37} fontSize="10" className="fill-rose-500 dark:fill-[#FB7185] font-mono-tabular">
                +1.23 Δ₀ (highest — empty in d⁸ dsp²)
              </text>
            </g>
          ))}
          {/* Level 3: d_xy */}
          {mid2Boxes.map((box) => (
            <g key={box.name}>
              <SpinBoxSvg x={265} y={82} box={box} />
              <text x={320} y={101} fontSize="10" className="fill-[#A78BFA] font-mono-tabular">
                +0.23 Δ₀
              </text>
            </g>
          ))}
          {/* Level 2: d_z2 */}
          {mid1Boxes.map((box) => (
            <g key={box.name}>
              <SpinBoxSvg x={265} y={146} box={box} />
              <text x={320} y={165} fontSize="10" className="fill-[#38BDF8] font-mono-tabular">
                −0.43 Δ₀
              </text>
            </g>
          ))}
          {/* Level 1: d_xz, d_yz */}
          {lowerBoxes.map((box, idx) => (
            <SpinBoxSvg key={box.name} x={244 + idx * 56} y={206} box={box} />
          ))}
          <text x={364} y={225} fontSize="10" className="fill-emerald-500 dark:fill-[#34D399] font-mono-tabular">
            −0.51 Δ₀ (lowest)
          </text>
        </>
      )}
    </svg>
  );
};

export const InorganicCalculators: React.FC = () => {
  // 1. CFT Simulator State
  const [cftGeometry, setCftGeometry] = useState<CftGeometry>('octahedral');
  const [metalIonId, setMetalIonId] = useState<string>('Fe2+');
  const [ligandId, setLigandId] = useState<string>('CN-');

  const cftResult = useMemo(
    () => computeCftSplitting({ metalIonId, ligandId, geometry: cftGeometry }),
    [metalIonId, ligandId, cftGeometry],
  );

  // 2. VSEPR Predictor State
  const [vseprLabel, setVseprLabel] = useState<string>('XeF₄');
  const [centralSymbol, setCentralSymbol] = useState<string>('Xe');
  const [valenceV, setValenceV] = useState<number>(8);
  const [monoM, setMonoM] = useState<number>(4);
  const [divalentD, setDivalentD] = useState<number>(0);
  const [chargeQ, setChargeQ] = useState<number>(0);

  const vseprResult = useMemo(
    () =>
      predictVseprGeometry({
        formulaLabel: vseprLabel,
        centralSymbol,
        valenceElectrons: valenceV,
        monovalentLigands: monoM,
        divalentLigands: divalentD,
        charge: chargeQ,
      }),
    [vseprLabel, centralSymbol, valenceV, monoM, divalentD, chargeQ],
  );

  // 3. Slater Z_eff State
  const [slaterZ, setSlaterZ] = useState<number>(30); // Zn (4.35)
  const [slaterTarget, setSlaterTarget] = useState<'valence' | '3d'>('valence');
  const slaterResult = useMemo(
    () => computeSlaterZeff(slaterZ, slaterTarget),
    [slaterZ, slaterTarget],
  );

  // 4. EAN State
  const [eanFormula, setEanFormula] = useState<string>('[Fe(CN)₆]⁴⁻');
  const [eanZ, setEanZ] = useState<number>(26);
  const [eanOS, setEanOS] = useState<number>(2);
  const [eanCN, setEanCN] = useState<number>(6);
  const [eanMM, setEanMM] = useState<number>(0);
  const eanResult = useMemo(
    () =>
      computeEan({
        atomicNumber: eanZ,
        oxidationState: eanOS,
        coordinationNumber: eanCN,
        metalMetalBonds: eanMM,
      }),
    [eanZ, eanOS, eanCN, eanMM],
  );

  return (
    <div className="space-y-5">
      {/* 1. HERO SIMULATOR: Crystal Field Theory (CFT), CFSE & Magnetism */}
      <section className="ios-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Atom className="w-4 h-4 text-[#7C5CFF] dark:text-[#38BDF8]" />
              <span>Crystal Field Splitting (CFT), CFSE & Spin-Only Magnetism Lab</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Pick metal ion, geometry, and ligand along the Spectrochemical Series — includes JEE Co³⁺/H₂O & Mn²⁺/NH₃ exceptions.
            </p>
          </div>

          {/* Geometry Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] self-start">
            {(
              [
                { id: 'octahedral', label: 'Octahedral (Oh)' },
                { id: 'tetrahedral', label: 'Tetrahedral (Td)' },
                { id: 'square_planar', label: 'Square Planar' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setCftGeometry(g.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  cftGeometry === g.id
                    ? 'bg-[#7C5CFF] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {/* Metal Ion Picker */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            1. Central 3d Metal Ion
          </p>
          <div className="flex flex-wrap gap-1.5">
            {CFT_METAL_IONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetalIonId(m.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-mono-tabular font-semibold transition-colors border ${
                  metalIonId === m.id
                    ? 'bg-[#38BDF8] text-[#070B14] border-[#38BDF8]'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Spectrochemical Series Ligand Picker */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              2. Spectrochemical Series Ligand (Weak → Strong Field)
            </span>
            <span className="font-mono-tabular text-[var(--text-secondary)]">
              π-donors · weak → σ-donors → π-acceptors · strong
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SPECTROCHEMICAL_LIGANDS.map((lig) => {
              const active = ligandId === lig.id;
              return (
                <button
                  key={lig.id}
                  type="button"
                  onClick={() => setLigandId(lig.id)}
                  title={`${lig.name} (${lig.donorType})`}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-mono-tabular font-semibold transition-colors border ${
                    active
                      ? lig.defaultField === 'strong'
                        ? 'bg-[#7C5CFF] text-white border-[#7C5CFF]'
                        : 'bg-amber-500 text-[#070B14] border-amber-500'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lig.formula}
                </button>
              );
            })}
          </div>
        </div>

        {/* Splitting Diagram + Readout Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3 flex items-center">
            <CftSplittingDiagramSvg result={cftResult} />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Spin State
                </p>
                <p className="font-display text-sm font-bold text-[#6D4AFF] dark:text-[#A78BFA] mt-0.5">
                  {cftResult.spinState}
                </p>
                <p className="font-mono-tabular text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {cftResult.electronNotation}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  CFSE
                </p>
                <p className="font-mono-tabular text-sm font-bold text-sky-600 dark:text-[#38BDF8] mt-0.5">
                  {cftResult.cfseFormatted}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {cftResult.hybridization} ({cftResult.orbitalType})
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Spin-Only μ = √n(n+2)
                </p>
                <p className="font-mono-tabular text-base font-bold text-amber-600 dark:text-[#FBBF24] mt-0.5">
                  {cftResult.magneticMomentBm.toFixed(2)} BM
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  n = {cftResult.unpairedElectrons} · {cftResult.magneticBehavior}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3">
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Jahn-Teller Effect
                </p>
                <p
                  className={`font-display text-sm font-bold mt-0.5 ${
                    cftResult.jahnTeller === 'Strong'
                      ? 'text-rose-500 dark:text-[#FB7185]'
                      : cftResult.jahnTeller === 'Weak'
                        ? 'text-amber-600 dark:text-[#FBBF24]'
                        : 'text-emerald-600 dark:text-[#34D399]'
                  }`}
                >
                  {cftResult.jahnTeller}
                </p>
                <p className="text-[10.5px] text-[var(--text-secondary)] leading-snug mt-0.5">
                  {cftResult.jahnTellerReason}
                </p>
              </div>
            </div>

            {cftResult.exceptionNote && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 p-3 text-xs text-[var(--text-primary)] leading-relaxed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 dark:text-[#FB7185] shrink-0 mt-0.5" />
                <span>{cftResult.exceptionNote}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. VSEPR Hybridization & Molecular Shape Predictor */}
      <section className="ios-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Compass className="w-4 h-4 text-sky-500 dark:text-[#38BDF8]" />
              <span>VSEPR Hybridization & Molecular Geometry Predictor</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Instant Steric Number SN = ½(V + M − q), Bent’s Rule lone-pair placement & polarity check.
            </p>
          </div>
        </div>

        {/* 1-Tap JEE Presets */}
        <div className="flex flex-wrap gap-1.5">
          {VSEPR_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setVseprLabel(p.formulaLabel);
                setCentralSymbol(p.centralSymbol);
                setValenceV(p.valenceElectrons);
                setMonoM(p.monovalentLigands);
                setDivalentD(p.divalentLigands);
                setChargeQ(p.charge);
              }}
              className={`px-2.5 py-1 rounded-xl text-xs font-mono-tabular font-semibold border transition-colors ${
                vseprLabel === p.formulaLabel
                  ? 'bg-[#7C5CFF] text-white border-[#7C5CFF]'
                  : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
              }`}
            >
              {p.formulaLabel}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Custom Controls */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <label className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3 space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] block">
                Valence e⁻ (V): <strong className="font-mono-tabular text-[var(--text-primary)]">{valenceV}</strong>
              </span>
              <input
                type="range"
                min={2}
                max={8}
                value={valenceV}
                onChange={(e) => {
                  setValenceV(Number(e.target.value));
                  setVseprLabel('Custom');
                }}
                className="w-full accent-[#7C5CFF]"
              />
            </label>
            <label className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3 space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] block">
                Monovalent (M): <strong className="font-mono-tabular text-[var(--text-primary)]">{monoM}</strong>
              </span>
              <input
                type="range"
                min={0}
                max={7}
                value={monoM}
                onChange={(e) => {
                  setMonoM(Number(e.target.value));
                  setVseprLabel('Custom');
                }}
                className="w-full accent-[#38BDF8]"
              />
            </label>
            <label className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3 space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] block">
                Divalent O/S (D): <strong className="font-mono-tabular text-[var(--text-primary)]">{divalentD}</strong>
              </span>
              <input
                type="range"
                min={0}
                max={4}
                value={divalentD}
                onChange={(e) => {
                  setDivalentD(Number(e.target.value));
                  setVseprLabel('Custom');
                }}
                className="w-full accent-emerald-500"
              />
            </label>
            <label className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3 space-y-1">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] block">
                Net Charge (q): <strong className="font-mono-tabular text-[var(--text-primary)]">{chargeQ > 0 ? `+${chargeQ}` : chargeQ}</strong>
              </span>
              <input
                type="range"
                min={-3}
                max={3}
                value={chargeQ}
                onChange={(e) => {
                  setChargeQ(Number(e.target.value));
                  setVseprLabel('Custom');
                }}
                className="w-full accent-amber-500"
              />
            </label>
          </div>

          {/* VSEPR Output */}
          <div className="lg:col-span-7 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                  {vseprResult.formulaSteps}
                </p>
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)] mt-1">
                  {vseprLabel !== 'Custom' ? `${vseprLabel} → ` : ''}
                  {vseprResult.molecularShape}
                </h3>
              </div>
              <div className="font-mono-tabular text-sm font-bold text-[#6D4AFF] dark:text-[#38BDF8]">
                {vseprResult.hybridization} · SN {vseprResult.stericNumber}
              </div>
            </div>

            {vseprResult.valid ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5">
                  <p className="text-[10px] text-[var(--text-muted)]">Electron Geometry</p>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {vseprResult.electronGeometry}
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5">
                  <p className="text-[10px] text-[var(--text-muted)]">Bond Pairs / Lone Pairs</p>
                  <p className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {vseprResult.bondPairs} BP · {vseprResult.lonePairs} LP
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5">
                  <p className="text-[10px] text-[var(--text-muted)]">Bond Angle</p>
                  <p className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {vseprResult.bondAngle}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-rose-500 dark:text-[#FB7185] font-medium">
                {vseprResult.error}
              </p>
            )}

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong className="text-[var(--text-primary)]">Lone-Pair & Polarity Rule:</strong>{' '}
              {vseprResult.lonePairPlacement}. {vseprResult.polarityHint}.
            </p>
          </div>
        </div>
      </section>

      {/* 3 & 4. Slater's Rules Z_eff & EAN Calculator Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Slater Z_eff Solver */}
        <section className="ios-card p-4 sm:p-5 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Calculator className="w-4 h-4 text-emerald-500 dark:text-[#34D399]" />
                <span>Slater’s Rules Z_eff Calculator (Z = 1–36)</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Exact shielding constant σ and effective nuclear charge Z_eff = Z − σ.
              </p>
            </div>
            {slaterZ >= 21 && (
              <div className="flex items-center gap-1 p-0.5 rounded-full bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[11px]">
                <button
                  type="button"
                  onClick={() => setSlaterTarget('valence')}
                  className={`px-2.5 py-1 rounded-full font-semibold ${
                    slaterTarget === 'valence'
                      ? 'bg-[#7C5CFF] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  4s/4p e⁻
                </button>
                <button
                  type="button"
                  onClick={() => setSlaterTarget('3d')}
                  className={`px-2.5 py-1 rounded-full font-semibold ${
                    slaterTarget === '3d'
                      ? 'bg-[#7C5CFF] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  3d e⁻
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { z: 6, label: 'C (6)' },
              { z: 7, label: 'N (7)' },
              { z: 8, label: 'O (8)' },
              { z: 24, label: 'Cr (24)' },
              { z: 29, label: 'Cu (29)' },
              { z: 30, label: 'Zn (30)' },
              { z: 31, label: 'Ga (31)' },
            ].map((item) => (
              <button
                key={item.z}
                type="button"
                onClick={() => setSlaterZ(item.z)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tabular font-semibold border ${
                  slaterZ === item.z
                    ? 'bg-emerald-500 text-[#070B14] border-emerald-500'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <label className="block space-y-1">
            <span className="text-xs text-[var(--text-secondary)] flex justify-between">
              <span>
                Element: <strong className="text-[var(--text-primary)]">{slaterResult.symbol} (Z = {slaterResult.atomicNumber})</strong> · target {slaterResult.targetOrbital}
              </span>
              <span className="font-mono-tabular font-bold text-emerald-600 dark:text-[#34D399]">
                Z_eff = {slaterResult.zEff.toFixed(2)}
              </span>
            </span>
            <input
              type="range"
              min={1}
              max={36}
              value={slaterZ}
              onChange={(e) => setSlaterZ(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </label>

          <p className="font-mono-tabular text-[11px] text-[var(--text-secondary)] bg-[var(--bg-surface-muted)] rounded-xl px-3 py-2 border border-[var(--border-hairline)]">
            Slater Groups: {slaterResult.slaterGroups}
          </p>

          <div className="space-y-1.5 text-xs">
            {slaterResult.breakdown.map((row) => (
              <div
                key={row.groupLabel}
                className="flex items-center justify-between py-1 border-b border-[var(--border-hairline)]/60 font-mono-tabular"
              >
                <span className="font-sans text-[var(--text-secondary)]">
                  {row.groupLabel}
                </span>
                <span className="text-[var(--text-primary)]">
                  {row.electronCount} × {row.shieldingFactor.toFixed(2)} ={' '}
                  <strong>{row.contribution.toFixed(2)}</strong>
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-1 font-mono-tabular font-bold text-[var(--text-primary)]">
              <span>Total σ = {slaterResult.sigma.toFixed(2)}</span>
              <span className="text-emerald-600 dark:text-[#34D399]">
                Z_eff = {slaterResult.atomicNumber} − {slaterResult.sigma.toFixed(2)} = {slaterResult.zEff.toFixed(2)}
              </span>
            </div>
          </div>
        </section>

        {/* Sidgwick EAN Calculator */}
        <section className="ios-card p-4 sm:p-5 space-y-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500 dark:text-[#FBBF24]" />
              <span>Sidgwick Effective Atomic Number (EAN)</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              EAN = Z − OS + 2(CN) + M–M bonds · Checks stability against Kr (36), Xe (54), Rn (86).
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {EAN_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setEanFormula(p.formula);
                  setEanZ(p.atomicNumber);
                  setEanOS(p.oxidationState);
                  setEanCN(p.coordinationNumber);
                  setEanMM(p.metalMetalBonds ?? 0);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tabular font-semibold border ${
                  eanFormula === p.formula
                    ? 'bg-amber-500 text-[#070B14] border-amber-500'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                }`}
              >
                {p.formula}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <label className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-2.5">
              <span className="text-[10px] text-[var(--text-muted)] block">Metal Z</span>
              <input
                type="number"
                min={21}
                max={80}
                value={eanZ}
                onChange={(e) => {
                  setEanZ(Number(e.target.value) || 26);
                  setEanFormula('Custom');
                }}
                className="w-full bg-transparent font-mono-tabular text-sm font-bold text-[var(--text-primary)] focus:outline-none mt-0.5"
              />
            </label>
            <label className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-2.5">
              <span className="text-[10px] text-[var(--text-muted)] block">Ox. State</span>
              <input
                type="number"
                min={-2}
                max={8}
                value={eanOS}
                onChange={(e) => {
                  setEanOS(Number(e.target.value) || 0);
                  setEanFormula('Custom');
                }}
                className="w-full bg-transparent font-mono-tabular text-sm font-bold text-[var(--text-primary)] focus:outline-none mt-0.5"
              />
            </label>
            <label className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-2.5">
              <span className="text-[10px] text-[var(--text-muted)] block">Coord. No.</span>
              <input
                type="number"
                min={1}
                max={9}
                value={eanCN}
                onChange={(e) => {
                  setEanCN(Number(e.target.value) || 4);
                  setEanFormula('Custom');
                }}
                className="w-full bg-transparent font-mono-tabular text-sm font-bold text-[var(--text-primary)] focus:outline-none mt-0.5"
              />
            </label>
            <label className="rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-2.5">
              <span className="text-[10px] text-[var(--text-muted)] block">M–M Bonds</span>
              <input
                type="number"
                min={0}
                max={4}
                value={eanMM}
                onChange={(e) => {
                  setEanMM(Number(e.target.value) || 0);
                  setEanFormula('Custom');
                }}
                className="w-full bg-transparent font-mono-tabular text-sm font-bold text-[var(--text-primary)] focus:outline-none mt-0.5"
              />
            </label>
          </div>

          <div className="rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                {eanResult.formulaText}
              </span>
              <span
                className={`font-mono-tabular text-sm font-bold ${
                  eanResult.obeysSidgwick
                    ? 'text-emerald-600 dark:text-[#34D399]'
                    : 'text-amber-600 dark:text-[#FBBF24]'
                }`}
              >
                {eanResult.obeysSidgwick
                  ? `Matches ${eanResult.nearestNobleGas}`
                  : `≠ ${eanResult.nearestNobleGas}`}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {eanResult.obeysSidgwick
                ? `${eanFormula} obeys the 18-electron / Sidgwick noble-gas rule (especially strictly followed by metal carbonyls like Ni(CO)₄, Fe(CO)₅, Cr(CO)₆, Mn₂(CO)₁₀).`
                : `${eanFormula} has EAN = ${eanResult.ean}. Many classic Werner complexes (like [Fe(CN)₆]³⁻ with EAN 35 or [Ag(NH₃)₂]⁺ with EAN 50) are stable without matching a noble gas!`}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
