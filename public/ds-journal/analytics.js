if (['designsmoothie.kr','www.designsmoothie.kr'].includes(location.hostname)) {
  function loadTag(src) {
    const script = document.createElement('script');
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = function() { window.dataLayer.push(arguments) };
  window.gtag('js', new Date());
  window.gtag('config', 'G-5BWXM253QV');
  loadTag('https://www.googletagmanager.com/gtag/js?id=G-5BWXM253QV');
  window.clarity = window.clarity || function() { (window.clarity.q = window.clarity.q || []).push(arguments) };
  loadTag('https://www.clarity.ms/tag/xlqykfucvc');
}
