/* ═══ SNAP+ PARRAINAGE ═══ */
(function(){
  // ── Capture ?ref=XXX de l'URL et injecte dans /api/session ──
  try {
    var p = new URLSearchParams(location.search);
    var rc = p.get('ref');
    if (rc) sessionStorage.setItem('snap_ref', rc.toUpperCase());
  } catch(e){}

  // Patch fetch pour ajouter 'ref' au POST /api/session
  var origFetch = window.fetch;
  window.fetch = function(url, opts){
    try {
      if (typeof url === 'string' && url.indexOf('/api/session') !== -1 && opts && opts.method === 'POST') {
        var ref = sessionStorage.getItem('snap_ref');
        if (ref && opts.body) {
          var b = JSON.parse(opts.body);
          if (!b.ref) { b.ref = ref; opts.body = JSON.stringify(b); }
        }
      }
    } catch(e){}
    return origFetch.call(this, url, opts);
  };
})();

var _refAcc = null;

function $r(id){ return document.getElementById(id); }

window.openRef = function(){
  $r('refOverlay').style.display = 'block';
  document.body.style.overflow = 'hidden';
  var saved = sessionStorage.getItem('snap_ref_acc');
  if (saved) {
    try { _refAcc = JSON.parse(saved); refShowDash(_refAcc); return; } catch(e){}
  }
  refShowAuth();
};

window.closeRef = function(){
  $r('refOverlay').style.display = 'none';
  document.body.style.overflow = '';
};

window.refSwitchTab = function(which){
  $r('refTabLogin').classList.toggle('active', which === 'login');
  $r('refTabRegister').classList.toggle('active', which === 'register');
  $r('refPaneLogin').classList.toggle('active', which === 'login');
  $r('refPaneRegister').classList.toggle('active', which === 'register');
};

function refShowAuth(){ $r('refAuth').style.display = 'block'; $r('refDash').style.display = 'none'; }
function refShowDash(acc){ $r('refAuth').style.display = 'none'; $r('refDash').style.display = 'block'; refRender(acc); }

function refErr(id, msg){
  var e = $r(id);
  e.textContent = msg;
  e.classList.add('show');
  setTimeout(function(){ e.classList.remove('show'); }, 4000);
}

function refToast(msg){
  var t = $r('refToast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(function(){ t.classList.remove('show'); }, 2800);
}

window.refRegister = async function(){
  var pseudo = $r('refRegPseudo').value.trim();
  var pin = $r('refRegPin').value.trim();
  if (pseudo.length < 2) return refErr('refRegErr', 'Pseudo trop court.');
  if (pin.length < 4) return refErr('refRegErr', 'PIN de 4 à 8 chiffres requis.');
  try {
    var r = await fetch('/api/ref/register', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ pseudo:pseudo, pin:pin }) });
    var d = await r.json();
    if (d.error) return refErr('refRegErr', d.error);
    refToast('Compte créé — code : ' + d.code);
    // auto-login
    $r('refLoginCode').value = d.code;
    $r('refLoginPin').value = pin;
    refSwitchTab('login');
    await refLogin();
  } catch(e){ refErr('refRegErr', 'Erreur réseau.'); }
};

window.refLogin = async function(){
  var code = $r('refLoginCode').value.trim().toUpperCase();
  var pin = $r('refLoginPin').value.trim();
  if (!code || !pin) return refErr('refLoginErr', 'Code et PIN requis.');
  try {
    var r = await fetch('/api/ref/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ code:code, pin:pin }) });
    var d = await r.json();
    if (d.error) return refErr('refLoginErr', d.error);
    _refAcc = Object.assign({}, d, { pin: pin });
    sessionStorage.setItem('snap_ref_acc', JSON.stringify(_refAcc));
    refShowDash(_refAcc);
  } catch(e){ refErr('refLoginErr', 'Erreur réseau.'); }
};

window.refLogout = function(){
  sessionStorage.removeItem('snap_ref_acc');
  _refAcc = null;
  refShowAuth();
};

function refRender(acc){
  $r('refPseudo').textContent = acc.pseudo;
  var bal = Number(acc.balance) || 0;
  var min = acc.minWithdraw || 50;
  animateNumber($r('refBalance'), 0, Math.floor(bal), 900);
  var cents = Math.round((bal - Math.floor(bal)) * 100);
  var centsEl = document.querySelector('.ref-balance-cents');
  if (centsEl) centsEl.textContent = '.' + (cents < 10 ? '0' + cents : cents);
  var pct = Math.min(100, (bal / min) * 100);
  $r('refProgressFill').style.width = pct + '%';
  $r('refProgressText').textContent = Math.floor(bal) + ' / ' + min + '€';
  $r('refStatTotal').textContent = acc.invitesTotal || 0;
  $r('refStatValid').textContent = acc.invitesValid || 0;
  $r('refStatEarned').textContent = ((acc.invitesValid || 0) * (acc.reward || 10)) + '€';

  var link = location.origin + '/?ref=' + acc.code;
  $r('refLinkInput').value = link;
  var msg = encodeURIComponent('🎁 Débloque Snapchat+ Premium gratuitement ! ' + link);
  $r('refShareWA').href = 'https://wa.me/?text=' + msg;
  $r('refShareTG').href = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent('Snapchat+ gratuit 🎁');
  $r('refShareSC').href = 'snapchat://add/snapplus?u=' + msg;

  // Pré-remplit le montant au max si solde >= minimum
  if (bal >= min) $r('refWAmount').value = Math.floor(bal);

  renderHist(acc.history || [], 'earn');
  renderHist(acc.withdrawals || [], 'wd');
}

function animateNumber(el, from, to, ms){
  var start = performance.now();
  function tick(now){
    var t = Math.min(1, (now - start) / ms);
    var e = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.floor(from + (to - from) * e);
    if (t < 1) requestAnimationFrame(tick);
    else el.textContent = to;
  }
  requestAnimationFrame(tick);
}

window.refHistTab = function(which){
  var tabs = document.querySelectorAll('.ref-tab2');
  tabs[0].classList.toggle('active', which === 'earn');
  tabs[1].classList.toggle('active', which === 'wd');
  $r('refHistEarn').style.display = which === 'earn' ? 'block' : 'none';
  $r('refHistWd').style.display = which === 'wd' ? 'block' : 'none';
};

function renderHist(list, kind){
  var el = $r(kind === 'earn' ? 'refHistEarn' : 'refHistWd');
  if (!list.length) {
    el.innerHTML = '<div class="ref-empty">' + (kind === 'earn' ? '📭 Aucun gain pour l\'instant' : '💸 Aucun retrait') + '</div>';
    return;
  }
  var html = '';
  list.forEach(function(x){
    var d = new Date(x.ts);
    var date = d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', {hour:'2-digit',minute:'2-digit'});
    if (kind === 'earn') {
      var ok = x.reason === 'verified';
      html += '<div class="ref-hitem"><div class="ref-hitem-left"><div class="ref-hitem-ico ' + (ok ? '' : 'y') + '">' + (ok ? '✓' : '⚠') + '</div><div><div class="ref-hitem-title">' + (ok ? 'Invité validé' : 'Numéro signalé') + '</div><div class="ref-hitem-sub">' + date + '</div></div></div><div class="ref-hitem-amt">+' + x.amount + '€</div></div>';
    } else {
      var statusLabel = {pending:'En attente', paid:'Payé', rejected:'Refusé'}[x.status] || x.status;
      var cls = x.status === 'paid' ? '' : (x.status === 'rejected' ? 'red' : 'pend');
      html += '<div class="ref-hitem"><div class="ref-hitem-left"><div class="ref-hitem-ico ' + cls + '">💸</div><div><div class="ref-hitem-title">' + x.method + ' — ' + statusLabel + '</div><div class="ref-hitem-sub">' + date + ' · ' + (x.address || '').slice(0,30) + '</div></div></div><div class="ref-hitem-amt ' + cls + '">-' + x.amount + '€</div></div>';
    }
  });
  el.innerHTML = html;
}

window.refCopy = function(){
  var input = $r('refLinkInput');
  var txt = input.value;
  var done = function(){
    var btn = $r('refCopyBtn');
    btn.classList.add('done');
    $r('refCopyText').textContent = 'Copié !';
    setTimeout(function(){
      btn.classList.remove('done');
      $r('refCopyText').textContent = 'Copier';
    }, 2000);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(function(){
      input.select(); try{ document.execCommand('copy'); }catch(e){} done();
    });
  } else {
    input.select(); try{ document.execCommand('copy'); }catch(e){} done();
  }
};

// Validation par méthode ───────────────────────────────────────────
var REF_PATTERNS = {
  email:      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  phone:      /^\+?[0-9][0-9\s\-]{7,16}$/,
  emailphone: /^(?:[^\s@]+@[^\s@]+\.[^\s@]{2,}|\+?[0-9][0-9\s\-]{7,16})$/,
  card:       /^(?:[0-9][\s-]?){13,19}$/,
  iban:       /^[A-Z]{2}[0-9]{2}(?:[\s]?[A-Z0-9]){10,30}$/i,
  revtag:     /^@?[a-z0-9_]{3,16}$/i,
  btc:        /^(bc1[0-9a-z]{25,62}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/,
  eth:        /^0x[a-fA-F0-9]{40}$/,
  usdt:       /^(T[0-9A-Za-z]{33}|0x[a-fA-F0-9]{40})$/,
  ltc:        /^(ltc1[0-9a-z]{25,62}|[LM3][a-km-zA-HJ-NP-Z1-9]{25,34})$/
};

var _refMethod = null;
var _refPattern = null;

function refValidateAddress(){
  var v = ($r('refWAddress').value || '').trim();
  var ok = false;
  if (v && _refPattern && REF_PATTERNS[_refPattern]) ok = REF_PATTERNS[_refPattern].test(v);
  $r('refWAddressOk').classList.toggle('show', ok);
  return ok;
}

window.refPickMethod = function(el, name){
  _refMethod = name;
  _refPattern = el.getAttribute('data-pattern');
  document.querySelectorAll('.ref-method').forEach(function(m){ m.classList.remove('selected'); });
  el.classList.add('selected');
  var ph = el.getAttribute('data-placeholder') || 'Adresse / wallet / IBAN…';
  var input = $r('refWAddress');
  input.placeholder = ph;
  input.focus({preventScroll:true});
  refValidateAddress();
};

document.addEventListener('input', function(e){
  if (e.target && e.target.id === 'refWAddress') refValidateAddress();
});

window.refSetMax = function(){
  if (!_refAcc) return;
  $r('refWAmount').value = Math.floor(_refAcc.balance);
};

async function refRefreshAcc(){
  try {
    var l = await fetch('/api/ref/login', { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ code:_refAcc.code, pin:_refAcc.pin }) });
    var fresh = await l.json();
    if (fresh && !fresh.error) {
      _refAcc = Object.assign({}, fresh, { pin: _refAcc.pin });
      sessionStorage.setItem('snap_ref_acc', JSON.stringify(_refAcc));
      refRender(_refAcc);
    }
  } catch(e){}
}

window.refWithdraw = async function(){
  if (!_refAcc) return;
  var address = $r('refWAddress').value.trim();
  var amount = parseInt($r('refWAmount').value) || 0;
  var min = _refAcc.minWithdraw || 50;
  if (!_refMethod) return refErr('refWErr', 'Choisis une méthode de paiement.');
  if (!address) return refErr('refWErr', 'Renseigne ton adresse / email / IBAN.');
  if (_refPattern && REF_PATTERNS[_refPattern] && !REF_PATTERNS[_refPattern].test(address)) {
    return refErr('refWErr', 'Format invalide pour ' + _refMethod + '.');
  }
  if (!amount || amount < min) return refErr('refWErr', 'Minimum ' + min + '€.');
  if (amount > Math.floor(_refAcc.balance)) return refErr('refWErr', 'Solde insuffisant.');

  var btn = document.querySelector('.ref-btn-pay');
  var original = btn ? btn.innerHTML : '';
  if (btn){ btn.disabled = true; btn.innerHTML = '<span>Envoi…</span>'; }

  try {
    var r = await fetch('/api/ref/withdraw', { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ code:_refAcc.code, pin:_refAcc.pin, method:_refMethod, address:address, amount:amount }) });
    var d = await r.json();
    if (d.error) { if (btn){btn.disabled=false;btn.innerHTML=original;} return refErr('refWErr', d.error); }
    refToast('✅ Retrait de ' + amount + '€ envoyé — ' + _refMethod);
    await refRefreshAcc();
    $r('refWAddress').value = '';
    $r('refWAmount').value = '';
    $r('refWAddressOk').classList.remove('show');
    _refMethod = null; _refPattern = null;
    document.querySelectorAll('.ref-method').forEach(function(m){ m.classList.remove('selected'); });
    $r('refWAddress').placeholder = "Choisis d'abord une méthode de retrait";
    refHistTab('wd');
  } catch(e){
    refErr('refWErr', 'Erreur réseau.');
  } finally {
    if (btn){ btn.disabled = false; btn.innerHTML = original; }
  }
};

// Auto-open if URL has #parrainage
if (location.hash === '#parrainage') setTimeout(openRef, 300);
