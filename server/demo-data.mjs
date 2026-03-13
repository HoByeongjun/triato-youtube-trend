import {
  channelInsight,
  formatCompact,
  formatDateLabel,
  videoInsight,
} from "./analysis.mjs";

const demoVideos = [
  {
    id: "demo-video-1",
    type: "video",
    keyword: "당근",
    title: "당근마켓에서 진짜 잘 팔리는 글쓰기 구조 5가지",
    channelName: "TriAto Lab",
    channelId: "triato-lab",
    channelSubscribers: 32400,
    views: 146000,
    likes: 8200,
    comments: 430,
    publishedAt: "2026-03-02T09:00:00Z",
    thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    country: "KR",
    contributionGrade: "A",
    performanceGrade: "A",
    buzzGrade: "B",
    note: "실전 문제 해결형 영상으로 저장과 공유 반응이 함께 나오는 패턴입니다.",
  },
  {
    id: "demo-video-2",
    type: "video",
    keyword: "생성형 AI",
    title: "GPT로 업무 보고서 시간을 절반으로 줄이는 방법",
    channelName: "AI Workflow Note",
    channelId: "ai-workflow-note",
    channelSubscribers: 112000,
    views: 298000,
    likes: 14200,
    comments: 970,
    publishedAt: "2026-02-24T09:00:00Z",
    thumbnailUrl: "https://i.ytimg.com/vi/3JZ_D3ELwOQ/hqdefault.jpg",
    url: "https://www.youtube.com/watch?v=3JZ_D3ELwOQ",
    country: "KR",
    contributionGrade: "A",
    performanceGrade: "S",
    buzzGrade: "A",
    note: "실무 효용이 커서 저장률과 체류 시간이 동시에 기대되는 콘텐츠입니다.",
  },
  {
    id: "demo-video-3",
    type: "video",
    keyword: "LCK",
    title: "LCK 플레이오프 핵심 장면만 모은 7분 요약",
    channelName: "Esports Cut",
    channelId: "esports-cut",
    channelSubscribers: 87400,
    views: 210000,
    likes: 12100,
    comments: 810,
    publishedAt: "2026-02-23T09:00:00Z",
    thumbnailUrl: "https://i.ytimg.com/vi/l482T0yNkeo/hqdefault.jpg",
    url: "https://www.youtube.com/watch?v=l482T0yNkeo",
    country: "KR",
    contributionGrade: "B",
    performanceGrade: "A",
    buzzGrade: "S",
    note: "이슈성 스포츠 키워드 특성상 빠른 재생 증가가 발생하는 전형적인 사례입니다.",
  },
];

const demoChannels = [
  {
    id: "demo-channel-1",
    type: "channel",
    keyword: "당근",
    channelName: "TriAto Commerce",
    subscribers: 54100,
    totalViews: 8400000,
    videoCount: 186,
    averageRecentViews: 48200,
    recentUploadsCount: 4,
    openedAt: "2023-02-01T00:00:00Z",
    thumbnailUrl: "https://yt3.googleusercontent.com/ytc/demo1=s176-c-k-c0x00ffffff-no-rj",
    url: "https://www.youtube.com/@triato-commerce",
    country: "KR",
    grades: { subscriber: "B", growth: "A", performance: "A" },
    note: "실전 사례형 콘텐츠가 꾸준히 반응하는 성장형 채널입니다.",
  },
  {
    id: "demo-channel-2",
    type: "channel",
    keyword: "생성형 AI",
    channelName: "TriAto Automations",
    subscribers: 128000,
    totalViews: 19400000,
    videoCount: 242,
    averageRecentViews: 91300,
    recentUploadsCount: 4,
    openedAt: "2022-07-18T00:00:00Z",
    thumbnailUrl: "https://yt3.googleusercontent.com/ytc/demo2=s176-c-k-c0x00ffffff-no-rj",
    url: "https://www.youtube.com/@triato-automations",
    country: "KR",
    grades: { subscriber: "A", growth: "A", performance: "A" },
    note: "튜토리얼과 사례 설명의 균형이 좋아 검색형 트래픽이 강합니다.",
  },
  {
    id: "demo-channel-3",
    type: "channel",
    keyword: "브이로그",
    channelName: "Studio Routine",
    subscribers: 96700,
    totalViews: 22100000,
    videoCount: 310,
    averageRecentViews: 38800,
    recentUploadsCount: 4,
    openedAt: "2021-10-12T00:00:00Z",
    thumbnailUrl: "https://yt3.googleusercontent.com/ytc/demo3=s176-c-k-c0x00ffffff-no-rj",
    url: "https://www.youtube.com/@studio-routine",
    country: "GLOBAL",
    grades: { subscriber: "B", growth: "B", performance: "A" },
    note: "완주형 콘텐츠 강세가 있어 브랜드 연계형 벤치마킹 대상으로 유용합니다.",
  },
];

export function searchDemo(options) {
  const keyword = options.q?.trim() || "당근";
  const normalized = keyword.toLowerCase();
  const dataset = options.mode === "channel" ? demoChannels : demoVideos;

  const filtered = dataset.filter((item) => {
    return (
      item.keyword.toLowerCase().includes(normalized) ||
      item.channelName.toLowerCase().includes(normalized) ||
      (item.title?.toLowerCase().includes(normalized) ?? false) ||
      item.note.toLowerCase().includes(normalized)
    );
  });

  const items = (filtered.length > 0 ? filtered : dataset).map((item) => {
    if (item.type === "channel") {
      return {
        ...item,
        openedLabel: formatDateLabel(item.openedAt),
        insight: channelInsight(item),
      };
    }

    const ageDays = Math.max(
      1,
      Math.ceil((Date.now() - new Date(item.publishedAt).getTime()) / 86400000),
    );
    const engagementRate =
      item.views > 0 ? ((item.likes + item.comments) / item.views) * 100 : 0;

    return {
      ...item,
      ageDays,
      engagementRate,
      publishedLabel: formatDateLabel(item.publishedAt),
      insight: videoInsight({
        ...item,
        ageDays,
        engagementRate,
        publishedLabel: formatDateLabel(item.publishedAt),
      }),
    };
  });

  const totalViews = items.reduce((sum, item) => {
    return sum + (item.type === "channel" ? item.totalViews : item.views);
  }, 0);
  const totalAudience = items.reduce((sum, item) => {
    return sum + (item.type === "channel" ? item.subscribers : item.channelSubscribers);
  }, 0);
  const averageAudience = items.length > 0 ? Math.round(totalAudience / items.length) : 0;

  return {
    source: "demo",
    mode: options.mode,
    query: keyword,
    statusMessage:
      "현재는 데모 데이터로 동작 중입니다. YOUTUBE_API_KEY를 넣으면 실시간 검색으로 자동 전환됩니다.",
    summary: {
      totalResults: items.length,
      totalViews,
      totalAudience,
      averageAudience,
      topSignal:
        items[0]?.type === "channel" ? items[0].channelName : items[0]?.title ?? "결과 없음",
      marketPulse: [
        {
          label: "데모 모드",
          value: "실행 가능",
          detail: "API 키 없이도 화면 흐름을 확인할 수 있습니다.",
        },
        {
          label: "추천 키워드",
          value: keyword,
          detail: "입력 키워드를 기준으로 샘플 분석 흐름을 제공합니다.",
        },
        {
          label: "누적 조회수",
          value: formatCompact(totalViews),
          detail: "현재 표에 표시된 항목 기준 합계입니다.",
        },
      ],
    },
    items,
  };
}
