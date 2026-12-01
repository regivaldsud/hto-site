/* O tema escolhido entra ANTES de desenhar a página (sem piscar). */
(function () {
  try {
    var t = localStorage.getItem('hto-site-tema');
    if (t === 'claro' || t === 'escuro') document.documentElement.setAttribute('data-theme', t);
  } catch (e) { /* sem armazenamento: segue o sistema */ }
})();
