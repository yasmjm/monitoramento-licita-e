CREATE TABLE `licitacoes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`numeroLicitacao` varchar(64) NOT NULL,
	`status` enum('ativa','pausada','finalizada') NOT NULL DEFAULT 'ativa',
	`ultimaAtualizacao` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`proximoScrapingAgendado` timestamp,
	`totalMensagens` int NOT NULL DEFAULT 0,
	`novasMensagens` int NOT NULL DEFAULT 0,
	`criadoEm` timestamp NOT NULL DEFAULT (now()),
	`atualizadoEm` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `licitacoes_id` PRIMARY KEY(`id`),
	CONSTRAINT `licitacoes_numeroLicitacao_unique` UNIQUE(`numeroLicitacao`)
);
--> statement-breakpoint
CREATE TABLE `mensagensChat` (
	`id` int AUTO_INCREMENT NOT NULL,
	`licitacaoId` int NOT NULL,
	`dataHora` timestamp NOT NULL,
	`participante` varchar(255) NOT NULL,
	`mensagem` text NOT NULL,
	`hash` varchar(64) NOT NULL,
	`criadoEm` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `mensagensChat_id` PRIMARY KEY(`id`),
	CONSTRAINT `mensagensChat_hash_unique` UNIQUE(`hash`)
);
--> statement-breakpoint
CREATE TABLE `scrapingLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`licitacaoId` int NOT NULL,
	`status` enum('sucesso','erro','em_progresso') NOT NULL,
	`mensagensCapturadasCount` int DEFAULT 0,
	`mensagensNovasCount` int DEFAULT 0,
	`erroMensagem` text,
	`tempoExecucao` int,
	`iniciadoEm` timestamp NOT NULL DEFAULT (now()),
	`finalizadoEm` timestamp,
	CONSTRAINT `scrapingLogs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `mensagensChat` ADD CONSTRAINT `mensagensChat_licitacaoId_licitacoes_id_fk` FOREIGN KEY (`licitacaoId`) REFERENCES `licitacoes`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `scrapingLogs` ADD CONSTRAINT `scrapingLogs_licitacaoId_licitacoes_id_fk` FOREIGN KEY (`licitacaoId`) REFERENCES `licitacoes`(`id`) ON DELETE cascade ON UPDATE no action;