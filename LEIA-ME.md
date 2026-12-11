# Central de treino

App de celular de treino: plano de treino de cada pessoa (escrito à mão no app), treino do dia,
medalhas, níveis, medidas, evolução, fotos e perfil.

- Site: https://yasmincarreiraugc.github.io/meu-controle/ (o link antigo central-de-treino.html redireciona).
- Um arquivo só: `index.html` (mais `sw.js`, `manifest.webmanifest` e ícones).
- Banco só do app: Supabase ziqbpdimqmtwctiazeyw (conta do hotmail, separada do painel).
- Liberação (`sql/02_acessos.sql`): conta nova nasce "pendente"; a administradora (tabela ctl_admins) libera/bloqueia
  na aba Perfil. Uma conta = um aparelho por vez (entrar em outro desconecta o anterior e soma em "trocas").
  Os dados só passam pelas funções ctl_ler_estado / ctl_salvar_estado, que conferem isso no servidor.
- Fotos no bucket privado `treino-fotos`, só para contas liberadas e na própria pasta.
- Recuperar senha usa o e-mail padrão do Supabase (só entrega para membros da organização). Para clientes: SMTP próprio.
- Publicar: commit e push na branch main (GitHub Pages).
- A cada publicação: trocar `const VERSAO` no index.html (o app aberto mostra "Nova versão disponível") e o `CACHE` do sw.js.

## Biblioteca de exercícios e treinos prontos

- O app já vem com 87 exercícios (`EX_BASE`) e 16 treinos prontos (`PRONTOS_BASE`) no `index.html`.
- O que a administradora cadastra, edita ou tira do ar fica na tabela `ctl_biblioteca` (`sql/03_biblioteca.sql`, já aplicado).
  Uma linha com o mesmo id de um item do código substitui esse item. "Tirar do ar" só marca `ativo = false`: ninguém perde treino.
- Todo mundo liberado lê (`ctl_biblioteca_ler`); só a administradora grava (`ctl_biblioteca_salvar`).
- Na execução, cada série marcada inicia o timer de descanso. Ao concluir, data, duração, séries e cargas
  ficam salvas em `S.exec` (aparecem em Histórico), mesmo se o treino for editado depois.
- Boneco de demonstração: desenhado em SVG no próprio app (`DEMOS` com as posições A e B, `EX_DEMO` liga cada exercício a um movimento).
  Exercício cadastrado pela administradora escolhe o boneco no campo "Boneco que demonstra".
- Treinos prontos podem ser divididos em dias: `dias: [{ nome, emoji, itens }]` vira Treino A, B, C... e `semana: [[dia da semana, treino]]` mostra a sugestão da semana (0 = domingo). O id de cada dia para executar e registrar é `id~0`, `id~1`... Sem `dias`, vale `itens` (um treino só, repetido nos dias da semana). `Copiar para Meus treinos` cria um treino da pessoa para cada dia, já com o dia da semana sugerido.
- Treinos prontos têm `cat` (Em casa, Mulher, Homem, Academia, Barriga e cardio), que são os quadros que rolam para o lado.
- Imagens 3D do bonequinho: as que vêm no app ficam em `ex/` (mapa `EX_IMG`); as que a administradora envia
  pelo "Editar exercício" vão para o bucket público `bib-imagens` (`sql/04_imagens_exercicios.sql`, aplicado; só admin grava).
  Sem imagem, aparece o desenho. Treino escrito à mão acha o exercício pelo nome (`exPorNome`).
