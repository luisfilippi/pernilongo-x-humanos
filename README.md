# Pernilongo x Humanos

Jogo 3D de navegador em estilo chibi, multiplayer e com bots, em que você vive a vida de um mosquito ou tenta acabar com ela.

![A praça ao entardecer](capa.jpg)

![À noite, os morcegos saem para caçar](noite.jpg)

## Como funciona

- **Mosquito:** nasça larva na água parada, fuja do peixe, crie asas, beba sangue e bote ovos. Cada vida dá mutações pelo sangue e pelas missões, e os filhotes herdam **uma** delas para sempre. Junte as 20 passivas. Se morrer sem botar ovos, volta do zero.
- **Humano:** tapa, raquete elétrica, inseticida e chinelo de arremesso. Ganhe pontos para escolher melhorias e jogue fora a água parada para matar as larvas.
- **Mosquito da dengue:** 4% de chance ao nascer, com habilidades raras.
- **Predadores:** sapo, aranha, lagartixa, libélula, morcego (à noite) e gato. Eles piscam em vermelho antes do bote.
- **Bairro vivo:** dia e noite, carros, vira-lata caramelo, passarinhos e acontecimentos: temporal, carro do fumacê, apagão, agente de saúde e festa na praça.

## Controles

| | Mosquito | Humano |
|---|---|---|
| WASD e mouse | voar ou andar na parede | andar e olhar |
| Clique | sugar, néctar, ovos (também E) | bater |
| Espaço / C | subir e decolar / descer | pular |
| Shift | impulso | correr |
| F | | tapa em si mesmo |
| 1 a 4 | | trocar de arma |
| E | sugar, néctar, ovos | jogar a água fora |
| Esc / M | pausa / som | pausa / som |

No celular, encoste o polegar para a rodinha de movimento aparecer, arraste do outro lado para olhar e use os botões. Sensibilidade, tamanho e modo canhoto ficam na pausa.

## Vila do Zum

As setas do menu alternam entre 32 moradores. A escolha fica salva neste navegador. A música começa depois da primeira interação. Use o botão de música no menu ou na pausa para silenciar só a trilha. O controle geral de som também afeta a música.

## Rodar

Não tem build. Sirva a pasta e abra no navegador:

```
python3 -m http.server 8000
```

Hospedado fora do Claude, o jogo roda com bots. O multiplayer usa a sala ao vivo dos artifacts (`rede.js`); para outro servidor, troque `conectaLobby` e `entraSala`.

## Arquivos

- `dados.js`: passivas, missões, melhorias, eventos, mapa e balanceamento
- `luz.js`: materiais, céu, ciclo do dia e efeitos de imagem
- `mundo.js`, `vida.js`: cenário, colisão, vegetação, clima e carros
- `atores.js`, `bichos.js` e `chibi.js` montam as personagens, os acessórios e as animações a partir de `ossos.json`. As malhas são construídas no navegador e compartilhadas por visual.
- `inimigos.js`, `bots.js`: inteligência dos predadores e dos bots
- `rede.js`: multiplayer
- `som.js` cuida dos efeitos em 3D. `trilha.js` alterna entre os quatro MP3 locais. Fontes e licenças em [CREDITOS.md](CREDITOS.md).
- `jogo.js`: regras, controles, câmera e interface
- `ossos.json` e `modelos.json` (malhas antigas, fora do carregamento), `luz.json` e `tex/` são arquivos gerados por `ferramentas/esculpir.py`, `ferramentas/assar.py` e `ferramentas/texturas.py`. Rode `assar.py` sempre que mudar o mapa.
