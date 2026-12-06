-- Sistemas prontos (Fase 6c, pedido do autor em 2026-12-06): D&D 5ª edição (SRD 5.1),
-- Ordem Paranormal e Chamado de Cthulhu (7ª edição). Como o oficial, não têm dono e
-- ninguém edita (key preenchida); todos podem usar numa mesa ou fazer uma cópia.
-- Usam só os campos próprios (sem as partes da ficha do RPG Maker) e a Vida da peça
-- vem do recurso "Pontos de Vida".

INSERT INTO "RpgSystem" ("key", "name", "description", "rules", "testRule", "quickRolls", "sheetFields", "baseParts", "lifeField", "isPublic", "updatedAt")
VALUES (
    'DND5E',
    'D&D 5ª edição (SRD 5.1)',
    'Fantasia heroica no estilo da 5ª edição: seis atributos, perícias com proficiência e testes de 1d20 + modificador contra a CD. Ficha não oficial, feita com o SRD 5.1.',
    '## Como esta ficha funciona no app

**Testes.** Toque num atributo ou perícia na ficha da mesa: o app rola **1d20 + modificador** e o resultado vai para o chat. O Mestre compara o total com a **Classe de Dificuldade (CD)**. 20 natural é Sucesso Crítico e 1 natural é Desastre.

**Atributos.** Guarde o valor (8, 10, 14, 17…). O modificador é calculado sozinho: (valor − 10) ÷ 2, arredondado para baixo. Um 14 dá +2; um 8 dá −1.

**Perícias e resistências.** Cada uma está ligada a um atributo. Na ficha, guarde só o bônus que ela ganha: **0** sem proficiência, o seu **bônus de proficiência** com proficiência e o **dobro** com especialização. O app soma o modificador do atributo dela.

**Vantagem e desvantagem.** Escolha antes de tocar: o app rola 2d20 e fica com o maior (ou o menor).

**Vida.** O recurso **Pontos de Vida** é a barra de Vida da peça na mesa (dano e cura).

**Rolagens rápidas.** Botões no chat para dados de dano, dados de vida, salvaguarda contra a morte e geração de atributos (4d6, descarta o menor).

## Créditos

Este sistema inclui material do System Reference Document 5.1 ("SRD 5.1") da Wizards of the Coast LLC, disponível em https://dnd.wizards.com/resources/systems-reference-document. O SRD 5.1 está licenciado sob a Creative Commons Attribution 4.0 International License, disponível em https://creativecommons.org/licenses/by/4.0/legalcode.

Ficha não oficial: o RPG Maker não é afiliado à Wizards of the Coast. Dungeons & Dragons e D&D são marcas da Wizards of the Coast.',
    'D20_MODIFICADOR',
    '[{"name":"Gerar atributo (4d6)","formula":"4d6kh3"},{"name":"Salvaguarda contra a morte","formula":"1d20"},{"name":"Dado de vida d8","formula":"1d8"},{"name":"Dano 1d4","formula":"1d4"},{"name":"Dano 1d6","formula":"1d6"},{"name":"Dano 1d8","formula":"1d8"},{"name":"Dano 1d10","formula":"1d10"},{"name":"Dano 1d12","formula":"1d12"},{"name":"Dano 2d6","formula":"2d6"}]'::jsonb,
    '[{"id":"classe","label":"Classe","type":"TEXTO"},{"id":"antecedente","label":"Antecedente","type":"TEXTO"},{"id":"alinhamento","label":"Alinhamento","type":"TEXTO"},{"id":"nivel","label":"Nível","type":"NUMERO"},{"id":"prof","label":"Bônus de proficiência","type":"NUMERO"},{"id":"ca","label":"Classe de Armadura","type":"NUMERO"},{"id":"desloc","label":"Deslocamento (m)","type":"NUMERO"},{"id":"pv","label":"Pontos de Vida","type":"RECURSO"},{"id":"dv","label":"Dados de Vida","type":"RECURSO"},{"id":"for","label":"Força","type":"ATRIBUTO"},{"id":"des","label":"Destreza","type":"ATRIBUTO"},{"id":"con","label":"Constituição","type":"ATRIBUTO"},{"id":"int","label":"Inteligência","type":"ATRIBUTO"},{"id":"sab","label":"Sabedoria","type":"ATRIBUTO"},{"id":"car","label":"Carisma","type":"ATRIBUTO"},{"id":"res_for","label":"Resistência de Força","type":"PERICIA","attribute":"for"},{"id":"res_des","label":"Resistência de Destreza","type":"PERICIA","attribute":"des"},{"id":"res_con","label":"Resistência de Constituição","type":"PERICIA","attribute":"con"},{"id":"res_int","label":"Resistência de Inteligência","type":"PERICIA","attribute":"int"},{"id":"res_sab","label":"Resistência de Sabedoria","type":"PERICIA","attribute":"sab"},{"id":"res_car","label":"Resistência de Carisma","type":"PERICIA","attribute":"car"},{"id":"iniciativa","label":"Iniciativa","type":"PERICIA","attribute":"des"},{"id":"acrobacia","label":"Acrobacia","type":"PERICIA","attribute":"des"},{"id":"adestrar","label":"Adestrar Animais","type":"PERICIA","attribute":"sab"},{"id":"arcanismo","label":"Arcanismo","type":"PERICIA","attribute":"int"},{"id":"atletismo","label":"Atletismo","type":"PERICIA","attribute":"for"},{"id":"atuacao","label":"Atuação","type":"PERICIA","attribute":"car"},{"id":"enganacao","label":"Enganação","type":"PERICIA","attribute":"car"},{"id":"furtividade","label":"Furtividade","type":"PERICIA","attribute":"des"},{"id":"historia","label":"História","type":"PERICIA","attribute":"int"},{"id":"intimidacao","label":"Intimidação","type":"PERICIA","attribute":"car"},{"id":"intuicao","label":"Intuição","type":"PERICIA","attribute":"sab"},{"id":"investigacao","label":"Investigação","type":"PERICIA","attribute":"int"},{"id":"medicina","label":"Medicina","type":"PERICIA","attribute":"sab"},{"id":"natureza","label":"Natureza","type":"PERICIA","attribute":"int"},{"id":"percepcao","label":"Percepção","type":"PERICIA","attribute":"sab"},{"id":"persuasao","label":"Persuasão","type":"PERICIA","attribute":"car"},{"id":"prestidigit","label":"Prestidigitação","type":"PERICIA","attribute":"des"},{"id":"religiao","label":"Religião","type":"PERICIA","attribute":"int"},{"id":"sobrevivencia","label":"Sobrevivência","type":"PERICIA","attribute":"sab"}]'::jsonb,
    ARRAY[]::TEXT[],
    'pv',
    true,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RpgSystem" ("key", "name", "description", "rules", "testRule", "quickRolls", "sheetFields", "baseParts", "lifeField", "isPublic", "updatedAt")
VALUES (
    'ORDEM_PARANORMAL',
    'Ordem Paranormal',
    'Investigação e horror paranormal: cinco atributos, NEX, Sanidade e testes em que cada ponto de atributo é um d20 (fica o maior). Ficha não oficial, para jogar com o livro.',
    '## Como esta ficha funciona no app

**Testes.** Toque num atributo ou perícia na ficha da mesa. O app rola **um d20 por ponto do atributo** e fica com o **maior**. Com atributo 0, rola 2d20 e fica com o **menor**. O Mestre compara o resultado com a **DT**.

**Perícias.** Cada perícia está ligada a um atributo. Na ficha, guarde o bônus de treino dela (por exemplo, **0** destreinado, **+5** treinado, **+10** veterano, **+15** expert). O app rola os dados do atributo da perícia e soma esse bônus.

**Vantagem e desvantagem.** Ganhar ou perder dados: a vantagem soma **+1d20** e a desvantagem tira **1d20** do teste.

**Vida, Esforço e Sanidade.** **Pontos de Vida** é a barra de Vida da peça na mesa. **Pontos de Esforço** e **Sanidade** têm − e + na ficha da mesa.

## Créditos

Ficha não oficial, feita para jogar no app. Ordem Paranormal RPG é criação de Rafael Lange (Cellbit), publicado pela Jambô Editora. As regras completas (classes, trilhas, rituais, condições) estão no livro oficial.',
    'D20_DADOS_ATRIBUTO',
    '[{"name":"Dano 1d4","formula":"1d4"},{"name":"Dano 1d6","formula":"1d6"},{"name":"Dano 1d8","formula":"1d8"},{"name":"Dano 1d10","formula":"1d10"},{"name":"Dano 1d12","formula":"1d12"},{"name":"Dano 2d6","formula":"2d6"},{"name":"Dano 2d8","formula":"2d8"}]'::jsonb,
    '[{"id":"classe","label":"Classe","type":"TEXTO"},{"id":"origem","label":"Origem","type":"TEXTO"},{"id":"trilha","label":"Trilha","type":"TEXTO"},{"id":"patente","label":"Patente","type":"TEXTO"},{"id":"nex","label":"NEX (%)","type":"NUMERO"},{"id":"defesa","label":"Defesa","type":"NUMERO"},{"id":"desloc","label":"Deslocamento (m)","type":"NUMERO"},{"id":"pv","label":"Pontos de Vida","type":"RECURSO"},{"id":"pe","label":"Pontos de Esforço","type":"RECURSO"},{"id":"san","label":"Sanidade","type":"RECURSO"},{"id":"agi","label":"Agilidade","type":"ATRIBUTO"},{"id":"for","label":"Força","type":"ATRIBUTO"},{"id":"int","label":"Intelecto","type":"ATRIBUTO"},{"id":"pre","label":"Presença","type":"ATRIBUTO"},{"id":"vig","label":"Vigor","type":"ATRIBUTO"},{"id":"acrobacia","label":"Acrobacia","type":"PERICIA","attribute":"agi"},{"id":"adestramento","label":"Adestramento","type":"PERICIA","attribute":"pre"},{"id":"artes","label":"Artes","type":"PERICIA","attribute":"pre"},{"id":"atletismo","label":"Atletismo","type":"PERICIA","attribute":"for"},{"id":"atualidades","label":"Atualidades","type":"PERICIA","attribute":"int"},{"id":"ciencias","label":"Ciências","type":"PERICIA","attribute":"int"},{"id":"crime","label":"Crime","type":"PERICIA","attribute":"agi"},{"id":"diplomacia","label":"Diplomacia","type":"PERICIA","attribute":"pre"},{"id":"enganacao","label":"Enganação","type":"PERICIA","attribute":"pre"},{"id":"fortitude","label":"Fortitude","type":"PERICIA","attribute":"vig"},{"id":"furtividade","label":"Furtividade","type":"PERICIA","attribute":"agi"},{"id":"iniciativa","label":"Iniciativa","type":"PERICIA","attribute":"agi"},{"id":"intimidacao","label":"Intimidação","type":"PERICIA","attribute":"pre"},{"id":"intuicao","label":"Intuição","type":"PERICIA","attribute":"pre"},{"id":"investigacao","label":"Investigação","type":"PERICIA","attribute":"int"},{"id":"luta","label":"Luta","type":"PERICIA","attribute":"for"},{"id":"medicina","label":"Medicina","type":"PERICIA","attribute":"int"},{"id":"ocultismo","label":"Ocultismo","type":"PERICIA","attribute":"int"},{"id":"percepcao","label":"Percepção","type":"PERICIA","attribute":"pre"},{"id":"pilotagem","label":"Pilotagem","type":"PERICIA","attribute":"agi"},{"id":"pontaria","label":"Pontaria","type":"PERICIA","attribute":"agi"},{"id":"profissao","label":"Profissão","type":"PERICIA","attribute":"int"},{"id":"reflexos","label":"Reflexos","type":"PERICIA","attribute":"agi"},{"id":"religiao","label":"Religião","type":"PERICIA","attribute":"pre"},{"id":"sobrevivencia","label":"Sobrevivência","type":"PERICIA","attribute":"int"},{"id":"tatica","label":"Tática","type":"PERICIA","attribute":"int"},{"id":"tecnologia","label":"Tecnologia","type":"PERICIA","attribute":"int"},{"id":"vontade","label":"Vontade","type":"PERICIA","attribute":"pre"}]'::jsonb,
    ARRAY[]::TEXT[],
    'pv',
    true,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RpgSystem" ("key", "name", "description", "rules", "testRule", "quickRolls", "sheetFields", "baseParts", "lifeField", "isPublic", "updatedAt")
VALUES (
    'CTHULHU7',
    'Chamado de Cthulhu (7ª edição)',
    'Horror cósmico e investigação: características e perícias em porcentagem, testes de 1d100 abaixo do valor (Normal, Bom e Extremo), Sanidade e Sorte. Ficha não oficial, para jogar com o livro.',
    '## Como esta ficha funciona no app

**Testes.** Toque numa característica ou perícia na ficha da mesa: o app rola **1d100**. Tirar o valor ou menos é **sucesso**; até a **metade** é sucesso **Bom** (Difícil) e até um **quinto** é **Extremo**. 1 é Sucesso Crítico e 100 é Desastre.

**Dados de bônus e de penalidade.** Use **Vantagem** (2d100, fica o menor) e **Desvantagem** (2d100, fica o maior).

**Características e perícias.** Guarde os valores em porcentagem, como no livro (por exemplo, FOR 60, Esquivar 35).

**Vida, Magia, Sanidade e Sorte.** **Pontos de Vida** é a barra de Vida da peça na mesa. **Pontos de Magia**, **Sanidade** e **Sorte** têm − e + na ficha da mesa. As rolagens rápidas trazem as perdas de Sanidade mais comuns.

## Créditos

Ficha não oficial, feita para jogar no app. Call of Cthulhu é marca registrada da Chaosium Inc. As regras completas estão no livro oficial.',
    'D100_ABAIXO',
    '[{"name":"Teste de Sanidade","formula":"1d100"},{"name":"Teste de Sorte","formula":"1d100"},{"name":"Perda de Sanidade 1d3","formula":"1d3"},{"name":"Perda de Sanidade 1d6","formula":"1d6"},{"name":"Perda de Sanidade 1d10","formula":"1d10"},{"name":"Característica (3d6)","formula":"3d6"},{"name":"Característica (2d6+6)","formula":"2d6+6"},{"name":"Dano Extra 1d4","formula":"1d4"},{"name":"Briga 1d3","formula":"1d3"}]'::jsonb,
    '[{"id":"dano_extra","label":"Dano Extra","type":"TEXTO"},{"id":"corpo","label":"Corpo","type":"NUMERO"},{"id":"mov","label":"Movimento","type":"NUMERO"},{"id":"pv","label":"Pontos de Vida","type":"RECURSO"},{"id":"pm","label":"Pontos de Magia","type":"RECURSO"},{"id":"san","label":"Sanidade","type":"RECURSO"},{"id":"sorte","label":"Sorte","type":"RECURSO"},{"id":"for","label":"Força (FOR)","type":"ATRIBUTO"},{"id":"con","label":"Constituição (CON)","type":"ATRIBUTO"},{"id":"tam","label":"Tamanho (TAM)","type":"ATRIBUTO"},{"id":"des","label":"Destreza (DES)","type":"ATRIBUTO"},{"id":"apa","label":"Aparência (APA)","type":"ATRIBUTO"},{"id":"int","label":"Inteligência (INT)","type":"ATRIBUTO"},{"id":"pod","label":"Poder (POD)","type":"ATRIBUTO"},{"id":"edu","label":"Educação (EDU)","type":"ATRIBUTO"},{"id":"p1","label":"Antropologia","type":"PERICIA"},{"id":"p2","label":"Arqueologia","type":"PERICIA"},{"id":"p3","label":"Arremessar","type":"PERICIA"},{"id":"p4","label":"Arte e Ofício","type":"PERICIA"},{"id":"p5","label":"Avaliação","type":"PERICIA"},{"id":"p6","label":"Armas de Fogo (Pistolas)","type":"PERICIA"},{"id":"p7","label":"Armas de Fogo (Rifles)","type":"PERICIA"},{"id":"p8","label":"Charme","type":"PERICIA"},{"id":"p9","label":"Chaveiro","type":"PERICIA"},{"id":"p10","label":"Ciência","type":"PERICIA"},{"id":"p11","label":"Consertos Elétricos","type":"PERICIA"},{"id":"p12","label":"Consertos Mecânicos","type":"PERICIA"},{"id":"p13","label":"Contabilidade","type":"PERICIA"},{"id":"p14","label":"Direito","type":"PERICIA"},{"id":"p15","label":"Dirigir Automóveis","type":"PERICIA"},{"id":"p16","label":"Disfarce","type":"PERICIA"},{"id":"p17","label":"Encontrar","type":"PERICIA"},{"id":"p18","label":"Escalar","type":"PERICIA"},{"id":"p19","label":"Escutar","type":"PERICIA"},{"id":"p20","label":"Esquivar","type":"PERICIA"},{"id":"p21","label":"Furtividade","type":"PERICIA"},{"id":"p22","label":"História","type":"PERICIA"},{"id":"p23","label":"Intimidação","type":"PERICIA"},{"id":"p24","label":"Lábia","type":"PERICIA"},{"id":"p25","label":"Língua Nativa","type":"PERICIA"},{"id":"p26","label":"Lutar (Briga)","type":"PERICIA"},{"id":"p27","label":"Medicina","type":"PERICIA"},{"id":"p28","label":"Mitos de Cthulhu","type":"PERICIA"},{"id":"p29","label":"Mundo Natural","type":"PERICIA"},{"id":"p30","label":"Natação","type":"PERICIA"},{"id":"p31","label":"Nível de Crédito","type":"PERICIA"},{"id":"p32","label":"Ocultismo","type":"PERICIA"},{"id":"p33","label":"Outra Língua","type":"PERICIA"},{"id":"p34","label":"Persuasão","type":"PERICIA"},{"id":"p35","label":"Pilotar","type":"PERICIA"},{"id":"p36","label":"Prestidigitação","type":"PERICIA"},{"id":"p37","label":"Primeiros Socorros","type":"PERICIA"},{"id":"p38","label":"Psicanálise","type":"PERICIA"},{"id":"p39","label":"Psicologia","type":"PERICIA"},{"id":"p40","label":"Rastrear","type":"PERICIA"},{"id":"p41","label":"Saltar","type":"PERICIA"},{"id":"p42","label":"Usar Bibliotecas","type":"PERICIA"},{"id":"p43","label":"Navegação","type":"PERICIA"}]'::jsonb,
    ARRAY[]::TEXT[],
    'pv',
    true,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;
