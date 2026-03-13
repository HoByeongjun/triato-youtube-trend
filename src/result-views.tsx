import { GradeBadge, icon, makeRowId } from "./app-helpers";
import type { InsightPayload, SearchItem, SearchMode } from "./types";

export function ResultTable({
  mode,
  items,
  selectedIds,
  bookmarks,
  onToggleAll,
  onToggleSelection,
  onToggleBookmark,
  onOpenInsight,
  formatCompact,
}: {
  mode: SearchMode;
  items: SearchItem[];
  selectedIds: string[];
  bookmarks: SearchItem[];
  onToggleAll: () => void;
  onToggleSelection: (item: SearchItem) => void;
  onToggleBookmark: (item: SearchItem) => void;
  onOpenInsight: (payload: InsightPayload) => void;
  formatCompact: (value: number) => string;
}) {
  const selectedCount = items.filter((item) => selectedIds.includes(makeRowId(item))).length;
  const allSelected = items.length > 0 && selectedCount === items.length;

  return (
    <section className="table-panel">
      <div className="panel-head">
        <div>
          <strong>{mode === "channel" ? "채널 스캔 결과" : "영상 스캔 결과"}</strong>
          <p>수집한 결과를 바로 비교하고 추릴 수 있도록 한 장의 테이블로 정리했습니다.</p>
        </div>
        <div className="panel-meta">
          <span>{items.length}개 결과</span>
          <span>{selectedCount}개 선택</span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">{icon("search")}</div>
          <strong>조건에 맞는 결과가 없습니다.</strong>
          <p>키워드나 필터 기준을 조금 넓혀서 다시 확인해보세요.</p>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="result-table">
            <thead>
              {mode === "channel" ? (
                <tr>
                  <th>
                    <input type="checkbox" checked={allSelected} onChange={onToggleAll} />
                  </th>
                  <th>채널</th>
                  <th>구독자</th>
                  <th>최근 평균 조회</th>
                  <th>성장</th>
                  <th>퍼포먼스</th>
                  <th>국가</th>
                  <th>브리핑</th>
                  <th>저장</th>
                </tr>
              ) : (
                <tr>
                  <th>
                    <input type="checkbox" checked={allSelected} onChange={onToggleAll} />
                  </th>
                  <th>영상</th>
                  <th>조회수</th>
                  <th>채널 규모</th>
                  <th>기여도</th>
                  <th>퍼포먼스</th>
                  <th>버즈</th>
                  <th>브리핑</th>
                  <th>저장</th>
                </tr>
              )}
            </thead>
            <tbody>
              {items.map((item) => {
                const bookmarked = bookmarks.some(
                  (entry) => makeRowId(entry) === makeRowId(item),
                );

                return item.type === "channel" ? (
                  <tr key={makeRowId(item)}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(makeRowId(item))}
                        onChange={() => onToggleSelection(item)}
                      />
                    </td>
                    <td>
                      <div className="media-cell">
                        <img
                          src={item.thumbnailUrl}
                          alt={item.channelName}
                          className="avatar-image"
                        />
                        <div className="primary-cell">
                          <strong>{item.channelName}</strong>
                          <span>{item.note}</span>
                        </div>
                      </div>
                    </td>
                    <td>{formatCompact(item.subscribers)}</td>
                    <td>{formatCompact(item.averageRecentViews)}</td>
                    <td>
                      <GradeBadge grade={item.grades.growth} />
                    </td>
                    <td>
                      <GradeBadge grade={item.grades.performance} />
                    </td>
                    <td>{item.country}</td>
                    <td>
                      <button
                        type="button"
                        className="table-action"
                        onClick={() => onOpenInsight(item.insight)}
                      >
                        분석 보기
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`bookmark-button ${bookmarked ? "bookmarked" : ""}`}
                        onClick={() => onToggleBookmark(item)}
                      >
                        {bookmarked ? "저장됨" : "저장"}
                      </button>
                    </td>
                  </tr>
                ) : (
                  <tr key={makeRowId(item)}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(makeRowId(item))}
                        onChange={() => onToggleSelection(item)}
                      />
                    </td>
                    <td>
                      <div className="media-cell">
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="thumbnail-image"
                        />
                        <div className="primary-cell">
                          <strong>{item.title}</strong>
                          <span>{item.channelName}</span>
                        </div>
                      </div>
                    </td>
                    <td>{formatCompact(item.views)}</td>
                    <td>{formatCompact(item.channelSubscribers)}</td>
                    <td>
                      <GradeBadge grade={item.contributionGrade} />
                    </td>
                    <td>
                      <GradeBadge grade={item.performanceGrade} />
                    </td>
                    <td>
                      <GradeBadge grade={item.buzzGrade} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="table-action"
                        onClick={() => onOpenInsight(item.insight)}
                      >
                        분석 보기
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`bookmark-button ${bookmarked ? "bookmarked" : ""}`}
                        onClick={() => onToggleBookmark(item)}
                      >
                        {bookmarked ? "저장됨" : "저장"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function SavedView({
  items,
  selectedIds,
  onToggleAll,
  onToggleSelection,
  onToggleBookmark,
  onOpenInsight,
  onExport,
  formatCompact,
}: {
  items: SearchItem[];
  selectedIds: string[];
  onToggleAll: () => void;
  onToggleSelection: (item: SearchItem) => void;
  onToggleBookmark: (item: SearchItem) => void;
  onOpenInsight: (payload: InsightPayload) => void;
  onExport: () => void;
  formatCompact: (value: number) => string;
}) {
  const channelItems = items.filter(
    (item): item is Extract<SearchItem, { type: "channel" }> => item.type === "channel",
  );
  const videoItems = items.filter(
    (item): item is Extract<SearchItem, { type: "video" }> => item.type === "video",
  );

  return (
    <section className="saved-layout">
      <div className="panel-head">
        <div>
          <strong>저장 컬렉션</strong>
          <p>다시 살펴볼 채널과 영상을 한곳에 모아두고 비교할 수 있습니다.</p>
        </div>
        <div className="panel-actions">
          <button type="button" className="action-button secondary-action" onClick={onExport}>
            CSV 내보내기
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">{icon("bookmark")}</div>
          <strong>아직 저장된 항목이 없습니다.</strong>
          <p>검색 결과에서 저장 버튼을 누르면 이 컬렉션에 바로 쌓입니다.</p>
        </div>
      ) : (
        <div className="saved-stack">
          {channelItems.length > 0 ? (
            <div className="saved-group">
              <div className="saved-group-head">
                <strong>저장한 채널</strong>
                <span>{channelItems.length}개</span>
              </div>
              <ResultTable
                mode="channel"
                items={channelItems}
                selectedIds={selectedIds}
                bookmarks={items}
                onToggleAll={onToggleAll}
                onToggleSelection={onToggleSelection}
                onToggleBookmark={onToggleBookmark}
                onOpenInsight={onOpenInsight}
                formatCompact={formatCompact}
              />
            </div>
          ) : null}

          {videoItems.length > 0 ? (
            <div className="saved-group">
              <div className="saved-group-head">
                <strong>저장한 영상</strong>
                <span>{videoItems.length}개</span>
              </div>
              <ResultTable
                mode="video"
                items={videoItems}
                selectedIds={selectedIds}
                bookmarks={items}
                onToggleAll={onToggleAll}
                onToggleSelection={onToggleSelection}
                onToggleBookmark={onToggleBookmark}
                onOpenInsight={onOpenInsight}
                formatCompact={formatCompact}
              />
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
