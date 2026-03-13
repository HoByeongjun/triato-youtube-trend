import {
  ComparisonCard,
  FeatureCard,
  GuideView,
  MetricCard,
  StatusBanner,
  compareAverageViews,
  compareBestGrade,
  compareTotalAudience,
  formatCompact,
  icon,
  pickTopSignal,
} from "./app-helpers";
import { ResultTable, SavedView } from "./result-views";
import type {
  ApiHealth,
  Grade,
  InsightPayload,
  RegionCode,
  SearchItem,
  SearchMode,
  SearchResponse,
  SortKey,
  WorkspaceView,
} from "./types";

const keywordSuggestions = [
  "브랜드 마케팅",
  "생성형 AI",
  "LCK",
  "뷰티 루틴",
  "일본 여행",
];

const regionOptions: Array<{ value: RegionCode; label: string }> = [
  { value: "KR", label: "한국" },
  { value: "US", label: "미국" },
  { value: "JP", label: "일본" },
  { value: "GLOBAL", label: "글로벌" },
];

const viewItems: Array<{ key: WorkspaceView; label: string }> = [
  { key: "channel", label: "채널 스캔" },
  { key: "video", label: "영상 스캔" },
  { key: "saved", label: "저장 컬렉션" },
  { key: "guide", label: "API 연결" },
];

export function LandingLayout(props: {
  workspaceView: WorkspaceView;
  searchMode: SearchMode;
  draftQuery: string;
  query: string;
  sort: SortKey;
  region: RegionCode;
  historyOpen: boolean;
  history: string[];
  health: ApiHealth | null;
  loading: boolean;
  errorMessage: string;
  result: SearchResponse | null;
  currentItems: SearchItem[];
  filteredItems: SearchItem[];
  visibleBookmarks: SearchItem[];
  selectedIds: string[];
  selectedItems: SearchItem[];
  totalViews: number;
  averageAudience: number;
  countryFilter: string;
  minimumSubscribers: number;
  minimumGrade: Grade;
  risingOnly: boolean;
  bookmarks: SearchItem[];
  onDraftQueryChange: (value: string) => void;
  onApplySearch: (next?: string) => void;
  onFocusSearch: () => void;
  onToggleHistory: () => void;
  onSetRegion: (value: RegionCode) => void;
  onSetSort: (value: SortKey) => void;
  onSetWorkspaceView: (value: WorkspaceView) => void;
  onSetCountryFilter: (value: string) => void;
  onSetMinimumSubscribers: (value: number) => void;
  onSetMinimumGrade: (value: Grade) => void;
  onSetRisingOnly: (value: boolean) => void;
  onToggleAll: () => void;
  onToggleSelection: (item: SearchItem) => void;
  onToggleBookmark: (item: SearchItem) => void;
  onOpenInsight: (payload: InsightPayload) => void;
  onExportRows: (items: SearchItem[]) => void;
}) {
  const {
    workspaceView,
    searchMode,
    draftQuery,
    query,
    sort,
    region,
    historyOpen,
    history,
    health,
    loading,
    errorMessage,
    result,
    currentItems,
    filteredItems,
    visibleBookmarks,
    selectedIds,
    selectedItems,
    totalViews,
    averageAudience,
    countryFilter,
    minimumSubscribers,
    minimumGrade,
    risingOnly,
    bookmarks,
    onDraftQueryChange,
    onApplySearch,
    onFocusSearch,
    onToggleHistory,
    onSetRegion,
    onSetSort,
    onSetWorkspaceView,
    onSetCountryFilter,
    onSetMinimumSubscribers,
    onSetMinimumGrade,
    onSetRisingOnly,
    onToggleAll,
    onToggleSelection,
    onToggleBookmark,
    onOpenInsight,
    onExportRows,
  } = props;

  return (
    <div className="page-shell">
      <header className="site-header">
        <a className="brand-lockup" href="#top">
          <img className="brand-mark-image" src="/triato-logo.png" alt="TriAto" />
          <div>
            <strong>TriAto</strong>
            <span>Signal-led YouTube intelligence</span>
          </div>
        </a>

        <nav className="site-nav">
          {viewItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-chip ${workspaceView === item.key ? "nav-chip-active" : ""}`}
              onClick={() => onSetWorkspaceView(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className={`status-chip ${health?.configured ? "status-chip-live" : ""}`}>
          {health?.configured ? "LIVE API" : "DEMO MODE"}
        </div>
      </header>

      <main className="page-main">
        <section className="hero-section" id="top">
          <div className="hero-copy editorial-copy">
            <span className="hero-kicker">TriAto Signal Desk</span>
            <h1>
              <span className="hero-line">유튜브 흐름을</span>
              <span className="hero-line hero-accent">먼저 읽고,</span>
              <span className="hero-line">앞서갑니다.</span>
            </h1>
            <p className="stacked-copy">
              <span className="copy-block">
                TriAto는 화려한 대시보드보다 판단에 필요한 맥락을 먼저 보여줍니다.
              </span>
              <span className="copy-block">
                채널과 영상을 나란히 읽고, 어떤 주제가 오르고 있는지 정리한 뒤 바로 저장하고 비교할 수 있게 만들었습니다.
              </span>
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="cta-button primary-cta"
                onClick={onFocusSearch}
              >
                지금 검색 시작
              </button>
              <button
                type="button"
                className="cta-button"
                onClick={() => onSetWorkspaceView("guide")}
              >
                API 연결 보기
              </button>
            </div>
            <div className="hero-proof">
              <span>{health?.configured ? "실시간 YouTube API 연결" : "API 없이 데모 모드 지원"}</span>
              <span>비교 · 저장 · CSV 내보내기</span>
              <span>무료 인사이트 브리핑</span>
            </div>
          </div>

          <div className="hero-surface">
            <div className="surface-topline" />

            <div className="search-row">
              <div className="search-input-shell">
                <input
                  id="triato-search-input"
                  className="search-input"
                  value={draftQuery}
                  onChange={(event) => onDraftQueryChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      onApplySearch();
                    }
                  }}
                  placeholder="키워드, 채널명, 캠페인 주제를 입력하세요"
                />
              </div>
              <button
                type="button"
                className="icon-button search-button"
                onClick={() => onApplySearch()}
                aria-label="검색 실행"
              >
                {icon("search")}
              </button>
              <button
                type="button"
                className="icon-button"
                onClick={onToggleHistory}
                aria-label="검색 기록"
              >
                {icon("clock")}
              </button>
              <button
                type="button"
                className="action-button primary-action"
                onClick={() => onApplySearch()}
              >
                검색 실행
              </button>

              {historyOpen ? (
                <div className="history-menu">
                  {history.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="history-item"
                      onClick={() => onApplySearch(item)}
                    >
                      <span className="history-icon">{icon("clock")}</span>
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="surface-controls">
              <div className="chip-row">
                {keywordSuggestions.map((keyword) => (
                  <button
                    key={keyword}
                    type="button"
                    className={`chip ${query === keyword ? "chip-active" : ""}`}
                    onClick={() => onApplySearch(keyword)}
                  >
                    {keyword}
                  </button>
                ))}
              </div>

              <div className="mini-controls">
                <label className="mini-field">
                  <span>지역</span>
                  <select
                    value={region}
                    onChange={(event) => onSetRegion(event.target.value as RegionCode)}
                  >
                    {regionOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="mini-field">
                  <span>정렬</span>
                  <select
                    value={sort}
                    onChange={(event) => onSetSort(event.target.value as SortKey)}
                  >
                    <option value="impact">조회수 중심</option>
                    <option value="audience">구독자 중심</option>
                    <option value="growth">성장 신호</option>
                    <option value="latest">최신순</option>
                  </select>
                </label>
              </div>
            </div>

            <StatusBanner
              loading={loading}
              errorMessage={errorMessage}
              health={health}
              result={result}
            />
          </div>
        </section>

        <section className="feature-ribbon">
          <FeatureCard
            iconNode={icon("spark")}
            title="Calm by design"
            body={
              <>
                <span className="copy-block">
                  숫자보다 먼저 맥락을 보게 만들었습니다.
                </span>
                <span className="copy-block">
                  보고 나면 바로 판단이 서도록 정리합니다.
                </span>
              </>
            }
          />
          <FeatureCard
            iconNode={icon("brain")}
            title="Research in one page"
            body={
              <>
                <span className="copy-block">
                  검색, 비교, 저장, 브리핑을 한 흐름 안에 모았습니다.
                </span>
                <span className="copy-block">
                  화면을 옮겨 다니지 않아도 되도록 재구성했습니다.
                </span>
              </>
            }
          />
          <FeatureCard
            iconNode={icon("shield")}
            title="Built to run"
            body={
              <>
                <span className="copy-block">
                  데모 모드에서도 바로 동작합니다.
                </span>
                <span className="copy-block">
                  API 키를 넣는 순간 실시간 검색으로 전환됩니다.
                </span>
              </>
            }
          />
        </section>

        <section className="metrics-ribbon">
          <MetricCard
            label={workspaceView === "saved" ? "저장된 항목" : "현재 결과"}
            value={String(currentItems.length)}
            hint={
              workspaceView === "saved"
                ? "다시 볼 후보를 모아둔 컬렉션"
                : `${searchMode === "channel" ? "채널" : "영상"} 검색 기준`
            }
          />
          <MetricCard
            label="누적 조회수"
            value={formatCompact(totalViews)}
            hint="현재 화면 기준 합산"
          />
          <MetricCard
            label="평균 오디언스"
            value={formatCompact(averageAudience)}
            hint="채널 또는 영상의 평균 규모"
          />
          <MetricCard
            label="가장 강한 신호"
            value={pickTopSignal(currentItems)}
            hint={result?.source === "live" ? "실시간 데이터 반영" : "데모 데이터 반영"}
          />
        </section>

        {workspaceView === "saved" ? (
          <section id="workspace-saved">
            <SavedView
              items={visibleBookmarks}
              selectedIds={selectedIds}
              onToggleAll={onToggleAll}
              onToggleSelection={onToggleSelection}
              onToggleBookmark={onToggleBookmark}
              onOpenInsight={onOpenInsight}
              onExport={() => onExportRows(visibleBookmarks)}
              formatCompact={formatCompact}
            />
          </section>
        ) : workspaceView === "guide" ? (
          <section id="workspace-guide">
            <GuideView health={health} />
          </section>
        ) : (
          <>
            <section className="editorial-grid">
              <div className="editorial-card filter-card">
                <div className="editorial-head">
                  <strong>Search refinement</strong>
                  <p>화면을 가볍게 정리해두면 원하는 신호가 훨씬 빨리 보입니다.</p>
                </div>

                <div className="filter-grid">
                  <label className="field">
                    <span>국가 필터</span>
                    <select
                      value={countryFilter}
                      onChange={(event) => onSetCountryFilter(event.target.value)}
                    >
                      <option value="ALL">전체</option>
                      <option value="KR">KR</option>
                      <option value="US">US</option>
                      <option value="JP">JP</option>
                      <option value="GLOBAL">GLOBAL</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>최소 구독자</span>
                    <select
                      value={minimumSubscribers}
                      onChange={(event) => onSetMinimumSubscribers(Number(event.target.value))}
                    >
                      <option value={0}>제한 없음</option>
                      <option value={10000}>1만 이상</option>
                      <option value={50000}>5만 이상</option>
                      <option value={100000}>10만 이상</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>최소 등급</span>
                    <select
                      value={minimumGrade}
                      onChange={(event) => onSetMinimumGrade(event.target.value as Grade)}
                    >
                      <option value="D">D 이상</option>
                      <option value="C">C 이상</option>
                      <option value="B">B 이상</option>
                      <option value="A">A 이상</option>
                    </select>
                  </label>

                  <label className="toggle-box">
                    <input
                      type="checkbox"
                      checked={risingOnly}
                      onChange={(event) => onSetRisingOnly(event.target.checked)}
                    />
                    <span>A등급 이상만 보기</span>
                  </label>
                </div>

                <div className="panel-actions">
                  <button
                    type="button"
                    className="action-button secondary-action"
                    onClick={() =>
                      onExportRows(selectedItems.length > 0 ? selectedItems : currentItems)
                    }
                  >
                    CSV 내보내기
                  </button>
                </div>
              </div>

              <div className="editorial-card pulse-card">
                <div className="editorial-head">
                  <strong>Market pulse</strong>
                  <p>{result?.query ?? query} 기준으로 바로 읽히는 변화 요약</p>
                </div>

                {(result?.summary.marketPulse ?? []).length > 0 ? (
                  <div className="pulse-list">
                    {(result?.summary.marketPulse ?? []).map((pulse) => (
                      <div key={`${pulse.label}-${pulse.value}`} className="pulse-item">
                        <div>
                          <strong>{pulse.label}</strong>
                          <p>{pulse.detail}</p>
                        </div>
                        <span>{pulse.value}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-inline">
                    검색 결과가 준비되면 이곳에 시장 흐름 요약이 표시됩니다.
                  </div>
                )}
              </div>
            </section>

            <section className="editorial-card comparison-surface">
              <div className="editorial-head">
                <strong>Comparison workbench</strong>
                <p>여러 후보를 체크하면 평균 조회수와 등급을 한 화면에서 비교할 수 있습니다.</p>
              </div>

              {selectedItems.length > 1 ? (
                <div className="comparison-grid">
                  <ComparisonCard title="최고 등급" value={compareBestGrade(selectedItems)} />
                  <ComparisonCard
                    title="평균 조회수"
                    value={formatCompact(compareAverageViews(selectedItems))}
                  />
                  <ComparisonCard
                    title="총 오디언스"
                    value={formatCompact(compareTotalAudience(selectedItems))}
                  />
                </div>
              ) : (
                <div className="empty-inline">
                  비교할 후보를 2개 이상 선택하면 워크벤치가 활성화됩니다.
                </div>
              )}
            </section>

            <section id="workspace-results">
              <ResultTable
                mode={searchMode}
                items={filteredItems}
                selectedIds={selectedIds}
                bookmarks={bookmarks}
                onToggleAll={onToggleAll}
                onToggleSelection={onToggleSelection}
                onToggleBookmark={onToggleBookmark}
                onOpenInsight={onOpenInsight}
                formatCompact={formatCompact}
              />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
