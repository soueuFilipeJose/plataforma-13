# Plataforma 13

[**Jogar no navegador**](https://soueufilipejose.github.io/plataforma-13/?v=3) · [Guia e controles](LEIAME.txt)

![Lia diante do ônibus e dos infectados na rodoviária de Santa Bruma](assets/capa.webp)

São 3h17 em Santa Bruma. Lia, técnica de som do terminal, descobre que os infectados seguem a voz dos avisos de embarque. O último ônibus está na plataforma 13. No caminho para fora da cidade, o túnel fica sem energia.

## Escolha seu personagem

![Lia, Raul e Nina em Santa Bruma](originais/retratos.png)

Escolha **Jogar** ou **Fase 2 · Túnel**. Clique no retrato ou use as setas e confirme com **Enter**. As barras mostram os atributos iniciais. O dano de referência é o das armas de Lia.

| Personagem | Profissão | Vida | Velocidade em pixels/s | Dano |
| --- | --- | ---: | ---: | ---: |
| Lia | Técnica de som | 100 | 218 | 100% |
| Raul | Mecânico | 140 | 178 | 90% |
| Nina | Mensageira | 75 | 265 | 110% |

As pernas acompanham o deslocamento, inclusive de lado e de costas. Você pode andar em uma direção e mirar em outra. O personagem escolhido mantém as melhorias ao entrar no túnel.

## Duas fases

- **Rodoviária** — Selecione **Jogar** para começar a campanha. Sobreviva a 13 ondas, elimine o Cobrador e embarque pela porta iluminada. Você leva o equipamento e os pontos para o túnel.
- **Túnel do Apagão** — Leve uma célula da base a cada um dos três painéis. Fique 4 segundos dentro do círculo para ligá-lo e desligar a grade da mesma letra. As grades também atingem os infectados. Ligue os três painéis em qualquer ordem e saia pelo portão superior direito.

Para testar a segunda fase de imediato, use **Fase 2 · Túnel** no menu. Você começa com Eco, Faísca, uma célula e uma melhoria à escolha. Se perder no túnel, pode reiniciar só essa fase.

## Mira e melhorias

Cada personagem segura cada arma com as duas mãos. O braço e o antebraço giram em torno do ombro e do cotovelo. A mira de 360° e o recuo usam a mesma posição que determina o início dos disparos.

| Melhoria | Efeito |
| --- | --- |
| Feixe largo | Aumenta a largura dos raios de Eco e Faísca de 8 para 38 e depois 68 pixels. |
| Ricochete | Até três reflexões em obstáculos internos ou saltos entre infectados. As bordas do mapa absorvem o raio. |
| Perfuração | O raio atravessa mais dois inimigos por nível, até quatro. |
| Sintonia vital | A cada seis abates, você recupera até cinco pontos de vida. |
| Pulso de choque | Triplica o dano do pulso e prolonga o atordoamento dos infectados comuns. |

A primeira melhoria aparece após a onda 1. Ao terminar a onda 2, escolha entre Grave, que empurra grupos em cone, e Faísca, que encadeia descargas. Novas melhorias aparecem após as ondas pares seguintes e nos dois primeiros painéis do túnel.

## Controles

| Ação | Controle |
| --- | --- |
| Mover personagem | WASD ou setas |
| Mirar e disparar | Mouse e botão esquerdo |
| Acionar o alto-falante mais próximo da mira | E |
| Afastar os infectados | Q |
| Alternar entre Eco e a arma especial | 1 e 2 |
| Pausar | Esc |
| Alternar som ou tela cheia | M ou F |

No celular, arraste o controle esquerdo para andar e o direito para mirar e disparar. Mantenha o dedo no centro do controle direito para usar a mira automática.

## Executar offline

Baixe em **Code → Download ZIP**, extraia a pasta e abra `index.html` no navegador. É um jogo de um jogador, em português do Brasil, feito com Canvas 2D e Web Audio. Não há dependências externas para jogar.

## Arquivos

- [index.html](index.html) inclui o código, o estilo, as imagens e as fontes. A classe `Run` controla as regras. As funções `drawGame` e `drawSurvivor` desenham a arena e o personagem.
- [assets](assets/) contém as partes da personagem, os sprites de cada arma, o cenário, os inimigos e as fontes com suas licenças.
- [originais](originais/) reúne as ilustrações e folhas de sprites em PNG.
- [LEIAME.txt](LEIAME.txt) explica a instalação, as mecânicas e a edição dos recursos.
- [elenco.json](elenco.json) reúne os nomes, os atributos e os sprites de cada sobrevivente. Para adicionar outro, siga a seção **Ampliar o elenco** do guia e execute `python atualizar_elenco.py` com Python 3.
- [testes.js](testes.js) verifica atributos, movimento, disparos, quatro campanhas simuladas e as seis ordens de ativação dos painéis. Para executar os testes com Node.js, use `node testes.js`.
