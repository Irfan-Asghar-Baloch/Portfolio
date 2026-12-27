export const projectKeys=['data','ehr','support','mis','claims','chat'];
export const topics={
 greeting:{label:'Introduction',section:'home'},welcome:{label:'About the guide',section:'home'},data:{label:'DataInsightLab',section:'work',project:0},ehr:{label:'EHR Demo Agent',section:'work',project:1},support:{label:'LLM Support API',section:'work',project:2},mis:{label:'Enterprise MIS',section:'work',project:3},claims:{label:'EMR & Claims',section:'work',project:4},chat:{label:'MaxChat',section:'work',project:5},approach:{label:'FDE delivery approach',section:'approach'},skills:{label:'Skills & expertise',section:'expertise'},experience:{label:'Professional experience',section:'experience'},contact:{label:'Contact Irfan',section:'contact'},unknown:{label:'Unknown'}
};
export const tour=['approach','data','ehr','support','mis','claims','chat','skills','experience','contact'];
export function route(question,selected=0){
 const t=String(question||'').toLowerCase().replace(/[^a-z0-9 .]/g,' ').replace(/\s+/g,' ').trim();
 if(/\b(stop|cancel|quiet|mute|chup)\b/.test(t))return {action:'stop'};
 if(/\b(close|minimize|band karo)\b/.test(t))return {action:'close'};
 if(/\b(tour|walkthrough|show all projects|all case studies|sare projects)\b/.test(t))return {action:'tour'};
 if(/\b(next|agla)\b/.test(t))return {key:projectKeys[(selected+1)%6]};
 if(/\b(previous|pichla|back project)\b/.test(t))return {key:projectKeys[(selected+5)%6]};
 const patterns=[/data\s*insight|salon|spreadsheet|\bcsv\b/,/\be\s*h\s*r\b|demo agent|screen shar|meeting/,/\bl\s*l\s*m\s+support|support api|customer support|structured response/,/\bm\s*i\s*s\b|payroll|attendance/,/\be\s*m\s*r\b|claims?|hl\s*7/,/max\s*chat|messaging|signal\s*r/];
 const index=patterns.findIndex(p=>p.test(t));
 if(index>=0)return {key:projectKeys[index],detail:/\b(details?|case study|contribution|how)\b/.test(t)};
 if(/\b(live demo|test it|open demo|this project|that project|case study|current project)\b/.test(t))return {key:projectKeys[selected],detail:true};
 if(/fde|forward deploy|delivery|approach|business problem|workflow/.test(t))return {key:'approach'};
 if(/skill|expertise|stack|python|react|sql|\.net|dot net|technolog/.test(t))return {key:'skills'};
 if(/experience|career|job|work history|maxremind|max remind|years/.test(t))return {key:'experience'};
 if(/contact|hire|email|linkedin|whatsapp|phone|reach/.test(t))return {key:'contact'};
 if(/about irfan|who is irfan|education|cgpa|background/.test(t))return {key:'experience',section:'about'};
 if(/project|case studies|portfolio work/.test(t))return {key:projectKeys[selected]};
 if(/hello|welcome|who are you|intro|\bhi\b/.test(t))return {key:'welcome'};
 return {key:'unknown'};
}
