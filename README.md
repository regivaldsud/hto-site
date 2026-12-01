# Site do Hotel de Trânsito (HTO)

Site público do hotel: <https://regivaldsud.github.io/hto-site/>.
HTML, CSS e JavaScript puros, sem biblioteca, sem rastreador e com fontes locais.

O que o hóspede faz nele:

- vê os apartamentos, a planta, as diárias e onde fica o hotel;
- consulta as **vagas ao vivo** (quadro dos próximos dias e calendário de 90 dias);
- **solicita a vaga**: o pedido cai direto na fila do app, em Reservas → Pré-reservas, marcado "🌐 veio do site" com o e-mail;
- entra na **Minha área** com o e-mail e o documento do pedido, acompanha a situação e cancela.

## Como o site conversa com o app

```text
hóspede → site (GitHub Pages) → https://<computador>.ts.net:10000/api/…  (Tailscale Funnel)
                                   → motor do HTO, rotas /solicitar/api/…
```

O motor responde só ao endereço do site (`site_origens` no HTO). As rotas não devolvem
nome de hóspede, quarto, documento nem conta: vaga é dita por tipo de quarto e em faixas
(livre, poucas, lotado). As regras do pedido, os freios contra abuso e a conferência do
documento são as mesmas do formulário público do HTO. A suíte `python/tests/site_publico.py`
prova isso a cada versão.

**Para funcionar na internet**, a porta pública precisa estar ligada no computador do hotel:

1. Na conta do Tailscale, liberar o recurso **Funnel** (uma vez; instruções em
   `entrega\scripts\formulario-na-internet.ps1`).
2. Menu Iniciar → HTO - Ferramentas → *Formulário na internet* (publica só `/solicitar`
   na porta 10000; as rotas do site vêm junto).
3. No HTO, a Administração abre o formulário (Reservas → Pré-reservas → Ajustar) para o
   site aceitar pedidos. Vagas e Minha área funcionam mesmo com ele fechado.

Sem a porta pública, o site continua no ar: o quadro avisa "Recepção fora do ar agora" e
indica o telefone.

## O que editar

**Só `hotel-dados.js`**: endereço, telefone, WhatsApp, e-mail, diárias, planta e o
endereço da API (`api`). `python conferir_dados.py` lista o que falta.

## Ver no computador

```powershell
python -m http.server 8792 --bind 127.0.0.1 --directory site-hospede
```

Para falar com um HTO de teste: `http://127.0.0.1:8792/?api=http://127.0.0.1:<porta>/solicitar/api/`
(o `?api=` só aceita endereços do próprio computador) e o motor com
`HTO_SITE_ORIGENS=http://127.0.0.1:8792`.

## Publicar

```powershell
powershell -ExecutionPolicy Bypass -File site-hospede\publicar-site.ps1
```

Copia esta pasta para o repositório público `regivaldsud/hto-site` (GitHub Pages, ramo
`main`). Mudou o site? Troque também a `VERSAO` em `sw.js`.
