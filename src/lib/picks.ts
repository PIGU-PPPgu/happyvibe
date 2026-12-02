// 推荐页的入选规则：Skill 只认实测档位，好物只认条目里写了 pick 的工具。
// 页面与页头计数都从这里取；scripts/check_tools.mjs 用同一套规则核对条目。
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { TIERS } from '../data/skill-standard';
import { loadSkills, type ScoredSkill } from './skillEntries';

/** 档位到「可用」及以上才进推荐 */
export const PICK_MIN = 7;
/** 「必装」「好用」 */
export const PICK_TIERS: readonly string[] = TIERS.filter((t) => t.min > PICK_MIN).map((t) => t.label);
/** 「可用」有明确短板，排在推荐后面单独列 */
export const CAUTION_TIER = TIERS.find((t) => t.min === PICK_MIN)?.label ?? '可用';

export type ToolData = CollectionEntry<'tools'>['data'];
export type Pick = NonNullable<ToolData['pick']>;

export interface PickedTool {
  id: string;
  data: ToolData & { pick: Pick; image: string };
  body: string;
}

export interface Picks {
  /** 先「必装」「好用」，再「可用」 */
  skills: ScoredSkill[];
  /** skills 末尾档位是「可用」的个数 */
  caution: number;
  /** 全部已出分的 */
  scored: ScoredSkill[];
  tools: PickedTool[];
}

export async function loadPicks(): Promise<Picks> {
  const { tested } = await loadSkills();
  const strong = tested.filter((s) => PICK_TIERS.includes(s.tier));
  const caution = tested.filter((s) => s.tier === CAUTION_TIER);
  const tools: PickedTool[] = [];
  for (const t of await getCollection('tools')) {
    // 写了 pick 却没配图的条目进不了推荐页，check_tools.mjs 会报出来
    if (!t.data.pick || !t.data.image) continue;
    tools.push({ id: t.id, data: { ...t.data, pick: t.data.pick, image: t.data.image }, body: t.body ?? '' });
  }
  tools.sort((a, b) => a.data.pick.order - b.data.pick.order || a.data.name.localeCompare(b.data.name, 'zh'));
  return { skills: [...strong, ...caution], caution: caution.length, scored: tested, tools };
}
