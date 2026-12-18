import { getAdminWhatsAppNumber, type PagesEnv } from './db';

export interface WalletPassRecord {
  id: string;
  vendor_id: string;
  pass_code: string;
  holder_phone: string;
  reorder_count: number;
  data_source: string;
  created_at: string;
  vendor_name: string;
  vendor_arabic_name: string;
  location: string;
  jar_sku: string;
  whatsapp_number: string;
  discount_text: string;
}

export interface SigningStatus {
  signed: boolean;
  passTypeIdentifier: string;
  teamIdentifier: string;
  missingEnvVars: string[];
}

export const DEFAULT_DISCOUNT_TEXT = '10% Off Post-Festival Reorder';
export const PUBLIC_PASS_BASE_URL = 'https://min-al-dhafra.pages.dev/pass';

const REQUIRED_APPLE_ENV_VARS = [
  'APPLE_PASS_CERT_PEM',
  'APPLE_PASS_KEY_PEM',
  'APPLE_WWDR_CERT_PEM',
  'APPLE_PASS_TYPE_ID',
  'APPLE_TEAM_ID',
] as const;

export function getSigningStatus(env?: PagesEnv | null): SigningStatus {
  const missingEnvVars: string[] = [];
  for (const key of REQUIRED_APPLE_ENV_VARS) {
    if (!env?.[key]?.trim()) {
      missingEnvVars.push(key);
    }
  }
  return {
    signed: missingEnvVars.length === 0,
    passTypeIdentifier:
      env?.APPLE_PASS_TYPE_ID?.trim() || 'pass.ae.minaldhafra.coupon',
    teamIdentifier: env?.APPLE_TEAM_ID?.trim() || 'MINALDHAFRA',
    missingEnvVars,
  };
}

export function buildPassUrl(passCodeOrId: string): string {
  return `${PUBLIC_PASS_BASE_URL}?id=${encodeURIComponent(passCodeOrId)}`;
}

export function buildApplePassJson(
  pass: WalletPassRecord,
  env?: PagesEnv | null
): Record<string, unknown> {
  const signing = getSigningStatus(env);
  const serialNumber = pass.pass_code || pass.id;
  const passUrl = buildPassUrl(serialNumber);
  const discountText = pass.discount_text || DEFAULT_DISCOUNT_TEXT;
  const barcode = {
    format: 'PKBarcodeFormatQR',
    message: passUrl,
    messageEncoding: 'iso-8859-1',
    altText: serialNumber,
  };

  return {
    formatVersion: 1,
    passTypeIdentifier: signing.passTypeIdentifier,
    serialNumber,
    teamIdentifier: signing.teamIdentifier,
    organizationName: 'Min Al Dhafra',
    description: `Min Al Dhafra — ${pass.vendor_name} Post-Festival Reorder Coupon`,
    logoText: 'Min Al Dhafra',
    backgroundColor: 'rgb(28, 25, 23)',
    foregroundColor: 'rgb(250, 248, 245)',
    labelColor: 'rgb(200, 138, 46)',
    coupon: {
      headerFields: [
        {
          key: 'offer',
          label: 'COUPON',
          value: '10% OFF',
        },
      ],
      primaryFields: [
        {
          key: 'vendor',
          label: 'PRODUCTIVE FAMILY',
          value: pass.vendor_name,
        },
      ],
      secondaryFields: [
        {
          key: 'discount',
          label: 'BENEFIT',
          value: discountText,
        },
        {
          key: 'reorders',
          label: 'REORDER STAMPS',
          value: `${pass.reorder_count} / 5`,
        },
      ],
      auxiliaryFields: [
        {
          key: 'origin',
          label: 'ORIGIN OASIS',
          value: `${pass.location}, Al Dhafra`,
        },
        {
          key: 'serial',
          label: 'PASS ID',
          value: serialNumber,
        },
      ],
      backFields: [
        {
          key: 'arabic_name',
          label: 'Family Shop (Arabic)',
          value: pass.vendor_arabic_name || 'من الظفرة',
        },
        {
          key: 'whatsapp',
          label: '1-Tap WhatsApp Reorder',
          value: pass.whatsapp_number || getAdminWhatsAppNumber(env),
        },
        {
          key: 'live_url',
          label: 'Live Mobile Pass',
          value: passUrl,
        },
        {
          key: 'split',
          label: 'Al Dhafra Provenance Split',
          value:
            '80% direct to the Al Dhafra productive family, 10% Local Youth Runner, 10% Platform Ops.',
        },
      ],
    },
    barcode,
    barcodes: [barcode],
  };
}

const encoder = new TextEncoder();

async function sha1Hex(data: Uint8Array): Promise<string> {
  const buf = new ArrayBuffer(data.byteLength);
  new Uint8Array(buf).set(data);
  const digest = await crypto.subtle.digest('SHA-1', buf);
  const bytes = new Uint8Array(digest);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

// Minimal valid 1x1 dark espresso (#1C1917) PNG for spec-compliant icon.png / icon@2x.png entries
const MINIMAL_DARK_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function decodeBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// IEEE 802.3 CRC-32 lookup table
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

/**
 * Pure-JS store-only (compression method 0) PKZIP archive builder.
 * Produces a valid `.pkpass` archive with zero npm dependencies.
 */
export function buildStoreZip(entries: ZipEntry[]): Uint8Array {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const checksum = crc32(data);
    const size = data.byteLength;

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method: 0 (store)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0x5421, true); // Mod date
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Store
    cv.setUint16(12, 0, true); // Mod time
    cv.setUint16(14, 0x5421, true); // Mod date
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // Extra length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal attributes
    cv.setUint32(38, 0, true); // External attributes
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.byteLength + size;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.byteLength;

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.byteLength;
  const archive = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    archive.set(part, cursor);
    cursor += part.byteLength;
  }
  for (const part of centralParts) {
    archive.set(part, cursor);
    cursor += part.byteLength;
  }
  archive.set(eocd, cursor);
  return archive;
}

export async function generatePkpassArchive(
  pass: WalletPassRecord,
  env?: PagesEnv | null
): Promise<{
  archive: Uint8Array;
  passJson: Record<string, unknown>;
  manifest: Record<string, string>;
  signing: SigningStatus;
}> {
  const signing = getSigningStatus(env);
  const passJson = buildApplePassJson(pass, env);
  const passJsonBytes = encoder.encode(JSON.stringify(passJson, null, 2));
  const iconBytes = decodeBase64(MINIMAL_DARK_PNG_BASE64);

  const files: ZipEntry[] = [
    { name: 'pass.json', data: passJsonBytes },
    { name: 'icon.png', data: iconBytes },
    { name: 'icon@2x.png', data: iconBytes },
  ];

  const manifest: Record<string, string> = {};
  for (const f of files) {
    manifest[f.name] = await sha1Hex(f.data);
  }

  const manifestBytes = encoder.encode(JSON.stringify(manifest, null, 2));
  files.push({ name: 'manifest.json', data: manifestBytes });

  const archive = buildStoreZip(files);
  return { archive, passJson, manifest, signing };
}
