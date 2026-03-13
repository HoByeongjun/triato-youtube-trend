function percentileGrade(index, total) {
  if (total <= 1) {
    return "A";
  }

  const ratio = index / total;

  if (ratio <= 0.12) return "S";
  if (ratio <= 0.32) return "A";
  if (ratio <= 0.58) return "B";
  if (ratio <= 0.8) return "C";
  return "D";
}

export function rankToGrades(items, getMetric) {
  const rankedIds = [...items]
    .sort((left, right) => getMetric(right) - getMetric(left))
    .map((item) => item.id);

  const total = rankedIds.length;

  return Object.fromEntries(
    rankedIds.map((id, index) => [id, percentileGrade(index, total)]),
  );
}

export function formatCompact(value) {
  if (!Number.isFinite(value)) {
    return "0";
  }

  if (value >= 100000000) {
    return `${(value / 100000000).toFixed(1).replace(".0", "")}억`;
  }

  if (value >= 10000) {
    return `${(value / 10000).toFixed(1).replace(".0", "")}만`;
  }

  return new Intl.NumberFormat("ko-KR").format(Math.round(value));
}

export function formatDateLabel(raw) {
  const date = new Date(raw);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const year = String(date.getFullYear()).slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}.${month}.${day}`;
}

export function daysSince(raw) {
  const timestamp = new Date(raw).getTime();

  if (Number.isNaN(timestamp)) {
    return 365;
  }

  const diff = Date.now() - timestamp;
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function channelInsight(record) {
  const strongest = [
    ["subscriber", "채널 규모"],
    ["growth", "최근 성장성"],
    ["performance", "콘텐츠 효율"],
  ].sort((left, right) => {
    return gradeValue(record.grades[right[0]]) - gradeValue(record.grades[left[0]]);
  })[0][1];

  return {
    title: `${record.channelName} 채널 인사이트`,
    overview: `${strongest} 신호가 가장 강한 채널입니다. 최근 업로드 흐름과 구독자 규모를 함께 보며 협업 또는 벤치마킹 우선순위를 판단할 수 있습니다.`,
    sections: [
      {
        title: "1. 채널 포지션",
        bullets: [
          `${record.channelName}는 현재 구독자 ${formatCompact(record.subscribers)} 규모의 채널입니다.`,
          `총 조회수 ${formatCompact(record.totalViews)}, 업로드 ${record.videoCount}개 기준으로 기본 체력이 확인됩니다.`,
        ],
      },
      {
        title: "2. 관찰 포인트",
        bullets: [
          `최근 업로드 평균 조회수는 ${formatCompact(record.averageRecentViews)} 수준입니다.`,
          record.recentUploadsCount > 0
            ? `최근 ${record.recentUploadsCount}개 업로드를 기준으로 성장 등급은 ${record.grades.growth}입니다.`
            : "최근 업로드 데이터가 적어 성장 평가는 보수적으로 계산했습니다.",
        ],
      },
      {
        title: "3. 실행 제안",
        bullets: [
          `브랜드 협업 전에는 ${strongest}이 실제 성과로 이어지는지 최근 영상 반응을 함께 확인하는 편이 좋습니다.`,
          "썸네일 톤, 제목 구조, 업로드 주기를 함께 비교하면 벤치마킹 포인트를 빠르게 추릴 수 있습니다.",
        ],
      },
    ],
    metrics: [
      { label: "구독자", value: formatCompact(record.subscribers) },
      { label: "총조회수", value: formatCompact(record.totalViews) },
      { label: "최근 평균조회", value: formatCompact(record.averageRecentViews) },
    ],
  };
}

export function videoInsight(record) {
  return {
    title: `${record.title} 영상 인사이트`,
    overview: `조회수, 업로드 시점, 채널 규모를 기준으로 무료 휴리스틱 분석을 생성했습니다. 클릭형 콘텐츠인지 장기 검색형 콘텐츠인지 빠르게 판단할 수 있습니다.`,
    sections: [
      {
        title: "1. 성과 신호",
        bullets: [
          `현재 조회수는 ${formatCompact(record.views)}, 채널 구독자는 ${formatCompact(record.channelSubscribers)}입니다.`,
          `구독자 대비 반응 등급은 ${record.contributionGrade}, 단기 성과 등급은 ${record.performanceGrade}입니다.`,
        ],
      },
      {
        title: "2. 확산 가능성",
        bullets: [
          `업로드 후 ${record.ageDays}일 경과 기준 버즈 등급은 ${record.buzzGrade}입니다.`,
          record.engagementRate > 0
            ? `좋아요·댓글 기반 추정 참여율은 약 ${record.engagementRate.toFixed(2)}%입니다.`
            : "참여 지표가 공개되지 않아 버즈 등급은 조회 속도 중심으로 계산했습니다.",
        ],
      },
      {
        title: "3. 실행 제안",
        bullets: [
          "후속편, 시리즈 묶음, 쇼츠 재가공 여부를 함께 보면 확장성을 더 정확히 읽을 수 있습니다.",
          "비슷한 키워드 상위 영상과 제목 구조를 비교하면 다음 기획 방향을 정리하기 좋습니다.",
        ],
      },
    ],
    metrics: [
      { label: "조회수", value: formatCompact(record.views) },
      { label: "구독자", value: formatCompact(record.channelSubscribers) },
      { label: "게시일", value: record.publishedLabel },
    ],
  };
}

function gradeValue(grade) {
  return { S: 5, A: 4, B: 3, C: 2, D: 1 }[grade] ?? 1;
}
