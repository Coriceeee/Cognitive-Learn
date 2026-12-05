import tempfile
import unittest
import sys
from pathlib import Path
import pandas as pd
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from uci_ml_comparison import prepare, split, evaluate, interval_radius, reviewed_report, MODEL_NAMES, FEATURES, build_review_template, validate_publication_review, REQUIRED_REVIEW_CHECKS, REVISION

class MLComparison(unittest.TestCase):
    def fixture(self):
        rng=np.random.default_rng(41)
        f=pd.DataFrame({'G1':rng.integers(0,21,240),'G2':rng.integers(0,21,240),'failures':rng.integers(0,4,240),'studytime':rng.integers(1,5,240),'activities':rng.choice(['yes','no'],240),'G3':rng.integers(0,21,240)})
        return pd.concat([f,f.iloc[:10]],ignore_index=True)
    def test_signature_isolation_and_determinism(self):
        f=prepare(self.fixture()); tr,ca,te,g=split(f)
        self.assertEqual(len(set(tr)|set(ca)|set(te)),len(f))
        self.assertFalse(set(g[tr]) & set(g[te])); self.assertFalse(set(g[ca]) & set(g[te])); self.assertFalse(set(g[tr]) & set(g[ca]))
        self.assertTrue(np.array_equal(te,split(f)[2]))
    def test_invalid_missing_or_range(self):
        for col,val in [('G3',21),('G2',None),('studytime',0),('activities','unknown')]:
            f=self.fixture(); f.loc[0,col]=val
            with self.assertRaises(ValueError): prepare(f)
    def test_finite_sample_quantile(self):
        self.assertEqual(interval_radius(np.arange(20)),18)
        with self.assertRaises(ValueError): interval_radius([1,2])
    def test_all_models_and_intervals(self):
        r=evaluate(self.fixture())
        self.assertEqual(set(r['metrics']),set(MODEL_NAMES))
        self.assertIn('xgb_academic',r['metrics']); self.assertIn('xgb_plus_behavior',r['metrics'])
        self.assertEqual(sum(r['counts'].values()),250)
        for m in r['metrics'].values():
            self.assertTrue(0<=m['coverage']<=1); self.assertTrue(0<=m['mean_interval_width']<=20)
        self.assertEqual(set(r['behavior_increment']),{'ridge','forest','xgb'})
        self.assertNotIn('G3',FEATURES)

    def review_fixture(self):
        report={"revision":REVISION,"subjects":[{"subject":"math","source_sha256":"a"*64},{"subject":"portuguese","source_sha256":"b"*64}]}
        payload=b"immutable aggregate report bytes"
        review=build_review_template(report,payload)
        review.update({
            "status":"APPROVED_FOR_PUBLICATION",
            "reviewer_ref":"SCHOOL_RESEARCH_SUPERVISOR_APPROVAL_2026_12_05",
            "reviewer_role":"RESEARCH_SUPERVISOR",
            "reviewed_at":"2026-12-05",
            "checks":{key:True for key in REQUIRED_REVIEW_CHECKS},
        })
        return report,payload,review

    def test_review_template_is_pending_and_never_auto_approves(self):
        report,payload,_=self.review_fixture()
        pending=build_review_template(report,payload)
        self.assertEqual(pending["status"],"PENDING")
        self.assertFalse(any(pending["checks"].values()))
        with self.assertRaisesRegex(ValueError,"explicit human approval"):
            validate_publication_review(pending,report,payload)

    def test_publication_requires_exact_hashes_and_all_human_checks(self):
        report,payload,review=self.review_fixture()
        self.assertTrue(validate_publication_review(review,report,payload))
        bad=dict(review);bad["report_sha256"]="0"*64
        with self.assertRaisesRegex(ValueError,"aggregate report hash"):
            validate_publication_review(bad,report,payload)
        bad=dict(review);bad["source_hashes"]={"math":"0"*64}
        with self.assertRaisesRegex(ValueError,"source hashes"):
            validate_publication_review(bad,report,payload)
        bad=dict(review);bad["checks"]={**review["checks"],"no_vietnamese_or_cla_effectiveness_claim":False}
        with self.assertRaisesRegex(ValueError,"checks"):
            validate_publication_review(bad,report,payload)

    def test_automated_or_untraceable_reviewer_cannot_publish(self):
        report,payload,review=self.review_fixture()
        bad=dict(review);bad["reviewer_ref"]="ChatGPT-approved"
        with self.assertRaisesRegex(ValueError,"Automated/test identities"):
            validate_publication_review(bad,report,payload)
        bad=dict(review);bad["reviewer_ref"]=""
        with self.assertRaisesRegex(ValueError,"traceable human"):
            validate_publication_review(bad,report,payload)

    def test_review_date_and_role_are_required(self):
        report,payload,review=self.review_fixture()
        bad=dict(review);bad["reviewed_at"]="not-a-date"
        with self.assertRaisesRegex(ValueError,"review date"):
            validate_publication_review(bad,report,payload)
        bad=dict(review);bad["reviewer_role"]="AUTOMATED_AGENT"
        with self.assertRaisesRegex(ValueError,"Reviewer must be"):
            validate_publication_review(bad,report,payload)

    def test_no_source_no_report(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(FileNotFoundError): reviewed_report(Path(d))

if __name__=='__main__': unittest.main()
