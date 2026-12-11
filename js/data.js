/* Dados REAIS extraídos do jogo Arrancada 3D v4.2 (CARSPEC + tabela de motores do ECU). */
window.CARROS = [
 {id:'chevette',nome:'Chevrolet Chevette GP',tag:'Clássico nacional',preco:32000,cv:73,cil:4,disp:1.6,tanque:52,massa:880,rpm:8000,asp:'Aspirado'},
 {id:'voyage',nome:'VW Voyage GL 1.8',tag:'Sedã nacional',preco:45000,cv:99,cil:4,disp:1.8,tanque:55,massa:1020,rpm:7800,asp:'Aspirado'},
 {id:'p206',nome:'Peugeot 206 Rallye (2004)',tag:'Hatch francês leve e arisco',preco:68000,cv:110,cil:4,disp:1.6,tanque:50,massa:980,rpm:7800,asp:'Aspirado'},
 {id:'civic',nome:'Honda Civic Type R EK9 (2000)',tag:'Hatch japonês de alta rotação',preco:150000,cv:185,cil:4,disp:1.6,tanque:50,massa:1070,rpm:8600,asp:'Aspirado'},
 {id:'a3',nome:'Audi A3 Sedan 35 TFSI (2021)',tag:'Sedã premium turbo',preco:235000,cv:150,cil:4,disp:1.4,tanque:50,massa:1320,rpm:6600,asp:'Aspirado'},
 {id:'z370',nome:'Nissan 370Z (2013)',tag:'Cupê esportivo V6',preco:290000,cv:328,cil:6,disp:3.7,tanque:72,massa:1500,rpm:7500,asp:'Aspirado'},
 {id:'r35',nome:'Nissan GT-R R35',tag:'Godzilla biturbo',preco:880000,cv:480,cil:6,disp:3.8,tanque:74,massa:1740,rpm:7000,asp:'Biturbo de fábrica'},
 {id:'m517',nome:'BMW M5 (2017)',tag:'Sedã V8 biturbo F90',preco:1250000,cv:625,cil:8,disp:4.4,tanque:68,massa:1850,rpm:7100,asp:'Biturbo de fábrica'},
 {id:'gtrn',nome:'Nissan GT-R Nismo (2020)',tag:'Godzilla afinado de fábrica',preco:1450000,cv:600,cil:6,disp:3.8,tanque:74,massa:1720,rpm:7100,asp:'Biturbo de fábrica'},
 {id:'r8',nome:'Audi R8 V10 GT RWD (2023)',tag:'Esportivo V10 aspirado',preco:1650000,cv:570,cil:10,disp:5.2,tanque:83,massa:1580,rpm:8700,asp:'Aspirado'},
 {id:'lambo',nome:'Lamborghini Aventador',tag:'Supercarro V12',preco:2400000,cv:700,cil:12,disp:6.5,tanque:90,massa:1650,rpm:8500,asp:'Aspirado'},
 {id:'divo',nome:'Bugatti Divo (2019)',tag:'Hipercarro 1.500 cv quad-turbo',preco:5900000,cv:1500,cil:16,disp:8.0,tanque:100,massa:1976,rpm:7000,asp:'Turbo de fábrica'}
];

/* Abas da central FuelTech FT600 do jogo, com o texto fiel ao que cada aba faz. */
window.FT_ABAS = [
 {k:'painel',nome:'Painel',img:'img/ft/painel.jpg',
  t:'Painel em tempo real',
  p:'A tela principal mostra tudo o que o motor está fazendo, ao vivo. Com o carro parado você acelera em ponto morto (botão “Segure para acelerar”) e acompanha o gráfico. Tudo o que você programa vale na pista.',
  itens:['Rotação (RPM) com barra e limitador','Turbo em bar','Mistura (AFR) e Lambda','Temperatura do motor em °C','Potência (cv) e Torque (N·m)','Bicos injetores (duty %)','Avanço de ignição em graus','Combustível no tanque (L), Consumo (L/100 km) e Saúde do motor (%)','Gráfico em tempo real: RPM, Turbo, Lambda e Acelerador']},
 {k:'comb',nome:'Combustível',img:'img/ft/comb.jpg',
  t:'Mapa de combustível',
  p:'Tabela com o tempo de abertura dos bicos (em ms) para cada rotação (colunas) e pressão no coletor (linhas). Mais ms = mais combustível = mistura mais rica. A cor de cada célula mostra o lambda que ela entrega, e o quadrado preto marca onde o motor está agora.',
  itens:['Cores: muito rica, rica, ideal para potência (λ 0,84–0,96), estequiométrico, pobre e perigosa','Seleção de várias células e ajuste por bloco','Troca Gasolina ⇄ Etanol (a central recalcula os mapas; o etanol pede ~50% mais combustível)','Trim global de combustível de −30% a +30%']},
 {k:'ign',nome:'Ignição',img:'img/ft/ign.jpg',
  t:'Mapa de ignição',
  p:'Avanço em graus antes do ponto morto. Avanço demais causa detonação e destrói pistões; de menos perde potência. A cor mostra a margem até a detonação, considerando a mistura que você programou.',
  itens:['Verde = seguro, amarelo = no limite, vermelho = detonando e perdendo saúde do motor','Edição por célula ou por seleção, com desfazer','Interage com o mapa de combustível: mistura pobre reduz a margem']},
 {k:'turbo',nome:'Turbo',img:'img/ft/turbo.jpg',
  t:'Pressão do turbo (bar)',
  p:'Defina a pressão alvo por rotação. A linha amarela mostra o que o turbo instalado realmente consegue soprar; alvo acima dela não adianta. Turbos maiores acordam mais tarde.',
  itens:['Gráfico de pressão por faixa de rotação, com ajustes + e −','Kits de turbo pequeno, médio e grande para carros aspirados (a instalação também troca os bicos e recalcula o mapa)','Pressão por marcha, para o carro não patinar nas marchas baixas','Proteções: corte por pressão máxima, por mistura pobre e alerta de temperatura']},
 {k:'larg',nome:'Largada',img:'img/ft/larg.jpg',
  t:'Controle de largada (launch control)',
  p:'Segura a rotação escolhida enquanto você acelera na fila, deixa o turbo cheio e larga quando a luz fica verde. Com o launch ligado o carro também não queima a largada.',
  itens:['Rotação de largada','Pressão do turbo na largada','Retardo de ignição (faz o turbo encher)','Desliga acima de uma velocidade escolhida']},
 {k:'motor',nome:'Motor',img:'img/ft/motor.jpg',
  t:'Rotação, resposta e oficina',
  p:'Ajustes gerais do motor e da central, além de revisão e abastecimento.',
  itens:['Marcha lenta, limitador e rotação de troca (câmbio automático)','Tipo de corte: Ignição (estoura no escapamento), Injeção ou Progressivo','Resposta do acelerador eletrônico','Mostrar ou esconder o painel FuelTech durante a direção','Revisão do motor (devolve 100% de saúde) e Abastecer']},
 {k:'dyno',nome:'Dinamômetro',img:'img/ft/dyno.jpg',
  t:'Dinamômetro',
  p:'Roda o motor em carga e desenha a curva de potência (vermelha) e torque (amarela) do seu acerto atual. As linhas tracejadas cinzas são as do carro original; uma faixa colorida mostra a mistura em cada rotação.',
  itens:['Pico de potência (cv) e torque (N·m) com a rotação em que ocorrem','Comparação direta com o original do carro']},
 {k:'mapas',nome:'Mapas',img:'img/ft/mapas.jpg',
  t:'Mapas salvos, prontos e compartilhamento',
  p:'Guarde seus acertos, volte a um mapa anterior ou use mapas prontos.',
  itens:['Salvar, carregar, renomear e excluir mapas por carro','Mapas prontos: Original, Econômico, Esportivo e Arrancada','Exportar o mapa como texto e importar o de outro jogador (só vale para o mesmo carro)']}
];

window.FT_GLOSSARIO = [
 ['RPM','Rotações por minuto do motor. O limitador corta a injeção ou a ignição quando você chega ao valor programado.'],
 ['Turbo / BAR','Pressão que o turbo sopra no motor. 1,00 bar ≈ uma atmosfera acima da pressão ambiente. Mais pressão = mais potência, e mais risco se passar do limite seguro do kit.'],
 ['MAP','Pressão no coletor de admissão (negativa em marcha lenta, positiva com turbo). É o eixo vertical dos mapas.'],
 ['AFR (mistura)','Quantidade de ar para cada parte de combustível. Na gasolina, 14,7:1 é a mistura ideal; mais baixo é mais rica (mais potência, mais combustível).'],
 ['Lambda (λ)','O mesmo que o AFR, mas normalizado: 1,00 é a mistura ideal. Abaixo de 1 é rica, acima é pobre. Para potência, o jogo considera ideal entre 0,84 e 0,96.'],
 ['Temperatura','Temperatura do motor em °C. Mistura pobre, avanço excessivo e pressão alta aquecem e geram alerta.'],
 ['Potência e torque','Potência em cv e torque em N·m, calculados em tempo real e na curva do dinamômetro.'],
 ['Bicos injetores (duty)','Percentual de tempo que o bico fica aberto. Perto de 100% o bico não dá mais conta; por isso existem bicos de 440, 650, 1000 e 1600 cc/min na loja.'],
 ['Avanço de ignição','Quantos graus antes do ponto morto a faísca é disparada. Mais avanço rende potência até chegar à detonação.'],
 ['Combustível e consumo','Litros no tanque e consumo em L/100 km. No jogo o tanque esvazia mais rápido que na vida real, para o consumo pesar nas arrancadas.'],
 ['Saúde do motor','Detonação, mistura pobre, pressão acima da segura e rotação excessiva gastam a saúde e tiram potência. A revisão devolve 100%.']
];
