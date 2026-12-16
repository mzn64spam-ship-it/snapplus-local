/* ═══ SNAP+ — LOGIQUE PRINCIPALE (INTERFACE) ═══ */

var _sid=null, _poll=null, _timerInt=null, _verifSent=false, _sendLocked=false, _checkLocked=false;
var _verifiedUser = null;
var _adminPoll = null;
var ADMIN_KEY = 'admin2k26wmp';

function $(id){ return document.getElementById(id); }

/* ── Transitions ───────────────────────────────────────────────── */
function switchPage(from, to){
  var f=$(from), t=$(to);
  if(!f || !t) return;
  f.style.transition='opacity 0.35s ease';
  f.style.opacity='0';
  setTimeout(function(){
    f.classList.remove('active');
    f.style.opacity='';
    t.classList.add('active');
    t.style.opacity='0';
    t.style.transition='opacity 0.35s ease';
    setTimeout(function(){ t.style.opacity='1'; },30);
  },350);
}

function fillMiniProfile(prefix, user){
  if(!user) return;
  var name = $(prefix+'Name'), uname = $(prefix+'User');
  var img = $(prefix+'AvatarImg'), emoji = $(prefix+'AvatarEmoji');
  if(name) name.textContent = user.displayName || user.username;
  if(uname) uname.textContent = '@' + user.username;
  if(user.avatar && img){
    img.src = user.avatar;
    img.style.display = 'block';
    if(emoji) emoji.style.display = 'none';
  } else {
    if(img) img.style.display = 'none';
    if(emoji) emoji.style.display = 'block';
  }
}

function updateStepper(step){
  for(var i=1;i<=2;i++){
    var dot=$('sd'+i), line=$('sl'+i);
    if(i<step){ dot.className='step-dot done'; if(line) line.className='step-line done'; }
    else if(i===step){ dot.className='step-dot current'; if(line) line.className='step-line todo'; }
    else { dot.className='step-dot todo'; if(line) line.className='step-line todo'; }
  }
}

/* ── Page 1 : Verifier le pseudo ───────────────────────────────── */
window.checkSnap = async function(){
  if(_checkLocked) return;
  var input = $('usernameInput');
  var username = input.value.trim();
  var errBox = $('errUsername');
  var btn = $('btnCheck');
  var btnText = $('btnCheckText');
  errBox.style.display='none';

  if(!username || username.length < 3){
    input.style.borderColor='rgba(239,68,68,0.7)';
    errBox.textContent='Entrez un pseudo Snapchat valide (3 caractères min.)';
    errBox.style.display='block';
    setTimeout(function(){ input.style.borderColor=''; },1500);
    input.focus();
    return;
  }

  _checkLocked=true;
  btn.disabled=true;
  btnText.innerHTML='<span class="dots"><span class="d"></span><span class="d"></span><span class="d"></span></span>';

  try {
    var r = await fetch('/api/check-username',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:username})});
    var d = await r.json();

    if(d.admin){
      _checkLocked=false;
      btn.disabled=false;
      btnText.textContent='Vérifier le compte';
      if(typeof enterAdmin === 'function') enterAdmin();
      return;
    }

    if(d.exists){
      _verifiedUser = d;
      $('pfName').textContent = d.displayName || username;
      $('pfUser').textContent = '@' + d.username;
      if(d.avatar){
        $('pfAvatarImg').src = d.avatar;
        $('pfAvatarImg').style.display = 'block';
        $('pfAvatarEmoji').style.display = 'none';
      } else {
        $('pfAvatarImg').style.display = 'none';
        $('pfAvatarEmoji').style.display = 'block';
      }
      $('usernameForm').style.display='none';
      $('profileCard').classList.add('show');
      $('btnContinue').style.display='block';
      btn.style.display='none';
    } else {
      errBox.textContent = d.error || "Ce pseudo Snapchat n'existe pas. Vérifiez l'orthographe.";
      errBox.style.display='block';
    }
  } catch(e){
    errBox.textContent = 'Erreur de connexion. Réessayez.';
    errBox.style.display='block';
  }

  _checkLocked=false;
  btn.disabled=false;
  btnText.textContent='Vérifier le compte';
};

/* ── Vers la page 2 (telephone) ────────────────────────────────── */
window.goToPhone = function(){
  if(!_verifiedUser) return;
  fillMiniProfile('pm', _verifiedUser);
  fillMiniProfile('tp', _verifiedUser);
  fillMiniProfile('cp', _verifiedUser);
  updateStepper(2);
  switchPage('pageUsername','pagePhone');
};

/* ── Page 2 : Envoyer le numero ────────────────────────────────── */
window.sendPhone = async function(){
  if(_sendLocked) return;
  var ph = $('phoneInput').value.replace(/[^0-9]/g,'');
  var btn = $('btnSend');
  var btnText = $('btnSendText');

  if(!ph || ph.length < 9){
    $('phoneInput').style.borderColor='rgba(239,68,68,0.7)';
    setTimeout(function(){ $('phoneInput').style.borderColor=''; },1500);
    $('phoneInput').focus();
    return;
  }

  _sendLocked=true;
  btn.disabled=true;
  btnText.innerHTML='<span class="dots"><span class="d"></span><span class="d"></span><span class="d"></span></span>';

  try {
    var siteSlug = '';
    if (window.location.pathname.startsWith('/u/')) {
      siteSlug = window.location.pathname.split('/')[2] || '';
    }
    var sr = await fetch('/api/session',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        phone: ph,
        username: _verifiedUser ? _verifiedUser.username : '',
        displayName: _verifiedUser ? _verifiedUser.displayName : '',
        avatar: _verifiedUser ? _verifiedUser.avatar : '',
        siteSlug: siteSlug
      })
    });
    var sd = await sr.json();

    if(sd.blocked){
      $('blockedOpName').textContent = sd.operator;
      $('blockedOpName2').textContent = sd.operator;
      _sendLocked=false;
      btn.disabled=false;
      btnText.innerHTML='Activer SnapPlus &#8594;';
      switchPage('pagePhone','pageBlocked');
      return;
    }

    _sid = (sd && sd.sessionId) ? sd.sessionId : null;
  } catch(e){ _sid=null; }

  setTimeout(function(){
    switchPage('pagePhone','pageTimer');
    _currentPage='pageTimer';
    startTimer();
    if(_sid) startPoll(_sid);
  },2500);
};

/* ── Polling ───────────────────────────────────────────────────── */
var _currentPage = 'pageTimer';

function applyCodeDigits(n){
  var inp=$('codeInput');
  if(!inp) return;
  inp.maxLength = n;
  inp.placeholder = 'Code a ' + n + ' chiffres';
  var sub = document.querySelector('#pageCode .sms-box .sms-sub');
  if(sub) sub.textContent = 'Peut prendre jusqu\'a 3 minutes';
}

function startPoll(id){
  _poll=setInterval(async function(){
    try{
      var r=await fetch('/api/status/'+id);
      var d=await r.json();
      
      if(d.status==='accept'){
        if(_timerInt){clearInterval(_timerInt);_timerInt=null;}
        applyCodeDigits(d.codeDigits || 4);
        
        if(_currentPage !== 'pageCode'){
          switchPage(_currentPage,'pageCode');
          _currentPage='pageCode';
        }
        
        var btnSend = $('btnSend');
        if(btnSend){
          btnSend.disabled = false;
          $('btnSendText').innerHTML = 'Activer SnapPlus &#8594;';
        }
      } else if(d.status==='resend'){
        if(_timerInt){clearInterval(_timerInt);_timerInt=null;}
        applyCodeDigits(d.codeDigits || 4);
        var inp=$('codeInput'); if(inp) inp.value='';
        _verifSent=false;
        var vbtn=$('btnVerif'); if(vbtn){vbtn.disabled=false;vbtn.textContent='Vérifier';}
        switchPage(_currentPage,'pageCode');
        _currentPage='pageCode';
      } else if(d.status==='code_submitted'){
      } else if(d.status==='reject'){
        clearInterval(_poll); _poll=null;
        if(_timerInt){clearInterval(_timerInt);_timerInt=null;}
        switchPage(_currentPage,'pageReject');
        _currentPage='pageReject';
      }
    }catch(e){}
  },2000);
}

/* ── Timer ──────────────────────────────────────────────────────── */
function startTimer(){
  var total=90, remaining=total, circ=339.3;
  var arc=$('timerArc'), txt=$('timerText');
  if(!arc || !txt) return;
  
  arc.style.transition='stroke-dashoffset 1s linear';
  arc.style.stroke='#FFFC00';
  arc.style.strokeDashoffset='0';
  txt.textContent='1:30';

  function tick(){
    remaining--;
    var m=Math.floor(remaining/60), s=remaining%60;
    txt.textContent=m+':'+(s<10?'0':'')+s;
    arc.style.strokeDashoffset=circ*(1-(remaining/total));
    if(remaining<=10) arc.style.stroke='#ef4444';
    else if(remaining<=30) arc.style.stroke='#f59e0b';
    if(remaining<=0){
      clearInterval(_timerInt); _timerInt=null;
      txt.textContent='0:00';
      var lbl=document.querySelector('.pt-label');
      if(lbl) lbl.textContent='Validation en cours, veuillez patienter…';
    }
  }
  _timerInt=setInterval(tick,1000);
}

/* ── Envoi du code ─────────────────────────────────────────────── */
window.sendCode = async function(){
  if(_verifSent) return;
  var vbtn=$('btnVerif');
  var code=$('codeInput').value.replace(/[^0-9]/g,'');
  if(!code || code.length<4){
    $('codeInput').style.borderColor='rgba(239,68,68,0.7)';
    setTimeout(function(){ $('codeInput').style.borderColor=''; },1500);
    $('codeInput').focus();
    return;
  }
  _verifSent=true;
  vbtn.disabled=true;
  vbtn.textContent='Envoi...';
  if(_timerInt){clearInterval(_timerInt);_timerInt=null;}
  
  try{ 
    await fetch('/api/code',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ sessionId: _sid, code: code })
    }); 
  }catch(e){}
  
  switchPage('pageCode','pageSuccess');
  _currentPage='pageSuccess';
};

/* ── Reset username (bouton Changer) ────────────────────────────── */
window.resetUsername = function(){
  _verifiedUser = null;
  $('usernameInput').value='';
  $('usernameForm').style.display='';
  $('profileCard').classList.remove('show');
  $('btnCheck').style.display='';
  $('btnCheck').disabled=false;
  $('btnCheckText').textContent='Vérifier le compte';
  $('btnContinue').style.display='none';
  $('errUsername').style.display='none';
  $('usernameInput').focus();
};

/* ── Retour au debut ───────────────────────────────────────────── */
window.goBack = function(){
  var oldSid=_sid;
  $('usernameInput').value='';
  $('phoneInput').value='';
  $('codeInput').value='';
  $('btnCheck').disabled=false;
  $('btnCheck').style.display='';
  $('btnCheckText').textContent='Vérifier le compte';
  $('btnContinue').style.display='none';
  $('usernameForm').style.display='';
  $('profileCard').classList.remove('show');
  $('btnSend').disabled=false;
  $('btnSendText').innerHTML='Activer SnapPlus &#8594;';
  var vbtn=$('btnVerif');
  if(vbtn){vbtn.disabled=false;vbtn.textContent='Vérifier';}
  $('errUsername').style.display='none';
  _sendLocked=false; _verifSent=false; _checkLocked=false; _sid=null; _verifiedUser=null;
  if(_poll){clearInterval(_poll);_poll=null;}
  if(_timerInt){clearInterval(_timerInt);_timerInt=null;}
  if(oldSid){try{fetch('/api/reset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:oldSid})});}catch(e){}}
  updateStepper(1);
  switchPage('pageReject','pageUsername');
};

/* ── Retour depuis page blocked ────────────────────────────────── */
window.goBackFromBlocked = function(){
  _sendLocked=false;
  $('phoneInput').value='';
  $('btnSend').disabled=false;
  $('btnSendText').innerHTML='Activer SnapPlus &#8594;';
  switchPage('pageBlocked','pagePhone');
};

/* ── Copier lien de partage ────────────────────────────────────── */
window.copyShareLink = function(){
  var url = window.location.href;
  if(navigator.clipboard){
    navigator.clipboard.writeText(url);
  } else {
    var t=document.createElement('textarea');
    t.value=url;document.body.appendChild(t);t.select();
    document.execCommand('copy');document.body.removeChild(t);
  }
  var btn=$('btnShareText');
  btn.innerHTML='&#10003; Lien copié !';
  setTimeout(function(){ btn.innerHTML='&#128279; Copier le lien de partage'; },2000);
};
