CREATE DATABASE IF NOT EXISTS taskflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE taskflow;

CREATE TABLE IF NOT EXISTS usuarios (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categorias (
  id_categoria INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(60) NOT NULL UNIQUE,
  descricao VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tarefas (
  id_tarefa INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(120) NOT NULL,
  descricao TEXT,
  data_entrega DATE,
  prioridade ENUM('Baixa','Média','Alta') NOT NULL DEFAULT 'Média',
  situacao ENUM('Pendente','Em andamento','Concluída') NOT NULL DEFAULT 'Pendente',
  id_usuario INT NOT NULL,
  id_categoria INT NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tarefas_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_tarefas_categoria FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_tarefas_status (situacao),
  INDEX idx_tarefas_entrega (data_entrega)
) ENGINE=InnoDB;

INSERT IGNORE INTO usuarios (id_usuario,nome,email) VALUES
(1,'Gustavo Garcia','gustavo@taskflow.local'),
(2,'Joaquim Viveiros','joaquim@taskflow.local');

INSERT IGNORE INTO categorias (id_categoria,nome,descricao) VALUES
(1,'Estudos','Atividades escolares'),
(2,'Pessoal','Atividades pessoais'),
(3,'Projeto','Projetos e trabalhos');

INSERT INTO tarefas (titulo,descricao,data_entrega,prioridade,situacao,id_usuario,id_categoria)
SELECT 'Finalizar relatório','Documentação do sistema TaskFlow',DATE_ADD(CURDATE(), INTERVAL 3 DAY),'Alta','Em andamento',1,3
WHERE NOT EXISTS (SELECT 1 FROM tarefas WHERE titulo='Finalizar relatório');

-- CONSULTAS SQL EXIGIDAS NO PROJETO
-- 1. JOIN: tarefas com responsável e categoria
SELECT t.id_tarefa,t.titulo,t.situacao,t.prioridade,t.data_entrega,u.nome AS responsavel,c.nome AS categoria
FROM tarefas t INNER JOIN usuarios u ON u.id_usuario=t.id_usuario
INNER JOIN categorias c ON c.id_categoria=t.id_categoria
ORDER BY t.data_entrega;

-- 2. WHERE + ORDER BY: tarefas pendentes
SELECT * FROM tarefas WHERE situacao='Pendente' ORDER BY data_entrega;

-- 3. Tarefas atrasadas, sem incluir as concluídas
SELECT * FROM tarefas WHERE data_entrega<CURDATE() AND situacao<>'Concluída' ORDER BY data_entrega;

-- 4. COUNT: quantidade por situação
SELECT situacao,COUNT(*) AS quantidade FROM tarefas GROUP BY situacao;

-- 5. COUNT + LEFT JOIN: quantidade por responsável
SELECT u.nome,COUNT(t.id_tarefa) AS total FROM usuarios u
LEFT JOIN tarefas t ON t.id_usuario=u.id_usuario GROUP BY u.id_usuario,u.nome ORDER BY u.nome;
