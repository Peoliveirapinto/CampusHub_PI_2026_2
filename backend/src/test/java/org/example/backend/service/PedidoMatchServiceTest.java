package org.example.backend.service;

import org.example.backend.dto.pedidomatch.PedidoMatchAcaoDTO;
import org.example.backend.dto.pedidomatch.PedidoMatchRespostaDTO;
import org.example.backend.dto.perfil.PerfilRespostaDTO;
import org.example.backend.exception.BadRequestException;
import org.example.backend.exception.UsuarioSemPermissaoException;
import org.example.backend.mapper.PerfilMapper;
import org.example.backend.model.PedidoMatch;
import org.example.backend.model.Perfil;
import org.example.backend.model.Usuario;
import org.example.backend.model.enums.StatusPedidoMatch;
import org.example.backend.repository.PedidoMatchRepository;
import org.example.backend.repository.PerfilRepository;
import org.example.backend.security.SecurityFacade;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PedidoMatchServiceTest {
    @Mock private PedidoMatchRepository pedidoMatchRepository;
    @Mock private PerfilRepository perfilRepository;
    @Mock private PerfilMapper perfilMapper;
    @Mock private SecurityFacade securityFacade;
    @InjectMocks private PedidoMatchService pedidoMatchService;

    private Usuario usuario;
    private Perfil remetente;
    private Perfil destinatario;

    @BeforeEach
    void setUp() {
        usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        remetente = new Perfil();
        remetente.setId(UUID.randomUUID());
        remetente.setUsuario(usuario);
        destinatario = new Perfil();
        destinatario.setId(UUID.randomUUID());
    }

    @Test
    void enviar_DeveCriarPedidoPendenteEntreMeuPerfilEODestinatario() {
        when(securityFacade.obterUsuarioLogado()).thenReturn(usuario);
        when(perfilRepository.findFirstByUsuario(usuario)).thenReturn(Optional.of(remetente));
        when(perfilRepository.findById(destinatario.getId())).thenReturn(Optional.of(destinatario));
        when(pedidoMatchRepository.save(any())).thenAnswer(invocacao -> invocacao.getArgument(0));
        when(perfilMapper.toPerfilRespostaDTO(remetente)).thenReturn(perfilDTO(remetente));
        when(perfilMapper.toPerfilRespostaDTO(destinatario)).thenReturn(perfilDTO(destinatario));

        PedidoMatchRespostaDTO resposta = pedidoMatchService.enviar(destinatario.getId());

        ArgumentCaptor<PedidoMatch> pedidoCaptor = ArgumentCaptor.forClass(PedidoMatch.class);
        verify(pedidoMatchRepository).save(pedidoCaptor.capture());
        assertSame(remetente, pedidoCaptor.getValue().getRemetente());
        assertSame(destinatario, pedidoCaptor.getValue().getDestinatario());
        assertEquals(StatusPedidoMatch.PENDENTE, resposta.status());
    }

    @Test
    void enviar_ParaMeuProprioPerfil_DeveRejeitarPedido() {
        when(securityFacade.obterUsuarioLogado()).thenReturn(usuario);
        when(perfilRepository.findFirstByUsuario(usuario)).thenReturn(Optional.of(remetente));
        when(perfilRepository.findById(remetente.getId())).thenReturn(Optional.of(remetente));

        assertThrows(BadRequestException.class, () -> pedidoMatchService.enviar(remetente.getId()));
    }

    @Test
    void obterRecebidos_DeveBuscarPedidosDoPerfilLogado() {
        PedidoMatch pedido = new PedidoMatch(destinatario, remetente);
        pedido.setId(UUID.randomUUID());
        when(securityFacade.obterUsuarioLogado()).thenReturn(usuario);
        when(perfilRepository.findFirstByUsuario(usuario)).thenReturn(Optional.of(remetente));
        when(pedidoMatchRepository.findAllByDestinatarioOrderByCriadoEmDesc(remetente))
                .thenReturn(List.of(pedido));
        when(perfilMapper.toPerfilRespostaDTO(destinatario)).thenReturn(perfilDTO(destinatario));
        when(perfilMapper.toPerfilRespostaDTO(remetente)).thenReturn(perfilDTO(remetente));

        List<PedidoMatchRespostaDTO> recebidos = pedidoMatchService.obterRecebidos();

        assertEquals(1, recebidos.size());
        assertEquals(pedido.getId(), recebidos.getFirst().id());
        verify(pedidoMatchRepository).findAllByDestinatarioOrderByCriadoEmDesc(remetente);
    }

    @Test
    void responder_DeveAceitarPedidoRecebidoPeloUsuarioLogado() {
        PedidoMatch pedido = new PedidoMatch(destinatario, remetente);
        pedido.setId(UUID.randomUUID());
        when(securityFacade.obterUsuarioLogado()).thenReturn(usuario);
        when(perfilRepository.findFirstByUsuario(usuario)).thenReturn(Optional.of(remetente));
        when(pedidoMatchRepository.findById(pedido.getId())).thenReturn(Optional.of(pedido));
        when(pedidoMatchRepository.save(pedido)).thenReturn(pedido);
        when(perfilMapper.toPerfilRespostaDTO(destinatario)).thenReturn(perfilDTO(destinatario));
        when(perfilMapper.toPerfilRespostaDTO(remetente)).thenReturn(perfilDTO(remetente));

        PedidoMatchRespostaDTO resposta = pedidoMatchService.responder(
                pedido.getId(), new PedidoMatchAcaoDTO(StatusPedidoMatch.ACEITO)
        );

        assertEquals(StatusPedidoMatch.ACEITO, resposta.status());
    }

    @Test
    void responder_DeveNegarQuandoUsuarioNaoForDestinatario() {
        PedidoMatch pedido = new PedidoMatch(remetente, destinatario);
        pedido.setId(UUID.randomUUID());
        when(securityFacade.obterUsuarioLogado()).thenReturn(usuario);
        when(perfilRepository.findFirstByUsuario(usuario)).thenReturn(Optional.of(remetente));
        when(pedidoMatchRepository.findById(pedido.getId())).thenReturn(Optional.of(pedido));

        assertThrows(UsuarioSemPermissaoException.class, () -> pedidoMatchService.responder(
                pedido.getId(), new PedidoMatchAcaoDTO(StatusPedidoMatch.RECUSADO)
        ));
    }

    private PerfilRespostaDTO perfilDTO(Perfil perfil) {
        return new PerfilRespostaDTO(perfil.getId(), null, "Aluno", null, null, null, 2026, 1, null, null, null);
    }
}