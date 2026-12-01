/* Roda ANTES de desenhar a página. */
(function () {
  /* A página não pode ser embutida em outro site (clickjacking). No GitHub
     Pages não há cabeçalho para isso, e a CSP do <meta> não cobre: então a
     própria página sai da moldura. */
  try {
    if (window.top !== window.self) { window.top.location = window.self.location.href; }
  } catch (e) { document.documentElement.hidden = true; }
  /* O tema escolhido entra sem piscar. */
  try {
    var t = localStorage.getItem('hto-site-tema');
    if (t === 'claro' || t === 'escuro') document.documentElement.setAttribute('data-theme', t);
  } catch (e) { /* sem armazenamento: segue o sistema */ }
})();
