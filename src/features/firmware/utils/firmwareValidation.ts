/**
 * Firmware Client-side Validation & Header Sniffing Utility
 * 
 * Provides client-side validation for firmware uploads (both file picker & drag-and-drop),
 * instant binary header magic sniffing for fast UI feedback and CPU architecture auto-selection,
 * and intelligent filename metadata extraction (Vendor, Model, Version).
 */

export const MAX_FIRMWARE_UPLOAD_BYTES = 4 * 1024 * 1024 * 1024; // 4 GB maximum limit

export const ALLOWED_FIRMWARE_EXTENSIONS = [
  '.bin',
  '.img',
  '.hex',
  '.iso',
  '.tar.gz',
  '.tgz',
  '.zip',
  '.qcow2',
  '.fw',
  '.trx',
  '.chk',
  '.pkg',
  '.rom',
  '.elf',
  '.uimage',
  '.squashfs',
  '.ubi',
  '.ubifs',
  '.npk',
  '.tar',
  '.gz',
  '.xz',
  '.zst',
  '.bz2',
  '.dcf',
  '.bix',
  '.w',
  '.dlf',
  '.srec',
];

const DISALLOWED_EXTENSIONS_MAP: Record<string, string> = {
  '.exe': 'Windows executable installer (.exe) is not a firmware image. Please provide a firmware binary (.bin, .img, .hex, etc.).',
  '.msi': 'Windows installer package (.msi) is not a supported firmware image format.',
  '.dmg': 'macOS disk image (.dmg) is not a supported firmware image format.',
  '.docx': 'Microsoft Word document (.docx) cannot be audited as firmware.',
  '.doc': 'Microsoft Word document (.doc) cannot be audited as firmware.',
  '.xlsx': 'Microsoft Excel spreadsheet (.xlsx) cannot be audited as firmware.',
  '.pdf': 'PDF document (.pdf) cannot be audited as firmware.',
  '.pptx': 'PowerPoint presentation (.pptx) cannot be audited as firmware.',
  '.mp4': 'Video file (.mp4) is not a firmware binary.',
  '.mp3': 'Audio file (.mp3) is not a firmware binary.',
  '.jpg': 'Image file (.jpg) is not a firmware binary.',
  '.jpeg': 'Image file (.jpeg) is not a firmware binary.',
  '.png': 'Image file (.png) is not a firmware binary.',
  '.html': 'HTML web page (.html) is not a firmware binary.',
  '.php': 'PHP source file (.php) is not a firmware binary.',
  '.js': 'JavaScript source file (.js) is not a firmware binary.',
  '.ts': 'TypeScript source file (.ts) is not a firmware binary.',
};

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
}

export interface HeaderSniffResult {
  detected: boolean;
  formatName: string;
  suggestedArch?: string;
  details?: string;
}

export interface ParsedFilenameMetadata {
  vendor?: string;
  deviceModel?: string;
  version?: string;
}

/**
 * Validates a file selected for firmware upload (via file picker or drag-and-drop).
 */
export function validateFirmwareFile(file: File | null | undefined): FileValidationResult {
  if (!file) {
    return { valid: false, error: 'No file selected. Please choose a firmware image.' };
  }

  // 1. Zero-byte check (also catches dropped empty directories)
  if (file.size === 0) {
    return {
      valid: false,
      error: 'Selected file is empty (0 bytes). If you selected or dropped a directory, please archive it (.tar.gz or .zip) before uploading.',
    };
  }

  // 2. Max size check (4 GB)
  if (file.size > MAX_FIRMWARE_UPLOAD_BYTES) {
    const sizeGB = (file.size / (1024 * 1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `File size (${sizeGB} GB) exceeds the 4.0 GB maximum limit for firmware uploads.`,
    };
  }

  // 3. Extension extraction and checking
  const lowerName = file.name.toLowerCase();
  
  // Check against known invalid file types first
  for (const [ext, message] of Object.entries(DISALLOWED_EXTENSIONS_MAP)) {
    if (lowerName.endsWith(ext)) {
      return { valid: false, error: message };
    }
  }

  // Check if extension is in standard allowed list
  const hasAllowedExtension = ALLOWED_FIRMWARE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExtension) {
    // If it has no extension or unknown extension, return a warning or valid if binary
    const dotIndex = lowerName.lastIndexOf('.');
    const unknownExt = dotIndex !== -1 ? lowerName.slice(dotIndex) : 'no extension';
    return {
      valid: true,
      warning: `Uncommon firmware extension (${unknownExt}). Binwalk dynamic extractor will attempt deep signature analysis.`,
    };
  }

  return { valid: true };
}

/**
 * Reads the first 2048 bytes of a File asynchronously to sniff firmware signatures,
 * including offset scans at 512-byte and 1024-byte boundaries.
 */
export async function sniffFirmwareHeader(file: File): Promise<HeaderSniffResult> {
  try {
    const slice = file.slice(0, 2048);
    const arrayBuffer = await slice.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    if (bytes.length < 4) {
      return { detected: false, formatName: 'Raw Binary' };
    }

    const checkAtOffset = (offset: number): HeaderSniffResult | null => {
      if (bytes.length < offset + 4) return null;
      const b0 = bytes[offset];
      const b1 = bytes[offset + 1];
      const b2 = bytes[offset + 2];
      const b3 = bytes[offset + 3];

      const magic4 = String.fromCharCode(b0, b1, b2, b3);
      if (magic4 === 'hsqs') {
        return {
          detected: true,
          formatName: `SquashFS (Little-Endian)${offset > 0 ? ` @ 0x${offset.toString(16)}` : ''}`,
          details: 'Standard Linux Embedded Rootfs',
        };
      }
      if (magic4 === 'sqsh') {
        return {
          detected: true,
          formatName: `SquashFS (Big-Endian)${offset > 0 ? ` @ 0x${offset.toString(16)}` : ''}`,
          details: 'Standard Linux Embedded Rootfs',
        };
      }
      if (magic4 === 'qshs' || magic4 === 'shsq') {
        return {
          detected: true,
          formatName: `SquashFS (Swapped Endian)${offset > 0 ? ` @ 0x${offset.toString(16)}` : ''}`,
          details: 'LZMA/LZO Compressed Rootfs',
        };
      }

      if (b0 === 0x7f && b1 === 0x45 && b2 === 0x4c && b3 === 0x46) {
        const is64Bit = bytes[offset + 4] === 2;
        const isLittleEndian = bytes[offset + 5] === 1;
        let machineCode = 0;
        if (bytes.length >= offset + 20) {
          machineCode = isLittleEndian
            ? bytes[offset + 18] | (bytes[offset + 19] << 8)
            : (bytes[offset + 18] << 8) | bytes[offset + 19];
        }

        let arch = 'Unknown';
        let suggestedArch = undefined;
        if (machineCode === 0x03) {
          arch = 'x86 (32-bit)';
          suggestedArch = 'x86 / x86_64';
        } else if (machineCode === 0x3e) {
          arch = 'x86_64 (64-bit)';
          suggestedArch = 'x86 / x86_64';
        } else if (machineCode === 0x28) {
          arch = 'ARM (32-bit)';
          suggestedArch = 'ARM (32-bit / AArch64)';
        } else if (machineCode === 0xb7) {
          arch = 'AArch64 (ARM 64-bit)';
          suggestedArch = 'ARM (32-bit / AArch64)';
        } else if (machineCode === 0x08) {
          arch = 'MIPS';
          suggestedArch = 'MIPS / MIPS64';
        } else if (machineCode === 0xf3) {
          arch = 'RISC-V';
          suggestedArch = 'RISC-V';
        } else if (machineCode === 0x14 || machineCode === 0x15) {
          arch = 'PowerPC';
          suggestedArch = 'PowerPC';
        }

        return {
          detected: true,
          formatName: `ELF Executable (${arch})${offset > 0 ? ` @ 0x${offset.toString(16)}` : ''}`,
          suggestedArch,
          details: `${is64Bit ? '64-bit' : '32-bit'} ${isLittleEndian ? 'LSB' : 'MSB'} binary`,
        };
      }

      if (b0 === 0x27 && b1 === 0x05 && b2 === 0x19 && b3 === 0x56) {
        return {
          detected: true,
          formatName: `U-Boot uImage${offset > 0 ? ` @ 0x${offset.toString(16)}` : ''}`,
          details: 'Legacy Multi-Part Header',
        };
      }

      return null;
    };

    // 1. Primary check at offset 0
    const primary = checkAtOffset(0);
    if (primary) return primary;

    // 2. Secondary offset checks at 512-byte and 1024-byte boundaries
    const at512 = checkAtOffset(512);
    if (at512) return at512;

    const at1024 = checkAtOffset(1024);
    if (at1024) return at1024;

    const magic4 = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);

    // 3. U-Boot uImage (0x27051956)
    if (
      bytes[0] === 0x27 &&
      bytes[1] === 0x05 &&
      bytes[2] === 0x19 &&
      bytes[3] === 0x56
    ) {
      return { detected: true, formatName: 'U-Boot uImage', details: 'Legacy Multi-Part Header' };
    }

    // 4. Broadcom TRX (HDR0)
    if (magic4 === 'HDR0') {
      return { detected: true, formatName: 'Broadcom TRX Image', details: 'Wireless Router Firmware Image' };
    }

    // 5. Netgear CHK (0x2a23245e)
    if (bytes[0] === 0x2a && bytes[1] === 0x23 && bytes[2] === 0x24 && bytes[3] === 0x5e) {
      return { detected: true, formatName: 'Netgear CHK Image', details: 'Netgear Encapsulated Firmware' };
    }

    // 6. UBI / UBIFS
    if (bytes[0] === 0x55 && bytes[1] === 0x42 && bytes[2] === 0x49 && bytes[3] === 0x23) {
      return { detected: true, formatName: 'UBI Volume Image', details: 'Unsorted Block Image' };
    }
    if (bytes[0] === 0x31 && bytes[1] === 0x18 && bytes[2] === 0x10 && bytes[3] === 0x06) {
      return { detected: true, formatName: 'UBIFS Filesystem', details: 'Flash Memory Filesystem' };
    }

    // 7. Android Boot Image ('ANDROID!')
    if (bytes.length >= 8) {
      const magic8 = String.fromCharCode(...Array.from(bytes.slice(0, 8)));
      if (magic8 === 'ANDROID!') {
        return { detected: true, formatName: 'Android Boot Image', details: 'Kernel + Ramdisk Container' };
      }
    }

    // 8. Compression containers
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      return { detected: true, formatName: 'Gzip Compressed Image', details: 'Gzip Archive' };
    }
    if (bytes[0] === 0x42 && bytes[1] === 0x5a && bytes[2] === 0x68) {
      return { detected: true, formatName: 'Bzip2 Compressed Image', details: 'Bzip2 Archive' };
    }
    if (
      bytes[0] === 0xfd &&
      bytes[1] === 0x37 &&
      bytes[2] === 0x7a &&
      bytes[3] === 0x58 &&
      bytes[4] === 0x5a &&
      bytes[5] === 0x00
    ) {
      return { detected: true, formatName: 'XZ Compressed Image', details: 'XZ Container' };
    }
    if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
      return { detected: true, formatName: 'Zip / APK Archive', details: 'Compressed Archive' };
    }

    // 9. Intel HEX (starts with ':')
    if (bytes[0] === 0x3a) {
      return { detected: true, formatName: 'Intel HEX', details: 'Microcontroller ASCII Flash Image' };
    }

    return { detected: false, formatName: 'Raw Binary / Monolithic Firmware' };
  } catch {
    return { detected: false, formatName: 'Binary Image' };
  }
}

/**
 * Intelligently parses Vendor, Model, and Version from a firmware filename.
 * e.g., "Archer_C7v5_1.1.4.bin" -> { vendor: "TP-Link", deviceModel: "Archer C7 v5", version: "1.1.4" }
 * "openwrt-23.05.0-x86-64-generic.img.gz" -> { vendor: "OpenWrt", deviceModel: "x86-64 Generic", version: "23.05.0" }
 */
export function parseFirmwareFilename(filename: string): ParsedFilenameMetadata {
  if (!filename) return {};

  const cleanName = filename.replace(/\.(bin|img|hex|iso|tar\.gz|tgz|zip|qcow2|fw|trx|chk|pkg|rom)$/i, '');
  const result: ParsedFilenameMetadata = {};

  const knownVendors = [
    { pattern: /\b(tp-?link|archer|deco)\b/i, vendor: 'TP-Link' },
    { pattern: /\b(cisco|rv\d{3}|catalyst|meraki)\b/i, vendor: 'Cisco' },
    { pattern: /\b(netgear|nighthawk|orbi)\b/i, vendor: 'Netgear' },
    { pattern: /\b(ubiquiti|unifi|edgerouter|edgemax)\b/i, vendor: 'Ubiquiti' },
    { pattern: /\b(d-?link)\b/i, vendor: 'D-Link' },
    { pattern: /\b(mikrotik|routeros)\b/i, vendor: 'MikroTik' },
    { pattern: /\b(openwrt)\b/i, vendor: 'OpenWrt' },
    { pattern: /\b(asus|rt-ac\d+|rt-ax\d+)\b/i, vendor: 'ASUS' },
    { pattern: /\b(linksys|wrt\d+)\b/i, vendor: 'Linksys' },
    { pattern: /\b(synology|dsm)\b/i, vendor: 'Synology' },
    { pattern: /\b(huawei)\b/i, vendor: 'Huawei' },
    { pattern: /\b(zte)\b/i, vendor: 'ZTE' },
    { pattern: /\b(fortinet|fortigate)\b/i, vendor: 'Fortinet' },
    { pattern: /\b(sonicwall)\b/i, vendor: 'SonicWall' },
    { pattern: /\b(hikvision)\b/i, vendor: 'Hikvision' },
    { pattern: /\b(dahua)\b/i, vendor: 'Dahua' },
  ];

  for (const v of knownVendors) {
    if (v.pattern.test(cleanName)) {
      result.vendor = v.vendor;
      break;
    }
  }

  // Version extraction: match patterns like "v1.2.3", "1.0.4", "23.05.0", "1.0.0-rc1"
  const versionMatch = cleanName.match(/\b(?:v|ver|version[-_]?)?(\d+\.\d+(?:\.\d+)?(?:[-_][a-z0-9]+)?)\b/i);
  if (versionMatch && versionMatch[1]) {
    result.version = versionMatch[1];
  }

  // Model extraction heuristic
  if (/archer[-_]?c\d+/i.test(cleanName)) {
    const m = cleanName.match(/archer[-_]?(c\d+)(?:v\d+)?/i);
    if (m) result.deviceModel = `Archer ${m[1].toUpperCase()}`;
  } else if (/wrt\d+[a-z]*/i.test(cleanName)) {
    const m = cleanName.match(/(wrt\d+[a-z]*)/i);
    if (m) result.deviceModel = m[1].toUpperCase();
  } else if (/rv\d{3}/i.test(cleanName)) {
    const m = cleanName.match(/(rv\d{3})/i);
    if (m) result.deviceModel = m[1].toUpperCase();
  } else if (/edgerouter[-_]?[a-z0-9]*/i.test(cleanName)) {
    const m = cleanName.match(/(edgerouter[-_]?[a-z0-9]*)/i);
    if (m) result.deviceModel = m[1].replace(/[-_]/g, ' ');
  }

  return result;
}
