const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const cache=new Map();
function load(file){
  if(cache.has(file))return cache.get(file);
  const mod={exports:{}};cache.set(file,mod.exports);
  const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  new Function('module','exports','require',code)(mod,mod.exports,name=>{
    const resolved=path.resolve(path.dirname(file),name);
    return load(resolved.endsWith('.ts')?resolved:resolved+'.ts');
  });
  return mod.exports;
}
const root=path.resolve(__dirname,'..');
const {answerPersonalLearningAdvice,answerPersonalCareerAdvice,isPersonalCareerAdviceQuestion,isPersonalLearningAdviceQuestion,isFocusLearningAdviceRequest,additionalDailyStudyHours}=load(path.join(root,'src/lib/advisorDecisionContext.ts'));
const makeState=(subjects,overrides={})=>({
  data:{terms:[{grade:'grade12',semester:'semester2',subjects}],subjects:[],currentSubjects:[],yearly:{grade10:null,grade11:null,grade12:null},updatedAt:null},
  status:'ready',source:'student_transcripts',userId:'student-A',...overrides
});
const makeContext=(transcript,extras={})=>({transcript,...extras});
const row=(subject,average,status='COMPLETE')=>({subject,average,provisional:status==='PARTIAL'?6.5:average,row:{regular:[],midterm:'',final:''},status});

test('detects Vietnamese improvement and subject-priority questions with or without accents',()=>{
  for(const q of ['Làm sao để tiến bộ hơn?','Em nên tập trung môn nào?','mon nao can cai thien','Tôi cần ưu tiên môn học nào?','Lập kế hoạch học tập cho em','Cho em lịch học tuần này'])assert.equal(isPersonalLearningAdviceQuestion(q),true);
  assert.equal(isPersonalLearningAdviceQuestion('Điểm chuẩn HUST 2026?'),false);
  for(const q of [
    'Em cần cải thiện điều gì?',
    'Điểm mạnh của em là gì?',
    'Em nên thay đổi cách học thế nào?',
    'Đánh giá tình hình học tập của mình đi',
    'Em đang tiến bộ không?',
    'Tại sao kết quả học tập của em chưa tốt?',
    'Mình cần làm gì để học tốt hơn?'
  ]) assert.equal(isPersonalLearningAdviceQuestion(q),true,q);
  for(const q of ['Em nên chọn ngành nào?','Em nên học trường nào?','Phương pháp Pomodoro là gì?']) {
    assert.equal(isPersonalLearningAdviceQuestion(q),false,q);
  }
});

test('routes profile-based school choice by named field to local career advice',()=>{
  const question='Nếu thích công nghệ thông tin dựa vào điểm của tui thì sẽ chọn dc trường nào?';
  assert.equal(isPersonalCareerAdviceQuestion(question),true);
  assert.equal(isPersonalCareerAdviceQuestion('Điểm chuẩn HUST 2026?'),false);
});

test('school-choice advice uses same-term verified marks and source-backed Atlas programmes',()=>{
  const context=makeContext(makeState([
    row('Toán',8.4),row('Vật lý',8.2),row('Tin học',9.1),row('Tiếng Anh',8.5),
    row('Hóa học',7.7),row('Ngữ văn',7.5)
  ]));
  const question='Nếu thích công nghệ thông tin dựa vào điểm của tui thì sẽ chọn dc trường nào?';
  const result=answerPersonalCareerAdvice(context,'student-A',question);
  assert.match(result.answer,/MÌNH ĐÃ ĐỐI CHIẾU HỒ SƠ ĐÃ XÁC MINH CỦA BẠN/);
  assert.match(result.answer,/ĐỐI CHIẾU TRƯỜNG CÓ NGÀNH LIÊN QUAN|CHƯA CÓ TRƯỜNG NÀO ĐỦ BẰNG CHỨNG/);
  assert.match(result.answer,/dữ liệu tuyển sinh 2026|danh mục 2026/);
  assert.match(result.answer,/điểm học bạ tham khảo|chưa có tổ hợp công bố khớp/);
  assert.match(result.answer,/Bạn dự định xét tuyển theo học bạ/);
  assert.equal(result.destination,'/atlas/vietnam');
  assert.doesNotMatch(result.answer,/CLA chưa có đủ bằng chứng để kết luận ngành\/trường phù hợp/);
});

test('routes explicit daily study-time increases into local learning advice and parses hours',()=>{
  for (const q of ['Nếu tui tăng 2 tiếng học mỗi ngày?','Nếu tăng thêm 2 giờ mỗi ngày','Mỗi ngày học thêm 1 tiếng']) {
    assert.equal(isPersonalLearningAdviceQuestion(q),true,q);
  }
  assert.equal(additionalDailyStudyHours('Nếu tui tăng 2tieng học mỗi ngày?'),2);
  assert.equal(additionalDailyStudyHours('Mỗi ngày học thêm 1,5 tiếng'),1.5);
  assert.equal(additionalDailyStudyHours('Tăng thời gian học một chút'),null);
});
test('ranks only complete subjects from the same latest semester and gives concrete next steps',()=>{
  const answer=answerPersonalLearningAdvice(makeContext(makeState([
    row('Toán',5.8),row('Vật lý',6.2),row('Hóa học',7.4),row('Ngữ văn',8.1),row('Tiếng Anh',null,'MISSING')
  ])),'student-A').answer;
  assert.match(answer,/Lớp 12 · Học kỳ II/);
  assert.match(answer,/Toán: 5\.8\/10/);
  assert.match(answer,/ưu tiên rà soát trước/);
  assert.match(answer,/KẾ HOẠCH TUẦN ĐƯỢC TÍNH TỪ DỮ LIỆU CỦA BẠN/);
  assert.match(answer,/chưa có số giờ học\/tuần đã xác minh/);
  assert.match(answer,/làm một bài kiểm tra ngắn theo chuyên đề và ghi lại nhóm lỗi/);
  assert.doesNotMatch(answer,/CLA-K08|src\/engines|UNKNOWN/);
  assert.doesNotMatch(answer,/Tiếng Anh: 0/);
});
test('does not claim a single weak subject when two subjects are nearly tied',()=>{
  const answer=answerPersonalLearningAdvice(makeContext(makeState([row('Toán',6.1),row('Vật lý',6.3),row('Hóa học',7.5)])),'student-A').answer;
  assert.match(answer,/Toán: 6\.1\/10; Vật lý: 6\.3\/10/);
  assert.match(answer,/xếp theo điểm hiện tại từ thấp lên cao/);
});
test('refuses to rank incomplete or provisional-only grades',()=>{
  const answer=answerPersonalLearningAdvice(makeContext(makeState([row('Toán',null,'PARTIAL'),row('Vật lý',null,'PARTIAL'),row('Hóa học',null,'PARTIAL')])),'student-A').answer;
  assert.match(answer,/chỉ có điểm tạm tính/);
  assert.doesNotMatch(answer,/Toán: 6\.1/);
});
test('does not fall back to an older semester when the latest semester is incomplete',()=>{
  const state=makeState([row('Toán',null,'PARTIAL'),row('Vật lý',null,'PARTIAL'),row('Hóa học',null,'PARTIAL')]);
  state.data.terms.unshift({grade:'grade11',semester:'semester2',subjects:[row('Toán',5.1),row('Vật lý',5.3),row('Hóa học',6.0)]});
  const answer=answerPersonalLearningAdvice(makeContext(state),'student-A').answer;
  assert.match(answer,/chỉ có điểm tạm tính/);
  assert.doesNotMatch(answer,/Lớp 11|Toán: 5\.1/);
});
test('legacy transcript is explicitly described as historical read-only data',()=>{
  const answer=answerPersonalLearningAdvice(makeContext(makeState([row('Toán',5.8),row('Vật lý',6.2),row('Hóa học',7.4)],{source:'legacy'})),'student-A').answer;
  assert.match(answer,/hồ sơ lịch sử ở chế độ chỉ đọc/);
});
test('blocks stale, unavailable and cross-account transcript context with specific status guidance',()=>{
  const cases=[
    [makeState([row('Toán',5),row('Vật lý',6),row('Hóa học',7)],{userId:'student-B'}),/đang xác minh dữ liệu/],
    [makeState([row('Toán',5),row('Vật lý',6),row('Hóa học',7)],{status:'syncing'}),/đang được tải hoặc xác minh/],
    [makeState([row('Toán',5),row('Vật lý',6),row('Hóa học',7)],{status:'error'}),/chưa đọc được bảng điểm từ máy chủ/]
  ];
  for(const [state,expected] of cases){
    const answer=answerPersonalLearningAdvice(makeContext(state),'student-A').answer;
    assert.match(answer,expected);
    assert.doesNotMatch(answer,/Toán: 5/);
  }
});
test('weekly hours and completion rate drive the actual schedule allocation',()=>{
  const transcript=makeState([row('Toán',5.8),row('Vật lý',6.2),row('Hóa học',7.4),row('Ngữ văn',8.1)]);
  const context=makeContext(transcript,{
    hasProfile:true,loading:false,syncing:false,
    profile:{studyHoursPerWeek:10,practiceTestsPerWeek:2,planCompletionRate:40,motivationLevel:30,learningStrategy:35,targetMajor:'CNTT'},
    dynamicState:{scope:'student',behavior:{hours:10,practice:2,completion:40,motivation:30}}
  });
  const answer=answerPersonalLearningAdvice(context,'student-A').answer;
  assert.match(answer,/10\.0 giờ\/tuần/);
  assert.match(answer,/7\.5 giờ\/tuần/);
  assert.match(answer,/Toán: 5\.8\/10 · khoảng 3\.7 giờ mỗi tuần/);
  assert.match(answer,/Vật lý: 6\.2\/10 · khoảng 3\.0 giờ mỗi tuần/);
  assert.match(answer,/Hóa học: 7\.4\/10 · khoảng 0\.8 giờ mỗi tuần/);
  assert.match(answer,/hoàn thành kế hoạch hiện ghi nhận 40%/);
  assert.match(answer,/2\.0 bài thi thử\/tuần/);
  assert.match(answer,/động lực tự báo cáo là 30\/100/);
  assert.match(answer,/chiến lược học tập tự báo cáo là 35\/100/);
  assert.match(answer,/CNTT/);
});

test('question-aware answers use verified transcript data to identify strengths and improvement priorities',()=>{
  const context=makeContext(makeState([row('Toán',5.8),row('Vật lý',6.2),row('Hóa học',8.7),row('Ngữ văn',8.1)]));
  const improve=answerPersonalLearningAdvice(context,'student-A',{question:'Em cần cải thiện điều gì?'}).answer;
  const strengths=answerPersonalLearningAdvice(context,'student-A',{question:'Điểm mạnh của em là gì?'}).answer;
  const causes=answerPersonalLearningAdvice(context,'student-A',{question:'Tại sao kết quả học tập của em chưa tốt?'}).answer;
  assert.match(improve,/ĐIỀU NÊN CẢI THIỆN TRƯỚC: Toán 5\.8\/10 · Vật lý 6\.2\/10/);
  assert.match(strengths,/ĐIỂM MẠNH THEO BẢNG ĐIỂM: Hóa học 8\.7\/10 · Ngữ văn 8\.1\/10/);
  assert.match(causes,/không tự chứng minh vì sao kết quả xảy ra/);
});

test('profile-only advice still uses verified Seed behavior when transcript is absent',()=>{
  const context=makeContext(null,{
    hasProfile:true,loading:false,syncing:false,
    profile:{studyHoursPerWeek:8,practiceTestsPerWeek:1,planCompletionRate:35,motivationLevel:30,taskAbandonmentRate:60,contextSwitchRate:65,learningStrategy:40},
    dynamicState:{scope:'student',behavior:{hours:8,practice:1,completion:35,motivation:30}}
  });
  const answer=answerPersonalLearningAdvice(context,'student-A',{question:'Em cần cải thiện điều gì?'}).answer;
  assert.match(answer,/Tỷ lệ hoàn thành kế hoạch: 35%/);
  assert.match(answer,/Tỷ lệ bỏ dở nhiệm vụ tự báo cáo: 60%/);
  assert.match(answer,/Tần suất chuyển ngữ cảnh tự báo cáo: 65%/);
  assert.match(answer,/chia nhiệm vụ thành phiên ngắn/);
  assert.match(answer,/Chưa có bảng điểm đã xác minh/);
  assert.doesNotMatch(answer,/Toán: 5/);
});

test('daily study-time scenario reports the weekly increase without promising score gains',()=>{
  const context=makeContext(makeState([row('Toán',5.8),row('Vật lý',6.2),row('Hóa học',7.4)]),{
    hasProfile:true,loading:false,syncing:false,
    profile:{studyHoursPerWeek:10,practiceTestsPerWeek:2,planCompletionRate:40,motivationLevel:30},
    dynamicState:{scope:'student',behavior:{hours:10,practice:2,completion:40,motivation:30}}
  });
  const answer=answerPersonalLearningAdvice(context,'student-A',{additionalDailyHours:2}).answer;
  assert.match(answer,/tăng thêm 2\.0 giờ\/ngày tương đương \+14\.0 giờ\/tuần/);
  assert.match(answer,/quỹ hiện tại là 10\.0 giờ\/tuần, tổng theo giả định sẽ là 24\.0 giờ\/tuần/);
  assert.match(answer,/không nên tăng ngay toàn bộ mức này/);
  assert.match(answer,/Không thể kết luận điểm sẽ tăng bao nhiêu chỉ từ số giờ học/);
  assert.doesNotMatch(answer,/điểm chắc chắn tăng|dự báo điểm tăng/);
});

test('daily study-time scenario remains useful when transcript or baseline hours are unavailable',()=>{
  const answer=answerPersonalLearningAdvice(null,'student-A',{additionalDailyHours:2}).answer;
  assert.match(answer,/\+14\.0 giờ\/tuần/);
  assert.match(answer,/không dự báo mức tăng điểm/);
  assert.match(answer,/chưa thể lập kế hoạch cá nhân/);
});
test('a recorded zero-hour week does not silently create a timetable',()=>{
  const context=makeContext(makeState([row('Toán',5.8),row('Vật lý',6.2)]),{
    hasProfile:true,loading:false,syncing:false,
    profile:{studyHoursPerWeek:0,practiceTestsPerWeek:0,planCompletionRate:0,motivationLevel:0},
    dynamicState:{scope:'student',behavior:{hours:0,practice:0,completion:0,motivation:0}}
  });
  const answer=answerPersonalLearningAdvice(context,'student-A').answer;
  assert.match(answer,/ghi nhận 0 giờ học\/tuần/);
  assert.doesNotMatch(answer,/khoảng \d+\.\d giờ mỗi tuần/);
});
test('missing study-hour measurement never invents hours or sessions',()=>{
  const answer=answerPersonalLearningAdvice(makeContext(makeState([row('Toán',5.8),row('Vật lý',6.2)])),'student-A').answer;
  assert.match(answer,/chưa có số giờ học\/tuần đã xác minh/);
  assert.doesNotMatch(answer,/buổi\/tuần|\d+\.\d giờ mỗi tuần/);
});
test('previous-term subject changes are reported from the transcript rather than guessed',()=>{
  const transcript=makeState([row('Toán',5.8),row('Vật lý',6.2),row('Hóa học',7.4)]);
  transcript.data.terms.unshift({grade:'grade11',semester:'semester2',subjects:[row('Toán',6.3),row('Vật lý',6.0),row('Hóa học',7.4)]});
  const answer=answerPersonalLearningAdvice(makeContext(transcript),'student-A').answer;
  assert.match(answer,/Toán giảm 0\.5 điểm/);
  assert.match(answer,/Vật lý tăng 0\.2 điểm/);
});
test('verified temporal completion trend also adjusts the weekly workload',()=>{
  const context=makeContext(makeState([row('Toán',5.8),row('Vật lý',6.2),row('Hóa học',7.4)]),{
    hasProfile:true,loading:false,syncing:false,
    profile:{studyHoursPerWeek:8,practiceTestsPerWeek:0,planCompletionRate:75,motivationLevel:60},
    dynamicState:{scope:'student',behavior:{hours:8,practice:0,completion:75,motivation:60}},
    temporalReport:{status:'DESCRIPTIVE',series:[{metric:'planCompletionRate',status:'DESCRIPTIVE',delta:-12.5,spanDays:14}]}
  });
  const answer=answerPersonalLearningAdvice(context,'student-A').answer;
  assert.match(answer,/8\.0 giờ\/tuần/);
  assert.match(answer,/6\.8 giờ\/tuần/);
  assert.match(answer,/tỷ lệ hoàn thành giảm 12\.5 điểm/);
});
test('measured cognitive proxies adapt the plan but remain explicitly labelled as proxies',()=>{
  const context=makeContext(makeState([row('Toán',5.8),row('Vật lý',6.2)]),{
    cognitive:{scoreAvailable:true,missingDimensions:[],SCI:45,CSL:50,GVI:70,FRI:65,dimensions:[
      {code:'SCI',available:true},{code:'CSL',available:true},{code:'GVI',available:true},{code:'FRI',available:true}
    ]}
  });
  const answer=answerPersonalLearningAdvice(context,'student-A').answer;
  assert.match(answer,/SCI proxy \(45\/100\)/);
  assert.match(answer,/CSL proxy \(50\/100\)/);
  assert.match(answer,/GVI proxy \(70\/100\)/);
  assert.match(answer,/FRI proxy \(65\/100\)/);
  assert.match(answer,/quy tắc lập kế hoạch thử nghiệm/);
});
test('chat offers a personal plan entry point and keeps plan follow-ups local',()=>{
  const chat=readFileSync(path.join(root,'src/components/common/FloatingAdvisorChat.tsx'),'utf8');
  const suggestions=readFileSync(path.join(root,'src/lib/advisorChatPolicy.ts'),'utf8');
  assert.match(suggestions,/Lập kế hoạch học tập theo dữ liệu của tôi/);
  assert.match(chat,/privateIntent: "learning"/);
  assert.match(chat,/previousPrivate === "learning" && privateFollowup/);
  assert.match(chat,/không gửi sang Gemini/);
});
test('chat reads optional verified context and handles personal advice locally before Gemini',()=>{
  const chat=readFileSync(path.join(root,'src/components/common/FloatingAdvisorChat.tsx'),'utf8');
  const provider=readFileSync(path.join(root,'src/page/seed/hooks/StudentProfileProvider.tsx'),'utf8');
  assert.match(chat,/useOptionalVerifiedStudentProfile/);
  assert.match(chat,/additionalDailyHours: additionalDailyStudyHours\(message\)/);
  assert.match(chat,/question: message/);
  assert.match(chat,/Trợ lý học tập, hướng nghiệp và tuyển sinh/);
  assert.match(chat,/không gửi sang Gemini/);
  assert.match(chat,/answerPersonalLearningAdvice\(studentContext, ownerUid/);
  const localAdviceIndex = chat.indexOf('answerPersonalLearningAdvice(studentContext');
  const remoteGeminiIndex = chat.indexOf('fetch(`${getClaApiBaseUrl()}/api/gemini-chat');
  assert.ok(localAdviceIndex >= 0 && remoteGeminiIndex >= 0 && localAdviceIndex < remoteGeminiIndex,
    "Personal learning advice must be answered locally before any remote Gemini request.");
  assert.match(provider,/useStudentTranscript\(\)/);
  assert.match(provider,/useOptionalVerifiedStudentProfile/);
  const api=readFileSync(path.join(root,'api/gemini-chat.ts'),'utf8');
  assert.match(api,/trợ lý học tập và định hướng/);
  assert.match(api,/không từ chối chỉ vì câu hỏi không nằm trong kho nguồn tuyển sinh/);
  assert.match(api,/Request này không chứa học bạ hay dữ liệu hành vi/);
  const chatStyles=readFileSync(path.join(root,'src/styles/22-cla-chat-readability.css'),'utf8');
  assert.match(chatStyles,/white-space: pre-wrap/);
  assert.match(chat,/body: JSON\.stringify\(\{ version: 1, message, history: past, pageContext \}\)/);
});

test('detects conversational requests to focus more on the weakest subject',()=>{
  for(const q of ['Nếu môn này tập trung hơn kiểu vậy','Tăng thời gian cho môn yếu nhất','Dành thêm thời gian cho môn này']) {
    assert.equal(isFocusLearningAdviceRequest(q),true,q);
    assert.equal(isPersonalLearningAdviceQuestion(q),true,q);
  }
  assert.equal(isFocusLearningAdviceRequest('Giải thích điểm chuẩn HUST'),false);
});
test('focused-subject scenario reallocates the same verified weekly hours toward the weakest subject',()=>{
  const transcript=makeState([row('Toán',5.8),row('Vật lý',6.2),row('Hóa học',7.4),row('Ngữ văn',8.1)]);
  const context=makeContext(transcript,{
    hasProfile:true,loading:false,syncing:false,
    profile:{studyHoursPerWeek:10,practiceTestsPerWeek:2,planCompletionRate:40,motivationLevel:30},
    dynamicState:{scope:'student',behavior:{hours:10,practice:2,completion:40,motivation:30}}
  });
  const base=answerPersonalLearningAdvice(context,'student-A').answer;
  const focused=answerPersonalLearningAdvice(context,'student-A',{focusLowestSubject:true}).answer;
  assert.match(base,/Toán: 5\.8\/10 · khoảng 3\.7 giờ/);
  assert.match(focused,/Toán: 5\.8\/10 · khoảng 4\.4 giờ/);
  assert.match(focused,/Vật lý: 6\.2\/10 · khoảng 2\.4 giờ/);
  assert.match(focused,/Hóa học: 7\.4\/10 · khoảng 0\.7 giờ/);
  assert.match(focused,/cùng quỹ 7\.5 giờ\/tuần/);
  assert.match(focused,/không phải hiệu quả can thiệp đã được kiểm định/);
});
test('focused-subject scenario never invents a timetable when weekly hours are missing',()=>{
  const context=makeContext(makeState([row('Toán',5.8),row('Vật lý',6.2)]));
  const focused=answerPersonalLearningAdvice(context,'student-A',{focusLowestSubject:true}).answer;
  assert.match(focused,/môn có điểm thấp nhất/);
  assert.match(focused,/chưa có số giờ học\/tuần đã xác minh/);
  assert.doesNotMatch(focused,/khoảng \d+\.\d giờ mỗi tuần/);
});

test('career questions are handled as personal guidance, while specific admissions facts stay source-gated',()=>{
  for(const q of ['Tôi nên chọn ngành học như thế nào?','Em nên chọn ngành nào?','Ngành nào phù hợp với tôi?','Tư vấn hướng nghiệp cho em']) {
    assert.equal(isPersonalCareerAdviceQuestion(q),true,q);
    assert.equal(isPersonalLearningAdviceQuestion(q),false,q);
  }
  for(const q of ['Điểm chuẩn ngành CNTT năm 2026?','Học phí ngành Y khoa?','Mã ngành Khoa học dữ liệu là gì?']) {
    assert.equal(isPersonalCareerAdviceQuestion(q),false,q);
  }
});

test('career advice cites this student profile, same-term transcript evidence and explains limits',()=>{
  const context=makeContext(makeState([
    row('Toán',8.5),row('Tin học',9.2),row('Vật lý',7.8),row('Hóa học',7.4),
    row('Sinh học',8.0),row('Ngữ văn',7.6),row('Tiếng Anh',8.1),
    row('Lịch sử',7.2),row('Địa lý',7.5)
  ]),{
    hasProfile:true,loading:false,syncing:false,isAdminPreview:false,
    profile:{targetMajor:'Khoa học dữ liệu / Trí tuệ nhân tạo',targetUniversity:'UIT'},
    dynamicState:{
      scope:'student',
      academic:{gpa10:8.1,gpa11:8.3,gpa12:null,overall:8.2},
      behavior:{hours:8,practice:2,completion:75,motivation:70},
      cognitive:{SCI:72,MAS:65,CSL:58}
    }
  });
  const answer=answerPersonalCareerAdvice(context,'student-A','Tôi nên chọn ngành học như thế nào?').answer;
  assert.match(answer,/Mục tiêu đang lưu trong ORIGO: ngành Khoa học dữ liệu \/ Trí tuệ nhân tạo · trường UIT/);
  assert.match(answer,/Lớp 10 8\.10\/10 · Lớp 11 8\.30\/10/);
  assert.match(answer,/Tin học 9\.2\/10 · Toán 8\.5\/10/);
  assert.match(answer,/Lập trình, dữ liệu và công nghệ số/);
  assert.match(answer,/Khoa học dữ liệu/);
  assert.match(answer,/SCI 72\/100 · MAS 65\/100 · CSL 58\/100/);
  assert.match(answer,/proxy thử nghiệm/);
  assert.match(answer,/chưa có dữ liệu đã xác minh về sở thích nghề nghiệp/i);
  assert.match(answer,/bạn thích hoạt động nào nhất/);
  assert.doesNotMatch(answer,/điểm phù hợp nghề nghiệp|xác suất phù hợp|xác suất đỗ/);
  assert.doesNotMatch(answer,/student-A|UIT.*xác suất/);
});

test('career advice incorporates structured self-reported activities, skills, values and experience without scoring fit',()=>{
  const context=makeContext(makeState([row('Toán',8.5),row('Tin học',9.2)]),{
    hasProfile:true,loading:false,syncing:false,
    profile:{targetMajor:'Khoa học dữ liệu'},
    dynamicState:{scope:'student',academic:{},behavior:{},cognitive:{}},
    careerExploration:{
      ratings:{},conditionAnswers:{},combineWithAcademic:false,interestWeight:50,
      activities:['analyze','help'],skills:{problemSolving:4,communication:3},
      values:['impact','learning'],workPreferences:['teamwork','data'],
      experienceSummary:'Tham gia câu lạc bộ và làm dự án phân tích dữ liệu.',
      evidenceSummary:'Có sản phẩm demo và phản hồi của giáo viên.',
    },
    careerExplorationStatus:'ready',
  });
  const answer=answerPersonalCareerAdvice(context,'student-A','Tôi nên chọn ngành học như thế nào?').answer;
  assert.match(answer,/Phân tích dữ liệu và tìm quy luật/);
  assert.match(answer,/Hỗ trợ, chăm sóc hoặc giải quyết vấn đề cho người khác/);
  assert.match(answer,/Giải quyết vấn đề 4\/4/);
  assert.match(answer,/Tạo tác động tích cực cho xã hội/);
  assert.match(answer,/Làm việc cùng đội nhóm/);
  assert.match(answer,/Tham gia câu lạc bộ và làm dự án phân tích dữ liệu/);
  assert.match(answer,/Có sản phẩm demo và phản hồi của giáo viên/);
  assert.match(answer,/dữ liệu tự khai/);
  assert.match(answer,/không kết luận nghề phù hợp duy nhất hay xác suất thành công/);
  assert.doesNotMatch(answer,/xác suất thành công\\s*(?:là|:|=)\\s*\\d/i);
});

test('career advice never treats demo, admin-preview or another account transcript as this learner evidence',()=>{
  const base=makeContext(makeState([row('Toán',9),row('Tin học',10)]),{
    hasProfile:true,loading:false,syncing:false,
    profile:{targetMajor:'CNTT'},
    dynamicState:{scope:'student',academic:{},behavior:{},cognitive:{}}
  });
  const demo=answerPersonalCareerAdvice({...base,dynamicState:{scope:'demo'}},'student-A','Chọn ngành nào?').answer;
  assert.match(demo,/DEMO/);
  assert.doesNotMatch(demo,/Toán 9/);
  const admin=answerPersonalCareerAdvice({...base,isAdminPreview:true},'student-A','Chọn ngành nào?').answer;
  assert.match(admin,/quản trị viên/);
  assert.doesNotMatch(admin,/Toán 9/);
  const cross=answerPersonalCareerAdvice(makeContext(makeState([row('Toán',9),row('Tin học',10)],{userId:'student-B'})), 'student-A','Chọn ngành nào?').answer;
  assert.match(cross,/chưa có hồ sơ ORIGO hoặc học bạ đã xác minh/);
  assert.doesNotMatch(cross,/Toán 9/);
});

test('career advice uses latest available term only and does not infer strengths from provisional or stale marks',()=>{
  const state=makeState([row('Toán',null,'PARTIAL'),row('Tin học',null,'PARTIAL')]);
  state.data.terms.unshift({grade:'grade11',semester:'semester2',subjects:[row('Toán',9),row('Tin học',9.5)]});
  const context=makeContext(state,{hasProfile:true,loading:false,syncing:false,profile:{targetMajor:'CNTT'},dynamicState:{scope:'student',academic:{},behavior:{},cognitive:{}}});
  const answer=answerPersonalCareerAdvice(context,'student-A','Tôi nên chọn ngành học như thế nào?').answer;
  assert.match(answer,/học kỳ gần nhất có dữ liệu là Lớp 12 · Học kỳ II/);
  assert.match(answer,/chỉ có điểm tạm tính/);
  assert.doesNotMatch(answer,/Lớp 11|Toán 9\.0|Tin học 9\.5/);
});

test('floating assistant routes career guidance locally before Gemini and does not transmit student profile data',()=>{
  const chat=readFileSync(path.join(root,'src/components/common/FloatingAdvisorChat.tsx'),'utf8');
  assert.match(chat,/isPersonalCareerAdviceQuestion\(message\)/);
  assert.match(chat,/loadCareerExplorationProfile\(ownerUid\)/);
  assert.match(chat,/answerPersonalCareerAdvice\(\{/);
  assert.match(chat,/careerExploration:savedCareerProfile\.profile/);
  assert.match(chat,/careerExplorationStatus:savedCareerProfile\.status/);
  const localIndex=chat.indexOf('answerPersonalCareerAdvice({');
  const remoteIndex=chat.indexOf('fetch(`${getClaApiBaseUrl()}/api/gemini-chat');
  assert.ok(localIndex>=0&&remoteIndex>=0&&localIndex<remoteIndex);
  assert.match(chat,/privateIntent: "career"/);
  assert.match(chat,/no student profile is sent to Gemini/i);
  assert.match(chat,/body: JSON\.stringify\(\{ version: 1, message, history: past, pageContext \}\)/);
});
