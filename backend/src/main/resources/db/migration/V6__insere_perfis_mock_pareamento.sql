-- Perfis mock para testes locais da função de match.
-- Senha provisória para login: "password".

INSERT INTO usuario (id, email, senha, role)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'ana.frontend@mock.campushub', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'USER'),
    ('10000000-0000-0000-0000-000000000002', 'bruno.backend@mock.campushub', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'USER'),
    ('10000000-0000-0000-0000-000000000003', 'carla.dados@mock.campushub', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'USER'),
    ('10000000-0000-0000-0000-000000000004', 'diego.design@mock.campushub', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'USER')
ON CONFLICT (email) DO UPDATE
SET role = EXCLUDED.role;

INSERT INTO perfil (
    id, usuario_id, nome, descricao, curso, especializacao,
    ano_de_ingresso, semestre_de_ingresso, disponibilidade, contato, areas_de_interesse
)
VALUES ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Ana Frontend', 'Perfil mock interessado em interfaces web, acessibilidade e aplicações responsivas.', 'ciencia-da-computacao', 'Frontend', 2026, 1, 'Período Matutino (Manhã)', 'ana.mock@campushub.local', 'Desenvolvimento Web/Apps, UI/UX & Design de Produto')
ON CONFLICT (usuario_id) DO UPDATE SET
    nome = EXCLUDED.nome, descricao = EXCLUDED.descricao, curso = EXCLUDED.curso,
    especializacao = EXCLUDED.especializacao, ano_de_ingresso = EXCLUDED.ano_de_ingresso,
    semestre_de_ingresso = EXCLUDED.semestre_de_ingresso, disponibilidade = EXCLUDED.disponibilidade,
    contato = EXCLUDED.contato, areas_de_interesse = EXCLUDED.areas_de_interesse;

INSERT INTO perfil (
    id, usuario_id, nome, descricao, curso, especializacao,
    ano_de_ingresso, semestre_de_ingresso, disponibilidade, contato, areas_de_interesse
)
VALUES ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'Bruno Backend', 'Perfil mock com foco em APIs REST, bancos de dados e arquitetura de serviços.', 'ciencia-da-computacao', 'Backend', 2026, 1, 'Período Noturno (Após 18h/ EAD)', 'bruno.mock@campushub.local', 'Desenvolvimento Web/Apps, Cibersegurança & Redes')
ON CONFLICT (usuario_id) DO UPDATE SET
    nome = EXCLUDED.nome, descricao = EXCLUDED.descricao, curso = EXCLUDED.curso,
    especializacao = EXCLUDED.especializacao, ano_de_ingresso = EXCLUDED.ano_de_ingresso,
    semestre_de_ingresso = EXCLUDED.semestre_de_ingresso, disponibilidade = EXCLUDED.disponibilidade,
    contato = EXCLUDED.contato, areas_de_interesse = EXCLUDED.areas_de_interesse;

INSERT INTO perfil (
    id, usuario_id, nome, descricao, curso, especializacao,
    ano_de_ingresso, semestre_de_ingresso, disponibilidade, contato, areas_de_interesse
)
VALUES ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'Carla Dados', 'Perfil mock interessado em análise de dados, inteligência artificial e Python.', 'ciencia-da-computacao', 'Data Science', 2026, 1, 'Finais de Semana e Horários Livres', 'carla.mock@campushub.local', 'Ciência de Dados & BI, Inteligência Artificial')
ON CONFLICT (usuario_id) DO UPDATE SET
    nome = EXCLUDED.nome, descricao = EXCLUDED.descricao, curso = EXCLUDED.curso,
    especializacao = EXCLUDED.especializacao, ano_de_ingresso = EXCLUDED.ano_de_ingresso,
    semestre_de_ingresso = EXCLUDED.semestre_de_ingresso, disponibilidade = EXCLUDED.disponibilidade,
    contato = EXCLUDED.contato, areas_de_interesse = EXCLUDED.areas_de_interesse;

INSERT INTO perfil (
    id, usuario_id, nome, descricao, curso, especializacao,
    ano_de_ingresso, semestre_de_ingresso, disponibilidade, contato, areas_de_interesse
)
VALUES ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004', 'Diego Design', 'Perfil mock voltado a prototipação, pesquisa com usuários e design de interfaces.', 'design', NULL, 2026, 1, 'Período Vespertino (Tarde)', 'diego.mock@campushub.local', 'UI/UX & Design de Produto, Desenvolvimento Web/Apps')
ON CONFLICT (usuario_id) DO UPDATE SET
    nome = EXCLUDED.nome, descricao = EXCLUDED.descricao, curso = EXCLUDED.curso,
    especializacao = EXCLUDED.especializacao, ano_de_ingresso = EXCLUDED.ano_de_ingresso,
    semestre_de_ingresso = EXCLUDED.semestre_de_ingresso, disponibilidade = EXCLUDED.disponibilidade,
    contato = EXCLUDED.contato, areas_de_interesse = EXCLUDED.areas_de_interesse;
