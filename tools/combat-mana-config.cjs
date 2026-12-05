// Shared authoring source for the formal catalog and mana plan.
const costs={strike:0,burst:24,guard:18,heal:28,
 p_jargon:26,p_pptcar:20,p_pie:18,p_leading:30,
 g_heavysword:26,g_silent:24,g_monk:30,g_surprise:26,
 v_blessing:26,v_deadline:20,v_liver:14,v_burnkpi:30,
 d_run:24,d_bucket:20,d_ks:28,d_gild:18,
 r_cannot:20,r_code:26,r_counter:26,r_works:20,
 b_grow:14,b_darkhorse:24,b_progress:26,b_light:34,
 player_align:20,player_wind:30,player_copy:24,player_reply:22};
const npcCosts={ceo:[20,32],executive:[26,32],boss:[30,24],rd:[28,30],hr:[32,30],growth:[28,24],creative:[28,22],enterprise:[30,30],content:[30,24],entertainment:[30,34],social:[26,24],cloud:[22,30],aiDirector:[28,30],assistant:[30,24],creator:[22,22],service:[30,24],collaboration:[32,24],customer:[30,24],platform:[32,24],dawn:[32,30],aurora:[28,24],video:[28,24],industry:[24,24],terminal:[22,26],corp:[24,26],cloudProduct:[32,26],socialProduct:[22,24],legal:[24,24]};
for(const [key,pair]of Object.entries(npcCosts))pair.forEach((cost,i)=>costs['npc_'+key+'_'+['a','b'][i]]=cost);
const vitality={player:[90,4],packaging_master:[110,5],hidden_genius:[100,5],overachiever:[65,3],gold_plated_hopper:[80,4],rebel_geek:[90,4],sincere_beginner:[85,5]};
const npcMana={ceo:[120,5],executive:[115,5],boss:[90,4],rd:[100,5],hr:[125,6],growth:[110,5],creative:[105,5],enterprise:[90,4],content:[100,5],entertainment:[110,5],social:[110,5],cloud:[90,4],aiDirector:[105,5],assistant:[110,5],creator:[110,5],service:[120,6],collaboration:[115,5],customer:[120,6],platform:[95,4],dawn:[80,4],aurora:[100,5],video:[95,4],industry:[105,5],terminal:[95,4],corp:[110,5],cloudProduct:[90,4],socialProduct:[115,5],legal:[105,5]};
module.exports={costs,vitality,npcMana};
