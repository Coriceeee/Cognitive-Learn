import AtlasCareerExplanation from './AtlasCareerExplanation';
import { MetricBar } from '../../../components/common/charts/AnalyticCharts';
import { useEffect, useRef, useState } from 'react';
import {
  exploreCareer, buildCareerExplorationReflection, careerSubjectLabels, careerActivityOptions, careerSkillOptions, careerValueOptions,
  careerWorkPreferenceOptions, type InterestRatings, type CareerConditionAnswers, type CareerConditionAnswer,
  type CareerExplorationProfile, type CareerActivityId, type CareerSkillId, type CareerSkillRatings,
  type CareerValueId, type CareerWorkPreferenceId,
} from '../../../lib/careerExploration';
import { loadCareerExplorationProfile, saveCareerExplorationProfile, watchCareerExplorationProfile } from '../../../lib/careerExplorationRepository';
import type { InterestDomainId, SchoolEvidence } from '../../../lib/atlasPersonalMatching';

type Props = {
  uid: string;
  evidence: SchoolEvidence | null;
  activities: CareerActivityId[];
  activitiesDirty: boolean;
  onActivitiesLoaded: (activities: CareerActivityId[], force?: boolean) => void;
  onActivitiesSaved: () => void;
  onExplore: (domain: InterestDomainId) => void;
};
type StorageStatus = 'loading' | 'syncing' | 'empty' | 'ready' | 'error';
const skillRatingLabels = ['Chưa thể hiện / chưa có cơ hội', 'Đang làm quen', 'Có thể thực hiện khi được hướng dẫn', 'Có thể tự thực hiện', 'Có thể hướng dẫn người khác'];

function friendlyCareerError(value: unknown): string {
  const detail = value && typeof value === 'object' ? value as {code?: unknown;message?: unknown} : {};
  const message = typeof value === 'string' ? value : typeof detail.message === 'string' ? detail.message : '';
  if (detail.code === 'permission-denied' || /permission|unauthorized/i.test(message)) return 'Tài khoản chưa có quyền truy cập hồ sơ hướng nghiệp. Dữ liệu chưa được xác nhận lưu.';
  if (message.includes('thiết bị khác')) return 'Hồ sơ đã thay đổi trên thiết bị khác. Hãy tải bản mới nhất trước khi lưu lại.';
  if (/network|offline|unavailable/i.test(message)) return 'Không kết nối được máy chủ. Hãy kiểm tra mạng và thử lại.';
  return 'Không thể xác nhận hồ sơ hướng nghiệp. Hãy thử lại; hệ thống chưa xác nhận dữ liệu đã lưu.';
}

function toggleSelection<T extends string>(current: T[], value: T, checked: boolean, max: number): T[] {
  if (checked) return current.includes(value) || current.length >= max ? current : [...current, value];
  return current.filter(item => item !== value);
}

export default function AtlasCareerExploration({ uid, evidence, activities, activitiesDirty, onActivitiesLoaded, onActivitiesSaved, onExplore }: Props) {
  const [ratings, setRatings] = useState<InterestRatings>({});
  const [conditionAnswers, setConditionAnswers] = useState<CareerConditionAnswers>({});
  const [combine, setCombine] = useState(false);
  const [weight, setWeight] = useState(50);
  const [skills, setSkills] = useState<CareerSkillRatings>({});
  const [values, setValues] = useState<CareerValueId[]>([]);
  const [workPreferences, setWorkPreferences] = useState<CareerWorkPreferenceId[]>([]);
  const [experienceSummary, setExperienceSummary] = useState('');
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [storageStatus, setStorageStatus] = useState<StorageStatus>('loading');
  const revisionRef = useRef(0);
  const generation = useRef(0);
  const dirtyRef = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [remoteChanged, setRemoteChanged] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function markDirty() {
    dirtyRef.current = true;
    setDirty(true);
    setNotice('');
  }

  function applyProfile(profile: CareerExplorationProfile, nextRevision: number, status: 'empty' | 'ready', forceActivities = false) {
    setRatings({ ...profile.ratings });
    setConditionAnswers({ ...profile.conditionAnswers });
    setCombine(profile.combineWithAcademic);
    setWeight(profile.interestWeight);
    onActivitiesLoaded([...profile.activities], forceActivities);
    setSkills({ ...profile.skills });
    setValues([...profile.values]);
    setWorkPreferences([...profile.workPreferences]);
    setExperienceSummary(profile.experienceSummary);
    setEvidenceSummary(profile.evidenceSummary);
    revisionRef.current = nextRevision;
    dirtyRef.current = false;
    setDirty(false);
    setRemoteChanged(false);
    setStorageStatus(status);
    setError('');
  }

  useEffect(() => {
    const current = ++generation.current;
    dirtyRef.current = false;
    setDirty(false);
    setRemoteChanged(false);
    setStorageStatus('loading');
    setError('');
    setNotice('');
    const stop = watchCareerExplorationProfile(uid, state => {
      if (current !== generation.current) return;
      if (state.status === 'syncing') {
        if (!dirtyRef.current) setStorageStatus('syncing');
        return;
      }
      if (state.status === 'error') {
        setError(friendlyCareerError(state.message));
        if (!dirtyRef.current) setStorageStatus('error');
        return;
      }
      if (dirtyRef.current) {
        if (state.revision !== revisionRef.current) setRemoteChanged(true);
        return;
      }
      applyProfile(state.profile, state.revision, state.status);
    });
    return () => {
      generation.current++;
      stop();
    };
  }, [uid]);

  useEffect(() => {
    if (!activitiesDirty || !['empty', 'ready'].includes(storageStatus)) return;
    dirtyRef.current = true;
    setDirty(true);
    setNotice('');
  }, [activitiesDirty, storageStatus]);

  async function save() {
    if (saving || !uid || !['empty', 'ready'].includes(storageStatus)) return;
    const current = generation.current;
    setSaving(true);
    setError('');
    setNotice('');
    const profile: CareerExplorationProfile = {
      ratings: { ...ratings },
      conditionAnswers: { ...conditionAnswers },
      combineWithAcademic: combine,
      interestWeight: weight,
      activities: [...activities],
      skills: { ...skills },
      values: [...values],
      workPreferences: [...workPreferences],
      experienceSummary,
      evidenceSummary,
    };
    try {
      const nextRevision = await saveCareerExplorationProfile(uid, profile, revisionRef.current);
      if (current !== generation.current) return;
      revisionRef.current = nextRevision;
      dirtyRef.current = false;
      setDirty(false);
      setRemoteChanged(false);
      setStorageStatus('ready');
      onActivitiesSaved();
      setNotice('Đã lưu hồ sơ hướng nghiệp cá nhân vào Firestore theo tài khoản của bạn.');
    } catch (reason) {
      if (current === generation.current) {
        const message = reason instanceof Error ? reason.message : 'Không lưu được hồ sơ hướng nghiệp.';
        setError(friendlyCareerError(message));
        if (message.includes('thiết bị khác')) setRemoteChanged(true);
      }
    } finally {
      if (current === generation.current) setSaving(false);
    }
  }

  async function reloadLatest() {
    if (!uid) return;
    const current = generation.current;
    setStorageStatus('loading');
    setError('');
    setNotice('');
    try {
      const loaded = await loadCareerExplorationProfile(uid);
      if (current !== generation.current) return;
      if (loaded.status === 'unavailable') {
        setStorageStatus('error');
        setError('Chưa có quyền đọc hồ sơ hướng nghiệp từ Firestore.');
        return;
      }
      applyProfile(loaded.profile, loaded.revision, loaded.status, true);
    } catch (reason) {
      if (current === generation.current) {
        setStorageStatus('error');
        setError(friendlyCareerError(reason));
      }
    }
  }

  function updateRating(domain: InterestDomainId, value: string) {
    setRatings(previous => {
      const next = { ...previous };
      if (value === '') delete next[domain];
      else next[domain] = Number(value);
      return next;
    });
    markDirty();
  }

  function updateCondition(domain: InterestDomainId, slot: 'first' | 'second', value: string) {
    setConditionAnswers(previous => {
      const next: CareerConditionAnswers = { ...previous };
      const pair = { ...(next[domain] ?? {}) };
      if (value === '') delete pair[slot];
      else pair[slot] = value as CareerConditionAnswer;
      if (Object.keys(pair).length) next[domain] = pair;
      else delete next[domain];
      return next;
    });
    markDirty();
  }

  function updateSkill(skill: CareerSkillId, value: string) {
    setSkills(previous => {
      const next = { ...previous };
      if (value === '') delete next[skill];
      else next[skill] = Number(value);
      return next;
    });
    markDirty();
  }

  const profileSnapshot: CareerExplorationProfile = {
    ratings, conditionAnswers, combineWithAcademic: combine, interestWeight: weight,
    activities, skills, values, workPreferences, experienceSummary, evidenceSummary,
  };
  const reflection = buildCareerExplorationReflection(profileSnapshot);
  const result = exploreCareer(ratings, evidence, combine ? weight : null);
  const statusText = storageStatus === 'ready'
    ? 'Đã tải hồ sơ đã lưu từ Firestore.'
    : storageStatus === 'empty'
      ? 'Chưa có hồ sơ hướng nghiệp được lưu. Bạn có thể bắt đầu ngay.'
      : storageStatus === 'error'
        ? 'Không thể xác minh dữ liệu đã lưu; không có bản lưu cục bộ thay thế.'
        : storageStatus === 'syncing'
          ? 'Đang chờ Firestore xác nhận dữ liệu…'
          : 'Đang tải hồ sơ hướng nghiệp…';

  return (
    <details className="cla-major-card cla-career-profile" id="atlas-career-exploration">
      <summary>Hồ sơ hướng nghiệp cá nhân</summary>
      <p>Phần này không bắt buộc. Bạn có thể chỉ chọn hoạt động ở phía trên để tìm ngành ngay, hoặc bổ sung sở thích, kỹ năng và trải nghiệm khi cần. Các câu trả lời là tự nhận xét, không phải bài trắc nghiệm tâm lý. Thông tin bạn tự khai được lưu vào hồ sơ của bạn; chức năng này không gọi Gemini và dữ liệu trong biểu mẫu không được gửi sang Gemini.</p>
      <p>{evidence ? 'Nguồn học tập: ' + evidence.termLabel + ' · ' + (evidence.source === 'legacy' ? 'hồ sơ cũ đã đối soát' : 'bảng điểm học tập') : 'Chưa bật bảng điểm; bạn vẫn có thể hoàn thiện hồ sơ sở thích và trải nghiệm.'}</p>
      <p role="status">{statusText}</p>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {dirty && <p role="status">Bạn có thay đổi chưa lưu. Hãy lưu để đồng bộ trên các thiết bị.</p>}
      {remoteChanged && <div role="alert">
        <p>Hồ sơ vừa thay đổi trên thiết bị khác. Bản đang chỉnh vẫn được giữ và sẽ không ghi đè âm thầm.</p>
        <button type="button" onClick={() => void reloadLatest()}>Tải bản mới nhất</button>
      </div>}

      <section className="cla-major-card cla-career-activity-summary">
        <h3>1. Hoạt động bạn quan tâm</h3>
        <p>Hoạt động được chọn ở phần “Khám phá ngành theo hoạt động” phía trên và sẽ được lưu cùng hồ sơ khi bạn chọn Lưu.</p>
        <p>{activities.length
          ? activities.map(id => careerActivityOptions.find(item => item.id === id)?.label ?? id).join(' · ')
          : 'Bạn chưa chọn hoạt động nào.'}</p>
        {activities.length > 3 && <small>Đây là các lựa chọn đã lưu từ phiên bản trước. Hãy bỏ bớt ở phần khám phá phía trên nếu muốn áp dụng giới hạn 3 hoạt động mới.</small>}
      </section>

      <section className="cla-major-card">
        <h3>2. Kỹ năng bạn tự đánh giá</h3>
        <p>Thang 0–4 là tự nhận xét hiện tại, không phải điểm năng lực đã được kiểm định.</p>
        <div className="cla-viz-rows cla-career-skill-grid">
          {careerSkillOptions.map(item => <label key={item.id}>
            {item.label}
            <select value={skills[item.id] === undefined ? '' : String(skills[item.id])}
              onChange={event => updateSkill(item.id, event.target.value)}>
              <option value="">Chưa tự đánh giá</option>
              {[0, 1, 2, 3, 4].map(value => <option value={value} key={value}>{value} — {skillRatingLabels[value]}</option>)}
            </select>
          </label>)}
        </div>
      </section>

      <section className="cla-major-card">
        <h3>3. Giá trị nghề nghiệp quan trọng</h3>
        <p>Chọn tối đa 5 điều bạn muốn ưu tiên khi cân nhắc một con đường nghề nghiệp.</p>
        <div className="cla-viz-rows">
          {careerValueOptions.map(item => <label key={item.id}>
            <input type="checkbox" checked={values.includes(item.id)}
              disabled={!values.includes(item.id) && values.length >= 5}
              onChange={event => { setValues(current => toggleSelection(current, item.id, event.target.checked, 5)); markDirty(); }} />
            {item.label}
          </label>)}
        </div>
      </section>

      <section className="cla-major-card">
        <h3>4. Môi trường làm việc bạn mong muốn</h3>
        <p>Chọn tối đa 5 đặc điểm. Đây là sở thích hiện tại và có thể thay đổi khi bạn trải nghiệm thêm.</p>
        <div className="cla-viz-rows">
          {careerWorkPreferenceOptions.map(item => <label key={item.id}>
            <input type="checkbox" checked={workPreferences.includes(item.id)}
              disabled={!workPreferences.includes(item.id) && workPreferences.length >= 5}
              onChange={event => { setWorkPreferences(current => toggleSelection(current, item.id, event.target.checked, 5)); markDirty(); }} />
            {item.label}
          </label>)}
        </div>
      </section>

      <section className="cla-major-card">
        <h3>5. Dự án, kinh nghiệm và hoạt động ngoại khóa (tùy chọn)</h3>
        <p>Chỉ cần vài câu về việc bạn đã làm. Chưa có trải nghiệm hoặc minh chứng thì để trống.</p>
        <label>Hãy mô tả dự án, câu lạc bộ, cuộc thi, hoạt động tình nguyện, công việc hoặc việc bạn từng tự làm.
          <textarea maxLength={1200} rows={4} value={experienceSummary}
            onChange={event => { setExperienceSummary(event.target.value); markDirty(); }}
            placeholder="Ví dụ: Vai trò của bạn, việc bạn trực tiếp thực hiện, sản phẩm hoặc kết quả đã tạo ra…" />
        </label>
        <label>Minh chứng bạn có thể đối chiếu
          <textarea maxLength={800} rows={3} value={evidenceSummary}
            onChange={event => { setEvidenceSummary(event.target.value); markDirty(); }}
            placeholder="Ví dụ: sản phẩm, bài viết, chứng nhận, đường dẫn portfolio hoặc phản hồi đã nhận…" />
        </label>
        <small>Không nhập mật khẩu, số giấy tờ, địa chỉ nhà, số điện thoại hoặc thông tin riêng tư của người khác.</small>
      </section>

      <section className="cla-major-card">
        <h3>6. Tổng hợp từ hồ sơ tự phản ánh</h3>
        <p>Phần này sắp xếp lại những gì bạn tự khai để giúp bạn chọn trải nghiệm tiếp theo. Đây không phải điểm phù hợp nghề nghiệp, bài trắc nghiệm hay kết luận tự động.</p>
        <div className="cla-viz-rows">
          <div>
            <strong>Hoạt động bạn quan tâm</strong>
            <p>{reflection.activities.length ? reflection.activities.map(item => item.label).join(' · ') : 'Bạn chưa chọn hoạt động nào.'}</p>
          </div>
          <div>
            <strong>Kỹ năng bạn tự đánh giá</strong>
            {reflection.skills.length
              ? <ul>{reflection.skills.map(item => <li key={item.id}>{item.label}: {item.selfRating}/4 · tự nhận xét</li>)}</ul>
              : <p>Bạn chưa tự đánh giá kỹ năng nào.</p>}
          </div>
          <div>
            <strong>Giá trị nghề nghiệp bạn ưu tiên</strong>
            <p>{reflection.values.length ? reflection.values.map(item => item.label).join(' · ') : 'Bạn chưa chọn giá trị ưu tiên.'}</p>
          </div>
          <div>
            <strong>Môi trường làm việc bạn mong muốn</strong>
            <p>{reflection.workPreferences.length ? reflection.workPreferences.map(item => item.label).join(' · ') : 'Bạn chưa chọn môi trường làm việc.'}</p>
          </div>
          <div>
            <strong>Trải nghiệm và minh chứng</strong>
            <p>{reflection.experienceProvided ? 'Đã có mô tả trải nghiệm tự khai.' : 'Chưa có mô tả trải nghiệm.'} {reflection.evidenceProvided ? 'Đã có mô tả minh chứng tự khai.' : 'Chưa có mô tả minh chứng.'} Hệ thống chưa xác minh độc lập các nội dung này.</p>
          </div>
        </div>
        {reflection.validationActions.length > 0 && <div>
          <strong>Trải nghiệm nhỏ để kiểm chứng điều bạn quan tâm</strong>
          <ul>{reflection.validationActions.map((action, index) => <li key={index}>{action}</li>)}</ul>
        </div>}
        {reflection.reflectionPrompts.length > 0 && <div>
          <strong>Câu hỏi giúp bạn suy nghĩ sâu hơn</strong>
          <ul>{reflection.reflectionPrompts.map((prompt, index) => <li key={index}>{prompt}</li>)}</ul>
        </div>}
        {(reflection.conditionAnswerCounts.yes + reflection.conditionAnswerCounts.no + reflection.conditionAnswerCounts.unsure) > 0
          && <p>Bạn đã tự đối chiếu {reflection.conditionAnswerCounts.yes} câu trả lời “Có”, {reflection.conditionAnswerCounts.no} câu “Không” và {reflection.conditionAnswerCounts.unsure} câu “Chưa chắc”. Các câu trả lời này không tự động loại bỏ bất kỳ ngành nghề nào.</p>}
      </section>

      <section className="cla-major-card">
        <h3>7. Tìm hiểu các nhóm nghề liên quan</h3>
        <p>Chín nhóm dưới đây là cách gom nhiều ngành để bạn dễ tra cứu; mỗi nhóm không phải một nghề cụ thể. Bạn có thể tự đánh giá mức quan tâm (0–4) hoặc để trống nếu chưa rõ. Nếu bật đối chiếu bảng điểm, hệ thống chỉ dùng điểm môn học trong cùng học kỳ; kết quả không phải trắc nghiệm tâm lý hay kết luận nghề phù hợp.</p>
        <label><input type="checkbox" checked={combine} onChange={event => { setCombine(event.target.checked); markDirty(); }} />
          Hiển thị chỉ số ưu tiên theo trọng số tôi chọn (chưa được kiểm chứng trên học sinh thật)
        </label>
        {combine && <>
          <label>Trọng số sở thích: {weight}% · học lực tham khảo: {100 - weight}%
            <input type="range" min="0" max="100" step="5" value={weight}
              onChange={event => { setWeight(Number(event.target.value)); markDirty(); }} />
          </label>
          <p role="status">{result.comparableCount}/9 nhóm đủ cả hai chiều; không xếp hạng các nhóm thiếu dữ liệu.</p>
          {result.comparableCount >= 2 && <p>Ưu tiên cao nhất theo trọng số bạn chọn, chỉ trong các nhóm đủ dữ liệu: {result.rows.filter(row => result.highestPreferenceIds.includes(row.id)).map(row => row.label).join('; ')}. Đây không phải kết luận nghề phù hợp nhất.</p>}
        </>}
        <AtlasCareerExplanation result={result} ratings={ratings} evidence={evidence} onExplore={onExplore}/>
        <div className="cla-viz-legend">
          <span className="is-blue">Sở thích</span><span className="is-teal">Học lực tham khảo</span>
          {combine && <span className="is-violet">Ưu tiên tự chọn</span>} · thang 100
        </div>
        <div className="cla-viz-rows">
          {result.rows.map(row => <div className="cla-viz-row" key={row.id}>
            <div>
              <h3>{row.label}</h3>
              <label>Mức yêu thích
                <select value={ratings[row.id] === undefined ? '' : String(ratings[row.id])}
                  onChange={event => updateRating(row.id, event.target.value)}>
                  <option value="">Chưa chọn</option>
                  {[0, 1, 2, 3, 4].map(value => <option value={value} key={value}>{value} — {['Không thích', 'Ít thích', 'Trung lập', 'Khá thích', 'Rất thích'][value]}</option>)}
                </select>
              </label>
            </div>
            <div className="cla-viz-pair">
              <MetricBar label={row.label + ' · Sở thích'} value={row.interest} max={100} missing="Chưa đánh giá" />
              <MetricBar label={row.label + ' · Học lực'} value={row.academic} max={100} tone="teal" missing="Chưa đủ / không áp dụng" />
              {combine && <MetricBar label={row.label + ' · Ưu tiên'} value={row.preferenceIndex} max={100} tone="violet" missing="Không tính" />}
            </div>
            <details>
              <summary>Chi tiết môn học và trải nghiệm</summary>
              <p>{row.interestExplanation}</p><p>{row.academicExplanation}</p>
              {row.subjects.length > 0
                ? <p>{row.subjects.map(subject => careerSubjectLabels[subject.code] + ': ' + (subject.score === null ? 'chưa có' : subject.score.toFixed(1))).join(' · ')}</p>
                : <p>Nhóm này quá rộng để gắn với một bộ môn học cố định.</p>}
              {combine && <p>Chỉ số ưu tiên: {row.preferenceIndex === null ? 'Không tính' : row.preferenceIndex + '/100 (sở thích ' + row.interestContribution + ' + học lực ' + row.academicContribution + ', làm tròn)'}</p>}
              <p><strong>Nhóm nghề có thể khám phá:</strong> {row.careerAreas.join(' · ')}</p>
              <p><strong>Kỹ năng nên thử:</strong> {row.skillsToExplore.join(' · ')}</p>
              <div><strong>Điều kiện cá nhân cần tự đối chiếu:</strong>
                {row.conditionChecks.map((question, index) => {
                  const slot = index === 0 ? 'first' : 'second';
                  const answer = conditionAnswers[row.id]?.[slot] ?? '';
                  return <label key={slot}>{question}
                    <select value={answer} onChange={event => updateCondition(row.id, slot, event.target.value)}>
                      <option value="">Chưa tự đối chiếu</option><option value="YES">Có</option>
                      <option value="NO">Không</option><option value="UNSURE">Chưa chắc</option>
                    </select>
                  </label>;
                })}
              </div>
              <small>Trải nghiệm gợi ý: {row.action}</small>
              <p><button type="button" className="cla-study-jump" onClick={() => onExplore(row.id)}>Tìm ngành liên quan trong Atlas</button></p>
            </details>
          </div>)}
        </div>
      </section>

      <button type="button" className="cla-study-jump"
        disabled={saving || !['empty', 'ready'].includes(storageStatus) || !dirty}
        onClick={() => void save()}>
        {saving ? 'Đang lưu…' : 'Lưu hồ sơ hướng nghiệp'}
      </button>
      <p className="cla-source-caution">
        {result.version} · {result.limitations.join(' ')}
        Hồ sơ chỉ được lưu sau khi bạn chọn Lưu. Phần khám phá này xử lý dữ liệu nội bộ và lưu theo tài khoản trong Firestore; các chức năng Gemini riêng có quy trình và thông báo quyền dữ liệu riêng.
      </p>
    </details>
  );
}