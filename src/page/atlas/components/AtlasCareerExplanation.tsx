import {useState} from 'react';
import {careerScoreBands,compareCareerWeights,type ExplorationResult} from '../../../lib/careerExplanation';
import {careerSubjectLabels,type InterestRatings} from '../../../lib/careerExploration';
import type {InterestDomainId,SchoolEvidence} from '../../../lib/atlasPersonalMatching';
type Props={result:ExplorationResult;ratings:InterestRatings;evidence:SchoolEvidence|null;onExplore:(id:InterestDomainId)=>void};
const show=(x:number|null)=>x===null?'Chưa đủ dữ liệu':x.toLocaleString('vi-VN',{maximumFractionDigits:2});
export default function AtlasCareerExplanation({result,ratings,evidence,onExplore}:Props){
 const [alternative,setAlternative]=useState(50);
 const bands=careerScoreBands(result);
 const scenario=compareCareerWeights(ratings,evidence,result,alternative);
 return <section className="cla-major-card" aria-label="Giải thích thuật toán hướng nghiệp">
 <h3>Kết quả được tính như thế nào?</h3>
 <p>CLA dùng quy tắc tính điểm minh bạch, không dùng Gemini để quyết định chỉ số này. Sở thích do bạn tự đánh giá; học lực là điểm môn cùng học kỳ ORIGO.</p>
 <div className="cla-viz-rows">
 <div><strong>1. Sở thích (I)</strong><p>Mức yêu thích từ 0–4 × 25.</p></div>
 <div><strong>2. Học lực tham khảo (A)</strong><p>Trung bình các môn liên quan × 10. Không thay điểm thiếu bằng 0.</p></div>
 <div><strong>3. Ưu tiên khám phá (P)</strong><p>P = w × I + (1 − w) × A; w là tỷ lệ sở thích bạn chọn. P làm tròn 2 chữ số.</p></div>
 </div>
 <p><strong>Ví dụ giả lập:</strong> yêu thích 3/4, Toán 8 và Tin 10, trọng số sở thích 50% → I = 75, A = 90, P = 82,5/100. Đây là chỉ số ưu tiên, không phải xác suất.</p>
 {result.weight===null?<p role="status">Bạn chưa bật kết hợp hai chiều. Hệ thống không tự xếp hạng nghề.</p>:<>
 <p><strong>Trọng số hiện tại:</strong> {result.weight}% sở thích · {100-result.weight}% học lực. {result.comparableCount}/9 nhóm đủ dữ liệu.</p>
 {bands.length?<><h4>Nhóm ưu tiên khám phá theo dữ liệu hiện tại</h4>
 <p>Chỉ xếp các nhóm đủ dữ liệu; nếu bằng điểm, giữ nguyên đồng hạng. Ba vị trí đầu có thể gồm nhiều hơn ba nhóm.</p>
 <ul>{bands.filter(b=>b.rank<=3).map(b=><li key={b.rank}><strong>Hạng {b.rank} · {show(b.score)}/100</strong>{b.rows.length>1?' · Đồng hạng':''}<ul>{b.rows.map(r=><li key={r.id}>{r.label}{' '}<button type="button" className="cla-study-jump" onClick={()=>onExplore(r.id)}>Tìm ngành và nguồn tuyển sinh</button></li>)}</ul></li>)}</ul></>:<p role="status">Cần ít nhất hai nhóm đủ cả sở thích và môn học để so sánh thứ tự.</p>}
 <details><summary>Bảng tính đầy đủ của cả chín nhóm</summary>
 <div style={{overflowX:'auto'}}><table><thead><tr><th>Nhóm</th><th>Mức tự khai</th><th>Môn học cùng kỳ</th><th>I</th><th>A</th><th>P</th></tr></thead><tbody>{result.rows.map(r=><tr key={r.id}><td>{r.label}</td><td>{r.interest===null?'Chưa khai':r.interest/25+'/4'}</td><td>{r.subjects.length?r.subjects.map(s=>careerSubjectLabels[s.code]+': '+show(s.score)).join(' · '):'Không có ánh xạ cố định'}</td><td>{show(r.interest)}</td><td>{show(r.academic)}</td><td>{show(r.preferenceIndex)}{r.preferenceIndex!==null&&<small> · {show(r.interestContribution)} + {show(r.academicContribution)} (đóng góp đã làm tròn)</small>}</td></tr>)}</tbody></table></div>
 <p>Nguồn học tập: {evidence?.termLabel??'Chưa chọn học kỳ'}. Không gán bộ môn cố định cho Giáo dục và Sáng tạo; hai nhóm vẫn có thể khám phá.</p></details>
 <details><summary>Thử thay đổi trọng số (không lưu hồ sơ)</summary>
 <label>Trọng số sở thích giả định: {alternative}%<input type="range" min={0} max={100} step={5} value={alternative} onChange={e=>setAlternative(Number(e.target.value))}/></label>
 <p>Học lực giả định: {100-alternative}% trọng số. Chỉ thay tỷ lệ kết hợp, không thay đổi điểm hoặc sở thích.</p>
 {scenario&&<><div style={{overflowX:'auto'}}><table><thead><tr><th>Nhóm</th><th>Hiện tại</th><th>Giả định</th><th>Chênh lệch</th></tr></thead><tbody>{scenario.rows.map(r=><tr key={r.id}><td>{r.label}</td><td>{show(r.before)}</td><td>{show(r.after)}</td><td>{r.delta===null?'Không tính':(r.delta>0?'+':'')+show(r.delta)}</td></tr>)}</tbody></table></div>
 {scenario.after.length>0&&<p>Nhóm ở ba vị trí đầu (giữ đồng hạng): {scenario.after.filter(b=>b.rank<=3).flatMap(b=>b.rows.map(r=>r.label)).join(' · ')}. {scenario.topThreeMembershipChanged?'Thành phần nhóm ưu tiên thay đổi.':'Thành phần nhóm ưu tiên không đổi; điểm hoặc thứ tự vẫn có thể thay đổi.'}</p>}</>}
 <p>Thử nghiệm chỉ tính trong phiên hiện tại, không lưu Firestore hoặc thay đổi hồ sơ.</p></details>
 </>}
 <details><summary>Độ tin cậy và phạm vi kiểm chứng</summary><p>CLA kiểm tra công thức, dữ liệu thiếu, đồng hạng và độ nhạy trọng số bằng hồ sơ giả lập. Kiểm tra kỹ thuật không chứng minh gợi ý đúng với học sinh thật; chưa có kết quả đối chứng độc lập được công bố cho chỉ số này.</p><p>Nhóm không đủ dữ liệu không bị kết luận là không phù hợp. Nhóm Giáo dục và Sáng tạo chưa có ánh xạ môn cố định, nên không tính P.</p></details>
 <p className="cla-source-caution"><strong>Giới hạn:</strong> SCI, MAS, CSL, GVI, BDI, FRI, CRI, kỹ năng, trải nghiệm và tài chính không được dùng để tính P. Dữ liệu phản tư giúp bạn tự đối chiếu, không tự loại ngành. Chỉ số chưa được kiểm định như thang đo nghề nghiệp. Phiên bản {result.version}.</p>
 </section>;
}
