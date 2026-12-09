// Normalize TikTok LIVE chat commands without interpreting ordinary conversation as commands.
// Some keyboards insert zero-width characters or fullwidth #.
export function phapBaoCommand(text){
 const s=String(text??'').normalize('NFKC').replace(/[\u200b-\u200d\ufeff\u2060]/g,'').trim().toLowerCase();
 const match=/^#?\s*(phapbao|nangphapbao(?:\s+max)?)\s*[.!。！]*$/.exec(s);
 return match?match[1].replace(/\s+/g,' '):null;
}
