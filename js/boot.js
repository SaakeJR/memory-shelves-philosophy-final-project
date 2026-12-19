const message=document.getElementById('startupMessage');
if(location.protocol==='file:'){
 message.textContent='Open the study website in your browser instead of opening this HTML file directly.';
}else{
 import('./app.js').then(m=>m.start()).catch(()=>{
  message.textContent='The study set could not be opened. Please try again.';
  const retry=document.getElementById('retry');retry.hidden=false;retry.onclick=()=>location.reload();
 });
}
