// Instructional content is separate from the spotlight implementation.
const steps=[
 {title:'Welcome to Memory Shelves',text:'This is a visual study space for philosophy. Each book contains an exam question and its answer. Connecting an idea to a place can help you remember both the idea and the philosopher or subject it belongs to.',example:true},
 {target:'#shelfTitle',title:'Your bookshelf',text:'The shelves represent philosophers and topics rather than separate exams. Placing a book on its matching shelf builds a visual association. Filtered-out shelves can stay visible by title to keep their locations familiar, or be hidden entirely using Hide inactive shelves.'},
 {target:'#card',title:'Your open book',text:'Read your study card here. In Placement and Browse, answers fill the original blanks and are underlined. In the recall modes, the question and answer are shown separately when visible. The small reference identifies the exam and question number. Use Expand for a larger reading area.'},
 {target:'#dock',fallback:'.modes',title:'Find the matching shelf',text:'In Placement, Hide Answer, or Hide Question, drag the current book onto the matching shelf, or tap its shelf title. If you choose incorrectly, try again or use Reveal Shelf to see where it belongs. You still decide when to place it.'},
 {target:'.modes',title:'Choose a study mode',text:'Placement shows completed questions with underlined answers. Hide Answer lets you recall an answer before revealing it. Hide Question shows the answer first. Browse shows completed questions and lets you navigate all selected books without altering progress.'},
 {target:'.actions',fallback:'#browseActions',title:'Choose what to practice',text:'In the study modes, Auto Place marks a book you know and puts it on the matching shelf. Shuffle Back or Bottom of Stack keeps it in your study pile for later. In Browse, use Previous and Next to review books.'},
 {target:'.filter-controls',title:'Select your material',text:'Choose one or more exams with Practice exams and narrow your selection using Practice shelves. Check Hide inactive shelves to show only matching shelves. Uncheck it to keep inactive titles visible. These options do not erase progress.'},
 {target:'.stack-tools',fallback:'#browseActions',title:'Practice in order or shuffle',text:'During study, choose any remaining book from the stack. Shuffle remaining changes their order, while Reset order restores the original exam-question sequence without clearing known books. Browse follows exam order.'},
 {target:'.progress',title:'Review your progress',text:'The counter shows known books out of the total in your current selection. Select a shelved book to read it again. Outside Browse, you can return it to the unsorted stack or use Restart studying to reset the selected material or everything.'},
 {target:'.header-controls',title:'Make the space yours',text:'Switch between Flashcard View and Bookshelf View, or choose a wood theme. Your view, theme, study mode, filters, shelf visibility, and progress are remembered in this browser. Help contains instructions and lets you repeat this tutorial whenever you want.'}
];
export function createTutorial(onDone){
 const $=id=>document.getElementById(id);
 const overlay=$('tutorial'),panel=$('tutorialPanel'),spot=$('tutorialSpot'),app=$('app');
 let index=0,started=false,previousFocus=null,frame=0;
 function measure(){
  if(!started)return;
  const step=steps[index];
  const candidate=step.target&&document.querySelector(step.target);
  const target=candidate&&candidate.getClientRects().length?candidate:step.fallback&&document.querySelector(step.fallback);
  const vw=window.innerWidth,vh=window.innerHeight,gap=12;
  panel.style.left='';panel.style.top='';panel.style.width='';panel.style.maxHeight='';
  if(!target||!target.getClientRects().length){
   spot.hidden=true;overlay.classList.add('no-target');panel.style.left='50%';panel.style.top='50%';panel.style.transform='translate(-50%,-50%)';return;
  }
  overlay.classList.remove('no-target');spot.hidden=false;
  const r=target.getBoundingClientRect();
  const x=Math.max(5,r.left-5),y=Math.max(5,r.top-5);
  const right=Math.min(vw-5,r.right+5),bottom=Math.min(vh-5,r.bottom+5);
  if(right<=x||bottom<=y){spot.hidden=true;overlay.classList.add('no-target');panel.style.left='50%';panel.style.top='50%';panel.style.transform='translate(-50%,-50%)';return;}
  Object.assign(spot.style,{left:x+'px',top:y+'px',width:(right-x)+'px',height:(bottom-y)+'px'});
  panel.style.transform='none';
  const width=Math.min(420,vw-24);
  panel.style.width=width+'px';
  const h=panel.getBoundingClientRect().height;
  const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));
  let px,py;
  if(vw-right>=width+gap*2){px=right+gap;py=clamp(y,gap,vh-h-gap);}
  else if(x>=width+gap*2){px=x-width-gap;py=clamp(y,gap,vh-h-gap);}
  else if(vh-bottom>=h+gap*2){px=clamp(x,gap,vw-width-gap);py=bottom+gap;}
  else if(y>=h+gap*2){px=clamp(x,gap,vw-width-gap);py=y-h-gap;}
  else {
   const below=vh-bottom,above=y;
   // On small displays keep the panel readable and leave as much spotlight as possible.
   px=clamp(x,gap,vw-width-gap);
   py=below>=above?Math.max(gap,vh-h-gap):gap;
  }
  panel.style.left=px+'px';panel.style.top=py+'px';
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);}
 function show(){
  const step=steps[index];
  $('tutorialStep').textContent='Tutorial '+(index+1)+' of '+steps.length;
  $('tutorialTitle').textContent=step.title;$('tutorialText').textContent=step.text;
  $('tutorialExample').hidden=!step.example;
  $('tutorialPrevious').disabled=index===0;
  $('tutorialNext').textContent=index===steps.length-1?'Finish':'Next';
  const target=step.target&&document.querySelector(step.target);
  const visible=target&&target.getClientRects().length?target:step.fallback&&document.querySelector(step.fallback);
  if(visible)visible.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  schedule();
  $('tutorialNext').focus({preventScroll:true});
 }
 function finish(){
  if(!started)return;
  started=false;cancelAnimationFrame(frame);overlay.hidden=true;app.inert=false;
  if(previousFocus?.isConnected&&previousFocus!==document.body)previousFocus.focus({preventScroll:true});else $('help').focus({preventScroll:true});
  onDone();
 }
 function start(){
  if(started)return;
  previousFocus=document.activeElement;started=true;index=0;overlay.hidden=false;app.inert=true;show();
 }
 $('tutorialPrevious').onclick=()=>{if(index>0){index--;show();}};
 $('tutorialNext').onclick=()=>{if(index===steps.length-1)finish();else{index++;show();}};
 $('tutorialSkip').onclick=finish;
 overlay.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();finish();}
  if(e.key==='Tab'){
   const controls=[...panel.querySelectorAll('button:not(:disabled)')];
   if(e.shiftKey&&document.activeElement===controls[0]){e.preventDefault();controls.at(-1).focus();}
   else if(!e.shiftKey&&document.activeElement===controls.at(-1)){e.preventDefault();controls[0].focus();}
  }
 });
 window.addEventListener('resize',schedule);
 window.addEventListener('scroll',schedule,true);
 return {start};
}
