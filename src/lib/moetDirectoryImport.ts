export type MoetDirectoryEntry = {
  sourceRow: number;
  sourceRowProvided: boolean;
  code: string;
  name: string;
  localId: null;
  duplicateCode: boolean;
  duplicateNameConflict: boolean;
  rowIssues: string[];
};
export type MoetDirectoryImportResult = {
  entries: MoetDirectoryEntry[];
  reportedUnits: number;
  observedUnits: number;
  countMatchesReported: boolean;
  sourceRowSource: "OFFICIAL_STT" | "CSV_ROW_ORDER";
  sourceRowsContiguous: boolean;
  duplicateCodes: string[];
  duplicateCodeRows: number;
  duplicateSourceRows: number[];
  warnings: string[];
};
function normalizeHeader(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { field += '"'; index += 1; }
      else quoted = !quoted;
    } else if (!quoted && char === delimiter) { row.push(field); field = ""; }
    else if (!quoted && (char === "\n" || char === "\r")) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field); if (row.some(value => value.trim())) rows.push(row);
      row = []; field = "";
    } else field += char;
  }
  if (quoted) throw new Error("CSV có dấu ngoặc kép chưa được đóng.");
  row.push(field); if (row.some(value => value.trim())) rows.push(row);
  return rows;
}
function detectDelimiter(header: string): string {
  return [",", ";", "\t"].map(delimiter => ({ delimiter, count: header.split(delimiter).length - 1 }))
    .sort((a, b) => b.count - a.count)[0]?.delimiter ?? ",";
}
/** Parse the official Ministry directory without silently merging repeated source codes. */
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
  const sourceRowIndex = headers.findIndex(value => ["stt", "so thu tu", "thu tu", "row"].includes(value));
  if (codeIndex < 0 || nameIndex < 0) throw new Error("Không tìm thấy hai cột bắt buộc: Mã đơn vị và Tên đơn vị.");
  const rawEntries: Array<Omit<MoetDirectoryEntry, "duplicateCode" | "duplicateNameConflict">> = [];
  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const code = (row[codeIndex] ?? "").trim();
    const name = (row[nameIndex] ?? "").trim().replace(/\s+/g, " ");
    if (code.length < 2 || code.length > 20 || !/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(code)) throw new Error("Mã đơn vị không hợp lệ tại dòng " + (rowIndex + 1) + ".");
    if (!name || name.length > 300) throw new Error("Tên đơn vị không hợp lệ tại dòng " + (rowIndex + 1) + ".");
    const supplied = sourceRowIndex >= 0 ? Number((row[sourceRowIndex] ?? "").trim()) : NaN;
    const sourceRowProvided = Number.isSafeInteger(supplied) && supplied > 0;
    const sourceRow = sourceRowProvided ? supplied : rowIndex;
    const rowIssues: string[] = [];
    if (sourceRowIndex >= 0 && !sourceRowProvided) rowIssues.push("SOURCE_ROW_FALLBACK_TO_CSV_ORDER");
    rawEntries.push({ sourceRow, sourceRowProvided, code, name, localId: null, rowIssues });
  }
  if (!rawEntries.length) throw new Error("Không có bản ghi cơ sở đào tạo hợp lệ.");
  const codeNames = new Map<string, Set<string>>(), codeCounts = new Map<string, number>(), sourceRowCounts = new Map<number, number>();
  for (const entry of rawEntries) {
    codeCounts.set(entry.code, (codeCounts.get(entry.code) ?? 0) + 1);
    if (!codeNames.has(entry.code)) codeNames.set(entry.code, new Set());
    codeNames.get(entry.code)!.add(entry.name);
    sourceRowCounts.set(entry.sourceRow, (sourceRowCounts.get(entry.sourceRow) ?? 0) + 1);
  }
  const duplicateCodes = [...codeCounts.entries()].filter(([, count]) => count > 1).map(([code]) => code).sort();
  const duplicateSourceRows = [...sourceRowCounts.entries()].filter(([, count]) => count > 1).map(([row]) => row).sort((a,b)=>a-b);
  const duplicateCodeSet = new Set(duplicateCodes), duplicateSourceRowSet = new Set(duplicateSourceRows);
  const entries: MoetDirectoryEntry[] = rawEntries.map(entry => {
    const duplicateCode = duplicateCodeSet.has(entry.code);
    const duplicateNameConflict = duplicateCode && (codeNames.get(entry.code)?.size ?? 0) > 1;
    const rowIssues = [...entry.rowIssues];
    if (duplicateCode) rowIssues.push(duplicateNameConflict ? "DUPLICATE_CODE_NAME_CONFLICT" : "DUPLICATE_CODE_SAME_NAME");
    if (duplicateSourceRowSet.has(entry.sourceRow)) rowIssues.push("DUPLICATE_SOURCE_ROW");
    return { ...entry, duplicateCode, duplicateNameConflict, rowIssues };
  });
  const sourceRows = new Set(entries.map(entry => entry.sourceRow));
  const sourceRowsContiguous = sourceRows.size === entries.length
    && Array.from({ length: entries.length }, (_, index) => index + 1).every(row => sourceRows.has(row));
  const countMatchesReported = entries.length === reportedUnits;
  const warnings: string[] = [];
  if (!countMatchesReported) warnings.push("Nguồn được ghi nhận có " + reportedUnits + " đơn vị nhưng tệp có " + entries.length + " dòng; không được đánh dấu danh mục hoàn chỉnh.");
  if (sourceRowIndex < 0) warnings.push("CSV không có cột STT; sourceRow chỉ phản ánh thứ tự dòng trong tệp.");
  if (!sourceRowsContiguous) warnings.push("STT bị thiếu hoặc trùng; cần đối chiếu lại thứ tự các dòng nguồn.");
  if (duplicateCodes.length) warnings.push("Có " + duplicateCodes.length + " mã đơn vị trùng (" + duplicateCodes.join(", ") + "); giữ nguyên từng dòng và yêu cầu rà soát thủ công, không tự gộp.");
  return {
    entries, reportedUnits, observedUnits: entries.length, countMatchesReported,
    sourceRowSource: sourceRowIndex >= 0 ? "OFFICIAL_STT" : "CSV_ROW_ORDER",
    sourceRowsContiguous, duplicateCodes,
    duplicateCodeRows: entries.filter(entry => entry.duplicateCode).length,
    duplicateSourceRows, warnings,
  };
}
