package org.example.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.backend.dto.pedidomatch.PedidoMatchAcaoDTO;
import org.example.backend.dto.pedidomatch.PedidoMatchRespostaDTO;
import org.example.backend.service.PedidoMatchService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/pedidos-match")
public class PedidoMatchController {
    private final PedidoMatchService pedidoMatchService;

    @PostMapping("/{perfilDestinatarioId}")
    public ResponseEntity<PedidoMatchRespostaDTO> enviar(@PathVariable UUID perfilDestinatarioId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(pedidoMatchService.enviar(perfilDestinatarioId));
    }

    @GetMapping("/recebidos")
    public ResponseEntity<List<PedidoMatchRespostaDTO>> obterRecebidos() {
        return ResponseEntity.ok(pedidoMatchService.obterRecebidos());
    }

    @GetMapping("/enviados")
    public ResponseEntity<List<PedidoMatchRespostaDTO>> obterEnviados() {
        return ResponseEntity.ok(pedidoMatchService.obterEnviados());
    }

    @PatchMapping("/{pedidoId}")
    public ResponseEntity<PedidoMatchRespostaDTO> responder(
            @PathVariable UUID pedidoId,
            @RequestBody @Valid PedidoMatchAcaoDTO acao
    ) {
        return ResponseEntity.ok(pedidoMatchService.responder(pedidoId, acao));
    }
}