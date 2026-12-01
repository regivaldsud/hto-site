/* Hotel de Trânsito — o site conversa com o HTO da recepção (4.46.0).
   Tudo o que muda (vagas, solicitação, Minha área) vem do sistema do hotel
   pela porta pública /solicitar/api/. O que é fixo (planta, diárias,
   regras, endereço) está em hotel-dados.js. Sem biblioteca, sem rastreador. */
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

  /* ── o endereço do HTO ──
     Trocar o endereço pela barra (?api=) só vale para o próprio computador
     (teste). Senão um link malicioso mandaria os dados do pedido para outro
     lugar. */
  var API = (H.api || '').replace(/\/?$/, '/');
  try {
    var pedido = new URLSearchParams(location.search).get('api');
    if (pedido && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(pedido)) API = pedido.replace(/\/?$/, '/');
  } catch (e) { /* navegador antigo: fica o padrão */ }

  function chamar(rota, corpo) {
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
    var op = { method: corpo ? 'POST' : 'GET', cache: 'no-store', credentials: 'omit', signal: ctl ? ctl.signal : undefined };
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

  /* ── datas ── */
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function deIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function mais(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function br(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; }
  var SEM = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rolar = function (alvo) { alvo.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }); };
  function moeda(v) { return 'R$ ' + Number(v).toFixed(2).replace('.', ','); }

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.textContent = ''; }, 4200);
  }

  /* ══════════════ o que é fixo (hotel-dados.js) ══════════════ */
  function fixo() {
    $('#ano').textContent = new Date().getFullYear();
    ['#f-entrada'].forEach(function (s) { $(s).textContent = H.entrada || '14:00'; });
    $('#f-saida').textContent = H.saida || '12:00';
    document.querySelectorAll('.h-entrada').forEach(function (e) { e.textContent = H.entrada || '14:00'; });

    /* apartamentos: o desenho das camas de cada tipo */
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

    /* a planta: dois pavimentos, um quadrado por apartamento */
    var pav = $('#pavimentos'); var n = 0;
    (H.pavimentos || []).forEach(function (p) {
      var g = el('div', { classe: 'grade', role: 'list' });
      p.quartos.forEach(function (t) {
        n++;
        var q = el('span', { role: 'listitem', title: 'Apartamento ' + n + ': ' + ((H.tipos[t] || {}).nome || t),
          'aria-label': 'Apartamento ' + n + ', ' + ((H.tipos[t] || {}).nome || t), texto: String(n) });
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

    /* diárias */
    var tb = $('#tabela-tarifas tbody');
    (H.tarifas || []).forEach(function (t) {
      tb.appendChild(el('tr', {}, [
        el('td', {}, [el('strong', { texto: t.grupo }), el('small', { texto: t.postos.join(', ') })]),
        el('td', { texto: moeda(t.diaria) }), el('td', { texto: moeda(t.dep) })]));
    });
    var regras = [
      'Até ' + (H.maxDependentes || 5) + ' acompanhantes por hospedagem.',
      'Acompanhante com menos de ' + (H.idadeIsenta || 10) + ' anos não paga.',
      'Pet: ' + moeda(H.petPorSemana || 50) + ' por semana começada.',
      'Entrada a partir das ' + (H.entrada || '14:00') + ' e saída até as ' + (H.saida || '12:00') + '.',
      'O frigobar entra na conta e tudo é pago na saída, com recibo numerado.'
    ];
    regras.forEach(function (r) { $('#regras').appendChild(el('li', { texto: r })); });

    /* postos para o campo do pedido */
    var dl = $('#postos');
    (H.tarifas || []).forEach(function (t) { t.postos.forEach(function (p) { dl.appendChild(el('option', { value: p })); }); });

    /* onde fica */
    var end = [H.endereco, H.cidade].filter(Boolean).join(' — ');
    $('#end-texto').textContent = end || 'Endereço com a central de reservas.';
    var tel = H.telefone || '';
    var aTel = $('#end-tel'); aTel.textContent = tel; aTel.href = 'tel:+55' + tel.replace(/\D/g, '');
    $('#end-hora').textContent = H.horarioRecepcao || 'Recepção 24 horas';
    if (H.email) { $('#end-mail-l').hidden = false; var m = $('#end-mail'); m.textContent = H.email; m.href = 'mailto:' + H.email; }
    var q = encodeURIComponent(end);
    $('#rota-google').href = 'https://www.google.com/maps/search/?api=1&query=' + q;
    $('#rota-waze').href = 'https://waze.com/ul?navigate=yes&q=' + q;
    (H.comoChegar || []).forEach(function (c) { $('#chegada').appendChild(el('li', { texto: c })); });
    $('#mapa-ligar').addEventListener('click', function () {
      var f = el('iframe', { title: 'Mapa: ' + end, loading: 'lazy', referrerpolicy: 'no-referrer',
        src: 'https://maps.google.com/maps?q=' + q + '&z=16&output=embed' });
      var m = $('#mapa'); m.textContent = ''; m.appendChild(f); f.focus();
    });

    /* contato no rodapé */
    var c = $('#contato');
    if (tel) c.appendChild(el('a', { href: 'tel:+55' + tel.replace(/\D/g, ''), texto: 'Telefone ' + tel }));
    if (H.whatsapp) c.appendChild(el('a', { href: 'https://wa.me/' + H.whatsapp, target: '_blank', rel: 'noopener', texto: 'WhatsApp' }));
    if (H.email) c.appendChild(el('a', { href: 'mailto:' + H.email, texto: H.email }));
    c.appendChild(el('span', { texto: H.horarioRecepcao || 'Recepção 24 horas' }));

    /* perguntas */
    var faq = [
      ['Quem pode se hospedar?', 'Militares e servidores do Exército, com os dependentes, e civis convidados — cada grupo com a sua diária. A central de reservas confirma cada pedido.'],
      ['A vaga que aparece no quadro já é minha?', 'Ainda não. O quadro mostra como está cada noite no sistema da recepção. O quarto só fica seu quando a central aprova a solicitação e o pedido vira reserva, com protocolo e PDF de confirmação.'],
      ['Como acompanho o meu pedido?', 'Na Minha área, com o e-mail e o documento que você informou no pedido. Lá aparecem a situação, as datas e o protocolo.'],
      ['Posso cancelar?', 'Sim. Enquanto o pedido espera análise, ou enquanto a reserva aprovada ainda não virou hospedagem, o botão Cancelar aparece na Minha área. Depois disso, fale com a recepção.'],
      ['Posso levar crianças e pet?', 'Sim. Até ' + (H.maxDependentes || 5) + ' acompanhantes; quem tem menos de ' + (H.idadeIsenta || 10) + ' anos não paga. O pet paga ' + moeda(H.petPorSemana || 50) + ' por semana começada. Avise nas observações do pedido.'],
      ['Quais documentos levo no check-in?', 'Documento de identificação com foto (identidade militar ou civil) de quem vai se hospedar. A recepção confere e congela o valor da diária na entrada.'],
      ['O que o site guarda sobre mim?', 'Nada. O site não tem banco de dados nem rastreador: o pedido vai direto para o sistema da recepção do hotel, e só para a hospedagem.']
    ];
    faq.forEach(function (f) { $('#faq').appendChild(el('details', {}, [el('summary', { texto: f[0] }), el('p', { texto: f[1] })])); });
  }

  /* ══════════════ o quadro de vagas e o calendário ══════════════ */
  var NIVEL = { livre: 'Livre', poucas: 'Poucas', lotado: 'Lotado' };
  var SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function linhaQuadro(i, dia, nivel) {
    var d = deIso(dia);
    var num = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
    var flap = el('span', { classe: 'flap' }, num.split('').map(function (c) { return el('b', { texto: c }); }));
    flap.setAttribute('aria-hidden', 'true');
    var li = el('li', { classe: (d.getDay() === 0 || d.getDay() === 6) ? 'fds' : '' }, [
      el('span', { classe: 'dia', 'aria-hidden': 'true', texto: i === 0 ? 'HOJE' : SEM[d.getDay()] }), flap,
      el('span', { classe: 'barra', 'aria-hidden': 'true' }, [el('i', { classe: nivel || '' })]),
      el('span', { classe: 'estado ' + (nivel || 'vazio'), 'aria-hidden': 'true', texto: nivel ? NIVEL[nivel] : '— —' }),
      el('span', { classe: 'sr', texto: (i === 0 ? 'Hoje, ' : SEMANA[d.getDay()] + ', ') + d.getDate() + ' de ' + MESES[d.getMonth()] + ': ' + (nivel ? NIVEL[nivel] : 'sem informação') })]);
    li.style.setProperty('--i', i);
    return li;
  }

  function desenharQuadro(cal) {
    var q = $('#quadro'); q.textContent = '';
    for (var i = 0; i < 10; i++) {
      var dia = cal ? cal[i] : { dia: iso(mais(hoje, i)), nivel: null };
      if (dia) q.appendChild(linhaQuadro(i, dia.dia, dia.nivel));
    }
    var fig = q.closest('.quadro'); fig.classList.remove('virando'); void fig.offsetWidth; fig.classList.add('virando');
  }

  function desenharCalendario(cal) {
    var caixa = $('#cal'); caixa.textContent = '';
    var porDia = {}; cal.forEach(function (c) { porDia[c.dia] = c.nivel; });
    var ini = deIso(cal[0].dia), fim = deIso(cal[cal.length - 1].dia);
    var m = new Date(ini.getFullYear(), ini.getMonth(), 1);
    while (m <= fim) {
      var titulo = m.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
      titulo = titulo.charAt(0).toUpperCase() + titulo.slice(1);
      var sem = el('div', { classe: 'sem', 'aria-hidden': 'true' }, ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(function (s) { return el('span', { texto: s }); }));
      var dias = el('div', { classe: 'dias' });
      for (var b = 0; b < m.getDay(); b++) dias.appendChild(el('span'));
      var ultimo = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      for (var d = 1; d <= ultimo; d++) {
        var data = iso(new Date(m.getFullYear(), m.getMonth(), d));
        var nv = porDia[data];
        if (nv) {
          var dd = new Date(m.getFullYear(), m.getMonth(), d);
          var btn = el('button', { type: 'button', classe: nv, 'data-dia': data, texto: String(d), tabindex: '-1',
            'aria-label': SEMANA[dd.getDay()] + ', ' + d + ' de ' + MESES[dd.getMonth()] + ': ' + NIVEL[nv] + '. Usar como entrada' });
          dias.appendChild(btn);
        } else dias.appendChild(el('span', { classe: 'fora', texto: String(d) }));
      }
      caixa.appendChild(el('div', { classe: 'mes' }, [el('h3', { texto: titulo }), sem, dias]));
      m = new Date(m.getFullYear(), m.getMonth() + 1, 1);
    }
    var botoes = Array.prototype.slice.call(caixa.querySelectorAll('button[data-dia]'));
    if (botoes.length) botoes[0].tabIndex = 0;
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
    desenharQuadro(null);
    $('#cal').textContent = '';
    $('#cal').appendChild(el('p', { classe: 'cal-off', texto: 'O calendário de vagas vem do sistema da recepção, que não respondeu agora. Tente de novo em instantes ou ligue ' + (H.telefone || 'para a recepção') + '.' }));
  }

  var INFO = null;
  function conectar() {
    chamar('info').then(function (r) {
      if (!r.ok) throw new Error('info');
      INFO = r.dado;
      var c = $('#conexao'); c.dataset.estado = 'ok'; c.querySelector('b').textContent = 'Ao vivo da recepção';
      if (INFO.entrada) { $('#f-entrada').textContent = INFO.entrada; document.querySelectorAll('.h-entrada').forEach(function (e) { e.textContent = INFO.entrada; }); }
      if (INFO.saida) $('#f-saida').textContent = INFO.saida;
      if (INFO.aviso) { var a = $('#aviso-hotel'); a.textContent = INFO.aviso; a.hidden = false; }
      formularioAberto(!!INFO.solicitacoesAbertas);
      return chamar('calendario?dias=90');
    }).then(function (r) {
      if (!r || !r.ok || !r.dado.length) throw new Error('calendario');
      desenharQuadro(r.dado);
      desenharCalendario(r.dado);
      var semVaga = r.dado.slice(0, 10).filter(function (c) { return c.nivel === 'lotado'; }).length;
      $('#conexao').setAttribute('aria-label', 'Ao vivo da recepção. ' + (semVaga ? semVaga + ' das próximas 10 noites sem vaga.' : 'Há vaga nas próximas 10 noites.'));
    }).catch(semConexao);
  }

  function formularioAberto(sim) {
    $('#fechado').hidden = sim;
    var f = $('#pedido');
    Array.prototype.forEach.call(f.elements, function (x) { x.disabled = !sim; });
  }

  /* ══════════════ consultar vagas ══════════════ */
  function consultar(e) {
    e.preventDefault();
    var f = e.target, res = $('#resposta');
    var ent = f.entrada.value, sai = f.saida.value;
    res.textContent = '';
    if (!ent || !sai) { res.appendChild(caixaResposta(false, 'Escolha as datas de entrada e de saída.')); return; }
    var btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Consultando…';
    chamar('vagas?entrada=' + ent + '&saida=' + sai + '&pessoas=' + f.pessoas.value).then(function (r) {
      res.textContent = '';
      if (!r.ok) { res.appendChild(caixaResposta(false, r.mensagem)); return; }
      var d = r.dado;
      var cx = caixaResposta(d.temVaga, d.temVaga ? 'Há vaga de ' + br(d.entrada) + ' a ' + br(d.saida) : 'Sem vaga nessas datas', r.mensagem);
      if (d.tipos && d.tipos.length) {
        cx.appendChild(el('ul', {}, d.tipos.map(function (t) {
          return el('li', { texto: t.tipo + ' (até ' + t.pessoas + ')' + (t.nivel === 'poucas' ? ': poucas vagas' : '') });
        })));
      }
      var ac = el('div', { classe: 'acoes' });
      if (d.temVaga) {
        var b = el('a', { classe: 'btn btn-ouro', href: '#solicitar', texto: 'Solicitar estas datas' });
        b.addEventListener('click', function () {
          var p = $('#pedido'); p.dataChegada.value = d.entrada; p.dataSaida.value = d.saida; p.qtd.value = d.pessoas;
          setTimeout(function () { p.nome.focus({ preventScroll: true }); }, 600);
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
  function caixaResposta(sim, titulo, texto) {
    return el('div', { classe: 'r ' + (sim ? 'sim' : 'nao') }, [el('strong', { texto: titulo }), texto ? el('p', { texto: texto }) : null]);
  }

  /* ══════════════ solicitar vaga ══════════════ */
  function enviarPedido(e) {
    e.preventDefault();
    var f = e.target, erro = $('#pedido-erro'); erro.textContent = '';
    Array.prototype.forEach.call(f.querySelectorAll('[aria-invalid]'), function (c) { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); });
    var d = {};
    ['nome', 'patenteNome', 'om', 'doc', 'tel', 'email', 'dataChegada', 'dataSaida', 'qtd', 'prioridade', 'obs']
      .forEach(function (k) { d[k] = (f[k].value || '').trim(); });
    if (d.nome.length < 3) return falha(f.nome, 'Informe o nome completo.');
    if (!d.doc) return falha(f.doc, 'Informe o CPF ou a identidade militar.');
    if (d.tel.replace(/\D/g, '').length < 10) return falha(f.tel, 'Informe o telefone com DDD.');
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(d.email)) return falha(f.email, 'Informe um e-mail válido — é com ele que você entra na Minha área.');
    if (!d.dataChegada || !d.dataSaida) return falha(f.dataChegada, 'Informe as datas de entrada e de saída.');
    if (!d.prioridade) return falha(f.prioridade, 'Escolha o motivo da hospedagem.');
    d.qtd = parseInt(d.qtd, 10) || 1;
    var btn = $('#pedido-btn'); btn.disabled = true; btn.textContent = 'Enviando…';
    chamar('pedido', d).then(function (r) {
      if (!r.ok) { erro.textContent = r.mensagem; return; }
      var prot = r.dado.protocolo;
      var rec = el('div', { classe: 'recibo', role: 'status' }, [
        el('strong', { texto: 'Solicitação enviada à recepção' }),
        el('p', { texto: 'Guarde o protocolo. A central responde pelo telefone ou e-mail informado.' }),
        el('span', { classe: 'protocolo', texto: prot }),
        el('p', { texto: 'Acompanhe na Minha área com ' + d.email + ' e o seu documento.' })]);
      var ir = el('a', { classe: 'btn btn-ouro com-espaco', href: '#minha-area', texto: 'Abrir a Minha área' });
      ir.addEventListener('click', function () { var a = $('#entrar'); a.email.value = d.email; a.doc.value = d.doc; });
      rec.appendChild(ir);
      rec.tabIndex = -1;
      f.replaceWith(rec);
      rec.focus();
      toast('Solicitação enviada. Protocolo ' + prot + '.');
    }).catch(function () {
      erro.textContent = 'A recepção não respondeu agora e o pedido não foi enviado. Tente de novo em instantes ou ligue ' + (H.telefone || 'para a recepção') + '.';
    }).then(function () { btn.disabled = false; btn.textContent = 'Enviar solicitação'; });
  }
  function falha(campo, msg) {
    $('#pedido-erro').textContent = msg;
    campo.setAttribute('aria-invalid', 'true'); campo.setAttribute('aria-describedby', 'pedido-erro');
    campo.focus(); return false;
  }

  /* ══════════════ Minha área: entrar com o e-mail ══════════════ */
  var COR = { pendente: '#c8a13a', aprovada: '#4f8a3a', rejeitada: '#a8452c', cancelada: '#6a7465', canceladaPeloHospede: '#6a7465' };
  var NOME_ST = { pendente: 'Em análise', aprovada: 'Reserva aprovada', rejeitada: 'Não aprovada', cancelada: 'Cancelado', canceladaPeloHospede: 'Cancelada por você' };
  var LOGIN = null;

  function entrar(e) {
    if (e) e.preventDefault();
    var f = $('#entrar'), erro = $('#entrar-erro'); erro.textContent = '';
    var cred = { email: f.email.value.trim(), doc: f.doc.value.trim() };
    if (!cred.email || !cred.doc) { erro.textContent = 'Informe o e-mail e o documento usados no pedido.'; return; }
    var b = f.querySelector('button'); b.disabled = true;
    chamar('area', cred).then(function (r) {
      if (!r.ok) { erro.textContent = r.mensagem; return; }
      LOGIN = cred; mostrarArea(r.dado);
    }).catch(function () { erro.textContent = 'A recepção não respondeu agora. Tente de novo em instantes.'; })
      .then(function () { b.disabled = false; });
  }

  function mostrarArea(d) {
    var m = $('#meus'); m.textContent = ''; m.hidden = false; $('#entrar').hidden = true;
    var sair = el('button', { type: 'button', classe: 'btn btn-linha', texto: 'Sair' });
    sair.addEventListener('click', function () { LOGIN = null; m.hidden = true; $('#entrar').hidden = false; $('#entrar').doc.value = ''; $('#entrar').email.focus(); });
    m.appendChild(el('div', { classe: 'linha1' },
      [el('p', { classe: 'ola', tabindex: '-1', texto: 'Olá' + (d.nome ? ', ' + d.nome : '') + '. Seus pedidos:' }), sair]));
    d.pedidos.forEach(function (p) {
      var it = el('article', { classe: 'pedido-item' }, [
        el('div', { classe: 'linha1' }, [el('code', { texto: p.protocolo }), el('span', { classe: 'st', texto: NOME_ST[p.status] || p.status })]),
        el('p', { texto: 'De ' + br(p.dataChegada) + ' a ' + br(p.dataSaida) + ', ' + p.qtd + (p.qtd > 1 ? ' pessoas' : ' pessoa') + '. Pedido em ' + br(p.quando) + '.' }),
        p.motivo ? el('p', { texto: 'Resposta da central: ' + p.motivo }) : null]);
      it.style.setProperty('--st', COR[p.status] || '#6a7465');
      if (p.podeCancelar) {
        var c = el('button', { type: 'button', classe: 'btn btn-linha cancelar', texto: 'Cancelar este pedido' });
        c.addEventListener('click', function () {
          if (!window.confirm('Cancelar o pedido ' + p.protocolo + '? A vaga volta para quem precisa.')) return;
          c.disabled = true;
          chamar('cancelar', { protocolo: p.protocolo, doc: LOGIN.doc }).then(function (r) {
            toast(r.mensagem || (r.ok ? 'Cancelado.' : 'Não foi possível cancelar.'));
            entrar();
          }).catch(function () { c.disabled = false; toast('A recepção não respondeu agora. Tente de novo.'); });
        });
        it.appendChild(c);
      }
      m.appendChild(it);
    });
    var ola = m.querySelector('.ola'); if (ola) ola.focus();
  }

  /* ══════════════ topo, menu e tema ══════════════ */
  function interface_() {
    var topo = $('#topo');
    var rolar = function () { topo.classList.toggle('solido', window.scrollY > 24); };
    window.addEventListener('scroll', rolar, { passive: true }); rolar();
    var burger = $('#burger'), menu = $('#menu');
    burger.addEventListener('click', function () {
      var ab = menu.classList.toggle('aberto'); burger.setAttribute('aria-expanded', ab);
      burger.setAttribute('aria-label', ab ? 'Fechar o menu' : 'Abrir o menu');
    });
    var fechar = function (voltar) {
      menu.classList.remove('aberto'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Abrir o menu');
      if (voltar) burger.focus();
    };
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

    /* datas padrão: amanhã e depois de amanhã; mínimo hoje */
    var f = $('#busca'), p = $('#pedido');
    [f.entrada, f.saida, p.dataChegada, p.dataSaida].forEach(function (i) { i.min = iso(hoje); });
    f.entrada.value = iso(mais(hoje, 1)); f.saida.value = iso(mais(hoje, 3));
    f.entrada.addEventListener('change', function () {
      if (f.saida.value <= f.entrada.value) f.saida.value = iso(mais(deIso(f.entrada.value), 1));
    });
    f.addEventListener('submit', consultar);
    p.addEventListener('submit', enviarPedido);
    $('#entrar').addEventListener('submit', entrar);
  }

  fixo();
  interface_();
  desenharQuadro(null);
  conectar();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
