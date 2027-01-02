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
  {"institutionId":"ftu","year":2027,"sourceUrl":"https://qldt.ftu.edu.vn/thong-tin-tuyen-sinh-trinh-do-dai-hoc-hinh-thuc-dao-tao-chinh-quy-nam-2027/","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Quyết định 5888/QĐ-ĐHNT ngày 30/12/2026; cần đối chiếu toàn văn theo cơ sở và chương trình."},
  {"institutionId":"uit","year":2027,"sourceUrl":"https://tuyensinh.uit.edu.vn/2027-thong-tin-tuyen-sinh-trinh-do-dai-hoc-chinh-quy-nam-2027","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông tin chính quy kèm Quyết định 1840/QĐ-ĐHCNTT ngày 29/12/2026; không dùng thông báo đào tạo từ xa."},
  {"institutionId":"tdtu","year":2027,"sourceUrl":"https://admission.tdtu.edu.vn/dai-hoc/tuyen-sinh/phuong-thuc-tuyen-sinh-2027","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông báo phương thức 2027; tách chương trình, phân hiệu Khánh Hòa và phụ lục còn cập nhật."},
  {"institutionId":"ptit","year":2027,"sourceUrl":"https://tuyensinh.ptit.edu.vn/thong-bao-thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027/","sourceStatus":"PROVISIONAL_NOTICE","reviewedOn":"2027-01-02","note":"Thông báo ngày 31/12/2026 ghi rõ dự kiến; tách BVH và BVS, chờ đề án chi tiết."},
  {"institutionId":"haui","year":2027,"sourceUrl":"https://haui.edu.vn/tin-tuc/thong-tin-tuyen-sinh-dai-hoc-nam-2027","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông tin tuyển sinh 2027; cần rà soát điều kiện riêng từng chương trình."},
  {"institutionId":"ued","year":2027,"sourceUrl":"https://tuyensinh.ued.udn.vn/index.php/2026/12/30/thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027/","sourceStatus":"PROVISIONAL_NOTICE","reviewedOn":"2027-01-02","note":"Thông báo ngày 30/12/2026 ghi dự kiến; giữ riêng khối đào tạo giáo viên và thi năng khiếu."},
  {"institutionId":"vnuis","year":2027,"sourceUrl":"https://www.is.vnu.edu.vn/truong-quoc-te-thong-bao-thong-tin-du-kien-tuyen-sinh-dhcq-nam-2027/","sourceStatus":"PROVISIONAL_NOTICE","reviewedOn":"2027-01-02","note":"Thông tin dự kiến theo nhóm chương trình cấp bằng và liên kết quốc tế."},
  {"institutionId":"qnu","year":2027,"sourceUrl":"https://tuyensinh.qnu.edu.vn/vi/tuyen-sinh-dai-hoc-chinh-quy-2027/tb-4395-thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027-cua-truong-dai-hoc-quy-nhon-0622","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông báo 4395/TB-ĐHQN ngày 29/12/2026; chờ rà soát toàn văn về ngành, điều kiện và chi phí."},
  {"institutionId":"vnuued","year":2027,"sourceUrl":"https://www.education.vnu.edu.vn/tuyen-sinh/dai-hoc-chinh-quy/thong-tin-tuyen-sinh-trinh-do-dai-hoc-nam-2027/","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông tin chính quy 2027; tách điều kiện đào tạo giáo viên và ngoài sư phạm."},
  {"institutionId":"hvnh","year":2027,"sourceUrl":"https://hvnh.edu.vn/hvnh/vi/thong-tin-tuyen-sinh/Thong-tin-tuyen-sinh-Dai-hoc-chinh-quy-nam-2027-4201.html","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông tin chính quy năm 2027, không lấy phương án hội nghị làm quy tắc cuối."},
  {"institutionId":"usshhn","year":2027,"sourceUrl":"https://tuyensinh.ussh.edu.vn/thong-tin-tuyen-sinh-trinh-do-dai-hoc-nam-2027-cua-truong-dai-hoc-khoa-hoc-xa-hoi-va-nhan-van-dhqghn.html","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Quyết định 8355/QĐ-XHNV ngày 30/12/2026; mã xét tuyển 2027 thay đổi, không ghép tự động mã cũ."},
  {"institutionId":"ueb","year":2027,"sourceUrl":"https://ueb.edu.vn/Tin-Tuc/UEB/thong-tin-tuyen-sinh-dai-hoc-nam-2027-cua-truong-dai-hoc-kinh-te-dai-hoc-quoc-gia-ha-noi/47782","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông tin 2027; rà soát đối tượng và quy định điểm cộng trước khi chuẩn hóa."},
  {"institutionId":"ufm","year":2027,"sourceUrl":"https://fot.ufm.edu.vn/ufm-2027-du-kien-mo-5-nganh-dao-tao-moi-tuyen-sinh-9-700-chi-tieu-2343.html","sourceStatus":"PROVISIONAL_NOTICE","reviewedOn":"2027-01-02","note":"Bài trên website khoa thuộc trường ghi rõ phương án dự kiến; cần đối chiếu thông báo cấp trường."},
  {"institutionId":"hus","year":2027,"sourceUrl":"https://hus.vnu.edu.vn/thong-bao/dao-tao-tuyen-sinh/thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027-du-kien-146058","sourceStatus":"PROVISIONAL_NOTICE","reviewedOn":"2027-01-02","note":"Thông tin chính quy dự kiến; chưa nhập công thức quy đổi hoặc điều kiện chương trình."},
  {"institutionId":"uet","year":2027,"sourceUrl":"https://tuyensinh.uet.vnu.edu.vn/ban-nen-biet/thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027/","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông tin chính quy 2027; có thể được điều chỉnh theo hướng dẫn chính thức."},
  {"institutionId":"ueh","year":2027,"sourceUrl":"https://ueh.edu.vn/tuyen-sinh/dai-hoc-chinh-quy-2027-ueh-cong-bo-phuong-thuc-tuyen-sinh-dai-hoc-chinh-quy-nam-2027-nang-cao-yeu-cau-ngoai-ngu-dau-vao-79685","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Công bố phương thức chính quy khóa 53; không nhầm với văn bằng hai hoặc liên thông."},
  {"institutionId":"hust","year":2027,"sourceUrl":"https://hust.edu.vn/vi/tuyen-sinh/dai-hoc/thong-tin-tuyen-sinh-dai-hoc-nam-2027-651881.html","sourceStatus":"PROVISIONAL_NOTICE","reviewedOn":"2027-01-02","note":"Phương án dự kiến công bố ngày 01/12/2026; cần kiểm tra các điều chỉnh tiếp theo trước khi áp dụng."},
  {"institutionId":"uel","year":2027,"sourceUrl":"https://tuyensinh.uel.edu.vn/thong-tin-tuyen-sinh-dai-hoc-chinh-quy-2027/","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông báo ngày 31/12/2026; chỉ tiêu dự kiến và công thức theo từng phương thức cần đối chiếu."},
  {"institutionId":"ump","year":2027,"sourceUrl":"https://admin.ump.edu.vn/uploads/ckeditor/files/Truong/DaoTaoDaiHoc/TuyenSinh/2027/6461_31122026_Thongtintuyensinh2027.pdf","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Văn bản 6461/TTTS-ĐHYD ngày 31/12/2026, nhận diện qua văn bản trích xuất; cần kiểm tra trực quan PDF trước khi nhập số liệu."},
  {"institutionId":"vnuump","year":2027,"sourceUrl":"https://ump.vnu.edu.vn/article-thong-tin-tuyen-sinh-dai-hoc-chinh-quy-nam-2027-(hinh-thuc-dao-tao-chinh-quy)-19879-3439.html","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông tin chính quy 2027 của Trường Đại học Y Dược – ĐHQGHN; không nhầm với Đại học Y Dược TP.HCM."},
  {"institutionId":"vju","year":2027,"sourceUrl":"https://vju.ac.vn/ttts2027/","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Cổng thông tin tuyển sinh 2027, văn bản kèm công văn 2020/ĐHVN-ĐT; kiểm tra phụ lục trước khi nhập dữ liệu."},
  {"institutionId":"dthu","year":2027,"sourceUrl":"https://qao.dthu.edu.vn/post/thong-tin-tuyen-sinh-dai-hoc-cao-dang-chinh-quy-nam-2027-cua-truong-dai-hoc-dong-thap-ky-hieu-truong-spd-1927","sourceStatus":"PUBLISHED_NOTICE","reviewedOn":"2027-01-02","note":"Thông báo của Phòng Bảo đảm chất lượng; phân biệt ngành đại học, cao đẳng và ngành dự kiến tuyển mới."},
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
    ftu: "ftu.edu.vn",
    uit: "uit.edu.vn",
    tdtu: "tdtu.edu.vn",
    ptit: "ptit.edu.vn",
    haui: "haui.edu.vn",
    ued: "ued.udn.vn",
    vnuis: "is.vnu.edu.vn",
    qnu: "qnu.edu.vn",
    vnuued: "education.vnu.edu.vn",
    hvnh: "hvnh.edu.vn",
    usshhn: "ussh.edu.vn",
    ueb: "ueb.edu.vn",
    ufm: "ufm.edu.vn",
    hus: "hus.vnu.edu.vn",
    uet: "uet.vnu.edu.vn",
    ueh: "ueh.edu.vn",
    hust: "hust.edu.vn",
    uel: "uel.edu.vn",
    ump: "ump.edu.vn",
    vnuump: "ump.vnu.edu.vn",
    vju: "vju.ac.vn",
    dthu: "dthu.edu.vn",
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
      note: n?.note ?? "Chưa có thông báo được ghi nhận trong đợt này; không kết luận trường chưa công bố.",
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
