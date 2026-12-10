import type {
  Atom3D,
  Bond3D,
  Molecule3D,
  PubChemRelatedIsomer,
} from '../types/chemistry';
import { ATOMIC_NUMBER_TO_SYMBOL } from '../chemistry/elements';
import { analyzeLocalStereochemistry, centerAtoms } from '../chemistry/engine';

const PUBCHEM_BASE = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug';

export const PUBCHEM_SUGGESTIONS = [
  'Aspirin',
  'Caffeine',
  'Glucose',
  'Ibuprofen',
  'Alanine',
  '2-Butene',
  'Maleic Acid',
  'Fumaric Acid',
  'Tartaric Acid',
  'Paracetamol',
];

function pickBestCommonName(synonyms: string[], fallbackTitle: string): string {
  const noisePattern =
    /^(CHEBI:|UNII-|DTXSID|NSC\s?\d|EINECS|EC\s?\d|MFCD|CID\s?\d|SCHEMBL|CHEMBL|ZINC\d|AKOS|HMS\d|NCGC|BRD-|MLS|SMR|Q\d+|\d{2,7}-\d{2}-\d$|InChI=)/i;

  for (const syn of synonyms.slice(0, 25)) {
    const clean = syn.trim();
    if (!clean || clean.length < 3 || clean.length > 42) continue;
    if (noisePattern.test(clean)) continue;
    if (/^[0-9\s\-.,]+$/.test(clean)) continue;
    if (/^[A-Z0-9\-]{8,}$/.test(clean)) continue;
    return clean;
  }
  return fallbackTitle;
}

function parsePubChemRecord(
  recordJson: any,
  is2D: boolean,
): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const compound = recordJson?.PC_Compounds?.[0];
  if (!compound) {
    throw new Error('PubChem returned an empty molecular record.');
  }

  const aids: number[] = compound.atoms?.aid ?? [];
  const elements: number[] = compound.atoms?.element ?? [];
  const conformer = compound.coords?.[0]?.conformers?.[0];
  const xs: number[] = conformer?.x ?? [];
  const ys: number[] = conformer?.y ?? [];
  const zs: number[] = conformer?.z ?? [];

  if (aids.length === 0 || xs.length === 0) {
    throw new Error('PubChem structure lacks coordinate data.');
  }

  const aidToIndex = new Map<number, number>();
  const rawAtoms: Atom3D[] = aids.map((aid, idx) => {
    aidToIndex.set(aid, idx);
    const el = ATOMIC_NUMBER_TO_SYMBOL[elements[idx]] ?? 'C';
    const zVal = is2D
      ? Number(((idx % 2 === 0 ? 1 : -1) * 0.08).toFixed(3))
      : Number((zs[idx] ?? 0).toFixed(4));
    return {
      id: idx,
      element: el,
      x: Number((xs[idx] ?? 0).toFixed(4)),
      y: Number((ys[idx] ?? 0).toFixed(4)),
      z: zVal,
      hybridization: el === 'H' ? 'NONE' : 'SP3',
    };
  });

  const aid1: number[] = compound.bonds?.aid1 ?? [];
  const aid2: number[] = compound.bonds?.aid2 ?? [];
  const orders: number[] = compound.bonds?.order ?? [];

  const bonds: Bond3D[] = [];
  for (let i = 0; i < aid1.length; i++) {
    const fromId = aidToIndex.get(aid1[i]);
    const toId = aidToIndex.get(aid2[i]);
    if (fromId === undefined || toId === undefined) continue;
    const rawOrder = orders[i] ?? 1;
    const order: 1 | 2 | 3 = rawOrder === 3 ? 3 : rawOrder === 2 ? 2 : 1;
    bonds.push({ fromId, toId, order, stereo: 'NONE' });
  }

  const centered = centerAtoms(rawAtoms);
  const { annotatedAtoms } = analyzeLocalStereochemistry(centered, bonds);
  return { atoms: annotatedAtoms, bonds };
}

async function fetchRelatedStereoisomers(cid: number): Promise<PubChemRelatedIsomer[]> {
  try {
    const idRes = await fetch(
      `${PUBCHEM_BASE}/compound/fastidentity/cid/${cid}/cids/JSON?identity_type=same_connectivity`,
    );
    if (!idRes.ok) return [];
    const idJson = await idRes.json();
    const allCids: number[] = idJson?.IdentifierList?.CID ?? [];
    const otherCids = allCids.filter((c) => c !== cid).slice(0, 5);
    if (otherCids.length === 0) return [];

    const propRes = await fetch(
      `${PUBCHEM_BASE}/compound/cid/${otherCids.join(',')}/property/IUPACName,Title,MolecularFormula,IsomericSMILES/JSON`,
    );
    if (!propRes.ok) return [];
    const propJson = await propRes.json();
    const rows = propJson?.PropertyTable?.Properties ?? [];
    return rows.map((row: any) => ({
      cid: Number(row.CID),
      iupacName: String(row.IUPACName || row.Title || `CID ${row.CID}`),
      title: String(row.Title || row.IUPACName || `CID ${row.CID}`),
      formula: String(row.MolecularFormula || ''),
      isomericSmiles: row.IsomericSMILES ? String(row.IsomericSMILES) : undefined,
    }));
  } catch {
    return [];
  }
}

async function buildMoleculeFromPubChemProps(props: any, fallbackQuery: string): Promise<Molecule3D> {
  const cid: number = props.CID;
  const iupacName: string = props.IUPACName || props.Title || fallbackQuery;
  const fallbackTitle: string = props.Title || fallbackQuery;

  // Fetch common name, related stereoisomers, and 3D coordinates in parallel
  const [commonName, relatedPubChemIsomers, coordsResult] = await Promise.all([
    (async () => {
      try {
        const synRes = await fetch(`${PUBCHEM_BASE}/compound/cid/${cid}/synonyms/JSON`);
        if (synRes.ok) {
          const synJson = await synRes.json();
          const syns: string[] = synJson?.InformationList?.Information?.[0]?.Synonym ?? [];
          return pickBestCommonName(syns, fallbackTitle);
        }
      } catch {
        // non-fatal
      }
      return fallbackTitle;
    })(),
    fetchRelatedStereoisomers(cid),
    (async () => {
      const res3d = await fetch(`${PUBCHEM_BASE}/compound/cid/${cid}/JSON?record_type=3d`);
      if (res3d.ok) {
        const json3d = await res3d.json();
        return { parsed: parsePubChemRecord(json3d, false), isFallback2D: false };
      }
      const res2d = await fetch(`${PUBCHEM_BASE}/compound/cid/${cid}/JSON`);
      if (!res2d.ok) {
        throw new Error(`Could not retrieve 3D or 2D coordinates for CID ${cid}.`);
      }
      const json2d = await res2d.json();
      return { parsed: parsePubChemRecord(json2d, true), isFallback2D: true };
    })(),
  ]);

  const { parsed, isFallback2D } = coordsResult;
  const { summary } = analyzeLocalStereochemistry(parsed.atoms, parsed.bonds);

  return {
    id: `pubchem_${cid}`,
    pubchemCid: cid,
    iupacName,
    commonName,
    formula: props.MolecularFormula || summary.formula,
    molecularWeight: Number(props.MolecularWeight) || summary.molecularWeight,
    canonicalSmiles: props.CanonicalSMILES || props.ConnectivitySMILES || undefined,
    isomericSmiles: props.IsomericSMILES || props.SMILES || undefined,
    xlogp: typeof props.XLogP === 'number' ? props.XLogP : null,
    tpsa: typeof props.TPSA === 'number' ? props.TPSA : null,
    hBondDonorCount: typeof props.HBondDonorCount === 'number' ? props.HBondDonorCount : null,
    hBondAcceptorCount:
      typeof props.HBondAcceptorCount === 'number' ? props.HBondAcceptorCount : null,
    relatedPubChemIsomers,
    atoms: parsed.atoms,
    bonds: parsed.bonds,
    opticalActivityHint: summary.opticalActivity,
    geometricHint: summary.geometricConfig !== 'None' ? summary.geometricConfig : undefined,
    source: 'PUBCHEM',
    description: `Loaded live from PubChem (CID ${cid}${isFallback2D ? ', 2D depth-projected fallback' : ', 3D conformer'}).`,
  };
}

const PROPERTY_FIELDS =
  'IUPACName,MolecularFormula,MolecularWeight,Title,CanonicalSMILES,IsomericSMILES,XLogP,TPSA,HBondDonorCount,HBondAcceptorCount';

export async function fetchPubChemCompound(query: string): Promise<Molecule3D> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error('Enter a compound name (e.g., Aspirin, Ibuprofen, 2-Butene).');
  }
  const encoded = encodeURIComponent(trimmed);

  const propRes = await fetch(
    `${PUBCHEM_BASE}/compound/name/${encoded}/property/${PROPERTY_FIELDS}/JSON`,
  );
  if (!propRes.ok) {
    if (propRes.status === 404) {
      throw new Error(`No compound named "${trimmed}" was found in PubChem.`);
    }
    throw new Error(`PubChem lookup failed (${propRes.status}).`);
  }
  const propData = await propRes.json();
  const props = propData?.PropertyTable?.Properties?.[0];
  if (!props?.CID) {
    throw new Error(`Could not resolve PubChem CID for "${trimmed}".`);
  }

  return buildMoleculeFromPubChemProps(props, trimmed);
}

export async function fetchPubChemByCid(cid: number): Promise<Molecule3D> {
  const propRes = await fetch(
    `${PUBCHEM_BASE}/compound/cid/${cid}/property/${PROPERTY_FIELDS}/JSON`,
  );
  if (!propRes.ok) {
    throw new Error(`PubChem CID ${cid} lookup failed (${propRes.status}).`);
  }
  const propData = await propRes.json();
  const props = propData?.PropertyTable?.Properties?.[0];
  if (!props?.CID) {
    throw new Error(`Could not resolve PubChem CID ${cid}.`);
  }
  return buildMoleculeFromPubChemProps(props, `CID ${cid}`);
}
