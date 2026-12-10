-- Verificarile bazei de date (ruleaza pe baza de test, cu psql -v ON_ERROR_STOP=1).
-- Fiecare bloc ridica o exceptie daca datele nu sunt cele asteptate.
DO $$
DECLARE n integer; m numeric;
BEGIN
    -- cele 9 tabele ale schemei
    SELECT count(*) INTO n FROM information_schema.tables
     WHERE table_schema = 'public' AND table_name IN ('ani_universitari', 'ani_studiu', 'domenii',
           'specializari', 'grupe', 'studenti', 'studenti_grupe', 'discipline', 'note');
    IF n <> 9 THEN RAISE EXCEPTION 'tabele: % in loc de 9', n; END IF;

    -- numarul de linii din fiecare tabela (datele din 02_date.sql)
    IF (SELECT count(*) FROM studenti) <> 20 THEN RAISE EXCEPTION 'studenti'; END IF;
    IF (SELECT count(*) FROM grupe) <> 6 THEN RAISE EXCEPTION 'grupe'; END IF;
    IF (SELECT count(*) FROM discipline) <> 11 THEN RAISE EXCEPTION 'discipline'; END IF;
    IF (SELECT count(*) FROM studenti_grupe) <> 35 THEN RAISE EXCEPTION 'studenti_grupe'; END IF;
    IF (SELECT count(*) FROM note) <> 65 THEN RAISE EXCEPTION 'note'; END IF;

    -- cheile generate sunt cele din comentariile scriptului
    IF (SELECT pk_grupa FROM grupe WHERE cod_grupa = '6403') <> 5 THEN RAISE EXCEPTION 'cheia grupei 6403'; END IF;

    -- media studentei Ioana Andries in 2024-2025: (9 + 10) / 2 = 9.50
    SELECT round(avg(n.nota), 2) INTO m FROM note n JOIN studenti_grupe sg USING (pk_student_grupa)
     WHERE sg.pk_student = 1 AND sg.pk_an_universitar = 1;
    IF m <> 9.50 THEN RAISE EXCEPTION 'media: % in loc de 9.50', m; END IF;
END $$;

-- constrangerile resping datele gresite
DO $$
BEGIN
    BEGIN
        INSERT INTO note (pk_student_grupa, pk_disciplina, nota) VALUES (35, 1, 11);
        RAISE EXCEPTION 'nota 11 a fost acceptata';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO studenti_grupe (pk_student, pk_grupa, pk_an_universitar) VALUES (1, 2, 1);
        RAISE EXCEPTION 'a doua inscriere in acelasi an a fost acceptata';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
END $$;

-- utilizatorul aplicatiei poate citi si scrie date, dar nu poate sterge tabele
SET ROLE estudent_app;
SELECT count(*) FROM studenti;
DO $$
BEGIN
    BEGIN
        EXECUTE 'DROP TABLE note';
        RAISE EXCEPTION 'estudent_app a putut sterge o tabela';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END $$;
RESET ROLE;
