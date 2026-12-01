package org.example.backend.service;

import lombok.RequiredArgsConstructor;
import org.example.backend.dto.pedidomatch.PedidoMatchAcaoDTO;
import org.example.backend.dto.pedidomatch.PedidoMatchRespostaDTO;
import org.example.backend.exception.BadRequestException;
import org.example.backend.exception.JaExisteException;
import org.example.backend.exception.ResourceNotFoundException;
import org.example.backend.exception.UsuarioSemPermissaoException;
import org.example.backend.mapper.PerfilMapper;
import org.example.backend.model.PedidoMatch;
import org.example.backend.model.Perfil;
import org.example.backend.model.Usuario;
import org.example.backend.model.enums.StatusPedidoMatch;
import org.example.backend.repository.PedidoMatchRepository;
import org.example.backend.repository.PerfilRepository;
import org.example.backend.security.SecurityFacade;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PedidoMatchService {
    private final PedidoMatchRepository pedidoMatchRepository;
    private final PerfilRepository perfilRepository;
    private final PerfilMapper perfilMapper;
    private final SecurityFacade securityFacade;

    @Transactional
    public PedidoMatchRespostaDTO enviar(UUID perfilDestinatarioId) {
        Perfil remetente = obterMeuPerfil();
        Perfil destinatario = perfilRepository.findById(perfilDestinatarioId).orElseThrow(
                () -> new ResourceNotFoundException("pedido-match.perfil-nao-encontrado", perfilDestinatarioId)
        );

        if (remetente.getId().equals(destinatario.getId())) {
            throw new BadRequestException("pedido-match.proprio-perfil");
        }
        if (pedidoMatchRepository.existsByRemetenteAndDestinatario(remetente, destinatario)) {
            throw new JaExisteException("pedido-match.ja-existe");
        }

        return paraDTO(pedidoMatchRepository.save(new PedidoMatch(remetente, destinatario)));
    }

    @Transactional(readOnly = true)
    public List<PedidoMatchRespostaDTO> obterRecebidos() {
        return pedidoMatchRepository.findAllByDestinatarioOrderByCriadoEmDesc(obterMeuPerfil())
                .stream().map(this::paraDTO).toList();
    }

    @Transactional(readOnly = true)
    public List<PedidoMatchRespostaDTO> obterEnviados() {
        return pedidoMatchRepository.findAllByRemetenteOrderByCriadoEmDesc(obterMeuPerfil())
                .stream().map(this::paraDTO).toList();
    }

    @Transactional
    public PedidoMatchRespostaDTO responder(UUID pedidoId, PedidoMatchAcaoDTO acao) {
        Perfil destinatario = obterMeuPerfil();
        PedidoMatch pedido = pedidoMatchRepository.findById(pedidoId).orElseThrow(
                () -> new ResourceNotFoundException("pedido-match.nao-encontrado", pedidoId)
        );

        if (!pedido.getDestinatario().getId().equals(destinatario.getId())) {
            throw new UsuarioSemPermissaoException("pedido-match.sem-permissao");
        }
        if (pedido.getStatus() != StatusPedidoMatch.PENDENTE || acao.status() == StatusPedidoMatch.PENDENTE) {
            throw new BadRequestException("pedido-match.nao-pendente");
        }

        pedido.setStatus(acao.status());
        return paraDTO(pedidoMatchRepository.save(pedido));
    }

    private Perfil obterMeuPerfil() {
        Usuario usuario = securityFacade.obterUsuarioLogado();
        return perfilRepository.findFirstByUsuario(usuario).orElseThrow(
                () -> new ResourceNotFoundException("perfil.nao-encontrado-para-esse-usuario")
        );
    }

    private PedidoMatchRespostaDTO paraDTO(PedidoMatch pedido) {
        return new PedidoMatchRespostaDTO(
                pedido.getId(),
                perfilMapper.toPerfilRespostaDTO(pedido.getRemetente()),
                perfilMapper.toPerfilRespostaDTO(pedido.getDestinatario()),
                pedido.getStatus(),
                pedido.getCriadoEm()
        );
    }
}