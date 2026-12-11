-- Capitolul 9: tabela utilizatorilor si conturile de laborator
DO $$
BEGIN
    IF (SELECT count(*) FROM utilizatori) <> 3 THEN RAISE EXCEPTION 'utilizatori'; END IF;
    -- parolele sunt pastrate doar ca hash bcrypt
    IF EXISTS (SELECT 1 FROM utilizatori WHERE parola_hash NOT LIKE '$2b$10$%') THEN
        RAISE EXCEPTION 'o parola nu este un hash bcrypt';
    END IF;
END $$;

-- un utilizator cu rolul student trebuie legat de un student
DO $$
BEGIN
    INSERT INTO utilizatori (nume_utilizator, parola_hash, nume_complet, rol)
    VALUES ('x', 'x', 'x', 'student');
    RAISE EXCEPTION 'ck_utilizatori_student nu a oprit inserarea';
EXCEPTION WHEN check_violation THEN NULL;
END $$;

-- contul aplicatiei poate citi utilizatorii, dar nu ii poate modifica
SET ROLE estudent_app;
SELECT count(*) FROM utilizatori;
DO $$
BEGIN
    UPDATE utilizatori SET rol = 'secretariat';
    RAISE EXCEPTION 'estudent_app a putut modifica utilizatorii';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
RESET ROLE;
