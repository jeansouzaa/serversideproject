CREATE DATABASE IF NOT EXISTS serverside;
USE serverside;

CREATE TABLE IF NOT EXISTS categoria (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nome_categoria VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS prestador (
    codigo_prestador INT AUTO_INCREMENT PRIMARY KEY,
    nome_prestador VARCHAR(150) NOT NULL,
    tempo_experiencia INT NOT NULL DEFAULT 0,
    id_categoria INT NOT NULL,
    CONSTRAINT fk_prestador_categoria
        FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS servico (
    id_servico INT AUTO_INCREMENT PRIMARY KEY,
    nome_servico VARCHAR(150) NOT NULL,
    vlr_servico DECIMAL(10, 2) NOT NULL DEFAULT 100.00,
    codigo_prestador INT NOT NULL,
    CONSTRAINT fk_servico_prestador
        FOREIGN KEY (codigo_prestador) REFERENCES prestador(codigo_prestador)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS usuario (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL
);
