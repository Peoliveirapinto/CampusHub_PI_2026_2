package org.example.backend.dto.pedidomatch;

import jakarta.validation.constraints.NotNull;
import org.example.backend.model.enums.StatusPedidoMatch;

public record PedidoMatchAcaoDTO(
        @NotNull(message = "pedido-match.status.obrigatorio") StatusPedidoMatch status
) {}