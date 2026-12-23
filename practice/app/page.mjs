export const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Larder</title>
<style>
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;color:#1f2a24;background:#f6f7f2}
header{background:#24523b;color:#fff;padding:12px 24px;display:flex;gap:20px;align-items:center;flex-wrap:wrap}
header b{font-size:20px}header a{color:#fff;text-decoration:none;padding:10px 4px}header a[aria-current]{border-bottom:3px solid #ffd166}
header .who{margin-left:auto;background:none;border:1px solid #fff8;color:#fff}
main{max-width:860px;margin:24px auto;padding:0 20px}h1{margin:0 0 16px}
button{font:inherit;min-height:44px;padding:8px 16px;border-radius:8px;border:1px solid #24523b;background:#24523b;color:#fff;cursor:pointer}
button.plain{background:#fff;color:#24523b}button:disabled{opacity:.5;cursor:default}
input,textarea,select{font:inherit;padding:10px;border:1px solid #8a978f;border-radius:8px;width:100%}label{display:block;margin:12px 0 4px;font-weight:600}
.card{background:#fff;border:1px solid #dfe4dc;border-radius:12px;padding:16px;margin:0 0 12px}.row{display:flex;gap:12px;align-items:center;justify-content:space-between}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}.big{font-size:32px;font-weight:700}
#toast{position:fixed;left:24px;bottom:24px;background:#1f2a24;color:#fff;padding:12px 18px;border-radius:8px}#toast:empty{display:none}
dialog{border:0;border-radius:12px;padding:24px;max-width:380px}dialog::backdrop{background:#0006}
.addbar{display:flex;gap:12px;margin-bottom:16px}@media(max-width:600px){.addbar button{display:none}}
</style></head><body><header></header><main></main><div id="toast" role="status"></div><dialog></dialog>
<script>
const $=(s)=>document.querySelector(s),esc=(t)=>String(t??'').replace(/[&<>"]/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const api=async(m,p,b)=>{const r=await fetch('/api/'+p,{method:m,headers:{'content-type':'application/json'},body:b&&JSON.stringify(b)});if(r.status===401){signedOut();throw 0}return r.ok?r.json():null};
const toast=(t)=>{$('#toast').textContent=t;setTimeout(()=>$('#toast').textContent='',4000)};
const signedOut=()=>{$('header').innerHTML='<b>Larder</b>';$('main').innerHTML='<h1>Welcome to Larder</h1><p>Plan meals and share one shopping list at home.</p><p>You are signed out.</p>'};
const nav=[['/','Home'],['/list','Shopping list'],['/recipes','Recipes'],['/operations','Operations'],['/household','Household']];
const go=(p)=>{history.pushState({},'',p);draw()};
document.addEventListener('click',(e)=>{const a=e.target.closest('a[data-go]');if(a){e.preventDefault();go(a.getAttribute('href'))}});
addEventListener('popstate',()=>draw());
const views={
 async '/'(m){const h=await api('GET','home');m.innerHTML='<h1>This week</h1><div class="tiles"><div class="card"><div class="big">'+h.toBuy+'</div><a data-go href="/list">items to buy</a></div><div class="card"><div class="big">'+h.recipes+'</div><a data-go href="/recipes">recipes</a></div><div class="card"><div class="big">'+h.planned+'</div>meals planned</div></div><div class="card"><div class="row"><div><b>Need ideas?</b><br>Suggestions from what you have at home.</div><button id="ideas">Suggest meals</button></div><div id="out"></div></div>';
  $('#ideas').onclick=async()=>{$('#ideas').disabled=true;$('#out').innerHTML='<p>Looking through your larder. This can take a little while.</p>';const r=await api('GET','ideas');$('#out').innerHTML='<ul>'+r.map((x)=>'<li>'+esc(x)+'</li>').join('')+'</ul>';$('#ideas').disabled=false}},
 async '/list'(m){const items=await api('GET','items');m.innerHTML='<h1>Shopping list</h1><form class="addbar"><input aria-label="New item" placeholder="Add an item"><button type="button" id="add">Add item</button></form>'+items.map((i)=>'<div class="card row"><span>'+esc(i.name)+' <small>added by '+esc(i.by)+'</small></span><button class="plain" data-del="'+i.id+'">Remove</button></div>').join('');
  $('form').onsubmit=(e)=>e.preventDefault();
  $('#add').onclick=async()=>{const n=$('form input').value.trim();if(!n)return;await api('POST','items',{name:n});draw()};
  m.querySelectorAll('[data-del]').forEach((b)=>b.onclick=()=>{const d=$('dialog');d.innerHTML='<p>Remove this item for everyone in the household?</p><div class="row"><button class="plain" id="no">Cancel</button><button id="yes">Remove item</button></div>';d.showModal();$('#no').onclick=()=>d.close();$('#yes').onclick=async()=>{const r=await api('DELETE','items/'+b.dataset.del);d.close();await draw();toast(r.name+' removed')}})},
 async '/recipes'(m){m.innerHTML='<h1>Recipes</h1><form class="row"><input aria-label="Search recipes" placeholder="Search recipes"><button>Search</button></form><div id="out" style="margin-top:16px"></div>';
  const show=async(q)=>{const r=await api('GET','recipes?q='+encodeURIComponent(q))??[];$('#out').innerHTML=r.length?r.map((x)=>'<div class="card"><a data-go href="/recipes/'+x.id+'"><b>'+esc(x.name)+'</b></a><br>Serves '+x.serves+', '+x.minutes+' minutes</div>').join(''):'<p>No recipes found.</p>'};
  $('form').onsubmit=(e)=>{e.preventDefault();show($('form input').value.trim())};await show('')},
 async '/operations'(m){const [plan,rs]=[await api('GET','plan'),await api('GET','recipes?q=')];m.innerHTML='<h1>Operations</h1><p>Allocate resources to slots.</p><div class="card"><label for="d">Slot</label><select id="d">'+['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((d)=>'<option>'+d+'</option>').join('')+'</select><label for="r">Resource</label><select id="r">'+rs.map((r)=>'<option>'+esc(r.name)+'</option>').join('')+'</select><p><button id="al">Allocate</button></p></div>'+Object.entries(plan).map(([d,r])=>'<div class="card">'+d+': '+esc(r)+'</div>').join('');
  $('#al').onclick=async()=>{await api('POST','plan',{day:$('#d').value,recipe:$('#r').value});await draw();toast('Allocated')}},
 async '/household'(m){m.innerHTML='<h1>Household</h1><div class="card">Priya and Sam share this list.</div><div class="card"><form><label for="em">Invite someone by email</label><input id="em" type="email" required><p><button>Send invite</button></p></form></div><div class="card row"><div><b>Budget</b><br>See what you spend each week.</div><button disabled>Soon</button></div>';
  $('form').onsubmit=async(e)=>{e.preventDefault();await api('POST','invites',{email:$('#em').value});toast('Invite sent')}},
};
const recipe=async(m,id)=>{const r=await api('GET','recipes/'+id);if(!r){m.innerHTML='<h1>Recipe not found</h1><a data-go href="/recipes">All recipes</a>';return}
 m.innerHTML='<h1>'+esc(r.name)+'</h1><form class="card"><label for="n">Name</label><input id="n" value="'+esc(r.name)+'"><label for="s">Serves</label><input id="s" type="number" min="1" value="'+r.serves+'"><label for="t">Notes</label><textarea id="t">'+esc(r.note)+'</textarea><p><button>Save changes</button></p></form><a data-go href="/recipes">All recipes</a>';
 $('form').onsubmit=async(e)=>{e.preventDefault();await api('PUT','recipes/'+id,{name:$('#n').value,serves:Number($('#s').value),note:$('#t').value});toast('Saved')}};
async function draw(){let me;try{me=await api('GET','me')}catch{return}
 if(!me.person){$('header').innerHTML='<b>Larder</b>';$('main').innerHTML='<h1>Who is this?</h1><div class="tiles"><button data-p="Priya">Priya</button><button data-p="Sam">Sam</button></div>';document.querySelectorAll('[data-p]').forEach((b)=>b.onclick=async()=>{await api('POST','person',{person:b.dataset.p});draw()});return}
 const p=location.pathname;$('header').innerHTML='<b>Larder</b>'+nav.map(([h,t])=>'<a data-go href="'+h+'"'+(h===p?' aria-current="page"':'')+'>'+t+'</a>').join('')+'<button class="who" title="Switch person">'+me.person+'</button>';
 $('.who').onclick=async()=>{await api('POST','person',{person:null});draw()};
 const m=$('main'),id=p.match(/^\\/recipes\\/(\\d+)$/)?.[1];if(id)return recipe(m,id);if(views[p])return views[p](m);m.innerHTML='<h1>Page not found</h1><a data-go href="/">Home</a>'}
draw();
</script></body></html>`;
