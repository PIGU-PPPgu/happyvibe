// 资源中心页头的计数。课件只计自产，Skill 只计已实测的，推荐只计推荐页上列出的。
import { getCollection } from 'astro:content';
import { loadPicks } from './picks';

export interface HubCounts {
  courseware: number;
  skills: number;
  tools: number;
  picks: number;
}

export async function hubCounts(): Promise<HubCounts> {
  const [resources, skills, tools, picks] = await Promise.all([
    getCollection('resources'),
    getCollection('skills'),
    getCollection('tools'),
    loadPicks(),
  ]);
  return {
    courseware: resources.filter((r) => r.data.kind !== 'external').length,
    skills: skills.filter((s) => s.data.status === 'tested').length,
    tools: tools.length,
    picks: picks.skills.length + picks.tools.length,
  };
}
