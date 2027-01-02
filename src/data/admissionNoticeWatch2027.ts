/**
 * Official institution notices located 2027-01-02. Discovery evidence only.
 * Do not promote these records into scheme eligibility, programme, quota,
 * cutoff or method verification automatically. A provisional notice is not
 * a final policy. The published notice may subsequently be superseded.
 */
export type AdmissionNotice2027 = {
  institutionId: string;
  year: 2027;
  sourceUrl: string;
  sourceStatus: "PUBLISHED_NOTICE" | "PROVISIONAL_NOTICE";
  reviewedOn: "2027-01-02";
  note: string;
};

export const admissionNotices2027: readonly AdmissionNotice2027[] = [
  {
    institutionId: "neu", year: 2027,
    sourceUrl: "https://neu.edu.vn/quyet-dinh-ve-viec-ban-hanh-thong-tin-tuyen-sinh-dai-hoc-nam-2027-cua-dai-hoc-kinh-te-quoc-dan/",
    sourceStatus: "PUBLISHED_NOTICE", reviewedOn: "2027-01-02",
    note: "Trang thông báo ngày 31/12/2026 liên kết quyết định 1969 về thông tin tuyển sinh. Cần đọc và đối chiếu văn bản đính kèm trước khi nhập quy tắc hoặc số liệu.",
  },
  {
    institutionId: "ctump", year: 2027,
    sourceUrl: "https://www.ctump.edu.vn/truong-dai-hoc-y-duoc-can-tho-cong-bo-phuong-an-tuyen-sinh-dai-hoc-du-kien-nam-2027",
    sourceStatus: "PROVISIONAL_NOTICE", reviewedOn: "2027-01-02",
    note: "Phương án dự kiến; phân biệt đại học chính quy, liên thông và văn bằng hai. Phân hiệu An Giang còn điều kiện cấp phép; không coi là ngành đã tuyển sinh.",
  },
  {
    institutionId: "hnue", year: 2027,
    sourceUrl: "https://tuyensinh.hnue.edu.vn/tin-tuc/thong-bao-ve-du-kien-phuong-an-tuyen-sinh-trinh-do-dai-hoc-hinh-thuc-dao-tao-chinh-quy-nam-2027",
    sourceStatus: "PROVISIONAL_NOTICE", reviewedOn: "2027-01-02",
    note: "Phương án dự kiến nêu các kỳ thi và điều kiện theo chương trình; chưa nhập tổ hợp, quy đổi hoặc chỉ tiêu như dữ liệu chính thức.",
  },
  {
    institutionId: "hueuni", year: 2027,
    sourceUrl: "https://tuyensinh.hueuni.edu.vn/News/Detail/thong-tin-tuyen-sinh-dai-hoc-he-chinh-quy-nam-2027-cua-dai-hoc-hue_20261231171016",
    sourceStatus: "PUBLISHED_NOTICE", reviewedOn: "2027-01-02",
    note: "Thông tin tuyển sinh hệ chính quy năm 2027 trên cổng Đại học Huế. Cần đối chiếu từng trường thành viên và chương trình trước khi nhập dữ liệu chi tiết.",
  },
];

/** Separate review queue; no writes and no mutation of the curated registry. */
export function buildAdmissionNoticeWatch2027(
  schools: readonly { id: string; name: string; portalUrl: string }[],
  notices: readonly AdmissionNotice2027[] = admissionNotices2027,
) {
  const index = new Map(schools.map(s => [s.id, s]));
  if (index.size !== schools.length) throw Error("Duplicate institution ID");
  const hosts: Record<string, string> = {
    neu: "neu.edu.vn", ctump: "ctump.edu.vn",
    hnue: "hnue.edu.vn", hueuni: "hueuni.edu.vn",
  };
  const byId = new Map<string, AdmissionNotice2027>();
  for (const notice of notices) {
    const host = hosts[notice.institutionId];
    if (!index.has(notice.institutionId) || byId.has(notice.institutionId) ||
        !host || notice.year !== 2027 ||
        !["PUBLISHED_NOTICE", "PROVISIONAL_NOTICE"].includes(notice.sourceStatus) ||
        notice.reviewedOn !== "2027-01-02") throw Error("Invalid notice identity/status");
    const url = new URL(notice.sourceUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        url.search || url.hash || url.pathname === "/" ||
        !(url.hostname === host || url.hostname.endsWith("." + host))) {
      throw Error("Invalid official notice URL");
    }
    byId.set(notice.institutionId, notice);
  }
  const rows = schools.map(s => {
    const n = byId.get(s.id);
    return {
      institutionId: s.id, institutionName: s.name, year: 2027 as const,
      sourceUrl: n?.sourceUrl ?? s.portalUrl,
      sourceStatus: n?.sourceStatus ?? "NOT_REVIEWED_IN_THIS_BATCH",
      reviewedOn: n?.reviewedOn ?? null,
      nextAction: n ? "REVIEW_NOTICE_AND_ATTACHMENTS" : "FIND_OFFICIAL_2027_NOTICE",
      note: n?.note ?? "Chưa rà soát trong đợt này; không kết luận trường chưa công bố.",
    };
  });
  return {
    scope: "DISCOVERY_ONLY" as const, year: 2027,
    registryInstitutions: schools.length, noticesLocated: byId.size,
    provisionalNotices: notices.filter(n => n.sourceStatus === "PROVISIONAL_NOTICE").length,
    publishedNotices: notices.filter(n => n.sourceStatus === "PUBLISHED_NOTICE").length,
    notReviewedInBatch: schools.length - byId.size,
    methodsPromoted: 0, eligibilityPromoted: 0,
    rows,
  };
}
