export const NATIONAL_DEFENSE_SUBJECT = "Giáo dục quốc phòng và an ninh";

export const ELECTIVE_SUBJECTS = [
  "Vật lý",
  "Hóa học",
  "Sinh học",
  "Địa lý",
  "Giáo dục kinh tế và pháp luật",
  "Tin học",
  "Công nghệ",
  "Âm nhạc",
  "Mĩ thuật",
] as const;

export const COMPULSORY_GRADED_SUBJECTS = [
  "Toán",
  "Ngữ văn",
  "Lịch sử",
  NATIONAL_DEFENSE_SUBJECT,
] as const;

export function isValidElectiveSelection(items: readonly string[]): boolean {
  return items.length === 4
    && new Set(items).size === 4
    && items.every(item => (ELECTIVE_SUBJECTS as readonly string[]).includes(item));
}

export function getNineGradedSubjects(foreignLanguage: string, electives: readonly string[]): string[] {
  return ["Toán", "Ngữ văn", foreignLanguage, "Lịch sử", NATIONAL_DEFENSE_SUBJECT, ...electives];
}

/** Exam choices follow the declared grade-12 electives plus the 2026 foreign-language exception. */
const examElectivesByCurriculumSubject: Readonly<Record<string, readonly string[]>> = {
  "Vật lý": ["physics"],
  "Hóa học": ["chemistry"],
  "Sinh học": ["biology"],
  "Địa lý": ["geography"],
  "Giáo dục kinh tế và pháp luật": ["civicEducation"],
  "Tin học": ["informatics"],
  "Công nghệ": ["technologyIndustry", "technologyAgriculture"],
};
export function getExamElectiveCodesForCurriculum(_foreignLanguage: string, electives: readonly string[]): string[] {
  const allowed = new Set<string>([
    "history", "english", "russian", "french", "chinese", "german", "japanese", "korean",
  ]);
  electives.forEach(subject => (examElectivesByCurriculumSubject[subject] ?? []).forEach(code => allowed.add(code)));
  return [...allowed];
}
