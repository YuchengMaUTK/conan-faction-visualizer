/**
 * Builds the per-section LLM prompt. Kept in one place so the prompt is
 * versioned with the code and the extraction is reproducible.
 */
export const PROMPT_VERSION = '2';

export function buildPrompt(input: any): string {
  return `你是《名侦探柯南》剧情数据整理助手。请根据下面这一节黑衣组织时间线，抽取结构化候选数据。

## 小节
- 标题：${input.title}
- 漫画话数：${input.chapters.start}–${input.chapters.end}
- 动画集数：${input.episodes.start}–${input.episodes.end}
- 来源：${JSON.stringify(input.source)}

## 本节链接到的人物（只能使用这里列出的 entity_id / persona_id）
${JSON.stringify(input.people, null, 2)}

## 正文（英文 wiki 原文纯文本，仅供理解，不要照抄）
${input.text}

## 输出要求
只输出一个 JSON 数组，不要任何其他文字。每个元素是下列之一：

1. 角色事件
{"kind":"characterEvent","persona_id":"<事件发生时使用的身份>","data":{"entity_id":"e_…","type":"JOIN|LEAVE|DEATH|EXPOSED|DEFECT|PLOT|FAKE_DEATH","episodeIndex":<int>,"chapterIndex":<int>,"description":"<中文>"},"description":"<中文>","confidence":"high|medium|low","confidence_reason":"<非 high 时必填>"}
   - JOIN / LEAVE / DEATH / EXPOSED / DEFECT（叛逃）会改变角色状态，只在状态真的变化时使用。
   - PLOT：主线剧情节点（被灌药变小、变装冒充他人、追查某人等），只做时间轴标注，不改变状态。
   - FAKE_DEATH：假死（表世界按已死亡显示，上帝视角按存活显示）。真正死亡用 DEATH。
   - 变装和卧底身份用 persona 表示：启用某个已有身份用 JOIN 并填 persona_id；冒充别人（没有对应 persona）用 PLOT，在描述里写清楚。
   - persona_id 必须属于同一个 entity。不要为已经登场过的同一身份重复写 JOIN。
2. 关系连线（静态关系边）
{"kind":"link","data":{"source_persona_id":"p_…","target_persona_id":"p_…","type":"romantic|family|master_apprentice|colleague|rivalry|friendship|superior_subordinate","label":{"en":"…","zh":"…","ja":"…"},"status":"<可选>"},"description":"<中文>","confidence":"…","confidence_reason":"…"}
   - 关系要挂到正确的 persona：例如对组织成员身份（诸星大/Rye）的关系用 p_akai_bo，FBI 身份用 p_akai_fbi，冲矢昴用 p_akai_okiya；灰原哀用 p_haibara，组织时期的雪莉用 p_miyano_shiho。
3. 关系状态事件（仅限恋爱类关系：UNCONFESSED / CONFESSED / DATING / CONFIRMED / SEPARATED）
{"kind":"relationshipEvent","data":{"relationshipId":"rel-<a>-<b>","episodeIndex":<int>,"chapterIndex":<int>,"newStatus":"…","description":"<中文>"},"description":"<中文>","confidence":"…"}
4. 新事件类型提案（现有类型都不合适时才用；不会被合并）
{"kind":"eventTypeProposal","data":{"type":"PLOT","meaning":"<中文>","statusEffect":"<对状态的影响>"},"description":"<中文>","confidence":"…"}
5. 对现有数据的纠错
{"kind":"correction","data":{"collection":"characterEvents|entities","id":"<事件 id 或 entity_id>","patch":{…}},"description":"<中文>","confidence":"…","confidence_reason":"…"}

规则：
- description 用中文自己写 1–2 句，不要翻译或照抄 wiki 原文。
- episodeIndex / chapterIndex 必须落在本节范围内，取事件实际发生的那一话/集。
- confidence 不是 high 时，confidence_reason 写明原因（例如动画与漫画顺序不同、原文表述含糊、身份推断）。
- 不要输出 id 和 source，脚本会自动补上。如果依据了本页以外的 wiki 页面，加上 "extra_sources":[{"page":"<页面名>","revid":<修订号>}]。
`;
}
