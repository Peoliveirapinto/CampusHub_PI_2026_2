package org.example.backend.dto.pedidomatch;

import org.example.backend.dto.perfil.PerfilRespostaDTO;
import org.example.backend.model.enums.StatusPedidoMatch;

import java.time.LocalDateTime;
import java.util.UUID;

public record PedidoMatchRespostaDTO(
        UUID id,
        PerfilRespostaDTO remetente,
        PerfilRespostaDTO destinatario,
        StatusPedidoMatch status,
        LocalDateTime criadoEm
) {}