package org.example.backend.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.example.backend.model.enums.StatusPedidoMatch;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(
        name = "pedido_match",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_pedido_match_remetente_destinatario",
                columnNames = {"remetente_id", "destinatario_id"}
        )
)
public class PedidoMatch {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "remetente_id", nullable = false, foreignKey = @ForeignKey(name = "fk_pedido_match_remetente"))
    private Perfil remetente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "destinatario_id", nullable = false, foreignKey = @ForeignKey(name = "fk_pedido_match_destinatario"))
    private Perfil destinatario;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private StatusPedidoMatch status;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    public PedidoMatch(Perfil remetente, Perfil destinatario) {
        this.remetente = remetente;
        this.destinatario = destinatario;
        this.status = StatusPedidoMatch.PENDENTE;
        this.criadoEm = LocalDateTime.now();
    }
}