'use strict';
const studyWords = (() => {
  const basics = [
    ['Afli','Fiskurinn sem fólk veiðir. Ef þú veiðir þrjá þorska eru þorskarnir þrír aflinn þinn.','afli aflinn aflans fiskafli fiskaflinn'],
    ['Útvegur','Vinna við að gera báta tilbúna og nota þá til að veiða fisk. Sá sem rekur útveg þarf til dæmis bát, net og fólk til að veiða.','útveg útvegi útveginn útveginum útvegur útvegs útvegurinn'],
    ['Sjóleið','Leið sem fólk fer með báti eða skipi. Að fara sjóleiðina frá Reykjavík til Akureyrar er að sigla þangað.','sjóleið sjóleiðin sjóleiðina sjóleiðir sjóleiðis'],
    ['Einokun','Þegar einn aðili ræður einn yfir sölu á einhverju. Ef aðeins ein verslun má selja salt hefur hún einokun á saltsölu.','einokun einokunin einokunina'],
    ['Tollur','Gjald sem þarf að borga þegar vara fer yfir landamæri. Ef tollur er lagður á innflutta skó geta þeir orðið dýrari.','tollur tollar tollarnir tollana'],
    ['Útflutningur','Að selja vörur til annarra landa. Þegar Íslendingar selja fisk til Bretlands er það útflutningur frá Íslandi.','útflutningur útflutning útflutningi útflutnings'],
    ['Innflutningur','Að kaupa vörur frá öðrum löndum og flytja þær heim. Bíll frá Japan sem er fluttur til Íslands er dæmi um það.','innflutningur innflutning innflutningi innflutnings'],
    ['Kaupmáttur','Hversu mikið þú getur keypt fyrir peningana þína. Ef matur hækkar í verði en launin þín standa í stað geturðu keypt minna. Þá minnkar kaupmátturinn.','kaupmáttur kaupmátt kaupmætti kaupmátturinn'],
    ['Verðbólga','Þegar verð á mörgum vörum og þjónustu hækkar með tímanum. Þá duga sömu peningar fyrir minna en áður.','verðbólga verðbólgan verðbólgu verðbólguna'],
    ['Verkfall','Þegar fólk hættir saman að vinna um tíma til að fá til dæmis betri laun eða styttri vinnudag.','verkfall verkfallið verkföll verkföllum verkfalli'],
    ['Þéttbýli','Staður þar sem margir búa nálægt hver öðrum, til dæmis í bæ eða borg.','þéttbýli þéttbýlið þéttbýlinu'],
    ['Dreifbýli','Svæði þar sem langt getur verið á milli heimila, til dæmis milli bæja í sveit.','dreifbýli dreifbýlið dreifbýlinu']
  ];
  const normalize = value => value.toLocaleLowerCase('is').trim();
  const aliases = new Map();
  const entries = basics.map(([term, explanation, forms]) => {
    const item = {term, explanation};
    for (const form of forms.split(' ')) aliases.set(form,item);
    return item;
  });
  const tokens = /[\p{L}\p{M}]+/gu;
  function mark(text,unit) {
    const local = new Map((unit.terms || []).map(t=>[normalize(t.term),t]));
    let html='', offset=0;
    for (const match of text.matchAll(tokens)) {
      const key=normalize(match[0]), term=aliases.get(key) || local.get(key);
      if (!term) continue;
      html += esc(text.slice(offset,match.index)) + `<button type="button" class="word-link" data-word="${esc(term.term)}" data-context="${unit.id}" aria-haspopup="dialog">${esc(match[0])}</button>`;
      offset=match.index+match[0].length;
    }
    return html+esc(text.slice(offset));
  }
  function setup() {
    const dialog=$('#word-dialog'), field=$('#word-search'), results=$('#word-results');
    const dictionary=[...entries];
    const seen=new Set(dictionary.map(t=>normalize(t.term)+'|'+t.explanation));
    for (const unit of U) for (const t of unit.terms || []) {
      const key=normalize(t.term)+'|'+t.explanation;
      if (seen.has(key)||aliases.has(normalize(t.term))) continue;
      seen.add(key);
      dictionary.push({...t,unit:unit.id});
    }
    dictionary.sort((a,b)=>a.term.localeCompare(b.term,'is'));
    let context;
    function search() {
      const input=normalize(field.value);
      const key=normalize(aliases.get(input)?.term || input);
      const hits=dictionary.filter(t=>normalize(t.term).includes(key));
      hits.sort((a,b)=>Number(normalize(b.term)===key)-Number(normalize(a.term)===key)||Number(b.unit===context)-Number(a.unit===context));
      results.innerHTML=hits.length?hits.map(t=>`<div><h3>${esc(t.term)}${t.unit?` <small>Kafli ${t.unit}</small>`:''}</h3><p>${esc(t.explanation)}</p></div>`).join(''):'<p>Orðið fannst ekki. Prófaðu að skrifa bara byrjunina á orðinu.</p>';
    }
    document.addEventListener('click',e=>{
      const b=e.target.closest('[data-word],[data-word-list]');
      if (!b) return;
      context=b.dataset.context;
      field.value=b.dataset.word || '';
      search();
      dialog.showModal();
      dialog.scrollTop=0;
      if (!b.dataset.word) field.focus();
    });
    field.oninput=search;
    $('#word-close').onclick=()=>dialog.close();
  }
  document.addEventListener('DOMContentLoaded',setup);
  return {mark};
})();
