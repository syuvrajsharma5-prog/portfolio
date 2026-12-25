(() => {
  'use strict';
  // No Google Analytics script is installed while account setup is pending.
  // Notice dismissal is not consent to analytics. Future consent must be requested separately.
  const key = 'ys_portfolio_cookie_notice_v1';
  const duration = 180 * 24 * 60 * 60 * 1000;
  const notice = document.createElement('aside');
  notice.id = 'cookie-notice';
  notice.hidden = true;
  notice.setAttribute('aria-labelledby', 'cookie-title');
  notice.innerHTML = '<div><h2 id="cookie-title">Cookie notice</h2><p>This portfolio does not currently use analytics or advertising cookies. Your browser can remember that you dismissed this notice. <a href="privacy.html">Privacy policy</a></p></div><div class="cookie-actions"><button type="button" id="cookie-dismiss">Got it</button></div>';
  document.body.appendChild(notice);
  const dismiss = notice.querySelector('#cookie-dismiss');
  let openedBy = null;
  let dismissed = false;
  try { const time = Number(localStorage.getItem(key)); dismissed = time > 0 && Date.now() - time >= 0 && Date.now() - time < duration; } catch {}
  if (!dismissed) notice.hidden = false;
  document.querySelectorAll('[data-cookie-settings]').forEach(button => {
    button.addEventListener('click', () => {
      openedBy = button;
      notice.hidden = false;
      dismiss.focus({preventScroll:true});
    });
  });
  dismiss.addEventListener('click', () => {
    try { localStorage.setItem(key, String(Date.now())); } catch {}
    notice.hidden = true;
    if (openedBy) openedBy.focus({preventScroll:true});
  });
})();