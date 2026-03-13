import type { ReactNode } from "react";
import type { ApiHealth, Grade, InsightPayload, SearchItem, SearchResponse } from "./types";

export const gradeRank: Record<Grade, number> = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
};

const gradeTone: Record<Grade, string> = {
  S: "grade-s",
  A: "grade-a",
  B: "grade-b",
  C: "grade-c",
  D: "grade-d",
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

export function formatCompact(value: number) {
  if (!Number.isFinite(value)) return "0";
  if (value >= 100000000) {
    return `${(value / 100000000).toFixed(1).replace(".0", "")}억`;
  }
  if (value >= 10000) {
    return `${(value / 10000).toFixed(1).replace(".0", "")}만`;
  }
  return numberFormatter.format(Math.round(value));
}

export function gradeAtLeast(grade: Grade, threshold: Grade) {
  return gradeRank[grade] >= gradeRank[threshold];
}

export function makeRowId(item: SearchItem) {
  return `${item.type}:${item.id}`;
}

export function sortClientItems(left: SearchItem, right: SearchItem, sort: string) {
  if (sort === "latest") {
    const leftDate = new Date(
      left.type === "channel" ? left.openedAt : left.publishedAt,
    ).getTime();
    const rightDate = new Date(
      right.type === "channel" ? right.openedAt : right.publishedAt,
    ).getTime();
    return rightDate - leftDate;
  }

  if (sort === "audience") {
    const leftAudience =
      left.type === "channel" ? left.subscribers : left.channelSubscribers;
    const rightAudience =
      right.type === "channel" ? right.subscribers : right.channelSubscribers;
    return rightAudience - leftAudience;
  }

  if (sort === "growth") {
    const leftGrade =
      left.type === "channel" ? left.grades.growth : left.performanceGrade;
    const rightGrade =
      right.type === "channel" ? right.grades.growth : right.performanceGrade;
    return gradeRank[rightGrade] - gradeRank[leftGrade];
  }

  const leftImpact = left.type === "channel" ? left.totalViews : left.views;
  const rightImpact = right.type === "channel" ? right.totalViews : right.views;
  return rightImpact - leftImpact;
}

export function pickTopSignal(items: SearchItem[]) {
  if (items.length === 0) return "결과 없음";
  return items[0].type === "channel" ? items[0].channelName : items[0].title;
}

export function compareBestGrade(items: SearchItem[]) {
  let best: Grade = "D";

  items.forEach((item) => {
    const grades =
      item.type === "channel"
        ? [item.grades.subscriber, item.grades.growth, item.grades.performance]
        : [item.contributionGrade, item.performanceGrade, item.buzzGrade];

    grades.forEach((grade) => {
      if (gradeRank[grade] > gradeRank[best]) {
        best = grade;
      }
    });
  });

  return best;
}

export function compareAverageViews(items: SearchItem[]) {
  const total = items.reduce((sum, item) => {
    return sum + (item.type === "channel" ? item.totalViews : item.views);
  }, 0);
  return items.length > 0 ? Math.round(total / items.length) : 0;
}

export function compareTotalAudience(items: SearchItem[]) {
  return items.reduce((sum, item) => {
    return sum + (item.type === "channel" ? item.subscribers : item.channelSubscribers);
  }, 0);
}

export function icon(name: string) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v5l3 2" />
        </svg>
      );
    case "spark":
      return (
        <svg {...common}>
          <path d="m6 18 4-6 3 3 5-9" />
          <path d="M18 6h2v2" />
        </svg>
      );
    case "brain":
      return (
        <svg {...common}>
          <path d="M9 8a3 3 0 1 1 6 0v1a2 2 0 0 1 2 2 2 2 0 0 1-1 1.73V14a2 2 0 0 1-2 2h-1v2" />
          <path d="M9 16H8a2 2 0 0 1-2-2v-1.27A2 2 0 0 1 5 11a2 2 0 0 1 2-2V8" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3 5 6v6c0 5 3 8 7 9 4-1 7-4 7-9V6l-7-3Z" />
        </svg>
      );
    case "play":
      return (
        <svg {...common}>
          <polygon points="8 6 18 12 8 18 8 6" />
        </svg>
      );
    case "user":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="3" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case "bookmark":
      return (
        <svg {...common}>
          <path d="M7 4h10v16l-5-3-5 3V4Z" />
        </svg>
      );
    case "help":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.1 9a3 3 0 1 1 5.8 1c0 2-3 2-3 4" />
          <path d="M12 17h.01" />
        </svg>
      );
    case "x":
      return (
        <svg {...common}>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      );
    default:
      return null;
  }
}

export function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}

export function ComparisonCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="comparison-card">
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function FeatureCard({
  iconNode,
  title,
  body,
}: {
  iconNode: ReactNode;
  title: string;
  body: ReactNode;
}) {
  return (
    <div className="feature-card">
      <div className="feature-icon">{iconNode}</div>
      <div>
        <strong>{title}</strong>
        <p className="stacked-copy">{body}</p>
      </div>
    </div>
  );
}

export function GradeBadge({ grade }: { grade: Grade }) {
  return <span className={`grade-badge ${gradeTone[grade]}`}>{grade}</span>;
}

export function StatusBanner({
  loading,
  errorMessage,
  health,
  result,
}: {
  loading: boolean;
  errorMessage: string;
  health: ApiHealth | null;
  result: SearchResponse | null;
}) {
  if (errorMessage) {
    return (
      <section className="status-banner error-banner">
        <div>
          <strong>검색 중 문제가 생겼습니다.</strong>
          <p>{errorMessage}</p>
        </div>
      </section>
    );
  }

  return (
    <section className={`status-banner ${health?.configured ? "live-banner" : "demo-banner"}`}>
      <div>
        <strong>
          {loading ? "데이터를 정리하고 있습니다." : result?.statusMessage ?? "검색 준비가 완료되었습니다."}
        </strong>
        <p>{health?.message ?? "서버 연결 상태를 확인하고 있습니다."}</p>
      </div>
      <span className="status-pill">{health?.configured ? "LIVE" : "DEMO"}</span>
    </section>
  );
}

export function GuideView({ health }: { health: ApiHealth | null }) {
  return (
    <section className="guide-grid">
      <div className="guide-card">
        <span className="guide-label">1. 연결 상태</span>
        <strong>{health?.configured ? "실시간 API 연결됨" : "API 키를 기다리는 중"}</strong>
        <p>{health?.message ?? "현재 연결 상태를 확인하고 있습니다."}</p>
      </div>

      <div className="guide-card">
        <span className="guide-label">2. 설정 파일</span>
        <strong>.env 작성</strong>
        <pre className="code-block">YOUTUBE_API_KEY=여기에_키_입력{"\n"}PORT=4174</pre>
      </div>

      <div className="guide-card">
        <span className="guide-label">3. 실행 방법</span>
        <strong>npm run dev</strong>
        <p>한 번의 명령으로 API 서버와 프론트 화면이 함께 실행됩니다.</p>
      </div>

      <div className="guide-card wide-card">
        <span className="guide-label">4. 왜 이 방식인가</span>
        <strong>YouTube Data API는 무료로 시작하기 가장 안정적인 공식 경로입니다.</strong>
        <p>
          키가 없을 때도 화면 검토와 흐름 확인이 막히지 않도록 데모 모드를 함께 넣어두었습니다.
        </p>
        <p>{health?.quotaNote}</p>
      </div>
    </section>
  );
}

export function InsightModal({
  insight,
  onClose,
}: {
  insight: InsightPayload;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="modal-label">TriAto Briefing</span>
            <h2>{insight.title}</h2>
            <p>{insight.overview}</p>
          </div>

          <button type="button" className="icon-button modal-close" onClick={onClose}>
            {icon("x")}
          </button>
        </div>

        <div className="modal-sections">
          {insight.sections.map((section) => (
            <section key={section.title} className="insight-section">
              <strong>{section.title}</strong>
              <ul>
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="modal-metrics">
          {insight.metrics.map((metric) => (
            <div key={metric.label} className="modal-metric-card">
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
