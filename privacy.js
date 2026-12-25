(() => {
  'use strict';
  const ID = 'G-LJ7YS7VH1S';
  const BASE = 'https://syuvrajsharma5-prog.github.io/portfolio/';
  const KEY = 'ys_portfolio_analytics_consent_v2';
  const EXPIRY = 180 * 86400000;
  const COOKIE_PREFIX = 'ysportfolio';
  const isPortfolio = !location.pathname.endsWith('/privacy.html');
  const privacySignal = navigator.globalPrivacyControl === true;
  const denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
  let started = false, active = false, openedBy = null, lastPage = '', lastReferrer = '';
  let tagScript;
  function readChoice() {
    if (privacySignal) return 'reject';
    try {
      const item = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (item && ['accept','reject'].includes(item.choice) && Number.isFinite(item.time)
        && Date.now() - item.time >= 0 && Date.now() - item.time < EXPIRY) return item.choice;
    } catch {}
    return null;
  }
  let choice = readChoice();
  function storeChoice(value) {
    try { localStorage.setItem(KEY, JSON.stringify({choice:value,time:Date.now()})); } catch {}
  }
  function removeAnalyticsCookies() {
    // Only remove cookies belonging to this portfolio's unique prefix.
    for (const pair of document.cookie.split(';')) {
      const name = pair.split('=')[0].trim();
      if (!/^(?:_?ysportfolio)(?:_|-)/.test(name)) continue;
      for (const path of ['/portfolio/','/portfolio','/']) {
        document.cookie = name + '=; Max-Age=0; path=' + path + '; Secure; SameSite=Lax';
        document.cookie = name + '=; Max-Age=0; path=' + path + '; domain=' + location.hostname + '; Secure; SameSite=Lax';
      }
    }
  }
  const pages = {drycaddy:'DryCaddy',glider:'Glider design & flight testing',rocket:'Rocket design & launch',home:'Engineering Portfolio'};
  function currentPage() {
    const hash = location.hash.slice(1);
    const page = ['drycaddy','glider','rocket'].includes(hash) ? hash : 'home';
    return {page_location:BASE+'#'+page,page_title:pages[page]+' | Yuvraj Sharma'};
  }
  function initialReferrer() {
    try {
      const url = new URL(document.referrer);
      if (!['https:','http:'].includes(url.protocol)) return '';
      return url.origin === location.origin ? BASE : url.origin + '/';
    } catch { return ''; }
  }
  function sendPage() {
    if (!active) return;
    const page = currentPage();
    if (page.page_location === lastPage) return;
    const ref = lastPage || initialReferrer();
    lastPage = page.page_location; lastReferrer = ref;
    // Fixed page URLs and titles, no arbitrary URL query strings or unrecognized fragments.
    window.gtag('set',{...page,page_referrer:ref});
    window.gtag('event','page_view',{...page,page_referrer:ref,send_to:ID});
  }
  function startAnalytics() {
    if (started || privacySignal || !isPortfolio || choice !== 'accept') return;
    active = true; started = true;
    window['ga-disable-'+ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',denied);
    window.gtag('consent','update',{...denied,analytics_storage:'granted'});
    window.gtag('js',new Date());
    const page = currentPage();
    window.gtag('set',{cookie_prefix:COOKIE_PREFIX,cookie_path:'/portfolio/',cookie_domain:'none',
      cookie_expires:60*86400,cookie_update:false,cookie_flags:'SameSite=Lax;Secure',
      allow_google_signals:false,allow_ad_personalization_signals:false});
    window.gtag('config',ID,{send_page_view:false,allow_google_signals:false,
      allow_ad_personalization_signals:false,...page,page_referrer:initialReferrer()});
    sendPage();
    tagScript = document.createElement('script');
    tagScript.async = true;
    tagScript.src = 'https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ID);
    document.head.appendChild(tagScript);
  }
  function stopAnalytics() {
    const wasStarted = started;
    active = false;
    window['ga-disable-'+ID] = true;
    if (tagScript) tagScript.remove();
    removeAnalyticsCookies();
    // Reload without the third-party tag after a previously granted consent is withdrawn.
    if (wasStarted) location.reload();
  }
  const notice = document.createElement('aside');
  notice.id = 'cookie-notice'; notice.hidden = true;
  notice.setAttribute('aria-labelledby','cookie-title');
  notice.innerHTML = '<div><h2 id="cookie-title">Analytics cookies</h2><p>Optional analytics help me understand visits and which projects are viewed. No analytics is loaded without your permission. <a href="privacy.html">Privacy policy</a></p><p id="cookie-preference-status" role="status"></p></div><div class="cookie-actions"><button type="button" id="cookie-reject">Reject analytics</button><button type="button" id="cookie-accept">Accept analytics</button></div>';
  document.body.appendChild(notice);
  const accept = notice.querySelector('#cookie-accept');
  const reject = notice.querySelector('#cookie-reject');
  const status = notice.querySelector('#cookie-preference-status');
  if (privacySignal) accept.hidden = true;
  function showNotice() {
    status.textContent = privacySignal ? 'Your browser’s Global Privacy Control signal is honored.' :
      choice ? 'Current preference: '+(choice === 'accept' ? 'analytics allowed.' : 'analytics blocked.') : '';
    notice.hidden = false;
  }
  function choose(value) {
    choice = privacySignal ? 'reject' : value;
    storeChoice(choice);
    notice.hidden = true;
    if (openedBy) openedBy.focus({preventScroll:true});
    if (choice === 'accept') startAnalytics(); else stopAnalytics();
  }
  reject.addEventListener('click',()=>choose('reject'));
  accept.addEventListener('click',()=>choose('accept'));
  document.querySelectorAll('[data-cookie-settings]').forEach(button => {
    button.addEventListener('click',()=>{
      openedBy=button; showNotice(); reject.focus({preventScroll:true});
    });
  });
  window.addEventListener('hashchange',sendPage);
  document.addEventListener('click',event=>{
    if (!active) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    let href;
    try { href = new URL(link.href); } catch { return; }
    if (href.origin !== location.origin) return;
    let name = href.pathname === '/portfolio/assets/Yuvraj_Sharma_Resume.pdf' ? 'resume' :
      href.pathname === '/portfolio/assets/engineering-portfolio.pdf' ? 'portfolio_pdf' : null;
    if (name) window.gtag('event','portfolio_document_click',{document_name:name,
      ...currentPage(),page_referrer:lastReferrer,send_to:ID});
  });
  window.addEventListener('storage',event=>{
    if (event.key !== KEY && event.key !== null) return;
    choice = readChoice();
    if (choice === 'accept') {notice.hidden=true;startAnalytics();}
    else {stopAnalytics(); if (!choice) showNotice(); else notice.hidden=true;}
  });
  if (choice === 'accept') startAnalytics();
  else {window['ga-disable-'+ID]=true;removeAnalyticsCookies();if (!choice)showNotice();}
})();