// tools 内容集合的 schema。Astro 构建与 scripts/check_tools.mjs 共用同一份。
// 纯模块：不碰 astro:content，node 可直跑。
import { z } from 'zod';

export const TOOL_CATEGORIES = ['class', 'teaching', 'creation', 'agent', 'local', 'design', 'learn', 'skill'] as const;

export const toolSchema = z.object({
  name: z.string(),
  category: z.enum(TOOL_CATEGORIES),
  description: z.string(),
  url: z.string().optional(),
  install: z.string().optional(),
  image: z.string().optional(),
  order: z.number().default(99),
  /**
   * 进推荐页（/picks/）的好物。挑进去就要写明为什么推它、给谁用、收不收费、上手第一步，
   * 以及依据是什么；缺任何一样、没有配图，scripts/check_tools.mjs 会报错。
   * href 是点开去的地址，站内自带的网页工具填它；lesson 是相关课程的编号，如 software/wb-01-start。
   */
  pick: z
    .object({
      audience: z.string().min(1).max(12),
      why: z.string().min(1).max(120),
      cost: z.string().min(1).max(24),
      start: z.string().min(1).max(40),
      checked: z.string().min(1).max(40),
      href: z.string().optional(),
      lesson: z.string().optional(),
      order: z.number().default(99),
    })
    .optional(),
});

export type ToolFrontmatter = z.infer<typeof toolSchema>;
