// Local, grounded portfolio Q&A. No network, hidden prompt, chat log or LLM.
import {projects} from './project-data.js';
import {projectKeys,topics,tour,route} from './intent.js';
import {voiceScripts} from './topics.js';
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\s.]/g,' ').replace(/\s+/g,' ').trim();
const referenceHint=t=>/\b(this|that|it|its|project)\b/.test(t);
const aliases=[
 /\b(data\s*insight\s*lab|data insight|salon|booking|csv|spreadsheet|pandas)\b/,
 /\b(e\s*h\s*r|demo agent|healthcare demo|screen shar\w*|recall)\b/,
 /\b(l\s*l\s*m support|support api|customer support|gemini|pydantic)\b/,
 /\b(enterprise mis|m\s*i\s*s|payroll|attendance)\b/,
 /\b(e\s*m\s*r|claims?|hl\s*7)\b/,
 /\b(max\s*chat|signal\s*r|messaging|webrtc)\b/
];
const names=Object.fromEntries(projectKeys.map((k,i)=>[k,projects[i].name]));
const facets={
 stack:/\b(stack|tech stack|technolog\w*|framework\w*|libraries|tools|language\w*|built with|what.*use|using|kis tech)\b/,
 problem:/\b(problem|challenge|pain point|why.*build|why.*need|masla)\b/,
 solution:/\b(how.*work|how.*build|how.*solve|solution|architecture|workflow|features?|kaise|kasy)\b/,
 contribution:/\b(role|contribut\w*|responsibilit\w*|what.*(did|do|built|implement)|his part|kya kiya)\b/,
 value:/\b(value|benefit|impact|roi|results?|business outcome|faida|fayda)\b/,
 validation:/\b(validat\w*|test\w*|measur\w*|metric\w*|success criteria|quality|accuracy)\b/,
 audience:/\b(audience|users?|who.*for|customer\w*|kis ke liye)\b/,
 status:/\b(status|complete\w*|deploy\w*|production|finished|ready|ongoing|personal|professional|employer|company project)\b/,
 demo:/\b(live demo|open demo|demo link|try it|test it|show demo|link to|website link|demo dikhao)\b/
};
const sections={about:/\b(about irfan|who is irfan|about him|background|introduce irfan|about me|career direction)\b/,approach:/\b(fde|forward deployed|delivery|discovery|design process|business first|approach)\b/,skills:/\b(skills?|expertise|capabilit\w*|technology stack|tech stack|knows?|which languages?|python|react|sql|dot net|\.net)\b/,experience:/\b(experience|career|job|employment|employer|max\s*remind|years|work history)\b/,contact:/\b(contact|hire|email|linkedin|whatsapp|phone|reach|instagram|tiktok|github|connect)\b/};
const profile={
 about:"Irfan Asghar is a full stack AI engineer with a foundation in enterprise dot net backend development. His focus is practical AI, data and software engineering, with the career ambition of becoming a forward deployed engineer.",
 education:"Irfan's portfolio lists a computer science academic CGPA of 3.96 out of 4.0.",
 goals:"Irfan is an aspiring forward deployed engineer. He wants to work with users and stakeholders, understand business challenges, build practical software and AI solutions, and validate outcomes with feedback.",
 approach:"Irfan follows four delivery steps: discover the business challenge and define success; design the solution architecture; build and integrate; deploy, validate and iterate with user feedback.",
 skills:"Irfan's portfolio covers business and solution design, AI and intelligent automation, full stack engineering, data analytics, enterprise integration, and delivery reliability. His tools include dot net core, Python, Fast API, React, SQL Server, Pandas, LLMs, RAG, Signal R, and Git.",
 experience:"Irfan's portfolio lists over two years of professional engineering experience at MaxRemind. His dot net backend work covers enterprise operations, healthcare data and real time communication. His additional AI engineering role focuses on an AI assisted E H R demo workflow.",
 contact:"The contact section includes Irfan's email, LinkedIn, GitHub, WhatsApp, Instagram and TikTok. I can show those links. He is based in Islamabad and Rawalpindi, Pakistan.",
 privacy:"I am a local portfolio guide, not a general purpose language model. I use the portfolio's existing facts. This website does not save chat history or recordings. Browser speech recognition may use the browser provider only after permission.",
 listing:"Irfan's six case studies are Data Insight Lab, E H R Demo Agent, L L M Support API, Enterprise M I S, E M R and Claims, and Max Chat."
};
const intent=(key,opts={})=>({type:'recorded',key,...opts});
const answer=(text,section,project,extra={})=>({type:'answer',text,section,project,...extra});
const selectedKey=n=>projectKeys[Math.max(0,Math.min(projectKeys.length-1,Number(n)||0))];
function projectAnswer(key,facet){
 const i=projectKeys.indexOf(key),p=projects[i];
 if(!p)return intent('unknown');
 if(!facet||facet==='overview')return intent(key,{topic:key,section:'work',project:i});
 if(facet==='demo'){
  return answer(p.demo?'Data Insight Lab has a deployed frontend demo. I have selected the case study. Use the Live demo link to explore it.':'This case study does not have a public live demo listed. I can explain the workflow and contribution instead.','work',i,{topic:key,detail:true,link:p.demo||null,facet});
 }
 let text;
 if(facet==='stack')text='The technologies listed for '+p.name+' are '+p.tags.join(', ')+'.';
 else if(facet==='status')text=p.kind+'. '+(p.status==='In development'?'Automated login and dashboard navigation remain in development.':p.demo?'The frontend has a public demo. No claim is made that every backend feature is deployed.':'The portfolio does not list a public deployment for this case study.');
 else if(facet==='validation')text='A proposed way to validate '+p.name+' is: '+p.validation+' These are evaluation ideas, not measured results.';
 else if(facet==='value')text=p.value+' The portfolio does not claim measured return on investment.';
 else text=p[facet];
 return answer(text||p.summary,'work',i,{topic:key,detail:true,facet});
}
export class PortfolioGuide {
 constructor(){this.reset()}
 reset(){this.topic=null;this.last=null;this.pending=null}
 respond(question,selected=0){
  const t=norm(question);
  if(!t)return answer('I did not catch a question. Please try asking about a project, skills or experience.',null);
  if(/^(stop|stop talking|stop speaking|cancel|quiet|chup|bas|stop listening)$/.test(t))return {type:'action',action:'stop'};
  if(/^(close|close assistant|minimize|band karo|go away)$/.test(t))return {type:'action',action:'close'};
  if(/^(mute|mute voice|sound off)$/.test(t))return {type:'action',action:'mute'};
  if(/^(unmute|unmute voice|sound on)$/.test(t))return {type:'action',action:'unmute'};
  if(/^(repeat|repeat that|say that again|again|dobara)$/.test(t))return this.last?{...this.last}:intent('welcome');
  if(/\b(guided tour|take.*tour|walkthrough|show all projects|all case studies|sare projects)\b/.test(t))return {type:'action',action:'tour'};
  if(/^(thanks|thank you|shukriya|okay thanks|that's all)$/.test(t))return this.remember(answer('You are welcome. Ask me another question any time.',null));
  if(/\b(privacy|record.*voice|store.*data|save.*conversation|are you ai|real ai|language model)\b/.test(t))return this.remember(answer(profile.privacy,null));
  // Unknown/private requests must not fall through to loosely matched skills.
  if(/\b(salary|age|birthday|religion|home address|password|api key|private|secret|confidential|weather|stock price|politic\w*)\b/.test(t))return this.remember(intent('unknown'));
  if(/\b(next|agla|previous|pichla|back project)\b/.test(t)&&/\b(project|case study|next|previous|agla|pichla)\b/.test(t)){
   const n=(selected+(/previous|pichla|back project/.test(t)?5:1))%6;
   return this.remember(projectAnswer(projectKeys[n],'overview'));
  }
  const hits=aliases.map((r,i)=>r.test(t)?projectKeys[i]:null).filter(Boolean);
  const facet=facets.demo.test(t)?'demo':Object.keys(facets).find(k=>facets[k].test(t));
  if(hits.length>1&&/\b(compare|difference|versus|vs|both)\b/.test(t)){
   const [a,b]=hits.map(k=>projects[projectKeys.indexOf(k)]);
   return this.remember(answer(a.name+' focuses on '+a.summary+' '+b.name+' focuses on '+b.summary+' They serve different workflows.','work',projectKeys.indexOf(hits[0]),{topic:hits[0],detail:true}));
  }
  if(hits.length>1){this.pending=hits;return this.remember(answer('Which case study do you mean: '+hits.map(k=>names[k]).join(' or ')+'?',null))}
  if(/\b(skills?|expertise|capabilit\w*|does he know|can he use|can irfan use)\b/.test(t)&&!/(data\s*insight|support api|demo agent|enterprise mis|claims|max\s*chat)/.test(t)&&!referenceHint(t)){
   return this.remember(answer(profile.skills,'expertise',undefined,{topic:'skills'}))
  }
  if(hits.length===1){this.pending=null;return this.remember(projectAnswer(hits[0],facet||(/case study|details/.test(t)?'solution':'overview')))}
  if(this.pending&&/^(first|second|the first one|the second one)$/.test(t)){const k=this.pending[/second/.test(t)?1:0];this.pending=null;return this.remember(projectAnswer(k,'overview'))}
  if(/\b(cgpa|gpa|degree|education|academic)\b/.test(t))return this.remember(answer(profile.education,'profile-metrics',undefined,{topic:'about'}));
  if(/\b(location|where.*(live|based|from)|city|country)\b/.test(t))return this.remember(answer('The portfolio lists Islamabad and Rawalpindi, Pakistan.','contact',undefined,{topic:'contact'}));
  if(/\b(aspir\w*|career goal|career ambition|future goal|why fde)\b/.test(t))return this.remember(answer(profile.goals,'about',undefined,{topic:'about'}));
  if(/\b(how many projects|list.*projects|which projects|what projects|all six)\b/.test(t))return this.remember(answer(profile.listing,'work'));
  // Pronouns and detail-only follow-ups use last topic, or the visible project.
  const reference=/\b(it|this|that|its|they|the project|current project|same project|uska|iska|is project)\b/.test(t);
  const short=t.split(' ').length<=7;
  if(facet&&(reference||short)&&this.topic&&projectKeys.includes(this.topic))return this.remember(projectAnswer(this.topic,facet));
  if(facet&&(reference||facet==='demo'))return this.remember(projectAnswer(selectedKey(selected),facet));
  if(/\b(current project|this project|that project|case study|project details)\b/.test(t))return this.remember(projectAnswer(selectedKey(selected),'solution'));
  if(/\b(about irfan|who is irfan|about him|background|about me|introduce irfan)\b/.test(t))return this.remember(answer(profile.about,'about',undefined,{topic:'about'}));
  for(const [id,re] of Object.entries(sections)){
   if(!re.test(t))continue;
   if(id==='skills'&&/\b(python|react|sql|dot net|\.net)\b/.test(t)&&/\b(project|example|used|use)\b/.test(t)){
    const term=/python/i.test(t)?'Python':/react/i.test(t)?'React':/sql/i.test(t)?'SQL':'.NET';
    const related=projects.filter(p=>p.tags.some(tag=>tag.toLowerCase().includes(term.toLowerCase())));
    if(related.length)return this.remember(answer(term+' is listed in these case studies: '+related.map(p=>p.name).join(', ')+'.','expertise',undefined,{topic:'skills'}));
   }
   return this.remember(answer(profile[id],topics[id]?.section||id,undefined,{topic:id}));
  }
  if(/\b(projects?|case studies|portfolio work)\b/.test(t))return this.remember(answer(profile.listing,'work'));
  if(/\b(hello|welcome|who are you|intro|hi|salam)\b/.test(t))return this.remember(intent('welcome',{topic:'welcome'}));
  return this.remember(intent('unknown'));
 }
 remember(r){if(r.topic)this.topic=r.topic;this.last=r;return r}
 select(key){return this.remember(projectKeys.includes(key)?projectAnswer(key,'overview'):intent(topics[key]?key:'unknown',key==='unknown'?{}:{topic:key}))}
}
