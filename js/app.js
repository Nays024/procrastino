const body=document.body;
const themeToggle=document.getElementById("themeToggle");
const languageToggle=document.getElementById("languageToggle");
const themeText=document.getElementById("themeText");
const STORAGE="procrastino-completed";
const LANGUAGE_STORAGE="procrastino-language";
const LESSONS=["m1-1","m1-2","m2-1","m2-2","m3-1","m3-2","m4-1","m4-2","m5-1","m5-2"];
const MODULES={m1:["m1-1","m1-2"],m2:["m2-1","m2-2"],m3:["m3-1","m3-2"],m4:["m4-1","m4-2"],m5:["m5-1","m5-2"]};
let currentLanguage=(()=>{
    try{
        const urlLanguage=new URLSearchParams(window.location.search||"").get("lang");
        if(urlLanguage==="es"||urlLanguage==="en"){
            localStorage.setItem(LANGUAGE_STORAGE,urlLanguage);
            return urlLanguage;
        }
        return localStorage.getItem(LANGUAGE_STORAGE)||"es";
    }catch(e){return "es"}
})();
let darkMode=(()=>{try{return localStorage.getItem("procrastino-dark")==="true"}catch(e){return false}})();
const totalLessons=LESSONS.length;
function completedSet() {
    try {
        const saved=JSON.parse(localStorage.getItem(STORAGE)||"[]");
        return new Set(Array.isArray(saved)?saved.filter(id=>LESSONS.includes(id)):[])
    } catch (e) {
        return new Set()
    }
}
function saveCompleted(set) {
    try {
        localStorage.setItem(STORAGE,JSON.stringify([...set]));
        return true
    } catch (e) {
        showToast(currentLanguage==="es"?"No se pudo guardar el avance en este navegador.":"Progress could not be saved in this browser.");
        return false
    }
}
function setAria(sel,es,en) {
    document.querySelectorAll(sel).forEach(el=>el.setAttribute("aria-label",currentLanguage==="es"?es:en))
}
function applyLanguage() {
    document.documentElement.lang=currentLanguage;
    setAria("#themeToggle","Cambiar entre modo claro y oscuro","Switch between light and dark mode");
    setAria("#languageToggle","Cambiar idioma (actual: español)","Change language (current: English)");
    setAria(".brand","ProcrastiNO! inicio","ProcrastiNO! home");
    setAria(".top-actions","Controles del sitio","Site controls");
    document.querySelectorAll("[data-es][data-en]").forEach(el=> {
        el.innerHTML=el.dataset[currentLanguage]
    }
    );
    document.querySelectorAll("[data-placeholder-es][data-placeholder-en]").forEach(el=>el.placeholder=el.getAttribute(`data-placeholder-${currentLanguage}`));
    document.querySelectorAll("[data-alt-es][data-alt-en]").forEach(el=>el.alt=el.getAttribute(`data-alt-${currentLanguage}`));
    document.querySelectorAll("[data-src-es][data-src-en]").forEach(el=>el.src=el.getAttribute(`data-src-${currentLanguage}`));
    if(languageToggle)languageToggle.textContent=currentLanguage.toUpperCase();
    document.title=document.body.dataset[`title-${currentLanguage}`]||document.title
}
function applyTheme() {
    body.classList.toggle("dark",darkMode);
    if(themeToggle)themeToggle.setAttribute("aria-pressed",String(darkMode));
    if(themeText)themeText.textContent=darkMode?(currentLanguage==="es"?"Modo claro":"Light mode"):(currentLanguage==="es"?"Modo oscuro":"Dark mode")
}
function updateMedals(set) {
    document.querySelectorAll("[data-medal]").forEach(el=> {
        const ids=(el.dataset.ids||"").split(",").filter(Boolean);
        el.hidden=!(ids.length&&ids.every(id=>set.has(id)))
    }
    );
    document.querySelectorAll("[data-medal-dot]").forEach(el=> {
        const ids=(el.dataset.ids||"").split(",").filter(Boolean);
        const earned=ids.length>0&&ids.every(id=>set.has(id));
        el.classList.toggle("earned",earned);
        const base=el.getAttribute(`data-label-${currentLanguage}`)||"";
        const state=earned?(currentLanguage==="es"?"obtenida":"earned"):(currentLanguage==="es"?"pendiente":"pending");
        el.setAttribute("aria-label",`${base}: ${state}`);
        el.title=`${base}: ${state}`
    }
    )
}
let toastTimer=null;
function showToast(msg) {
    let t=document.querySelector(".toast");
    if(!t) {
        t=document.createElement("div");
        t.className="toast";
        t.setAttribute("role","status");
        t.setAttribute("aria-live","polite");
        document.body.appendChild(t)
    }
    t.textContent=msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>t.classList.remove("show"),3200)
}
function showFinalCertificate() {
    const certificate=document.querySelector("[data-certificate]");
    if(!certificate)return;
    certificate.hidden=false;
    const dateEl=document.getElementById("certificateDate");
    if(dateEl)dateEl.textContent=new Intl.DateTimeFormat(currentLanguage==="es"?"es-CO":"en-US",{day:"numeric",month:"long",year:"numeric"}).format(new Date());
    const recipient=document.getElementById("certificateRecipient");
    if(recipient)recipient.textContent=currentLanguage==="es"?"Aprendiz":"Learner";
}
function celebrate(id,set) {
    const es=currentLanguage==="es";
    const moduleKey=id.split("-")[0];
    const moduleLessons=MODULES[moduleKey]||[];
    const moduleComplete=moduleLessons.length>0&&moduleLessons.every(lesson=>set.has(lesson));
    const allComplete=LESSONS.every(lesson=>set.has(lesson));
    // El logro se anuncia cuando queda completado el módulo, no en la primera experiencia.
    if(allComplete) {
        showToast(es?"🏆 ¡Logro desbloqueado! Ganaste la insignia del módulo 5 y la insignia final de ProcrastiNO!.":"🏆 Achievement unlocked! You earned the Module 5 badge and the final ProcrastiNO! badge.");
    } else if(moduleComplete) {
        const number=moduleKey.slice(1);
        showToast(es?`🎉 ¡Logro desbloqueado! Ganaste la insignia del módulo ${number}.`:`🎉 Achievement unlocked! You earned the Module ${number} badge.`);
    }
    const btn=document.querySelector("[data-complete]");
    if(btn) {
        btn.classList.remove("celebrate");
        void btn.offsetWidth;
        btn.classList.add("celebrate");
    }
}
function updateProgress() {
    const set=completedSet();
    updateMedals(set);
    const done=LESSONS.filter(id=>set.has(id)).length;
    const pct=Math.round(done/totalLessons*100);
    document.querySelectorAll("[data-progress-percent]").forEach(el=>el.textContent=`${pct}%`);
    document.querySelectorAll("[data-progress-bar]").forEach(el=> {
        el.setAttribute("aria-valuenow",String(pct));
        const fill=el.querySelector(".progress-fill");
        if(fill)fill.style.width=`${pct}%`;
    });
    // Mantiene el contador original de cada tarjeta: 0/2, 1/2 y 2/2.
    document.querySelectorAll("[data-module-progress]").forEach(el=> {
        const ids=(el.dataset.ids||"").split(",").filter(id=>LESSONS.includes(id));
        const count=ids.filter(id=>set.has(id)).length;
        el.textContent=`${count}/${ids.length}`;
    });
    document.querySelectorAll("[data-mini-fill]").forEach(el=> {
        const ids=(el.dataset.ids||"").split(",").filter(id=>LESSONS.includes(id));
        const count=ids.filter(id=>set.has(id)).length;
        el.style.width=`${ids.length?count/ids.length*100:0}%`;
    });
    const lesson=body.dataset.lesson;
    if(lesson) {
        const btn=document.querySelector("[data-complete]");
        if(btn) {
            const isDone=set.has(lesson);
            btn.classList.toggle("done",isDone);
            btn.disabled=isDone;
            btn.setAttribute("aria-pressed",String(isDone));
            btn.innerHTML=isDone
                ?(currentLanguage==="es"?"✓ Experiencia completada":"✓ Experience completed")
                :(currentLanguage==="es"?"Marcar experiencia como completada":"Mark experience as complete");
        }
    }
}
if(languageToggle)languageToggle.addEventListener("click",()=> {
    currentLanguage=currentLanguage==="es"?"en":"es";
    try{localStorage.setItem(LANGUAGE_STORAGE,currentLanguage)}catch(e){}
    applyLanguage();
    applyTheme();
    updateProgress();
    // Conserva el idioma elegido al navegar entre las páginas del sitio.
    document.querySelectorAll('a[href]').forEach(link=>{
        const href=link.getAttribute('href');
        if(!href||/^(https?:|mailto:|tel:|#|javascript:)/i.test(href))return;
        try{
            const url=new URL(href,window.location.href);
            if(url.origin===window.location.origin&&/\.html?$/i.test(url.pathname)){
                url.searchParams.set('lang',currentLanguage);
                link.href=url.pathname.split('/').pop()+url.search+url.hash;
            }
        }catch(e){}
    });
});
if(themeToggle)themeToggle.addEventListener("click",()=> {
    darkMode=!darkMode;
    try{localStorage.setItem("procrastino-dark",darkMode)}catch(e){}
    applyTheme()
}
);
// Registra una experiencia una sola vez y actualiza el avance compartido.
// Se utiliza tanto desde el botón de finalización como al pulsar "Siguiente".
function completeCurrentLesson() {
    const id=body.dataset.lesson;
    if(!LESSONS.includes(id))return {completedNow:false,moduleCompleted:false};
    const set=completedSet();
    if(set.has(id)) {
        updateProgress();
        return {completedNow:false,moduleCompleted:false};
    }
    set.add(id);
    if(!saveCompleted(set))return {completedNow:false,moduleCompleted:false};
    updateProgress();
    celebrate(id,set);
    if(id==="m5-2"&&LESSONS.every(lesson=>set.has(lesson)))showFinalCertificate();
    const moduleKey=id.split("-")[0];
    const moduleCompleted=(MODULES[moduleKey]||[]).every(lesson=>set.has(lesson));
    return {completedNow:true,moduleCompleted};
}
const complete=document.querySelector("[data-complete]");
if(complete)complete.addEventListener("click",event=> {
    event.preventDefault();
    completeCurrentLesson();
});
// Al avanzar, registra la experiencia actual aunque no se haya pulsado
// el botón manual. Si se desbloquea una insignia, deja visible el aviso.
const nextLessonLink=document.querySelector(".flow-next");
if(nextLessonLink)nextLessonLink.addEventListener("click",event=> {
    const result=completeCurrentLesson();
    // En la última experiencia, el enlace debe abrir Créditos normalmente.
    // No se intercepta la navegación ni se redirige al certificado.
    if(body.dataset.lesson!=="m5-2"&&result.completedNow&&result.moduleCompleted) {
        event.preventDefault();
        const destination=nextLessonLink.href;
        window.setTimeout(()=>{window.location.href=destination},2600);
    }
});
const printCertificate=document.querySelector("[data-print-certificate]");
if(printCertificate)printCertificate.addEventListener("click",()=>{
    showFinalCertificate();
    document.body.classList.add("print-certificate");
    window.print();
    window.setTimeout(()=>document.body.classList.remove("print-certificate"),500);
});
document.querySelectorAll("[data-quiz]").forEach(quiz=> {
    quiz.querySelectorAll(".quiz-option").forEach(btn=>btn.addEventListener("click",()=> {
        quiz.querySelectorAll(".quiz-option").forEach(b=>b.classList.remove("correct","incorrect"));
        const ok=btn.dataset.correct==="true";
        btn.classList.add(ok?"correct":"incorrect");
        const f=quiz.querySelector(".feedback");
        if(f)f.textContent=ok?(currentLanguage==="es"?"✓ Correcto. Buena decisión.":"✓ Correct. Good choice."):(currentLanguage==="es"?"✗ Revisa la idea y prueba de nuevo.":"✗ Review the idea and try again.")
    }
    ))
}
);
const timer=document.querySelector("[data-timer]");
if(timer) {
    let seconds=1500,interval=null;
    const display=timer.querySelector("[data-time]");
    const render=()=> {
        const m=Math.floor(seconds/60),s=seconds%60;
        display.textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`
    }
    ;
    timer.querySelector("[data-start]")?.addEventListener("click",()=> {
        if(interval)return;
        interval=setInterval(()=> {
            if(seconds>0) {
                seconds--;
                render()
            } else {
                clearInterval(interval);
                interval=null
            }
        }
        ,1000)
    }
    );
    timer.querySelector("[data-pause]")?.addEventListener("click",()=> {
        clearInterval(interval);
        interval=null
    }
    );
    timer.querySelector("[data-reset]")?.addEventListener("click",()=> {
        clearInterval(interval);
        interval=null;
        seconds=1500;
        render()
    }
    );
    render()
}
document.querySelectorAll(".checklist").forEach(list=> {
    const checks=[...list.querySelectorAll('input[type="checkbox"]')];
    const countEl=list.parentElement.querySelector("[data-check-count]");
    const update=()=> {
        if(countEl)countEl.textContent=checks.filter(c=>c.checked).length
    }
    ;
    checks.forEach(c=>c.addEventListener("change",update));
    update()
}
);
const goalForm=document.querySelector("[data-goal-form]");
if(goalForm) {
    goalForm.addEventListener("submit",e=> {
        e.preventDefault();
        const data=new FormData(goalForm);
        const result=document.querySelector("[data-goal-result]");
        const goal=data.get("goal"),step=data.get("step"),review=data.get("review");
        result.hidden=false;
        result.innerHTML=currentLanguage==="es"?`<strong>Tu plan:</strong><br>Meta: ${goal}<br>Siguiente paso: ${step}<br>Revisión: ${review}`:`<strong>Your plan:</strong><br>Goal: ${goal}<br>Next step: ${step}<br>Review: ${review}`
    }
    )
}
window.addEventListener("storage",event=>{
    if(event.key===STORAGE||event.key===null)updateProgress();
    if(event.key===LANGUAGE_STORAGE&&(event.newValue==="es"||event.newValue==="en")){
        currentLanguage=event.newValue;
        applyLanguage();
        applyTheme();
        updateProgress();
    }
});
window.addEventListener("pageshow",()=>{
    try{currentLanguage=localStorage.getItem(LANGUAGE_STORAGE)||currentLanguage}catch(e){}
    applyLanguage();
    applyTheme();
    updateProgress();
});
applyLanguage();
applyTheme();
updateProgress();
if(body.dataset.lesson==="m5-2"&&LESSONS.every(lesson=>completedSet().has(lesson)))showFinalCertificate();
