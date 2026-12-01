/* Hotel de Trânsito — o site conversa com o HTO da recepção (4.47.0).
   Tudo o que muda (vagas, solicitação, Minha área) vem do sistema do hotel
   pela porta pública /solicitar/api/ e se atualiza sozinho. O que é fixo
   (planta, diárias, regras, endereço) está em hotel-dados.js.
   SEGURANÇA: nada do que vem do motor ou do hóspede vira HTML — todo texto
   entra por textContent; não se monta HTML com texto, não se avalia código
   e não há estilo embutido (a CSP proíbe). Sem biblioteca, sem rastreador. */
(function () {
  'use strict';
  var H = window.HOTEL || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, attrs, filhos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'texto') e.textContent = attrs[k];
      else if (k === 'classe') e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    (filhos || []).forEach(function (f) { if (f) e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return e;
  };
  var txt = function (v) { return v === null || v === undefined ? '' : String(v); };

  /* ── o endereço do HTO ──
     Trocar o endereço pela barra (?api=) só vale para o próprio computador
     (teste). Senão um link malicioso mandaria os dados do pedido para outro
     lugar. */
  var API = txt(H.api).replace(/\/?$/, '/');
  try {
    var apiTeste = new URLSearchParams(location.search).get('api');
    /* Só quando o PRÓPRIO site está aberto neste computador (teste). No site
       publicado o parâmetro é ignorado: um link não consegue desviar o pedido
       para um serviço local de quem clicou. */
    var siteLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
    if (siteLocal && apiTeste && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(apiTeste)) API = apiTeste.replace(/\/?$/, '/');
  } catch (e) { /* navegador antigo: fica o padrão */ }

  function chamar(rota, corpo) {
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
    var op = { method: corpo ? 'POST' : 'GET', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl ? ctl.signal : undefined };
    if (corpo) {
      /* text/plain: o navegador não precisa perguntar antes (sem pré-voo). */
      op.headers = { 'Content-Type': 'text/plain;charset=UTF-8' };
      op.body = JSON.stringify(corpo);
    }
    return fetch(API + rota, op).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }, function (e) { clearTimeout(t); throw e; });
  }

  /* ── datas e formatos ── */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deIso(s) { var p = txt(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function mais(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function br(s) { var p = txt(s).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : txt(s); }
  function curto(s) { var p = txt(s).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] : txt(s); }
  function hora(d) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function moeda(v) { return 'R$ ' + Number(v).toFixed(2).replace('.', ','); }
  var SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var NIVEL = { livre: 'Livre', poucas: 'Poucas', lotado: 'Lotado' };
  var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rolar = function (alvo) { alvo.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }); };

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.textContent = ''; }, 4200);
  }

  /* ══════════════ o que é fixo (hotel-dados.js) ══════════════ */
  function fixo() {
    $('#ano').textContent = new Date().getFullYear();
    $('#f-entrada').textContent = H.entrada || '14:00';
    $('#f-saida').textContent = H.saida || '12:00';
    document.querySelectorAll('.h-entrada').forEach(function (e) { e.textContent = H.entrada || '14:00'; });

    var contagem = {};
    (H.pavimentos || []).forEach(function (p) { p.quartos.forEach(function (t) { contagem[t] = (contagem[t] || 0) + 1; }); });
    var CAMAS = { 'casal': ['casal'], 'casal-solteiro': ['casal', 'solteiro'], 'casal-2solteiros': ['casal', 'solteiro', 'solteiro'],
      'solteiros2': ['solteiro', 'solteiro'], 'solteiros3': ['solteiro', 'solteiro', 'solteiro'] };
    var tipos = $('#tipos');
    Object.keys(H.tipos || {}).forEach(function (k) {
      var t = H.tipos[k];
      var camas = el('div', { classe: 'camas', 'aria-hidden': 'true' }, (CAMAS[k] || ['casal']).map(function (c) { return el('i', { classe: c }); }));
      var f = el('article', { classe: 'tipo' }, [camas, el('h3', { texto: t.nome }),
        el('p', { texto: 'Até ' + t.pessoas + (t.pessoas > 1 ? ' pessoas' : ' pessoa') + '.' }),
        el('span', { classe: 'qtd', texto: (contagem[k] || 0) + (contagem[k] === 1 ? ' apartamento' : ' apartamentos') })]);
      f.style.setProperty('--cor', t.cor);
      tipos.appendChild(f);
    });

    var pav = $('#pavimentos'); var n = 0;
    (H.pavimentos || []).forEach(function (p) {
      var g = el('div', { classe: 'grade', role: 'list' });
      p.quartos.forEach(function (t) {
        n++;
        var nome = (H.tipos[t] || {}).nome || t;
        var q = el('span', { role: 'listitem', title: 'Apartamento ' + n + ': ' + nome, 'aria-label': 'Apartamento ' + n + ', ' + nome, texto: String(n) });
        q.style.setProperty('--cor', (H.tipos[t] || {}).cor || '#999');
        g.appendChild(q);
      });
      pav.appendChild(el('div', { classe: 'pav' }, [el('h4', { texto: p.nome + ' — ' + p.quartos.length + ' apartamentos' }), g]));
    });
    var leg = el('div', { classe: 'pav-legenda' });
    Object.keys(H.tipos || {}).forEach(function (k) {
      var i = el('i'); i.style.setProperty('--cor', H.tipos[k].cor);
      leg.appendChild(el('span', {}, [i, H.tipos[k].nome]));
    });
    pav.appendChild(leg);

    var tb = $('#tabela-tarifas tbody');
    (H.tarifas || []).forEach(function (t) {
      tb.appendChild(el('tr', {}, [
        el('td', {}, [el('strong', { texto: t.grupo }), el('small', { texto: t.postos.join(', ') })]),
        el('td', { texto: moeda(t.diaria) }), el('td', { texto: moeda(t.dep) })]));
    });
    ['Até ' + (H.maxDependentes || 5) + ' acompanhantes por hospedagem.',
      'Acompanhante com menos de ' + (H.idadeIsenta || 10) + ' anos não paga.',
      'Pet: ' + moeda(H.petPorSemana || 50) + ' por semana começada.',
      'Entrada a partir das ' + (H.entrada || '14:00') + ' e saída até as ' + (H.saida || '12:00') + '.',
      'O frigobar entra na conta e tudo é pago na saída, com recibo numerado.'
    ].forEach(function (r) { $('#regras').appendChild(el('li', { texto: r })); });

    var dl = $('#postos');
    (H.tarifas || []).forEach(function (t) { t.postos.forEach(function (p) { dl.appendChild(el('option', { value: p })); }); });

    var end = [H.endereco, H.cidade].filter(Boolean).join(' — ');
    $('#end-texto').textContent = end || 'Endereço com a central de reservas.';
    var tel = txt(H.telefone);
    var aTel = $('#end-tel'); aTel.textContent = tel; aTel.href = 'tel:+55' + tel.replace(/\D/g, '');
    $('#end-hora').textContent = H.horarioRecepcao || 'Recepção 24 horas';
    if (H.email) { $('#end-mail-l').hidden = false; var m = $('#end-mail'); m.textContent = H.email; m.href = 'mailto:' + H.email; }
    var q = encodeURIComponent(end);
    $('#rota-google').href = 'https://www.google.com/maps/search/?api=1&query=' + q;
    $('#rota-waze').href = 'https://waze.com/ul?navigate=yes&q=' + q;
    (H.comoChegar || []).forEach(function (c) { $('#chegada').appendChild(el('li', { texto: c })); });
    $('#mapa-ligar').addEventListener('click', function () {
      var f = el('iframe', { title: 'Mapa: ' + end, loading: 'lazy', referrerpolicy: 'no-referrer',
        sandbox: 'allow-scripts allow-same-origin allow-popups', src: 'https://maps.google.com/maps?q=' + q + '&z=16&output=embed' });
      var mp = $('#mapa'); mp.textContent = ''; mp.appendChild(f); f.focus();
    });

    var c = $('#contato');
    if (tel) c.appendChild(el('a', { href: 'tel:+55' + tel.replace(/\D/g, ''), texto: 'Telefone ' + tel }));
    if (H.whatsapp) c.appendChild(el('a', { href: 'https://wa.me/' + String(H.whatsapp).replace(/\D/g, ''), target: '_blank', rel: 'noopener', texto: 'WhatsApp' }));
    if (H.email) c.appendChild(el('a', { href: 'mailto:' + H.email, texto: H.email }));
    c.appendChild(el('span', { texto: H.horarioRecepcao || 'Recepção 24 horas' }));

    [
      ['Quem pode se hospedar?', 'Militares e servidores do Exército, com os dependentes, e civis convidados — cada grupo com a sua diária. A central de reservas confirma cada pedido.'],
      ['A vaga que aparece no painel já é minha?', 'Ainda não. O painel mostra como está cada noite no sistema da recepção. O quarto só fica seu quando a central aprova a solicitação e o pedido vira reserva, com protocolo e PDF de confirmação.'],
      ['Como acompanho o meu pedido?', 'Na Minha área, com o e-mail e o documento que você informou no pedido: lá aparecem cada etapa, as datas e o protocolo, e a página se atualiza sozinha. Quando o hotel liga o e-mail automático, a resposta também chega na sua caixa de entrada.'],
      ['Posso cancelar?', 'Sim. Enquanto o pedido espera análise, ou enquanto a reserva aprovada ainda não virou hospedagem, o botão Cancelar aparece na Minha área. Depois disso, fale com a recepção.'],
      ['Posso levar crianças e pet?', 'Sim. Até ' + (H.maxDependentes || 5) + ' acompanhantes; quem tem menos de ' + (H.idadeIsenta || 10) + ' anos não paga. O pet paga ' + moeda(H.petPorSemana || 50) + ' por semana começada. Avise nas observações do pedido.'],
      ['Quais documentos levo no check-in?', 'Documento de identificação com foto (identidade militar ou civil) de quem vai se hospedar. A recepção confere e congela o valor da diária na entrada.'],
      ['O que o site guarda sobre mim?', 'Nada. O site não tem banco de dados nem rastreador: o pedido vai direto para o sistema da recepção do hotel, e só para a hospedagem.']
    ].forEach(function (f) { $('#faq').appendChild(el('details', {}, [el('summary', { texto: f[0] }), el('p', { texto: f[1] })])); });
  }

  /* ══════════════ o painel de vagas (ao vivo) ══════════════ */
  function indicador(id, valor, nivel) {
    var d = $(id); d.textContent = valor;
    if (nivel) d.dataset.nivel = nivel; else delete d.dataset.nivel;
  }

  function desenharPainel(cal) {
    var f = $('#faixa'); f.textContent = '';
    for (var i = 0; i < 14; i++) {
      var c = cal ? cal[i] : null;
      var d = c ? deIso(c.dia) : mais(hoje, i);
      var nv = c ? c.nivel : null;
      var li = el('li', { classe: (nv || '') + ((d.getDay() === 0 || d.getDay() === 6) ? ' fds' : '') }, [
        el('span', { classe: 'ds', 'aria-hidden': 'true', texto: i === 0 ? 'hoje' : SEM[d.getDay()] }),
        el('span', { classe: 'dn', 'aria-hidden': 'true', texto: String(d.getDate()).padStart(2, '0') }),
        el('span', { classe: 'st', 'aria-hidden': 'true', texto: nv ? NIVEL[nv] : '—' }),
        /* o sinal além da cor, para a tela estreita onde o nome não cabe */
        el('span', { classe: 'sg', 'aria-hidden': 'true', texto: nv === 'lotado' ? '✕' : nv === 'poucas' ? '●' : nv === 'livre' ? '✓' : '—' }),
        el('span', { classe: 'sr', texto: (i === 0 ? 'Hoje, ' : SEMANA[d.getDay()] + ', ') + d.getDate() + ' de ' + MESES[d.getMonth()] + ': ' + (nv ? NIVEL[nv] : 'sem informação') })]);
      li.style.setProperty('--i', i);
      f.appendChild(li);
    }
    if (!cal) { indicador('#k-hoje', '—'); indicador('#k-proxima', '—'); indicador('#k-mes', '—'); return; }
    indicador('#k-hoje', NIVEL[cal[0].nivel] || '—', cal[0].nivel);
    var prox = null;
    for (var j = 0; j < cal.length; j++) { if (cal[j].nivel !== 'lotado') { prox = cal[j]; break; } }
    indicador('#k-proxima', prox ? (prox.dia === iso(hoje) ? 'Hoje' : curto(prox.dia)) : 'Sem vaga', prox ? prox.nivel : 'lotado');
    var trinta = cal.slice(0, 30), comVaga = trinta.filter(function (x) { return x.nivel !== 'lotado'; }).length;
    indicador('#k-mes', comVaga + ' de ' + trinta.length, comVaga === 0 ? 'lotado' : comVaga < trinta.length / 2 ? 'poucas' : 'livre');
  }

  function desenharCalendario(cal) {
    var caixa = $('#cal');
    var focado = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.dia : null;
    caixa.textContent = '';
    var porDia = {}; cal.forEach(function (c) { porDia[c.dia] = c.nivel; });
    var ini = deIso(cal[0].dia), fim = deIso(cal[cal.length - 1].dia);
    var m = new Date(ini.getFullYear(), ini.getMonth(), 1);
    while (m <= fim) {
      var titulo = MESES[m.getMonth()].charAt(0).toUpperCase() + MESES[m.getMonth()].slice(1) + ' de ' + m.getFullYear();
      var sem = el('div', { classe: 'sem', 'aria-hidden': 'true' }, ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(function (s) { return el('span', { texto: s }); }));
      var dias = el('div', { classe: 'dias' });
      for (var b = 0; b < m.getDay(); b++) dias.appendChild(el('span'));
      var ultimo = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      for (var d = 1; d <= ultimo; d++) {
        var dd = new Date(m.getFullYear(), m.getMonth(), d), data = iso(dd), nv = porDia[data];
        if (NIVEL[nv]) {
          dias.appendChild(el('button', { type: 'button', classe: nv, 'data-dia': data, texto: String(d), tabindex: '-1',
            'aria-label': SEMANA[dd.getDay()] + ', ' + d + ' de ' + MESES[dd.getMonth()] + ': ' + NIVEL[nv] + '. Usar como entrada' }));
        } else dias.appendChild(el('span', { classe: 'fora', texto: String(d) }));
      }
      caixa.appendChild(el('div', { classe: 'mes' }, [el('h3', { texto: titulo }), sem, dias]));
      m = new Date(m.getFullYear(), m.getMonth() + 1, 1);
    }
    var botoes = Array.prototype.slice.call(caixa.querySelectorAll('button[data-dia]'));
    var volta = focado ? caixa.querySelector('button[data-dia="' + focado.replace(/[^0-9-]/g, '') + '"]') : null;
    if (volta) { volta.tabIndex = 0; volta.focus({ preventScroll: true }); } else if (botoes.length) botoes[0].tabIndex = 0;
    caixa.onkeydown = function (e) {
      var i = botoes.indexOf(document.activeElement); if (i < 0) return;
      var passo = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
      var j = passo !== undefined ? i + passo : e.key === 'Home' ? 0 : e.key === 'End' ? botoes.length - 1 : -1;
      if (j < 0 || j >= botoes.length) return;
      e.preventDefault(); botoes[i].tabIndex = -1; botoes[j].tabIndex = 0; botoes[j].focus();
    };
    caixa.onclick = function (e) {
      var b = e.target.closest('button[data-dia]'); if (!b) return;
      var f = $('#busca');
      f.entrada.value = b.dataset.dia;
      f.saida.value = iso(mais(deIso(b.dataset.dia), 2));
      rolar($('#inicio'));
      setTimeout(function () { f.querySelector('button').focus({ preventScroll: true }); }, calmo ? 0 : 500);
    };
  }

  function semConexao() {
    var c = $('#conexao'); c.dataset.estado = 'erro'; c.querySelector('b').textContent = 'Recepção fora do ar agora';
    $('#atualizado').textContent = '';
    desenharPainel(null);
    $('#cal').textContent = '';
    $('#cal').appendChild(el('p', { classe: 'cal-off', texto: 'O calendário de vagas vem do sistema da recepção, que não respondeu agora. A página tenta de novo sozinha; se preferir, ligue ' + (H.telefone || 'para a recepção') + '.' }));
  }

  var INFO = null, ultimoCal = '';
  function conectar() {
    return chamar('info').then(function (r) {
      if (!r.ok) throw new Error('info');
      INFO = r.dado || {};
      var c = $('#conexao'); c.dataset.estado = 'ok'; c.querySelector('b').textContent = 'Ao vivo da recepção';
      if (INFO.entrada) { $('#f-entrada').textContent = INFO.entrada; document.querySelectorAll('.h-entrada').forEach(function (e) { e.textContent = INFO.entrada; }); }
      if (INFO.saida) $('#f-saida').textContent = INFO.saida;
      var a = $('#aviso-hotel'); a.textContent = txt(INFO.aviso); a.hidden = !INFO.aviso;
      $('#passo-email').textContent = INFO.emailAutomatico
        ? 'A resposta da central também chega no seu e-mail, automaticamente.'
        : 'Quando o hotel liga o e-mail automático, a resposta também chega na sua caixa de entrada.';
      formularioAberto(!!INFO.solicitacoesAbertas);
      return chamar('calendario?dias=90');
    }).then(function (r) {
      if (!r || !r.ok || !Array.isArray(r.dado) || !r.dado.length) throw new Error('calendario');
      var cal = r.dado.filter(function (c) { return c && /^\d{4}-\d\d-\d\d$/.test(c.dia) && NIVEL[c.nivel]; });
      if (!cal.length) throw new Error('calendario');
      var assinatura = JSON.stringify(cal);
      if (assinatura !== ultimoCal) {         // só redesenha quando algo mudou
        ultimoCal = assinatura;
        desenharPainel(cal);
        desenharCalendario(cal);
      }
      $('#atualizado').textContent = 'Atualizado às ' + hora(new Date());
      var semVaga = cal.slice(0, 14).filter(function (c) { return c.nivel === 'lotado'; }).length;
      $('#conexao-sr').textContent = semVaga ? semVaga + ' das próximas 14 noites sem vaga.' : 'Há vaga nas próximas 14 noites.';
    }).catch(function () { ultimoCal = ''; semConexao(); });
  }

  function formularioAberto(sim) {
    $('#fechado').hidden = sim;
    Array.prototype.forEach.call($('#pedido').elements, function (x) { x.disabled = !sim; });
  }

  /* ══════════════ consultar vagas ══════════════ */
  function caixaResposta(sim, titulo, texto) {
    return el('div', { classe: 'r ' + (sim ? 'sim' : 'nao') }, [el('strong', { texto: titulo }), texto ? el('p', { texto: texto }) : null]);
  }
  function consultar(e) {
    e.preventDefault();
    var f = e.target, res = $('#resposta');
    var ent = f.entrada.value, sai = f.saida.value;
    res.textContent = '';
    if (!ent || !sai) { res.appendChild(caixaResposta(false, 'Escolha as datas de entrada e de saída.')); return; }
    var btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Consultando…';
    chamar('vagas?entrada=' + encodeURIComponent(ent) + '&saida=' + encodeURIComponent(sai) + '&pessoas=' + encodeURIComponent(f.pessoas.value)).then(function (r) {
      res.textContent = '';
      if (!r.ok) { res.appendChild(caixaResposta(false, txt(r.mensagem))); return; }
      var d = r.dado;
      var cx = caixaResposta(d.temVaga, d.temVaga ? 'Há vaga de ' + br(d.entrada) + ' a ' + br(d.saida) : 'Sem vaga nessas datas', txt(r.mensagem));
      if (Array.isArray(d.tipos) && d.tipos.length) {
        cx.appendChild(el('ul', {}, d.tipos.map(function (t) {
          return el('li', { texto: txt(t.tipo) + ' (até ' + txt(t.pessoas) + ')' + (t.nivel === 'poucas' ? ': poucas vagas' : '') });
        })));
      }
      var ac = el('div', { classe: 'acoes' });
      if (d.temVaga) {
        var b = el('a', { classe: 'btn btn-poente', href: '#solicitar', texto: 'Solicitar estas datas' });
        b.addEventListener('click', function () {
          var p = $('#pedido'); p.dataChegada.value = d.entrada; p.dataSaida.value = d.saida; p.qtd.value = d.pessoas;
          resumir();
          setTimeout(function () { p.nome.focus({ preventScroll: true }); }, calmo ? 0 : 600);
        });
        ac.appendChild(b);
      }
      ac.appendChild(el('a', { classe: 'btn btn-linha claro', href: '#vagas', texto: 'Ver o calendário' }));
      cx.appendChild(ac);
      res.appendChild(cx);
    }).catch(function () {
      res.textContent = '';
      res.appendChild(caixaResposta(false, 'A recepção não respondeu agora', 'Tente de novo em instantes ou ligue ' + (H.telefone || 'para a recepção') + '.'));
    }).then(function () { btn.disabled = false; btn.textContent = 'Ver vagas'; });
  }

  /* ══════════════ solicitar vaga, com o resumo ao vivo ══════════════ */
  function semAcento(s) { return txt(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
  function tarifaDo(posto) {
    var p = semAcento(posto); if (!p) return null;
    var achada = null;
    (H.tarifas || []).forEach(function (t) { t.postos.forEach(function (x) { if (semAcento(x) === p) achada = t; }); });
    return achada;
  }
  function resumir() {
    var f = $('#pedido');
    var a = f.dataChegada.value, b = f.dataSaida.value, qtd = Math.max(1, Math.min(10, parseInt(f.qtd.value, 10) || 1));
    var noites = a && b ? Math.round((deIso(b) - deIso(a)) / 864e5) : 0;
    $('#r-pessoas').textContent = String(qtd);
    if (!a || !b) { $('#r-periodo').textContent = 'Escolha as datas'; $('#r-noites').textContent = '—'; $('#r-valor').textContent = '—'; return; }
    if (noites <= 0) { $('#r-periodo').textContent = 'A saída tem de ser depois da entrada'; $('#r-noites').textContent = '—'; $('#r-valor').textContent = '—'; return; }
    $('#r-periodo').textContent = br(a) + ' a ' + br(b);
    $('#r-noites').textContent = String(noites);
    var t = tarifaDo(f.patenteNome.value);
    $('#r-valor').textContent = t ? 'até ' + moeda(noites * (t.diaria + (qtd - 1) * t.dep)) : 'Informe o posto';
    $('#r-nota').textContent = t
      ? 'Estimativa para ' + t.grupo + ', com todos os acompanhantes pagando. Menores de ' + (H.idadeIsenta || 10) + ' anos não pagam. O valor final é o da recepção, no check-in.'
      : 'A estimativa usa a tabela de diárias desta página. O valor final é o da recepção, no check-in.';
  }

  function falha(campo, msg) {
    var erro = $('#pedido-erro');
    erro.textContent = msg;
    /* A mensagem vai para junto do campo errado: no fim do formulário ela
       ficava fora da vista de quem estava no primeiro campo. */
    var rotulo = campo.closest('label'); if (rotulo) rotulo.appendChild(erro);
    campo.setAttribute('aria-invalid', 'true'); campo.setAttribute('aria-describedby', 'pedido-erro');
    campo.focus(); return false;
  }
  function enviarPedido(e) {
    e.preventDefault();
    var f = e.target, erro = $('#pedido-erro'); erro.textContent = '';
    f.insertBefore(erro, $('#pedido-btn'));      // de volta ao lugar (antes do botão)
    Array.prototype.forEach.call(f.querySelectorAll('[aria-invalid]'), function (c) { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); });
    var d = {};
    ['nome', 'patenteNome', 'om', 'doc', 'tel', 'email', 'dataChegada', 'dataSaida', 'qtd', 'prioridade', 'obs']
      .forEach(function (k) { d[k] = txt(f[k].value).trim(); });
    if (d.nome.length < 3) return falha(f.nome, 'Informe o nome completo.');
    if (!d.doc) return falha(f.doc, 'Informe o CPF ou a identidade militar.');
    if (d.tel.replace(/\D/g, '').length < 10) return falha(f.tel, 'Informe o telefone com DDD.');
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(d.email)) return falha(f.email, 'Informe um e-mail válido — é com ele que você acompanha o pedido.');
    if (!d.dataChegada || !d.dataSaida) return falha(f.dataChegada, 'Informe as datas de entrada e de saída.');
    if (d.dataSaida <= d.dataChegada) return falha(f.dataSaida, 'A saída tem de ser depois da entrada.');
    if (!d.prioridade) return falha(f.prioridade, 'Escolha o motivo da hospedagem.');
    d.qtd = parseInt(d.qtd, 10) || 1;
    var btn = $('#pedido-btn'); btn.disabled = true; btn.textContent = 'Enviando…';
    chamar('pedido', d).then(function (r) {
      if (!r.ok) { erro.textContent = txt(r.mensagem); return; }
      var prot = txt(r.dado.protocolo);
      var rec = el('div', { classe: 'recibo', role: 'status', tabindex: '-1' }, [
        el('strong', { texto: 'Solicitação enviada à recepção' }),
        el('p', { texto: 'Guarde o protocolo. O pedido já está na fila da central de reservas.' }),
        el('span', { classe: 'protocolo', texto: prot }),
        el('p', { texto: r.dado.emailEnviado
          ? 'Enviamos um e-mail de confirmação para ' + d.email + '. A resposta da central também chega por lá.'
          : 'Acompanhe na Minha área com ' + d.email + ' e o seu documento.' })]);
      var ir = el('a', { classe: 'btn btn-poente com-espaco', href: '#minha-area', texto: 'Acompanhar na Minha área' });
      ir.addEventListener('click', function () { var a = $('#entrar'); a.email.value = d.email; a.doc.value = d.doc; entrar(); });
      rec.appendChild(ir);
      /* O formulário fica na página, escondido: o pulso de um minuto ainda
         fala com ele (formularioAberto). Removê-lo derrubava o painel. */
      f.hidden = true;
      f.parentNode.insertBefore(rec, f);
      $('#resumo').hidden = true;
      rec.focus();
      toast('Solicitação enviada. Protocolo ' + prot + '.');
    }).catch(function () {
      erro.textContent = 'A recepção não respondeu agora e o pedido não foi enviado. Tente de novo em instantes ou ligue ' + (H.telefone || 'para a recepção') + '.';
    }).then(function () { btn.disabled = false; btn.textContent = 'Enviar solicitação'; });
  }

  /* ══════════════ Minha área: acompanhar o pedido ══════════════ */
  var COR = { pendente: '#d1900f', aprovada: '#2d6ea3', rejeitada: '#9b2242', cancelada: '#6b5a50', canceladaPeloHospede: '#6b5a50' };
  var NOME_ST = { pendente: 'Em análise', aprovada: 'Reserva aprovada', rejeitada: 'Não aprovada', cancelada: 'Cancelado', canceladaPeloHospede: 'Cancelada por você' };
  var LOGIN = null;

  function entrar(e, silencioso) {
    if (e) e.preventDefault();
    var f = $('#entrar'), erro = $('#entrar-erro');
    var cred = LOGIN && silencioso ? LOGIN : { email: f.email.value.trim(), doc: f.doc.value.trim() };
    if (!silencioso) erro.textContent = '';
    if (!cred.email || !cred.doc) { erro.textContent = 'Informe o e-mail e o documento usados no pedido.'; return; }
    var b = f.querySelector('button'); if (!silencioso) b.disabled = true;
    return chamar('area', cred).then(function (r) {
      if (!r.ok) {
        if (!silencioso) { erro.textContent = txt(r.mensagem); return; }
        /* A atualização automática foi recusada (o freio do hotel, por
           exemplo): PARA de perguntar — insistir só gastaria o freio do
           próprio hóspede — e diz o que houve. */
        LOGIN = null; assinaturaArea = '';
        $('#meus').hidden = true; f.hidden = false;
        erro.textContent = txt(r.mensagem) + ' Entre de novo mais tarde.';
        return;
      }
      LOGIN = cred; mostrarArea(r.dado, silencioso);
    }).catch(function () { if (!silencioso) erro.textContent = 'A recepção não respondeu agora. Tente de novo em instantes.'; })
      .then(function () { b.disabled = false; });
  }

  function linhaDoTempo(p) {
    var passos = [{ nome: 'Pedido enviado', quando: br(p.quando), feito: true }];
    if (p.status === 'pendente') {
      passos.push({ nome: 'Em análise', quando: 'pela central', agora: true });
      passos.push({ nome: 'Resposta', quando: 'aguardando' });
    } else if (p.status === 'cancelada') {
      /* Cancelado pelo hóspede ANTES da decisão: não houve análise a mostrar. */
      passos.push({ nome: 'Cancelado por você', quando: br(p.decididoEm) || '', agora: true, feito: true });
    } else {
      passos.push({ nome: 'Analisado', quando: br(p.decididoEm) || '', feito: true });
      passos.push({ nome: NOME_ST[p.status] || txt(p.status), quando: br(p.decididoEm) || '', agora: true, feito: true });
    }
    if (p.status === 'pendente' || p.status === 'aprovada') passos.push({ nome: 'Check-in', quando: br(p.dataChegada) });
    return el('ol', { classe: 'linha-tempo', 'aria-label': 'Etapas do pedido' }, passos.map(function (x) {
      return el('li', { classe: (x.feito ? 'feito ' : '') + (x.agora ? 'agora' : '') }, [x.nome, el('small', { texto: x.quando })]);
    }));
  }

  var assinaturaArea = '', focarOla = false;
  function mostrarArea(d, silencioso) {
    var pedidos = Array.isArray(d.pedidos) ? d.pedidos : [];
    var assinatura = JSON.stringify(pedidos);
    var m = $('#meus');
    if (silencioso && assinatura === assinaturaArea) { var v = m.querySelector('.vivo'); if (v) v.textContent = 'Atualizado às ' + hora(new Date()); return; }
    var mudou = silencioso && assinaturaArea && assinatura !== assinaturaArea;
    assinaturaArea = assinatura;
    m.textContent = ''; m.hidden = false; $('#entrar').hidden = true;
    var sair = el('button', { type: 'button', classe: 'btn btn-linha', texto: 'Sair' });
    sair.addEventListener('click', function () { LOGIN = null; assinaturaArea = ''; m.hidden = true; $('#entrar').hidden = false; $('#entrar').doc.value = ''; $('#entrar').email.focus(); });
    m.appendChild(el('div', { classe: 'linha1' },
      [el('p', { classe: 'ola', tabindex: '-1', texto: 'Olá' + (d.nome ? ', ' + txt(d.nome) : '') + '. Seus pedidos:' }), sair]));
    var conta = function (fn) { return pedidos.filter(fn).length; };
    m.appendChild(el('div', { classe: 'contagem' }, [
      el('div', {}, [el('b', { texto: String(conta(function (p) { return p.status === 'pendente'; })) }), el('span', { texto: 'em análise' })]),
      el('div', {}, [el('b', { texto: String(conta(function (p) { return p.status === 'aprovada'; })) }), el('span', { texto: 'aprovadas' })]),
      el('div', {}, [el('b', { texto: String(pedidos.length) }), el('span', { texto: 'no total' })])]));
    pedidos.forEach(function (p) {
      var it = el('article', { classe: 'pedido-item' }, [
        el('div', { classe: 'linha1' }, [el('code', { texto: txt(p.protocolo) }), el('span', { classe: 'st', texto: NOME_ST[p.status] || txt(p.status) })]),
        el('p', { texto: 'De ' + br(p.dataChegada) + ' a ' + br(p.dataSaida) + ', ' + txt(p.qtd) + (p.qtd > 1 ? ' pessoas' : ' pessoa') + '.' }),
        linhaDoTempo(p),
        p.motivo ? el('p', { texto: 'Resposta da central: ' + txt(p.motivo) }) : null]);
      it.dataset.st = COR[p.status] ? p.status : 'cancelada';   // a cor vem do CSS, por tema
      if (p.podeCancelar) {
        var c = el('button', { type: 'button', classe: 'btn btn-linha cancelar', texto: 'Cancelar este pedido' });
        c.addEventListener('click', function () {
          if (!window.confirm('Cancelar o pedido ' + txt(p.protocolo) + '? A vaga volta para quem precisa.')) return;
          c.disabled = true;
          chamar('cancelar', { protocolo: p.protocolo, doc: LOGIN.doc }).then(function (r) {
            toast(txt(r.mensagem) || (r.ok ? 'Cancelado.' : 'Não foi possível cancelar.'));
            assinaturaArea = ''; focarOla = true; entrar(null, true);
          }).catch(function () { c.disabled = false; toast('A recepção não respondeu agora. Tente de novo.'); });
        });
        it.appendChild(c);
      }
      m.appendChild(it);
    });
    m.appendChild(el('p', { classe: 'vivo', texto: 'Atualizado às ' + hora(new Date()) + '. Esta área se atualiza sozinha a cada minuto.' }));
    if (mudou) toast('Seu pedido teve novidade. Veja a Minha área.');
    if (!silencioso || focarOla) { focarOla = false; var ola = m.querySelector('.ola'); if (ola) ola.focus(); }
  }

  /* ══════════════ topo, menu, tema e o relógio da página ══════════════ */
  function interface_() {
    var topo = $('#topo');
    var aoRolar = function () { topo.classList.toggle('solido', window.scrollY > 24); };
    window.addEventListener('scroll', aoRolar, { passive: true }); aoRolar();
    var burger = $('#burger'), menu = $('#menu');
    var fechar = function (voltar) {
      menu.classList.remove('aberto'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Abrir o menu');
      if (voltar) burger.focus();
    };
    burger.addEventListener('click', function () {
      var ab = menu.classList.toggle('aberto'); burger.setAttribute('aria-expanded', ab ? 'true' : 'false');
      burger.setAttribute('aria-label', ab ? 'Fechar o menu' : 'Abrir o menu');
      if (ab) { var primeiro = menu.querySelector('a'); if (primeiro) primeiro.focus(); }   // o menu vem antes do botão na página
    });
    menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') fechar(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('aberto')) fechar(true); });

    var tema = $('#tema');
    var escuroAgora = function () {
      var t = document.documentElement.getAttribute('data-theme');
      return t ? t === 'escuro' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    };
    var icone = function () { tema.querySelector('use').setAttribute('href', escuroAgora() ? '#i-sol' : '#i-lua'); tema.setAttribute('aria-pressed', escuroAgora() ? 'true' : 'false'); };
    tema.addEventListener('click', function () {
      var novo = escuroAgora() ? 'claro' : 'escuro';
      document.documentElement.setAttribute('data-theme', novo);
      try { localStorage.setItem('hto-site-tema', novo); } catch (e) { /* sem armazenamento */ }
      icone();
    });
    icone();

    var f = $('#busca'), p = $('#pedido');
    [f.entrada, f.saida, p.dataChegada, p.dataSaida].forEach(function (i) { i.min = iso(hoje); });
    f.entrada.value = iso(mais(hoje, 1)); f.saida.value = iso(mais(hoje, 3));
    f.entrada.addEventListener('change', function () {
      if (f.saida.value <= f.entrada.value) f.saida.value = iso(mais(deIso(f.entrada.value), 1));
    });
    p.dataChegada.addEventListener('change', function () {
      if (p.dataChegada.value && p.dataSaida.value <= p.dataChegada.value) p.dataSaida.value = iso(mais(deIso(p.dataChegada.value), 1));
    });
    ['input', 'change'].forEach(function (ev) { p.addEventListener(ev, resumir); });
    f.addEventListener('submit', consultar);
    p.addEventListener('submit', enviarPedido);
    $('#entrar').addEventListener('submit', entrar);

    /* A página é viva: a cada minuto, com a aba à frente, o painel e a
       Minha área perguntam de novo. De volta à aba, pergunta na hora. */
    var pulsar = function () {
      if (document.hidden) return;
      conectar();
      if (LOGIN) entrar(null, true);
    };
    setInterval(pulsar, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) pulsar(); });
  }

  fixo();
  interface_();
  desenharPainel(null);
  resumir();
  conectar();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
