-- =====================================================================
-- eStudent - popularea bazei de date cu date de lucru
-- Aceleasi date ca in cursul "Baze de date si limbajul SQL" (Anexa B).
-- Datele sunt fictive si au rol exclusiv didactic.
-- Cheile primare sunt generate automat (IDENTITY), in ordinea inserarii:
-- 1, 2, 3, ... Comentariile de la capatul liniilor arata cheia generata.
-- =====================================================================

-- 1. Ani universitari (1 = 2024-2025, 2 = 2025-2026, 3 = 2026-2027)
INSERT INTO ani_universitari (cod_an_universitar, descriere_an_universitar, data_inceput, data_sfarsit) VALUES
    ('2024-2025', 'Anul universitar 2024-2025', DATE '2024-10-01', DATE '2025-09-30'),
    ('2025-2026', 'Anul universitar 2025-2026', DATE '2025-10-01', DATE '2026-09-30'),
    ('2026-2027', 'Anul universitar 2026-2027', DATE '2026-10-01', DATE '2027-09-30');

-- 2. Ani de studiu (1..4)
INSERT INTO ani_studiu (cod_an_studiu, descriere_an_studiu) VALUES
    ('1', 'Anul I'), ('2', 'Anul II'), ('3', 'Anul III'), ('4', 'Anul IV');

-- 3. Domenii (1 = IE, 2 = CTI)
INSERT INTO domenii (cod_domeniu, descriere_domeniu) VALUES
    ('IE', 'Inginerie electrică'),
    ('CTI', 'Calculatoare și tehnologia informației');

-- 4. Specializari (1 = IAD, 2 = IAIE, 3 = EPAE)
INSERT INTO specializari (cod_specializare, descriere_specializare, pk_domeniu) VALUES
    ('IAD', 'Instrumentație și achiziții de date', 1),
    ('IAIE', 'Informatică aplicată în ingineria electrică', 2),
    ('EPAE', 'Electronică de putere și acționări electrice', 1);

-- 5. Grupe (pk_specializare, pk_an_studiu)
INSERT INTO grupe (cod_grupa, descriere_grupa, pk_specializare, pk_an_studiu) VALUES
    ('6301', 'Grupa 6301', 2, 3),   -- 1
    ('6302', 'Grupa 6302', 1, 3),   -- 2
    ('6401', 'Grupa 6401', 2, 4),   -- 3
    ('6402', 'Grupa 6402', 2, 4),   -- 4
    ('6403', 'Grupa 6403', 1, 4),   -- 5
    ('6404', 'Grupa 6404', 3, 4);   -- 6

-- 6. Studenti
INSERT INTO studenti (nume_student, prenume_student, nr_matricol, data_nasterii, email) VALUES
    ('Andrieș', 'Ioana', 1001, DATE '2004-03-12', 'ioana.andries@student.exemplu.ro'),                  -- 1
    ('Bălan', 'Mihai', 1002, DATE '2004-07-25', 'mihai.balan@student.exemplu.ro'),                      -- 2
    ('Burlacu', 'Cosmin', 1003, DATE '2003-11-02', 'cosmin.burlacu@student.exemplu.ro'),                -- 3
    ('Burlacu', 'Lucian', 1004, DATE '2004-01-19', NULL),                                               -- 4
    ('Chiriac', 'Ionuț', 1005, DATE '2004-05-30', 'ionut.chiriac@student.exemplu.ro'),                  -- 5
    ('Condurache', 'George', NULL, DATE '2006-02-14', NULL),                                            -- 6
    ('Hogaș', 'Ionel', 1007, DATE '2003-09-08', 'ionel.hogas@student.exemplu.ro'),                      -- 7
    ('Iacob', 'Adelina', 1008, DATE '2003-12-21', 'adelina.iacob@student.exemplu.ro'),                  -- 8
    ('Ichim', 'Andrei', 1009, DATE '2004-04-04', 'andrei.ichim@student.exemplu.ro'),                    -- 9
    ('Iosub', 'Ioan', 1010, DATE '2004-08-17', NULL),                                                   -- 10
    ('Jora', 'Bogdan', 1011, DATE '2004-02-28', 'bogdan.jora@student.exemplu.ro'),                      -- 11
    ('Lemnariu', 'Ana-Maria', 1012, DATE '2004-10-10', 'ana.lemnariu@student.exemplu.ro'),              -- 12
    ('Maxim', 'Ciprian', 1013, DATE '2004-06-06', 'ciprian.maxim@student.exemplu.ro'),                  -- 13
    ('Maxim', 'Manuela', 1014, DATE '2004-09-15', 'manuela.maxim@student.exemplu.ro'),                  -- 14
    ('Moisă', 'Cristina', 1015, DATE '2004-12-01', 'cristina.moisa@student.exemplu.ro'),                -- 15
    ('Pavel', 'Ionel', 1016, DATE '2002-05-11', 'ionel.pavel@student.exemplu.ro'),                      -- 16
    ('Proca', 'Ovidiu', 1017, DATE '2002-08-23', 'ovidiu.proca@student.exemplu.ro'),                    -- 17
    ('Puiu', 'Daniel', 1018, DATE '2002-03-03', NULL),                                                  -- 18
    ('Simionescu', 'Constantin', 1019, DATE '2002-11-27', 'constantin.simionescu@student.exemplu.ro'),  -- 19
    ('Tănase', 'Elena', NULL, DATE '2005-04-18', 'elena.tanase@student.exemplu.ro');                    -- 20

-- 7. Discipline (pk_specializare, pk_an_studiu, semestru, credite, tip)
INSERT INTO discipline (cod_disciplina, denumire_disciplina, pk_specializare, pk_an_studiu, semestru, credite, tip_disciplina) VALUES
    ('POO', 'Programare orientată pe obiecte', 2, 3, 1, 5, 'OB'),      -- 1
    ('RC', 'Rețele de calculatoare', 2, 3, 2, 4, 'OB'),                -- 2
    ('ME', 'Măsurări electrice', 1, 3, 1, 5, 'OB'),                    -- 3
    ('ST', 'Senzori și traductoare', 1, 3, 2, 5, 'OB'),                -- 4
    ('BD', 'Baze de date', 2, 4, 1, 5, 'OB'),                          -- 5
    ('PW', 'Programare web', 2, 4, 2, 4, 'OP'),                        -- 6
    ('SAD1', 'Sisteme de achiziție a datelor I', 1, 4, 1, 5, 'OB'),    -- 7
    ('IB', 'Instrumentație de bord', 1, 4, 2, 4, 'OB'),                -- 8
    ('EF', 'Educație fizică', 1, 4, 1, 2, 'FC'),                       -- 9
    ('MEP', 'Mașini electrice de putere', 3, 4, 1, 5, 'OB'),           -- 10
    ('AE', 'Acționări electrice', 3, 4, 2, 5, 'OB');                   -- 11

-- 8. Inscrierea studentilor in grupe (pk_student, pk_grupa, pk_an_universitar)
INSERT INTO studenti_grupe (pk_student, pk_grupa, pk_an_universitar) VALUES
    -- 2024-2025
    ( 1, 1, 1), ( 2, 1, 1), ( 3, 1, 1), ( 4, 1, 1), ( 5, 1, 1), ( 8, 1, 1),   -- 1..6
    ( 9, 2, 1), (10, 2, 1), (11, 2, 1), (12, 2, 1), (13, 2, 1), (14, 2, 1),   -- 7..12
    (15, 2, 1),                                                               -- 13
    (16, 6, 1), (17, 6, 1), (18, 6, 1), (19, 6, 1),                           -- 14..17
    -- 2025-2026
    ( 1, 3, 2), ( 2, 3, 2), ( 3, 3, 2),                                       -- 18..20
    ( 4, 4, 2), ( 5, 4, 2), ( 8, 4, 2),                                       -- 21..23
    ( 9, 5, 2), (10, 5, 2), (11, 5, 2), (12, 5, 2), (13, 5, 2), (14, 5, 2),   -- 24..29
    -- 2025-2026: Moisa repeta anul III, Hogas se transfera in grupa 6302
    (15, 2, 2), ( 7, 2, 2),                                                   -- 30, 31
    -- 2026-2027 (anul universitar curent; inca nu exista note)
    ( 8, 4, 3), (15, 5, 3), ( 7, 5, 3), (20, 1, 3);                           -- 32..35

-- 9. Note (pk_student_grupa, pk_disciplina, nota, data_examen)
INSERT INTO note (pk_student_grupa, pk_disciplina, nota, data_examen) VALUES
    -- 2024-2025, grupa 6301 (POO, RC)
    ( 1, 1,  9, DATE '2025-01-20'), ( 1, 2, 10, DATE '2025-06-10'),
    ( 2, 1,  7, DATE '2025-01-20'), ( 2, 2,  8, DATE '2025-06-10'),
    ( 3, 1,  6, DATE '2025-01-20'), ( 3, 2,  5, DATE '2025-06-10'),
    ( 4, 1,  8, DATE '2025-01-20'), ( 4, 2,  9, DATE '2025-06-10'),
    ( 5, 1,  5, DATE '2025-01-20'),
    ( 6, 1, 10, DATE '2025-01-20'), ( 6, 2,  9, DATE '2025-06-10'),
    -- 2024-2025, grupa 6302 (ME, ST)
    ( 7, 3,  8, DATE '2025-01-22'), ( 7, 4,  7, DATE '2025-06-12'),
    ( 8, 3,  6, DATE '2025-01-22'), ( 8, 4,  6, DATE '2025-06-12'),
    ( 9, 3,  9, DATE '2025-01-22'), ( 9, 4, 10, DATE '2025-06-12'),
    (10, 3, 10, DATE '2025-01-22'), (10, 4,  9, DATE '2025-06-12'),
    (11, 3,  7, DATE '2025-01-22'), (11, 4,  8, DATE '2025-06-12'),
    (12, 3,  5, DATE '2025-01-22'), (12, 4,  7, DATE '2025-06-12'),
    (13, 3,  4, DATE '2025-01-22'), (13, 4,  3, DATE '2025-06-12'),
    -- 2024-2025, grupa 6404 (MEP, AE)
    (14, 10, 8, DATE '2025-01-27'), (14, 11, 7, DATE '2025-06-16'),
    (15, 10, 9, DATE '2025-01-27'), (15, 11, 9, DATE '2025-06-16'),
    (16, 10, 6, DATE '2025-01-27'), (16, 11, 5, DATE '2025-06-16'),
    (17, 10, 7, DATE '2025-01-27'), (17, 11, 8, DATE '2025-06-16'),
    -- 2025-2026, grupele 6401 si 6402 (BD, PW)
    (18, 5, 10, DATE '2026-01-19'), (18, 6,  9, DATE '2026-06-15'),
    (19, 5,  8, DATE '2026-01-19'), (19, 6,  7, DATE '2026-06-15'),
    (20, 5,  5, DATE '2026-01-19'), (20, 6,  6, DATE '2026-06-15'),
    (21, 5,  9, DATE '2026-01-19'), (21, 6,  8, DATE '2026-06-15'),
    (22, 5,  6, DATE '2026-01-19'),
    (23, 5,  4, DATE '2026-01-19'), (23, 6,  4, DATE '2026-06-15'),
    -- 2025-2026, grupa 6403 (SAD1, IB, EF)
    (24, 7,  7, DATE '2026-01-21'), (24, 8,  8, DATE '2026-06-17'), (24, 9, 10, DATE '2026-01-15'),
    (25, 7,  6, DATE '2026-01-21'), (25, 8,  5, DATE '2026-06-17'), (25, 9,  9, DATE '2026-01-15'),
    (26, 7, 10, DATE '2026-01-21'), (26, 8,  9, DATE '2026-06-17'), (26, 9, 10, DATE '2026-01-15'),
    (27, 7,  9, DATE '2026-01-21'), (27, 8, 10, DATE '2026-06-17'), (27, 9,  8, DATE '2026-01-15'),
    (28, 7,  8, DATE '2026-01-21'), (28, 8,  7, DATE '2026-06-17'),
    (29, 7,  5, DATE '2026-01-21'), (29, 8,  6, DATE '2026-06-17'), (29, 9,  7, DATE '2026-01-15'),
    -- 2025-2026, grupa 6302 (ME, ST): Moisa si Hogas
    (30, 3,  7, DATE '2026-01-26'), (30, 4,  6, DATE '2026-06-11'),
    (31, 3,  9, DATE '2026-01-26'), (31, 4,  8, DATE '2026-06-11');
