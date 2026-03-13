export type Grade = "S" | "A" | "B" | "C" | "D";
export type SearchMode = "video" | "channel";
export type RegionCode = "KR" | "US" | "JP" | "GLOBAL";
export type SortKey = "impact" | "audience" | "latest" | "growth";
export type WorkspaceView = SearchMode | "saved" | "guide";

export interface InsightSection {
  title: string;
  bullets: string[];
}

export interface InsightPayload {
  title: string;
  overview: string;
  sections: InsightSection[];
  metrics: Array<{ label: string; value: string }>;
}

export interface ChannelResult {
  id: string;
  type: "channel";
  channelName: string;
  subscribers: number;
  totalViews: number;
  videoCount: number;
  averageRecentViews: number;
  recentUploadsCount: number;
  openedAt: string;
  openedLabel: string;
  thumbnailUrl: string;
  url: string;
  country: string;
  note: string;
  grades: {
    subscriber: Grade;
    growth: Grade;
    performance: Grade;
  };
  insight: InsightPayload;
}

export interface VideoResult {
  id: string;
  type: "video";
  title: string;
  channelName: string;
  channelId: string;
  channelSubscribers: number;
  views: number;
  likes: number;
  comments: number;
  ageDays: number;
  engagementRate: number;
  publishedAt: string;
  publishedLabel: string;
  thumbnailUrl: string;
  url: string;
  channelUrl?: string;
  country: string;
  note: string;
  contributionGrade: Grade;
  performanceGrade: Grade;
  buzzGrade: Grade;
  insight: InsightPayload;
}

export type SearchItem = ChannelResult | VideoResult;

export interface ApiHealth {
  ok?: boolean;
  configured: boolean;
  provider: string;
  message: string;
  quotaNote: string;
}

export interface SearchResponse {
  source: "live" | "demo";
  mode: SearchMode;
  query: string;
  statusMessage: string;
  health: ApiHealth;
  summary: {
    totalResults: number;
    totalViews: number;
    totalAudience: number;
    averageAudience: number;
    topSignal: string;
    marketPulse: Array<{
      label: string;
      value: string;
      detail: string;
    }>;
  };
  items: SearchItem[];
}
