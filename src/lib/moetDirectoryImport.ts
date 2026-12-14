export type MoetDirectoryEntry = { code: string; name: string; localId: null };
export type MoetDirectoryImportResult = {
  entries: MoetDirectoryEntry[];
  reportedUnits: number;
  observedUnits: number;
  countMatchesReported: boolean;
  warnings: string[];
};

function normalizeHeader(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { field += '"'; index += 1; }
      else quoted = !quoted;
    } else if (!quoted && char === delimiter) {
      row.push(field); field = "";
    } else if (!quoted && (char === "\n" || char === "\r")) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some(value => value.trim())) rows.push(row);
      row = []; field = "";
    } else field += char;
  }
  if (quoted) throw new Error("CSV có dấu ngoặc kép chưa được đóng.");
  row.push(field);
  if (row.some(value => value.trim())) rows.push(row);
  return rows;
}

function detectDelimiter(header: string): string {
  const candidates = [",", ";", "\t"];
  return candidates.map(delimiter => ({ delimiter, count: header.split(delimiter).length - 1 }))
    .sort((a, b) => b.count - a.count)[0]?.delimiter ?? ",";
}

/** Parse a CSV export from the Ministry admissions directory; never guesses local IDs. */
export function parseMoetDirectoryCsv(text: string, reportedUnits = 405): MoetDirectoryImportResult {
  if (typeof text !== "string" || !text.trim()) throw new Error("Tệp danh mục Bộ GD&ĐT đang trống.");
  if (!Number.isSafeInteger(reportedUnits) || reportedUnits <= 0) throw new Error("Số đơn vị do nguồn công bố không hợp lệ.");
  const clean = text.replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const rows = parseDelimited(clean, detectDelimiter(firstLine));
  if (rows.length < 2) throw new Error("CSV phải có dòng tiêu đề và ít nhất một cơ sở đào tạo.");

  const headers = rows[0].map(normalizeHeader);
  const codeIndex = headers.findIndex(value => ["ma don vi", "ma co so", "ma truong"].includes(value));
  const nameIndex = headers.findIndex(value => ["ten don vi", "ten co so", "ten truong"].includes(value));
  if (codeIndex < 0 || nameIndex < 0) {
    throw new Error("Không tìm thấy hai cột bắt buộc: Mã đơn vị và Tên đơn vị.");
  }

  const seen = new Map<string, string>();
  const entries: MoetDirectoryEntry[] = [];
  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const code = (row[codeIndex] ?? "").trim().toUpperCase();
    const name = (row[nameIndex] ?? "").trim().replace(/\s+/g, " ");
    if (!/^[A-Z0-9]{2,12}$/.test(code)) throw new Error(`Mã đơn vị không hợp lệ tại dòng ${rowIndex + 1}.`);
    if (!name || name.length > 300) throw new Error(`Tên đơn vị không hợp lệ tại dòng ${rowIndex + 1}.`);
    if (seen.has(code)) {
      const prior = seen.get(code);
      throw new Error(prior === name
        ? `Mã đơn vị bị trùng tại dòng ${rowIndex + 1}: ${code}.`
        : `Một mã đơn vị có nhiều tên khác nhau: ${code}.`);
    }
    seen.set(code, name);
    entries.push({ code, name, localId: null });
  }
  if (!entries.length) throw new Error("Không có bản ghi cơ sở đào tạo hợp lệ.");

  const countMatchesReported = entries.length === reportedUnits;
  return {
    entries,
    reportedUnits,
    observedUnits: entries.length,
    countMatchesReported,
    warnings: countMatchesReported ? [] : [
      `Nguồn được ghi nhận có ${reportedUnits} đơn vị nhưng tệp có ${entries.length} dòng; không được đánh dấu danh mục hoàn chỉnh.`,
    ],
  };
}
