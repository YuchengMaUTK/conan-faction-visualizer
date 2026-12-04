/**
 * Phase 5 gate 1 — hand-written relationship-event candidates, read from the wiki pages fetched by
 * fetch.ts / fetch-extra.ts (revids in data-candidates/phase5/pages.json). Descriptions are our own
 * Chinese summaries. build.ts turns this into data-candidates/phase5/*.
 *
 * Time fields follow the existing convention: ch = manga File number (chapterIndex), ep = anime episode
 * (episodeIndex). Changes that happened before the series and are told in a flashback use the first
 * File / episode where the wiki says the story is told (same as phase 4's revt-bo-s29-01).
 */

export type Status =
  | 'UNCONFESSED' | 'CONFESSED' | 'DATING' | 'CONFIRMED' | 'SEPARATED'
  | 'ESTRANGED' | 'RECONCILED' | 'ALLIED' | 'BETRAYED' | 'ENDED_BY_DEATH';

export interface Cand {
  id: string;
  a: string; // persona ids, either order
  b: string;
  ch?: number;
  ep?: number;
  status: Status;
  desc: string;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
  src: { page: string; section?: string };
  also?: string[];
  /** tie-break when several events of one relationship sit on the same File/episode */
  order?: number;
}

export const CANDIDATES: Cand[] = [
  // ---- 赤井 ↔ 明美 --------------------------------------------------------------------------
  {
    id: 'revt5-akai-akemi-death', a: 'p_akai_bo', b: 'p_akemi', ch: 599, ep: 497, status: 'ENDED_BY_DEATH', order: 2,
    desc: '詹姆斯讲出赤井的过去：分开两年后，明美在十亿日元抢劫案后被琴酒杀害，赤井一直留着她死前发来的最后一封短信。',
    confidence: 'high',
    reason: '明美死于正篇开头（漫画 File 16 / 动画第 128 集），但她和诸星大的恋人关系到 File 599 / 第 497 集才讲出来（link 和 p_akai_bo 的 revealedAt 都在这里），所以取揭晓点；排在现有 revt-bo-s29-01（SEPARATED，同一话）之后。',
    src: { page: 'Shuichi Akai timeline', section: 'The Black Organization\'s counterattack (599-605 / 498-503)' },
    also: ['Shuichi Akai and Akemi Miyano', 'Akemi Miyano'],
  },
  // ---- 赤井 ↔ 朱蒂 --------------------------------------------------------------------------
  {
    id: 'revt5-akai-jodie-ex', a: 'p_akai_fbi', b: 'p_jodie', ch: 677, ep: 563, status: 'SEPARATED',
    desc: '朱蒂和赤井五年前交往过；赤井为卧底接近明美、又真的爱上了她，于是和朱蒂分手。',
    confidence: 'high',
    reason: 'Shuichi Akai 页引 File 677 "The Fated Individual"；Jodie 页把 677–679 对到动画 563–564。现有 link「前恋人」没有 revealedAt，等于从第 1 集就剧透了这段过去（只列出，没有改）。',
    src: { page: 'Shuichi Akai', section: 'Relationships analysis › Jodie Starling' },
    also: ['Jodie Starling'],
  },
  // ---- 降谷 ↔ 赤井 --------------------------------------------------------------------------
  {
    id: 'revt5-furuya-akai-scarlet', a: 'p_furuya_psb', b: 'p_akai_fbi', ch: 898, ep: 783, status: 'ESTRANGED',
    desc: '绯色篇：降谷想抓住赤井、借此在组织里往上爬；赤井在电话里叫出降谷零的本名，说两人目标相同、不想与他为敌，并为"那件事"道歉——两人的旧怨第一次摆上台面。',
    confidence: 'medium',
    reason: 'Rei Furuya timeline 写明"Shuichi\'s and Rei\'s hostility come from an incident involving an unspecified man, about whom Shuichi says he regrets"。关口 2 按验收决定把 link revealedAt 提前到 ch898 / ep783、基础 label 改为「宿怨（降谷执意要抓赤井）」；这一条的描述不提苏格兰，苏格兰之死这个原因由 ch938 那一条说出。',
    src: { page: 'Rei Furuya timeline', section: 'Scarlet Showdown (894-898 / 781-783)' },
    also: ['Shuichi Akai and Rei Furuya', 'Shuichi Akai timeline'],
  },
  {
    id: 'revt5-furuya-akai-scotch', a: 'p_furuya_psb', b: 'p_akai_fbi', ch: 938, ep: 837, status: 'ESTRANGED',
    desc: '少女乐队案：世良说出哥哥是赤井秀一时，降谷心里认定正是她哥哥杀了苏格兰——结怨的原因第一次点明。',
    confidence: 'high',
    reason: 'Rei Furuya 页：When she announces aloud that her brother\'s name is Shuichi Akai, Rei inwardly comments that her brother had killed Scotch（Girls Band 936–938 / 836–837）。与现有 link revealedAt 一致。',
    src: { page: 'Rei Furuya', section: 'Relationships › Masumi Sera' },
    also: ['Shuichi Akai timeline', 'Shuichi Akai and Rei Furuya'],
  },
  {
    id: 'revt5-furuya-akai-truth-reader', a: 'p_furuya_psb', b: 'p_akai_fbi', ch: 954, ep: 866, status: 'ESTRANGED',
    desc: '读者得知真相：苏格兰是自尽的。背叛的舞台的回忆里，赤井本想劝住身份暴露的苏格兰，却因为降谷上楼的脚步声功亏一篑，随后揽下了"处决叛徒"的罪名；降谷本人仍不知道，误会照旧。',
    confidence: 'medium',
    reason: '状态不变（仍是误会），只作为关系大事记里的一条；wiki 明确写到目前为止降谷没有得知真相（"maybe one day the author will let everything be cleared"），所以没有"真相大白"事件。',
    src: { page: 'Shuichi Akai and Rei Furuya', section: 'Timeline › Past' },
    also: ['Rei Furuya', 'Shuichi Akai timeline'],
  },
  // ---- 降谷（安室） ↔ 柯南 --------------------------------------------------------------------
  // ---- 基尔 ↔ FBI（赤井） -------------------------------------------------------------------
  {
    id: 'revt5-kir-fbi-allied', a: 'p_akai_fbi', b: 'p_kir', ch: 604, ep: 500, status: 'ALLIED',
    desc: '赤井和柯南识破她是 CIA 卧底；基尔答应配合计划回到组织，并继续向 FBI 传递情报。',
    confidence: 'high',
    reason: 'Shuichi Akai timeline（599–605 / 498–503）：Kir agrees to their plan… and promises to funnel information back to the FBI；时间点取现有 evt-bo-s29-04（ch604 / ep500）。',
    src: { page: 'Shuichi Akai timeline', section: 'The Black Organization\'s counterattack (599-605 / 498-503)' },
    also: ['Hidemi Hondou'],
  },
  // ---- 赤井 ↔ 柯南 --------------------------------------------------------------------------
  {
    id: 'revt5-akai-conan-allied', a: 'p_akai_fbi', b: 'p_conan', ch: 604, ep: 500, status: 'ALLIED',
    desc: '红与黑的冲击：赤井和柯南在医院天台交换计划，一起说服基尔回组织，又合谋了来叶山的假死。',
    confidence: 'medium',
    reason: 'Shuichi Akai timeline：Akai was introduced to Conan, and the two worked on a plan…；两人第一次明确合作在 599–605，取基尔答应合作的 ch604 / ep500。现有 link「搭档」没有 revealedAt。',
    src: { page: 'Shuichi Akai timeline', section: 'Red vs. Black (595-609 / 495-504)' },
  },
  // ---- 宫野志保 ↔ 组织 ----------------------------------------------------------------------
  {
    id: 'revt5-shiho-gin-defect', a: 'p_gin', b: 'p_miyano_shiho', ch: 178, ep: 129, status: 'BETRAYED',
    desc: '姐姐被琴酒杀害后，雪莉拒绝继续研究，被关押时服下 APTX4869 变小逃出组织；琴酒下令把她找回来，死活不论。',
    confidence: 'high',
    reason: 'Shiho Miyano 页 Escape from the Black Organization；时间点取现有 evt-bo-s10-01（DEFECT，ch178 / ep129），也是 p_miyano_shiho 的 revealedAt。',
    src: { page: 'Shiho Miyano', section: 'Plot overview › Escape from the Black Organization' },
    also: ['Gin and Sherry'],
  },
  {
    id: 'revt5-shiho-vodka-defect', a: 'p_vodka', b: 'p_miyano_shiho', ch: 178, ep: 129, status: 'BETRAYED',
    desc: '雪莉叛逃，原本的组织同伴伏特加奉琴酒之命追捕她。',
    confidence: 'medium',
    reason: 'Shiho Miyano 页 Relationships › Gin：ordering Vodka to bring her back dead or alive。',
    src: { page: 'Shiho Miyano', section: 'Relationships analysis › Gin' },
  },
  // ---- 赤井（诸星大） ↔ 琴酒 ----------------------------------------------------------------
  {
    id: 'revt5-rye-gin-exposed', a: 'p_akai_bo', b: 'p_gin', ch: 599, ep: 497, status: 'BETRAYED',
    desc: 'FBI 埋伏琴酒的行动因卡迈尔失误败露，组织发现"莱伊"诸星大是 FBI 卧底，琴酒没有现身。',
    confidence: 'medium',
    reason: 'Gin and Shuichi Akai 页 Background（File 599 pg 9–10）；与现有 evt-bo-s29-03（EXPOSED）同一点。',
    src: { page: 'Gin and Shuichi Akai', section: 'Background' },
    also: ['Shuichi Akai timeline'],
  },
  // ---- 一方死亡 ------------------------------------------------------------------------------
  {
    id: 'revt5-date-natalie-death', a: 'p_wataru_date', b: 'p_natalie_kuruma', ch: 808, ep: 683, status: 'ENDED_BY_DEATH',
    desc: '伊达航在车祸中殉职，娜塔莉得知后绝望轻生（在「拼命的爱之广播」篇中揭晓）。',
    confidence: 'high',
    reason: 'Wataru Date 页 Relationships › Natalie Kuruma；Overnight Deadline 804–808 / 681–683，与现有 link revealedAt 和 evt-p3-natalie-death 一致。',
    src: { page: 'Wataru Date', section: 'Relationships › Natalie Kuruma' },
  },
  {
    id: 'revt5-matsuda-sato-death', a: 'p_jinpei_matsuda', b: 'p_sato', ch: 373, ep: 304, status: 'ENDED_BY_DEATH',
    desc: '三年前松田在摩天轮上拆弹时殉职，最后一条短信告诉佐藤下一个爆炸地点，也说出了对她的心意。',
    confidence: 'high',
    reason: 'Wataru Takagi and Miwako Sato 页 369–373 / 304（Sato deletes her last message from Matsuda, the one where he… confessed his love）；Ninzaburo Shiratori 页同案回忆。与现有 link revealedAt 一致。',
    src: { page: 'Wataru Takagi and Miwako Sato', section: 'Volume 36: File 369-373 / Episode 304' },
    also: ['Ninzaburo Shiratori'],
  },
  {
    id: 'revt5-calvados-vermouth-death', a: 'p_calvados', b: 'p_vermouth', ch: 434, ep: 345, status: 'ENDED_BY_DEATH',
    desc: '满月之夜，卡尔瓦多斯双腿被赤井打伤、又被贝尔摩德丢下，在码头开枪自尽。',
    confidence: 'high',
    reason: 'Calvados 页（"was dead by the end of the mission"）、Vermouth timeline Halloween Party Case；时间点取现有 evt-bo-s24-02（ch434 / ep345）。',
    src: { page: 'Calvados' },
    also: ['Vermouth timeline'],
  },
  // ---- 园子 ↔ 京极 --------------------------------------------------------------------------
  {
    id: 'revt5-sonoko-makoto-dating', a: 'p_sonoko_suzuki', b: 'p_makoto_kyogoku', ch: 221, ep: 154, status: 'DATING',
    desc: '伊豆度假：京极真救下园子后说出"世界上最爱你的人"这句告白，两人从此开始交往（随后京极出国比赛，变成异地恋）。',
    confidence: 'high',
    reason: 'Sonoko Suzuki and Makoto Kyogoku 页 219–221 / 153–154：Makoto confessing…；In the omake, Ran reveals that Makoto and Sonoko has begun dating。告白和交往在同一话，只记一条 DATING。',
    src: { page: 'Sonoko Suzuki and Makoto Kyogoku', section: 'Volume 22: Files 219-221 / Episodes 153-154' },
    also: ['Sonoko Suzuki'],
  },
  // ---- 白鸟 ↔ 小林 / 高木 --------------------------------------------------------------------
  {
    id: 'revt5-shiratori-kobayashi-dating', a: 'p_ninzaburo_shiratori', b: 'p_sumiko_kobayashi', ch: 708, ep: 585, status: 'DATING',
    desc: '小林老师因为自己长得像佐藤而误会白鸟，冷淡了一阵；白鸟当着她的面重复了当年在书店说过的那段法条，小林终于认出他就是那个男孩，白鸟表白，两人开始交往。',
    confidence: 'high',
    reason: 'Ninzaburo Shiratori 页 Relationships › Sumiko Kobayashi（File 706–708）；Ninzaburo Shiratori and Sumiko Kobayashi 页 Volume 68 File 708 / Episode 585。',
    src: { page: 'Ninzaburo Shiratori and Sumiko Kobayashi', section: 'Volume 68: File 708 / Episode 585' },
    also: ['Ninzaburo Shiratori'],
  },
  {
    id: 'revt5-takagi-shiratori-reconciled', a: 'p_takagi', b: 'p_ninzaburo_shiratori', ch: 705, ep: 583, status: 'RECONCILED',
    desc: '白鸟认定小林才是自己的初恋，辞去"佐藤美和子防卫线"总指挥，让其他警官别再妨碍高木和佐藤——两个情敌从此成了普通同事。',
    confidence: 'medium',
    reason: 'Ninzaburo Shiratori 页引 File 705 "Kobayashi-sensei\'s Love"；Wataru Takagi 页：after Takagi and Sato became a couple and Shiratori was in a relationship with Kobayashi, Shiratori and Takagi became cordial colleagues。动画取 Kobayashi-sensei\'s Love 第一集 583。',
    src: { page: 'Ninzaburo Shiratori', section: 'Relationships › Sumiko Kobayashi' },
    also: ['Wataru Takagi'],
  },
  // ---- 高木 ↔ 佐藤 --------------------------------------------------------------------------
  {
    id: 'revt5-takagi-sato-kiss', a: 'p_sato', b: 'p_takagi', ch: 673, ep: 535, status: 'CONFIRMED',
    desc: '高木为保护他人中枪后保住性命，佐藤在病房里主动吻了他——两人关系正式确定。',
    confidence: 'medium',
    reason: 'Wataru Takagi and Miwako Sato 页 Volume 64 Files 667–673 / Episodes 534–535（Sato thus kisses Takagi on the spot）；Miwako Sato 页把这一案（Whistling Killer Case）记为 670–673 / 534–535，取最后一话 673。用 CONFIRMED（现有值，确定关系）表示第一次接吻；这一步算不算"确定关系"请验收判断。',
    src: { page: 'Wataru Takagi and Miwako Sato', section: 'Volume 64: Files 667-673 / Episodes 534-535' },
    also: ['Miwako Sato'],
  },
  // ---- 由美 ↔ 秀吉 --------------------------------------------------------------------------
  {
    id: 'revt5-yumi-shukichi-ex', a: 'p_yumi_miyamoto', b: 'p_shukichi_haneda', ch: 847, ep: 731, status: 'SEPARATED',
    desc: '由美在案发现场隔壁重遇大学时代的男友秀吉；她当年提出分手、又一直等不到联络，坚持称他是"前男友"，秀吉却以为两人还在交往。',
    confidence: 'high',
    reason: 'Shukichi Haneda and Yumi Miyamoto 页 Volume 80 Files 847–849 / Episodes 731–732。与现有 link revealedAt 一致。',
    src: { page: 'Shukichi Haneda and Yumi Miyamoto', section: 'Volume 80: File 847-849 / Episodes 731-732' },
    also: ['Yumi Miyamoto'],
  },
  {
    id: 'revt5-yumi-shukichi-together', a: 'p_yumi_miyamoto', b: 'p_shukichi_haneda', ch: 1043, ep: 1033, status: 'DATING',
    desc: '两人已经复合并开始同居；由美怀疑秀吉行踪可疑而跟踪他，结果他只是在和棋士们练棋。',
    confidence: 'medium',
    reason: 'Shukichi Haneda and Yumi Miyamoto 页 Volume 98 Files 1043–1046 / Episodes 1033–1035（because they had started living together）。File 902 的吻之后 wiki 写明"still have not gotten back together"（928–930），所以复合点取第一次写到同居的这一案的开头。',
    src: { page: 'Shukichi Haneda and Yumi Miyamoto', section: 'Volume 98: Files 1043-1046 / Episodes 1033-1035' },
  },
  // ---- 千叶 ↔ 三池 --------------------------------------------------------------------------
  {
    id: 'revt5-chiba-miike-recognized', a: 'p_kazunobu_chiba', b: 'p_naeko_miike', ch: 1017, ep: 974, status: 'CONFESSED',
    desc: '交通部女警连续杀人案：苗子用十三年前千叶说过的话拦住闯红灯的他，千叶终于认出她就是儿时的苗子，苗子抱住他说"太慢了"。',
    confidence: 'low',
    reason: 'Kazunobu Chiba and Naeko Miike 页 1013–1017 / 971–974。是相认和拥抱，不是明确的告白；用 CONFESSED（互明心意）还是 CONFIRMED，请验收判断。',
    src: { page: 'Kazunobu Chiba and Naeko Miike', section: 'Volume 95-96: Files 1013-1017 / Episode 971-974' },
    also: ['Naeko Miike'],
  },
  {
    id: 'revt5-chiba-miike-dating', a: 'p_kazunobu_chiba', b: 'p_naeko_miike', ch: 1043, ep: 1033, status: 'DATING',
    desc: '两人已是情侣（wiki 说目前同居），会为奶油炖菜要不要浇在饭上这种小事吵架。',
    confidence: 'medium',
    reason: 'Kazunobu Chiba and Naeko Miike 页 Relationship analysis（After recognizing each other, their relationship develops quickly, and currently they are living together）和 Volume 98 Files 1043–1046 / Episodes 1033–1035；取第一次明确以情侣身份出现的这一案。',
    src: { page: 'Kazunobu Chiba and Naeko Miike', section: 'Volume 98: Files 1043-1046 / Episode 1033-1035' },
  },
  // ---- 平次 ↔ 和叶 --------------------------------------------------------------------------
  {
    id: 'revt5-heiji-kazuha-confessed', a: 'p_heiji', b: 'p_kazuha_toyama', ch: 1133, status: 'CONFESSED',
    desc: '大阪 Harukas 展望台：平次又一次错过表白时机，懊恼地说出"只是想告诉和叶我喜欢她"，被赶来的和叶听见；和叶追问，平次承认是真的。',
    confidence: 'high',
    reason: 'Heiji Hattori and Kazuha Toyama 页 Volume 106 Files 1129–1133（Detective Play Murder Case）。动画尚未播出，只填 chapterIndex（动画模式下不显示）。此前多次表白被打断（931–935、958–962、1018–1021、1039–1042、1067–1069…）都没有改变状态，不单列。',
    src: { page: 'Heiji Hattori and Kazuha Toyama', section: 'Volume 106: File 1129-1133' },
    also: ['Heiji Hattori'],
  },
  // ---- 小五郎 ↔ 妃英理 ------------------------------------------------------------------------
  {
    id: 'revt5-kogoro-eri-separated', a: 'p_kogoro', b: 'p_eri_kisaki', ch: 105, ep: 32, status: 'SEPARATED',
    desc: '妃英理第一次登场：她和小五郎是从小的恋人、结婚多年，但十年前因性格冲突分居，兰一直想让父母复合。',
    confidence: 'medium',
    reason: 'Kogoro Mouri and Eri Kisaki 页 Relationship analysis（married… with the last ten spent separately）；Eri Kisaki 页引 Volume 11 File 107。时间点取现有 link revealedAt（ch105 / ep32）。家人关系用 SEPARATED（分居）是否合适请验收判断；至今没有复合，不加后续事件。',
    src: { page: 'Kogoro Mouri and Eri Kisaki', section: 'Relationship analysis' },
    also: ['Eri Kisaki'],
  },
  // ---- 若狭 ↔ 黑田 --------------------------------------------------------------------------
  {
    id: 'revt5-wakasa-kuroda-grudge', a: 'p_rumi_wakasa', b: 'p_hyoue_kuroda', ch: 1109, ep: 1167, status: 'ESTRANGED',
    desc: '十七年前的回忆：浅香醒来时看到黑田在羽田浩司的房间里，误以为他就是凶手，扑上去和他搏斗直到被打晕——这就是两人之间敌意的来源。',
    confidence: 'medium',
    reason: 'Rumi Wakasa 页 Chess Tournament Murder Case（1103–1109 / 1164–1167）回忆；Hyoue Kuroda 小节：Kuroda suspects… she thinks him as the murderer。现有 link「彼此提防」revealedAt ch989 / ep910 已经画出关系，这一条只补原因；wiki 没写误会是否解开。',
    src: { page: 'Rumi Wakasa', section: 'Chess Tournament Murder Case (1103-1109 / 1164-1167)' },
    also: ['Hyoue Kuroda'],
  },
];

/** Change points found on the wiki that do not map to one of the 304 existing links. */
export const UNMATCHED: { who: string; ch?: number; ep?: number; desc: string; why: string; src: { page: string } }[] = [
  {
    who: '赤井秀一（FBI） ↔ 琴酒', ch: 504, ep: 425,
    desc: '黑色冲击：赤井从 700 码外狙击琴酒，叫他"亲爱的恋人（宿敌）"，两人在正篇第一次正面交锋。',
    why: '现有只有 p_akai_bo ↔ p_gin「宿敌」（revealedAt ch599 / ep497），没有 p_akai_fbi ↔ p_gin；ch504 时诸星大身份还没揭晓。可新增 link 或把这条挂到 p_akai_bo 上（会早于其 revealedAt）。',
    src: { page: 'Gin and Shuichi Akai' },
  },
  {
    who: '宫野志保 ↔ 黑衣组织（整体）', ch: 178, ep: 129,
    desc: '叛逃。',
    why: '组织不是一个 persona，没有对应的 link；已用 p_gin / p_vodka ↔ p_miyano_shiho 两条 BETRAYED 代替，角色本身的 DEFECT 事件已有 evt-bo-s10-01。',
    src: { page: 'Shiho Miyano' },
  },
  {
    who: '降谷零 ↔ 苏格兰（诸星大视角）', ch: 954, ep: 866,
    desc: '赤井在天台劝苏格兰别自尽，苏格兰听到脚步声后自尽，赤井揽下罪名。',
    why: '现有 p_akai_bo ↔ p_scotch「组织时期一同执行狙击任务」可以挂一条 ENDED_BY_DEATH，但苏格兰的死已有 DEATH 事件（evt-bo-scotch-death），建议按下面"由死亡事件自动变灰"的方案统一处理，不单独写。',
    src: { page: 'Shuichi Akai and Rei Furuya' },
  },
];

/** Looked at, but not turned into candidates. */
export const CONSIDERED: { who: string; why: string }[] = [
  { who: '工藤新一 ↔ 毛利兰', why: '现有 revt-001（CONFESSED ch752 / ep621，伦敦）和 revt-003（DATING ch1005 / ep928，清水寺）与 Shinichi Kudo and Ran Mouri 页一致（Holmes\' Revelation 743–752 / 617–621；Scarlet School Trip 1000–1005 / 927–928），不重复。' },
  { who: '高木 ↔ 佐藤（现有 revt-002）', why: '⚠ 现有 DATING 的 chapterIndex 是 422，但 Wataru Takagi and Miwako Sato 页把第一次约会（Metropolitan Police Detective Love Story 5）记为 Files 404–406 / Episodes 358–359；episodeIndex 358 对，chapterIndex 应是 404 左右。只列出，没有改。' },
  { who: '白鸟 ↔ 佐藤', why: '白鸟在 File 705 放弃追求佐藤；现有状态值里没有"放弃/单恋结束"，为一条单恋新增状态不划算。可在关口 2 用 SEPARATED 或不处理。' },
  { who: '平次 ↔ 和叶（多次表白未遂）', why: 'File 912 平次意识到自己的心意、931–935 / 958–962 / 1018–1021 / 1039–1042 / 1067–1069 / 1116–1118 多次表白被打断：状态都还是未表白，不单列。' },
  { who: '由美 ↔ 秀吉（File 902 之吻）', why: 'wiki 在 928–930 写明之后"still have not gotten back together"，不算复合。' },
  { who: '柯南 ↔ 灰原', why: 'Conan Edogawa and Ai Haibara 页：从互不信任到同伴是渐进的，没有可以落到某一话的转折点。' },
  { who: '黑羽快斗 ↔ 中森青子、工藤优作 ↔ 有希子、大和 ↔ 上原、萩原千速 ↔ 横沟', why: '正篇里没有状态变化（快斗和青子的"成为一对"只在《YAIBA》后日谈；上原只是后悔当年没表白）。' },
  { who: '若狭 ↔ 灰原', why: 'File 1163–1166 灰原拉住若狭是情感描写，不是关系状态的变化。' },
  { who: '其他一方死亡的关系（皮斯科、爱尔兰、苏格兰、明美与琴酒、本堂伊森、羽田浩司、阿曼达…）', why: '建议关口 2 由 characterEvents 的 DEATH 自动把这类线画成淡灰色，不逐条写 ENDED_BY_DEATH；只在死亡本身就是这段关系的剧情点时（恋人/爱慕对象）写成事件。' },
];

export const EXISTING_STATUS = [
  { value: 'UNCONFESSED', meaning: '互有好感但没表白', now: 'CP 面板文字"未表白"；关系线不变', draw: '恋爱线默认样式（粉色细虚线），标签"未表白"' },
  { value: 'CONFESSED', meaning: '至少一方已经表白', now: 'CP 面板文字"已表白"；关系线不变', draw: '粉色实线，标签"已表白"' },
  { value: 'DATING', meaning: '交往中（含复合）', now: 'CP 面板文字"交往中"；关系线不变', draw: '玫红实线加粗，标签"交往中"' },
  { value: 'CONFIRMED', meaning: '确定关系（本期用于第一次接吻/明确在一起）', now: 'CP 面板文字"确定关系"；关系线不变', draw: '同 DATING，标签前加小心形"确定关系"' },
  { value: 'SEPARATED', meaning: '分开/分手/分居', now: 'CP 面板文字"已分离"；关系线不变', draw: '原颜色降饱和的虚线，标签"已分开"（家人用"分居"）' },
];

export const STATUS_PROPOSAL = [
  { value: 'ESTRANGED', meaning: '反目/结怨（含一方误会对方）', draw: '橙红色虚线，标签"结怨"' },
  { value: 'RECONCILED', meaning: '和解，回到正常关系', draw: '恢复该关系类型的原颜色实线，变化时闪一下"和解"标签' },
  { value: 'ALLIED', meaning: '合作/结盟（包括暂时休战一起对付共同的敌人）', draw: '青绿色实线，标签"合作"' },
  { value: 'BETRAYED', meaning: '一方背叛另一方（叛逃、卧底暴露、暗中为对立阵营做事）', draw: '深红色实线带折线（闪电）记号，标签"背叛"' },
  { value: 'ENDED_BY_DEATH', meaning: '因一方死亡而结束', draw: '淡灰色细实线（约 35% 不透明），标签"（已故）"；点到线上仍显示原 label 和历史' },
];

export const TEST_NOTES = [
  '说明（关口 2，合并后）：',
  '- **赤井 ↔ 明美**：link 和诸星大身份都在 ch599 / ep497 揭晓，第 100、128 集不画；第 500 集是 `ENDED_BY_DEATH`，history 为 SEPARATED（order 1）→ ENDED_BY_DEATH（order 2）。明美的节点本身已故，线也会按死亡变灰，但标签以 ENDED_BY_DEATH 事件为准，不再另加"一方已故"。',
  '- **新一 ↔ 兰**：第 600 集没有事件，显示基础 label「青梅竹马」；第 928 集 `DATING`。',
  '- **降谷 ↔ 赤井**：第 850 话降谷零还没揭晓，不画；link revealedAt 已提前到 ch898 / ep783，第 900 话画出 `ESTRANGED`，label 是「宿怨（降谷执意要抓赤井）」，事件描述不提苏格兰；第 940 话 ch938 那条事件的描述才说出苏格兰之死。ch954 那条状态仍是 ESTRANGED（读者得知真相，降谷不知道）。',
  '- **赤井 ↔ 柯南**：赤井在 File 609 / 第 504 集"死亡"，FAKE_DEATH 在 ch824 / ep704 揭晓：第 600 集、第 823 话这条线是淡灰（读者以为他死了），第 824 话起恢复正常。',
];

export const STATUS_NOTES = [
  '其他说明：',
  '- UNCONFESSED 没有事件使用（它就是恋爱线没有事件时的默认状态），保留。',
  '- 一端已故（场景节点状态 DEAD，FAKE_DEATH 揭晓前也算）的关系线自动画成淡灰；有 ENDED_BY_DEATH 事件的关系以事件标签为准。',
  '- 同一关系在同一时间点的多条事件按 `order` 从小到大排，没有 order 的排在后面、按数组顺序；validate-data 检查同一关系同一时间点内 order 不重复。本期用到 1 处：赤井↔明美 ch599 / ep497。',
];

/** Gate 2: the reviewer's (Sherma) decisions on existing data. Each apply() is idempotent. */
export const GATE2_FIXES: { id: string; summary: string; apply: (data: any, revid: (page: string) => number) => string | void }[] = [
  {
    id: 'fix5-furuya-akai-link',
    summary: '降谷零 ↔ 赤井秀一：revealedAt ch938 / ep837 → ch898 / ep783（绯色篇电话）；基础 label「因苏格兰之死结怨（降谷认定是赤井害死了景光）」→「宿怨（降谷执意要抓赤井）」，不提苏格兰，原因由 ch938 的 ESTRANGED 事件说出',
    apply: (data) => {
      const l = data.links.find((x: any) => x.source_persona_id === 'p_furuya_psb' && x.target_persona_id === 'p_akai_fbi');
      if (!l) throw new Error('furuya-akai link missing');
      l.label = { en: 'Long-standing grudge (Furuya is set on catching Akai)', zh: '宿怨（降谷执意要抓赤井）', ja: '因縁（降谷は赤井を捕まえることに執着）' };
      l.revealedAt = { episodeIndex: 783, chapterIndex: 898 };
    },
  },
  {
    id: 'fix5-akai-gin-fbi-link',
    summary: '新增关系 p_akai_fbi ↔ p_gin（rivalry，「宿敌」，revealedAt ch504 / ep425：黑色冲击里两人第一次正面交锋），source = Gin and Shuichi Akai；原 p_akai_bo ↔ p_gin 保留，表示组织时期的关系',
    apply: (data, revid) => {
      if (data.links.some((x: any) => x.source_persona_id === 'p_akai_fbi' && x.target_persona_id === 'p_gin')) return '已存在';
      const at = data.links.findIndex((x: any) => x.source_persona_id === 'p_akai_bo' && x.target_persona_id === 'p_gin');
      data.links.splice(at + 1, 0, {
        source_persona_id: 'p_akai_fbi', target_persona_id: 'p_gin', type: 'rivalry',
        label: { en: 'Arch-enemies', zh: '宿敌', ja: '宿敵' },
        revealedAt: { episodeIndex: 425, chapterIndex: 504 },
        source: { page: 'Gin and Shuichi Akai', revid: revid('Gin and Shuichi Akai'), section: 'Current Timeline' },
      });
    },
  },
  {
    id: 'fix5-akai-jodie-reveal',
    summary: '赤井秀一 ↔ 朱蒂「前恋人」：补 revealedAt ch677 / ep563（读者第一次得知两人交往过：Volume 65 File 677 "The Fated Individual"，动画 Detective Boys vs. Robber Group 563–564），source = Shuichi Akai（Relationships › Jodie Starling 引 File 677）',
    apply: (data, revid) => {
      const l = data.links.find((x: any) => x.source_persona_id === 'p_akai_fbi' && x.target_persona_id === 'p_jodie');
      l.revealedAt = { episodeIndex: 563, chapterIndex: 677 };
      l.source = { page: 'Shuichi Akai', revid: revid('Shuichi Akai'), section: 'Relationships analysis › Jodie Starling' };
    },
  },
  {
    id: 'fix5-revt-002',
    summary: 'revt-002（高木 ↔ 佐藤 DATING）chapterIndex 422 → 404：第一次约会是 Volume 40 File 404 "Be on Guard on a Sweet Date!"（404–406 / 动画 358–359），episodeIndex 358 不变；ch673 的 CONFIRMED 保留',
    apply: (data, revid) => {
      const e = data.relationshipEvents.find((x: any) => x.id === 'revt-002');
      e.chapterIndex = 404;
      return `Volume 40 revid ${revid('Volume 40')}`;
    },
  },
  {
    id: 'fix5-order-akemi',
    summary: 'revt-bo-s29-01（赤井 ↔ 明美 SEPARATED，ch599 / ep497）加 order 1；同一点的 revt5-akai-akemi-death（ENDED_BY_DEATH）是 order 2',
    apply: (data) => {
      const e = data.relationshipEvents.find((x: any) => x.id === 'revt-bo-s29-01');
      e.order = 1;
    },
  },
];
