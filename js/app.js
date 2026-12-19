import {canonicalOrder,normalizeOrder,resetSelectedOrder,shuffleSelected,deferSelected,placement,displayQuestion,displayAnswer,filledQuestionParts} from './study.js';
import {createTutorial} from './tutorial.js';
const $=id=>document.getElementById(id);
const key='memory-shelves-philosophy-final-project-v1';
const colors=['#79513e','#436c72','#715477','#9b533c','#415b83','#836529','#4c704c'];
const themes={birch:'Birch',cherry:'Cherry','dark-oak':'Dark Oak'};
const modes=new Set(['place','recall','reverse','browse']);
const paragraph=(parent,text,className)=>{const p=document.createElement('p');if(className)p.className=className;p.textContent=text;parent.append(p);return p;};
export async function start(){
 const response=await fetch(new URL('../data/final-exam.json',import.meta.url));
 if(!response.ok)throw Error('Study data unavailable');
 const {shelves,books}=await response.json();
 const byId=new Map(books.map((b,i)=>[b.id,{...b,color:colors[i%colors.length]}]));
 const standard=canonicalOrder(books), selectedExams=new Set([1,2,3]), selectedShelves=new Set(shelves.map(s=>s.id));
 let prefs={theme:'birch',layout:'flashcard',welcome:false,hideInactive:false},known=new Set(),order=[...standard],mode='place',current=null,revealed=false,browseId=null,selectedPlacedId=null,wrongId=null,hintShelf=null,storageOk=true;
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(saved){
   const p=saved.prefs||{};
   prefs={theme:Object.hasOwn(themes,p.theme)?p.theme:'birch',layout:p.layout==='bookshelf'?'bookshelf':'flashcard',welcome:!!p.welcome,hideInactive:p.hideInactive===true};
   mode=modes.has(p.mode)?p.mode:'place';
   // Preserve an explicit empty selection; only absent preferences use the defaults.
   if(Array.isArray(p.exams)){selectedExams.clear();for(const n of p.exams)if([1,2,3].includes(n))selectedExams.add(n);}
   if(Array.isArray(p.shelves)){const valid=new Set(shelves.map(s=>s.id));selectedShelves.clear();for(const id of p.shelves)if(valid.has(id))selectedShelves.add(id);}
   known=new Set(standard.filter(id=>saved.progress?.[id]?.placed===true));
   order=normalizeOrder(books,saved.order);
  }
 }catch{storageOk=false;}
 function save(){
  try{localStorage.setItem(key,JSON.stringify({prefs:{...prefs,mode,exams:[...selectedExams],shelves:[...selectedShelves]},progress:Object.fromEntries([...known].map(id=>[id,{placed:true}])),order}));storageOk=true;return true;}
  catch{storageOk=false;return false;}
 }
 const availableShelves=()=>shelves.filter(s=>books.some(b=>b.shelf===s.id&&selectedExams.has(b.exam)));
 const eligible=()=>books.filter(b=>selectedExams.has(b.exam)&&selectedShelves.has(b.shelf));
 const eligibleSet=()=>new Set(eligible().map(b=>b.id));
 const canonical=()=>{const set=eligibleSet();return standard.filter(id=>set.has(id));};
 const queue=()=>{const set=eligibleSet();return order.filter(id=>set.has(id)&&!known.has(id));};
 function notify(text='',kind='',canReveal=false){
  $('notice').textContent=text;$('feedbackNotice').hidden=!text;$('feedbackNotice').className='feedback-notice '+kind;
  $('revealShelf').hidden=!canReveal;
 }
 function clearFeedback(){wrongId=null;hintShelf=null;notify();}
 $('dismissNotice').onclick=()=>{clearFeedback();render();};
 function setCurrent(id){current=id;revealed=false;clearFeedback();}
 function rememberPreferences(){if(!save())notify('Browser storage is unavailable. Your preferences may not be saved.','bad');}
 function refreshSelection(){current=null;browseId=null;selectedPlacedId=null;revealed=false;clearFeedback();rememberPreferences();render();}
 function showDialog(title){
  $('modalTitle').textContent=title;$('modalBody').replaceChildren();
  if(!$('modal').open)$('modal').showModal();
  return $('modalBody');
 }
 function action(parent,label,fn,primary=false){
  const b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';b.onclick=fn;parent.append(b);return b;
 }
 function row(parent){const r=document.createElement('div');r.className='modal-actions';parent.append(r);return r;}
 function checkbox(container,label,checked,callback,attr,value){
  const wrapper=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.checked=checked;if(attr)input.dataset[attr]=value;
  wrapper.append(input,document.createTextNode(label));container.append(wrapper);input.onchange=()=>callback(input.checked);return input;
 }
 function renderExamOptions(){
  const root=$('examOptions'),focusKey=root.contains(document.activeElement)?document.activeElement.dataset.exam:null;root.replaceChildren();
  const all=checkbox(root,'All exams',selectedExams.size===3,checked=>{for(const n of [1,2,3]){if(checked)selectedExams.add(n);else selectedExams.delete(n);}filters();},'exam','all');
  all.indeterminate=selectedExams.size>0&&selectedExams.size<3;
  for(const n of [1,2,3])checkbox(root,'Exam '+n,selectedExams.has(n),checked=>{if(checked)selectedExams.add(n);else selectedExams.delete(n);filters();},'exam',String(n));
  $('examSummaryText').textContent=selectedExams.size===3?'All three exams':selectedExams.size===0?'No exams selected':[...selectedExams].sort().map(n=>'Exam '+n).join(' + ');
  if(focusKey)root.querySelector('[data-exam="'+focusKey+'"]')?.focus({preventScroll:true});
 }
 function renderTopicOptions(){
  const root=$('topicOptions'),available=availableShelves(),active=available.filter(s=>selectedShelves.has(s.id));
  const focusKey=root.contains(document.activeElement)?document.activeElement.dataset.shelf||'all':null;root.replaceChildren();
  const all=checkbox(root,'All available shelves',available.length>0&&active.length===available.length,checked=>{for(const s of available){if(checked)selectedShelves.add(s.id);else selectedShelves.delete(s.id);}renderTopicOptions();refreshSelection();},'all','true');
  all.disabled=!available.length;all.indeterminate=active.length>0&&active.length<available.length;
  for(const s of available)checkbox(root,s.name,selectedShelves.has(s.id),checked=>{if(checked)selectedShelves.add(s.id);else selectedShelves.delete(s.id);renderTopicOptions();refreshSelection();},'shelf',s.id);
  $('topicSummaryText').textContent=active.length&&active.length===available.length?'All available shelves':active.length===1?active[0].name:active.length?active.length+' shelves selected':'No shelves selected';
  if(focusKey)(focusKey==='all'?all:root.querySelector('[data-shelf="'+focusKey+'"]'))?.focus({preventScroll:true});
 }
 function filters(){renderExamOptions();renderTopicOptions();refreshSelection();}
 function renderFilledQuestion(target,b){
  // A mismatch falls back to the unfilled question and separate answer.
  if(!b||(mode!=='place'&&mode!=='browse'))return false;
  const parts=filledQuestionParts(b);if(!parts)return false;
  target.replaceChildren();
  for(const part of parts){
   if(part.answer){const u=document.createElement('u');u.className='filled-answer';u.textContent=part.text;target.append(u);}
   else target.append(document.createTextNode(part.text));
  }
  return true;
 }
 function cardDialog(b,hideQuestion=false,hideAnswer=false,restudy=false){
  const body=showDialog('Open book'),card=document.createElement('div');card.className='modal-card';body.append(card);
  paragraph(card,b.page,'card-reference');
  const title=document.createElement('h3');card.append(title);
  const filled=!hideQuestion&&!hideAnswer&&renderFilledQuestion(title,b);
  if(!filled){title.textContent=hideQuestion?'Question hidden':displayQuestion(b);paragraph(card,hideAnswer?'Recall the answer before revealing it.':displayAnswer(b));}
  const controls=row(body);
  if(hideQuestion||hideAnswer)action(controls,hideQuestion?'Reveal question':'Reveal answer',()=>{if(current===b.id){revealed=true;render();}cardDialog(b,false,false,restudy);},true);
  if(restudy)action(controls,'Return to Unsorted (Restudy)',()=>restudyBook(b),true);
 }
 function restudyBook(b){
  if(mode==='browse'||!known.has(b.id))return;
  known.delete(b.id);order=[...order.filter(id=>id!==b.id),b.id];selectedPlacedId=null;
  $('modal').close();clearFeedback();notify('Book returned to the unsorted stack.','good');
  save();render();
 }
 function spine(b,loose=false){
  const el=document.createElement('button');el.className='book '+(loose?'loose':'placed');el.dataset.bookId=b.id;
  const selected=loose?b.id===current:mode==='browse'?b.id===browseId:b.id===selectedPlacedId;
  el.classList.toggle('selected',selected);el.setAttribute('aria-pressed',String(selected));el.style.setProperty('--cover',b.color);
  el.textContent=mode==='reverse'&&loose&&(!revealed||b.id!==current)?'Hidden question':b.term;el.title=el.textContent;el.draggable=loose;
  el.onclick=()=>{
   if(loose){if(current!==b.id){setCurrent(b.id);render();}}
   else if(mode==='browse'){browseId=b.id;render();}
   else{selectedPlacedId=b.id;for(const n of $('shelves').querySelectorAll('.book.placed')){const on=n.dataset.bookId===b.id;n.classList.toggle('selected',on);n.setAttribute('aria-pressed',String(on));}cardDialog(b,false,false,true);}
  };
  if(loose)el.addEventListener('dragstart',e=>{
   if(current!==b.id){setCurrent(b.id);/* defer rerender until drag ends to keep the source element alive */}
   e.dataTransfer.setData('text/plain',b.id);e.dataTransfer.effectAllowed='move';
  });
  if(loose)el.addEventListener('dragend',()=>render());
  return el;
 }
 function render(){
  const oldScroll=new Map([...$('shelves').querySelectorAll('.rail')].map(r=>[r.dataset.shelf,r.scrollLeft]));
  const stackScroll=$('stack').scrollTop;
  const q=queue(),c=canonical();
  if(mode==='browse'){if(!c.includes(browseId))browseId=c[0]||null;current=browseId;}
  else if(!q.includes(current)){current=q[0]||null;revealed=false;wrongId=null;hintShelf=null;}
  const b=byId.get(current),hideAnswer=!!b&&mode==='recall'&&!revealed,hideQuestion=!!b&&mode==='reverse'&&!revealed;
  $('reset').hidden=mode==='browse';$('studyActions').hidden=mode==='browse';$('stackSection').hidden=mode==='browse';$('browseActions').hidden=mode!=='browse';
  $('shelfInstructions').textContent=mode==='browse'?'Select a book on a shelf to read it. Scroll each shelf horizontally to see its books.':'Drag the current book onto its shelf or tap the shelf directly. Scroll each shelf horizontally to see its books.';
  $('browsePosition').textContent=c.length?(c.indexOf(current)+1)+' / '+c.length:'0 / 0';
  $('source').hidden=!b;$('source').textContent=b?.page||'';
  $('term').hidden=hideQuestion;
  const filled=renderFilledQuestion($('term'),b);
  if(!filled)$('term').textContent=b?displayQuestion(b):c.length?'Study set complete':'No books selected';
  $('definition').hidden=filled;
  $('definition').textContent=filled?'':b?(hideAnswer?'Recall the answer, then reveal it.':displayAnswer(b)):(c.length?'All selected books are known. Restart studying to practice them again, or browse the material.':'Choose at least one practice exam and one available shelf.');
  $('reveal').hidden=!b||(!hideAnswer&&!hideQuestion);$('reveal').textContent=hideQuestion?'Reveal question':'Reveal answer';$('expand').disabled=!b;
  $('auto').disabled=!b;for(const id of ['shuffleBack','bottom'])$(id).disabled=q.length<2;
  $('shuffleAll').disabled=q.length<2;$('resetOrder').disabled=c.length===0;
  for(const id of ['previous','next'])$(id).disabled=c.length<2;
  $('dock').replaceChildren();$('dock').hidden=!b||mode==='browse';
  if(b&&mode!=='browse'){
   const label=document.createElement('div');label.className='dock-label';const heading=document.createElement('strong');heading.textContent='Current book';
   const hint=document.createElement('span');hint.textContent='Drag this book onto its matching shelf, or tap the shelf to place it.';label.append(heading,hint);$('dock').append(label,spine(b,true));
  }
  $('stack').replaceChildren(...q.map(id=>spine(byId.get(id),true)));$('stack').scrollTop=stackScroll;$('remaining').textContent='('+q.length+')';
  const visible=eligible();$('shelves').replaceChildren();$('emptyShelves').hidden=!prefs.hideInactive||visible.length>0;
  for(const s of shelves){
   const shelfBooks=visible.filter(b=>b.shelf===s.id),active=shelfBooks.length>0;
   if(!active&&prefs.hideInactive)continue;
   const section=document.createElement('section');section.className='shelf';section.dataset.shelf=s.id;
   if(!active){section.classList.add('filtered-empty');section.setAttribute('aria-disabled','true');}
   if(active&&hintShelf===s.id)section.classList.add('revealed-shelf');
   const label=document.createElement('h3');label.textContent=s.name;
   const rail=document.createElement('div');rail.className='rail';rail.dataset.shelf=s.id;rail.setAttribute('aria-label',s.name);
   for(const b of shelfBooks.filter(b=>mode==='browse'||known.has(b.id)))rail.append(spine(byId.get(b.id)));
   if(active&&!rail.children.length){const empty=document.createElement('span');empty.className='empty';empty.textContent='Place books here';rail.append(empty);}
   rail.hidden=!active;section.append(label,rail);
   section.tabIndex=active&&mode!=='browse'?0:-1;section.setAttribute('aria-label',s.name+' shelf');
   if(active&&mode!=='browse'){
    section.onclick=e=>{if(!e.target.closest('button'))place(current,s.id,false);};
    section.onkeydown=e=>{if(e.target===section&&['Enter',' '].includes(e.key)){e.preventDefault();place(current,s.id,false);}};
    section.ondragover=e=>{e.preventDefault();section.classList.add('over');};
    section.ondragleave=()=>section.classList.remove('over');
    section.ondrop=e=>{e.preventDefault();section.classList.remove('over');place(e.dataTransfer.getData('text/plain'),s.id,false);};
   }
   $('shelves').append(section);rail.scrollLeft=oldScroll.get(s.id)||0;
   if(mode==='browse'){
    const selected=rail.querySelector('.selected');
    if(selected){const a=selected.getBoundingClientRect(),r=rail.getBoundingClientRect();if(a.left<r.left+5)rail.scrollLeft+=a.left-r.left-8;else if(a.right>r.right-5)rail.scrollLeft+=a.right-r.right+8;}
   }
  }
  const count=visible.filter(b=>known.has(b.id)).length;
  $('progress').textContent=count+' / '+visible.length+' known';$('progressbar').max=visible.length||1;$('progressbar').value=count;
  document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mode===mode)));
 }
 function place(id,dest,automatic){
  if(mode==='browse'||!queue().includes(id))return;
  if(!automatic&&!eligible().some(b=>b.shelf===dest))return;
  const b=byId.get(id);
  if(!placement(b,dest,automatic)){
   if(current!==id){current=id;revealed=false;}
   wrongId=id;hintShelf=null;notify('Not that shelf. Try again, or reveal the matching shelf.','bad',true);render();return;
  }
  known.add(id);wrongId=null;hintShelf=null;selectedPlacedId=null;
  if(id===current){current=null;revealed=false;}
  const saved=save();notify(saved?(automatic?'Book placed automatically.':'Correct shelf. Book placed.'):'Book placed for this session. Browser storage is unavailable.','good');render();
  if(!automatic&&window.matchMedia('(max-width:849px)').matches)$('deskTitle').scrollIntoView({block:'start',behavior:'instant'});
 }
 $('revealShelf').onclick=()=>{
  const b=byId.get(wrongId);if(!b||b.id!==current)return;
  hintShelf=b.shelf;notify('Matching shelf: '+shelves.find(s=>s.id===b.shelf).name+'. Place the book when ready.','bad');render();
  const shelf=[...$('shelves').querySelectorAll('.shelf')].find(s=>s.dataset.shelf===hintShelf);
  shelf?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});shelf?.focus({preventScroll:true});
 };
 function defer(randomize){
  const q=queue();if(!current||q.length<2)return;
  const next=q.find(id=>id!==current);
  order=deferSelected(order,q,current,randomize);setCurrent(next);save();render();
 }
 function shuffle(){order=shuffleSelected(order,queue());setCurrent(null);save();render();}
 function resetOrder(){order=resetSelectedOrder(order,standard,canonical());setCurrent(null);save();render();}
 function restart(all){
  const ids=all?standard:canonical();
  for(const id of ids)known.delete(id);
  order=all?[...standard]:resetSelectedOrder(order,standard,ids);
  setCurrent(null);browseId=null;selectedPlacedId=null;
  $('modal').close();const saved=save();notify(saved?'Ready to study again in exam question order.':'Restarted for this session. Browser storage is unavailable.','good');render();
 }
 function restartDialog(){
  const body=showDialog('Restart studying');
  paragraph(body,'Restart selected material clears known books only within your current exam and shelf filters.');
  paragraph(body,'Restart everything clears all known books, including filtered-out material. Both options restore the original question order for the material being restarted.');
  const controls=row(body);
  const selected=action(controls,'Restart selected material',()=>restart(false),true);selected.disabled=canonical().length===0;
  action(controls,'Restart everything',()=>restart(true));action(controls,'Cancel',()=>$('modal').close());
 }
 $('reset').onclick=restartDialog;
 $('auto').onclick=()=>place(current,'',true);$('shuffleBack').onclick=()=>defer(true);$('bottom').onclick=()=>defer(false);
 $('shuffleAll').onclick=shuffle;$('resetOrder').onclick=resetOrder;
 $('reveal').onclick=()=>{revealed=true;render();};
 for(const [id,step] of [['previous',-1],['next',1]])$(id).onclick=()=>{const c=canonical();if(c.length){browseId=c[(c.indexOf(current)+step+c.length)%c.length];render();}};
 $('expand').onclick=()=>{const b=byId.get(current);if(b)cardDialog(b,mode==='reverse'&&!revealed,mode==='recall'&&!revealed);};
 $('collapse').onclick=()=>{const h=!$('stack').hidden;$('stack').hidden=h;$('collapse').textContent=h?'Expand stack':'Collapse stack';$('collapse').setAttribute('aria-expanded',String(!h));};
 document.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>{
  mode=el.dataset.mode;selectedPlacedId=null;revealed=false;browseId=current;clearFeedback();rememberPreferences();render();
 });
 document.addEventListener('click',e=>{
  const path=e.composedPath();
  if(!path.includes($('topic')))$('topic').open=false;
  if(!path.includes($('examFilter')))$('examFilter').open=false;
  if(!path.includes(document.querySelector('.theme-wrap')))closeTheme();
 });
 function closeTheme(){$('themeMenu').hidden=true;$('themeButton').setAttribute('aria-expanded','false');}
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if($('topic').open){$('topic').open=false;$('topicSummary').focus();}
  if($('examFilter').open){$('examFilter').open=false;$('examSummary').focus();}
  if(!$('themeMenu').hidden){closeTheme();$('themeButton').focus();}
 });
 function appearance(){
  $('hideInactive').checked=prefs.hideInactive;
  document.documentElement.dataset.theme=prefs.theme;$('themeButton').textContent='Theme: '+themes[prefs.theme];
  $('layout').textContent=prefs.layout==='flashcard'?'Flashcard View':'Bookshelf View';$('layout').setAttribute('aria-checked',String(prefs.layout==='flashcard'));
  document.querySelectorAll('[data-theme-choice]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.themeChoice===prefs.theme)));
  $('workspace').className='workspace '+prefs.layout;
 }
 $('themeButton').onclick=()=>{const opening=$('themeMenu').hidden;$('themeMenu').hidden=!opening;$('themeButton').setAttribute('aria-expanded',String(opening));};
 document.querySelectorAll('[data-theme-choice]').forEach(el=>el.onclick=()=>{prefs.theme=el.dataset.themeChoice;appearance();rememberPreferences();closeTheme();$('themeButton').focus();});
 $('layout').onclick=()=>{prefs.layout=prefs.layout==='flashcard'?'bookshelf':'flashcard';appearance();rememberPreferences();};
 $('hideInactive').onchange=()=>{prefs.hideInactive=$('hideInactive').checked;rememberPreferences();render();};
 $('close').onclick=()=>$('modal').close();
 const tutorial=createTutorial(()=>{prefs.welcome=true;save();});
 function help(){
  const body=showDialog('Help');
  paragraph(body,'Memory Shelves helps you study philosophy by connecting ideas to their locations. Each book contains a question and its answer. Group books on shelves by philosopher or topic, then revisit them to practice recall.');
  action(body,'Start tutorial',()=>{$('modal').close();tutorial.start();},true);
  const h=document.createElement('h3');h.textContent='Study modes';body.append(h);
  paragraph(body,'Placement: read completed questions with the original blank answers underlined, then sort books. Hide Answer: recall the answer from the unfilled question. Hide Question: recall the question from the answer. Browse: read completed questions without changing progress.');
  const faq=document.createElement('h3');faq.textContent='Questions and answers';body.append(faq);
  for(const [q,a] of [
   ['How do I place a book?','Drag the current book onto its matching shelf or tap the shelf. If incorrect, try again or choose Reveal Shelf. Revealing a shelf never places the book for you. Auto Place sorts a book you know.'],
   ['How do I read answers with several blanks?','In Placement and Browse, the answers fill the original blanks and are underlined. In Hide Answer and Hide Question, answers are shown separately in blank order when visible. Square brackets on the separate answer list keep comma-containing entries together. An underlined answer may include accepted alternatives from the exam; surrounding words are not part of the answer.'],
   ['How do I narrow my practice?','Choose any combination of exams and shelves using Practice exams and Practice shelves. Inactive shelves normally collapse to their titles. Turn on Hide inactive shelves to show only the shelves in your selection. Neither changing filters nor hiding shelves clears progress.'],
   ['How can I revisit books?','In Placement, Hide Answer, or Hide Question, Shuffle Back or Bottom of Stack moves the current book later in the pile. Select a placed book to read it or Return to Unsorted (Restudy). Browse lets you use Previous and Next or select any shelved book without changing progress.'],
   ['How do I practice in exam order?','Reset order restores the original question order for selected material without clearing known books. Shuffle remaining randomizes the unplaced books in that selection.'],
   ['What does known mean?','Books placed manually on the matching shelf or automatically are counted as known. The counter applies only to selected material. You decide whether you know an answer.'],
   ['How do I start over?','In Placement, Hide Answer, or Hide Question, choose Restart studying, then Restart selected material or Restart everything. Both restore exam question order for the material being restarted while keeping your settings.'],
   ['Can I change the appearance?','Use the layout switch to choose Flashcard View or Bookshelf View. Choose Birch, Cherry, or Dark Oak from Theme.'],
   ['What is saved when I leave?','Your progress, book order, view, theme, study mode, selected exams and shelves, and Hide inactive shelves preference are saved in this browser. Clearing site data or switching browsers or devices may remove or separate your saved settings and progress.'],
   ['How can I report an error?','Use Feedback and include the small exam and question reference shown at the top of the card.']
  ]){
   const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent=q;details.append(summary);paragraph(details,a);body.append(details);
  }
 }
 $('help').onclick=help;
 $('feedbackLink').onclick=()=>{
  const body=showDialog('Feedback');paragraph(body,'Found an incorrect answer or something that does not work? Include the exam and question number from the top of the card when reporting it.');
  const a=document.createElement('a');a.href='https://github.com/SaakeJR/memory-shelves-philosophy-final-project/issues';a.textContent='Open project issues';a.target='_blank';a.rel='noopener noreferrer';body.append(a);
 };
 renderExamOptions();renderTopicOptions();appearance();$('app').hidden=false;$('startup').hidden=true;render();
 if(!storageOk)notify('Browser storage is unavailable. Your progress may not be saved.','bad');
 if(!prefs.welcome)tutorial.start();
}
