/**
 * 学科同步课的目录。
 *
 * 一册一条地址：/math/<册>/；一节一条地址：/math/<册>/<章>-<节>/。
 * 目录按教材版本收，节名照教材写。北师大版七年级上册用的是 2024 年 7 月第 1 版
 * （2024 年秋季起在起始年级使用）：6 章 19 节，另有 2 个综合与实践。
 * 目录来源是多个教材目录页交叉核对（2026-12-03），没有逐页核对实体书；
 * 改动前先对实体教材。
 */

export interface CourseLesson {
  /** 地址里的一段，如 1-1 */
  id: string;
  title: string;
  /** 一句话说明这一节学什么 */
  summary: string;
}

export interface CourseChapter {
  no: number;
  title: string;
  lessons: CourseLesson[];
}

export interface CourseBook {
  /** 地址里的一段，如 bs-7a */
  slug: string;
  /** 学科目录名，也是 slug 的学科段 */
  subject: string;
  edition: string;
  volume: string;
  grade: string;
  /** 册名，页面上用 */
  title: string;
  chapters: CourseChapter[];
  /** 综合与实践，不做成课页，只在册首页列出 */
  projects: string[];
}

const lesson = (id: string, title: string, summary: string): CourseLesson => ({ id, title, summary });

export const COURSE_BOOKS: CourseBook[] = [
  {
    slug: 'bs-7a',
    subject: 'math',
    edition: '北师大版',
    volume: '七年级上册',
    grade: '七年级',
    title: '北师大版 七年级上册',
    projects: ['关注人口老龄化', '制作一个尽可能大的无盖长方体形收纳盒'],
    chapters: [
      {
        no: 1,
        title: '丰富的图形世界',
        lessons: [
          lesson('1-1', '生活中的立体图形', '认出柱、锥、球，数清棱柱的面、棱、顶点，知道点动成线、线动成面、面动成体。'),
          lesson('1-2', '从立体图形到平面图形', '展开与折叠、截一个几何体、从三个方向看物体的形状。'),
        ],
      },
      {
        no: 2,
        title: '有理数及其运算',
        lessons: [
          lesson('2-1', '认识有理数', '正数和负数、数轴、相反数、绝对值，比较有理数的大小。'),
          lesson('2-2', '有理数的加减运算', '有理数的加法、减法和加减混合运算。'),
          lesson('2-3', '有理数的乘除运算', '倒数，有理数的乘法和除法。'),
          lesson('2-4', '有理数的乘方', '乘方、近似数、科学记数法。'),
          lesson('2-5', '有理数的混合运算', '运算顺序和计算器的使用。'),
        ],
      },
      {
        no: 3,
        title: '整式及其加减',
        lessons: [
          lesson('3-1', '代数式', '用字母表示数，列代数式并求值，单项式与多项式。'),
          lesson('3-2', '整式的加减', '同类项、合并同类项、去括号。'),
          lesson('3-3', '探索与表达规律', '数字和图形中的规律。'),
        ],
      },
      {
        no: 4,
        title: '基本平面图形',
        lessons: [
          lesson('4-1', '线段、射线、直线', '直线的性质，线段的长短比较和和差。'),
          lesson('4-2', '角', '角的度量、度分秒换算和角的比较。'),
          lesson('4-3', '多边形和圆的初步认识', '多边形的对角线，圆和扇形。'),
        ],
      },
      {
        no: 5,
        title: '一元一次方程',
        lessons: [
          lesson('5-1', '认识方程', '方程和它的解，等式的基本性质。'),
          lesson('5-2', '一元一次方程的解法', '移项、去括号、去分母，解一元一次方程。'),
          lesson('5-3', '一元一次方程的应用', '用一元一次方程解决实际问题。'),
        ],
      },
      {
        no: 6,
        title: '数据的收集与整理',
        lessons: [
          lesson('6-1', '丰富的数据世界', '认识生活和各行各业里的数据。'),
          lesson('6-2', '数据的收集', '普查和抽样调查，收集数据的过程。'),
          lesson('6-3', '数据的表示', '用统计表和统计图表示数据。'),
        ],
      },
    ],
  },
];

/** 一节课固定五步。课的正文按这个顺序写五个二级标题，渲染时据此切成五段。 */
export const COURSE_STEPS = [
  { id: 'example', title: '从例子进入' },
  { id: 'explain', title: '讲清楚' },
  { id: 'hands-on', title: '动手' },
  { id: 'practice', title: '练一练' },
  { id: 'check', title: '过关检测' },
] as const;

export type CourseStepId = (typeof COURSE_STEPS)[number]['id'];

export function findBook(slug: string): CourseBook | undefined {
  return COURSE_BOOKS.find((b) => b.slug === slug);
}

/** 在目录里找一节：返回它所在的册、章，以及上一节、下一节（都按目录顺序） */
export function findLesson(bookSlug: string, lessonId: string) {
  const book = findBook(bookSlug);
  if (!book) return undefined;
  for (const chapter of book.chapters) {
    const i = chapter.lessons.findIndex((l) => l.id === lessonId);
    if (i === -1) continue;
    const flat = book.chapters.flatMap((c) => c.lessons);
    const flatIndex = flat.findIndex((l) => l.id === lessonId);
    return {
      book,
      chapter,
      lesson: chapter.lessons[i],
      prev: flat[flatIndex - 1],
      next: flat[flatIndex + 1],
    };
  }
  return undefined;
}
