package org.example.backend.repository;

import org.example.backend.model.Perfil;
import org.example.backend.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PerfilRepository extends JpaRepository<Perfil, UUID> {
    boolean existsByUsuario(Usuario usuario);
    Optional<Perfil> findFirstByUsuario(Usuario usuario);

    @Query("""
        SELECT p, (
            (CASE WHEN p.curso = :curso THEN 1 ELSE 0 END) +
            (CASE WHEN p.disponibilidade = :disponibilidade THEN 1 ELSE 0 END) +
            (CASE WHEN :especializacao IS NOT NULL AND p.especializacao IS NOT NULL
                  AND p.especializacao = :especializacao THEN 1 ELSE 0 END)
        )
        FROM Perfil p
        WHERE p.usuario != :usuario
          AND p.anoDeIngresso = :anoDeIngresso
          AND p.semestreDeIngresso = :semestreDeIngresso
                    AND NOT EXISTS (
                            SELECT pm.id FROM PedidoMatch pm
                            WHERE pm.remetente.usuario = :usuario AND pm.destinatario = p
                    )
          AND (:filtroCurso IS NULL OR p.curso = :filtroCurso)
          AND (:filtroDisponibilidade IS NULL OR p.disponibilidade = :filtroDisponibilidade)
        ORDER BY (
            (CASE WHEN p.curso = :curso THEN 1 ELSE 0 END) +
            (CASE WHEN p.disponibilidade = :disponibilidade THEN 1 ELSE 0 END) +
            (CASE WHEN :especializacao IS NOT NULL AND p.especializacao IS NOT NULL
                  AND p.especializacao = :especializacao THEN 1 ELSE 0 END)
        ) DESC, p.nome ASC
    """)
    List<Object[]> encontrarMelhoresMatchesComPontuacao(
            @Param("usuario") Usuario usuario,
            @Param("anoDeIngresso") Integer anoDeIngresso,
            @Param("semestreDeIngresso") Integer semestreDeIngresso,
            @Param("curso") String curso,
            @Param("disponibilidade") String disponibilidade,
            @Param("especializacao") String especializacao,
            @Param("areasDeInteresse") String areasDeInteresse,
            @Param("filtroCurso") String filtroCurso,
            @Param("filtroDisponibilidade") String filtroDisponibilidade
    );
}
