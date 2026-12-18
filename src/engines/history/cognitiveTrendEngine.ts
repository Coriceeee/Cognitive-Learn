import type {
  CognitiveChange,
  CognitiveDimensionCode,
  CognitiveSnapshot,
  CognitiveTrendSummary,
} from "./cognitiveHistoryTypes";


const DIMENSIONS: CognitiveDimensionCode[] = [
  "SCI",
  "MAS",
  "CSL",
  "GVI",
  "BDI",
  "FRI",
  "CRI",
];



const RISK_DIMENSIONS = new Set<CognitiveDimensionCode>([
  "GVI", "BDI", "FRI",
]);

function orientedDelta(change: CognitiveChange): number {
  return RISK_DIMENSIONS.has(change.code)
    ? -change.delta
    : change.delta;
}

function isComparablePair(
  current: CognitiveSnapshot,
  previous: CognitiveSnapshot
): boolean {
  return Boolean(
    current.studentId &&
    current.studentId === previous.studentId &&
    current.mappingVersion &&
    current.mappingVersion === previous.mappingVersion &&
    Number.isFinite(Date.parse(current.createdAt)) &&
    Number.isFinite(Date.parse(previous.createdAt)) &&
    Date.parse(current.createdAt) > Date.parse(previous.createdAt)
  );
}

function isValidScore(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 100;
}

function isComparableDimension(
  code: CognitiveDimensionCode,
  current: CognitiveSnapshot,
  previous: CognitiveSnapshot
): boolean {
  return (
    isComparablePair(current, previous) &&
    Array.isArray(current.missingDimensions) &&
    Array.isArray(previous.missingDimensions) &&
    !current.missingDimensions.includes(code) &&
    !previous.missingDimensions.includes(code) &&
    isValidScore(current[code]) &&
    isValidScore(previous[code])
  );
}

function getMagnitude(
  delta: number
): CognitiveChange["magnitude"] {

  const value = Math.abs(delta);


  if (value >= 10) {
    return "LARGE";
  }


  if (value >= 5) {
    return "MODERATE";
  }


  return "SMALL";

}



function getDirection(
  delta: number
): CognitiveChange["direction"] {

  if (delta > 2) {
    return "UP";
  }


  if (delta < -2) {
    return "DOWN";
  }


  return "STABLE";

}



// Compatibility only: no calibrated confidence.
function calculateConfidence(_changes: CognitiveChange[]) {
  return 0;
}

function getTrendStatus(
  improving: number,
  declining: number
) {




  if (
    improving > declining
  ) {

    return "IMPROVING";

  }


  if (
    declining > improving
  ) {

    return "DECLINING";

  }


  return "STABLE";

}



function buildSummary(
  status: string,
  improving: number,
  declining: number
) {

  switch (status) {

    case "ACCELERATING":

      return "Năng lực nhận thức đang tăng trưởng mạnh với nhiều chiều cải thiện.";


    case "IMPROVING":

      return `Xu hướng phát triển tích cực với ${improving} chiều chỉ số đang cải thiện.`;


    case "DECLINING":

      return `Một số chỉ số thay đổi theo hướng bất lợi với ${declining} vùng cần theo dõi.`;


    default:

      return "Hồ sơ nhận thức đang duy trì trạng thái ổn định.";

  }

}



export interface CognitiveTrendAnalysis
  extends CognitiveTrendSummary {
  comparisonAvailable: boolean;
  comparableDimensionCount: number;
  overallComparisonAvailable: boolean;
  confidenceCalibrated: false;

  strongestImprovement:
    CognitiveChange | null;


  strongestDecline:
    CognitiveChange | null;


  status:
    | "ACCELERATING"
    | "IMPROVING"
    | "DECLINING"
    | "STABLE";


  confidence: number;


  summary: string;

}





export function compareCognitiveSnapshots(
  current: CognitiveSnapshot,
  previous: CognitiveSnapshot
): CognitiveTrendAnalysis {


  const changes: CognitiveChange[] =
    DIMENSIONS.filter(code =>
      isComparableDimension(code, current, previous)
    ).map(
      (code) => {


        const currentValue =
          current[code];


        const previousValue =
          previous[code];


        const delta =
          Math.round(
            (
              currentValue -
              previousValue
            ) * 10
          ) / 10;



        return {

          code,

          previous:
            previousValue,

          current:
            currentValue,

          delta,

          direction:
            getDirection(delta),

          magnitude:
            getMagnitude(delta),

        };

      }
    );



  const improving =
    changes.filter(
      item =>
        orientedDelta(item) > 2
    );



  const declining =
    changes.filter(
      item =>
        orientedDelta(item) < -2
    );



  const stable =
    changes.filter(
      item =>
        item.direction === "STABLE"
    );



  const overallComparisonAvailable =
    isComparablePair(current, previous) &&
    current.scoreAvailable === true &&
    previous.scoreAvailable === true &&
    ["SCI", "MAS", "CSL", "CRI"].every(code =>
      isComparableDimension(
        code as CognitiveDimensionCode, current, previous
      )
    ) &&
    isValidScore(current.overallScore) &&
    isValidScore(previous.overallScore);

  const overallDelta = overallComparisonAvailable ?
    Math.round(
      (
        current.overallScore -
        previous.overallScore
      ) * 10
    ) / 10 : 0;



  const overallDirection =
    getDirection(
      overallDelta
    );



  const strongestImprovement =
    improving.length > 0
      ? [...improving].sort(
          (a, b) =>
            orientedDelta(b) - orientedDelta(a)
        )[0]
      : null;



  const strongestDecline =
    declining.length > 0
      ? [...declining].sort(
          (a, b) =>
            orientedDelta(a) - orientedDelta(b)
        )[0]
      : null;



  const status =
    getTrendStatus(
      improving.length,
      declining.length
    );



  return {

    changes,

    improving,

    declining,

    stable,


    overallDelta,


    overallDirection,


    comparisonAvailable: changes.length > 0,
    comparableDimensionCount: changes.length,
    overallComparisonAvailable,
    confidenceCalibrated: false,
    strongestImprovement,


    strongestDecline,


    status,


    confidence:
      calculateConfidence(
        changes
      ),


    summary:
      changes.length === 0
        ? "Chưa đủ dữ liệu tương thích để so sánh."
        : improving.length === declining.length &&
          improving.length > 0
        ? "Các chỉ số thay đổi theo nhiều hướng khác nhau."
        : buildSummary(
        status,
        improving.length,
        declining.length
      ),

  };

}
