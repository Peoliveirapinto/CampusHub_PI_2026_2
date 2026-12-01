package org.example.backend.repository;

import org.example.backend.model.PedidoMatch;
import org.example.backend.model.Perfil;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PedidoMatchRepository extends JpaRepository<PedidoMatch, UUID> {
    boolean existsByRemetenteAndDestinatario(Perfil remetente, Perfil destinatario);
    List<PedidoMatch> findAllByDestinatarioOrderByCriadoEmDesc(Perfil destinatario);
    List<PedidoMatch> findAllByRemetenteOrderByCriadoEmDesc(Perfil remetente);
}