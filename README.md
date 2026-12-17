# Plataforma 13

[**Jogar no navegador**](https://soueufilipejose.github.io/plataforma-13/?v=4) · [Guia e controles](LEIAME.txt)

![Rodoviária de Santa Bruma na noite do último resgate](assets/capa.webp)

São 3h17 em Santa Bruma. A voz dos avisos de embarque atrai os infectados. A única saída é o último ônibus da plataforma 13. Quando o túnel fica sem energia, a fuga continua a pé.

## Escolha seu personagem

![Retratos de Lia, Raul e Nina](originais/retratos.png)

Use as setas ou toque no retrato e confirme com **Enter** ou **Jogar com**. Compare as barras de vida, velocidade e dano. As telas de escolha ignoram comandos durante as transições. Para confirmar uma carta, espere o fim da entrada e faça um novo clique ou toque.

| Sobrevivente | Estilo de jogo |
| --- | --- |
| **Lia** · Técnica de som | Mantenha distância, alinhe os infectados e melhore o raio Eco. |
| **Raul** · Mecânico | Desvie a horda com duas ativações extras da sirene. As cargas amarelas são exclusivas da sirene. As azuis também alimentam o pulso. |
| **Nina** · Mensageira | Use a maior reserva de vida da equipe para lutar de perto com a katana. Mantenha o ataque pressionado para encadear cortes. |

## As duas fases

**Rodoviária** — Sobreviva a cinco ondas de 25 segundos e elimine os inimigos restantes. A progressão usa a dificuldade das antigas ondas 1, 4, 6, 8 e 10. Na última, atraia a investida do Cobrador para uma pilastra e ataque enquanto ele estiver atordoado. A campanha segue automaticamente para a fase 2 com as melhorias, o equipamento, os abates e a pontuação.

**Túnel do Apagão** — Leve uma célula da base até cada painel em qualquer ordem. Permaneça quatro segundos no círculo para desligar a grade correspondente. As descargas também atingem os infectados. Ative os três painéis e escape pelo portão superior direito. Em caso de derrota, você pode repetir só a fase 2.

O atalho **Fase 2 · Túnel** inicia uma partida independente. Lia e Raul começam com Eco e Faísca. Nina começa com a katana e a técnica Flor de aço.

## Combate

Lia e Raul mantêm o Eco e escolhem outra arma depois da segunda onda. **Grave** empurra e atordoa grupos com uma onda de médio alcance. **Faísca** encadeia descargas. **Leque** espalha uma rajada que concentra dano de perto. **Sismo** dispara uma esfera que explode no impacto.

![Leque, Sismo e katana](originais/arsenal.png)

Nina usa a katana durante a campanha inteira. Melhore o alcance, o arco ou a guarda e escolha uma técnica para o último golpe. **Flor de aço** completa um giro, **Aparo** concede proteção temporária e **Seiva** recupera vida ao eliminar um inimigo.

As pernas dos sobreviventes acompanham o deslocamento enquanto os braços giram com a mira. Os quatro tipos de infectado têm movimentos próprios de pernas, braços e tronco. O Disparado e o Cobrador se inclinam antes da investida.

| Ação | Controle |
| --- | --- |
| Andar | WASD ou setas |
| Mirar e atacar | Mouse e botão esquerdo |
| Atrair para a sirene mais próxima da mira | E |
| Usar pulso de defesa | Q |
| Alternar armas com Lia e Raul | 1 e 2 |
| Escolher uma carta disponível | 1 a 4 |
| Pausar ou voltar | Esc |
| Som e tela cheia | M e F |

No celular, arraste o controle esquerdo para andar e o direito para mirar e atacar. Toque no centro do controle direito para usar a mira automática.

## Rodar offline

Em **Code → Download ZIP**, baixe e extraia a pasta. Abra **index.html** no navegador. No Windows, também é possível usar **Plataforma-13.exe**. Esse inicializador contém o jogo e o abre no navegador padrão. O executável não tem assinatura digital. Consulte o [guia](LEIAME.txt) para saber onde a cópia embutida é guardada quando o HTML não está ao lado do programa.

## Desenvolvimento

- [index.html](index.html) reúne o código do jogo, Canvas 2D, Web Audio, imagens e fontes.
- [assets](assets/) e [originais](originais/) contêm os sprites, as ilustrações e as licenças das fontes.
- [elenco.json](elenco.json) guarda o cadastro dos personagens. Após editar, execute `python atualizar_elenco.py` para incorporar os dados e as imagens no HTML.
- [windows](windows/) contém o inicializador e o gerador do executável. No Linux com GCC x86 e GNU binutils com i386pe, use `python3 windows/gerar.py index.html Plataforma-13.exe`.
- [testes.js](testes.js) simula as campanhas, o equipamento, as sirenes e as seis ordens de ativação dos painéis. Execute `node testes.js` na pasta do projeto.
