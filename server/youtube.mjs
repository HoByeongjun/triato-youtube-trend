import {
  channelInsight,
  daysSince,
  formatCompact,
  formatDateLabel,
  rankToGrades,
  videoInsight,
} from "./analysis.mjs";

const API_BASE = "https://www.googleapis.com/youtube/v3";
const CACHE_TTL = 1000 * 60 * 15;
const cache = new Map();

export function getApiHealth() {
  const configured = Boolean(process.env.YOUTUBE_API_KEY?.trim());

  return {
    configured,
    provider: configured ? "youtube-data-api-v3" : "demo",
    message: configured
      ? "실시간 YouTube API 연결이 활성화되어 있습니다."
      : "YOUTUBE_API_KEY가 없어 데모 데이터로 동작합니다.",
    quotaNote:
      "YouTube Data API v3는 search.list 요청이 상대적으로 quota를 많이 사용합니다. 동일 검색은 서버 캐시로 15분간 재사용합니다.",
  };
}

export async function searchYouTube(options) {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("YOUTUBE_API_KEY missing");
  }

  const cacheKey = JSON.stringify(options);
  const cached = cache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const value =
    options.mode === "channel"
      ? await searchChannels(options, apiKey)
      : await searchVideos(options, apiKey);

  cache.set(cacheKey, { value, expiresAt: Date.now() + CACHE_TTL });
  return value;
}

async function searchVideos(options, apiKey) {
  const order = options.sort === "latest" ? "date" : "viewCount";
  const search = await callApi(
    "search",
    {
      part: "snippet",
      type: "video",
      q: options.q,
      maxResults: "12",
      order,
      regionCode: options.region,
      relevanceLanguage: options.region === "KR" ? "ko" : "en",
    },
    apiKey,
  );

  const videoIds = search.items?.map((item) => item.id?.videoId).filter(Boolean) ?? [];

  if (videoIds.length === 0) {
    return emptyPayload(options, "실시간 검색 결과가 없습니다.");
  }

  const videos = await callApi(
    "videos",
    {
      part: "snippet,statistics,contentDetails",
      id: videoIds.join(","),
      maxResults: "12",
    },
    apiKey,
  );

  const channelIds = [
    ...new Set(videos.items?.map((item) => item.snippet?.channelId).filter(Boolean) ?? []),
  ];

  const channelMap = await fetchChannelMap(channelIds, apiKey);
  const rawItems = (videos.items ?? []).map((item) => {
    const channel = channelMap.get(item.snippet?.channelId) ?? {};
    const views = Number(item.statistics?.viewCount ?? 0);
    const likes = Number(item.statistics?.likeCount ?? 0);
    const comments = Number(item.statistics?.commentCount ?? 0);
    const channelSubscribers = Number(channel.statistics?.subscriberCount ?? 0);
    const ageDays = daysSince(item.snippet?.publishedAt);
    const engagementRate = views > 0 ? ((likes + comments) / views) * 100 : 0;

    return {
      id: item.id,
      type: "video",
      title: item.snippet?.title ?? "제목 없음",
      channelName: item.snippet?.channelTitle ?? "채널 없음",
      channelId: item.snippet?.channelId ?? "",
      channelSubscribers,
      views,
      likes,
      comments,
      ageDays,
      engagementRate,
      publishedAt: item.snippet?.publishedAt ?? new Date().toISOString(),
      publishedLabel: formatDateLabel(item.snippet?.publishedAt),
      thumbnailUrl:
        item.snippet?.thumbnails?.medium?.url ??
        item.snippet?.thumbnails?.default?.url ??
        "",
      url: `https://www.youtube.com/watch?v=${item.id}`,
      channelUrl: `https://www.youtube.com/channel/${item.snippet?.channelId ?? ""}`,
      country: channel.snippet?.country ?? options.region ?? "GLOBAL",
      note: buildVideoNote({ views, ageDays, channelSubscribers, engagementRate }),
      contributionMetric: channelSubscribers > 0 ? views / channelSubscribers : views,
      performanceMetric: views / ageDays,
      buzzMetric: views / ageDays + engagementRate * 600,
    };
  });

  const contributionGrades = rankToGrades(rawItems, (item) => item.contributionMetric);
  const performanceGrades = rankToGrades(rawItems, (item) => item.performanceMetric);
  const buzzGrades = rankToGrades(rawItems, (item) => item.buzzMetric);

  const items = rawItems
    .map((item) => {
      const enriched = {
        ...item,
        contributionGrade: contributionGrades[item.id],
        performanceGrade: performanceGrades[item.id],
        buzzGrade: buzzGrades[item.id],
      };

      return {
        ...enriched,
        insight: videoInsight(enriched),
      };
    })
    .sort((left, right) => sortItems(left, right, options.sort, "video"));

  return buildPayload(options, items, "실시간 YouTube API 결과를 불러왔습니다.");
}

async function searchChannels(options, apiKey) {
  const search = await callApi(
    "search",
    {
      part: "snippet",
      type: "channel",
      q: options.q,
      maxResults: "12",
      order: options.sort === "latest" ? "date" : "relevance",
      regionCode: options.region,
      relevanceLanguage: options.region === "KR" ? "ko" : "en",
    },
    apiKey,
  );

  const channelIds = search.items?.map((item) => item.id?.channelId).filter(Boolean) ?? [];

  if (channelIds.length === 0) {
    return emptyPayload(options, "실시간 검색 결과가 없습니다.");
  }

  const channels = await callApi(
    "channels",
    {
      part: "snippet,statistics,contentDetails",
      id: channelIds.join(","),
      maxResults: "12",
    },
    apiKey,
  );

  const recentMap = await fetchRecentUploads(channels.items ?? [], apiKey);

  const rawItems = (channels.items ?? []).map((item) => {
    const recent = recentMap.get(item.id) ?? {
      averageViews: 0,
      uploadCount: 0,
    };

    const subscribers = Number(item.statistics?.subscriberCount ?? 0);
    const totalViews = Number(item.statistics?.viewCount ?? 0);
    const videoCount = Number(item.statistics?.videoCount ?? 0);

    return {
      id: item.id,
      type: "channel",
      channelName: item.snippet?.title ?? "채널 없음",
      subscribers,
      totalViews,
      videoCount,
      averageRecentViews: recent.averageViews,
      recentUploadsCount: recent.uploadCount,
      openedAt: item.snippet?.publishedAt ?? new Date().toISOString(),
      openedLabel: formatDateLabel(item.snippet?.publishedAt),
      thumbnailUrl:
        item.snippet?.thumbnails?.medium?.url ??
        item.snippet?.thumbnails?.default?.url ??
        "",
      url: `https://www.youtube.com/channel/${item.id}`,
      country: item.snippet?.country ?? options.region ?? "GLOBAL",
      note: buildChannelNote({ subscribers, totalViews, videoCount, recent }),
      subscriberMetric: subscribers,
      growthMetric: recent.averageViews + recent.uploadCount * 1000,
      performanceMetric: videoCount > 0 ? totalViews / videoCount : totalViews,
    };
  });

  const subscriberGrades = rankToGrades(rawItems, (item) => item.subscriberMetric);
  const growthGrades = rankToGrades(rawItems, (item) => item.growthMetric);
  const performanceGrades = rankToGrades(rawItems, (item) => item.performanceMetric);

  const items = rawItems
    .map((item) => {
      const enriched = {
        ...item,
        grades: {
          subscriber: subscriberGrades[item.id],
          growth: growthGrades[item.id],
          performance: performanceGrades[item.id],
        },
      };

      return {
        ...enriched,
        insight: channelInsight(enriched),
      };
    })
    .sort((left, right) => sortItems(left, right, options.sort, "channel"));

  return buildPayload(options, items, "실시간 YouTube API 결과를 불러왔습니다.");
}

async function fetchChannelMap(channelIds, apiKey) {
  if (channelIds.length === 0) {
    return new Map();
  }

  const response = await callApi(
    "channels",
    {
      part: "snippet,statistics",
      id: channelIds.join(","),
    },
    apiKey,
  );

  return new Map((response.items ?? []).map((item) => [item.id, item]));
}

async function fetchRecentUploads(channels, apiKey) {
  const entries = await Promise.all(
    channels.slice(0, 8).map(async (channel) => {
      const playlistId = channel.contentDetails?.relatedPlaylists?.uploads;

      if (!playlistId) {
        return [channel.id, { averageViews: 0, uploadCount: 0 }];
      }

      const playlist = await callApi(
        "playlistItems",
        {
          part: "contentDetails,snippet",
          playlistId,
          maxResults: "4",
        },
        apiKey,
      );

      const ids =
        playlist.items
          ?.map((item) => item.contentDetails?.videoId)
          .filter(Boolean)
          .slice(0, 4) ?? [];

      if (ids.length === 0) {
        return [channel.id, { averageViews: 0, uploadCount: 0 }];
      }

      const videos = await callApi(
        "videos",
        {
          part: "statistics",
          id: ids.join(","),
        },
        apiKey,
      );

      const viewCounts = videos.items?.map((item) => Number(item.statistics?.viewCount ?? 0)) ?? [];
      const averageViews =
        viewCounts.length > 0
          ? Math.round(viewCounts.reduce((sum, value) => sum + value, 0) / viewCounts.length)
          : 0;

      return [channel.id, { averageViews, uploadCount: ids.length }];
    }),
  );

  return new Map(entries);
}

async function callApi(path, params, apiKey) {
  const url = new URL(`${API_BASE}/${path}`);
  Object.entries({ ...params, key: apiKey }).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url.toString());

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`YouTube API error ${response.status}: ${body}`);
  }

  return response.json();
}

function buildPayload(options, items, statusMessage) {
  const totalViews = items.reduce((sum, item) => {
    return sum + (item.type === "channel" ? item.totalViews : item.views);
  }, 0);
  const totalAudience = items.reduce((sum, item) => {
    return sum + (item.type === "channel" ? item.subscribers : item.channelSubscribers);
  }, 0);
  const averageAudience = items.length > 0 ? Math.round(totalAudience / items.length) : 0;

  return {
    source: "live",
    mode: options.mode,
    query: options.q,
    statusMessage,
    summary: {
      totalResults: items.length,
      totalViews,
      totalAudience,
      averageAudience,
      topSignal:
        items[0]?.type === "channel" ? items[0].channelName : items[0]?.title ?? "결과 없음",
      marketPulse: [
        {
          label: "실시간 상태",
          value: "YouTube API 연결",
          detail: "실제 검색 결과와 통계 데이터를 기반으로 계산했습니다.",
        },
        {
          label: "상위 신호",
          value:
            items[0]?.type === "channel"
              ? items[0].channelName
              : truncate(items[0]?.title ?? "결과 없음", 22),
          detail: "현재 정렬 기준에서 가장 강한 신호입니다.",
        },
        {
          label: "누적 조회수",
          value: formatCompact(totalViews),
          detail: "현재 표에 노출된 결과 기준 합계입니다.",
        },
      ],
    },
    items,
  };
}

function emptyPayload(options, statusMessage) {
  return {
    source: "live",
    mode: options.mode,
    query: options.q,
    statusMessage,
    summary: {
      totalResults: 0,
      totalViews: 0,
      totalAudience: 0,
      averageAudience: 0,
      topSignal: "결과 없음",
      marketPulse: [],
    },
    items: [],
  };
}

function sortItems(left, right, sort, mode) {
  if (sort === "latest") {
    const leftDate = new Date(
      mode === "channel" ? left.openedAt : left.publishedAt,
    ).getTime();
    const rightDate = new Date(
      mode === "channel" ? right.openedAt : right.publishedAt,
    ).getTime();

    return rightDate - leftDate;
  }

  if (sort === "audience") {
    const leftAudience = mode === "channel" ? left.subscribers : left.channelSubscribers;
    const rightAudience = mode === "channel" ? right.subscribers : right.channelSubscribers;
    return rightAudience - leftAudience;
  }

  if (sort === "growth") {
    const leftGrowth = mode === "channel" ? left.growthMetric : left.performanceMetric;
    const rightGrowth = mode === "channel" ? right.growthMetric : right.performanceMetric;
    return rightGrowth - leftGrowth;
  }

  const leftImpact = mode === "channel" ? left.totalViews : left.views;
  const rightImpact = mode === "channel" ? right.totalViews : right.views;
  return rightImpact - leftImpact;
}

function buildVideoNote({ views, ageDays, channelSubscribers, engagementRate }) {
  if (views > channelSubscribers * 2) {
    return "채널 규모 대비 반응이 커서 확산력이 강한 영상입니다.";
  }

  if (ageDays <= 7) {
    return "최근 업로드 영상으로 초기 상승 속도를 보기 좋은 상태입니다.";
  }

  if (engagementRate >= 4) {
    return "참여율이 높아 커뮤니티 반응까지 함께 볼 가치가 있습니다.";
  }

  return "기본 체력은 안정적이지만 경쟁 영상과 제목 구조 비교가 필요합니다.";
}

function buildChannelNote({ subscribers, totalViews, videoCount, recent }) {
  if (recent.averageViews > subscribers * 0.6) {
    return "최근 업로드 반응이 강해 성장형 벤치마킹 대상으로 적합합니다.";
  }

  if (videoCount > 300) {
    return "아카이브가 두꺼워 주제 구조와 플레이리스트 운영을 함께 살피면 좋습니다.";
  }

  if (totalViews > subscribers * 200) {
    return "구독자 규모 대비 누적 시청 체력이 좋은 채널입니다.";
  }

  return "규모와 성과가 균형형인 채널로 세부 카테고리 분석이 유효합니다.";
}

function truncate(value, length) {
  if (value.length <= length) {
    return value;
  }

  return `${value.slice(0, length - 1)}…`;
}
