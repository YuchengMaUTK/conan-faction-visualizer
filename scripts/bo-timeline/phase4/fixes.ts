/**
 * Phase 4 gate 2 — structural fixes agreed with the reviewer (Sherma) after gate 1.
 * Pure: takes the base dataset (main before phase 4) and returns the fixed copy + a change list.
 * Applied before the candidates (data-candidates/phase4/raw/items.json), see build.ts.
 * Every wiki-backed number cites its page + revid (data-candidates/phase4/pages.json).
 */
import type { Change } from '../apply-lib.ts';

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** level-2 sub-arcs (gate 1 candidates arc-c01…c11, all accepted; "伤疤赤井篇" renamed "疤痕赤井篇") */
export function subArcs(candidates: any[]): any[] {
  return candidates.map((a, i) => {
    const out: any = { id: `arc-2${String(i + 1).padStart(2, '0')}`, name: a.name === '伤疤赤井篇' ? '疤痕赤井篇' : a.name, description: a.description };
    for (const k of ['startEpisodeIndex', 'startChapterIndex', 'endEpisodeIndex', 'endChapterIndex']) if (a[k] !== undefined) out[k] = a[k];
    out.level = 2;
    return out;
  });
}

export function applyPhase4Fixes(input: any, arcCandidates: any[]): { data: any; changes: Change[] } {
  const data = clone(input);
  const changes: Change[] = [];
  const add = (candidateId: string, kind: string, summary: string, note?: string) =>
    changes.push({ section: 'manual', candidateId, kind, action: 'patch', confidence: 'high', summary, ...(note ? { note } : {}) });
  const entity = (id: string) => data.entities.find((e: any) => e.entity_id === id);
  const persona = (id: string) => data.entities.flatMap((e: any) => e.personas).find((p: any) => p.persona_id === id);
  const link = (a: string, b: string) =>
    data.links.find((l: any) => (l.source_persona_id === a && l.target_persona_id === b) || (l.source_persona_id === b && l.target_persona_id === a));
  const arc = (id: string) => data.storyArcs.find((x: any) => x.id === id);

  // --- 一、conflicts ---
  const camel = link('p_akai_fbi', 'p_andre_camel');
  if (!camel) throw new Error('link p_akai_fbi – p_andre_camel missing');
  const before = JSON.stringify(camel.revealedAt);
  camel.revealedAt = { episodeIndex: 502, chapterIndex: 607 };
  add('fix4-link-akai-camel', 'patchLink', `关系 p_akai_fbi ↔ p_andre_camel「${camel.label.zh}」revealedAt ${before} → ch607 / ep502（卡迈尔坦白当年失误的一话，Volume 58 File 607 / Clash of Red and Black ep502）；label 不动`);
  add('fix4-okiya-keep', 'note', 'p_akai_okiya.revealedAt 保持 ch824 / ep704（读者在列车结尾看到那双眼睛就等于揭晓）；File 897 是正式确认，写进 evt-bo-s33-04 的 note');
  add('fix4-moroboshi-keep', 'note', 'p_akai_bo.revealedAt 保持 ep497（Clash of Red and Black 页把 598–599 话对到第 497 集）');

  // --- 二-3 若狭留美 = 浅香 ---
  const rumi = entity('e_rumi_wakasa');
  if (!rumi.personas.some((p: any) => p.persona_id === 'p_asaka')) {
    rumi.personas.push({
      persona_id: 'p_asaka',
      name: { en: 'Rachel Asaka', ja: '浅香', zh: '浅香' },
      faction: 'RED',
      avatar: rumi.personas[0].avatar,
      codename: null,
      is_default_display: false,
      description: { en: "Amanda Hughes' bodyguard 17 years ago", zh: '17 年前阿曼达·休斯的保镖', ja: '17年前のアマンダ・ヒューズのボディーガード' },
      revealedAt: { episodeIndex: 1167, chapterIndex: 1109 },
      hiddenUntilRevealed: true,
    });
  }
  add('fix4-asaka', 'addPersona', '若狭留美新增身份 p_asaka「浅香」（hiddenUntilRevealed，revealedAt ch1109 / ep1167）；头像沿用若狭本人（揭晓前不显示）', 'The Queen\'s Gambit（File 1109）里柯南和赤井确认若狭就是浅香。');
  const moved: string[] = [];
  for (const other of ['p_amanda_hughes', 'p_kohji_haneda']) {
    const l = link('p_rumi_wakasa', other);
    if (!l) continue;
    if (l.source_persona_id === 'p_rumi_wakasa') l.source_persona_id = 'p_asaka'; else l.target_persona_id = 'p_asaka';
    if (other === 'p_amanda_hughes') { l.label.zh = '养母与养女（浅香是她的保镖）'; l.label.en = 'Adoptive mother and daughter (her bodyguard)'; }
    moved.push(`${other}「${l.label.zh}」`);
  }
  add('fix4-asaka-links', 'patchLink', `17 年前以浅香身份成立的关系改挂到 p_asaka：${moved.join('、')}（revealedAt 都是 ch1109 / ep1167，不变）`,
    '保留在 p_rumi_wakasa 上：与赤井务武「十七年前曾挺身保护她」（revealedAt ch1099 / ep1149，是若狭在海滨案里自己的回忆，早于浅香揭晓，挂到隐藏身份会违反\"关系不能早于隐藏身份揭晓\"）；与朗姆「复仇对象」、黑田、小林、柯南、灰原（都是现在的若狭）。');

  // --- persona-scoped status (二-2): Scotch's death is Hiromitsu's death ---
  const scotchDeath = data.characterEvents.find((e: any) => e.id === 'evt-bo-scotch-death');
  if (scotchDeath?.persona_id) {
    delete scotchDeath.persona_id;
    add('fix4-scotch-death', 'patchEvent', 'evt-bo-scotch-death（DEATH ch937 / ep836）去掉 persona_id，作用于整个 e_hiromitsu_morofushi',
      '带 persona_id 的 DEATH 现在只作用于那个身份；苏格兰的死就是诸伏景光本人的死，挂在 p_scotch 上会让 File 1021 合并后的诸伏景光显示为存活。');
  }

  // --- 三、existing data ---
  const m = data.episodeChapterMappings.find((x: any) => x.episodeIndex === 1077 && x.chapterIndex === 1105);
  if (m) {
    m.chapterIndex = 1061;
    data.episodeChapterMappings.sort((a: any, b: any) => a.chapterIndex - b.chapterIndex || a.episodeIndex - b.episodeIndex);
    add('fix4-map-1077', 'episodeChapterMapping', '集话映射 ep1077 ↔ ch1105 → ep1077 ↔ ch1061（FBI 连续杀害事件：动画 1077–1079 = 漫画 1061–1066，Volume 100 / Kanenori Wakita 页）', 'publicationDate 保留 2023-04（第 1077 集的播出月）。');
  }
  const a11 = arc('arc-011');
  if (a11) {
    const was = JSON.stringify({ ep: [a11.startEpisodeIndex, a11.endEpisodeIndex], ch: [a11.startChapterIndex, a11.endChapterIndex] });
    a11.startEpisodeIndex = 1029; a11.endEpisodeIndex = 1061;
    delete a11.startChapterIndex; delete a11.endChapterIndex;
    add('fix4-arc-011', 'storyArc', `arc-011 警察学校篇 ${was} → 动画 ep1029–1061，无漫画话数`,
      '警察学校篇是外传漫画《Wild Police Story》，不在正篇漫画里（所以漫画模式下没有这个标签）；动画分五集播出：CASE.松田阵平 ep1029、伊达航 ep1038、萩原研二 ep1042、诸伏景光 ep1061，降谷零是 R133（重制版编号，不计）。来源：Police Academy Arc Wild Police Story CASE.* 各页。');
  }
  const a12 = arc('arc-012');
  if (a12) { a12.startChapterIndex = 1061; add('fix4-arc-012', 'storyArc', 'arc-012 FBI连续杀害事件 startChapterIndex 1062 → 1061'); }
  const a13 = arc('arc-013');
  if (a13 && a13.startEpisodeIndex === 1144) {
    delete a13.startEpisodeIndex;
    add('fix4-arc-013', 'storyArc', 'arc-013 混沌篇 去掉 startEpisodeIndex（原来照抄了 1144）：File 1144 还没有动画化，动画模式下不显示这个标签', 'Volume 108 各话页面的 anime 栏为空。');
  }
  for (const [id, evt] of [['e_rikumichi_kusuda', 'evt-bo-s29-02'], ['e_ethan_hondou', 'evt-bo-s29-05']]) {
    const e = entity(id);
    if (e.status !== 'dead') { e.status = 'dead'; add(`fix4-status-${id}`, 'entityStatus', `${id} status alive → dead（DEATH 事件用本期的 ${evt}）`); }
  }

  // --- PR #4 review round 1 ---
  const bourbon = persona('p_furuya_bourbon');
  if (!bourbon.silhouetteUntilRevealed) {
    bourbon.silhouetteUntilRevealed = true;
    add('fix4-bourbon-silhouette', 'patchPersona', 'p_furuya_bourbon 加 silhouetteUntilRevealed：revealedAt（File 823 / ep704）之前一律画成"波本 ?"剪影，揭晓合并后才用安室的头像', '验收意见：File 793–823（动画 667–704）之间用安室的脸就是剧透。');
  }
  const akemi = entity('e_akemi');
  if (akemi.first_appearance?.anime_episode === 13) {
    akemi.first_appearance.anime_episode = 128;
    akemi.first_appearance.note = "Akemi Miyano page (revid 407671) infobox: 'She is reintroduced in 128, though her previous appearance is ignored'. Anime first appearance counted as episode 128 (episode 13 is also left out of public/appearances.json); manga stays File 13.";
    const join = data.characterEvents.find((e: any) => e.id === 'evt-006');
    if (join && join.episodeIndex === 13) join.episodeIndex = 128;
    add('fix4-akemi-anime', 'firstAppearance', '宫野明美 动画首次登场 ep13 → ep128（漫画保持 File 13），JOIN evt-006 同步改为 ep128 / ch13', 'Akemi Miyano 页 revid 407671 的 infobox：动画第 13 集的登场在第 128 集重新改编时被忽略（"She is reintroduced in 128, though her previous appearance is ignored"）；first_appearance.note 写明了原因。');
  }

  // --- 四、story arcs: level 1 = the 13 existing ones, level 2 = the 11 candidates ---
  for (const a of data.storyArcs) if (a.level === undefined) a.level = 1;
  const subs = subArcs(arcCandidates);
  for (const s of subs) if (!data.storyArcs.some((x: any) => x.id === s.id)) data.storyArcs.push(s);
  add('fix4-arc-levels', 'storyArc', `storyArcs 加 level：现有 13 个为 level 1；新增 level 2 子篇章 ${subs.length} 个（${subs.map((s) => `${s.id} ${s.name}`).join('、')}）`);

  return { data, changes };
}
