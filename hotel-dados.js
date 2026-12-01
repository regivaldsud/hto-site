/* ──────────────────────────────────────────────────────────────────────
   DADOS DO HOTEL — é o ÚNICO arquivo que se edita para mudar o site.

   O que está preenchido veio do próprio sistema HTO (planta, tarifas e
   regras em vigor em 21/11/2026). O que NÃO veio de lá fica vazio: o
   site esconde o que está vazio e `python conferir_dados.py` avisa o que
   falta antes de publicar. Nada aqui é inventado.

   Se a tarifa, o horário ou a regra mudar no HTO, mude aqui também.
   ────────────────────────────────────────────────────────────────────── */
window.HOTEL = {

  /* ── IDENTIDADE (preencher) ───────────────────────────────────────── */
  nome: 'Hotel de Trânsito',
  sigla: 'HTO',
  organizacao: 'Exército Brasileiro',
  cidade: 'Manaus — AM',
  endereco: 'R. Dr. Dalmir Câmara, 723 — São Jorge — CEP 69033-070',
  telefone: '(92) 99165-3173',
  whatsapp: '',               // só dígitos com 55 + DDD, ex.: '5569900000000'
  email: '',
  horarioRecepcao: 'Recepção 24 horas',
  /* Coordenadas (opcional): mostra um mapa. Ex.: -8.7612, -63.9004 */
  lat: null,
  lng: null,
  /* Como chegar (opcional): frases curtas, uma por item.
     Ex.: 'A 15 min do aeroporto', 'Ponto de táxi em frente' */
  comoChegar: [],

  /* ── HORÁRIOS (iguais aos do HTO: Sistema → Identidade) ───────────── */
  entrada: '14:00',
  saida: '12:00',

  /* ── O PEDIDO DE RESERVA ──────────────────────────────────────────────
     Endereço PÚBLICO do formulário do HTO (Tailscale Funnel, porta 10000).
     Os botões do site levam para lá: o pedido cai direto na fila do
     sistema do hotel. Só funciona depois de ligar o formulário na
     internet (formulario-na-internet.ps1) e de a Administração abri-lo
     no HTO. Termine com "/".                                             */
  urlReserva: 'https://desktop-dtt58hd.tail1bee3e.ts.net:10000/',
  janelaDias: 90,             // "próximos XX dias" — igual a Sistema → Reservas pelo hóspede

  /* ── A CONVERSA COM O APP (4.46.0) ──────────────────────────────────
     O site pergunta as vagas, envia a solicitação e abre a "Minha área"
     falando DIRETO com o HTO do hotel, pela mesma porta pública acima.
     O pedido cai na fila do app (Reservas → Pré-reservas) marcado
     "veio do site". Termine com "/".                                     */
  api: 'https://desktop-dtt58hd.tail1bee3e.ts.net:10000/api/',

  /* ── PLANTA (do HTO: 13 no térreo, 20 no superior) ────────────────── */
  pavimentos: [
    { id: 'terreo',   nome: 'Térreo',   quartos: [
      'casal','casal','casal','casal','casal',
      'casal-solteiro','casal-solteiro','casal-solteiro','casal-solteiro','casal-solteiro',
      'casal','casal-solteiro','casal-solteiro' ] },
    { id: 'superior', nome: 'Superior', quartos: [
      'solteiros3','casal-solteiro','casal-solteiro','casal-solteiro','casal-solteiro','casal-solteiro',
      'casal-2solteiros','casal-solteiro','solteiros3','casal-solteiro','casal-solteiro','casal-solteiro',
      'solteiros2','casal-2solteiros','casal','casal','casal','casal','casal','casal' ] },
  ],
  tipos: {
    'casal':            { nome: 'Casal',                 pessoas: 2, icone: 'bed',   cor: '#d9b95b' },
    'casal-solteiro':   { nome: 'Casal + 1 solteiro',    pessoas: 3, icone: 'bed',   cor: '#6fae4a' },
    'casal-2solteiros': { nome: 'Casal + 2 solteiros',   pessoas: 4, icone: 'users', cor: '#4aa3a2' },
    'solteiros2':       { nome: '2 solteiros',           pessoas: 2, icone: 'bed1',  cor: '#8b7fd1' },
    'solteiros3':       { nome: '3 solteiros',           pessoas: 3, icone: 'bed1',  cor: '#d98a5b' },
  },

  /* ── TARIFAS (do HTO: Sistema → Tarifas). Valores em reais. ───────────
     diaria  = diária do hóspede titular
     dep     = diária de cada acompanhante pagante                        */
  tarifas: [
    { grupo: 'Oficiais-Generais',     diaria: 105,  dep: 26.25, postos: ['General de Exército', 'General de Divisão', 'General de Brigada'] },
    { grupo: 'Oficiais Superiores',   diaria: 95,   dep: 23.75, postos: ['Coronel', 'Tenente-Coronel', 'Major'] },
    { grupo: 'Oficiais Intermediários e Subalternos', diaria: 80, dep: 20, postos: ['Capitão', '1º Tenente', '2º Tenente', 'Aspirante a Oficial'] },
    { grupo: 'Civis',                 diaria: 115,  dep: 28.75, postos: ['Servidor Civil (Exército)', 'Civil convidado'] },
  ],
  petPorSemana: 50,           // por semana começada
  maxDependentes: 5,
  idadeIsenta: 10,            // dependente com menos de 10 anos não paga

  /* ── ESTRUTURA E SERVIÇOS (preencher só o que o hotel realmente tem) ─
     Cada item: { icone, titulo, texto }. Ícones: bed, key, receipt, file,
     shield, clock, pin, phone, chat, building, star, paw, id, calendar.
     Ex.: { icone: 'star', titulo: 'Café da manhã', texto: 'Das 6h às 9h.' } */
  servicos: [
    { icone: 'receipt',  titulo: 'Conta e recibo numerado',  texto: 'O consumo do frigobar entra na sua conta e tudo é pago na saída, com recibo numerado.' },
    { icone: 'file',     titulo: 'Confirmação em PDF',       texto: 'Reserva aprovada gera protocolo próprio e um PDF de confirmação para guardar.' },
    { icone: 'shield',   titulo: 'Seus dados protegidos',    texto: 'A página pública do pedido só escreve na fila: não mostra dado de nenhum hóspede.' },
  ],
};
