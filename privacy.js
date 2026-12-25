(() => {
  'use strict';
  const ID = 'G-LJ7YS7VH1S';
  const BASE = 'https://syuvrajsharma5-prog.github.io/portfolio/';
  const KEY = 'ys_portfolio_analytics_consent_v4';
  const LEGACY_KEYS = ['ys_portfolio_analytics_consent_v3', 'ys_portfolio_analytics_consent_v2'];
  const NOTICE_VERSION = '2026-12-25-v4';
  const EXPIRY = 180 * 86400000;
  const COOKIE_PREFIX = 'ysportfolio';
  const isPortfolio = !location.pathname.endsWith('/privacy.html');
  const privacySignal = navigator.globalPrivacyControl === true;
  const denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
  let started = false, active = false, openedBy = null, lastPage = '', lastReferrer = '';
  let tagScript, expiryTimer;
  let scrollMilestones = new Set(), scrollScheduled = false, videoProgress = new WeakMap();
  function validRecord(key) {
    try {
      const item = JSON.parse(localStorage.getItem(key) || 'null');
      if (item && ['accept','reject'].includes(item.choice) && Number.isFinite(item.time)
        && Date.now() - item.time >= 0 && Date.now() - item.time < EXPIRY) return item;
    } catch {}
    return null;
  }
  function readRecord() {
    if (privacySignal) return {choice:'reject'};
    const saved = validRecord(KEY);
    if (saved && (saved.choice === 'reject' || saved.version === NOTICE_VERSION)) return saved;
    // Never carry forward an earlier opt-in to the updated consent-recording practice.
    for (const key of LEGACY_KEYS) {
      const prior = validRecord(key);
      if (prior?.choice === 'reject') return prior;
    }
    return null;
  }
  let record = readRecord();
  let choice = record?.choice || null;
  try {
    for (const key of LEGACY_KEYS) {
      if (validRecord(key)?.choice === 'accept') localStorage.removeItem(key);
    }
  } catch {}
  function storeChoice(value) {
    record = {choice:value,time:Date.now(),version:NOTICE_VERSION};
    try { localStorage.setItem(KEY, JSON.stringify(record)); } catch {}
  }
  function consentIsCurrent() {
    return !!record && record.choice === 'accept' && record.version === NOTICE_VERSION
      && Number.isFinite(record.time) && Date.now() - record.time >= 0 && Date.now() - record.time < EXPIRY
      && !privacySignal;
  }
  // Receipt uses the existing Analytics pseudonymous identifier, not a new visitor ID.
  // A receipt is emitted when Analytics initializes or an explicit opt-in is renewed.
  function sendConsentReceipt() {
    if (!active || !consentIsCurrent()) return;
    window.gtag('event','portfolio_consent_receipt',{
      consent_notice_version:NOTICE_VERSION,
      consent_granted_at:new Date(record.time).toISOString(),
      consent_scope:'analytics_only',
      consent_method:'affirmative_button',
      page_location:BASE,page_title:'Engineering Portfolio | Yuvraj Sharma',
      page_referrer:'',send_to:ID
    });
  }
  function scheduleConsentExpiry() {
    clearTimeout(expiryTimer);
    if (!consentIsCurrent()) return;
    // setTimeout has a roughly 25-day maximum; reschedule for longer periods.
    const remaining = record.time + EXPIRY - Date.now();
    expiryTimer = setTimeout(() => {
      if (consentIsCurrent()) { scheduleConsentExpiry(); return; }
      record = null; choice = null;
      stopAnalytics();
      if (!started) showNotice();
    }, Math.min(remaining + 20, 2147483647));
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
    if (!active || !consentIsCurrent()) return;
    const page = currentPage();
    if (page.page_location === lastPage) return;
    const ref = lastPage || initialReferrer();
    lastPage = page.page_location; lastReferrer = ref;
    scrollMilestones = new Set(); videoProgress = new WeakMap();
    // Fixed page URLs and titles, no arbitrary URL query strings or unrecognized fragments.
    window.gtag('set',{...page,page_referrer:ref});
    window.gtag('event','page_view',{...page,page_referrer:ref,send_to:ID});
  }
  function startAnalytics() {
    if (started || !isPortfolio || !consentIsCurrent()) return;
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
    sendConsentReceipt();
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
  notice.innerHTML = '<div><h2 id="cookie-title" tabindex="-1">Optional analytics</h2><p>Optional Google Analytics cookies help me understand website traffic, project engagement and visitor trends. No advertising. See our <a href="privacy.html">Privacy Policy</a> for details about the information collected.</p><p id="cookie-preference-status" role="status"></p></div><div class="cookie-actions"><button type="button" id="cookie-accept">Allow analytics</button><button type="button" id="cookie-reject">Decline analytics</button></div>';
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
    scheduleConsentExpiry();
    notice.hidden = true;
    if (openedBy) openedBy.focus({preventScroll:true});
    if (choice === 'accept') {
      if (started) sendConsentReceipt(); else startAnalytics();
    } else stopAnalytics();
  }
  reject.addEventListener('click',()=>choose('reject'));
  accept.addEventListener('click',()=>choose('accept'));
  document.querySelectorAll('[data-cookie-settings]').forEach(button => {
    button.addEventListener('click',()=>{
      openedBy=button; showNotice(); notice.querySelector("#cookie-title").focus({preventScroll:true});
    });
  });
  window.addEventListener('hashchange',sendPage);
  function sendEvent(name, params={}) {
    if (!active || !consentIsCurrent()) return;
    window.gtag('event',name,{...params,...currentPage(),page_referrer:lastReferrer,send_to:ID});
  }
  // Native enhanced-measurement link tracking is disabled: use fixed categories instead
  // of transmitting mailto addresses, teammate profile URLs or query parameters.
  document.addEventListener('click',event=>{
    if (!active) return;
    const target = event.target;
    if (target.closest?.('button.zoom')) sendEvent('portfolio_image_enlarge');
    const link = target.closest?.('a[href]');
    if (!link) return;
    let href;
    try { href = new URL(link.href); } catch { return; }
    if (href.protocol === 'mailto:') {sendEvent('portfolio_email_click');return;}
    if (href.origin !== location.origin) {
      if (href.hostname === 'www.linkedin.com' || href.hostname === 'linkedin.com') {
        sendEvent(href.pathname.replace(/\/$/,'') === '/in/yuvraj1868' ? 'portfolio_linkedin_click' : 'portfolio_teammate_link_click',
          {link_domain:'linkedin.com',outbound:true});
      }
      return;
    }
    const name = href.pathname === '/portfolio/assets/Yuvraj_Sharma_Resume.pdf' ? 'resume' :
      href.pathname === '/portfolio/assets/engineering-portfolio.pdf' ? 'portfolio_pdf' : null;
    if (name) {
      sendEvent('portfolio_document_click',{document_name:name});
      sendEvent(name==='resume'?'portfolio_resume_click':'portfolio_pdf_click');
    }
  });
  // Measure scroll depth per virtual project page, rather than only per full reload.
  window.addEventListener('scroll',()=>{
    if (!active || scrollScheduled) return;
    scrollScheduled = true;
    requestAnimationFrame(()=>{
      scrollScheduled = false;
      if (!active) return;
      const height = document.documentElement.scrollHeight;
      if (height <= window.innerHeight+16) return;
      const reached = Math.min(100,100*(window.scrollY+window.innerHeight)/height);
      for (const percent of [25,50,75,90]) if (reached>=percent && !scrollMilestones.has(percent)) {
        scrollMilestones.add(percent);
        sendEvent('portfolio_scroll_depth',{percent_scrolled:percent});
      }
    });
  }, {passive:true});
  const allowedVideos = new Set(['Lid hinge motion','Modular compartment movement','Drainage tilt','Exploded assembly']);
  // These motion clips are local MP4s, not YouTube embeds.
  document.querySelectorAll('video').forEach(video=>{
    const title = video.getAttribute('aria-label');
    if (!allowedVideos.has(title)) return;
    const params = ()=>({video_title:title,video_provider:'local',
      video_duration:Number.isFinite(video.duration)?Math.round(video.duration):0,
      video_current_time:Math.round(video.currentTime||0)});
    video.addEventListener('play',()=>{
      if (!active) return;
      if (!videoProgress.has(video)) {
        videoProgress.set(video,{milestones:new Set(),completed:false});
        sendEvent('video_start',{...params(),video_percent:0});
      }
    });
    video.addEventListener('timeupdate',()=>{
      const state=videoProgress.get(video);
      if (!active || !state || !Number.isFinite(video.duration) || video.duration<=0) return;
      const reached=100*video.currentTime/video.duration;
      for (const percent of [25,50,75]) if (reached>=percent && !state.milestones.has(percent)) {
        state.milestones.add(percent);
        sendEvent('video_progress',{...params(),video_percent:percent});
      }
    });
    video.addEventListener('ended',()=>{
      const state=videoProgress.get(video);
      if (!active || !state || state.completed) return;
      state.completed=true;
      sendEvent('video_complete',{...params(),video_percent:100});
    });
  });
  window.addEventListener('storage',event=>{
    if (event.key !== KEY && event.key !== null) return;
    record = readRecord(); choice = record?.choice || null;
    scheduleConsentExpiry();
    if (choice === 'accept') {notice.hidden=true;if (started) sendConsentReceipt(); else startAnalytics();}
    else {stopAnalytics(); if (!choice) showNotice(); else notice.hidden=true;}
  });
  scheduleConsentExpiry();
  if (choice === 'accept') startAnalytics();
  else {window['ga-disable-'+ID]=true;removeAnalyticsCookies();if (!choice)showNotice();}
})();