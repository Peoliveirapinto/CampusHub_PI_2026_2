CREATE TABLE pedido_match (
    id UUID PRIMARY KEY,
    remetente_id UUID NOT NULL,
    destinatario_id UUID NOT NULL,
    status VARCHAR(20) NOT NULL,
    criado_em TIMESTAMP NOT NULL,
    CONSTRAINT uk_pedido_match_remetente_destinatario UNIQUE (remetente_id, destinatario_id),
    CONSTRAINT ck_pedido_match_perfis_diferentes CHECK (remetente_id <> destinatario_id),
    CONSTRAINT fk_pedido_match_remetente FOREIGN KEY (remetente_id)
        REFERENCES perfil (id) ON DELETE CASCADE,
    CONSTRAINT fk_pedido_match_destinatario FOREIGN KEY (destinatario_id)
        REFERENCES perfil (id) ON DELETE CASCADE
);

CREATE INDEX idx_pedido_match_destinatario_criado_em ON pedido_match (destinatario_id, criado_em DESC);
CREATE INDEX idx_pedido_match_remetente_criado_em ON pedido_match (remetente_id, criado_em DESC);