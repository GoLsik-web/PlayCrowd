(() => {
 const $=id=>document.getElementById(id), body=document.body;
 const tr=(ru,en)=>I18N.lang()==="en"?en:ru;
 const el=(tag,cls,parent)=>{const a=document.createElement(tag);a.className=cls;parent.append(a);return a};
 const labels=[];
 function button(parent,icon,ru,en,action){
   const b=el("button","pc-btn",parent);b.type="button";
   if(icon)b.innerHTML='<svg aria-hidden="true"><use href="#i-'+icon+'"></use></svg>';
   const label=el("span","",b);
   const name=()=>{b.title=label.textContent=tr(ru,en);b.setAttribute("aria-label",b.title)};
   if(parent.id!=="pc-results")labels.push(name);name();b.onclick=action;return b
 }
 function pref(name,value){
   try {if(value!==undefined)localStorage.setItem("pc-"+name,value);return localStorage.getItem("pc-"+name)}catch{return null}
 }
 const nav=el("nav","pc-nav",body);
 nav.innerHTML='<div class="pc-brand"><img src="/static/favicon.svg" alt=""><span>PlayCrowd</span></div>';
 const routes=[
   ["live","radio","Эфир","Live"],["log","history","История","History"],
   ["widget","layout","Студия виджета","Widget studio"],["settings","settings","Настройки","Settings"]
 ];
 const links=routes.map(([id,icon,ru,en])=>{
   const b=button(nav,icon,ru,en,()=>window.pcSection(id));
   b.dataset.route=id;
   return b
 });
 function highlight(){
   let current=body.dataset.section||"live";
   if(current==="language"||current==="youtube")current="settings";
   document.querySelector(".status-bar").dataset.current=links.find(b=>b.dataset.route===current)?.title||"PlayCrowd";
   links.forEach(b=>{
     const on=b.dataset.route===current;
     b.classList.toggle("current",on);
     if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")
   })
 }
 new MutationObserver(highlight).observe(body,{attributes:true,attributeFilter:["data-section"]});
 highlight();
 button(nav,"monitor","Мини-плеер","Mini player",()=>{window.pcSection("live");$("compact-toggle").click()});
 el("div","pc-fill",nav);
 button(nav,"send","Поддержка","Support",()=>$("telegram-toggle").click());
 function theme(v){body.classList.toggle("pc-light",v);pref("light",v?"1":"0")}
 theme(pref("light")==="1");
 button(nav,"palette","Сменить тему","Switch theme",()=>theme(!body.classList.contains("pc-light")));
 const bar=el("div","pc-mini",document.querySelector(".status-bar"));
 const select=el("select","",bar);
 const modes=["queue","vertical","bar"];
 for(const m of modes){const o=el("option","",select);o.value=m}
 labels.push(()=>{select.title=tr("Вид мини-плеера","Player layout");select.setAttribute("aria-label",select.title);[...select.options].forEach((o,i)=>o.textContent=tr(["С очередью","Вертикальный","Полоса"][i],["Queue","Vertical","Bar"][i]))});
 select.value=body.dataset.mini=modes.includes(pref("mini"))?pref("mini"):"queue";
 select.onchange=()=>{pref("mini",select.value);body.dataset.mini=select.value;window.pcResize(true)};
 if(window.srPin){
   const pin=button(bar,"arrow-up","Поверх окон","Always on top",()=>{const v=pin.getAttribute("aria-pressed")!=="true";pin.setAttribute("aria-pressed",String(v));window.srPin(v)});
   pin.setAttribute("aria-pressed","false")
 }
 const prefs=el("div","pc-prefs",$("tab-misc"));$("tab-misc").prepend(prefs);
 button(prefs,"palette","Сменить тему","Switch theme",()=>theme(!body.classList.contains("pc-light")));
 function accent(v){
   body.style.setProperty("--pc-accent",v);
   body.style.setProperty("--day-accent",({"#c8f751":"#116652","#88dbff":"#095e96","#d1b3ff":"#6845a4","#ffbd87":"#994116"})[v]);
   pref("accent",v)
 }
 for(const c of ["#c8f751","#88dbff","#d1b3ff","#ffbd87"]){
   const sw=button(prefs,"",c,c,()=>accent(c));sw.classList.add("pc-swatch");sw.style.background=c;
   if(pref("accent")===c)accent(c)
 }
 const guide=document.querySelector(".settings-guide"),search=el("input","pc-search",guide),results=el("div","pc-results",$("settings"));
 results.id="pc-results";guide.after(results);results.hidden=true;search.type="search";
 labels.push(()=>search.placeholder=tr("Поиск по настройкам","Search settings"));
 search.oninput=()=>{
   const q=search.value.toLowerCase().trim();results.replaceChildren();results.hidden=!q;if(!q)return;
   for(const col of document.querySelectorAll("#settings .tab-pane .col")){
    const title=col.querySelector(".kicker")?.textContent.trim();
    if(!title||!col.textContent.toLowerCase().includes(q))continue;
    button(results,"",title,title,()=>{
      document.querySelector('[data-tab="'+col.closest(".tab-pane").id.slice(4)+'"]').click();
      results.hidden=true;search.value="";col.scrollIntoView({block:"center"});col.animate([{outline:"2px solid var(--lime)"},{outline:"2px solid transparent"}],1200)
    })
   }
   if(!results.childElementCount)results.textContent=tr("Ничего не найдено","No matches")
 };
 const info=el("dialog","pc-info",body),text=el("p","",info);
 button(info,"x","Закрыть","Close",()=>info.close());
 function explain(msg){text.textContent=msg;if(!info.open)info.showModal()}
 const more=button(guide,"","Подробности","Details",()=>{const show=body.classList.toggle("pc-details");more.setAttribute("aria-pressed",String(show))});
 for(const node of document.querySelectorAll(".wxe-switch small,.wxe-note:not([id]),#settings .hint:not([id])")){
   if(node.children.length||(!node.closest(".wxe-switch")&&node.textContent.trim().length<28)||node.closest("button,summary")||/парол|секрет|внимание|возврат|спиш|нельзя|предупреж|удал/i.test(node.textContent))continue;
   const tip=el("button","pc-tip",node.parentElement);tip.type="button";tip.innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 9.5V14M10 6v.2"/></svg>';tip.title=node.textContent.trim();tip.setAttribute("aria-label",tip.title);
   const row=node.closest(".wxe-switch");
   if(row)row.append(tip);else node.before(tip);node.classList.add("pc-hint");
   tip.onclick=e=>{e.preventDefault();e.stopPropagation();explain(node.textContent.trim())};
   tip.onmouseenter=()=>tip.title=node.textContent.trim()
 }
 const view=document.querySelector(".wxe-view"),tools=el("div","pc-tools",view);view.prepend(tools);
 button(tools,"rotate-cw","Отменить","Undo",async()=>{if(!await pcStyle.undo())explain(tr("Нет доступных изменений","No changes to undo"))});
 const file=el("input","",tools);file.type="file";file.hidden=true;file.accept="image/png,image/jpeg,image/webp";
 let url="";
 const scene=document.querySelector("#wx-stage .wx-scene");
 function clear(){scene.style.removeProperty("background");if(url)URL.revokeObjectURL(url);url=""}
 $("wx-scene-pick").addEventListener("click",clear);
 button(tools,"image-plus","Свой фон","Screenshot",()=>file.click());
 file.onchange=()=>{const f=file.files[0];if(!f)return;clear();url=URL.createObjectURL(f);scene.style.background='center / cover no-repeat url("'+url+'")';file.value=""};
 const input=el("input","",tools);input.type="file";input.accept=".json";input.hidden=true;
 button(tools,"upload","Импорт","Import",()=>input.click());
 input.onchange=async()=>{const f=input.files[0];if(!f)return;input.value="";
   try{if(f.size>100000)throw Error();const v=JSON.parse(await f.text());if(v.format!=="PlayCrowd/1")throw Error();
   if(!confirm(tr("Применить оформление к текущему виджету?","Apply to this widget?")))return;
   if(!await pcStyle.importLook(v.style))throw Error()}catch{explain(tr("Не удалось импортировать стиль PlayCrowd.","Could not import PlayCrowd style."))}
 };
 button(tools,"download","Экспорт","Export",()=>{
    const style=pcStyle.exportLook();delete style.media;
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify({format:"PlayCrowd/1",style})],{type:"application/json"}));a.download="PlayCrowd-style.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 });
 const side=$("wx-side"),tabs=$("wx-tabs"),rail=el("div","pc-rail",side.parentElement);
 const sync=()=>{const wide=document.documentElement.clientWidth>=1190&&!$("wx-edit").hidden;rail.hidden=!wide;
 if(wide)rail.append(tabs);else $("wx-edit").querySelector(".wxe-topbar").after(tabs)};
 new MutationObserver(sync).observe($("wx-edit"),{attributes:true,attributeFilter:["hidden"]});
 window.addEventListener("resize",sync);sync();
 labels.forEach(f=>f());I18N.onChange(()=>{labels.forEach(f=>f());highlight()})
})();
