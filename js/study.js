// Study state is independent of the page and stores only known books.
export const canonicalOrder = books => [...books].sort((a,b)=>a.exam-b.exam || Number(a.id.split('q').at(-1))-Number(b.id.split('q').at(-1))).map(b=>b.id);
export function normalizeOrder(books, saved) {
  const canonical=canonicalOrder(books), valid=new Set(canonical);
  return [...new Set([...(Array.isArray(saved)?saved.filter(id=>valid.has(id)):[]), ...canonical])];
}
export function resetSelectedOrder(order, canonical, ids) {
  const selection=new Set(ids);
  const sorted=canonical.filter(id=>selection.has(id));
  let index=0;
  return order.map(id=>selection.has(id)?sorted[index++]:id);
}
export function shuffleSelected(order, ids, random=Math.random){
  const shuffled=[...ids], selected=new Set(ids);
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  let index=0;
  return order.map(id=>selected.has(id)?shuffled[index++]:id);
}
export function deferSelected(order, queue, id, randomize, random=Math.random){
  const rest=queue.filter(x=>x!==id);
  if(!queue.includes(id)||!rest.length)return [...order];
  const nextOrder=order.filter(x=>x!==id);
  const target=randomize&&rest.length>1?rest[1+Math.floor(random()*(rest.length-1))]:null;
  nextOrder.splice(target?nextOrder.indexOf(target):nextOrder.length,0,id);
  return nextOrder;
}
export function placement(book,destination,automatic=false){
  return !!book && (automatic || destination===book.shelf);
}
export const displayQuestion=b=>b.prompt||b.term;
export const displayAnswer=b=>b.answerDisplay||b.definition;

// Complete a fill-in prompt without altering the source answer entries.
export function filledQuestionParts(book){
  const question=displayQuestion(book);
  const chunks=question.split('_____');
  if(!Array.isArray(book.answers)||chunks.length!==book.answers.length+1)return null;
  const parts=[];
  for(let i=0;i<chunks.length;i++){
    if(chunks[i])parts.push({text:chunks[i],answer:false});
    if(i<book.answers.length)parts.push({text:book.answers[i],answer:true});
  }
  return parts;
}
