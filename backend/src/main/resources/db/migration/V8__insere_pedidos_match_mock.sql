-- Perfis fictícios para testar os pedidos de match recebidos.
INSERT INTO usuario (id, email, senha, role)
VALUES
    ('10000000-0000-0000-0000-000000000005', 'gabriel.ferreira@mock.campushub', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'USER'),
    ('10000000-0000-0000-0000-000000000006', 'eduarda.pimento@mock.campushub', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'USER')
ON CONFLICT (email) DO UPDATE
SET role = EXCLUDED.role;

INSERT INTO perfil (
    id, usuario_id, nome, descricao, curso, especializacao,
    ano_de_ingresso, semestre_de_ingresso, disponibilidade, contato, areas_de_interesse
)
VALUES
    (
        '20000000-0000-0000-0000-000000000005',
        '10000000-0000-0000-0000-000000000005',
        'Gabriel Ferreira',
        'Perfil fictício com interesse em desenvolvimento de aplicações e design de interfaces.',
        'engenharia-de-computacao',
        'Desenvolvimento Mobile',
        2024,
        2,
        'Período Matutino (Manhã)',
        'gabriel.mock@campushub.local',
        'Desenvolvimento Web/Apps, UI/UX & Design de Produto'
    ),
    (
        '20000000-0000-0000-0000-000000000006',
        '10000000-0000-0000-0000-000000000006',
        'Eduarda Pimento',
        'Perfil fictício com interesse em ciência de dados e inovação.',
        'ciencia-da-computacao',
        'Ciência de Dados',
        2024,
        2,
        'Período Noturno (Após 18h/ EAD)',
        'eduarda.mock@campushub.local',
        'Ciência de Dados & BI, Gestão, Negócios & Inovação'
    )
ON CONFLICT (usuario_id) DO UPDATE SET
    nome = EXCLUDED.nome,
    descricao = EXCLUDED.descricao,
    curso = EXCLUDED.curso,
    especializacao = EXCLUDED.especializacao,
    ano_de_ingresso = EXCLUDED.ano_de_ingresso,
    semestre_de_ingresso = EXCLUDED.semestre_de_ingresso,
    disponibilidade = EXCLUDED.disponibilidade,
    contato = EXCLUDED.contato,
    areas_de_interesse = EXCLUDED.areas_de_interesse;

INSERT INTO pedido_match (id, remetente_id, destinatario_id, status, criado_em)
SELECT
    gen_random_uuid(),
    remetente.id,
    destinatario.id,
    'PENDENTE',
    CASE
        WHEN remetente.id = '20000000-0000-0000-0000-000000000005'
            THEN CURRENT_TIMESTAMP - INTERVAL '1 hour'
        ELSE CURRENT_TIMESTAMP - INTERVAL '2 hours'
    END
FROM perfil remetente
CROSS JOIN perfil destinatario
WHERE remetente.id IN (
    '20000000-0000-0000-0000-000000000005',
    '20000000-0000-0000-0000-000000000006'
)
AND destinatario.id NOT IN (
    '20000000-0000-0000-0000-000000000005',
    '20000000-0000-0000-0000-000000000006'
)
ON CONFLICT (remetente_id, destinatario_id) DO NOTHING;
