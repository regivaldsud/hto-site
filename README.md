<div align="center">

# HOTEL DE TRÂNSITO — SITE

**Site público do Hotel de Trânsito do Exército em Manaus, ligado ao sistema HTO.**

</div>

<div align="justify">

## 1 O QUE É

Este repositório contém o site público do Hotel de Trânsito, voltado ao hóspede. A página apresenta o hotel e se comunica com o sistema HTO para mostrar as vagas ao vivo, receber solicitações de vaga e permitir que o hóspede acompanhe o próprio pedido.

O site é feito em HTML, CSS e JavaScript puros, sem biblioteca, sem rastreador e com fontes locais, e é publicado pelo GitHub Pages. A identidade visual remete ao Encontro das Águas, em Manaus.

## 2 O QUE FAZ

- **Apresentação do hotel**: apartamentos, planta, diárias e localização.
- **Vagas ao vivo**: painel com a situação de hoje, a próxima noite com vaga, as noites com vaga em 30 dias e as próximas 14 noites, além de calendário de 90 dias, atualizados a cada minuto.
- **Solicitação de vaga**: formulário com resumo e estimativa de valor durante o preenchimento; o pedido entra no HTO em Reservas → Pré-reservas, marcado como vindo do site.
- **Minha área**: acesso com e-mail e documento, linha do tempo do pedido atualizada automaticamente e cancelamento.
- **E-mail automático**: o hóspede recebe aviso quando o pedido chega e quando é decidido, se o hotel ativou o envio no HTO.
- **Funcionamento sem o hotel no ar**: sem a porta pública ligada, o site continua disponível e informa que a recepção está fora do ar.
- **Aplicativo instalável**: manifesto e *service worker* para uso como aplicativo.

## 3 TELAS

<p align="center"><b>Figura 1 – Tela inicial</b></p>
<p align="center"><img src="docs/telas/01-tela-inicial.png" width="900" alt="Tela inicial"></p>
<p align="center"><sub>Fonte: captura de tela do HOTEL DE TRÂNSITO — SITE (2026).</sub></p>

## 4 COMO INSTALAR

Não há instalação para o hóspede. O site está disponível em <https://regivaldsud.github.io/hto-site/>.

Para que as vagas, o pedido e a Minha área funcionem pela internet, a porta pública precisa estar ligada no computador do hotel:

1. Na conta do Tailscale, liberar o recurso **Funnel** (uma vez; instruções em `entrega\scripts\formulario-na-internet.ps1` do HTO).
2. No Menu Iniciar, em HTO - Ferramentas, usar *Formulário na internet*, que publica só `/solicitar` na porta 10000.
3. No HTO, a Administração abre o formulário (Reservas → Pré-reservas → Ajustar) para o site aceitar pedidos. Vagas e Minha área funcionam mesmo com o formulário fechado.

## 5 COMO USAR

1. Abrir o endereço do site e consultar as vagas no painel ou no calendário.
2. Preencher a solicitação de vaga e conferir o resumo antes de enviar.
3. Acompanhar o pedido na **Minha área**, com o e-mail e o documento informados.

## 6 DADOS E SEGURANÇA

O site não guarda dados. O motor do HTO responde somente ao endereço do site (`site_origens` no HTO) e as rotas não devolvem nome de hóspede, quarto, documento nem conta: a vaga é informada por tipo de quarto e em faixas (livre, poucas, lotado). As regras do pedido, os limites contra abuso e a conferência do documento são os mesmos do formulário público do HTO, comprovados a cada versão pela suíte `python/tests/site_publico.py`. A página aplica política de segurança de conteúdo (CSP), não carrega recursos de terceiros e não monta HTML com texto recebido.

## 7 DESENVOLVIMENTO

Somente `hotel-dados.js` deve ser editado: endereço, telefone, WhatsApp, e-mail, diárias, planta e o endereço da API (`api`). O fluxo é: site (GitHub Pages) → porta pública do Tailscale (Funnel) → motor do HTO, rotas `/solicitar/api/…`.

```powershell
python conferir_dados.py                 # lista o que falta e confere a segurança da página
python conferir_dados.py --ajustar-csp   # grava o endereço novo da API na CSP (index.html e _headers)
```

Ver no computador:

```powershell
python -m http.server 8792 --bind 127.0.0.1 --directory site-hospede
```

Para falar com um HTO de teste: `http://127.0.0.1:8792/?api=http://127.0.0.1:<porta>/solicitar/api/` (o parâmetro `?api=` só aceita endereços do próprio computador) e o motor com `HTO_SITE_ORIGENS=http://127.0.0.1:8792`.

Publicar (copia a pasta `site-hospede` do HTO para este repositório, ramo `main`); ao mudar o site, trocar também a `VERSAO` em `sw.js`:

```powershell
powershell -ExecutionPolicy Bypass -File site-hospede\publicar-site.ps1
```

Para levar o site ao Cloudflare, seguir `cloudflare/LEIA-ME.md` no código do HTO. O sistema do hotel está no repositório `HTO-CONTROLE-DE-HOTEL`.

</div>

---

<div align="center"><sub>Família SIGER — abre e atualiza pelo SIGERALL.</sub></div>
