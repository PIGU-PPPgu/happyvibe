import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { SUBJECT_SLUGS } from './data/subjects';
import { skillSchema } from './data/skill-schema';
import { toolSchema } from './data/tool-schema';

export const MODULE_SLUGS = [
  'basics',
  'agent',
  'teaching',
  'class-management',
  'edu-data',
  'policy',
  'research',
  'growth',
  'creation',
  'software',
] as const;

const lessons = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/lessons' }),
  schema: z.object({
    title: z.string(),
    module: z.enum(MODULE_SLUGS),
    order: z.number(),
    description: z.string(),
    source: z.string(),
    status: z.enum(['draft', 'ready']).default('draft'),
    minutes: z.number().optional(),
  }),
});

const tools = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tools' }),
  schema: toolSchema,
});

const RESOURCE_KINDS = ['interactive-3d', 'interactive-2d', 'diagram', 'external'] as const;
const RESOURCE_SOURCES = ['smartedu', 'phet', 'geogebra'] as const;

const resources = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/resources' }),
  schema: z
    .object({
      title: z.string(),
      subject: z.enum(SUBJECT_SLUGS),
      stage: z.enum(['primary', 'junior', 'senior']),
      grades: z.array(z.number().int().min(1).max(12)).nonempty(),
      topic: z.string(),
      book: z.string().optional(),
      unit: z.string().optional(),
      kind: z.enum(RESOURCE_KINDS),
      file: z.string().optional(),
      url: z.string().url().optional(),
      source: z.enum(RESOURCE_SOURCES).optional(),
      usage: z.string(),
      tags: z.array(z.string()).optional(),
      /** 课件页数（深课件四幕 9 到 11 页） */
      pages: z.number().int().positive().optional(),
      /** 课堂使用步骤，写之前必须在浏览器里照着点过 */
      quickstart: z.array(z.string()).max(5).optional(),
      /** 快捷键表：[按键, 作用]，与课件底部提示一致 */
      keys: z.array(z.tuple([z.string(), z.string()])).optional(),
      /** 相关课程 id，形如 growth/skill-use */
      relatedLessons: z.array(z.string()).optional(),
      status: z.enum(['draft', 'ready']).default('draft'),
      order: z.number().default(99),
    })
    .refine((d) => (d.kind === 'external' ? Boolean(d.url && d.source && !d.file) : Boolean(d.file && !d.url)), {
      message: 'external 条目必填 url+source；自产条目必填 file，二者互斥',
    }),
});

/** Skill 工坊条目。字段约束在 skill-schema.ts，与 scripts/check_skills.mjs 共用 */
const skills = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/skills' }),
  schema: skillSchema,
});

/** 学科同步课的一节课。正文写法见 src/lib/courseRender.ts；目录与五步的固定名见 src/data/courses.ts */
const courses = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/courses' }),
  schema: z.object({
    /** 册的地址段，如 bs-7a；文件放在 src/content/courses/math-<册>/<章>-<节>.md */
    book: z.string(),
    chapter: z.number().int().min(1),
    lesson: z.number().int().min(1),
    title: z.string(),
    /** 学完这一节能做到的事，三到五条，用行为动词 */
    aims: z.array(z.string()).min(3).max(5),
    /** 开始这一节之前要知道的 */
    prior: z.string(),
    /** 学了这一节之后才看得懂的 */
    unlocks: z.string(),
    status: z.enum(['draft', 'ready']).default('draft'),
  }),
});

export const collections = { lessons, tools, resources, skills, courses };
