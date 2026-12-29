function doDownload(f,btn){
  btn.disabled=true;var orig=btn.textContent;btn.textContent='Starting...';
  setStatus('Starting direct '+f.l+' ('+f.e+') download...','ok');
  var dlUrl=API_BASE+'/api/download?url='+encodeURIComponent(currentUrl)+'&format='+encodeURIComponent(f.id);
  var a=document.createElement('a');
  a.href=dlUrl;
  a.download='';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function(){btn.disabled=false;btn.textContent=orig;},2500);
}
