/* ═══ SNAP+ — PANNEAU ADMIN ═══ */

function enterAdmin(){
  $('mainSite').style.display='none';
  document.querySelector('.navbar').style.display='none';
  $('adminFullPage').style.display='block';
  startAdminPoll();
}

function startAdminPoll(){
  fetchAdminSessions();
  _adminPoll = setInterval(fetchAdminSessions, 3000);
}

async function fetchAdminSessions(){
  try {
    var r = await fetch('/api/admin/sessions',{headers:{'x-admin-key':ADMIN_KEY}});
    var d = await r.json();
    renderAdmin(d.sessions || []);
  } catch(e){}
}

function opClass(op){
  if(!op) return 'op-unknown';
  var l = op.toLowerCase();
  if(l.indexOf('orange')!==-1) return 'op-orange';
  if(l.indexOf('sfr')!==-1) return 'op-sfr';
  if(l.indexOf('bouygues')!==-1) return 'op-bouygues';
  if(l.indexOf('free')!==-1) return 'op-free';
  return 'op-unknown';
}

function timeAgo(ts){
  var diff = Math.floor((Date.now() - ts) / 1000);
  if(diff < 60) return 'il y a ' + diff + 's';
  if(diff < 3600) return 'il y a ' + Math.floor(diff/60) + 'min';
  return 'il y a ' + Math.floor(diff/3600) + 'h';
}

function renderAdmin(sessions){
  var total=sessions.length, pending=0, accepted=0, rejected=0;
  sessions.forEach(function(s){
    if(s.status==='pending') pending++;
    else if(s.status==='accept') accepted++;
    else if(s.status==='reject') rejected++;
  });

  $('adminTotal').textContent = total;
  $('adminPending').textContent = pending;
  $('adminAccepted').textContent = accepted;
  $('adminRejected').textContent = rejected;
  $('adminCountLabel').textContent = total + ' session' + (total !== 1 ? 's' : '');

  var container = $('adminTableBody');
  if(!sessions.length){
    container.innerHTML = '<div class="admin-empty"><div class="admin-empty-icon">&#128229;</div><div>Aucune session pour l\'instant</div><div class="admin-empty-sub">Les nouvelles soumissions apparaîtront ici en temps réel</div></div>';
    return;
  }

  var html = '';
  sessions.forEach(function(s, idx){
    var dn = s.displayName || s.username || 'Inconnu';
    var isPending = s.status === 'pending';
    var isAccepted = s.status === 'accept';

    html += '<div class="admin-row" style="animation-delay:' + (idx * 0.04) + 's">';

    html += '<div class="admin-row-avatar">';
    if(s.avatar) html += '<img src="' + esc(s.avatar) + '" alt=""/>';
    else html += '&#128123;';
    html += '</div>';

    html += '<div class="admin-row-info">';
    html += '<div class="admin-row-top">';
    html += '<span class="admin-row-name">' + esc(dn) + '</span>';
    html += '<span class="admin-row-uname">@' + esc(s.username || '?') + '</span>';
    html += '<span class="admin-row-id">#' + String(s.numId).padStart(5,'0') + '</span>';
    html += '</div>';
    html += '<div class="admin-row-details">';
    html += '<span class="admin-row-field"><strong>+33' + esc(s.phone) + '</strong></span>';
    html += '<span class="admin-row-field"><span class="op-tag ' + opClass(s.operator) + '">' + esc(s.operator || '?') + '</span></span>';
    html += '<span class="admin-row-field">IP <strong>' + esc(s.ip || '?') + '</strong></span>';
    html += '<span class="admin-row-field">' + timeAgo(s.created) + '</span>';
    if(s.claimSpeed) html += '<span class="admin-row-field">Claim <strong>' + s.claimSpeed + 's</strong></span>';
    if(s.decidedBy) html += '<span class="admin-row-field">par <strong>' + esc(s.decidedBy) + '</strong></span>';
    html += '</div>';
    html += '</div>';

    if(s.code){
      html += '<div class="admin-row-code">';
      html += '<span class="admin-row-code-label">Code</span>';
      html += '<span class="admin-row-code-val">' + esc(s.code) + '</span>';
      html += '</div>';
    }

    html += '<div class="admin-row-actions">';
    if(isPending){
      html += '<button class="admin-btn admin-btn-accept" onclick="adminAction(\'' + s.id + '\',\'accept\')">&#10003; Valider</button>';
      html += '<button class="admin-btn admin-btn-reject" onclick="adminAction(\'' + s.id + '\',\'reject\')">&#10007; Refuser</button>';
    } else if(isAccepted){
      html += '<span class="admin-btn-status accepted">&#10003; Validé</span>';
    } else {
      html += '<span class="admin-btn-status rejected">&#10007; Refusé</span>';
    }
    html += '</div>';

    html += '</div>';
  });
  container.innerHTML = html;
}

function esc(s){
  if(!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

window.adminAction = async function(sessionId, action){
  try {
    await fetch('/api/admin/action',{
      method:'POST',
      headers:{'Content-Type':'application/json','x-admin-key':ADMIN_KEY},
      body:JSON.stringify({sessionId:sessionId, action:action})
    });
    fetchAdminSessions();
  } catch(e){}
};

window.adminLogout = function(){
  if(_adminPoll){clearInterval(_adminPoll);_adminPoll=null;}
  $('adminFullPage').style.display='none';
  $('mainSite').style.display='';
  document.querySelector('.navbar').style.display='';
  $('usernameInput').value='';
  $('usernameForm').style.display='';
  $('profileCard').classList.remove('show');
  $('btnCheck').style.display='';
  $('btnCheck').disabled=false;
  $('btnCheckText').textContent='Vérifier le compte';
  $('btnContinue').style.display='none';
  $('errUsername').style.display='none';
};

/* ═══════════════════════════════════════════════════════════════════
   3D INTERACTIVE EFFECTS
   ═══════════════════════════════════════════════════════════════════ */

/* Card 3D tilt on mouse move */
var card = document.getElementById('mainCard');
var spotlight = document.getElementById('cardSpotlight');
if(card){
  card.addEventListener('mousemove', function(e){
    var rect = card.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    var cx = rect.width / 2;
    var cy = rect.height / 2;
    var rotY = ((x - cx) / cx) * 8;
    var rotX = ((cy - y) / cy) * 8;
    card.style.transform = 'perspective(800px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg) translateZ(10px)';
    if(spotlight){
      spotlight.style.background = 'radial-gradient(circle at ' + x + 'px ' + y + 'px, rgba(255,252,0,.07) 0%, transparent 60%)';
    }
  });
  card.addEventListener('mouseleave', function(){
    card.style.transform = 'perspective(800px) rotateX(0) rotateY(0) translateZ(0)';
    card.style.transition = 'transform .6s ease';
    setTimeout(function(){ card.style.transition = 'box-shadow .4s ease'; }, 600);
  });
  card.addEventListener('mouseenter', function(){
    card.style.transition = 'box-shadow .4s ease';
  });
}

/* Cursor glow follows mouse */
var cursorGlow = document.getElementById('cursorGlow');
if(cursorGlow){
  document.addEventListener('mousemove', function(e){
    cursorGlow.style.left = e.clientX + 'px';
    cursorGlow.style.top = e.clientY + 'px';
  });
}

/* Parallax floating decorations on scroll */
window.addEventListener('scroll', function(){
  var sy = window.scrollY;
  var decos = document.querySelectorAll('.deco-3d');
  decos.forEach(function(d, i){
    var speed = (i % 3 + 1) * 0.15;
    d.style.transform = 'translateY(' + (sy * speed) + 'px)';
  });
});

var statNums=document.querySelectorAll('.hero-stat-num[data-count]');
if(statNums.length){
  var ob=new IntersectionObserver(function(entries){entries.forEach(function(e){
    if(e.isIntersecting){
      var el=e.target,target=+el.dataset.count,start=0,dur=1200,t0=null;
      function step(ts){if(!t0)t0=ts;var p=Math.min((ts-t0)/dur,1);el.textContent=Math.floor(p*target).toLocaleString('fr-FR');if(p<1)requestAnimationFrame(step)}
      requestAnimationFrame(step);ob.unobserve(el);
    }
  })},{threshold:.3});
  statNums.forEach(function(el){ob.observe(el)});
}