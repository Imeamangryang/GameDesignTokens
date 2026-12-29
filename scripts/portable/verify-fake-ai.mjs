/**
 * The AI of the verification: reads what a chat is told to do and writes files a real AI could write.
 * Used by verify-flow.mjs (command line) and verify-mcp-flow.mjs (MCP).
 */

/** The page always asks for this many drafts, at the same time */
export const DRAFT_COUNT=4;
/** A colour written directly in a screen the first time, and the token that takes its place */
export const RAW_COLOR='#ff0066';
export const NEW_TOKEN='color.ink.flow';

/** @returns {{id:string,dir:string,images:string[]}[]} the pieces of work in one printout, empty when there is none */
export function readWorks(printed) {
  const starts=[...printed.matchAll(/^\[할 일 (\S+)\]/gm)];
  return starts.map((start,i)=>{
    const block=printed.slice(start.index,starts[i+1]?.index).split('===== 지시 시작 =====')[0];
    const images=block.match(/^볼 이미지:\r?\n((?:- .+\r?\n?)+)/m)?.[1]??'';
    return {
      id:start[1],
      dir:block.match(/^폴더: (.+)$/m)[1].trim(),
      images:[...images.matchAll(/^- (.+)$/gm)].map(match=>match[1].trim())
    };
  });
}

/** Which of the three answers of the draft step a brief asks for; null when the work is done in files */
export function answerKind(brief) {
  if(!brief.includes('answer.txt')) return null;
  if(brief.includes('<<<META>>>')) return 'draft';
  return brief.includes('<<<CSS>>>')?'correction':'contract';
}

/** Text only the corrected CSS has. Corrections of less than 120 characters are ignored */
export const CORRECTED='--flow-corrected:1';
const answers={
  contract:({uiRegions})=>JSON.stringify({sourceSummary:'요약',designThesis:'설명',...(uiRegions?{uiRegions}:{})}),
  draft:({title,html})=>['<<<META>>>',JSON.stringify({title,pillars:{}}),'<<<HTML>>>','<div class="panel">'+html+'</div>',
    '<<<CSS>>>','.panel{color:#fff}','<<<END>>>'].join('\n'),
  correction:()=>['<<<CSS>>>','.panel{'+CORRECTED+';color:#fff;background:#123456;padding:24px;margin:16px;border:2px solid #ffffff;'+
    'border-radius:8px;font-size:20px;line-height:1.5;letter-spacing:0}','<<<END>>>'].join('\n')
};
export const answerFor=(kind,{title='시험 시안',html='시안',uiRegions}={})=>answers[kind]({title,html,uiRegions});
