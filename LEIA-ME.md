# Central de treino

App de celular de treino: plano de treino de cada pessoa (escrito ou lido de foto/print/PDF), treino do dia,
medalhas, níveis, medidas, evolução, fotos e perfil.

- Site: https://yasmincarreiraugc.github.io/meu-controle/ (o link antigo central-de-treino.html redireciona).
- Um arquivo só: `index.html` (mais `sw.js`, `manifest.webmanifest` e ícones). Leitura de foto (Tesseract.js 5.1.1)
  e de PDF (pdf.js 3.11.174) carregam do jsDelivr só quando a pessoa usa.
- Banco só do app: Supabase ziqbpdimqmtwctiazeyw (conta do hotmail, separada do painel).
- Liberação (`sql/02_acessos.sql`): conta nova nasce "pendente"; a administradora (tabela ctl_admins) libera/bloqueia
  na aba Perfil. Uma conta = um aparelho por vez (entrar em outro desconecta o anterior e soma em "trocas").
  Os dados só passam pelas funções ctl_ler_estado / ctl_salvar_estado, que conferem isso no servidor.
- Fotos no bucket privado `treino-fotos`, só para contas liberadas e na própria pasta.
- Recuperar senha usa o e-mail padrão do Supabase (só entrega para membros da organização). Para clientes: SMTP próprio.
- Publicar: commit e push na branch main (GitHub Pages).
