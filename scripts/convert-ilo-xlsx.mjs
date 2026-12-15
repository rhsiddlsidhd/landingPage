import { readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

const columnCount = 21;
const sheetPath = "xl/worksheets/sheet1.xml";
const stringsPath = "xl/sharedStrings.xml";

function readWorkbookParts(zip) {
  // The end record has a 22-byte fixed part and an optional 16-bit comment length.
  let end = zip.length - 22;
  const earliestEnd = Math.max(0, end - 0xffff);
  while (end >= earliestEnd) {
    if (
      zip.readUInt32LE(end) === 0x06054b50 &&
      end + 22 + zip.readUInt16LE(end + 20) === zip.length
    ) {
      break;
    }
    end--;
  }
  if (end < earliestEnd) throw new Error("ZIP end record not found");

  const parts = new Map();
  const entryCount = zip.readUInt16LE(end + 10);
  let entry = zip.readUInt32LE(end + 16);
  for (let index = 0; index < entryCount; index++) {
    if (zip.readUInt32LE(entry) !== 0x02014b50) {
      throw new Error("Invalid ZIP central directory entry");
    }
    const nameLength = zip.readUInt16LE(entry + 28);
    const extraLength = zip.readUInt16LE(entry + 30);
    const commentLength = zip.readUInt16LE(entry + 32);
    const name = zip.toString("utf8", entry + 46, entry + 46 + nameLength);
    if (name === sheetPath || name === stringsPath) {
      const method = zip.readUInt16LE(entry + 10);
      const size = zip.readUInt32LE(entry + 20);
      const local = zip.readUInt32LE(entry + 42);
      if (zip.readUInt32LE(local) !== 0x04034b50) {
        throw new Error(`Invalid ZIP local header for ${name}`);
      }
      const start =
        local +
        30 +
        zip.readUInt16LE(local + 26) +
        zip.readUInt16LE(local + 28);
      const data = zip.subarray(start, start + size);
      if (method !== 0 && method !== 8) {
        throw new Error(
          `Unsupported ZIP compression method ${method} for ${name}`,
        );
      }
      parts.set(
        name,
        (method === 8 ? inflateRawSync(data) : data).toString("utf8"),
      );
    }
    entry += 46 + nameLength + extraLength + commentLength;
  }
  return parts;
}

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decodeCellText(text) {
  return text
    .replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);/g, (_, entity) => {
      if (entity[0] !== "#") return entities[entity];
      const hex = entity[1] === "x";
      return String.fromCodePoint(
        parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10),
      );
    })
    .replace(/_x([\da-f]{4})_/gi, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
}

function readTextRuns(xml) {
  const text = xml.replace(/<rPh\b[^>]*>[\s\S]*?<\/rPh>/g, "");
  return Array.from(text.matchAll(/<t(?:\s[^>]*?)?>([^<]*)<\/t>/g), (run) =>
    decodeCellText(run[1]),
  ).join("");
}

function readSheetRows(sheet, sharedStrings) {
  const rows = [];
  for (const row of sheet.matchAll(
    /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g,
  )) {
    const fields = Array(columnCount).fill("");
    const columns = new Set();
    for (const cell of (row[2] ?? "").matchAll(
      /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    )) {
      const [, attributes, contents = ""] = cell;
      const reference = attributes.match(/\sr="([A-Z]+)\d+"/)?.[1];
      if (!reference) throw new Error("Cell reference is missing or invalid");
      let column = 0;
      for (const letter of reference)
        column = column * 26 + letter.charCodeAt(0) - 64;
      if (column > columnCount || columns.has(column)) {
        throw new Error(
          `Invalid or duplicate column ${reference} in sheet row ${rows.length + 1}`,
        );
      }
      columns.add(column);

      const type = attributes.match(/\st="([^"]+)"/)?.[1];
      const value = contents.match(/<v>([^<]*)<\/v>/)?.[1] ?? "";
      if (type === "s" && value !== "") {
        const shared = sharedStrings[Number(value)];
        if (shared === undefined)
          throw new Error(`Invalid shared string index ${value}`);
        fields[column - 1] = shared;
      } else if (type === "inlineStr") {
        fields[column - 1] = readTextRuns(contents);
      } else {
        fields[column - 1] = decodeCellText(value);
      }
    }

    if (rows.length === 0 && columns.size !== columnCount) {
      throw new Error(`The sheet header must have ${columnCount} columns`);
    }
    rows.push(fields);
  }
  if (rows.length === 0) throw new Error("Sheet header not found");
  return rows;
}

function quoteField(field) {
  return /[,"\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
}

function checkCsv(csv) {
  // The sticky match consumes exactly one field, including embedded quoted newlines.
  const fieldPattern = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))([,\n])/gy;
  let csvRows = 0;
  let fields = [];
  let iscoColumn = -1;
  const iscoValues = new Set();
  while (fieldPattern.lastIndex < csv.length) {
    const field = fieldPattern.exec(csv);
    if (!field) throw new Error(`Invalid CSV field in row ${csvRows + 1}`);
    fields.push(field[1]?.replaceAll('""', '"') ?? field[2]);
    if (field[3] === "\n") {
      csvRows++;
      if (fields.length !== columnCount) {
        throw new Error(`CSV row ${csvRows} has ${fields.length} columns`);
      }
      if (csvRows === 1) iscoColumn = fields.indexOf("ISCO_08");
      else if (iscoColumn >= 0) iscoValues.add(fields[iscoColumn]);
      fields = [];
    }
  }
  if (fields.length > 0) throw new Error("CSV is missing the final newline");
  return { csvRows: csvRows - 1, iscoCount: iscoValues.size };
}

function main() {
  const [, , input, output, ...extra] = process.argv;
  if (!input || !output || extra.length > 0) {
    throw new Error(
      "Usage: node scripts/convert-ilo-xlsx.mjs <in.xlsx> <out.csv>",
    );
  }
  const parts = readWorkbookParts(readFileSync(input));
  const sheet = parts.get(sheetPath);
  if (!sheet) throw new Error(`Missing workbook part ${sheetPath}`);
  const strings = parts.get(stringsPath) ?? "";
  const sharedStrings = Array.from(
    strings.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g),
    (item) => readTextRuns(item[1]),
  );
  const rows = readSheetRows(sheet, sharedStrings);
  const csv =
    rows.map((row) => row.map(quoteField).join(",")).join("\n") + "\n";
  const sheetRows = rows.length - 1;
  const { csvRows, iscoCount } = checkCsv(csv);
  console.log(`Sheet data rows: ${sheetRows}`);
  console.log(`CSV data rows: ${csvRows}`);
  if (sheetRows !== csvRows)
    throw new Error("Sheet and CSV data row counts differ");
  writeFileSync(output, csv, "utf8");
  console.log(`Columns: ${columnCount}`);
  console.log(`Distinct ISCO_08 values: ${iscoCount}`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
