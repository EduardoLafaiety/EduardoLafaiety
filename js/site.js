(() => {
  'use strict';
  const audio=document.getElementById('audio');
  audio.addEventListener('click',()=>{
    const playing=Radio8.toggle();
    audio.setAttribute('aria-pressed',String(playing));
    audio.title=playing?'Desativar música':'Ativar música';
    audio.setAttribute('aria-label',audio.title);
    audio.querySelector('use').setAttribute('href',playing?'#sound':'#mute');
  });
  const copy=document.getElementById('copy-email'),note=document.getElementById('copy-state');
  let timeout;
  copy.addEventListener('click',async()=>{
    const address=document.querySelector('.address a');
    try{
      await navigator.clipboard.writeText(address.textContent);
      note.textContent='E-mail copiado!';
    }catch{
      const selection=window.getSelection(), range=document.createRange();
      range.selectNodeContents(address);selection.removeAllRanges();selection.addRange(range);
      note.textContent='E-mail selecionado para copiar.';
    }
    clearTimeout(timeout);timeout=setTimeout(()=>{note.textContent=''},3000);
  });
})();
