/**
 * 期末复习的专题视频（数学）。每个视频下面列出它的分节，点一下跳到那一节。
 * 分节的时刻和名字是照视频左上角的角标抄的（每秒取一帧，角标一变就是一节），
 * 成片和封面在 public/videos/review/（单文件压到 25 MB 以内，Cloudflare Pages 的上限）。
 */
export interface ReviewChapter {
  /** 这一节开始的秒数 */
  t: number;
  title: string;
}

export interface ReviewVideo {
  /** public/videos/review/<slug>.mp4 和 .jpg */
  slug: string;
  title: string;
  /** 片长，秒 */
  duration: number;
  summary: string;
  /** 对应教材的哪一章 */
  book: string;
  /** 已经上线的相关课文 */
  lessons: { href: string; label: string }[];
  chapters: ReviewChapter[];
}

export const REVIEW_VIDEOS: ReviewVideo[] = [
  {
    slug: 'review-geometry-proof',
    title: '几何证明题怎么写',
    duration: 588,
    summary: '证明题拆成已知、求证、证明三段，用「因为……所以……」把每一步的依据写出来；线段类、角类证明题各走一遍，再讲从结论倒推条件、最常见的错误和一道综合示范。',
    book: '七上 第 4 章 基本平面图形；七下 第 2 章 相交线与平行线',
    lessons: [{ href: '/math/bs-7b/2-3/', label: '2.3 平行线的性质' }],
    chapters: [
      { t: 0, title: '开场引入' },
      { t: 45, title: '证明题的三段结构' },
      { t: 135, title: '线段类证明题' },
      { t: 226, title: '角类证明题' },
      { t: 316, title: '从结论倒推条件' },
      { t: 402, title: '最常见的错误' },
      { t: 462, title: '综合示范' },
      { t: 548, title: '结尾总结' },
    ],
  },
  {
    slug: 'review-linear-equation',
    title: '一元一次方程应用题',
    duration: 660,
    summary: '先学通用六步法：圈数量、设未知数、表示其他量、找等量关系、列方程并解、检验；再过六类题型：和差倍分、行程、工程、销售与利润、数字、年龄分配与配套，最后一道植树综合题。',
    book: '七上 第 5 章 一元一次方程',
    lessons: [],
    chapters: [
      { t: 0, title: '开场引入' },
      { t: 47, title: '通用六步法' },
      { t: 134, title: '题型一 和差倍分' },
      { t: 192, title: '题型二 行程问题' },
      { t: 272, title: '题型三 工程问题' },
      { t: 335, title: '题型四 销售与利润' },
      { t: 396, title: '题型五 数字问题' },
      { t: 446, title: '题型六 年龄、分配与配套' },
      { t: 539, title: '综合例题 植树问题' },
      { t: 623, title: '结尾总结' },
    ],
  },
  {
    slug: 'review-statistics',
    title: '统计题怎么做',
    duration: 557,
    summary: '跟着一次校园调查走：普查还是抽样、怎么整理数据、统计图怎么选、怎么补全、怎么读图回答问题，最后是综合统计题和常见错误。',
    book: '七上 第 6 章 数据的收集与整理',
    lessons: [],
    chapters: [
      { t: 0, title: '开场引入' },
      { t: 42, title: '统计题的基本流程' },
      { t: 88, title: '普查和抽样调查' },
      { t: 160, title: '如何整理数据' },
      { t: 229, title: '统计图怎么选' },
      { t: 288, title: '如何补全统计图' },
      { t: 338, title: '读统计图回答问题' },
      { t: 407, title: '综合统计题' },
      { t: 480, title: '统计题常见错误' },
      { t: 515, title: '结尾总结' },
    ],
  },
  {
    slug: 'review-compass',
    title: '尺规作图',
    duration: 522,
    summary: '直尺没有刻度、圆规复制长度：作一条线段等于已知线段、作线段的和与差、作垂直平分线、复制一个已知角、作角的平分线，再学作图题的规范答题格式。',
    book: '七上 第 4 章 基本平面图形；七下 第 2 章 相交线与平行线',
    lessons: [{ href: '/math/bs-7b/2-4/', label: '2.4 用尺规作角' }],
    chapters: [
      { t: 0, title: '核心与基本规则' },
      { t: 57, title: '作一条线段等于已知线段' },
      { t: 104, title: '作线段的和与差' },
      { t: 164, title: '作线段的垂直平分线' },
      { t: 266, title: '复制一个已知角' },
      { t: 348, title: '作角的平分线' },
      { t: 411, title: '作图题的规范答题格式' },
      { t: 470, title: '常见错误与总结' },
    ],
  },
];

/** 秒数写成 9:48 */
export function reviewClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
