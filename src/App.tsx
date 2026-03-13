import { startTransition, useDeferredValue, useEffect, useState } from "react";
import { InsightModal, gradeAtLeast, makeRowId, sortClientItems } from "./app-helpers";
import { LandingLayout } from "./landing-layout";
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

function getStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function scrollToSection(sectionId: string) {
  window.requestAnimationFrame(() => {
    const target = document.getElementById(sectionId);
    if (!target) {
      return;
    }

    target.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });
}

function focusSearchInput() {
  window.requestAnimationFrame(() => {
    const target = document.getElementById("triato-search-input");
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    target.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    target.focus();
    target.select();
  });
}

function App() {
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>("channel");
  const [searchMode, setSearchMode] = useState<SearchMode>("channel");
  const [draftQuery, setDraftQuery] = useState("브랜드 마케팅");
  const [query, setQuery] = useState("브랜드 마케팅");
  const deferredQuery = useDeferredValue(query);
  const [sort, setSort] = useState<SortKey>("impact");
  const [region, setRegion] = useState<RegionCode>("KR");
  const [countryFilter, setCountryFilter] = useState("ALL");
  const [minimumGrade, setMinimumGrade] = useState<Grade>("D");
  const [minimumSubscribers, setMinimumSubscribers] = useState(0);
  const [risingOnly, setRisingOnly] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>(() =>
    getStorage("triato-history", ["브랜드 마케팅", "생성형 AI", "LCK"]),
  );
  const [bookmarks, setBookmarks] = useState<SearchItem[]>(() =>
    getStorage("triato-bookmarks", []),
  );
  const [activeInsight, setActiveInsight] = useState<InsightPayload | null>(null);
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [health, setHealth] = useState<ApiHealth | null>(null);

  useEffect(() => {
    window.localStorage.setItem("triato-history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    window.localStorage.setItem("triato-bookmarks", JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then((response) => response.json())
      .then((payload: ApiHealth) => setHealth(payload))
      .catch(() => setHealth(null));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchSearch() {
      setLoading(true);
      setErrorMessage("");

      try {
        const params = new URLSearchParams({
          mode: searchMode,
          q: deferredQuery.trim() || "브랜드 마케팅",
          sort,
          region,
        });
        const response = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error("검색 결과를 불러오지 못했습니다.");
        }
        const payload = (await response.json()) as SearchResponse;
        startTransition(() => {
          setResult(payload);
          setHealth(payload.health);
          setSelectedIds([]);
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "알 수 없는 오류가 발생했습니다.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchSearch();
    return () => controller.abort();
  }, [deferredQuery, region, searchMode, sort]);

  useEffect(() => {
    if (!activeInsight) {
      return undefined;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveInsight(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeInsight]);

  const filteredItems = (result?.items ?? [])
    .filter((item) => {
      const audience =
        item.type === "channel" ? item.subscribers : item.channelSubscribers;
      const primaryGrade =
        item.type === "channel" ? item.grades.growth : item.performanceGrade;

      return (
        (countryFilter === "ALL" || item.country === countryFilter) &&
        audience >= minimumSubscribers &&
        gradeAtLeast(primaryGrade, minimumGrade) &&
        (!risingOnly || gradeAtLeast(primaryGrade, "A"))
      );
    })
    .sort((left, right) => sortClientItems(left, right, sort));

  const visibleBookmarks = bookmarks.filter((item) => {
    const normalized = draftQuery.trim().toLowerCase();
    if (!normalized) {
      return true;
    }

    const text =
      item.type === "channel"
        ? `${item.channelName} ${item.note}`
        : `${item.title} ${item.channelName} ${item.note}`;

    return text.toLowerCase().includes(normalized);
  });

  const currentItems = workspaceView === "saved" ? visibleBookmarks : filteredItems;
  const selectedItems = currentItems.filter((item) =>
    selectedIds.includes(makeRowId(item)),
  );
  const totalViews = currentItems.reduce((sum, item) => {
    return sum + (item.type === "channel" ? item.totalViews : item.views);
  }, 0);
  const totalAudience = currentItems.reduce((sum, item) => {
    return sum + (item.type === "channel" ? item.subscribers : item.channelSubscribers);
  }, 0);
  const averageAudience =
    currentItems.length > 0 ? Math.round(totalAudience / currentItems.length) : 0;

  function applySearch(next = draftQuery) {
    const normalized = next.trim() || "브랜드 마케팅";
    setDraftQuery(normalized);
    setQuery(normalized);
    setHistory((previous) => {
      return [normalized, ...previous.filter((item) => item !== normalized)].slice(0, 8);
    });
    setHistoryOpen(false);

    if (workspaceView === "saved" || workspaceView === "guide") {
      setWorkspaceView(searchMode);
    }

    scrollToSection("workspace-results");
  }

  function handleWorkspaceView(view: WorkspaceView) {
    setWorkspaceView(view);

    if (view === "channel" || view === "video") {
      setSearchMode(view);
    }

    setSelectedIds([]);

    if (view === "guide") {
      scrollToSection("workspace-guide");
      return;
    }

    if (view === "saved") {
      scrollToSection("workspace-saved");
      return;
    }

    scrollToSection("workspace-results");
  }

  function toggleBookmark(item: SearchItem) {
    const rowId = makeRowId(item);

    setBookmarks((previous) =>
      previous.some((entry) => makeRowId(entry) === rowId)
        ? previous.filter((entry) => makeRowId(entry) !== rowId)
        : [item, ...previous].slice(0, 100),
    );

    if (workspaceView === "saved") {
      scrollToSection("workspace-saved");
    }
  }

  function toggleSelection(item: SearchItem) {
    const rowId = makeRowId(item);
    setSelectedIds((previous) =>
      previous.includes(rowId)
        ? previous.filter((entry) => entry !== rowId)
        : [...previous, rowId],
    );
  }

  function toggleAll() {
    if (
      currentItems.length > 0 &&
      currentItems.every((item) => selectedIds.includes(makeRowId(item)))
    ) {
      setSelectedIds([]);
      return;
    }

    setSelectedIds(currentItems.map((item) => makeRowId(item)));
  }

  function exportRows(items: SearchItem[]) {
    const rows = items.map((item) =>
      item.type === "channel"
        ? {
            type: "channel",
            name: item.channelName,
            url: item.url,
            audience: item.subscribers,
            views: item.totalViews,
            date: item.openedLabel,
            country: item.country,
            note: item.note,
          }
        : {
            type: "video",
            name: item.title,
            url: item.url,
            audience: item.channelSubscribers,
            views: item.views,
            date: item.publishedLabel,
            country: item.country,
            note: item.note,
          },
    );

    const header = ["type", "name", "url", "audience", "views", "date", "country", "note"];
    const csv = [
      header.join(","),
      ...rows.map((row) =>
        header
          .map((key) =>
            `"${String(row[key as keyof typeof row]).replaceAll('"', '""')}"`,
          )
          .join(","),
      ),
    ].join("\n");

    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `triato-${workspaceView}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <>
      <LandingLayout
        workspaceView={workspaceView}
        searchMode={searchMode}
        draftQuery={draftQuery}
        query={query}
        sort={sort}
        region={region}
        historyOpen={historyOpen}
        history={history}
        health={health}
        loading={loading}
        errorMessage={errorMessage}
        result={result}
        currentItems={currentItems}
        filteredItems={filteredItems}
        visibleBookmarks={visibleBookmarks}
        selectedIds={selectedIds}
        selectedItems={selectedItems}
        totalViews={totalViews}
        averageAudience={averageAudience}
        countryFilter={countryFilter}
        minimumSubscribers={minimumSubscribers}
        minimumGrade={minimumGrade}
        risingOnly={risingOnly}
        bookmarks={bookmarks}
        onDraftQueryChange={setDraftQuery}
        onApplySearch={applySearch}
        onFocusSearch={focusSearchInput}
        onToggleHistory={() => setHistoryOpen((previous) => !previous)}
        onSetRegion={setRegion}
        onSetSort={setSort}
        onSetWorkspaceView={handleWorkspaceView}
        onSetCountryFilter={setCountryFilter}
        onSetMinimumSubscribers={setMinimumSubscribers}
        onSetMinimumGrade={setMinimumGrade}
        onSetRisingOnly={setRisingOnly}
        onToggleAll={toggleAll}
        onToggleSelection={toggleSelection}
        onToggleBookmark={toggleBookmark}
        onOpenInsight={setActiveInsight}
        onExportRows={exportRows}
      />

      {activeInsight ? (
        <InsightModal insight={activeInsight} onClose={() => setActiveInsight(null)} />
      ) : null}
    </>
  );
}

export default App;
