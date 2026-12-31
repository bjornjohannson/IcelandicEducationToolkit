'use strict';
(() => {
  const dialog = $('#study-dialog');
  const view = $('#study-view');
  let active, questions, missed, position, answered;
  const fold = text => String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const searchIndex = U.map(unit => ({
    unit,
    title: fold([unit.id, unit.title, unit.bookTitle].join(' ')),
    body: fold([unit.text, ...(unit.paragraphs || []), ...(unit.terms || []).map(t => t.term)].join(' '))
  }));
  function startingUnit() {
    const list = pool();
    return list.find(u => u.id === state.readerUnit) || list.find(u => !state.read.includes(u.id)) || list[0];
  }
  window.updateStudyLaunch = () => {
    const u = startingUnit();
    $('#read-now').hidden = !u;
    if (u) $('#read-now').textContent = (u.id === state.readerUnit ? 'Halda áfram í ' : 'Lesa ') + u.id;
  };
  function open() {
    if (!dialog.open) dialog.showModal();
  }
  function show(markup) {
    view.innerHTML = markup;
    dialog.scrollTop = 0;
    $('#study-title').focus({preventScroll:true});
  }
  function read(id) {
    active = byId[id];
    if (!active) return;
    if (!state.selected.includes(active.chapter)) choose([active.chapter]);
    state.readerUnit = id;
    save();
    window.updateStudyLaunch();
    open();
    const terms = (active.terms || []).map(t =>
      `<details><summary>${esc(t.term)}</summary><p>${esc(t.explanation)}</p></details>`).join('');
    const next = U[U.indexOf(active) + 1];
    show(`<div class="study-kicker">Undirkafli ${id}</div>
      <h2 id="study-title" tabindex="-1">${esc(active.title)}</h2>
      <div class="study-text"><button class="subtle-btn" data-word-list>Orðabók</button>${[active.text,...(active.paragraphs || [])].map(p=>`<p>${studyWords.mark(p,active)}</p>`).join('')}</div>
      ${terms ? `<section class="study-words"><h3>Hvað þýða orðin?</h3>${terms}</section>` : ''}
      <section class="study-points"><h3>Mundu þetta</h3><ul>${(active.keyPoints || []).map(p=>`<li>${esc(p)}</li>`).join('')}</ul></section>
      <label class="read-check"><input type="checkbox" data-read="${id}" ${state.read.includes(id)?'checked':''}> Ég hef lesið þetta</label>
      <div class="study-actions"><button class="primary" data-study-action="quiz">Æfa krossaspurningar</button>
      ${next?`<button class="secondary" data-study-read="${next.id}">Lesa ${next.id}</button>`:''}</div>`);
  }
  function find() {
    open();
    show('<h2 id="study-title" tabindex="-1">Finna efni</h2><label class="study-label" for="study-query">Leita í öllum köflum</label><input type="search" id="study-query" placeholder="Til dæmis 7.1, fullveldi eða 1918"><div id="study-count" role="status"></div><div id="study-results"></div>');
    const field = $('#study-query');
    function results() {
      const query = fold(field.value.trim()).replace(/^(\d+)-(\d+)$/, '$1.$2');
      const words = query.split(/\s+/);
      const hits = searchIndex.filter(row => words.every(w=>row.title.includes(w)||row.body.includes(w)))
        .sort((a,b)=>Number(b.unit.id===query)-Number(a.unit.id===query)||Number(b.title.includes(query))-Number(a.title.includes(query)));
      $('#study-count').textContent = hits.length ? 'Fjöldi undirkafla: '+hits.length : 'Ekkert fannst. Prófaðu annað orð.';
      $('#study-results').innerHTML = hits.map(({unit})=>`<button data-study-read="${unit.id}"><b>${unit.id}</b><span>${esc(unit.title)}</span></button>`).join('');
    }
    results();
    field.oninput = results;
    field.focus();
  }
  function quiz(retry) {
    questions = shuffle(retry ? missed : E.filter(q=>q.practice && q.unit===active.id));
    missed = [];
    position = 0;
    question();
  }
  function question() {
    answered = false;
    const q = questions[position];
    if (!q) {
      show(`<div class="study-kicker">Undirkafli ${active.id}</div><h2 id="study-title" tabindex="-1">Þú svaraðir ${questions.length-missed.length} af ${questions.length} rétt.</h2>
        <div class="study-actions">${missed.length?'<button class="primary" data-study-action="retry">Æfa aftur það sem var erfitt</button>':''}
        <button class="secondary" data-study-read="${active.id}">Lesa kaflann aftur</button></div>`);
      return;
    }
    show(`<div class="study-kicker">Kafli ${active.id} · Spurning ${position+1} af ${questions.length}</div>
      <progress value="${position}" max="${questions.length}" aria-label="Spurningum lokið"></progress>
      <h2 id="study-title" tabindex="-1">${esc(q.q)}</h2><div class="study-options">
      ${shuffle([q.answer,...q.wrong]).map((s,i)=>`<button data-choice><b>${'ABCD'[i]}</b><span>${esc(s)}</span></button>`).join('')}</div>
      <div id="study-feedback" role="status"></div><button hidden id="study-next" class="primary" data-study-action="next">${position+1===questions.length?'Sjá niðurstöðu':'Næsta spurning'}</button>`);
  }
  function answer(button) {
    if (answered) return;
    answered = true;
    const q = questions[position], value = button.querySelector('span').textContent;
    if (value!==q.answer) missed.push(q);
    state.practiceAnswers[q.id] = value;
    save();
    for (const option of view.querySelectorAll('[data-choice]')) {
      option.disabled = true;
      if (option.querySelector('span').textContent===q.answer) option.classList.add('study-correct');
    }
    $('#study-feedback').textContent = (value===q.answer?'Rétt! ':'Rétt svar er „'+q.answer+'“. ')+q.explanation;
    $('#study-next').hidden=false;
    $('#study-next').focus();
  }
  document.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if (!b) return;
    if (b.dataset.studyRead) read(b.dataset.studyRead);
    if (b.matches('[data-choice]')) answer(b);
    if (b.dataset.studyAction==='quiz') quiz(false);
    if (b.dataset.studyAction==='retry') quiz(true);
    if (b.dataset.studyAction==='next') { position++; question(); }
  });
  $('#read-now').onclick=()=>{const unit=startingUnit(); if(unit) read(unit.id);};
  $('#find-study').onclick=find;
  $('#study-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    if (active && state.mode==='summary') {
      const unit=document.getElementById('unit-'+active.id);
      if (unit) {
        const section=unit.querySelector('.unit-choice-section');
        if (section) section.outerHTML=renderUnitChoices(active);
        unit.querySelector('[data-read]').checked=state.read.includes(active.id);
      }
    }
    window.updateStudyLaunch();
  });
  window.updateStudyLaunch();
})();
