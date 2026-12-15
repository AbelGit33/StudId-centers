import "server-only";

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

const ZIP_END = 0x06054b50;
const ZIP_CENTRAL_ENTRY = 0x02014b50;

function assertExpandedZipSize(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let endOffset = -1;
  for (let offset = Math.max(0, bytes.length - 65_557); offset <= bytes.length - 22; offset += 1) {
    if (view.getUint32(offset, true) === ZIP_END) endOffset = offset;
  }
  if (endOffset < 0) throw new Error("The XLSX file is not a valid ZIP workbook.");

  const entryCount = view.getUint16(endOffset + 10, true);
  const directorySize = view.getUint32(endOffset + 12, true);
  let cursor = view.getUint32(endOffset + 16, true);
  const directoryEnd = cursor + directorySize;
  if (entryCount > 1000 || directoryEnd > bytes.length) throw new Error("The XLSX file contains too many or invalid entries.");

  let expandedSize = 0;
  for (let index = 0; index < entryCount; index += 1) {
    if (cursor + 46 > directoryEnd || view.getUint32(cursor, true) !== ZIP_CENTRAL_ENTRY) {
      throw new Error("The XLSX file has an invalid ZIP directory.");
    }
    const expandedEntry = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    if (expandedEntry === 0xffffffff) throw new Error("ZIP64 XLSX files are not supported.");
    expandedSize += expandedEntry;
    if (expandedSize > 20 * 1024 * 1024) throw new Error("The expanded XLSX workbook exceeds 20 MB.");
    cursor += 46 + nameLength + extraLength + commentLength;
  }
}

function decodeXml(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&#([0-9]+);/g, (_match, code: string) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

function textNodes(xml: string) {
  return [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
    .map((match) => decodeXml(match[1] ?? ""))
    .join("");
}

function columnIndex(reference: string) {
  const letters = reference.match(/^[A-Z]+/i)?.[0]?.toUpperCase();
  if (!letters) throw new Error("The XLSX workbook has a cell with an invalid address.");
  let index = 0;
  for (const letter of letters) index = index * 26 + letter.charCodeAt(0) - 64;
  return index - 1;
}

export function readXlsxMatrix(buffer: Uint8Array) {
  assertExpandedZipSize(buffer);
  const entries = unzipSync(buffer);
  const sharedStringsXml = entries["xl/sharedStrings.xml"] ? strFromU8(entries["xl/sharedStrings.xml"]) : "";
  const sharedStrings = [...sharedStringsXml.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)]
    .map((match) => textNodes(match[1] ?? ""));
  const sheetPath = Object.keys(entries)
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/.test(name))
    .sort()[0];
  if (!sheetPath) throw new Error("The workbook does not contain a worksheet.");

  const xml = strFromU8(entries[sheetPath]!);
  return [...xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map((rowMatch) => {
    const cells: string[] = [];
    for (const cellMatch of (rowMatch[1] ?? "").matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
      const attributes = cellMatch[1] ?? "";
      const address = attributes.match(/\br="([^"]+)"/)?.[1];
      if (!address) continue;
      const type = attributes.match(/\bt="([^"]+)"/)?.[1];
      const body = cellMatch[2] ?? "";
      const rawValue = body.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1] ?? "";
      const value = type === "s"
        ? sharedStrings[Number(rawValue)] ?? ""
        : type === "inlineStr"
          ? textNodes(body)
          : decodeXml(rawValue);
      cells[columnIndex(address)] = value;
    }
    return cells;
  });
}

function xmlEscape(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function cellReference(column: number, row: number) {
  let value = column + 1;
  let letters = "";
  while (value > 0) {
    const remainder = (value - 1) % 26;
    letters = String.fromCharCode(65 + remainder) + letters;
    value = Math.floor((value - 1) / 26);
  }
  return `${letters}${row}`;
}

export function createXlsxTemplate(headers: readonly string[], example: readonly string[]) {
  const createRow = (values: readonly string[], rowNumber: number) =>
    `<row r="${rowNumber}">${values.map((value, index) =>
      `<c r="${cellReference(index, rowNumber)}" t="inlineStr"><is><t>${xmlEscape(value)}</t></is></c>`,
    ).join("")}</row>`;
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
    "_rels/.rels": strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    "xl/workbook.xml": strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Students" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    "xl/_rels/workbook.xml.rels": strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),
    "xl/worksheets/sheet1.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${createRow(headers, 1)}${createRow(example, 2)}</sheetData></worksheet>`),
  };
  return zipSync(files, { level: 6 });
}
