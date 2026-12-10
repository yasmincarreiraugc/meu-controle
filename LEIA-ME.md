# Central de treino

App de celular de treino: treino do dia, medalhas, níveis, medidas, evolução, alimentação, fotos e perfil.

- Site: https://yasmincarreiraugc.github.io/meu-controle/ (o link antigo central-de-treino.html redireciona).
- Um arquivo só: `index.html` (mais `sw.js`, `manifest.webmanifest` e ícones).
- Login obrigatório (Supabase kiajlqrkyfnkwwkomwyw, mesmo login do painel). Criar conta está DESLIGADO
  (`CADASTRO_ABERTO = false`) porque as tabelas do painel liberam acesso a qualquer usuário logado.
  Para abrir para outras pessoas: usar um projeto Supabase só do app.
- Dados: tabela `ctl_central_treino` (estado por pessoa) e bucket privado `treino-fotos`. Rodar `sql/01_central_treino.sql` uma vez.
- Cópia local por usuário em localStorage (`central_treino_v1:<uid>`), fotos em IndexedDB. Mescla item a item pelo mais recente.
- Publicar: commit e push na branch main (GitHub Pages).
