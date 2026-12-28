CREATE TABLE encontroes (
    id INTEGER PRIMARY KEY,
    ano INTEGER NOT NULL CHECK (ano BETWEEN 2000 AND 9999),
    mes INTEGER NOT NULL CHECK (mes BETWEEN 1 AND 12),
    data TEXT NOT NULL CHECK (length(data) = 10 AND date(data, '+0 days') IS data),
    situacao TEXT NOT NULL DEFAULT 'previsto'
        CHECK (situacao IN ('previsto', 'confirmado', 'cancelado')),
    horario TEXT CHECK (horario IS NULL OR strftime('%H:%M', horario) IS horario),
    local TEXT,
    UNIQUE (ano, mes)
) STRICT;
