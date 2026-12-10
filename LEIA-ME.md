# Central de treino

App de celular de treino: treino do dia, medalhas, níveis, medidas, evolução, alimentação, fotos e perfil.

- Site: https://yasmincarreiraugc.github.io/meu-controle/ (o link antigo central-de-treino.html redireciona).
- Um arquivo só: `index.html` (mais `sw.js`, `manifest.webmanifest` e ícones).
- Login obrigatório, banco SÓ do app: Supabase ziqbpdimqmtwctiazeyw (conta do hotmail, separada do painel).
  Criar conta ligado (`CADASTRO_ABERTO = true`), sem confirmação por e-mail (mailer_autoconfirm).
  Recuperar senha usa o e-mail padrão do Supabase, que só entrega para membros da organização: para outras pessoas, configurar SMTP próprio.
- Dados: tabela `ctl_central_treino` (estado por pessoa) e bucket privado `treino-fotos`. Rodar `sql/01_central_treino.sql` uma vez.
- Cópia local por usuário em localStorage (`central_treino_v1:<uid>`), fotos em IndexedDB. Mescla item a item pelo mais recente.
- Publicar: commit e push na branch main (GitHub Pages).
